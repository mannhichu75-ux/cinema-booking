import type {
  Booking,
  Cinema,
  Coupon,
  Genre,
  Movie,
  PaymentTransaction,
  Room,
  Showtime,
  ShowtimeSeatState,
  UserProfile,
} from '../types';
import { getUpcomingDates } from '../utils/format';

export const SEED_GENRES: Genre[] = [
  { id: 'gen-action', name: 'Hành động', slug: 'hanh-dong', description: 'Kỹ xảo mãn nhãn, nhịp độ dồn dập' },
  { id: 'gen-scifi', name: 'Khoa học viễn tưởng', slug: 'sci-fi', description: 'Thế giới tương lai và du hành không gian' },
  { id: 'gen-thriller', name: 'Tâm lý - Tội phạm', slug: 'tam-ly-toi-pham', description: 'Kịch tính, điều tra và bí ẩn noir' },
  { id: 'gen-horror', name: 'Kinh dị', slug: 'kinh-di', description: 'Ám ảnh siêu nhiên và sinh tồn' },
  { id: 'gen-drama', name: 'Chính kịch - Lãng mạn', slug: 'chinh-kich', description: 'Chiều sâu cảm xúc và nghệ thuật' },
  { id: 'gen-anim', name: 'Hoạt hình', slug: 'hoat-hinh', description: 'Đồ họa đỉnh cao dành cho mọi lứa tuổi' },
];

