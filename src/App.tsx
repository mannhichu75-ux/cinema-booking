import React, { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { MainLayout } from './layouts/MainLayout';
import { CheckoutPage } from './pages/CheckoutPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MovieDetailPage } from './pages/MovieDetailPage';
import { MoviesPage } from './pages/MoviesPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SeatSelectPage } from './pages/SeatSelectPage';
import { ShowtimeSelectPage } from './pages/ShowtimeSelectPage';
import { ShowtimesPage } from './pages/ShowtimesPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminCinemasPage } from './pages/admin/AdminCinemasPage';
import { AdminCouponsPage } from './pages/admin/AdminCouponsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminMoviesPage } from './pages/admin/AdminMoviesPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminShowtimesPage } from './pages/admin/AdminShowtimesPage';
import { AdminTransactionsPage } from './pages/admin/AdminTransactionsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BookingProvider>
          <ScrollToTop />
          <Routes>
            {/* Public & Customer Routes */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/movies/:id" element={<MovieDetailPage />} />
              <Route path="/showtimes" element={<ShowtimesPage />} />
              <Route path="/showtimes/:movieId" element={<ShowtimeSelectPage />} />
              <Route path="/seats/:showtimeId" element={<SeatSelectPage />} />
              <Route
                path="/checkout/:bookingId"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tickets"
                element={
                  <ProtectedRoute>
                    <MyTicketsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Admin Dashboard Routes (Separate Layout + RBAC) */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="movies" element={<AdminMoviesPage />} />
              <Route path="cinemas" element={<AdminCinemasPage />} />
              <Route path="showtimes" element={<AdminShowtimesPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="transactions" element={<AdminTransactionsPage />} />
            </Route>
          </Routes>
          <ToastContainer />
        </BookingProvider>
      </AuthProvider>
    </ToastProvider>
  );
};
export default App;
