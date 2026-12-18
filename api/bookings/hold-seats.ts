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
      showtimeId?: string;
      seatIds?: string[];
    }>(req);

    const engine = getBookingEngine();
    const booking = await engine.holdSeats({
      showtimeId: String(body.showtimeId || '').trim(),
      seatIds: Array.isArray(body.seatIds) ? body.seatIds : [],
      caller,
    });

    sendJson(res, 201, { booking });
  } catch (err) {
    handleRouteError(res, err);
  }
}
