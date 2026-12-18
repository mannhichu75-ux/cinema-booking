import { getBookingEngine } from '../../_lib/bookingEngine';
import { getQueryString, handleRouteError, sendJson, type ApiRequest, type ApiResponse } from '../../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const showtimeId = getQueryString(req, 'id');
    const engine = getBookingEngine();
    const seatMap = await engine.getSeatMap(showtimeId);
    sendJson(res, 200, seatMap);
  } catch (err) {
    handleRouteError(res, err);
  }
}
