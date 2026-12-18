import { getBookingEngine } from '../_lib/bookingEngine';
import { verifyBookingCaller } from '../_lib/firebaseAdmin';
import { handleRouteError, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const caller = await verifyBookingCaller(req);
    const body = await readJsonBody<{
      bookingId?: string;
      paymentMethod?: 'vnpay' | 'momo';
    }>(req);

    const engine = getBookingEngine();
    const booking = await engine.confirmBooking({
      bookingId: String(body.bookingId || '').trim(),
      caller,
      paymentMethod: body.paymentMethod === 'momo' ? 'momo' : 'vnpay',
    });

    sendJson(res, 200, { booking });
  } catch (err) {
    handleRouteError(res, err);
  }
}
