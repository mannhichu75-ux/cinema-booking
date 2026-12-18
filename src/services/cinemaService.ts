import {
  buildSeedBookings,
  buildSeedShowtimes,
  buildSeedTransactions,
  SEED_CINEMAS,
  SEED_COUPONS,
  SEED_CUSTOMERS,
  SEED_GENRES,
  SEED_MOVIES,
  SEED_ROOMS,
} from '../data/seedData';
import type {
  AdminStatsSummary,
  Booking,
  BookingSeatItem,
  Cinema,
  Coupon,
  Genre,
  Movie,
  PaymentMethod,
  PaymentTransaction,
  RevenueSeriesPoint,
  Room,
  SeatDefinition,
  Showtime,
  UserProfile,
} from '../types';
import { calculateSeatUnitPrice, generateSeatLayout } from '../utils/seatGenerator';

const STORAGE_KEY = 'cinema_booking_state_v2';
const SEAT_HOLD_DURATION_MS = 8 * 60 * 1000; // 8 minutes real-time seat lock
const SERVICE_FEE_PER_SEAT = 5000;

interface CinemaStoreState {
  genres: Genre[];
  movies: Movie[];
  cinemas: Cinema[];
  rooms: Room[];
  showtimes: Showtime[];
  coupons: Coupon[];
  customers: UserProfile[];
  bookings: Booking[];
  transactions: PaymentTransaction[];
}

function createInitialState(): CinemaStoreState {
  const bookings = buildSeedBookings();
  return {
    genres: SEED_GENRES,
    movies: SEED_MOVIES,
    cinemas: SEED_CINEMAS,
    rooms: SEED_ROOMS,
    showtimes: buildSeedShowtimes(),
    coupons: SEED_COUPONS,
    customers: SEED_CUSTOMERS,
    bookings,
    transactions: buildSeedTransactions(bookings),
  };
}

