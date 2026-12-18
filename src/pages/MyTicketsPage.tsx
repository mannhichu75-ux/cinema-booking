import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { PageLoader } from '../components/Skeletons';
import { TicketQR } from '../components/TicketQR';
import { useAuth } from '../context/AuthContext';
import { useUserBookings } from '../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../utils/format';

export const MyTicketsPage: React.FC = () => {
  const { user } = useAuth();
  const { data: bookings = [], isLoading } = useUserBookings(user?.uid);

  if (isLoading) return <PageLoader label="Đang tải lịch sử đặt vé..." />;

  return (
    <div className="pt-24 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-zinc-800/80 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
            Ví vé điện tử
          </p>
          <h1 className="font-display text-4xl text-white mt-1">Vé Của Tôi</h1>
        </div>
        <p className="text-xs text-zinc-400 font-mono-num">
          Tổng số giao dịch: {bookings.length}
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-14 text-center space-y-4">
          <Ticket className="h-10 w-10 text-zinc-600 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">Bạn chưa có vé nào</h2>
            <p className="text-sm text-zinc-400">
              Hãy chọn bộ phim yêu thích và đặt những hàng ghế đẹp nhất ngay hôm nay.
            </p>
          </div>
          <Link
            to="/movies"
            className="inline-flex rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
          >
            Khám phá phim đang chiếu
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const isPaid = b.paymentStatus === 'paid';
            const isPending = b.bookingStatus === 'pending_payment';

            return (
              <article
                key={b.id}
                className="rounded-xl border border-zinc-800 bg-[#121215] p-5 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4 flex-1">
                  <img
                    src={b.moviePosterUrl}
                    alt={b.movieTitle}
                    referrerPolicy="no-referrer"
                    className="h-28 w-20 rounded object-cover border border-zinc-800 shrink-0"
                  />
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num font-bold text-white">
                        {b.bookingCode}
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span
                        className={`font-semibold uppercase tracking-wider ${
                          isPaid
                            ? 'text-emerald-400'
                            : isPending
                            ? 'text-amber-400'
                            : 'text-zinc-500'
                        }`}
                      >
                        {isPaid
                          ? 'Đã thanh toán'
                          : isPending
                          ? 'Đang giữ ghế'
                          : b.bookingStatus === 'expired'
                          ? 'Hết hạn giữ ghế'
                          : 'Đã hủy'}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-white">{b.movieTitle}</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-400">
                      <p className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {b.cinemaName} · {b.roomName}
                      </p>
                      <p className="inline-flex items-center gap-1.5 font-mono-num">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {formatDateVN(b.showDate)}
                      </p>
                      <p className="inline-flex items-center gap-1.5 font-mono-num">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        Suất {b.showTime} ({b.roomFormat})
                      </p>
                      <p className="font-mono-num text-white">
                        Ghế:{' '}
                        <span className="text-[#E50914] font-bold">
                          {b.seats.map((s) => s.seatId).join(', ')}
                        </span>
                      </p>
                    </div>

                    <div className="pt-1 flex items-center gap-4 text-xs">
                      <span className="text-zinc-400">
                        Tổng:{' '}
                        <strong className="font-mono-num text-white text-sm">
                          {formatVND(b.totalAmount)}
                        </strong>
                      </span>
                      {isPending && (
                        <Link
                          to={`/checkout/${b.id}`}
                          className="text-[#E50914] font-semibold hover:underline"
                        >
                          Tiếp tục thanh toán →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {isPaid && (
                  <div className="shrink-0 flex justify-center md:justify-end">
                    <TicketQR payload={b.qrPayload} size={110} label={b.bookingCode} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
