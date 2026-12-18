import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { isFirebaseAdminConfigured } from './api/_lib/firebaseAdmin';
import { isVnpayConfigured } from './api/_lib/vnpay';
import showtimesHandler from './api/showtimes/index';
import showtimeSeatsHandler from './api/showtimes/[id]/seats';
import holdSeatsHandler from './api/bookings/hold-seats';
import confirmBookingHandler from './api/bookings/confirm';
import releaseBookingHandler from './api/bookings/release';
import bookingDetailHandler from './api/bookings/[id]';
import vnpayCreateHandler from './api/payments/vnpay/create';
import vnpayReturnHandler from './api/payments/vnpay/return';
import vnpayIpnHandler from './api/payments/vnpay/ipn';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: false }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'cinema-booking-api',
      firebaseAdminConfigured: isFirebaseAdminConfigured(),
      vnpayConfigured: isVnpayConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // Mount Vercel Function handlers locally for unified dev & Node production hosting
  app.get('/api/showtimes', (req, res) => showtimesHandler(req, res));
  app.get('/api/showtimes/:id/seats', (req, res) => showtimeSeatsHandler(req, res));
  app.post('/api/bookings/hold-seats', (req, res) => holdSeatsHandler(req, res));
  app.post('/api/bookings/confirm', (req, res) => confirmBookingHandler(req, res));
  app.post('/api/bookings/release', (req, res) => releaseBookingHandler(req, res));
  app.get('/api/bookings/:id', (req, res) => bookingDetailHandler(req, res));
  app.post('/api/payments/vnpay/create', (req, res) => vnpayCreateHandler(req, res));
  app.get('/api/payments/vnpay/return', (req, res) => vnpayReturnHandler(req, res));
  app.get('/api/payments/vnpay/ipn', (req, res) => vnpayIpnHandler(req, res));
  app.post('/api/payments/vnpay/ipn', (req, res) => vnpayIpnHandler(req, res));

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CINEMA BOOKING server running on http://localhost:${PORT}`);
  });
}

startServer();
