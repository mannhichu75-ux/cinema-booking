import crypto from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import {
  getAdminFirestore,
  isFirebaseAdminConfigured,
  type AuthenticatedCaller,
} from './firebaseAdmin';
import { ApiError } from './http';
import { buildRoomSeatDefinitions, computeServerSeatPrice, type SeatDefinition } from './seatPricing';
import {
  buildInitialShowtimeRecords,
  INITIAL_CINEMAS,
  INITIAL_MOVIES,
  INITIAL_ROOMS,
  type BackendBooking,
  type BackendCinema,
  type BackendMovie,
  type BackendRoom,
  type BackendSeatState,
  type BackendShowtime,
} from './seedCatalog';
import {
  buildVnpayPaymentUrl,
  getVnpayConfig,
  verifyVnpaySignature,
  type VnpayConfig,
} from './vnpay';

export const DEFAULT_HOLD_TTL_MS = 8 * 60 * 1000;
export const SERVICE_FEE_PER_SEAT = 5000;

export interface BackendCoupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface BackendPaymentTransaction {
  id: string;
  vnpTxnRef: string;
  bookingId: string;
  bookingCode: string;
  userId: string;
  provider: 'vnpay' | 'momo';
  amount: number;
  status: 'pending' | 'paid' | 'failed';
  vnpTransactionNo?: string;
  vnpBankCode?: string;
  vnpResponseCode?: string;
  vnpTransactionStatus?: string;
  signatureVerified: boolean;
  ipnProcessedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShowtimeQueryFilters {
  movieId?: string;
  city?: string;
  date?: string;
  cinemaId?: string;
  format?: string;
}

export interface BookingTxContext {
  getShowtime(showtimeId: string): Promise<BackendShowtime | null>;
  getMovie(movieId: string): Promise<BackendMovie | null>;
  getCinema(cinemaId: string): Promise<BackendCinema | null>;
  getRoom(roomId: string): Promise<BackendRoom | null>;
  getBooking(bookingId: string): Promise<BackendBooking | null>;
  getCouponByCode(code: string): Promise<BackendCoupon | null>;
  getPaymentTransactionByTxnRef(vnpTxnRef: string): Promise<BackendPaymentTransaction | null>;
  saveShowtimeSeatStates(
    showtimeId: string,
    seatStates: Record<string, BackendSeatState>
  ): Promise<void>;
  saveBooking(booking: BackendBooking): Promise<void>;
  saveCoupon(coupon: BackendCoupon): Promise<void>;
  savePaymentTransaction(txn: BackendPaymentTransaction): Promise<void>;
}

export interface BookingDataStore {
  listShowtimes(filters: ShowtimeQueryFilters): Promise<BackendShowtime[]>;
  getShowtimeBundle(showtimeId: string): Promise<{
    showtime: BackendShowtime;
    movie: BackendMovie;
    cinema: BackendCinema;
    room: BackendRoom;
  } | null>;
  getBookingById(bookingId: string): Promise<BackendBooking | null>;
  getPaymentTransaction(vnpTxnRef: string): Promise<BackendPaymentTransaction | null>;
  runTransaction<T>(work: (tx: BookingTxContext) => Promise<T>): Promise<T>;
}

const INITIAL_COUPONS: BackendCoupon[] = [
  {
    id: 'cpn-imax20',
    code: 'IMAX20',
    discountType: 'percent',
    discountValue: 20,
    maxDiscountAmount: 60000,
    minOrderAmount: 200000,
    maxUses: 500,
    usedCount: 118,
    expiresAt: '2027-12-31T23:59:59.000Z',
    isActive: true,
  },
  {
    id: 'cpn-cinemanew',
    code: 'CINEMA50K',
    discountType: 'fixed',
    discountValue: 50000,
    minOrderAmount: 300000,
    maxUses: 300,
    usedCount: 74,
    expiresAt: '2027-12-31T23:59:59.000Z',
    isActive: true,
  },
];

export class FirestoreBookingDataStore implements BookingDataStore {
  private readonly db: Firestore;

  constructor(db?: Firestore) {
    this.db = db ?? getAdminFirestore();
  }

