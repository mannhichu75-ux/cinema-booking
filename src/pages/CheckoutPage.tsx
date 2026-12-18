import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Tag,
  Ticket,
  XCircle,
} from 'lucide-react';
import { PageLoader } from '../components/Skeletons';
import { TicketQR } from '../components/TicketQR';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  useApplyCouponMutation,
  useBooking,
  useCompleteCheckoutMutation,
} from '../hooks/useCinemaQueries';
import { cinemaService } from '../services/cinemaService';
import type { Booking, PaymentMethod, PaymentTransaction } from '../types';
import { formatCountdown, formatDateVN, formatVND } from '../utils/format';

export const CheckoutPage: React.FC = () => {
  const { bookingId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { idToken } = useAuth();
  const { showToast } = useToast();

  const { data: localBooking, isLoading, refetch } = useBooking(bookingId);
  const applyCoupon = useApplyCouponMutation();
  const completeCheckout = useCompleteCheckoutMutation();

  const [couponInput, setCouponInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('vnpay');
  const [bankCode, setBankCode] = useState('NCB');
  const [secondsLeft, setSecondsLeft] = useState<number>(480);
  const [completedTxn, setCompletedTxn] = useState<PaymentTransaction | null>(null);
  const [serverBooking, setServerBooking] = useState<Booking | null>(null);
  const [vnpayConfigured, setVnpayConfigured] = useState<boolean | null>(null);
  const [isInitiatingVnpay, setIsInitiatingVnpay] = useState(false);
  const [vnpayError, setVnpayError] = useState<string | null>(null);

  // Return URL query params are strictly informational UI hints — NEVER trusted to confirm payment
  const vnpReturnTxnRef = searchParams.get('vnp_txn') || '';
  const vnpReturnSig = searchParams.get('sig');
  const vnpReturnCode = searchParams.get('code') || '';

  const booking = serverBooking ?? localBooking;

  useEffect(() => {
    let active = true;
    cinemaService
      .getBackendHealth()
      .then((health) => {
        if (active) setVnpayConfigured(health.vnpayConfigured);
      })
      .catch(() => {
        if (active) setVnpayConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!booking?.holdExpiresAt || booking.bookingStatus !== 'pending_payment') return;

    const updateTimer = () => {
      const diff = Math.floor(
        (new Date(booking.holdExpiresAt!).getTime() - Date.now()) / 1000
      );
      setSecondsLeft(Math.max(0, diff));
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [booking?.holdExpiresAt, booking?.bookingStatus]);

  useEffect(() => {
    if (!vnpReturnTxnRef || !bookingId || !idToken) return;
    if (booking?.bookingStatus === 'confirmed' && booking?.paymentStatus === 'paid') return;

    let active = true;
    const poll = () => {
      cinemaService
        .fetchServerBookingStatus(bookingId, idToken)
        .then((srv) => {
          if (active && srv) setServerBooking(srv);
        })
        .catch(() => undefined);
    };
    poll();
    const interval = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [vnpReturnTxnRef, bookingId, idToken, booking?.bookingStatus, booking?.paymentStatus]);

  const handleRefreshServerBooking = async () => {
    if (idToken) {
      const srv = await cinemaService.fetchServerBookingStatus(bookingId, idToken);
      if (srv) {
        setServerBooking(srv);
        return;
      }
    }
    await refetch();
    setServerBooking(null);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    try {
      await applyCoupon.mutateAsync({
        bookingId: booking.id,
        code: couponInput.trim() || null,
      });
      showToast(
        couponInput.trim() ? 'Đã áp dụng mã giảm giá.' : 'Đã gỡ mã giảm giá.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ.', 'error');
    }
  };

  const handleVnpayRedirectCheckout = async () => {
    if (!booking) return;
    if (secondsLeft <= 0 && booking.bookingStatus === 'pending_payment') {
      showToast('Hết thời gian giữ ghế. Vui lòng chọn lại suất chiếu.', 'error');
      refetch();
      return;
    }

    setVnpayError(null);
    setIsInitiatingVnpay(true);
    try {
      const result = await cinemaService.createVnpayGatewaySession({
        bookingId: booking.id,
        couponCode: booking.couponCode,
        bankCode,
        idToken,
      });
      const parsedRedirect = new URL(result.paymentUrl);
      if (parsedRedirect.protocol !== 'https:' && parsedRedirect.protocol !== 'http:') {
        throw new Error('URL thanh toán VNPay trả về không hợp lệ.');
      }
      window.location.assign(parsedRedirect.toString());
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo phiên thanh toán VNPay Sandbox.';
      setVnpayError(msg);
      showToast(msg, 'error');
    } finally {
      setIsInitiatingVnpay(false);
    }
  };

  const handleMomoCheckout = async (simulateSuccess: boolean) => {
    if (!booking) return;
    if (secondsLeft <= 0 && booking.bookingStatus === 'pending_payment') {
      showToast('Hết thời gian giữ ghế. Vui lòng chọn lại suất chiếu.', 'error');
      refetch();
      return;
    }
    try {
      const result = await completeCheckout.mutateAsync({
        bookingId: booking.id,
        paymentMethod: 'momo',
        bankCode: 'MOMO',
        simulateSuccess,
      });
      setCompletedTxn(result.transaction);
      if (result.booking.paymentStatus === 'paid') {
        showToast('Thanh toán thành công! Vé QR của bạn đã sẵn sàng.', 'success');
      } else {
        showToast('Giao dịch thanh toán đã bị hủy hoặc không thành công.', 'error');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xử lý thanh toán.', 'error');
    }
  };

  if (isLoading) return <PageLoader label="Đang tải thông tin thanh toán..." />;

  if (!booking) {
    return (
      <div className="pt-28 pb-20 max-w-2xl mx-auto px-4 text-center space-y-4">
        <h1 className="font-display text-4xl text-white">Không tìm thấy đơn giữ vé</h1>
        <p className="text-sm text-zinc-400">
          Phiên giữ ghế không tồn tại hoặc đã hết hạn.
        </p>
        <Link
          to="/movies"
          className="inline-flex rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Chọn phim khác
        </Link>
      </div>
    );
  }

  // Transaction Confirmation View (ONLY shown when authoritative booking record is confirmed & paid)
  if (booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid') {
    return (
      <div className="pt-24 pb-20 max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-6 flex items-start gap-4">
          <CheckCircle2 className="h-8 w-8 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs uppercase tracking-widest text-emerald-400 font-bold">
              Đặt vé thành công · Đã xuất vé điện tử
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
              Mã vé: <span className="font-mono-num">{booking.bookingCode}</span>
            </h1>
            <p className="text-sm text-zinc-300 mt-1">
              Xuất trình mã QR bên dưới tại quầy soát vé của {booking.cinemaName} để vào phòng
              chiếu.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={booking.moviePosterUrl}
                alt={booking.movieTitle}
                referrerPolicy="no-referrer"
                className="h-24 w-16 rounded object-cover border border-zinc-800"
              />
              <div>
                <h2 className="text-xl font-bold text-white">{booking.movieTitle}</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {booking.cinemaName} · {booking.roomName} ({booking.roomFormat})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#080808] border border-zinc-800/80 rounded-lg p-4">
              <div>
                <p className="text-zinc-500">Ngày chiếu</p>
                <p className="font-mono-num font-semibold text-white mt-0.5">
                  {formatDateVN(booking.showDate)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Giờ chiếu</p>
                <p className="font-mono-num font-semibold text-white mt-0.5">
                  {booking.showTime}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Ghế đã đặt</p>
                <p className="font-mono-num font-bold text-[#E50914] mt-0.5">
                  {booking.seats.map((s) => s.seatId).join(', ')}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Đã thanh toán</p>
                <p className="font-mono-num font-bold text-emerald-400 mt-0.5">
                  {formatVND(booking.totalAmount)}
                </p>
              </div>
            </div>

            {(completedTxn || vnpReturnTxnRef) && (
              <p className="text-[11px] text-zinc-500 font-mono-num">
                Mã giao dịch:{' '}
                {completedTxn?.vnpTxnRef || vnpReturnTxnRef}
                {completedTxn?.vnpBankCode ? ` · Ngân hàng ${completedTxn.vnpBankCode}` : ''}
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <TicketQR payload={booking.qrPayload} label={booking.bookingCode} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-3 text-sm font-bold text-white"
          >
            <Ticket className="h-4 w-4" />
            Xem trong Vé của tôi
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md border border-zinc-700 px-5 py-3 text-sm font-medium text-zinc-200 hover:border-white"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const isExpired = booking.bookingStatus === 'expired' || secondsLeft === 0;

  return (
    <div className="pt-24 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Countdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
            Bước 3/3 · Thanh toán đặt vé
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
            Xác Nhận & Thanh Toán
          </h1>
        </div>

        <div
          className={`inline-flex items-center gap-2.5 rounded-lg border px-4 py-2.5 ${
            isExpired
              ? 'border-[#E50914]/60 bg-red-950/30 text-red-300'
              : 'border-amber-500/40 bg-amber-950/20 text-amber-300'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" />
          <div className="text-xs">
            <span className="text-zinc-400 mr-2">Thời gian giữ ghế:</span>
            <span className="font-mono-num text-base font-bold">
              {formatCountdown(secondsLeft)}
            </span>
          </div>
        </div>
      </div>

      {/* VNPay Return URL Banner (Never trusts URL params to confirm tickets — awaits server IPN) */}
      {vnpReturnTxnRef && (
        <div
          className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            vnpReturnSig === '0'
              ? 'border-[#E50914]/50 bg-red-950/25'
              : 'border-amber-500/40 bg-amber-950/20'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 mt-0.5 ${
                vnpReturnSig === '0' ? 'text-[#E50914]' : 'text-amber-400'
              }`}
            />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-white">
                {vnpReturnSig === '0'
                  ? `Chữ ký phản hồi VNPay không hợp lệ cho mã GD ${vnpReturnTxnRef}`
                  : vnpReturnCode === '00'
                  ? `Đã quay về từ VNPay (${vnpReturnTxnRef}) · Đang chờ xác nhận IPN từ máy chủ`
                  : `Giao dịch ${vnpReturnTxnRef} chưa hoàn tất tại VNPay (Mã phản hồi: ${vnpReturnCode || 'N/A'})`}
              </p>
              <p className="text-zinc-300">
                Vì lý do bảo mật, vé điện tử chỉ được phát hành khi VNPay gửi thông báo IPN hợp lệ
                về máy chủ và khớp chữ ký HMAC-SHA512.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshServerBooking}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-zinc-700 hover:border-white px-3.5 py-2 text-xs font-medium text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Kiểm tra trạng thái
          </button>
        </div>
      )}

      {isExpired && (
        <div className="rounded-xl border border-[#E50914]/50 bg-red-950/25 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-[#E50914] shrink-0" />
            <div>
              <p className="font-semibold text-white text-sm">
                Thời gian giữ ghế đã hết hạn
              </p>
              <p className="text-xs text-zinc-300">
                Các ghế của bạn đã được mở khóa cho khách hàng khác. Vui lòng chọn lại ghế.
              </p>
            </div>
          </div>
          <Link
            to={`/seats/${booking.showtimeId}`}
            className="shrink-0 rounded-md bg-[#E50914] px-4 py-2 text-xs font-bold text-white"
          >
            Chọn lại ghế
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-8 items-start">
        {/* Left: Coupon + Payment Method */}
        <div className="space-y-6">
          {/* Coupon Box */}
          <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#E50914]" />
              Mã khuyến mãi
            </h2>
            <form onSubmit={handleApplyCoupon} className="flex gap-2.5">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Nhập mã (VD: IMAX20 hoặc CINEMA50K)"
                disabled={isExpired}
                className="flex-1 rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm font-mono-num text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isExpired || applyCoupon.isPending}
                className="rounded-md bg-zinc-800 hover:bg-zinc-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                Áp dụng
              </button>
            </form>
            <p className="text-xs text-zinc-500">
              Mã khả dụng: <span className="font-mono-num text-zinc-300">IMAX20</span> (giảm 20%
              đơn từ 200k) · <span className="font-mono-num text-zinc-300">CINEMA50K</span> (giảm
              50k đơn từ 300k)
            </p>
          </div>

          {/* Payment Method Adapter */}
          <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#E50914]" />
                Cổng thanh toán trực tuyến
              </h2>
              <span className="text-[11px] font-mono-num text-emerald-400">
                {vnpayConfigured ? 'VNPay Sandbox Active' : 'Server-Verified IPN'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('vnpay')}
                className={`rounded-lg border p-4 text-left transition-all ${
                  paymentMethod === 'vnpay'
                    ? 'border-[#E50914] bg-[#E50914]/10'
                    : 'border-zinc-800 bg-[#080808] hover:border-zinc-600'
                }`}
              >
                <p className="text-sm font-bold text-white">VNPay Sandbox</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Thẻ ATM nội địa, VNPay-QR, Visa/Mastercard
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('momo')}
                className={`rounded-lg border p-4 text-left transition-all ${
                  paymentMethod === 'momo'
                    ? 'border-[#E50914] bg-[#E50914]/10'
                    : 'border-zinc-800 bg-[#080808] hover:border-zinc-600'
                }`}
              >
                <p className="text-sm font-bold text-white">Ví MoMo</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Thanh toán nhanh qua ứng dụng MoMo
                </p>
              </button>
            </div>

            {paymentMethod === 'vnpay' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs text-zinc-400">
                    Chọn ngân hàng thanh toán Sandbox
                  </label>
                  <select
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                    className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
                  >
                    <option value="NCB">NCB — Ngân hàng Quốc Dân (Thẻ Test VNPay)</option>
                    <option value="VNPAYQR">VNPAYQR — Quét mã QR Ngân hàng</option>
                    <option value="VIETCOMBANK">Vietcombank</option>
                    <option value="INTCARD">Thẻ thanh toán quốc tế (Visa / Mastercard)</option>
                  </select>
                </div>

                {vnpayConfigured === false && (
                  <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-3.5 text-xs text-amber-200 leading-relaxed">
                    Cổng thanh toán VNPay Sandbox trên máy chủ chưa được cấu hình thông số kết nối.
                    Vé điện tử chỉ được xác nhận qua VNPay IPN phía server.
                  </div>
                )}

                {vnpayError && (
                  <div className="rounded-lg border border-[#E50914]/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200">
                    <XCircle className="h-4 w-4 text-[#E50914] shrink-0 mt-0.5" />
                    <span>{vnpayError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isExpired || isInitiatingVnpay}
                  onClick={handleVnpayRedirectCheckout}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  {isInitiatingVnpay
                    ? 'Đang tạo liên kết VNPay...'
                    : `Thanh toán VNPay ${formatVND(booking.totalAmount)}`}
                </button>
              </div>
            )}

            {paymentMethod === 'momo' && (
              <div className="space-y-4">
                {completedTxn && completedTxn.status === 'failed' && (
                  <div className="rounded-lg border border-[#E50914]/50 bg-red-950/30 p-3.5 flex items-center gap-2.5 text-xs text-red-200">
                    <XCircle className="h-4 w-4 text-[#E50914] shrink-0" />
                    <span>
                      Giao dịch {completedTxn.vnpTxnRef} không thành công. Bạn có thể thử thanh
                      toán lại trước khi hết thời gian giữ ghế.
                    </span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isExpired || completeCheckout.isPending}
                    onClick={() => handleMomoCheckout(true)}
                    className="flex-1 rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition-colors"
                  >
                    {completeCheckout.isPending
                      ? 'Đang xử lý giao dịch...'
                      : `Thanh toán MoMo ${formatVND(booking.totalAmount)}`}
                  </button>

                  <button
                    type="button"
                    disabled={isExpired || completeCheckout.isPending}
                    onClick={() => handleMomoCheckout(false)}
                    className="rounded-md border border-zinc-700 hover:border-zinc-500 px-4 py-3.5 text-xs font-medium text-zinc-300"
                  >
                    Hủy giao dịch
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4">
          <div className="flex items-start gap-3.5 pb-4 border-b border-zinc-800/80">
            <img
              src={booking.moviePosterUrl}
              alt={booking.movieTitle}
              referrerPolicy="no-referrer"
              className="h-24 w-16 rounded object-cover border border-zinc-800"
            />
            <div>
              <p className="text-[11px] font-mono-num text-zinc-400">
                Mã đơn: {booking.bookingCode}
              </p>
              <h3 className="font-bold text-white text-base mt-0.5">{booking.movieTitle}</h3>
              <p className="text-xs text-zinc-400 mt-1">{booking.cinemaName}</p>
              <p className="text-xs text-zinc-400">
                {booking.roomName} · {booking.roomFormat}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-400">Suất chiếu</span>
              <span className="font-mono-num text-white">
                {booking.showTime} · {formatDateVN(booking.showDate)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Ghế ({booking.seats.length})</span>
              <span className="font-mono-num font-bold text-white">
                {booking.seats.map((s) => s.seatId).join(', ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Tiền vé</span>
              <span className="font-mono-num text-zinc-200">{formatVND(booking.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Phí dịch vụ</span>
              <span className="font-mono-num text-zinc-200">
                {formatVND(booking.serviceFee)}
              </span>
            </div>
            {booking.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Giảm giá ({booking.couponCode})</span>
                <span className="font-mono-num">-{formatVND(booking.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-zinc-800 items-baseline">
              <span className="text-sm font-semibold text-white">Tổng thanh toán</span>
              <span className="font-mono-num text-xl font-bold text-[#E50914]">
                {formatVND(booking.totalAmount)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              HMAC-SHA512 Server Verified
            </span>
            <button
              type="button"
              onClick={async () => {
                await cinemaService.releaseBookingHold(booking.id);
                refetch();
                showToast('Đã hủy giữ ghế.', 'info');
              }}
              className="hover:text-white underline"
            >
              Hủy giữ ghế
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