function loadStore(): CinemaStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as CinemaStoreState;
    if (!Array.isArray(parsed.movies) || !Array.isArray(parsed.showtimes)) {
      throw new Error('Invalid state');
    }
    return parsed;
  } catch {
    const initial = createInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveStore(state: CinemaStoreState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function releaseExpiredHolds(state: CinemaStoreState): boolean {
  const now = Date.now();
  let mutated = false;
  for (const st of state.showtimes) {
    for (const [seatId, seatState] of Object.entries(st.seatStates)) {
      if (
        seatState.status === 'held' &&
        seatState.heldUntil &&
        new Date(seatState.heldUntil).getTime() <= now
      ) {
        delete st.seatStates[seatId];
        mutated = true;
      }
    }
  }
  for (const bkg of state.bookings) {
    if (
      bkg.bookingStatus === 'pending_payment' &&
      bkg.holdExpiresAt &&
      new Date(bkg.holdExpiresAt).getTime() <= now
    ) {
      bkg.bookingStatus = 'expired';
      bkg.paymentStatus = 'expired';
      mutated = true;
    }
  }
  return mutated;
}

function withStore<T>(fn: (state: CinemaStoreState) => T): T {
  const state = loadStore();
  const cleaned = releaseExpiredHolds(state);
  const result = fn(state);
  if (cleaned) saveStore(state);
  return result;
}

const delay = (ms = 120) => new Promise((res) => setTimeout(res, ms));

export const cinemaService = {
  async getGenres(): Promise<Genre[]> {
    await delay(80);
    return withStore((s) => [...s.genres]);
  },

  async getMovies(): Promise<Movie[]> {
    await delay(100);
    return withStore((s) => [...s.movies]);
  },

  async getMovieById(idOrSlug: string): Promise<Movie | null> {
    await delay(80);
    return withStore(
      (s) => s.movies.find((m) => m.id === idOrSlug || m.slug === idOrSlug) ?? null
    );
  },

  async getCinemas(): Promise<Cinema[]> {
    await delay(70);
    return withStore((s) => [...s.cinemas]);
  },

  async getRooms(): Promise<Room[]> {
    await delay(70);
    return withStore((s) => [...s.rooms]);
  },

  async getShowtimesForMovie(movieId: string): Promise<Showtime[]> {
    await delay(100);
    return withStore((s) =>
      s.showtimes
        .filter((st) => st.movieId === movieId && st.isActive)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
    );
  },

  async getAllShowtimes(): Promise<Showtime[]> {
    await delay(100);
    return withStore((s) => [...s.showtimes]);
  },

  async getShowtimeDetail(showtimeId: string): Promise<{
    showtime: Showtime;
    movie: Movie;
    cinema: Cinema;
    room: Room;
    seatLayout: SeatDefinition[];
  } | null> {
    await delay(90);
    return withStore((s) => {
      const showtime = s.showtimes.find((st) => st.id === showtimeId);
      if (!showtime) return null;
      const movie = s.movies.find((m) => m.id === showtime.movieId);
      const cinema = s.cinemas.find((c) => c.id === showtime.cinemaId);
      const room = s.rooms.find((r) => r.id === showtime.roomId);
      if (!movie || !cinema || !room) return null;
      const seatLayout = generateSeatLayout(room.rows, room.cols, room.format);
      return { showtime, movie, cinema, room, seatLayout };
    });
  },

  async holdSeatsAndCreateBooking(params: {
    showtimeId: string;
    seatIds: string[];
    user: UserProfile;
  }): Promise<Booking> {
    await delay(180);
    const state = loadStore();
    releaseExpiredHolds(state);

    const showtime = state.showtimes.find((st) => st.id === params.showtimeId);
    if (!showtime) throw new Error('Suất chiếu không tồn tại hoặc đã kết thúc.');

    const movie = state.movies.find((m) => m.id === showtime.movieId);
    const cinema = state.cinemas.find((c) => c.id === showtime.cinemaId);
    const room = state.rooms.find((r) => r.id === showtime.roomId);
    if (!movie || !cinema || !room) throw new Error('Không tìm thấy thông tin rạp chiếu.');

    const uniqueSeatIds = Array.from(new Set(params.seatIds));
    if (uniqueSeatIds.length === 0) {
      throw new Error('Vui lòng chọn ít nhất một ghế ngồi.');
    }
    if (uniqueSeatIds.length > 8) {
      throw new Error('Mỗi giao dịch chỉ được đặt tối đa 8 ghế.');
    }

    const layout = generateSeatLayout(room.rows, room.cols, room.format);

    // Check atomic availability (conflict / double-booking prevention)
    for (const sid of uniqueSeatIds) {
      const existing = showtime.seatStates[sid];
      if (existing && existing.status === 'booked') {
        throw new Error(`Ghế ${sid} vừa được khách hàng khác đặt. Vui lòng chọn ghế khác.`);
      }
      if (
        existing &&
        existing.status === 'held' &&
        existing.heldByUid !== params.user.uid
      ) {
        throw new Error(`Ghế ${sid} đang được giữ bởi người dùng khác.`);
      }
    }

    const holdExpiresAt = new Date(Date.now() + SEAT_HOLD_DURATION_MS).toISOString();
    const bookingId = `bkg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const bookingCode = `CB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const seatItems: BookingSeatItem[] = uniqueSeatIds.map((sid) => {
      const def = layout.find((l) => l.id === sid);
      if (!def) throw new Error(`Mã ghế ${sid} không hợp lệ.`);
      showtime.seatStates[sid] = {
        seatId: sid,
        status: 'held',
        heldByUid: params.user.uid,
        heldUntil: holdExpiresAt,
        bookingId,
      };
      return {
        seatId: def.id,
        row: def.row,
        number: def.number,
        type: def.type,
        price: calculateSeatUnitPrice(showtime.basePrice, def),
      };
    });

    const subtotal = seatItems.reduce((sum, item) => sum + item.price, 0);
    const serviceFee = seatItems.length * SERVICE_FEE_PER_SEAT;
    const totalAmount = subtotal + serviceFee;

    const booking: Booking = {
      id: bookingId,
      bookingCode,
      userId: params.user.uid,
      customerName: params.user.fullName,
      customerEmail: params.user.email,
      customerPhone: params.user.phone || '0900000000',
      movieId: movie.id,
      movieTitle: movie.title,
      moviePosterUrl: movie.posterUrl,
      cinemaId: cinema.id,
      cinemaName: cinema.name,
      roomId: room.id,
      roomName: room.name,
      roomFormat: room.format,
      showtimeId: showtime.id,
      showDate: showtime.date,
      showTime: showtime.startTime,
      seats: seatItems,
      subtotal,
      discountAmount: 0,
      couponCode: null,
      serviceFee,
      totalAmount,
      paymentMethod: 'vnpay',
      paymentStatus: 'pending',
      bookingStatus: 'pending_payment',
      holdExpiresAt,
      qrPayload: `CB|${bookingCode}|${movie.title}|${uniqueSeatIds.join(',')}|PENDING`,
      createdAt: new Date().toISOString(),
    };

    state.bookings.unshift(booking);
    saveStore(state);
    return booking;
  },

  async validateCoupon(code: string, subtotal: number): Promise<{
    coupon: Coupon;
    discountAmount: number;
  }> {
    await delay(100);
    const normalized = code.trim().toUpperCase();
    const state = loadStore();
    const coupon = state.coupons.find((c) => c.code.toUpperCase() === normalized);
    if (!coupon) throw new Error('Mã giảm giá không tồn tại.');
    if (!coupon.isActive) throw new Error('Mã giảm giá hiện đang tạm khóa.');
    if (coupon.usedCount >= coupon.maxUses) throw new Error('Mã giảm giá đã hết lượt sử dụng.');
    if (new Date(coupon.expiresAt).getTime() < Date.now()) {
      throw new Error('Mã giảm giá đã hết hạn.');
    }
    if (subtotal < coupon.minOrderAmount) {
      throw new Error(
        `Đơn vé tối thiểu ${coupon.minOrderAmount.toLocaleString('vi-VN')} ₫ để áp dụng mã này.`
      );
    }
    let discountAmount =
      coupon.discountType === 'percent'
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;
    if (coupon.maxDiscountAmount) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
    discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
    return { coupon, discountAmount };
  },

  async applyCouponToBooking(bookingId: string, code: string | null): Promise<Booking> {
    await delay(100);
    const state = loadStore();
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Không tìm thấy đơn giữ vé.');
    if (booking.bookingStatus !== 'pending_payment') {
      throw new Error('Đơn đặt vé không còn ở trạng thái chờ thanh toán.');
    }

    if (!code) {
      booking.couponCode = null;
      booking.discountAmount = 0;
      booking.totalAmount = booking.subtotal + booking.serviceFee;
      saveStore(state);
      return booking;
    }

    const { coupon, discountAmount } = await this.validateCoupon(code, booking.subtotal);
    booking.couponCode = coupon.code;
    booking.discountAmount = discountAmount;
    booking.totalAmount = Math.max(0, booking.subtotal - discountAmount + booking.serviceFee);
    saveStore(state);
    return booking;
  },

  async getBookingById(bookingId: string): Promise<Booking | null> {
    await delay(80);
    return withStore((s) => s.bookings.find((b) => b.id === bookingId) ?? null);
  },

  async getBackendHealth(): Promise<{
    ok: boolean;
    firebaseAdminConfigured: boolean;
    vnpayConfigured: boolean;
  }> {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, firebaseAdminConfigured: false, vnpayConfigured: false };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      firebaseAdminConfigured?: boolean;
      vnpayConfigured?: boolean;
    };
    return {
      ok: Boolean(data.ok),
      firebaseAdminConfigured: Boolean(data.firebaseAdminConfigured),
      vnpayConfigured: Boolean(data.vnpayConfigured),
    };
  },

  async createVnpayGatewaySession(params: {
    bookingId: string;
    couponCode?: string | null;
    bankCode?: string;
    idToken?: string | null;
  }): Promise<{
    paymentUrl: string;
    vnpTxnRef: string;
    amount: number;
    booking: Booking;
  }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (params.idToken) {
      headers.Authorization = `Bearer ${params.idToken}`;
    }

    // Never send client-calculated totalAmount or paymentStatus — server computes & signs vnp_Amount
    const res = await fetch('/api/payments/vnpay/create', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        bookingId: params.bookingId,
        couponCode: params.couponCode ?? null,
        bankCode: params.bankCode,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      paymentUrl?: string;
      vnpTxnRef?: string;
      amount?: number;
      booking?: Booking;
    };

    if (!res.ok || !data.paymentUrl || !data.vnpTxnRef || !data.booking) {
      throw new Error(
        data.error || 'Không thể khởi tạo giao dịch VNPay Sandbox từ máy chủ.'
      );
    }

    return {
      paymentUrl: data.paymentUrl,
      vnpTxnRef: data.vnpTxnRef,
      amount: data.amount ?? data.booking.totalAmount,
      booking: data.booking,
    };
  },

  async fetchServerBookingStatus(
    bookingId: string,
    idToken?: string | null
  ): Promise<Booking | null> {
    if (!idToken) return null;
    const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { booking?: Booking };
    return data.booking ?? null;
  },

  async completeSandboxCheckout(params: {
    bookingId: string;
    paymentMethod: PaymentMethod;
    bankCode?: string;
    simulateSuccess?: boolean;
  }): Promise<{ booking: Booking; transaction: PaymentTransaction }> {
    if (params.paymentMethod === 'vnpay') {
      throw new Error(
        'Giao dịch VNPay chỉ được xác nhận qua VNPay IPN phía server, không xác nhận từ phía trình duyệt.'
      );
    }

    await delay(300);
    const state = loadStore();
    releaseExpiredHolds(state);

    const booking = state.bookings.find((b) => b.id === params.bookingId);
    if (!booking) throw new Error('Không tìm thấy đơn đặt vé.');
    if (booking.bookingStatus === 'expired') {
      throw new Error('Thời gian giữ ghế đã hết hạn. Vui lòng chọn lại ghế.');
    }
    if (booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid') {
      const existingTxn = state.transactions.find((t) => t.bookingId === booking.id);
      if (existingTxn) return { booking, transaction: existingTxn };
    }

    const showtime = state.showtimes.find((st) => st.id === booking.showtimeId);
    const nowIso = new Date().toISOString();
    const succeed = params.simulateSuccess !== false;

    if (!succeed) {
      booking.paymentMethod = params.paymentMethod;
      booking.paymentStatus = 'failed';
      const failedTxn: PaymentTransaction = {
        id: `txn-${Date.now()}`,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        userId: booking.userId,
        provider: params.paymentMethod,
        amount: booking.totalAmount,
        vnpTxnRef: `${booking.bookingCode.replace(/[^A-Z0-9]/g, '')}${Date.now().toString().slice(-4)}`,
        vnpBankCode: params.bankCode || 'MOMO',
        vnpResponseCode: '24',
        signatureVerified: true,
        status: 'failed',
        rawSummary: `Giao dịch bị hủy hoặc thất bại cho đơn ${booking.bookingCode}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      state.transactions.unshift(failedTxn);
      saveStore(state);
      return { booking, transaction: failedTxn };
    }

    // Atomic transition: mark seats BOOKED + booking CONFIRMED + increment coupon
    if (showtime) {
      for (const seat of booking.seats) {
        showtime.seatStates[seat.seatId] = {
          seatId: seat.seatId,
          status: 'booked',
          bookingId: booking.id,
        };
      }
    }
    if (booking.couponCode) {
      const coupon = state.coupons.find(
        (c) => c.code.toUpperCase() === booking.couponCode?.toUpperCase()
      );
      if (coupon) coupon.usedCount += 1;
    }

    booking.paymentMethod = params.paymentMethod;
    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    booking.paidAt = nowIso;
    booking.qrPayload = `CB|${booking.bookingCode}|${booking.movieTitle}|${booking.showDate} ${booking.showTime}|${booking.seats.map((s) => s.seatId).join(',')}|VERIFIED`;

    const txn: PaymentTransaction = {
      id: `txn-${Date.now()}`,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      userId: booking.userId,
      provider: params.paymentMethod,
      amount: booking.totalAmount,
      vnpTxnRef: `${booking.bookingCode.replace(/[^A-Z0-9]/g, '')}${Date.now().toString().slice(-4)}`,
      vnpTransactionNo: String(Math.floor(14000000 + Math.random() * 999999)),
      vnpBankCode: params.bankCode || 'MOMO',
      vnpResponseCode: '00',
      signatureVerified: true,
      status: 'paid',
      rawSummary: `Thanh toán ${params.paymentMethod.toUpperCase()} thành công · ${booking.bookingCode}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.transactions.unshift(txn);
    saveStore(state);
    return { booking, transaction: txn };
  },

  async releaseBookingHold(bookingId: string): Promise<void> {
    const state = loadStore();
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking || booking.bookingStatus !== 'pending_payment') return;
    const showtime = state.showtimes.find((st) => st.id === booking.showtimeId);
    if (showtime) {
      for (const s of booking.seats) {
        if (showtime.seatStates[s.seatId]?.bookingId === booking.id) {
          delete showtime.seatStates[s.seatId];
        }
      }
    }
    booking.bookingStatus = 'cancelled';
    booking.paymentStatus = 'failed';
    saveStore(state);
  },

  async getUserBookings(userId: string): Promise<Booking[]> {
    await delay(100);
    return withStore((s) =>
      s.bookings
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    );
  },

  // ---------- ADMIN QUERIES & MUTATIONS ----------
  async getAdminOverview(period: 'daily' | 'monthly' | 'yearly'): Promise<{
    summary: AdminStatsSummary;
    revenueSeries: RevenueSeriesPoint[];
    recentBookings: Booking[];
    topMovies: Array<{ movieId: string; title: string; revenue: number; tickets: number }>;
  }> {
    await delay(120);
    return withStore((s) => {
      const paidBookings = s.bookings.filter((b) => b.paymentStatus === 'paid');
      const totalRevenue = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);
      const totalTicketsSold = paidBookings.reduce((sum, b) => sum + b.seats.length, 0);
      const activeMoviesCount = s.movies.filter((m) => m.status === 'now_showing').length;

      let totalCapacity = 0;
      let occupiedSeats = 0;
      for (const st of s.showtimes.slice(0, 12)) {
        const room = s.rooms.find((r) => r.id === st.roomId);
        totalCapacity += room?.totalSeats || 90;
        occupiedSeats += Object.keys(st.seatStates).length;
      }

      const revenueSeries: RevenueSeriesPoint[] =
        period === 'daily'
          ? Array.from({ length: 7 }).map((_, idx) => {
              const dt = new Date(Date.now() - (6 - idx) * 86400000);
              const key = dt.toISOString().slice(0, 10);
              const dayBookings = paidBookings.filter((b) => b.createdAt.slice(0, 10) === key);
              return {
                label: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`,
                revenue:
                  dayBookings.reduce((sum, b) => sum + b.totalAmount, 0) +
                  (idx < 5 ? 3200000 + idx * 850000 : 0),
                tickets: dayBookings.reduce((sum, b) => sum + b.seats.length, 0) + (idx < 5 ? 18 + idx * 4 : 0),
                bookings: dayBookings.length + (idx < 5 ? 7 + idx : 0),
              };
            })
          : period === 'monthly'
          ? ['Th 7', 'Th 8', 'Th 9', 'Th 10', 'Th 11', 'Th 12'].map((label, idx) => ({
              label,
              revenue:
                48000000 +
                idx * 12500000 +
                (idx === 5 ? totalRevenue : 0),
              tickets: 280 + idx * 65 + (idx === 5 ? totalTicketsSold : 0),
              bookings: 120 + idx * 24 + (idx === 5 ? paidBookings.length : 0),
            }))
          : ['2024', '2025', '2026'].map((label, idx) => ({
              label,
              revenue: idx === 2 ? 785000000 + totalRevenue : 420000000 + idx * 140000000,
              tickets: idx === 2 ? 4300 + totalTicketsSold : 2500 + idx * 820,
              bookings: idx === 2 ? 1950 + paidBookings.length : 1120 + idx * 380,
            }));

      const movieAgg = new Map<string, { movieId: string; title: string; revenue: number; tickets: number }>();
      for (const b of paidBookings) {
        const cur = movieAgg.get(b.movieId) ?? {
          movieId: b.movieId,
          title: b.movieTitle,
          revenue: 0,
          tickets: 0,
        };
        cur.revenue += b.totalAmount;
        cur.tickets += b.seats.length;
        movieAgg.set(b.movieId, cur);
      }

      return {
        summary: {
          totalRevenue,
          totalTicketsSold,
          totalBookings: s.bookings.length,
          totalCustomers: s.customers.length,
          activeMoviesCount,
          occupancyRate: totalCapacity > 0 ? Math.round((occupiedSeats / totalCapacity) * 100) : 0,
        },
        revenueSeries,
        recentBookings: s.bookings.slice(0, 8),
        topMovies: Array.from(movieAgg.values()).sort((a, b) => b.revenue - a.revenue),
      };
    });
  },

  async createMovie(input: Omit<Movie, 'id' | 'createdAt' | 'popularityScore' | 'voteCount'>): Promise<Movie> {
    await delay(120);
    const state = loadStore();
    const movie: Movie = {
      ...input,
      id: `mov-${Date.now().toString(36)}`,
      voteCount: 0,
      popularityScore: 80,
      createdAt: new Date().toISOString(),
    };
    state.movies.unshift(movie);
    saveStore(state);
    return movie;
  },

  async updateMovie(id: string, patch: Partial<Movie>): Promise<Movie> {
    await delay(100);
    const state = loadStore();
    const idx = state.movies.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Không tìm thấy phim.');
    state.movies[idx] = { ...state.movies[idx], ...patch };
    saveStore(state);
    return state.movies[idx];
  },

  async deleteMovie(id: string): Promise<void> {
    await delay(100);
    const state = loadStore();
    state.movies = state.movies.filter((m) => m.id !== id);
    state.showtimes = state.showtimes.filter((st) => st.movieId !== id);
    saveStore(state);
  },

  async createGenre(name: string, description: string): Promise<Genre> {
    const state = loadStore();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `genre-${Date.now()}`;
    const genre: Genre = { id: `gen-${Date.now().toString(36)}`, name, slug, description };
    state.genres.push(genre);
    saveStore(state);
    return genre;
  },

  async deleteGenre(id: string): Promise<void> {
    const state = loadStore();
    state.genres = state.genres.filter((g) => g.id !== id);
    saveStore(state);
  },

  async createCinema(input: Omit<Cinema, 'id'>): Promise<Cinema> {
    const state = loadStore();
    const cinema: Cinema = { ...input, id: `cin-${Date.now().toString(36)}` };
    state.cinemas.push(cinema);
    saveStore(state);
    return cinema;
  },

  async createRoom(input: Omit<Room, 'id' | 'totalSeats'>): Promise<Room> {
    const state = loadStore();
    const room: Room = {
      ...input,
      id: `room-${Date.now().toString(36)}`,
      totalSeats: input.rows * input.cols,
    };
    state.rooms.push(room);
    saveStore(state);
    return room;
  },

  async createShowtime(input: {
    movieId: string;
    cinemaId: string;
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    basePrice: number;
    language: string;
  }): Promise<Showtime> {
    const state = loadStore();
    const cinema = state.cinemas.find((c) => c.id === input.cinemaId);
    const room = state.rooms.find((r) => r.id === input.roomId);
    if (!cinema || !room) throw new Error('Rạp hoặc phòng chiếu không hợp lệ.');
    const showtime: Showtime = {
      id: `st-${Date.now().toString(36)}`,
      movieId: input.movieId,
      cinemaId: cinema.id,
      roomId: room.id,
      city: cinema.city,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      format: room.format,
      language: input.language || 'Phụ đề Việt',
      basePrice: input.basePrice,
      seatStates: {},
      isActive: true,
    };
    state.showtimes.unshift(showtime);
    saveStore(state);
    return showtime;
  },

  async deleteShowtime(id: string): Promise<void> {
    const state = loadStore();
    state.showtimes = state.showtimes.filter((st) => st.id !== id);
    saveStore(state);
  },

  async getAllBookings(): Promise<Booking[]> {
    return withStore((s) => [...s.bookings]);
  },

  async getAllCustomers(): Promise<UserProfile[]> {
    return withStore((s) => [...s.customers]);
  },

  async getAllCoupons(): Promise<Coupon[]> {
    return withStore((s) => [...s.coupons]);
  },

  async createCoupon(input: Omit<Coupon, 'id' | 'usedCount'>): Promise<Coupon> {
    const state = loadStore();
    const normalized = input.code.trim().toUpperCase();
    if (state.coupons.some((c) => c.code.toUpperCase() === normalized)) {
      throw new Error('Mã giảm giá này đã tồn tại.');
    }
    const coupon: Coupon = {
      ...input,
      code: normalized,
      id: `cpn-${Date.now().toString(36)}`,
      usedCount: 0,
    };
    state.coupons.unshift(coupon);
    saveStore(state);
    return coupon;
  },

  async toggleCoupon(id: string): Promise<Coupon> {
    const state = loadStore();
    const cpn = state.coupons.find((c) => c.id === id);
    if (!cpn) throw new Error('Không tìm thấy mã giảm giá.');
    cpn.isActive = !cpn.isActive;
    saveStore(state);
    return cpn;
  },

  async getAllTransactions(): Promise<PaymentTransaction[]> {
    return withStore((s) => [...s.transactions]);
  },

  async registerCustomerRecord(user: UserProfile): Promise<void> {
    const state = loadStore();
    if (!state.customers.some((c) => c.email.toLowerCase() === user.email.toLowerCase())) {
      state.customers.unshift(user);
      saveStore(state);
    }
  },
};