  async listShowtimes(filters: ShowtimeQueryFilters): Promise<BackendShowtime[]> {
    let queryRef: FirebaseFirestore.Query = this.db
      .collection('showtimes')
      .where('isActive', '==', true);

    if (filters.movieId) queryRef = queryRef.where('movieId', '==', filters.movieId);
    if (filters.city) queryRef = queryRef.where('city', '==', filters.city);
    if (filters.date) queryRef = queryRef.where('date', '==', filters.date);
    if (filters.cinemaId) queryRef = queryRef.where('cinemaId', '==', filters.cinemaId);
    if (filters.format) queryRef = queryRef.where('format', '==', filters.format);

    const snap = await queryRef.limit(100).get();
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BackendShowtime, 'id'>) }))
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }

  async getShowtimeBundle(showtimeId: string) {
    const stSnap = await this.db.collection('showtimes').doc(showtimeId).get();
    if (!stSnap.exists) return null;
    const showtime = { id: stSnap.id, ...(stSnap.data() as Omit<BackendShowtime, 'id'>) };

    const [movSnap, cinSnap, rmSnap] = await Promise.all([
      this.db.collection('movies').doc(showtime.movieId).get(),
      this.db.collection('cinemas').doc(showtime.cinemaId).get(),
      this.db.collection('rooms').doc(showtime.roomId).get(),
    ]);

    if (!movSnap.exists || !cinSnap.exists || !rmSnap.exists) return null;
    return {
      showtime,
      movie: { id: movSnap.id, ...(movSnap.data() as Omit<BackendMovie, 'id'>) },
      cinema: { id: cinSnap.id, ...(cinSnap.data() as Omit<BackendCinema, 'id'>) },
      room: { id: rmSnap.id, ...(rmSnap.data() as Omit<BackendRoom, 'id'>) },
    };
  }

  async getBookingById(bookingId: string): Promise<BackendBooking | null> {
    const snap = await this.db.collection('bookings').doc(bookingId).get();
    return snap.exists
      ? { id: snap.id, ...(snap.data() as Omit<BackendBooking, 'id'>) }
      : null;
  }

  async getPaymentTransaction(vnpTxnRef: string): Promise<BackendPaymentTransaction | null> {
    const snap = await this.db.collection('paymentTransactions').doc(vnpTxnRef).get();
    return snap.exists
      ? { id: snap.id, ...(snap.data() as Omit<BackendPaymentTransaction, 'id'>) }
      : null;
  }

  async runTransaction<T>(work: (tx: BookingTxContext) => Promise<T>): Promise<T> {
    return this.db.runTransaction(async (firestoreTx: Transaction) => {
      const ctx: BookingTxContext = {
        getShowtime: async (id) => {
          const snap = await firestoreTx.get(this.db.collection('showtimes').doc(id));
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendShowtime, 'id'>) }
            : null;
        },
        getMovie: async (id) => {
          const snap = await firestoreTx.get(this.db.collection('movies').doc(id));
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendMovie, 'id'>) }
            : null;
        },
        getCinema: async (id) => {
          const snap = await firestoreTx.get(this.db.collection('cinemas').doc(id));
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendCinema, 'id'>) }
            : null;
        },
        getRoom: async (id) => {
          const snap = await firestoreTx.get(this.db.collection('rooms').doc(id));
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendRoom, 'id'>) }
            : null;
        },
        getBooking: async (id) => {
          const snap = await firestoreTx.get(this.db.collection('bookings').doc(id));
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendBooking, 'id'>) }
            : null;
        },
        getCouponByCode: async (code) => {
          const q = this.db
            .collection('coupons')
            .where('code', '==', code.trim().toUpperCase())
            .limit(1);
          const snap = await firestoreTx.get(q);
          if (snap.empty) return null;
          const doc = snap.docs[0];
          return { id: doc.id, ...(doc.data() as Omit<BackendCoupon, 'id'>) };
        },
        getPaymentTransactionByTxnRef: async (vnpTxnRef) => {
          const snap = await firestoreTx.get(
            this.db.collection('paymentTransactions').doc(vnpTxnRef)
          );
          return snap.exists
            ? { id: snap.id, ...(snap.data() as Omit<BackendPaymentTransaction, 'id'>) }
            : null;
        },
        saveShowtimeSeatStates: async (id, seatStates) => {
          firestoreTx.update(this.db.collection('showtimes').doc(id), { seatStates });
        },
        saveBooking: async (booking) => {
          firestoreTx.set(this.db.collection('bookings').doc(booking.id), booking);
        },
        saveCoupon: async (coupon) => {
          firestoreTx.set(this.db.collection('coupons').doc(coupon.id), coupon);
        },
        savePaymentTransaction: async (txn) => {
          firestoreTx.set(this.db.collection('paymentTransactions').doc(txn.vnpTxnRef), txn);
        },
      };
      return work(ctx);
    });
  }
}

export class MemoryBookingDataStore implements BookingDataStore {
  private showtimes: Record<string, BackendShowtime>;
  private movies: Record<string, BackendMovie>;
  private cinemas: Record<string, BackendCinema>;
  private rooms: Record<string, BackendRoom>;
  private bookings: Record<string, BackendBooking>;
  private coupons: Record<string, BackendCoupon>;
  private transactions: Record<string, BackendPaymentTransaction>;
  private txChain: Promise<unknown> = Promise.resolve();

