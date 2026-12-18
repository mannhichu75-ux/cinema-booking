import assert from 'node:assert/strict';
import test from 'node:test';
import { BookingEngine, MemoryBookingDataStore } from '../api/_lib/bookingEngine';
import type { AuthenticatedCaller } from '../api/_lib/firebaseAdmin';
import {
  createVnpaySignature,
  verifyVnpaySignature,
  type VnpayConfig,
} from '../api/_lib/vnpay';

const TEST_VNPAY_CONFIG: VnpayConfig = {
  tmnCode: 'CINEMATEST',
  hashSecret: 'VNPAY_TEST_SECRET_KEY_NEVER_EXPOSE_TO_CLIENT_987654321',
  vnpUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  returnUrl: 'http://localhost:3000/api/payments/vnpay/return',
};

const customerCaller: AuthenticatedCaller = {
  uid: 'vnp-user-1',
  email: 'khachhang@cinema.vn',
  fullName: 'Nguyễn Minh Tuấn',
  role: 'customer',
  authProvider: 'local-session',
};

function createVnpayTestHarness() {
  const store = new MemoryBookingDataStore();
  const nowMs = Date.UTC(2026, 11, 18, 12, 0, 0);
  const engine = new BookingEngine(store, () => nowMs);
  return { store, engine };
}

function signCallbackParams(
  params: Record<string, string | number>,
  secret = TEST_VNPAY_CONFIG.hashSecret
): Record<string, string> {
  const stringParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    stringParams[k] = String(v);
  }
  const hash = createVnpaySignature(stringParams, secret);
  return {
    ...stringParams,
    vnp_SecureHash: hash,
  };
}

test('VNPay HMAC-SHA512 signature verification: valid payload passes and tampered params fail', () => {
  const signed = signCallbackParams({
    vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
    vnp_TxnRef: 'CB2026TEST01',
    vnp_Amount: 24500000,
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
  });

  assert.equal(verifyVnpaySignature(signed, TEST_VNPAY_CONFIG.hashSecret), true);

  // Tampering amount or response code invalidates signature
  assert.equal(
    verifyVnpaySignature({ ...signed, vnp_Amount: '100000' }, TEST_VNPAY_CONFIG.hashSecret),
    false
  );
  assert.equal(
    verifyVnpaySignature({ ...signed, vnp_ResponseCode: '01' }, TEST_VNPAY_CONFIG.hashSecret),
    false
  );
  assert.equal(
    verifyVnpaySignature({ ...signed, vnp_SecureHash: 'bad-hash' }, TEST_VNPAY_CONFIG.hashSecret),
    false
  );
});

test('VNPay Return URL NEVER confirms booking even when vnp_ResponseCode=00 and signature is valid', async () => {
  const { store, engine } = createVnpayTestHarness();
  const showtimes = await engine.listShowtimes({});
  const showtimeId = showtimes[0].id;

  const heldBooking = await engine.holdSeats({
    showtimeId,
    seatIds: ['E4', 'E5'],
    caller: customerCaller,
  });

  const payment = await engine.createVnpayPayment({
    bookingId: heldBooking.id,
    caller: customerCaller,
    couponCode: 'IMAX20',
    bankCode: 'NCB',
    ipAddr: '127.0.0.1',
    configOverride: TEST_VNPAY_CONFIG,
  });

  // Verify signed URL amount matches server recomputation with coupon IMAX20 (not frontend)
  const parsedUrl = new URL(payment.paymentUrl);
  assert.equal(
    parsedUrl.searchParams.get('vnp_Amount'),
    String(Math.round(payment.amount * 100))
  );
  assert.equal(parsedUrl.searchParams.get('vnp_TxnRef'), payment.vnpTxnRef);

  const returnParams = signCallbackParams({
    vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
    vnp_TxnRef: payment.vnpTxnRef,
    vnp_Amount: Math.round(payment.amount * 100),
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
  });

  const returnInspection = await engine.inspectVnpayReturn({
    query: returnParams,
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });

  assert.equal(returnInspection.signatureValid, true);
  assert.equal(returnInspection.booking?.bookingStatus, 'pending_payment');
  assert.equal(returnInspection.booking?.paymentStatus, 'pending');

  // Double-check store directly: seats remain held, not booked
  const seatMap = await engine.getSeatMap(showtimeId);
  assert.equal(seatMap.seats.find((s) => s.id === 'E4')?.status, 'held');
  assert.equal(seatMap.seats.find((s) => s.id === 'E5')?.status, 'held');
  assert.equal((await store.getBookingById(heldBooking.id))?.bookingStatus, 'pending_payment');
});

