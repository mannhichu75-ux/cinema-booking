import React from 'react';
import { Users } from 'lucide-react';
import { useAdminBookings, useAdminCustomers } from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../../utils/format';

export const AdminCustomersPage: React.FC = () => {
  const { data: customers = [] } = useAdminCustomers();
  const { data: bookings = [] } = useAdminBookings();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Thành viên hệ thống
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Danh Sách Khách Hàng ({customers.length})
        </h1>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center gap-2">
          <Users className="h-4 w-4 text-[#E50914]" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">
            Hồ sơ & Lịch sử chi tiêu
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Số điện thoại</th>
                <th className="px-4 py-3">Thành phố</th>
                <th className="px-4 py-3">Số đơn vé</th>
                <th className="px-4 py-3">Tổng chi tiêu</th>
                <th className="px-4 py-3">Ngày tham gia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {customers.map((c) => {
                const userPaid = bookings.filter(
                  (b) => b.userId === c.uid && b.paymentStatus === 'paid'
                );
                const spent = userPaid.reduce((s, b) => s + b.totalAmount, 0);
                return (
                  <tr key={c.uid} className="hover:bg-zinc-900/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{c.fullName}</p>
                      <p className="text-zinc-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-zinc-300">
                      {c.phone || '—'}
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{c.city || '—'}</td>
                    <td className="px-4 py-3 font-mono-num text-white">{userPaid.length}</td>
                    <td className="px-4 py-3 font-mono-num font-bold text-emerald-400">
                      {formatVND(spent)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-zinc-400">
                      {formatDateVN(c.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