  constructor(seed?: {
    showtimes?: Record<string, BackendShowtime>;
    bookings?: Record<string, BackendBooking>;
    coupons?: BackendCoupon[];
  }) {
    this.showtimes = seed?.showtimes
      ? structuredClone(seed.showtimes)
      : buildInitialShowtimeRecords();
    this.movies = Object.fromEntries(INITIAL_MOVIES.map((m) => [m.id, structuredClone(m)]));
    this.cinemas = Object.fromEntries(INITIAL_CINEMAS.map((c) => [c.id, structuredClone(c)]));
    this.rooms = Object.fromEntries(INITIAL_ROOMS.map((r) => [r.id, structuredClone(r)]));
    this.bookings = seed?.bookings ? structuredClone(seed.bookings) : {};
    const couponList = seed?.coupons ?? INITIAL_COUPONS;
    this.coupons = Object.fromEntries(couponList.map((c) => [c.id, structuredClone(c)]));
    this.transactions = {};
  }

  async listShowtimes(filters: ShowtimeQueryFilters): Promise<BackendShowtime[]> {
    return Object.values(this.showtimes)
      .filter((st) => {
        if (!st.isActive) return false;
        if (filters.movieId && st.movieId !== filters.movieId) return false;
        if (filters.city && st.city !== filters.city) return false;
        if (filters.date && st.date !== filters.date) return false;
        if (filters.cinemaId && st.cinemaId !== filters.cinemaId) return false;
        if (filters.format && st.format !== filters.format) return false;
        return true;
      })
      .map((st) => structuredClone(st))
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }

  async getShowtimeBundle(showtimeId: string) {
    const showtime = this.showtimes[showtimeId];
    if (!showtime) return null;
    const movie = this.movies[showtime.movieId];
    const cinema = this.cinemas[showtime.cinemaId];
    const room = this.rooms[showtime.roomId];
    if (!movie || !cinema || !room) return null;
    return {
      showtime: structuredClone(showtime),
      movie: structuredClone(movie),
      cinema: structuredClone(cinema),
      room: structuredClone(room),
    };
  }

  async getBookingById(bookingId: string): Promise<BackendBooking | null> {
    return this.bookings[bookingId] ? structuredClone(this.bookings[bookingId]) : null;
  }

  async getPaymentTransaction(vnpTxnRef: string): Promise<BackendPaymentTransaction | null> {
    return this.transactions[vnpTxnRef]
      ? structuredClone(this.transactions[vnpTxnRef])
      : null;
  }

  async runTransaction<T>(work: (tx: BookingTxContext) => Promise<T>): Promise<T> {
    const next = this.txChain.then(async () => {
      const snapShowtimes = structuredClone(this.showtimes);
      const snapBookings = structuredClone(this.bookings);
      const snapCoupons = structuredClone(this.coupons);
      const snapTxns = structuredClone(this.transactions);

      const stagedShowtimes = structuredClone(this.showtimes);
      const stagedBookings = structuredClone(this.bookings);
      const stagedCoupons = structuredClone(this.coupons);
      const stagedTxns = structuredClone(this.transactions);

      const ctx: BookingTxContext = {
        getShowtime: async (id) =>
          stagedShowtimes[id] ? structuredClone(stagedShowtimes[id]) : null,
        getMovie: async (id) => (this.movies[id] ? structuredClone(this.movies[id]) : null),
        getCinema: async (id) => (this.cinemas[id] ? structuredClone(this.cinemas[id]) : null),
        getRoom: async (id) => (this.rooms[id] ? structuredClone(this.rooms[id]) : null),
        getBooking: async (id) =>
          stagedBookings[id] ? structuredClone(stagedBookings[id]) : null,
        getCouponByCode: async (code) => {
          const normalized = code.trim().toUpperCase();
          const found = Object.values(stagedCoupons).find(
            (c) => c.code.toUpperCase() === normalized
          );
          return found ? structuredClone(found) : null;
        },
        getPaymentTransactionByTxnRef: async (ref) =>
          stagedTxns[ref] ? structuredClone(stagedTxns[ref]) : null,
        saveShowtimeSeatStates: async (id, seatStates) => {
          if (!stagedShowtimes[id]) {
            throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu.');
          }
          stagedShowtimes[id].seatStates = structuredClone(seatStates);
        },
        saveBooking: async (booking) => {
          stagedBookings[booking.id] = structuredClone(booking);
        },
        saveCoupon: async (coupon) => {
          stagedCoupons[coupon.id] = structuredClone(coupon);
        },
        savePaymentTransaction: async (txn) => {
          stagedTxns[txn.vnpTxnRef] = structuredClone(txn);
        },
      };

      try {
        const result = await work(ctx);
        this.showtimes = stagedShowtimes;
        this.bookings = stagedBookings;
        this.coupons = stagedCoupons;
        this.transactions = stagedTxns;
        return result;
      } catch (err) {
        this.showtimes = snapShowtimes;
        this.bookings = snapBookings;
        this.coupons = snapCoupons;
        this.transactions = snapTxns;
        throw err;
      }
    });

    this.txChain = next.catch(() => undefined);
    return next;
  }
}

