import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Film, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('TP. Hồ Chí Minh');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await register({ fullName, email, phone, password, city });
      showToast('Đăng ký tài khoản thành công!', 'success');
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đăng ký thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] pt-24 pb-16 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#121215] p-7 shadow-2xl space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[#E50914] text-xs font-bold uppercase tracking-widest">
            <Film className="h-4 w-4" />
            Tạo tài khoản mới
          </div>
          <h1 className="font-display text-3xl text-white">Đăng Ký Thành Viên</h1>
          <p className="text-xs text-zinc-400">
            Quản lý lịch sử đặt vé QR, nhận ưu đãi IMAX & 4DX mỗi tuần.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Họ và tên</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Số điện thoại
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm font-mono-num text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Thành phố</label>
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

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Mật khẩu (tối thiểu 8 ký tự)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] pl-3.5 pr-10 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Xác nhận mật khẩu
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:opacity-60 py-3 text-sm font-bold uppercase tracking-wider text-white transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-white font-semibold hover:text-[#E50914]">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  );
};
