import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Ticket, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useUserBookings } from '../hooks/useCinemaQueries';
import { formatDateVN } from '../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const { data: bookings = [] } = useUserBookings(user?.uid);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'TP. Hồ Chí Minh');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phone || '');
    setCity(user.city || 'TP. Hồ Chí Minh');
  }, [user]);

  if (!user) return null;

  const paidCount = bookings.filter((b) => b.paymentStatus === 'paid').length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, phone, city });
      showToast('Đã cập nhật hồ sơ thành viên.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-24 pb-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-zinc-800/80 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
            Hồ sơ thành viên
          </p>
          <h1 className="font-display text-4xl text-white mt-1">{user.fullName}</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Tham gia từ {formatDateVN(user.createdAt)} · Vai trò:{' '}
            <span className="text-white uppercase font-semibold">{user.role}</span>
          </p>
        </div>

        <Link
          to="/tickets"
          className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-[#121215] hover:border-white px-4 py-2 text-xs font-semibold text-white"
        >
          <Ticket className="h-4 w-4 text-[#E50914]" />
          Vé đã mua ({paidCount})
        </Link>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-zinc-800 bg-[#121215] p-6 space-y-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <User className="h-4 w-4 text-[#E50914]" />
          Thông tin cá nhân
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Họ và tên</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full rounded-md border border-zinc-800/60 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-zinc-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Số điện thoại</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm font-mono-num text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Thành phố ưu tiên</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => logout()}
            className="text-xs font-medium text-zinc-400 hover:text-white underline"
          >
            Đăng xuất tài khoản
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </div>
  );
};
