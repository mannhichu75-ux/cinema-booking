export type RoomFormat = '2D Standard' | 'IMAX Laser' | '4DX Motion' | 'Gold Class';
export type SeatType = 'standard' | 'vip' | 'couple';
export type SeatStatus = 'available' | 'held' | 'booked' | 'disabled';

export interface SeatDefinition {
  id: string;
  row: string;
  number: number;
  type: SeatType;
  priceMultiplier: number;
  pairSeatId?: string;
}

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

export function buildRoomSeatDefinitions(
  rows = 8,
  cols = 12,
  format: RoomFormat = '2D Standard'
): SeatDefinition[] {
  const seats: SeatDefinition[] = [];
  const safeRows = Math.min(Math.max(rows, 4), ROW_LABELS.length);
  const safeCols = Math.min(Math.max(cols, 6), 16);

  for (let r = 0; r < safeRows; r++) {
    const rowLabel = ROW_LABELS[r];
    const isLastRow = r === safeRows - 1;
    const isVipZone = r >= 3 && r < safeRows - 1;

    for (let c = 1; c <= safeCols; c++) {
      let type: SeatType = 'standard';
      let priceMultiplier = 1.0;
      let pairSeatId: string | undefined;

      if (isLastRow && safeCols % 2 === 0 && format !== 'Gold Class') {
        type = 'couple';
        priceMultiplier = 1.05;
        pairSeatId = c % 2 === 1 ? `${rowLabel}${c + 1}` : `${rowLabel}${c - 1}`;
      } else if (isVipZone) {
        type = 'vip';
        priceMultiplier = 1.25;
      }

      seats.push({
        id: `${rowLabel}${c}`,
        row: rowLabel,
        number: c,
        type,
        priceMultiplier,
        pairSeatId,
      });
    }
  }
  return seats;
}

export function computeServerSeatPrice(basePrice: number, seat: SeatDefinition): number {
  if (seat.type === 'vip') {
    return Math.round((basePrice * 1.25) / 1000) * 1000;
  }
  if (seat.type === 'couple') {
    return Math.round((basePrice * 1.05) / 1000) * 1000;
  }
  return basePrice;
}
