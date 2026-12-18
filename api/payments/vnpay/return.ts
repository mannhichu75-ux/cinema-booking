import { getBookingEngine } from '../../_lib/bookingEngine';
import { handleRouteError, sendJson, type ApiRequest, type ApiResponse } from '../../_lib/http';

function extractQueryRecord(req: ApiRequest): Record<string, string> {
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
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const query = extractQueryRecord(req);
    const engine = getBookingEngine();
    const inspection = await engine.inspectVnpayReturn({ query });

    // Return URL NEVER confirms booking — only verifies signature and reports authoritative server status
    const acceptHeader = String(req.headers.accept || '');
    if (query.format === 'json' || acceptHeader.includes('application/json')) {
      sendJson(res, inspection.signatureValid ? 200 : 400, {
        signatureValid: inspection.signatureValid,
        vnpTxnRef: inspection.vnpTxnRef,
        vnpResponseCode: inspection.vnpResponseCode,
        bookingId: inspection.booking?.id ?? null,
        bookingStatus: inspection.booking?.bookingStatus ?? null,
        paymentStatus: inspection.booking?.paymentStatus ?? null,
      });
      return;
    }

    const targetPath = inspection.booking
      ? `/checkout/${inspection.booking.id}?vnp_txn=${encodeURIComponent(
          inspection.vnpTxnRef
        )}&sig=${inspection.signatureValid ? '1' : '0'}&code=${encodeURIComponent(
          inspection.vnpResponseCode
        )}`
      : `/tickets?vnp_txn=${encodeURIComponent(inspection.vnpTxnRef)}&sig=${
          inspection.signatureValid ? '1' : '0'
        }`;

    res.statusCode = 302;
    res.setHeader('Location', targetPath);
    res.end();
  } catch (err) {
    handleRouteError(res, err);
  }
}
