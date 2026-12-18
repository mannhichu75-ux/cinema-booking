import React, { useState } from 'react';
import { BarChart3, Film, Ticket, TrendingUp, Users } from 'lucide-react';
import { PageLoader } from '../../components/Skeletons';
import { useAdminOverview } from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../../utils/format';

export const AdminOverviewPage: React.FC = () => {
  const [period, setPeriod] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const { data, isLoading } = useAdminOverview(period);

  if (isLoading || !data) {
    return <PageLoader label="Đang tổng hợp báo cáo doanh thu..." />;
  }

  const maxRevenue = Math.max(...data.revenueSeries.map((d) => d.revenue), 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
            Báo cáo điều hành
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
            Tổng Quan Hệ Thống Rạp
          </h1>
        </div>

        <div className="inline-flex rounded-md border border-zinc-800 bg-[#121215] p-1">
          {(
            [
              { id: 'daily', label: 'Theo ngày' },
              { id: 'monthly', label: 'Theo tháng' },
              { id: 'yearly', label: 'Theo năm' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors ${
                period === tab.id ? 'bg-[#E50914] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Doanh thu vé đã thanh toán</span>
            <TrendingUp className="h-4 w-4 text-[#E50914]" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-white">
            {formatVND(data.summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-zinc-500">
            {data.summary.totalBookings} đơn đặt vé ghi nhận
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Số vé đã bán</span>
            <Ticket className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-white">
            {data.summary.totalTicketsSold}
          </p>
          <p className="text-[11px] text-zinc-500">
            Tỉ lệ lấp đầy suất mẫu: {data.summary.occupancyRate}%
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Phim đang chiếu</span>
            <Film className="h-4 w-4 text-amber-400" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-white">
            {data.summary.activeMoviesCount}
          </p>
          <p className="text-[11px] text-zinc-500">Đang mở bán suất IMAX / 4DX / 2D</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Khách hàng đăng ký</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-white">
            {data.summary.totalCustomers}
          </p>
          <p className="text-[11px] text-zinc-500">Thành viên đang hoạt động</p>
        </div>
      </div>

      {/* Revenue Bar Chart + Top Movies */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#E50914]" />
              Biểu đồ doanh thu ({period === 'daily' ? '7 ngày' : period === 'monthly' ? '6 tháng' : '3 năm'})
            </h2>
          </div>

          <div className="h-64 flex items-end gap-3 pt-4">
            {data.revenueSeries.map((pt) => {
              const heightPct = Math.max(8, Math.round((pt.revenue / maxRevenue) * 100));
              return (
                <div key={pt.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono-num text-zinc-400 text-center">
                    {Math.round(pt.revenue / 1000000)}M
                  </span>
                  <div className="w-full max-w-[44px] bg-zinc-900 rounded-t-md h-full flex items-end overflow-hidden border border-zinc-800/60">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-gradient-to-t from-[#E50914] to-rose-500 rounded-t-sm transition-all duration-300"
                      title={`${pt.label}: ${formatVND(pt.revenue)} (${pt.tickets} vé)`}
                    />
                  </div>
                  <span className="text-xs font-mono-num text-zinc-300">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Phim doanh thu cao nhất
          </h2>
          {data.topMovies.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Chưa có dữ liệu doanh thu theo phim.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topMovies.map((tm, idx) => (
                <div
                  key={tm.movieId}
                  className="flex items-center justify-between border-b border-zinc-800/70 pb-3 last:border-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      <span className="font-mono-num text-[#E50914] mr-2">#{idx + 1}</span>
                      {tm.title}
                    </p>
                    <p className="text-xs text-zinc-400 font-mono-num mt-0.5">
                      {tm.tickets} vé đã xuất
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-white">
                    {formatVND(tm.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Giao dịch đặt vé gần nhất
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Mã vé</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Phim & Suất</th>
                <th className="px-4 py-3">Ghế</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {data.recentBookings.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    {b.bookingCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-white font-medium">{b.customerName}</div>
                    <div className="text-zinc-500">{b.customerEmail}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-white">{b.movieTitle}</div>
                    <div className="text-zinc-500 font-mono-num">
                      {b.showTime} · {formatDateVN(b.showDate)}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-zinc-200">
                    {b.seats.map((s) => s.seatId).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    {formatVND(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold uppercase ${
                        b.paymentStatus === 'paid'
                          ? 'text-emerald-400'
                          : b.bookingStatus === 'pending_payment'
                          ? 'text-amber-400'
                          : 'text-zinc-500'
                      }`}
                    >
                      {b.paymentStatus === 'paid'
                        ? 'Đã thanh toán'
                        : b.bookingStatus === 'pending_payment'
                        ? 'Đang giữ ghế'
                        : 'Hết hạn/Hủy'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
