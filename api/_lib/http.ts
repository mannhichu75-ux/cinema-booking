import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, unknown>;
  params?: Record<string, string | undefined>;
  body?: unknown;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (payload: unknown) => unknown;
}

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const statusChain = res.status(statusCode);
    if (typeof statusChain.json === 'function') {
      statusChain.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody<T = Record<string, unknown>>(req: ApiRequest): Promise<T> {
  if (req.body && typeof req.body === 'object') {
    return req.body as T;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}') as T;
  }

  return new Promise<T>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve((raw ? JSON.parse(raw) : {}) as T);
      } catch {
        reject(new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

export function getQueryString(req: ApiRequest, key: string): string {
  const direct = req.params?.[key] ?? req.query?.[key];
  if (Array.isArray(direct)) return String(direct[0] ?? '').trim();
  if (direct !== undefined) return String(direct).trim();

  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    return parsed.searchParams.get(key)?.trim() || '';
  }
  return '';
}

export function extractBearerToken(req: ApiRequest): string | null {
  const raw = req.headers.authorization;
  if (!raw || typeof raw !== 'string') return null;
  if (!raw.startsWith('Bearer ')) return null;
  const token = raw.slice(7).trim();
  return token || null;
}

export function handleRouteError(res: ApiResponse, err: unknown): void {
  if (err instanceof ApiError) {
    sendJson(res, err.statusCode, {
      error: err.message,
      code: err.code,
    });
    return;
  }
  console.error('Unhandled booking API error:', err);
  sendJson(res, 500, {
    error: 'Lỗi hệ thống đặt vé. Vui lòng thử lại sau.',
    code: 'INTERNAL_ERROR',
  });
}
