import React, { useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAdminCoupons, useAdminManagementMutations } from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND } from '../../utils/format';

export const AdminCouponsPage: React.FC = () => {
  const { data: coupons = [] } = useAdminCoupons();
  const { createCoupon, toggleCoupon } = useAdminManagementMutations();
  const { showToast } = useToast();

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderAmount, setMinOrderAmount] = useState(200000);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCoupon.mutateAsync({
        code,
        description: description || `Ưu đãi mã ${code.toUpperCase()}`,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        maxUses: 200,
        expiresAt: '2027-12-31T23:59:59.000Z',
        isActive: true,
      });
      setCode('');
      setDescription('');
      showToast('Đã tạo mã khuyến mãi mới.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo mã.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Khuyến mãi
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Quản Lý Mã Giảm Giá
        </h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4"
      >
        <h2 className="text-sm font-bold uppercase text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#E50914]" />
          Tạo mã giảm giá
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Mã (VD: VIP30)"
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          >
            <option value="percent">Giảm theo %</option>
            <option value="fixed">Giảm tiền cố định</option>
          </select>
          <input
            type="number"
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(Number(e.target.value))}
            placeholder="Giá trị giảm"
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
          />
          <input
            type="number"
            min={0}
            step={10000}
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(Number(e.target.value))}
            placeholder="Đơn tối thiểu"
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả..."
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-5 py-2 text-xs font-bold uppercase text-white"
        >
          Phát hành mã
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-zinc-800 bg-[#121215] p-5 flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-[#E50914]" />
                <span className="font-mono-num text-lg font-bold text-white">{c.code}</span>
                <span
                  className={`text-xs font-semibold ${
                    c.isActive ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  · {c.isActive ? 'Đang kích hoạt' : 'Tạm khóa'}
                </span>
              </div>
              <p className="text-xs text-zinc-300">{c.description}</p>
              <p className="text-[11px] text-zinc-500 font-mono-num">
                Đơn tối thiểu {formatVND(c.minOrderAmount)} · Đã dùng {c.usedCount}/{c.maxUses} ·
                HSD {formatDateVN(c.expiresAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleCoupon.mutate(c.id)}
              className="rounded-md border border-zinc-700 hover:border-white px-3 py-1.5 text-xs font-semibold text-zinc-200"
            >
              {c.isActive ? 'Khóa' : 'Mở lại'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
