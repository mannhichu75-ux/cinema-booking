import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cinemaService } from '../services/cinemaService';
import type { Cinema, Coupon, Movie, PaymentMethod, Room, UserProfile } from '../types';

export const queryKeys = {
  genres: ['genres'] as const,
  movies: ['movies'] as const,
  movie: (id: string) => ['movie', id] as const,
  cinemas: ['cinemas'] as const,
  rooms: ['rooms'] as const,
  movieShowtimes: (movieId: string) => ['showtimes', 'movie', movieId] as const,
  allShowtimes: ['showtimes', 'all'] as const,
  showtimeDetail: (id: string) => ['showtime', 'detail', id] as const,
  booking: (id: string) => ['booking', id] as const,
  userBookings: (uid: string) => ['bookings', 'user', uid] as const,
  adminOverview: (period: string) => ['admin', 'overview', period] as const,
  adminBookings: ['admin', 'bookings'] as const,
  adminCustomers: ['admin', 'customers'] as const,
  adminCoupons: ['admin', 'coupons'] as const,
  adminTransactions: ['admin', 'transactions'] as const,
};

export function useGenres() {
  return useQuery({ queryKey: queryKeys.genres, queryFn: () => cinemaService.getGenres() });
}

export function useMovies() {
  return useQuery({ queryKey: queryKeys.movies, queryFn: () => cinemaService.getMovies() });
}

export function useMovie(idOrSlug: string) {
  return useQuery({
    queryKey: queryKeys.movie(idOrSlug),
    queryFn: () => cinemaService.getMovieById(idOrSlug),
    enabled: Boolean(idOrSlug),
  });
}

export function useCinemas() {
  return useQuery({ queryKey: queryKeys.cinemas, queryFn: () => cinemaService.getCinemas() });
}

export function useRooms() {
  return useQuery({ queryKey: queryKeys.rooms, queryFn: () => cinemaService.getRooms() });
}

export function useMovieShowtimes(movieId: string) {
  return useQuery({
    queryKey: queryKeys.movieShowtimes(movieId),
    queryFn: () => cinemaService.getShowtimesForMovie(movieId),
    enabled: Boolean(movieId),
  });
}

export function useAllShowtimes() {
  return useQuery({ queryKey: queryKeys.allShowtimes, queryFn: () => cinemaService.getAllShowtimes() });
}

export function useShowtimeDetail(showtimeId: string) {
  return useQuery({
    queryKey: queryKeys.showtimeDetail(showtimeId),
    queryFn: () => cinemaService.getShowtimeDetail(showtimeId),
    enabled: Boolean(showtimeId),
    refetchInterval: 10000,
  });
}

export function useBooking(bookingId: string) {
  return useQuery({
    queryKey: queryKeys.booking(bookingId),
    queryFn: () => cinemaService.getBookingById(bookingId),
    enabled: Boolean(bookingId),
  });
}

export function useUserBookings(uid?: string) {
  return useQuery({
    queryKey: queryKeys.userBookings(uid || 'anon'),
    queryFn: () => cinemaService.getUserBookings(uid || ''),
    enabled: Boolean(uid),
  });
}

export function useHoldSeatsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { showtimeId: string; seatIds: string[]; user: UserProfile }) =>
      cinemaService.holdSeatsAndCreateBooking(params),
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: queryKeys.showtimeDetail(booking.showtimeId) });
      qc.invalidateQueries({ queryKey: queryKeys.userBookings(booking.userId) });
    },
  });
}

export function useApplyCouponMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, code }: { bookingId: string; code: string | null }) =>
      cinemaService.applyCouponToBooking(bookingId, code),
    onSuccess: (booking) => {
      qc.setQueryData(queryKeys.booking(booking.id), booking);
    },
  });
}

export function useCompleteCheckoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      bookingId: string;
      paymentMethod: PaymentMethod;
      bankCode?: string;
      simulateSuccess?: boolean;
    }) => cinemaService.completeSandboxCheckout(params),
    onSuccess: ({ booking }) => {
      qc.setQueryData(queryKeys.booking(booking.id), booking);
      qc.invalidateQueries({ queryKey: queryKeys.showtimeDetail(booking.showtimeId) });
      qc.invalidateQueries({ queryKey: queryKeys.userBookings(booking.userId) });
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useAdminOverview(period: 'daily' | 'monthly' | 'yearly') {
  return useQuery({
    queryKey: queryKeys.adminOverview(period),
    queryFn: () => cinemaService.getAdminOverview(period),
  });
}

export function useAdminBookings() {
  return useQuery({ queryKey: queryKeys.adminBookings, queryFn: () => cinemaService.getAllBookings() });
}

export function useAdminCustomers() {
  return useQuery({ queryKey: queryKeys.adminCustomers, queryFn: () => cinemaService.getAllCustomers() });
}

export function useAdminCoupons() {
  return useQuery({ queryKey: queryKeys.adminCoupons, queryFn: () => cinemaService.getAllCoupons() });
}

export function useAdminTransactions() {
  return useQuery({
    queryKey: queryKeys.adminTransactions,
    queryFn: () => cinemaService.getAllTransactions(),
  });
}

export function useAdminMovieMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: queryKeys.movies });
    qc.invalidateQueries({ queryKey: ['admin'] });
  };
  return {
    createMovie: useMutation({
      mutationFn: (input: Omit<Movie, 'id' | 'createdAt' | 'popularityScore' | 'voteCount'>) =>
        cinemaService.createMovie(input),
      onSuccess: invalidate,
    }),
    updateMovie: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: Partial<Movie> }) =>
        cinemaService.updateMovie(id, patch),
      onSuccess: invalidate,
    }),
    deleteMovie: useMutation({
      mutationFn: (id: string) => cinemaService.deleteMovie(id),
      onSuccess: invalidate,
    }),
  };
}

export function useAdminManagementMutations() {
  const qc = useQueryClient();
  return {
    createGenre: useMutation({
      mutationFn: ({ name, description }: { name: string; description: string }) =>
        cinemaService.createGenre(name, description),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.genres }),
    }),
    deleteGenre: useMutation({
      mutationFn: (id: string) => cinemaService.deleteGenre(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.genres }),
    }),
    createCinema: useMutation({
      mutationFn: (input: Omit<Cinema, 'id'>) => cinemaService.createCinema(input),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.cinemas }),
    }),
    createRoom: useMutation({
      mutationFn: (input: Omit<Room, 'id' | 'totalSeats'>) => cinemaService.createRoom(input),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.rooms }),
    }),
    createShowtime: useMutation({
      mutationFn: (input: {
        movieId: string;
        cinemaId: string;
        roomId: string;
        date: string;
        startTime: string;
        endTime: string;
        basePrice: number;
        language: string;
      }) => cinemaService.createShowtime(input),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['showtimes'] }),
    }),
    deleteShowtime: useMutation({
      mutationFn: (id: string) => cinemaService.deleteShowtime(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['showtimes'] }),
    }),
    createCoupon: useMutation({
      mutationFn: (input: Omit<Coupon, 'id' | 'usedCount'>) => cinemaService.createCoupon(input),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.adminCoupons }),
    }),
    toggleCoupon: useMutation({
      mutationFn: (id: string) => cinemaService.toggleCoupon(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.adminCoupons }),
    }),
  };
}
