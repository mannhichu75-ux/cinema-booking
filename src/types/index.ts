export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  city?: string;
  createdAt: string;
}

export type MovieStatus = 'now_showing' | 'coming_soon' | 'ended';
export type AgeRating = 'P' | 'K' | 'T13' | 'T16' | 'T18';

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Movie {
  id: string;
  title: string;
  originalTitle: string;
  slug: string;
  synopsis: string;
  durationMinutes: number;
  releaseDate: string;
  status: MovieStatus;
  ageRating: AgeRating;
  director: string;
  cast: string[];
  genreIds: string[];
  genres: string[];
  posterUrl: string;
  backdropUrl: string;
  trailerYoutubeId: string;
  rating: number; // e.g., 9.2
  voteCount: number;
  popularityScore: number;
  formatTags: string[]; // ['2D', 'IMAX', '4DX', 'Dolby Atmos']
  language: string;
  isFeaturedHero?: boolean;
  createdAt: string;
}

export interface Cinema {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  facilities: string[];
  isActive: boolean;
}

export type RoomFormat = '2D Standard' | 'IMAX Laser' | '4DX Motion' | 'Gold Class';

export interface Room {
  id: string;
  cinemaId: string;
  name: string;
  format: RoomFormat;
  rows: number;
  cols: number;
  totalSeats: number;
  isActive: boolean;
}

export type SeatType = 'standard' | 'vip' | 'couple';
export type SeatStatus = 'available' | 'held' | 'booked' | 'disabled';

export interface SeatDefinition {
  id: string; // e.g., "A1", "G5"
  row: string; // "A".."J"
  number: number; // 1..12
  type: SeatType;
  priceMultiplier: number; // 1.0, 1.25, 2.1
  pairSeatId?: string; // For couple seats
  disabled?: boolean;
}

export interface ShowtimeSeatState {
  seatId: string;
  status: SeatStatus;
  heldByUid?: string;
  heldUntil?: string; // ISO timestamp
  bookingId?: string;
}

export interface Showtime {
  id: string;
  movieId: string;
  cinemaId: string;
  roomId: string;
  city: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  format: RoomFormat;
  language: string; // 'Phụ đề Việt' | 'Lồng tiếng'
  basePrice: number; // VND
  seatStates: Record<string, ShowtimeSeatState>;
  isActive: boolean;
}

export type PaymentMethod = 'vnpay' | 'momo';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';
export type BookingStatus = 'pending_payment' | 'confirmed' | 'cancelled' | 'expired';

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface BookingSeatItem {
  seatId: string;
  row: string;
  number: number;
  type: SeatType;
  price: number;
}

export interface Booking {
  id: string;
  bookingCode: string; // e.g., CB-2026-8492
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
  seats: BookingSeatItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  serviceFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  holdExpiresAt?: string;
  qrPayload: string;
  createdAt: string;
  paidAt?: string;
}

export interface PaymentTransaction {
  id: string;
  bookingId: string;
  bookingCode: string;
  userId: string;
  provider: PaymentMethod;
  amount: number;
  vnpTxnRef: string;
  vnpTransactionNo?: string;
  vnpBankCode?: string;
  vnpResponseCode?: string;
  signatureVerified: boolean;
  status: PaymentStatus;
  rawSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface RevenueSeriesPoint {
  label: string;
  revenue: number;
  tickets: number;
  bookings: number;
}

export interface AdminStatsSummary {
  totalRevenue: number;
  totalTicketsSold: number;
  totalBookings: number;
  totalCustomers: number;
  activeMoviesCount: number;
  occupancyRate: number;
}