test('VNPay IPN enforces signature (97), order lookup (01), amount match (04), atomic confirmation (00), and idempotency (02)', async () => {
  const { store, engine } = createVnpayTestHarness();
  const showtimes = await engine.listShowtimes({});
  const showtimeId = showtimes[0].id;
  const seatMapBefore = await engine.getSeatMap(showtimeId);
  const availableSeats = seatMapBefore.seats
    .filter((s) => s.status === 'available' && s.type !== 'couple')
    .slice(0, 2)
    .map((s) => s.id);
  assert.equal(availableSeats.length, 2, 'Expected 2 available seats');

  const heldBooking = await engine.holdSeats({
    showtimeId,
    seatIds: availableSeats,
    caller: customerCaller,
  });

  const payment = await engine.createVnpayPayment({
    bookingId: heldBooking.id,
    caller: customerCaller,
    couponCode: 'IMAX20',
    ipAddr: '10.0.0.1',
    configOverride: TEST_VNPAY_CONFIG,
  });

  const expectedAmountMinor = Math.round(payment.amount * 100);

  // 1. Invalid signature -> RspCode '97'
  const badSigResult = await engine.processVnpayIpn({
    query: {
      vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
      vnp_TxnRef: payment.vnpTxnRef,
      vnp_Amount: expectedAmountMinor,
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_SecureHash: '0'.repeat(128),
    },
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });
  assert.equal(badSigResult.RspCode, '97');

  // 2. Unknown order -> RspCode '01'
  const unknownOrderResult = await engine.processVnpayIpn({
    query: signCallbackParams({
      vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
      vnp_TxnRef: 'NON_EXISTENT_TXN_REF',
      vnp_Amount: expectedAmountMinor,
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    }),
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });
  assert.equal(unknownOrderResult.RspCode, '01');

  // 3. Amount mismatch -> RspCode '04', booking stays unconfirmed
  const badAmountResult = await engine.processVnpayIpn({
    query: signCallbackParams({
      vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
      vnp_TxnRef: payment.vnpTxnRef,
      vnp_Amount: expectedAmountMinor - 10000,
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    }),
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });
  assert.equal(badAmountResult.RspCode, '04');
  assert.equal((await store.getBookingById(heldBooking.id))?.bookingStatus, 'pending_payment');

  // Check initial coupon usedCount before IPN confirms
  let usedBefore = 0;
  await store.runTransaction(async (tx) => {
    const cpn = await tx.getCouponByCode('IMAX20');
    usedBefore = cpn?.usedCount ?? 0;
  });

  // 4. Valid IPN -> confirms booking, marks seats booked, increments coupon usedCount once
  const validIpnParams = signCallbackParams({
    vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
    vnp_TxnRef: payment.vnpTxnRef,
    vnp_Amount: expectedAmountMinor,
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TransactionNo: '14401234',
    vnp_BankCode: 'NCB',
  });
  const okResult = await engine.processVnpayIpn({
    query: validIpnParams,
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });
  assert.equal(okResult.RspCode, '00');

  const confirmedBooking = await store.getBookingById(heldBooking.id);
  assert.equal(confirmedBooking?.bookingStatus, 'confirmed');
  assert.equal(confirmedBooking?.paymentStatus, 'paid');

  const seatMap = await engine.getSeatMap(showtimeId);
  assert.equal(seatMap.seats.find((s) => s.id === availableSeats[0])?.status, 'booked');
  assert.equal(seatMap.seats.find((s) => s.id === availableSeats[1])?.status, 'booked');

  // 5. Duplicate IPN callback -> idempotent RspCode '02', coupon usedCount NOT incremented twice
  const duplicateResult = await engine.processVnpayIpn({
    query: validIpnParams,
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });
  assert.equal(duplicateResult.RspCode, '02');

  let usedAfter = 0;
  await store.runTransaction(async (tx) => {
    const cpn = await tx.getCouponByCode('IMAX20');
    usedAfter = cpn?.usedCount ?? 0;
  });
  assert.equal(usedAfter, usedBefore + 1);
});

test('VNPay IPN with non-zero gateway response code marks transaction failed and does NOT confirm booking', async () => {
  const { store, engine } = createVnpayTestHarness();
  const showtimes = await engine.listShowtimes({});
  const showtimeId = showtimes[0].id;

  const heldBooking = await engine.holdSeats({
    showtimeId,
    seatIds: ['C6'],
    caller: customerCaller,
  });

  const payment = await engine.createVnpayPayment({
    bookingId: heldBooking.id,
    caller: customerCaller,
    ipAddr: '127.0.0.1',
    configOverride: TEST_VNPAY_CONFIG,
  });

  const cancelledIpn = await engine.processVnpayIpn({
    query: signCallbackParams({
      vnp_TmnCode: TEST_VNPAY_CONFIG.tmnCode,
      vnp_TxnRef: payment.vnpTxnRef,
      vnp_Amount: Math.round(payment.amount * 100),
      vnp_ResponseCode: '24',
      vnp_TransactionStatus: '02',
    }),
    hashSecret: TEST_VNPAY_CONFIG.hashSecret,
  });

  assert.equal(cancelledIpn.RspCode, '00');

  const booking = await store.getBookingById(heldBooking.id);
  const txn = await store.getPaymentTransaction(payment.vnpTxnRef);
  assert.equal(booking?.bookingStatus, 'pending_payment');
  assert.equal(booking?.paymentStatus, 'failed');
  assert.equal(txn?.status, 'failed');
});