export const SEED_MOVIES: Movie[] = [
  {
    id: 'mov-eclipse-protocol',
    title: 'Nhật Thực Đỏ: Giao Thức Cuối',
    originalTitle: 'Red Eclipse: Final Protocol',
    slug: 'nhat-thuc-do-giao-thuc-cuoi',
    synopsis:
      'Năm 2089, khi hiện tượng nhật thực đỏ bao phủ siêu đô thị Tân Sài Gòn, một đặc vụ phản gián buộc phải giải mã ký ức bị đánh cắp trước khi toàn bộ lưới năng lượng thành phố sụp đổ vĩnh viễn.',
    durationMinutes: 142,
    releaseDate: '2026-12-05',
    status: 'now_showing',
    ageRating: 'T16',
    director: 'Nguyễn Phan Quang Bình',
    cast: ['Lê Minh Khang', 'Thảo Tâm', 'Hứa Vĩ Văn', 'Ngô Thanh Vân'],
    genreIds: ['gen-scifi', 'gen-action', 'gen-thriller'],
    genres: ['Khoa học viễn tưởng', 'Hành động', 'Tâm lý - Tội phạm'],
    posterUrl: '/src/assets/images/cinema_poster_eclipse_1797567873099.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_eclipse_1797567870893.jpg',
    trailerYoutubeId: 'd9MyW72ELq0',
    rating: 9.3,
    voteCount: 4820,
    popularityScore: 99,
    formatTags: ['IMAX Laser', '4DX Motion', '2D Standard'],
    language: 'Phụ đề Việt / Dolby Atmos',
    isFeaturedHero: true,
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'mov-blood-ember',
    title: 'Tro Tàn Vương Triều',
    originalTitle: 'Ashes of the Crimson Crown',
    slug: 'tro-tan-vuong-trieu',
    synopsis:
      'Giữa cuộc chiến giành ngai vàng kéo dài ba thập kỷ, một vị tướng lưu vong trở về từ biên ải với thanh kiếm gãy và lời thề bảo vệ thành trì cuối cùng trước biển lửa.',
    durationMinutes: 156,
    releaseDate: '2026-12-01',
    status: 'now_showing',
    ageRating: 'T18',
    director: 'Victor Vũ',
    cast: ['Trần Quốc Anh', 'Diễm My 9X', 'Quách Ngọc Ngoan'],
    genreIds: ['gen-action', 'gen-drama'],
    genres: ['Hành động', 'Chính kịch - Lãng mạn'],
    posterUrl: '/src/assets/images/cinema_poster_ember_1797567872597.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_ember_1797567886905.jpg',
    trailerYoutubeId: 'Way9Dexny3w',
    rating: 9.0,
    voteCount: 3910,
    popularityScore: 94,
    formatTags: ['IMAX Laser', 'Gold Class', '2D Standard'],
    language: 'Tiếng Việt / Phụ đề Anh',
    isFeaturedHero: true,
    createdAt: '2026-11-18T08:30:00.000Z',
  },
  {
    id: 'mov-neon-runner',
    title: 'Đường Đua Neon 2099',
    originalTitle: 'Neon Overdrive 2099',
    slug: 'duong-dua-neon-2099',
    synopsis:
      'Tác phẩm hoạt hình cyberpunk bùng nổ thị giác: một tay đua ngầm mang trong mình chip dữ liệu tối mật bị truy đuổi xuyên qua những tòa tháp chọc trời rực sáng dưới cơn mưa đêm.',
    durationMinutes: 118,
    releaseDate: '2026-12-10',
    status: 'now_showing',
    ageRating: 'T13',
    director: 'Makoto Takahashi',
    cast: ['Yuki Kaji', 'Rie Takahashi', 'Minh Beta'],
    genreIds: ['gen-anim', 'gen-action', 'gen-scifi'],
    genres: ['Hoạt hình', 'Hành động', 'Khoa học viễn tưởng'],
    posterUrl: '/src/assets/images/cinema_poster_cyberpunk_1797567872664.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_cyberpunk_1797567887277.jpg',
    trailerYoutubeId: 'cqGjhVJWtEg',
    rating: 9.1,
    voteCount: 5140,
    popularityScore: 97,
    formatTags: ['4DX Motion', 'IMAX Laser', '2D Standard'],
    language: 'Phụ đề Việt / Lồng tiếng',
    isFeaturedHero: true,
    createdAt: '2026-11-22T10:00:00.000Z',
  },
  {
    id: 'mov-crimson-lighthouse',
    title: 'Ngọn Hải Đăng Đen',
    originalTitle: 'The Crimson Beacon',
    slug: 'ngon-hai-dang-den',
    synopsis:
      'Mỗi khi ánh đèn đỏ từ ngọn hải đăng cổ quét qua vách đá giữa cơn bão đêm, những bí mật bị chôn vùi của gia tộc quản lý hòn đảo lại trỗi dậy đòi món nợ máu.',
    durationMinutes: 112,
    releaseDate: '2026-12-12',
    status: 'now_showing',
    ageRating: 'T18',
    director: 'Trần Hữu Tấn',
    cast: ['Rima Thanh Vy', 'Quang Tuấn', 'Hoàng Hà'],
    genreIds: ['gen-horror', 'gen-thriller'],
    genres: ['Kinh dị', 'Tâm lý - Tội phạm'],
    posterUrl: '/src/assets/images/cinema_poster_abyss_1797567871844.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_eclipse_1797567870893.jpg',
    trailerYoutubeId: 'aWzlQ2N6qqg',
    rating: 8.6,
    voteCount: 2490,
    popularityScore: 89,
    formatTags: ['2D Standard', '4DX Motion'],
    language: 'Tiếng Việt / Dolby 7.1',
    createdAt: '2026-11-25T11:00:00.000Z',
  },
  {
    id: 'mov-midnight-rain',
    title: 'Dạ Khúc Dưới Mưa Đêm',
    originalTitle: 'Nocturne in Midnight Rain',
    slug: 'da-khuc-duoi-mua-dem',
    synopsis:
      'Hai kẻ xa lạ tình cờ trú chung dưới ánh đèn đường phố cổ trong đêm mưa tầm tã, mở ra một câu chuyện tình đầy day dứt giữa kỷ niệm, âm nhạc jazz và những bức thư chưa bao giờ gửi.',
    durationMinutes: 124,
    releaseDate: '2026-12-14',
    status: 'now_showing',
    ageRating: 'T13',
    director: 'Trần Anh Hùng',
    cast: ['Liên Bỉnh Phát', 'Kaity Nguyễn', 'Lê Công Hoàng'],
    genreIds: ['gen-drama', 'gen-thriller'],
    genres: ['Chính kịch - Lãng mạn', 'Tâm lý - Tội phạm'],
    posterUrl: '/src/assets/images/cinema_poster_nocturne_1797567873127.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_cyberpunk_1797567887277.jpg',
    trailerYoutubeId: '8ugaeA-nMTc',
    rating: 8.9,
    voteCount: 3180,
    popularityScore: 91,
    formatTags: ['Gold Class', '2D Standard'],
    language: 'Tiếng Việt / Phụ đề Anh',
    createdAt: '2026-11-28T14:00:00.000Z',
  },
  {
    id: 'mov-bamboo-blade',
    title: 'Lá Đỏ Rừng Trúc',
    originalTitle: 'Crimson Leaves of the Bamboo Mist',
    slug: 'la-do-rung-truc',
    synopsis:
      'Một kiếm khách ẩn danh tìm về khu rừng trúc cổ giữa đêm trăng khuyết để khép lại lời thề bảo vệ bức mật thư cuối cùng của triều đại cũ.',
    durationMinutes: 134,
    releaseDate: '2026-12-16',
    status: 'now_showing',
    ageRating: 'T16',
    director: 'Charlie Nguyễn',
    cast: ['Johnny Trí Nguyễn', 'Ngô Thanh Vân', 'Thuận Nguyễn'],
    genreIds: ['gen-action', 'gen-drama'],
    genres: ['Hành động', 'Chính kịch - Lãng mạn'],
    posterUrl: '/src/assets/images/cinema_poster_samurai_1797568541651.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_ember_1797567886905.jpg',
    trailerYoutubeId: 'Way9Dexny3w',
    rating: 8.8,
    voteCount: 2150,
    popularityScore: 90,
    formatTags: ['IMAX Laser', 'Gold Class', '2D Standard'],
    language: 'Tiếng Việt / Dolby Atmos',
    createdAt: '2026-12-03T12:00:00.000Z',
  },
  {
    id: 'mov-event-horizon-zero',
    title: 'Chân Trời Sự Kiện Zero',
    originalTitle: 'Singularity Horizon Zero',
    slug: 'chan-troi-su-kien-zero',
    synopsis:
      'Phi hành gia cuối cùng của trạm viễn thám Helios phải tự mình thực hiện cú nhảy vào chân trời sự kiện của hố đen siêu khối lượng để gửi về thông điệp cứu lấy Trái Đất.',
    durationMinutes: 164,
    releaseDate: '2027-01-15',
    status: 'coming_soon',
    ageRating: 'K',
    director: 'Christopher Vance',
    cast: ['Julian Mercer', 'Elena Sato', 'Marcus Thorne'],
    genreIds: ['gen-scifi', 'gen-drama'],
    genres: ['Khoa học viễn tưởng', 'Chính kịch - Lãng mạn'],
    posterUrl: '/src/assets/images/cinema_poster_horizon_1797567885164.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_eclipse_1797567870893.jpg',
    trailerYoutubeId: 'zSWdZVtXT7E',
    rating: 9.4,
    voteCount: 1840,
    popularityScore: 95,
    formatTags: ['IMAX Laser', '2D Standard'],
    language: 'Phụ đề Việt / IMAX 12-Channel',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'mov-quantum-mirror',
    title: 'Phòng Gương Lượng Tử',
    originalTitle: 'The Quantum Kaleidoscope',
    slug: 'phong-guong-luong-tu',
    synopsis:
      'Một nhà vật lý trẻ phát hiện căn phòng gương dưới tầng hầm phòng thí nghiệm phản chiếu các dòng thời gian song song, nơi mỗi lựa chọn sai lầm đều để lại một bản thể khác mắc kẹt.',
    durationMinutes: 129,
    releaseDate: '2027-01-28',
    status: 'coming_soon',
    ageRating: 'T16',
    director: 'Denis Laurent',
    cast: ['Claire Vance', 'Lâm Thanh Mỹ', 'Bảo Định'],
    genreIds: ['gen-scifi', 'gen-thriller'],
    genres: ['Khoa học viễn tưởng', 'Tâm lý - Tội phạm'],
    posterUrl: '/src/assets/images/cinema_poster_quantum_1797568541619.jpg',
    backdropUrl: '/src/assets/images/cinema_hero_cyberpunk_1797567887277.jpg',
    trailerYoutubeId: 'd9MyW72ELq0',
    rating: 9.0,
    voteCount: 1420,
    popularityScore: 88,
    formatTags: ['IMAX Laser', '4DX Motion'],
    language: 'Phụ đề Việt / Dolby Atmos',
    createdAt: '2026-12-08T08:00:00.000Z',
  },
];

