import React from 'react';
import type { SeatDefinition, ShowtimeSeatState } from '../types';
import { formatVND } from '../utils/format';
import { calculateSeatUnitPrice } from '../utils/seatGenerator';

interface SeatMapProps {
  seatLayout: SeatDefinition[];
  seatStates: Record<string, ShowtimeSeatState>;
  selectedSeatIds: string[];
  currentUserUid?: string;
  basePrice: number;
  onToggleSeat: (seat: SeatDefinition) => void;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  seatLayout,
  seatStates,
  selectedSeatIds,
  currentUserUid,
  basePrice,
  onToggleSeat,
}) => {
  const rowsMap = seatLayout.reduce<Record<string, SeatDefinition[]>>((acc, seat) => {
    if (!acc[seat.row]) acc[seat.row] = [];
    acc[seat.row].push(seat);
    return acc;
  }, {});

  const rowEntries = Object.entries(rowsMap);

  return (
    <div className="space-y-8">
      {/* Curved Cinema Screen */}
      <div className="flex flex-col items-center space-y-2 pt-2">
        <div className="w-full max-w-2xl h-3 rounded-t-[100%] bg-gradient-to-b from-white/70 to-white/5 shadow-[0_-12px_35px_rgba(229,9,20,0.28)]" />
        <p className="text-[11px] uppercase tracking-[0.35em] text-zinc-400 font-semibold">
          Màn hình chiếu · Screen
        </p>
      </div>

      {/* Seat Grid */}
      <p className="sm:hidden text-center text-[11px] text-zinc-400">
        Vuốt ngang để xem toàn bộ sơ đồ ghế
      </p>
      <div className="overflow-x-auto pb-3">
        <div className="min-w-[540px] max-w-3xl mx-auto space-y-2.5">
          {rowEntries.map(([rowLabel, seats]) => (
            <div key={rowLabel} className="flex items-center justify-center gap-2 sm:gap-2.5">
              <span className="w-6 text-center text-xs font-mono-num font-bold text-zinc-500">
                {rowLabel}
              </span>

              <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-1">
                {seats.map((seat, idx) => {
                  const state = seatStates[seat.id];
                  const isBooked = state?.status === 'booked';
                  const isHeldByOther =
                    state?.status === 'held' &&
                    (!currentUserUid || state.heldByUid !== currentUserUid);
                  const isSelected = selectedSeatIds.includes(seat.id);
                  const isUnavailable = isBooked || isHeldByOther || seat.disabled;
                  const unitPrice = calculateSeatUnitPrice(basePrice, seat);

                  // Aisle gap in the middle
                  const hasAisle =
                    seats.length >= 8 && idx === Math.floor(seats.length / 2);

                  let seatStyle =
                    'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-white hover:text-white';
                  if (seat.type === 'vip') {
                    seatStyle =
                      'bg-amber-950/30 border-amber-500/50 text-amber-300 hover:border-amber-400';
                  } else if (seat.type === 'couple') {
                    seatStyle =
                      'bg-rose-950/30 border-rose-500/50 text-rose-300 hover:border-rose-400';
                  }

                  if (isSelected) {
                    seatStyle =
                      'bg-[#E50914] border-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.45)]';
                  } else if (isBooked) {
                    seatStyle =
                      'bg-zinc-800/50 border-zinc-800 text-zinc-600 cursor-not-allowed';
                  } else if (isHeldByOther) {
                    seatStyle =
                      'bg-sky-950/40 border-sky-700/60 text-sky-400/70 cursor-not-allowed';
                  }

                  const statusLabel = isBooked
                    ? 'Đã đặt'
                    : isHeldByOther
                    ? 'Đang được giữ'
                    : isSelected
                    ? 'Đang chọn'
                    : 'Trống';

                  return (
                    <React.Fragment key={seat.id}>
                      {hasAisle && <div className="w-3 sm:w-5" />}
                      <button
                        type="button"
                        disabled={isUnavailable}
                        onClick={() => onToggleSeat(seat)}
                        title={`Ghế ${seat.id} (${seat.type.toUpperCase()}) · ${formatVND(
                          unitPrice
                        )} · ${statusLabel}`}
                        className={`h-8 sm:h-9 w-8 sm:w-9 rounded-t-lg rounded-b-sm border text-[11px] font-mono-num font-semibold transition-all duration-150 flex items-center justify-center ${seatStyle}`}
                        aria-label={`Ghế ${seat.id} ${statusLabel}`}
                      >
                        {isBooked ? '×' : seat.id}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              <span className="w-6 text-center text-xs font-mono-num font-bold text-zinc-500">
                {rowLabel}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Seat Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 pt-4 border-t border-zinc-800/80 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-zinc-900 border border-zinc-700 inline-block" />
          <span>Ghế thường</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-amber-950/40 border border-amber-500/60 inline-block" />
          <span>Ghế VIP (+25%)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-rose-950/40 border border-rose-500/60 inline-block" />
          <span>Ghế đôi Couple</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-[#E50914] border border-[#E50914] inline-block" />
          <span className="text-white font-medium">Đang chọn</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-sky-950/40 border border-sky-700/60 inline-block" />
          <span>Đang giữ chỗ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t bg-zinc-800/50 border border-zinc-800 inline-flex items-center justify-center text-[10px] text-zinc-600">
            ×
          </span>
          <span>Đã bán</span>
        </div>
      </div>
    </div>
  );
};
