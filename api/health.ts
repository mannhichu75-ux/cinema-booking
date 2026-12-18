import type { Request, Response } from 'express';
import { isFirebaseAdminConfigured } from './_lib/firebaseAdmin';
import { isVnpayConfigured } from './_lib/vnpay';

export default function handler(_req: Request, res: Response) {
  res.status(200).json({
    ok: true,
    service: 'cinema-booking-vercel-function',
    firebaseAdminConfigured: isFirebaseAdminConfigured(),
    vnpayConfigured: isVnpayConfigured(),
    timestamp: new Date().toISOString(),
  });
}