export const SEED_CINEMAS: Cinema[] = [
  {
    id: 'cin-hcm-d1',
    name: 'CINEMA BOOKING Bitexco IMAX',
    city: 'TP. Hồ Chí Minh',
    address: 'Tầng 4, Số 2 Hải Triều, Bến Nghé, Quận 1, TP. HCM',
    phone: '1900 6886',
    facilities: ['IMAX Laser', 'Dolby Atmos', 'Gold Class Lounge'],
    isActive: true,
  },
  {
    id: 'cin-hcm-thuduc',
    name: 'CINEMA BOOKING Thảo Điền Mall',
    city: 'TP. Hồ Chí Minh',
    address: 'Tầng 5, 161 Võ Nguyên Giáp, Thảo Điền, TP. Thủ Đức',
    phone: '1900 6886',
    facilities: ['4DX Motion', '2D Standard', 'Couple Sweetbox'],
    isActive: true,
  },
  {
    id: 'cin-hn-hoankiem',
    name: 'CINEMA BOOKING Tràng Tiền Plaza',
    city: 'Hà Nội',
    address: 'Tầng 6, 24 Hai Bà Trưng, Hoàn Kiếm, Hà Nội',
    phone: '1900 6886',
    facilities: ['IMAX Laser', 'Gold Class Lounge', 'Dolby Atmos'],
    isActive: true,
  },
  {
    id: 'cin-dn-haichau',
    name: 'CINEMA BOOKING Sông Hàn Center',
    city: 'Đà Nẵng',
    address: 'Tầng 4, 255 Hùng Vương, Hải Châu, Đà Nẵng',
    phone: '1900 6886',
    facilities: ['4DX Motion', '2D Standard', 'Dolby 7.1'],
    isActive: true,
  },
];

