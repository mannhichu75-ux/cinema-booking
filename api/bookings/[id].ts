import { getBookingEngine } from '../_lib/bookingEngine';
import { verifyBookingCaller } from '../_lib/firebaseAdmin';
import { getQueryString, handleRouteError, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const caller = await verifyBookingCaller(req);
    const bookingId = getQueryString(req, 'id');
    const engine = getBookingEngine();
    const booking = await engine.getAuthorizedBooking({ bookingId, caller });
    sendJson(res, 200, { booking });
  } catch (err) {
    handleRouteError(res, err);
  }
}
