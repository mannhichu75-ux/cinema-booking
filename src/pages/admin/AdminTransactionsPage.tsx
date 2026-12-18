import React from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { useAdminTransactions } from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../../utils/format';

export const AdminTransactionsPage: React.FC = () => {
  const { data: transactions = [] } = useAdminTransactions();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Đối soát thanh toán
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Lịch Sử Giao Dịch VNPay / MoMo ({transactions.length})
        </h1>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[#E50914]" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">
            Sổ cái giao dịch cổng thanh toán
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Mã tham chiếu (TxnRef)</th>
                <th className="px-4 py-3">Mã vé</th>
                <th className="px-4 py-3">Cổng / Ngân hàng</th>
                <th className="px-4 py-3">Số tiền</th>
                <th className="px-4 py-3">Xác thực chữ ký</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    {t.vnpTxnRef}
                  </td>
                  <td className="px-4 py-3 font-mono-num text-zinc-300">{t.bookingCode}</td>
                  <td className="px-4 py-3 uppercase text-zinc-200">
                    {t.provider} · {t.vnpBankCode || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono-num font-bold text-white">
                    {formatVND(t.amount)}
                  </td>
                  <td className="px-4 py-3">
                    {t.signatureVerified ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        HMAC Hợp lệ ({t.vnpResponseCode})
                      </span>
                    ) : (
                      <span className="text-[#E50914]">Không hợp lệ</span>
                    )}
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">
                    <span
                      className={t.status === 'paid' ? 'text-emerald-400' : 'text-[#E50914]'}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-zinc-400">
                    {formatDateVN(t.createdAt)}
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
