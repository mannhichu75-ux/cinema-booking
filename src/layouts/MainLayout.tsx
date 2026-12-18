import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Film,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const MainLayout: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(trimmed ? `/movies?q=${encodeURIComponent(trimmed)}` : '/movies');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white font-semibold' : 'text-zinc-400 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#080808] text-[#F5F5F5]">
      {/* Fixed Netflix-style Navigation */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#080808]/95 backdrop-blur-md border-b border-zinc-800/80'
            : 'bg-gradient-to-b from-[#080808]/90 via-[#080808]/55 to-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
          {/* Brand + Nav */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <span className="h-8 w-8 rounded bg-[#E50914] flex items-center justify-center text-white shadow-lg shadow-[#E50914]/25">
                <Film className="h-4.5 w-4.5" />
              </span>
              <span className="font-display text-2xl tracking-wider text-white">
                CINEMA<span className="text-[#E50914]">BOOKING</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <NavLink to="/" end className={navLinkClass}>
                Trang chủ
              </NavLink>
              <NavLink to="/movies" className={navLinkClass}>
                Phim chiếu rạp
              </NavLink>
              <NavLink to="/showtimes" className={navLinkClass}>
                Lịch chiếu
              </NavLink>
              <NavLink to="/tickets" className={navLinkClass}>
                Vé của tôi
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-[#f6121d]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Quản trị
                </NavLink>
              )}
            </nav>
          </div>

          {/* Right Utilities */}
          <div className="flex items-center gap-3">
            {searchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="hidden sm:flex items-center bg-[#121215] border border-zinc-700 rounded-md px-3 py-1.5"
              >
                <Search className="h-4 w-4 text-zinc-400 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên phim, đạo diễn..."
                  autoFocus
                  className="bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none w-44 lg:w-56"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-zinc-500 hover:text-white ml-1"
                  aria-label="Đóng tìm kiếm"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden sm:inline-flex p-2 rounded-md text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Tìm kiếm phim"
              >
                <Search className="h-4.5 w-4.5" />
              </button>
            )}

            {isAuthenticated && user ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/tickets"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#121215] hover:border-zinc-600 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors"
                >
                  <Ticket className="h-3.5 w-3.5 text-[#E50914]" />
                  Vé
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-[#121215] hover:border-zinc-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                >
                  <User className="h-3.5 w-3.5 text-zinc-400" />
                  <span className="max-w-[110px] truncate">{user.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
                  aria-label="Đăng xuất"
                  title="Đăng xuất"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-4 py-2 text-sm font-semibold text-white transition-colors"
                >
                  Đăng ký
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-md text-zinc-300 hover:text-white hover:bg-zinc-900"
              aria-label="Mở menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-zinc-800 bg-[#0c0c0f] px-4 py-4 space-y-4">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center bg-[#141418] border border-zinc-800 rounded-md px-3 py-2"
            >
              <Search className="h-4 w-4 text-zinc-400 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên phim..."
                className="bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none w-full"
              />
            </form>
            <nav className="flex flex-col space-y-2.5">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-zinc-200"
              >
                Trang chủ
              </Link>
              <Link
                to="/movies"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-zinc-200"
              >
                Phim chiếu rạp
              </Link>
              <Link
                to="/showtimes"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-zinc-200"
              >
                Lịch chiếu
              </Link>
              <Link
                to="/tickets"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-zinc-200"
              >
                Vé của tôi
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-semibold text-[#E50914]"
                >
                  Bảng điều khiển Admin
                </Link>
              )}
            </nav>
            <div className="pt-3 border-t border-zinc-800 flex items-center gap-3">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-md border border-zinc-700 py-2 text-sm font-medium text-white"
                  >
                    {user.fullName}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                      navigate('/');
                    }}
                    className="rounded-md bg-zinc-900 border border-zinc-800 px-4 py-2 text-sm text-zinc-300"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-md border border-zinc-700 py-2 text-sm font-medium text-white"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-md bg-[#E50914] py-2 text-sm font-semibold text-white"
                  >
                    Đăng ký
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-[#050507] text-zinc-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="h-7 w-7 rounded bg-[#E50914] flex items-center justify-center text-white">
                <Film className="h-4 w-4" />
              </span>
              <span className="font-display text-xl tracking-wider text-white">
                CINEMA<span className="text-[#E50914]">BOOKING</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-zinc-500">
              Hệ thống đặt vé xem phim trực tuyến chuẩn rạp IMAX Laser, 4DX Motion và Gold
              Class tại TP. Hồ Chí Minh, Hà Nội và Đà Nẵng.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-200">
              Khám phá
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/movies?status=now_showing" className="hover:text-white transition-colors">
                  Phim đang chiếu
                </Link>
              </li>
              <li>
                <Link to="/movies?status=coming_soon" className="hover:text-white transition-colors">
                  Phim sắp chiếu
                </Link>
              </li>
              <li>
                <Link to="/showtimes" className="hover:text-white transition-colors">
                  Lịch chiếu toàn hệ thống
                </Link>
              </li>
              <li>
                <Link to="/tickets" className="hover:text-white transition-colors">
                  Tra cứu vé điện tử QR
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-200">
              Cụm rạp tiêu biểu
            </h4>
            <ul className="space-y-2 text-xs text-zinc-500">
              <li>Bitexco IMAX · Quận 1, TP. HCM</li>
              <li>Thảo Điền Mall · TP. Thủ Đức</li>
              <li>Tràng Tiền Plaza · Hoàn Kiếm, Hà Nội</li>
              <li>Sông Hàn Center · Hải Châu, Đà Nẵng</li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-200">
              Hỗ trợ & Quản trị
            </h4>
            <ul className="space-y-2 text-xs">
              <li>Hotline: <span className="font-mono-num text-zinc-300">1900 6886</span></li>
              <li>Email: support@cinemabooking.vn</li>
              <li>
                <Link to="/admin" className="text-zinc-400 hover:text-[#E50914] transition-colors">
                  Cổng quản trị rạp (Admin)
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-900/80 py-5 px-4 text-center text-xs text-zinc-600">
          © {new Date().getFullYear()} CINEMA BOOKING Platform · Thanh toán bảo mật VNPay & QR E-Ticket
        </div>
      </footer>
    </div>
  );
};
