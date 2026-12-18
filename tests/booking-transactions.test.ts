import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BookingEngine,
  DEFAULT_HOLD_TTL_MS,
  MemoryBookingDataStore,
} from '../api/_lib/bookingEngine';
import type { AuthenticatedCaller } from '../api/_lib/firebaseAdmin';
import { ApiError } from '../api/_lib/http';

const userA: AuthenticatedCaller = {
  uid: 'user-a',
  email: 'usera@cinema.vn',
  fullName: 'Khách hàng A',
  role: 'customer',
  authProvider: 'local-session',
};

const userB: AuthenticatedCaller = {
  uid: 'user-b',
  email: 'userb@cinema.vn',
  fullName: 'Khách hàng B',
  role: 'customer',
  authProvider: 'local-session',
};

function createTestHarness(initialTimeMs = Date.UTC(2026, 11, 18, 12, 0, 0)) {
  let currentNowMs = initialTimeMs;
  const store = new MemoryBookingDataStore();
  const engine = new BookingEngine(store, () => currentNowMs);
  return {
    engine,
    advanceTime: (ms: number) => {
      currentNowMs += ms;
    },
    getFirstShowtimeId: async () => {
      const list = await engine.listShowtimes({});
      assert.ok(list.length > 0, 'Expected at least one seeded showtime');
      return list[0].id;
    },
  };
}

test('Concurrent double-booking prevention: two customers racing for the same seat results in exactly 1 success and 1 409 Conflict', async () => {
  const { engine, getFirstShowtimeId } = createTestHarness();
  const showtimeId = await getFirstShowtimeId();

  const [resA, resB] = await Promise.allSettled([
    engine.holdSeats({ showtimeId, seatIds: ['E5'], caller: userA }),
    engine.holdSeats({ showtimeId, seatIds: ['E5'], caller: userB }),
  ]);

  const fulfilled = [resA, resB].filter((r) => r.status === 'fulfilled');
  const rejected = [resA, resB].filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1, 'Exactly one customer must win the seat hold');
  assert.equal(rejected.length, 1, 'Second customer must be rejected');

  const rejectionReason = (rejected[0] as PromiseRejectedResult).reason;
  assert.ok(rejectionReason instanceof ApiError);
  assert.equal(rejectionReason.statusCode, 409);
  assert.equal(rejectionReason.code, 'SEAT_ALREADY_HELD');

  const seatMap = await engine.getSeatMap(showtimeId);
  const e5 = seatMap.seats.find((s) => s.id === 'E5');
  assert.equal(e5?.status, 'held');
});

test('Atomic rollback on partial seat overlap: conflicting hold leaves non-overlapping seats available', async () => {
  const { engine, getFirstShowtimeId } = createTestHarness();
  const showtimeId = await getFirstShowtimeId();

  // User A locks C4 and C5
  await engine.holdSeats({ showtimeId, seatIds: ['C4', 'C5'], caller: userA });

  // User B attempts to lock C5 (held) + C6 (available)
  await assert.rejects(
    () => engine.holdSeats({ showtimeId, seatIds: ['C5', 'C6'], caller: userB }),
    (err: unknown) =>
      err instanceof ApiError && err.statusCode === 409 && err.code === 'SEAT_ALREADY_HELD'
  );

  // Verify C6 was NOT locked by the failed transaction
  const seatMap = await engine.getSeatMap(showtimeId);
  const c6 = seatMap.seats.find((s) => s.id === 'C6');
  assert.equal(c6?.status, 'available');
});

test('Seat hold expiration: expired hold is released for other customers and stale confirmation fails with 410 Gone', async () => {
  const { engine, advanceTime, getFirstShowtimeId } = createTestHarness();
  const showtimeId = await getFirstShowtimeId();

  // User A holds seat F6
  const bookingA = await engine.holdSeats({
    showtimeId,
    seatIds: ['F6'],
    caller: userA,
  });
  assert.equal(bookingA.bookingStatus, 'pending_payment');

  // Before expiry: User B cannot take F6
  await assert.rejects(
    () => engine.holdSeats({ showtimeId, seatIds: ['F6'], caller: userB }),
    (err: unknown) => err instanceof ApiError && err.statusCode === 409
  );

  // Advance clock past hold TTL (8 minutes + 1 second)
  advanceTime(DEFAULT_HOLD_TTL_MS + 1000);

  // Seat map should automatically show F6 as available
  const seatMapAfterExpiry = await engine.getSeatMap(showtimeId);
  const f6AfterExpiry = seatMapAfterExpiry.seats.find((s) => s.id === 'F6');
  assert.equal(f6AfterExpiry?.status, 'available');

  // User A trying to confirm expired hold must fail with 410 HOLD_EXPIRED
  await assert.rejects(
    () => engine.confirmBooking({ bookingId: bookingA.id, caller: userA }),
    (err: unknown) =>
      err instanceof ApiError && err.statusCode === 410 && err.code === 'HOLD_EXPIRED'
  );

  // User B can now successfully hold and confirm F6
  const bookingB = await engine.holdSeats({
    showtimeId,
    seatIds: ['F6'],
    caller: userB,
  });
  const confirmedB = await engine.confirmBooking({
    bookingId: bookingB.id,
    caller: userB,
    paymentMethod: 'vnpay',
  });
  assert.equal(confirmedB.bookingStatus, 'confirmed');
  assert.equal(confirmedB.paymentStatus, 'paid');

  const finalMap = await engine.getSeatMap(showtimeId);
  assert.equal(finalMap.seats.find((s) => s.id === 'F6')?.status, 'booked');
});

test('Release hold and ownership enforcement: non-owner receives 403, owner release restores seat availability', async () => {
  const { engine, getFirstShowtimeId } = createTestHarness();
  const showtimeId = await getFirstShowtimeId();

  const bookingA = await engine.holdSeats({
    showtimeId,
    seatIds: ['B3', 'B4'],
    caller: userA,
  });

  // User B cannot release or confirm User A's hold
  await assert.rejects(
    () => engine.releaseSeatHold({ bookingId: bookingA.id, caller: userB }),
    (err: unknown) => err instanceof ApiError && err.statusCode === 403
  );
  await assert.rejects(
    () => engine.confirmBooking({ bookingId: bookingA.id, caller: userB }),
    (err: unknown) => err instanceof ApiError && err.statusCode === 403
  );

  // User A releases hold -> seats return to available
  const released = await engine.releaseSeatHold({
    bookingId: bookingA.id,
    caller: userA,
  });
  assert.equal(released.bookingStatus, 'cancelled');

  const seatMap = await engine.getSeatMap(showtimeId);
  assert.equal(seatMap.seats.find((s) => s.id === 'B3')?.status, 'available');
  assert.equal(seatMap.seats.find((s) => s.id === 'B4')?.status, 'available');
});