export function pruneExpiredSeatHolds(
  seatStates: Record<string, BackendSeatState>,
  nowMs: number
): Record<string, BackendSeatState> {
  const cleaned: Record<string, BackendSeatState> = {};
  for (const [seatId, state] of Object.entries(seatStates)) {
    if (state.status === 'held' && state.heldUntil) {
      const exp = new Date(state.heldUntil).getTime();
      if (Number.isNaN(exp) || exp <= nowMs) {
        continue;
      }
    }
    cleaned[seatId] = state;
  }
  return cleaned;
}

function evaluateServerCoupon(
  coupon: BackendCoupon,
  subtotal: number,
  nowMs: number
): number {
  if (!coupon.isActive) throw new ApiError(400, 'COUPON_INACTIVE', 'Mã giảm giá đã tạm khóa.');
  if (coupon.usedCount >= coupon.maxUses) {
    throw new ApiError(400, 'COUPON_EXHAUSTED', 'Mã giảm giá đã hết lượt sử dụng.');
  }
  if (new Date(coupon.expiresAt).getTime() < nowMs) {
    throw new ApiError(400, 'COUPON_EXPIRED', 'Mã giảm giá đã hết hạn.');
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      'COUPON_MIN_ORDER',
      `Đơn tối thiểu ${coupon.minOrderAmount.toLocaleString('vi-VN')} ₫ để áp dụng mã.`
    );
  }
  let discount =
    coupon.discountType === 'percent'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  if (coupon.maxDiscountAmount) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  return Math.min(subtotal, Math.max(0, discount));
}

export interface VnpayIpnResult {
  RspCode: '00' | '01' | '02' | '04' | '97' | '99';
  Message: string;
}

export class BookingEngine {
  private readonly store: BookingDataStore;
  private readonly nowFn: () => number;

  constructor(store: BookingDataStore, nowFn: () => number = () => Date.now()) {
    this.store = store;
    this.nowFn = nowFn;
  }

  async getAuthorizedBooking(params: {
    bookingId: string;
    caller: AuthenticatedCaller;
  }): Promise<BackendBooking> {
    if (!params.bookingId) {
      throw new ApiError(400, 'MISSING_BOOKING_ID', 'Thiếu mã đơn đặt vé.');
    }
    const booking = await this.store.getBookingById(params.bookingId);
    if (!booking) {
      throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
    }
    if (booking.userId !== params.caller.uid && params.caller.role !== 'admin') {
      throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập đơn đặt vé này.');
    }
    return booking;
  }

  async listShowtimes(filters: ShowtimeQueryFilters): Promise<BackendShowtime[]> {
    return this.store.listShowtimes(filters);
  }

  async getSeatMap(showtimeId: string): Promise<{
    showtime: BackendShowtime;
    movie: BackendMovie;
    cinema: BackendCinema;
    room: BackendRoom;
    seats: Array<
      SeatDefinition & {
        unitPrice: number;
        status: 'available' | 'held' | 'booked';
        heldByUid?: string;
        heldUntil?: string;
      }
    >;
  }> {
    const bundle = await this.store.getShowtimeBundle(showtimeId);
    if (!bundle) {
      throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu.');
    }

    const nowMs = this.nowFn();
    const activeStates = pruneExpiredSeatHolds(bundle.showtime.seatStates || {}, nowMs);
    const definitions = buildRoomSeatDefinitions(
      bundle.room.rows,
      bundle.room.cols,
      bundle.room.format
    );

    const seats = definitions.map((def) => {
      const st = activeStates[def.id];
      return {
        ...def,
        unitPrice: computeServerSeatPrice(bundle.showtime.basePrice, def),
        status: st ? st.status : ('available' as const),
        heldByUid: st?.status === 'held' ? st.heldByUid : undefined,
        heldUntil: st?.status === 'held' ? st.heldUntil : undefined,
      };
    });

    return {
      ...bundle,
      showtime: {
        ...bundle.showtime,
        seatStates: activeStates,
      },
      seats,
    };
  }

