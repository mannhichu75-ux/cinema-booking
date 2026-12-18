import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarClock,
  CreditCard,
  Film,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Tổng quan & Doanh thu', icon: BarChart3, end: true },
  { to: '/admin/movies', label: 'Quản lý Phim & Thể loại', icon: Film },
  { to: '/admin/cinemas', label: 'Rạp, Phòng & Ghế', icon: Building2 },
  { to: '/admin/showtimes', label: 'Lịch chiếu phim', icon: CalendarClock },
  { to: '/admin/bookings', label: 'Đơn đặt vé', icon: Ticket },
  { to: '/admin/customers', label: 'Khách hàng', icon: Users },
  { to: '/admin/coupons', label: 'Mã giảm giá', icon: Tag },
  { to: '/admin/transactions', label: 'Giao dịch VNPay', icon: CreditCard },
];

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, hasAdminAccount, login, bootstrapAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!hasAdminAccount) {
        await bootstrapAdmin({ fullName, email, password });
        showToast('Đã khởi tạo tài khoản Quản trị viên thành công.', 'success');
      } else {
        const logged = await login(email, password);
        if (logged.role !== 'admin') {
          showToast('Tài khoản này không có quyền Quản trị viên.', 'error');
        } else {
          showToast('Đăng nhập cổng Quản trị thành công.', 'success');
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xác thực thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#111114] p-7 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-md bg-[#E50914] flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-white" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
                  Cinema Admin RBAC
                </p>
                <h1 className="text-lg font-bold">
                  {hasAdminAccount ? 'Đăng nhập Quản trị viên' : 'Thiết lập Quản trị viên đầu tiên'}
                </h1>
              </div>
            </div>
            <Link
              to="/"
              className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trang chủ
            </Link>
          </div>

          {user && user.role !== 'admin' && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                Bạn đang đăng nhập bằng tài khoản khách hàng ({user.email}). Vui lòng đăng nhập bằng
                tài khoản quản trị viên để tiếp tục.
              </div>
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="space-y-4">
            {!hasAdminAccount && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Họ tên Quản trị viên
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Quản lý Hệ thống Rạp"
                  className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Email Quản trị
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cinemabooking.vn"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Mật khẩu (tối thiểu 8 ký tự)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#E50914] hover:bg-[#f6121d] disabled:opacity-60 py-2.5 text-sm font-bold text-white transition-colors"
            >
              {submitting
                ? 'Đang xác thực...'
                : hasAdminAccount
                ? 'Truy cập Bảng quản trị'
                : 'Kích hoạt tài khoản Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-zinc-800/80 bg-[#0c0c0f]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800/80">
          <Link to="/admin" className="flex items-center gap-2">
            <span className="h-7 w-7 rounded bg-[#E50914] flex items-center justify-center text-white">
              <Film className="h-4 w-4" />
            </span>
            <span className="font-display text-xl tracking-wider text-white">
              ADMIN<span className="text-[#E50914]">CINEMA</span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E50914] text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800/80 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-zinc-500 truncate">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 text-center rounded-md border border-zinc-800 hover:border-zinc-600 py-1.5 text-xs text-zinc-300"
            >
              Xem trang rạp
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="p-1.5 rounded-md border border-zinc-800 text-zinc-400 hover:text-white"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-zinc-800/80 bg-[#0c0c0f]/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              className="lg:hidden p-2 rounded-md border border-zinc-800 text-zinc-300"
              aria-label="Mở menu quản trị"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="text-xs uppercase tracking-widest text-zinc-400 font-semibold">
              Hệ thống điều hành cụm rạp Cinema Booking
            </span>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về giao diện khách hàng
          </Link>
        </header>

        {sidebarOpen && (
          <div className="lg:hidden border-b border-zinc-800 bg-[#0c0c0f] p-3 grid grid-cols-2 gap-1.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium ${
                      isActive ? 'bg-[#E50914] text-white' : 'text-zinc-400 bg-zinc-900/60'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
