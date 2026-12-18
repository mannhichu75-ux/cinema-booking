import { getBookingEngine } from '../../_lib/bookingEngine';
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from '../../_lib/http';

function extractParamsFromUrl(req: ApiRequest): Record<string, string> {
  const out: Record<string, string> = {};
  if (req.url) {
    const url = new URL(req.url, 'http://localhost');
    url.searchParams.forEach((v, k) => {
      out[k] = v;
    });
  }
  if (req.query) {
    for (const [k, v] of Object.entries(req.query)) {
      if (v !== undefined && v !== null) {
        out[k] = Array.isArray(v) ? String(v[0] ?? '') : String(v);
      }
    }
  }
  return out;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    sendJson(res, 405, { RspCode: '99', Message: 'Method Not Allowed' });
    return;
  }

  try {
    const queryParams = extractParamsFromUrl(req);
    const bodyParams =
      req.method === 'POST' ? await readJsonBody<Record<string, string>>(req) : {};
    const merged: Record<string, string> = { ...queryParams, ...bodyParams };

    const engine = getBookingEngine();
    const ipnResult = await engine.processVnpayIpn({ query: merged });
    sendJson(res, 200, ipnResult);
  } catch (err) {
    console.error('VNPay IPN handler error:', err);
    sendJson(res, 200, { RspCode: '99', Message: 'Unknown error' });
  }
}