export const SEED_ROOMS: Room[] = [
  { id: 'room-hcm-imax', cinemaId: 'cin-hcm-d1', name: 'Phòng IMAX 01', format: 'IMAX Laser', rows: 8, cols: 12, totalSeats: 96, isActive: true },
  { id: 'room-hcm-gold', cinemaId: 'cin-hcm-d1', name: 'Gold Class 02', format: 'Gold Class', rows: 6, cols: 8, totalSeats: 48, isActive: true },
  { id: 'room-td-4dx', cinemaId: 'cin-hcm-thuduc', name: 'Phòng 4DX 01', format: '4DX Motion', rows: 7, cols: 10, totalSeats: 70, isActive: true },
  { id: 'room-td-2d', cinemaId: 'cin-hcm-thuduc', name: 'Phòng Cinema 03', format: '2D Standard', rows: 8, cols: 12, totalSeats: 96, isActive: true },
  { id: 'room-hn-imax', cinemaId: 'cin-hn-hoankiem', name: 'Phòng IMAX Thủ Đô', format: 'IMAX Laser', rows: 8, cols: 12, totalSeats: 96, isActive: true },
  { id: 'room-dn-2d', cinemaId: 'cin-dn-haichau', name: 'Phòng 01 Sông Hàn', format: '2D Standard', rows: 8, cols: 10, totalSeats: 80, isActive: true },
];

function buildInitialSeatStates(bookedIds: string[], heldIds: string[] = []): Record<string, ShowtimeSeatState> {
  const map: Record<string, ShowtimeSeatState> = {};
  for (const id of bookedIds) {
    map[id] = { seatId: id, status: 'booked', bookingId: 'seed-booking' };
  }
  for (const id of heldIds) {
    map[id] = {
      seatId: id,
      status: 'held',
      heldByUid: 'other-guest',
      heldUntil: new Date(Date.now() + 7 * 60 * 1000).toISOString(),
    };
  }
  return map;
}

