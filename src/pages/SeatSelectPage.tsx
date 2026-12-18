import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { SeatMap } from '../components/SeatMap';
import { PageLoader } from '../components/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useBookingContext } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { useHoldSeatsMutation, useShowtimeDetail } from '../hooks/useCinemaQueries';
import type { SeatDefinition } from '../types';
import { formatDateVN, formatVND } from '../utils/format';
import { calculateSeatUnitPrice } from '../utils/seatGenerator';

export const SeatSelectPage: React.FC = () => {
  const { showtimeId = '' } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { setActiveBookingId } = useBookingContext();
  const { showToast } = useToast();

  const { data, isLoading } = useShowtimeDetail(showtimeId);
  const holdMutation = useHoldSeatsMutation();
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);

  const selectedSeats = useMemo(() => {
    if (!data) return [];
    return selectedSeatIds
      .map((id) => data.seatLayout.find((s) => s.id === id))
      .filter((s): s is SeatDefinition => Boolean(s));
  }, [data, selectedSeatIds]);

  const subtotal = useMemo(() => {
    if (!data) return 0;
    return selectedSeats.reduce(
      (sum, seat) => sum + calculateSeatUnitPrice(data.showtime.basePrice, seat),
      0
    );
  }, [data, selectedSeats]);

  const serviceFee = selectedSeats.length * 5000;
  const totalAmount = subtotal + serviceFee;

  const handleToggleSeat = (seat: SeatDefinition) => {
    if (!data) return;
    const idsToToggle = seat.pairSeatId ? [seat.id, seat.pairSeatId] : [seat.id];

    for (const id of idsToToggle) {
      const st = data.showtime.seatStates[id];
      if (st?.status === 'booked' || (st?.status === 'held' && st.heldByUid !== user?.uid)) {
        showToast(`Ghế ${id} hiện không còn trống.`, 'error');
        return;
      }
    }

    setSelectedSeatIds((prev) => {
      const isAlreadySelected = idsToToggle.every((id) => prev.includes(id));
      if (isAlreadySelected) {
        return prev.filter((id) => !idsToToggle.includes(id));
      }
      const next = Array.from(new Set([...prev, ...idsToToggle]));
      if (next.length > 8) {
        showToast('Mỗi lần đặt chỉ chọn tối đa 8 ghế.', 'info');
        return prev;
      }
      return next;
    });
  };

  const handleProceedCheckout = async () => {
    if (selectedSeatIds.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 ghế ngồi.', 'info');
      return;
    }

    if (!isAuthenticated || !user) {
      showToast('Vui lòng đăng nhập để giữ ghế và thanh toán.', 'info');
      navigate('/login', { state: { from: `/seats/${showtimeId}` } });
      return;
    }

    try {
      const booking = await holdMutation.mutateAsync({
        showtimeId,
        seatIds: selectedSeatIds,
        user,
      });
      setActiveBookingId(booking.id);
      showToast('Đã giữ ghế trong 08:00 phút. Vui lòng hoàn tất thanh toán.', 'success');
      navigate(`/checkout/${booking.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể giữ ghế.', 'error');
    }
  };

  if (isLoading) return <PageLoader label="Đang tải sơ đồ ghế phòng chiếu..." />;

  if (!data) {
    return (
      <div className="pt-28 pb-20 text-center space-y-4">
        <h1 className="font-display text-3xl text-white">Suất chiếu không tồn tại</h1>
        <Link to="/movies" className="text-[#E50914] text-sm font-semibold hover:underline">
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  const { showtime, movie, cinema, room, seatLayout } = data;

  return (
    <div className="pt-24 pb-32 lg:pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <Link
            to={`/showtimes/${movie.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Đổi suất chiếu khác
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl text-white leading-none">
            Chọn Ghế Ngồi · {movie.title}
          </h1>
          <p className="text-xs text-zinc-400 mt-1.5">
            {cinema.name} · {room.name} ({room.format}) · {showtime.startTime} ngày{' '}
            {formatDateVN(showtime.date)}
          </p>
        </div>
        <div className="text-xs text-zinc-400 font-mono-num">
          Bước 2/3 · Giữ ghế thời gian thực (08:00)
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_370px] gap-8 items-start">
        <div className="rounded-xl border border-zinc-800/80 bg-[#101014] p-4 sm:p-6">
          <SeatMap
            seatLayout={seatLayout}
            seatStates={showtime.seatStates}
            selectedSeatIds={selectedSeatIds}
            currentUserUid={user?.uid}
            basePrice={showtime.basePrice}
            onToggleSeat={handleToggleSeat}
          />
        </div>

        {/* Sticky Order Summary */}
        <aside className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-start gap-3.5 pb-4 border-b border-zinc-800/80">
            <img
              src={movie.posterUrl}
              alt={movie.title}
              referrerPolicy="no-referrer"
              className="h-24 w-16 rounded object-cover border border-zinc-800 shrink-0"
            />
            <div className="space-y-1">
              <h2 className="font-bold text-white text-base leading-snug">{movie.title}</h2>
              <p className="text-xs text-zinc-400">
                {movie.ageRating} · {showtime.language}
              </p>
              <p className="text-xs text-[#E50914] font-semibold">{room.format}</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-zinc-300">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-zinc-500 shrink-0" />
              <div>
                <p className="font-semibold text-white">{cinema.name}</p>
                <p className="text-zinc-400">{room.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono-num">
              <Calendar className="h-4 w-4 text-zinc-500 shrink-0" />
              <span>{formatDateVN(showtime.date)}</span>
            </div>
            <div className="flex items-center gap-2 font-mono-num">
              <Clock className="h-4 w-4 text-zinc-500 shrink-0" />
              <span>
                {showtime.startTime} – {showtime.endTime}
              </span>
            </div>
          </div>

          {/* Per-seat breakdown */}
          {selectedSeats.length > 0 && (
            <div className="rounded-lg border border-zinc-800/80 bg-[#080808] p-3 space-y-1.5 max-h-36 overflow-y-auto">
              {selectedSeats.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="font-mono-num text-zinc-200">
                    Ghế <strong className="text-white">{s.id}</strong>{' '}
                    <span className="text-zinc-500 uppercase">({s.type})</span>
                  </span>
                  <span className="font-mono-num text-zinc-300">
                    {formatVND(calculateSeatUnitPrice(showtime.basePrice, s))}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-zinc-800/80 pt-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Ghế đã chọn ({selectedSeats.length})</span>
              <span className="font-mono-num font-bold text-white">
                {selectedSeats.length > 0
                  ? selectedSeats.map((s) => s.id).join(', ')
                  : 'Chưa chọn'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Tạm tính tiền vé</span>
              <span className="font-mono-num text-zinc-200">{formatVND(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Phí tiện ích (5.000 ₫/ghế)</span>
              <span className="font-mono-num text-zinc-200">{formatVND(serviceFee)}</span>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
              <span className="text-sm font-semibold text-white">Tổng thanh toán</span>
              <span className="font-mono-num text-xl font-bold text-[#E50914]">
                {formatVND(totalAmount)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || holdMutation.isPending}
            onClick={handleProceedCheckout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition-colors"
          >
            <Ticket className="h-4 w-4" />
            {holdMutation.isPending
              ? 'Đang khóa ghế...'
              : isAuthenticated
              ? 'Giữ ghế & Thanh toán'
              : 'Đăng nhập để tiếp tục'}
          </button>

          <p className="text-[11px] text-zinc-500 flex items-center gap-1.5 justify-center">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Chống trùng ghế thời gian thực · Giữ chỗ 8 phút
          </p>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800 bg-[#0d0d10]/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-zinc-400 truncate">
            {selectedSeats.length > 0
              ? `Ghế: ${selectedSeats.map((s) => s.id).join(', ')}`
              : 'Chạm vào ghế trống để chọn'}
          </p>
          <p className="font-mono-num text-base font-bold text-[#E50914]">
            {formatVND(totalAmount)}
          </p>
        </div>
        <button
          type="button"
          disabled={selectedSeats.length === 0 || holdMutation.isPending}
          onClick={handleProceedCheckout}
          className="shrink-0 rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:bg-zinc-800 disabled:text-zinc-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
        >
          {holdMutation.isPending ? 'Đang xử lý...' : 'Tiếp tục'}
        </button>
      </div>
    </div>
  );
};