  async holdSeats(params: {
    showtimeId: string;
    seatIds: string[];
    caller: AuthenticatedCaller;
    holdTtlMs?: number;
  }): Promise<BackendBooking> {
    const uniqueSeatIds = Array.from(
      new Set((params.seatIds || []).map((s) => String(s).trim().toUpperCase()).filter(Boolean))
    );

    if (uniqueSeatIds.length === 0) {
      throw new ApiError(400, 'EMPTY_SEATS', 'Vui lòng chọn ít nhất một ghế ngồi.');
    }
    if (uniqueSeatIds.length > 8) {
      throw new ApiError(400, 'TOO_MANY_SEATS', 'Mỗi đơn đặt vé tối đa 8 ghế.');
    }

    const holdTtlMs = params.holdTtlMs ?? DEFAULT_HOLD_TTL_MS;

    return this.store.runTransaction(async (tx) => {
      const showtime = await tx.getShowtime(params.showtimeId);
      if (!showtime || !showtime.isActive) {
        throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Suất chiếu không tồn tại hoặc đã đóng.');
      }

      const [movie, cinema, room] = await Promise.all([
        tx.getMovie(showtime.movieId),
        tx.getCinema(showtime.cinemaId),
        tx.getRoom(showtime.roomId),
      ]);

      if (!movie || !cinema || !room) {
        throw new ApiError(404, 'CATALOG_INCOMPLETE', 'Không tìm thấy thông tin phim hoặc rạp.');
      }

      const nowMs = this.nowFn();
      const seatStates = pruneExpiredSeatHolds(showtime.seatStates || {}, nowMs);
      const definitions = buildRoomSeatDefinitions(room.rows, room.cols, room.format);

      for (const seatId of uniqueSeatIds) {
        const def = definitions.find((d) => d.id === seatId);
        if (!def) {
          throw new ApiError(400, 'INVALID_SEAT_ID', `Mã ghế ${seatId} không hợp lệ.`);
        }
        const existingState = seatStates[seatId];
        if (existingState?.status === 'booked') {
          throw new ApiError(
            409,
            'SEAT_ALREADY_BOOKED',
            `Ghế ${seatId} đã được đặt. Vui lòng chọn ghế khác.`
          );
        }
        if (existingState?.status === 'held' && existingState.heldByUid !== params.caller.uid) {
          throw new ApiError(
            409,
            'SEAT_ALREADY_HELD',
            `Ghế ${seatId} đang được khách hàng khác giữ chỗ.`
          );
        }
      }

      const nowIso = new Date(nowMs).toISOString();
      const holdExpiresAt = new Date(nowMs + holdTtlMs).toISOString();
      const bookingId = `bkg-${crypto.randomUUID().slice(0, 12)}`;
      const bookingCode = `CB-${new Date(nowMs).getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

      const seatItems = uniqueSeatIds.map((seatId) => {
        const def = definitions.find((d) => d.id === seatId)!;
        seatStates[seatId] = {
          seatId,
          status: 'held',
          heldByUid: params.caller.uid,
          heldUntil: holdExpiresAt,
          bookingId,
        };
        return {
          seatId: def.id,
          row: def.row,
          number: def.number,
          type: def.type,
          price: computeServerSeatPrice(showtime.basePrice, def),
        };
      });

      const subtotal = seatItems.reduce((sum, item) => sum + item.price, 0);
      const serviceFee = seatItems.length * SERVICE_FEE_PER_SEAT;
      const totalAmount = subtotal + serviceFee;

      const booking: BackendBooking = {
        id: bookingId,
        bookingCode,
        userId: params.caller.uid,
        customerName: params.caller.fullName,
        customerEmail: params.caller.email,
        customerPhone: '',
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
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await tx.saveShowtimeSeatStates(showtime.id, seatStates);
      await tx.saveBooking(booking);
      return booking;
    });
  }

  async confirmBooking(params: {
    bookingId: string;
    caller: AuthenticatedCaller;
    paymentMethod?: 'vnpay' | 'momo';
  }): Promise<BackendBooking> {
    if (!params.bookingId) {
      throw new ApiError(400, 'MISSING_BOOKING_ID', 'Thiếu mã đơn đặt vé.');
    }

    return this.store.runTransaction(async (tx) => {
      const booking = await tx.getBooking(params.bookingId);
      if (!booking) {
        throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
      }

      if (booking.userId !== params.caller.uid && params.caller.role !== 'admin') {
        throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền xác nhận đơn đặt vé này.');
      }

      if (booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid') {
        return booking;
      }

      if (booking.bookingStatus === 'cancelled') {
        throw new ApiError(409, 'BOOKING_CANCELLED', 'Đơn giữ ghế đã bị hủy trước đó.');
      }

      const showtime = await tx.getShowtime(booking.showtimeId);
      if (!showtime) {
        throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Suất chiếu không còn tồn tại.');
      }

      const nowMs = this.nowFn();
      const nowIso = new Date(nowMs).toISOString();
      const holdExpiryMs = new Date(booking.holdExpiresAt).getTime();

      if (booking.bookingStatus === 'expired' || holdExpiryMs <= nowMs) {
        const cleaned = pruneExpiredSeatHolds(showtime.seatStates || {}, nowMs);
        booking.bookingStatus = 'expired';
        booking.paymentStatus = 'expired';
        booking.updatedAt = nowIso;
        await tx.saveShowtimeSeatStates(showtime.id, cleaned);
        await tx.saveBooking(booking);
        throw new ApiError(
          410,
          'HOLD_EXPIRED',
          'Thời gian giữ ghế đã hết hạn. Vui lòng chọn lại ghế.'
        );
      }

      const seatStates = pruneExpiredSeatHolds(showtime.seatStates || {}, nowMs);

      for (const seat of booking.seats) {
        const current = seatStates[seat.seatId];
        if (current?.status === 'booked' && current.bookingId !== booking.id) {
          throw new ApiError(
            409,
            'SEAT_ALREADY_BOOKED',
            `Ghế ${seat.seatId} đã được đặt bởi giao dịch khác.`
          );
        }
        if (
          current?.status === 'held' &&
          current.bookingId !== booking.id &&
          current.heldByUid !== booking.userId
        ) {
          throw new ApiError(
            409,
            'SEAT_CONFLICT',
            `Ghế ${seat.seatId} đang được giữ bởi người dùng khác.`
          );
        }
        seatStates[seat.seatId] = {
          seatId: seat.seatId,
          status: 'booked',
          bookingId: booking.id,
        };
      }

      booking.paymentMethod = params.paymentMethod || booking.paymentMethod;
      booking.bookingStatus = 'confirmed';
      booking.paymentStatus = 'paid';
      booking.paidAt = nowIso;
      booking.updatedAt = nowIso;
      booking.qrPayload = `CB|${booking.bookingCode}|${booking.movieTitle}|${booking.showDate} ${booking.showTime}|${booking.seats
        .map((s) => s.seatId)
        .join(',')}|VERIFIED`;

      await tx.saveShowtimeSeatStates(showtime.id, seatStates);
      await tx.saveBooking(booking);
      return booking;
    });
  }

  async releaseSeatHold(params: {
    bookingId: string;
    caller: AuthenticatedCaller;
  }): Promise<BackendBooking> {
    if (!params.bookingId) {
      throw new ApiError(400, 'MISSING_BOOKING_ID', 'Thiếu mã đơn đặt vé.');
    }

    return this.store.runTransaction(async (tx) => {
      const booking = await tx.getBooking(params.bookingId);
      if (!booking) {
        throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
      }

      if (booking.userId !== params.caller.uid && params.caller.role !== 'admin') {
        throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền hủy giữ ghế của đơn này.');
      }

      if (booking.bookingStatus === 'confirmed') {
        throw new ApiError(
          409,
          'ALREADY_CONFIRMED',
          'Đơn vé đã được xác nhận thanh toán, không thể hủy giữ ghế.'
        );
      }

      const showtime = await tx.getShowtime(booking.showtimeId);
      const nowIso = new Date(this.nowFn()).toISOString();

      if (showtime) {
        const seatStates = { ...(showtime.seatStates || {}) };
        for (const s of booking.seats) {
          if (seatStates[s.seatId]?.bookingId === booking.id) {
            delete seatStates[s.seatId];
          }
        }
        await tx.saveShowtimeSeatStates(showtime.id, seatStates);
      }

      booking.bookingStatus = 'cancelled';
      booking.paymentStatus = 'failed';
      booking.updatedAt = nowIso;
      await tx.saveBooking(booking);
      return booking;
    });
  }

  // ---------- VNPAY PAYMENT GATEWAY WORKFLOW ----------
  async createVnpayPayment(params: {
    bookingId: string;
    caller: AuthenticatedCaller;
    couponCode?: string | null;
    bankCode?: string;
    ipAddr: string;
    configOverride?: VnpayConfig;
  }): Promise<{
    paymentUrl: string;
    vnpTxnRef: string;
    amount: number;
    booking: BackendBooking;
  }> {
    const config = params.configOverride ?? getVnpayConfig();

    return this.store.runTransaction(async (tx) => {
      const booking = await tx.getBooking(params.bookingId);
      if (!booking) {
        throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
      }

      if (booking.userId !== params.caller.uid && params.caller.role !== 'admin') {
        throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền thanh toán đơn này.');
      }

      if (booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid') {
        throw new ApiError(409, 'ALREADY_PAID', 'Đơn đặt vé này đã được thanh toán.');
      }

      const nowMs = this.nowFn();
      if (
        booking.bookingStatus !== 'pending_payment' ||
        new Date(booking.holdExpiresAt).getTime() <= nowMs
      ) {
        throw new ApiError(
          410,
          'HOLD_EXPIRED',
          'Thời gian giữ ghế đã hết hạn. Vui lòng chọn lại ghế.'
        );
      }

      // Always recompute total server-side from booking seats + validated coupon
      const serverSubtotal = booking.seats.reduce((s, item) => s + item.price, 0);
      const serverServiceFee = booking.seats.length * SERVICE_FEE_PER_SEAT;
      let discountAmount = 0;
      let appliedCouponCode: string | null = null;

      const requestedCode = params.couponCode?.trim().toUpperCase();
      if (requestedCode) {
        const coupon = await tx.getCouponByCode(requestedCode);
        if (!coupon) {
          throw new ApiError(404, 'COUPON_NOT_FOUND', 'Mã giảm giá không tồn tại.');
        }
        discountAmount = evaluateServerCoupon(coupon, serverSubtotal, nowMs);
        appliedCouponCode = coupon.code;
      }

      const serverTotal = Math.max(0, serverSubtotal - discountAmount + serverServiceFee);
      const nowIso = new Date(nowMs).toISOString();

      booking.subtotal = serverSubtotal;
      booking.serviceFee = serverServiceFee;
      booking.discountAmount = discountAmount;
      booking.couponCode = appliedCouponCode;
      booking.totalAmount = serverTotal;
      booking.paymentMethod = 'vnpay';
      booking.updatedAt = nowIso;

      const vnpTxnRef = `${booking.bookingCode.replace(/[^A-Z0-9]/g, '')}${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const txn: BackendPaymentTransaction = {
        id: vnpTxnRef,
        vnpTxnRef,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        userId: booking.userId,
        provider: 'vnpay',
        amount: serverTotal,
        status: 'pending',
        vnpBankCode: params.bankCode || undefined,
        signatureVerified: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await tx.saveBooking(booking);
      await tx.savePaymentTransaction(txn);

      const paymentUrl = buildVnpayPaymentUrl({
        config,
        txnRef: vnpTxnRef,
        amountVnd: serverTotal,
        orderInfo: `Thanh toan ve ${booking.bookingCode}`,
        ipAddr: params.ipAddr,
        bankCode: params.bankCode,
        now: new Date(nowMs),
        expireAt: new Date(booking.holdExpiresAt),
      });

      return { paymentUrl, vnpTxnRef, amount: serverTotal, booking };
    });
  }

  // Return URL ONLY verifies signature and reads current server state — NEVER confirms booking!
  async inspectVnpayReturn(params: {
    query: Record<string, string | number | undefined | null>;
    hashSecret?: string;
  }): Promise<{
    signatureValid: boolean;
    vnpTxnRef: string;
    vnpResponseCode: string;
    booking: BackendBooking | null;
    transaction: BackendPaymentTransaction | null;
  }> {
    const secret = params.hashSecret ?? getVnpayConfig().hashSecret;
    const signatureValid = verifyVnpaySignature(params.query, secret);
    const vnpTxnRef = String(params.query.vnp_TxnRef ?? '').trim();
    const vnpResponseCode = String(params.query.vnp_ResponseCode ?? '').trim();

    if (!vnpTxnRef) {
      return {
        signatureValid: false,
        vnpTxnRef: '',
        vnpResponseCode,
        booking: null,
        transaction: null,
      };
    }

    const txn = await this.store.getPaymentTransaction(vnpTxnRef);
    const booking = txn ? await this.store.getBookingById(txn.bookingId) : null;

    return {
      signatureValid,
      vnpTxnRef,
      vnpResponseCode,
      booking,
      transaction: txn,
    };
  }

  // IPN is the ONLY authoritative confirmation path for VNPay transactions
  async processVnpayIpn(params: {
    query: Record<string, string | number | undefined | null>;
    hashSecret?: string;
  }): Promise<VnpayIpnResult> {
    const secret = params.hashSecret ?? getVnpayConfig().hashSecret;

    // 1. Verify HMAC-SHA512 checksum using server secret
    if (!verifyVnpaySignature(params.query, secret)) {
      return { RspCode: '97', Message: 'Checksum failed' };
    }

    const vnpTxnRef = String(params.query.vnp_TxnRef ?? '').trim();
    const vnpAmountMinor = Number(params.query.vnp_Amount ?? 0);
    const vnpResponseCode = String(params.query.vnp_ResponseCode ?? '').trim();
    const vnpTransactionStatus = String(
      params.query.vnp_TransactionStatus ?? vnpResponseCode
    ).trim();
    const vnpTransactionNo = String(params.query.vnp_TransactionNo ?? '').trim();
    const vnpBankCode = String(params.query.vnp_BankCode ?? '').trim();

    if (!vnpTxnRef) {
      return { RspCode: '01', Message: 'Order not found' };
    }

    try {
      return await this.store.runTransaction(async (tx) => {
        const txn = await tx.getPaymentTransactionByTxnRef(vnpTxnRef);
        if (!txn) {
          return { RspCode: '01', Message: 'Order not found' };
        }

        // 2. Verify exact order amount in VND * 100
        if (!Number.isFinite(vnpAmountMinor) || Math.round(txn.amount * 100) !== vnpAmountMinor) {
          return { RspCode: '04', Message: 'Invalid amount' };
        }

        // 3. Idempotency guard: reject duplicate callbacks cleanly with RspCode '02'
        if (txn.status !== 'pending') {
          return {
            RspCode: '02',
            Message: 'This order has been updated to the payment status',
          };
        }

        const booking = await tx.getBooking(txn.bookingId);
        if (!booking) {
          return { RspCode: '01', Message: 'Order not found' };
        }

        const nowMs = this.nowFn();
        const nowIso = new Date(nowMs).toISOString();
        const isGatewaySuccess =
          vnpResponseCode === '00' && vnpTransactionStatus === '00';

        txn.signatureVerified = true;
        txn.vnpResponseCode = vnpResponseCode;
        txn.vnpTransactionStatus = vnpTransactionStatus;
        txn.vnpTransactionNo = vnpTransactionNo || undefined;
        txn.vnpBankCode = vnpBankCode || txn.vnpBankCode;
        txn.ipnProcessedAt = nowIso;
        txn.updatedAt = nowIso;

        if (!isGatewaySuccess) {
          txn.status = 'failed';
          booking.paymentStatus = 'failed';
          booking.updatedAt = nowIso;
          await tx.savePaymentTransaction(txn);
          await tx.saveBooking(booking);
          return { RspCode: '00', Message: 'Confirm Success' };
        }

        const showtime = await tx.getShowtime(booking.showtimeId);
        if (!showtime) {
          txn.status = 'failed';
          booking.paymentStatus = 'failed';
          booking.updatedAt = nowIso;
          await tx.savePaymentTransaction(txn);
          await tx.saveBooking(booking);
          return { RspCode: '00', Message: 'Confirm Success' };
        }

        const seatStates = pruneExpiredSeatHolds(showtime.seatStates || {}, nowMs);

        // Verify none of the seats were claimed by another confirmed booking
        for (const seat of booking.seats) {
          const cur = seatStates[seat.seatId];
          if (cur?.status === 'booked' && cur.bookingId !== booking.id) {
            txn.status = 'failed';
            booking.bookingStatus = 'expired';
            booking.paymentStatus = 'failed';
            booking.updatedAt = nowIso;
            await tx.savePaymentTransaction(txn);
            await tx.saveBooking(booking);
            return { RspCode: '00', Message: 'Confirm Success' };
          }
          if (
            cur?.status === 'held' &&
            cur.bookingId !== booking.id &&
            cur.heldByUid !== booking.userId
          ) {
            txn.status = 'failed';
            booking.bookingStatus = 'expired';
            booking.paymentStatus = 'failed';
            booking.updatedAt = nowIso;
            await tx.savePaymentTransaction(txn);
            await tx.saveBooking(booking);
            return { RspCode: '00', Message: 'Confirm Success' };
          }
        }

        // Transition all seats to BOOKED and confirm booking
        for (const seat of booking.seats) {
          seatStates[seat.seatId] = {
            seatId: seat.seatId,
            status: 'booked',
            bookingId: booking.id,
          };
        }

        if (booking.couponCode) {
          const coupon = await tx.getCouponByCode(booking.couponCode);
          if (coupon) {
            coupon.usedCount += 1;
            await tx.saveCoupon(coupon);
          }
        }

        txn.status = 'paid';
        booking.paymentStatus = 'paid';
        booking.bookingStatus = 'confirmed';
        booking.paidAt = nowIso;
        booking.updatedAt = nowIso;
        booking.qrPayload = `CB|${booking.bookingCode}|${booking.movieTitle}|${booking.showDate} ${booking.showTime}|${booking.seats
          .map((s) => s.seatId)
          .join(',')}|VERIFIED`;

        await tx.saveShowtimeSeatStates(showtime.id, seatStates);
        await tx.saveBooking(booking);
        await tx.savePaymentTransaction(txn);

        return { RspCode: '00', Message: 'Confirm Success' };
      });
    } catch (err) {
      console.error('VNPay IPN transaction error:', err);
      return { RspCode: '99', Message: 'Unknown error' };
    }
  }
}

let sharedEngine: BookingEngine | null = null;

export function getBookingEngine(): BookingEngine {
  if (!sharedEngine) {
    const store = isFirebaseAdminConfigured()
      ? new FirestoreBookingDataStore()
      : new MemoryBookingDataStore();
    sharedEngine = new BookingEngine(store);
  }
  return sharedEngine;
}
