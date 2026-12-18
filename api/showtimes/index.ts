import { getBookingEngine } from '../_lib/bookingEngine';
import { getQueryString, handleRouteError, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const engine = getBookingEngine();
    const showtimes = await engine.listShowtimes({
      movieId: getQueryString(req, 'movieId') || undefined,
      city: getQueryString(req, 'city') || undefined,
      date: getQueryString(req, 'date') || undefined,
      cinemaId: getQueryString(req, 'cinemaId') || undefined,
      format: getQueryString(req, 'format') || undefined,
    });
    sendJson(res, 200, { showtimes });
  } catch (err) {
    handleRouteError(res, err);
  }
}