export function buildSeedShowtimes(): Showtime[] {
  const dates = getUpcomingDates(5);
  const slots = [
    { start: '10:15', end: '12:40' },
    { start: '13:30', end: '15:55' },
    { start: '16:45', end: '19:10' },
    { start: '19:30', end: '21:55' },
    { start: '21:45', end: '00:10' },
  ];

  const showtimes: Showtime[] = [];
  const nowShowing = SEED_MOVIES.filter((m) => m.status === 'now_showing');

  dates.forEach((date, dIdx) => {
    nowShowing.forEach((movie, mIdx) => {
      // Ensure every now_showing movie has coverage in every room/city across all dates
      SEED_ROOMS.forEach((room, rIdx) => {
        const cinema = SEED_CINEMAS.find((c) => c.id === room.cinemaId)!;
        const slotA = slots[(mIdx + rIdx + dIdx) % slots.length];
        const slotB = slots[(mIdx + rIdx + dIdx + 2) % slots.length];

        const basePrice =
          room.format === 'IMAX Laser'
            ? 175000
            : room.format === '4DX Motion'
            ? 190000
            : room.format === 'Gold Class'
            ? 240000
            : 105000;

        const occupiedSample = dIdx === 0 ? ['D5', 'D6', 'E5', 'E6', 'F7', 'F8'] : ['E4', 'E5'];
        const heldSample = dIdx === 0 && mIdx === 0 ? ['E7', 'E8'] : [];

        showtimes.push({
          id: `st-${movie.id.slice(4, 9)}-${room.id}-${date}-${slotA.start.replace(':', '')}`,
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
          seatStates: buildInitialSeatStates(occupiedSample, heldSample),
          isActive: true,
        });

        // Add evening prime-time slot so every movie has multiple choices per cinema
        if (slotB.start !== slotA.start) {
          showtimes.push({
            id: `st-${movie.id.slice(4, 9)}-${room.id}-${date}-${slotB.start.replace(':', '')}`,
            movieId: movie.id,
            cinemaId: cinema.id,
            roomId: room.id,
            city: cinema.city,
            date,
            startTime: slotB.start,
            endTime: slotB.end,
            format: room.format,
            language: movie.language,
            basePrice: basePrice + 10000,
            seatStates: buildInitialSeatStates(['D4', 'D5']),
            isActive: true,
          });
        }
      });
    });
  });

  return showtimes;
}

export const SEED_COUPONS: Coupon[] = [
  {
    id: 'cpn-imax20',
    code: 'IMAX20',
    description: 'Giảm 20% tối đa 60.000 ₫ cho đơn vé từ 200.000 ₫',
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
    description: 'Giảm trực tiếp 50.000 ₫ cho đơn từ 300.000 ₫',
    discountType: 'fixed',
    discountValue: 50000,
    minOrderAmount: 300000,
    maxUses: 300,
    usedCount: 74,
    expiresAt: '2027-12-31T23:59:59.000Z',
    isActive: true,
  },
];

export const SEED_CUSTOMERS: UserProfile[] = [
  {
    uid: 'usr-minh-anh',
    email: 'minhanh.nguyen@cinema.vn',
    fullName: 'Nguyễn Minh Anh',
    phone: '0908123456',
    role: 'customer',
    city: 'TP. Hồ Chí Minh',
    createdAt: '2026-10-12T08:00:00.000Z',
  },
  {
    uid: 'usr-hoang-nam',
    email: 'hoangnam.tran@cinema.vn',
    fullName: 'Trần Hoàng Nam',
    phone: '0919445566',
    role: 'customer',
    city: 'Hà Nội',
    createdAt: '2026-11-03T10:20:00.000Z',
  },
];

