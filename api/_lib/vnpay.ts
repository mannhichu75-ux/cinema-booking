import crypto from 'node:crypto';
import { ApiError } from './http';

export interface VnpayConfig {
  tmnCode: string;
  hashSecret: string;
  vnpUrl: string;
  returnUrl: string;
}

export function getVnpayConfig(): VnpayConfig {
  const tmnCode = process.env.VNP_TMN_CODE?.trim() || '';
  const hashSecret = process.env.VNP_HASH_SECRET?.trim() || '';
  const vnpUrl =
    process.env.VNP_URL?.trim() ||
    'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
  const appUrl = process.env.APP_URL?.trim() || 'http://localhost:3000';
  const returnUrl =
    process.env.VNP_RETURN_URL?.trim() || `${appUrl}/api/payments/vnpay/return`;

  if (!tmnCode || !hashSecret) {
    throw new ApiError(
      503,
      'VNPAY_NOT_CONFIGURED',
      'Thiếu cấu hình VNP_TMN_CODE hoặc VNP_HASH_SECRET ở biến môi trường phía server.'
    );
  }

  for (const [label, rawUrl] of [
    ['VNP_URL', vnpUrl],
    ['VNP_RETURN_URL', returnUrl],
  ] as const) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      throw new ApiError(500, 'INVALID_VNPAY_URL', `Cấu hình ${label} không hợp lệ.`);
    }
  }

  return { tmnCode, hashSecret, vnpUrl, returnUrl };
}

export function isVnpayConfigured(): boolean {
  return Boolean(
    process.env.VNP_TMN_CODE?.trim() && process.env.VNP_HASH_SECRET?.trim()
  );
}

function vnpEncode(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+');
}

export function formatVnpDate(date: Date): string {
  // VNPay requires GMT+7 (Asia/Ho_Chi_Minh) formatted as yyyyMMddHHmmss
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
  const vnDate = new Date(utcMs + 7 * 3600_000);
  const yyyy = vnDate.getFullYear();
  const MM = String(vnDate.getMonth() + 1).padStart(2, '0');
  const dd = String(vnDate.getDate()).padStart(2, '0');
  const HH = String(vnDate.getHours()).padStart(2, '0');
  const mm = String(vnDate.getMinutes()).padStart(2, '0');
  const ss = String(vnDate.getSeconds()).padStart(2, '0');
  return `${yyyy}${MM}${dd}${HH}${mm}${ss}`;
}

export function buildSortedVnpParams(
  rawParams: Record<string, string | number | undefined | null>
): Array<[string, string]> {
  return Object.entries(rawParams)
    .filter(([key, val]) => {
      if (key === 'vnp_SecureHash' || key === 'vnp_SecureHashType') return false;
      return val !== undefined && val !== null && String(val) !== '';
    })
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => [k, String(v)]);
}

export function createVnpaySignature(
  params: Record<string, string | number | undefined | null>,
  hashSecret: string
): string {
  const sorted = buildSortedVnpParams(params);
  const signData = sorted.map(([k, v]) => `${vnpEncode(k)}=${vnpEncode(v)}`).join('&');
  return crypto
    .createHmac('sha512', hashSecret)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');
}

export function verifyVnpaySignature(
  params: Record<string, string | number | undefined | null>,
  hashSecret: string
): boolean {
  const incomingHash = String(params.vnp_SecureHash ?? '').trim().toLowerCase();
  if (!incomingHash || !/^[0-9a-f]{128}$/.test(incomingHash)) {
    return false;
  }
  const expectedHash = createVnpaySignature(params, hashSecret).toLowerCase();
  const bufA = Buffer.from(incomingHash, 'utf8');
  const bufB = Buffer.from(expectedHash, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function buildVnpayPaymentUrl(input: {
  config: VnpayConfig;
  txnRef: string;
  amountVnd: number;
  orderInfo: string;
  ipAddr: string;
  bankCode?: string;
  locale?: 'vn' | 'en';
  now?: Date;
  expireAt?: Date;
}): string {
  const now = input.now ?? new Date();
  const expireAt = input.expireAt ?? new Date(now.getTime() + 8 * 60_000);

  const params: Record<string, string | number> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: input.config.tmnCode,
    vnp_Locale: input.locale || 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(input.amountVnd) * 100,
    vnp_ReturnUrl: input.config.returnUrl,
    vnp_IpAddr: input.ipAddr || '127.0.0.1',
    vnp_CreateDate: formatVnpDate(now),
    vnp_ExpireDate: formatVnpDate(expireAt),
  };

  if (input.bankCode) {
    params.vnp_BankCode = input.bankCode;
  }

  const sorted = buildSortedVnpParams(params);
  const queryNoHash = sorted.map(([k, v]) => `${vnpEncode(k)}=${vnpEncode(v)}`).join('&');
  const secureHash = createVnpaySignature(params, input.config.hashSecret);

  return `${input.config.vnpUrl}?${queryNoHash}&vnp_SecureHash=${secureHash}`;
}
