import { getBookingEngine } from '../../_lib/bookingEngine';
import { verifyBookingCaller } from '../../_lib/firebaseAdmin';
import { handleRouteError, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from '../../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const caller = await verifyBookingCaller(req);
    const body = await readJsonBody<{
      bookingId?: string;
      couponCode?: string | null;
      bankCode?: string;
    }>(req);

    const bookingId = String(body.bookingId || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(bookingId)) {
      sendJson(res, 400, {
        error: 'Mã đơn đặt vé không hợp lệ.',
        code: 'INVALID_BOOKING_ID',
      });
      return;
    }

    const rawBankCode = body.bankCode ? String(body.bankCode).trim().toUpperCase() : undefined;
    if (rawBankCode && !/^[A-Z0-9]{2,20}$/.test(rawBankCode)) {
      sendJson(res, 400, {
        error: 'Mã ngân hàng thanh toán không hợp lệ.',
        code: 'INVALID_BANK_CODE',
      });
      return;
    }

    const forwardedFor = req.headers['x-forwarded-for'];
    const rawIp =
      (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(',')[0]) ||
      req.socket?.remoteAddress ||
      '127.0.0.1';
    const ipAddr = rawIp.replace(/^::ffff:/, '').trim() || '127.0.0.1';

    const engine = getBookingEngine();
    const result = await engine.createVnpayPayment({
      bookingId,
      caller,
      couponCode: body.couponCode ? String(body.couponCode).trim() : null,
      bankCode: rawBankCode,
      ipAddr,
    });

    sendJson(res, 201, result);
  } catch (err) {
    handleRouteError(res, err);
  }
}
