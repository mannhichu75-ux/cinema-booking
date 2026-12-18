import type { RoomFormat } from './seatPricing';

export interface BackendMovie {
  id: string;
  title: string;
  posterUrl: string;
  status: 'now_showing' | 'coming_soon' | 'ended';
  durationMinutes: number;
  ageRating: string;
  language: string;
}

export interface BackendCinema {
  id: string;
  name: string;
  city: string;
  address: string;
}

export interface BackendRoom {
  id: string;
  cinemaId: string;
  name: string;
  format: RoomFormat;
  rows: number;
  cols: number;
  totalSeats: number;
}

export interface BackendSeatState {
  seatId: string;
  status: 'held' | 'booked';
  heldByUid?: string;
  heldUntil?: string;
  bookingId?: string;
}

export interface BackendShowtime {
  id: string;
  movieId: string;
  cinemaId: string;
  roomId: string;
  city: string;
  date: string;
  startTime: string;
  endTime: string;
  format: RoomFormat;
  language: string;
  basePrice: number;
  seatStates: Record<string, BackendSeatState>;
  isActive: boolean;
}

export interface BackendBooking {
  id: string;
  bookingCode: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  movieId: string;
  movieTitle: string;
  moviePosterUrl: string;
  cinemaId: string;
  cinemaName: string;
  roomId: string;
  roomName: string;
  roomFormat: RoomFormat;
  showtimeId: string;
  showDate: string;
  showTime: string;
  seats: Array<{
    seatId: string;
    row: string;
    number: number;
    type: 'standard' | 'vip' | 'couple';
    price: number;
  }>;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  serviceFee: number;
  totalAmount: number;
  paymentMethod: 'vnpay' | 'momo';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'expired';
  bookingStatus: 'pending_payment' | 'confirmed' | 'cancelled' | 'expired';
  holdExpiresAt: string;
  qrPayload: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

function getUpcomingDateStrings(days = 5): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < days; i++) {
    const dt = new Date(now);
    dt.setDate(now.getDate() + i);
    out.push(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`
    );
  }
  return out;
}

export const INITIAL_MOVIES: BackendMovie[] = [
  {
    id: 'mov-eclipse-protocol',
    title: 'Nhật Thực Đỏ: Giao Thức Cuối',
    posterUrl: '/src/assets/images/cinema_poster_eclipse_1797567873099.jpg',
    status: 'now_showing',
    durationMinutes: 142,
    ageRating: 'T16',
    language: 'Phụ đề Việt / Dolby Atmos',
  },
  {
    id: 'mov-blood-ember',
    title: 'Tro Tàn Vương Triều',
    posterUrl: '/src/assets/images/cinema_poster_ember_1797567872597.jpg',
    status: 'now_showing',
    durationMinutes: 156,
    ageRating: 'T18',
    language: 'Tiếng Việt / Phụ đề Anh',
  },
  {
    id: 'mov-neon-runner',
    title: 'Đường Đua Neon 2099',
    posterUrl: '/src/assets/images/cinema_poster_cyberpunk_1797567872664.jpg',
    status: 'now_showing',
    durationMinutes: 118,
    ageRating: 'T13',
    language: 'Phụ đề Việt / Lồng tiếng',
  },
  {
    id: 'mov-crimson-lighthouse',
    title: 'Ngọn Hải Đăng Đen',
    posterUrl: '/src/assets/images/cinema_poster_abyss_1797567871844.jpg',
    status: 'now_showing',
    durationMinutes: 112,
    ageRating: 'T18',
    language: 'Tiếng Việt / Dolby 7.1',
  },
  {
    id: 'mov-midnight-rain',
    title: 'Dạ Khúc Dưới Mưa Đêm',
    posterUrl: '/src/assets/images/cinema_poster_nocturne_1797567873127.jpg',
    status: 'now_showing',
    durationMinutes: 124,
    ageRating: 'T13',
    language: 'Tiếng Việt / Phụ đề Anh',
  },
  {
    id: 'mov-bamboo-blade',
    title: 'Lá Đỏ Rừng Trúc',
    posterUrl: '/src/assets/images/cinema_poster_samurai_1797568541651.jpg',
    status: 'now_showing',
    durationMinutes: 134,
    ageRating: 'T16',
    language: 'Tiếng Việt / Dolby Atmos',
  },
];

export const INITIAL_CINEMAS: BackendCinema[] = [
  {
    id: 'cin-hcm-d1',
    name: 'CINEMA BOOKING Bitexco IMAX',
    city: 'TP. Hồ Chí Minh',
    address: 'Tầng 4, Số 2 Hải Triều, Quận 1, TP. HCM',
  },
  {
    id: 'cin-hcm-thuduc',
    name: 'CINEMA BOOKING Thảo Điền Mall',
    city: 'TP. Hồ Chí Minh',
    address: 'Tầng 5, 161 Võ Nguyên Giáp, TP. Thủ Đức',
  },
  {
    id: 'cin-hn-hoankiem',
    name: 'CINEMA BOOKING Tràng Tiền Plaza',
    city: 'Hà Nội',
    address: 'Tầng 6, 24 Hai Bà Trưng, Hoàn Kiếm, Hà Nội',
  },
  {
    id: 'cin-dn-haichau',
    name: 'CINEMA BOOKING Sông Hàn Center',
    city: 'Đà Nẵng',
    address: 'Tầng 4, 255 Hùng Vương, Hải Châu, Đà Nẵng',
  },
];

export const INITIAL_ROOMS: BackendRoom[] = [
  { id: 'room-hcm-imax', cinemaId: 'cin-hcm-d1', name: 'Phòng IMAX 01', format: 'IMAX Laser', rows: 8, cols: 12, totalSeats: 96 },
  { id: 'room-hcm-gold', cinemaId: 'cin-hcm-d1', name: 'Gold Class 02', format: 'Gold Class', rows: 6, cols: 8, totalSeats: 48 },
  { id: 'room-td-4dx', cinemaId: 'cin-hcm-thuduc', name: 'Phòng 4DX 01', format: '4DX Motion', rows: 7, cols: 10, totalSeats: 70 },
  { id: 'room-td-2d', cinemaId: 'cin-hcm-thuduc', name: 'Phòng Cinema 03', format: '2D Standard', rows: 8, cols: 12, totalSeats: 96 },
  { id: 'room-hn-imax', cinemaId: 'cin-hn-hoankiem', name: 'Phòng IMAX Thủ Đô', format: 'IMAX Laser', rows: 8, cols: 12, totalSeats: 96 },
  { id: 'room-dn-2d', cinemaId: 'cin-dn-haichau', name: 'Phòng 01 Sông Hàn', format: '2D Standard', rows: 8, cols: 10, totalSeats: 80 },
];

export function buildInitialShowtimeRecords(): Record<string, BackendShowtime> {
  const dates = getUpcomingDateStrings(5);
  const slots = [
    { start: '10:15', end: '12:40' },
    { start: '13:30', end: '15:55' },
    { start: '16:45', end: '19:10' },
    { start: '19:30', end: '21:55' },
    { start: '21:45', end: '00:10' },
  ];
  const map: Record<string, BackendShowtime> = {};

  dates.forEach((date, dIdx) => {
    INITIAL_MOVIES.forEach((movie, mIdx) => {
      INITIAL_ROOMS.forEach((room, rIdx) => {
        const cinema = INITIAL_CINEMAS.find((c) => c.id === room.cinemaId)!;
        const slotA = slots[(mIdx + rIdx + dIdx) % slots.length];
        const basePrice =
          room.format === 'IMAX Laser'
            ? 175000
            : room.format === '4DX Motion'
            ? 190000
            : room.format === 'Gold Class'
            ? 240000
            : 105000;

        const id = `st-${movie.id.slice(4, 9)}-${room.id}-${date}-${slotA.start.replace(':', '')}`;
        map[id] = {
          id,
          movieId: movie.id,
          cinemaId: cinema.id,
          roomId: room.id,
          city: cinema.city,
          date,
          startTime: slotA.start,
          endTime: slotA.end,
          format: room.format,
          language: movie.language,
          basePrice,
          seatStates: {
            D5: { seatId: 'D5', status: 'booked', bookingId: 'seed-booking' },
            D6: { seatId: 'D6', status: 'booked', bookingId: 'seed-booking' },
          },
          isActive: true,
        };
      });
    });
  });

  return map;
}
