import React, { useMemo, useState } from 'react';
import { Search, Ticket } from 'lucide-react';
import { useAdminBookings } from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../../utils/format';

export const AdminBookingsPage: React.FC = () => {
  const { data: bookings = [] } = useAdminBookings();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchQ =
        !q ||
        b.bookingCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.movieTitle.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || b.paymentStatus === statusFilter;
      return matchQ && matchStatus;
    });
  }, [bookings, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Quản lý đơn vé
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Danh Sách Đơn Đặt Vé ({bookings.length})
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo mã vé, tên khách hàng, tên phim..."
            className="w-full rounded-md border border-zinc-800 bg-[#121215] pl-9 pr-3 py-2 text-sm text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-sm text-white"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="paid">Đã thanh toán</option>
          <option value="pending">Đang chờ thanh toán</option>
          <option value="expired">Hết hạn giữ ghế</option>
          <option value="failed">Thất bại / Hủy</option>
        </select>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Mã vé</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Phim & Rạp</th>
                <th className="px-4 py-3">Suất & Ghế</th>
                <th className="px-4 py-3">Thanh toán</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="h-3.5 w-3.5 text-[#E50914]" />
                      {b.bookingCode}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-white font-medium">{b.customerName}</p>
                    <p className="text-zinc-500">{b.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-white">{b.movieTitle}</p>
                    <p className="text-zinc-500">{b.cinemaName}</p>
                  </td>
                  <td className="px-4 py-3 font-mono-num">
                    <p className="text-zinc-200">
                      {b.showTime} · {formatDateVN(b.showDate)}
                    </p>
                    <p className="text-[#E50914] font-bold">
                      {b.seats.map((s) => s.seatId).join(', ')}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    {formatVND(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">
                    <span
                      className={
                        b.paymentStatus === 'paid'
                          ? 'text-emerald-400'
                          : b.paymentStatus === 'pending'
                          ? 'text-amber-400'
                          : 'text-zinc-500'
                      }
                    >
                      {b.paymentStatus}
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