export function buildSeedBookings(): Booking[] {
  const today = getUpcomingDates(1)[0];
  return [
    {
      id: 'bkg-seed-101',
      bookingCode: 'CB-2026-7491',
      userId: 'usr-minh-anh',
      customerName: 'Nguyễn Minh Anh',
      customerEmail: 'minhanh.nguyen@cinema.vn',
      customerPhone: '0908123456',
      movieId: 'mov-eclipse-protocol',
      movieTitle: 'Nhật Thực Đỏ: Giao Thức Cuối',
      moviePosterUrl: '/src/assets/images/cinema_poster_eclipse_1797567873099.jpg',
      cinemaId: 'cin-hcm-d1',
      cinemaName: 'CINEMA BOOKING Bitexco IMAX',
      roomId: 'room-hcm-imax',
      roomName: 'Phòng IMAX 01',
      roomFormat: 'IMAX Laser',
      showtimeId: `st-eclip-room-hcm-imax-${today}-1930`,
      showDate: today,
      showTime: '19:30',
      seats: [
        { seatId: 'E5', row: 'E', number: 5, type: 'vip', price: 219000 },
        { seatId: 'E6', row: 'E', number: 6, type: 'vip', price: 219000 },
      ],
      subtotal: 438000,
      discountAmount: 60000,
      couponCode: 'IMAX20',
      serviceFee: 10000,
      totalAmount: 388000,
      paymentMethod: 'vnpay',
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      qrPayload: 'CB|CB-2026-7491|Nhật Thực Đỏ|E5,E6|PAID',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      paidAt: new Date(Date.now() - 86400000 * 2 + 120000).toISOString(),
    },
    {
      id: 'bkg-seed-102',
      bookingCode: 'CB-2026-8820',
      userId: 'usr-hoang-nam',
      customerName: 'Trần Hoàng Nam',
      customerEmail: 'hoangnam.tran@cinema.vn',
      customerPhone: '0919445566',
      movieId: 'mov-neon-runner',
      movieTitle: 'Đường Đua Neon 2099',
      moviePosterUrl: '/src/assets/images/cinema_poster_cyberpunk_1797567872664.jpg',
      cinemaId: 'cin-hn-hoankiem',
      cinemaName: 'CINEMA BOOKING Tràng Tiền Plaza',
      roomId: 'room-hn-imax',
      roomName: 'Phòng IMAX Thủ Đô',
      roomFormat: 'IMAX Laser',
      showtimeId: `st-neon--room-hn-imax-${today}-2145`,
      showDate: today,
      showTime: '21:45',
      seats: [
        { seatId: 'D5', row: 'D', number: 5, type: 'vip', price: 219000 },
        { seatId: 'D6', row: 'D', number: 6, type: 'vip', price: 219000 },
        { seatId: 'D7', row: 'D', number: 7, type: 'vip', price: 219000 },
      ],
      subtotal: 657000,
      discountAmount: 50000,
      couponCode: 'CINEMA50K',
      serviceFee: 15000,
      totalAmount: 622000,
      paymentMethod: 'vnpay',
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      qrPayload: 'CB|CB-2026-8820|Đường Đua Neon 2099|D5,D6,D7|PAID',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      paidAt: new Date(Date.now() - 86400000 + 95000).toISOString(),
    },
  ];
}

export function buildSeedTransactions(bookings: Booking[]): PaymentTransaction[] {
  return bookings.map((b, idx) => ({
    id: `txn-seed-${idx + 1}`,
    bookingId: b.id,
    bookingCode: b.bookingCode,
    userId: b.userId,
    provider: b.paymentMethod,
    amount: b.totalAmount,
    vnpTxnRef: `${b.bookingCode.replace(/[^A-Z0-9]/g, '')}${100 + idx}`,
    vnpTransactionNo: `146892${idx + 10}`,
    vnpBankCode: 'NCB',
    vnpResponseCode: '00',
    signatureVerified: true,
    status: b.paymentStatus,
    rawSummary: `Thanh toán thành công vé ${b.movieTitle} (${b.seats.map((s) => s.seatId).join(', ')})`,
    createdAt: b.createdAt,
    updatedAt: b.paidAt || b.createdAt,
  }));
}
