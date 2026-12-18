import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  useAdminManagementMutations,
  useCinemas,
  useRooms,
} from '../../hooks/useCinemaQueries';
import type { RoomFormat } from '../../types';
import { generateSeatLayout } from '../../utils/seatGenerator';

export const AdminCinemasPage: React.FC = () => {
  const { data: cinemas = [] } = useCinemas();
  const { data: rooms = [] } = useRooms();
  const { createCinema, createRoom } = useAdminManagementMutations();
  const { showToast } = useToast();

  const [cinemaName, setCinemaName] = useState('');
  const [city, setCity] = useState('TP. Hồ Chí Minh');
  const [address, setAddress] = useState('');

  const [roomCinemaId, setRoomCinemaId] = useState('cin-hcm-d1');
  const [roomName, setRoomName] = useState('');
  const [roomFormat, setRoomFormat] = useState<RoomFormat>('2D Standard');
  const [rows, setRows] = useState(8);
  const [cols, setCols] = useState(12);
  const [inspectRoomId, setInspectRoomId] = useState<string>('room-hcm-imax');

  useEffect(() => {
    if (cinemas.length > 0 && !cinemas.some((c) => c.id === roomCinemaId)) {
      setRoomCinemaId(cinemas[0].id);
    }
  }, [cinemas, roomCinemaId]);

  const inspectedRoom = useMemo(
    () => rooms.find((r) => r.id === inspectRoomId) || rooms[0],
    [rooms, inspectRoomId]
  );

  const inspectedSeats = useMemo(
    () =>
      inspectedRoom
        ? generateSeatLayout(inspectedRoom.rows, inspectedRoom.cols, inspectedRoom.format)
        : [],
    [inspectedRoom]
  );

  const handleAddCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCinema.mutateAsync({
      name: cinemaName.trim(),
      city,
      address: address.trim(),
      phone: '1900 6886',
      facilities: ['IMAX Laser', 'Dolby Atmos'],
      isActive: true,
    });
    setCinemaName('');
    setAddress('');
    showToast('Đã thêm cụm rạp mới.', 'success');
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRoom.mutateAsync({
      cinemaId: roomCinemaId,
      name: roomName.trim(),
      format: roomFormat,
      rows: Number(rows),
      cols: Number(cols),
      isActive: true,
    });
    setRoomName('');
    showToast('Đã tạo phòng chiếu và tự động sinh sơ đồ ghế.', 'success');
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Hạ tầng rạp chiếu
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Rạp, Phòng Chiếu & Sơ Đồ Ghế
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAddCinema}
          className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#E50914]" />
            Thêm cụm rạp mới
          </h2>
          <input
            type="text"
            required
            value={cinemaName}
            onChange={(e) => setCinemaName(e.target.value)}
            placeholder="Tên cụm rạp (VD: CINEMA BOOKING Landmark 81)"
            className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            >
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
            </select>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Địa chỉ chi tiết..."
              className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-5 py-2 text-xs font-bold uppercase text-white"
          >
            Tạo cụm rạp
          </button>
        </form>

        <form
          onSubmit={handleAddRoom}
          className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#E50914]" />
            Thêm phòng chiếu & cấu hình ghế
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={roomCinemaId}
              onChange={(e) => setRoomCinemaId(e.target.value)}
              className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            >
              {cinemas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Tên phòng (VD: Phòng 04 IMAX)"
              className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <select
              value={roomFormat}
              onChange={(e) => setRoomFormat(e.target.value as RoomFormat)}
              className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            >
              <option value="2D Standard">2D Standard</option>
              <option value="IMAX Laser">IMAX Laser</option>
              <option value="4DX Motion">4DX Motion</option>
              <option value="Gold Class">Gold Class</option>
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min={4}
                max={12}
                value={rows}
                onChange={(e) => setRows(Number(e.target.value))}
                className="w-1/2 rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
                title="Số hàng ghế"
              />
              <input
                type="number"
                min={6}
                max={16}
                value={cols}
                onChange={(e) => setCols(Number(e.target.value))}
                className="w-1/2 rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
                title="Số ghế mỗi hàng"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-5 py-2 text-xs font-bold uppercase text-white"
          >
            Thêm phòng chiếu ({rows * cols} ghế)
          </button>
        </form>
      </div>

      {/* Seat Inspector */}
      <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Kiểm tra cấu trúc ghế phòng chiếu
            </h2>
            <p className="text-xs text-zinc-400">
              Ghế thường (Xám) · Ghế VIP (Vàng đồng) · Ghế Couple hàng cuối (Đỏ hồng)
            </p>
          </div>
          <select
            value={inspectedRoom?.id || ''}
            onChange={(e) => setInspectRoomId(e.target.value)}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-xs text-white"
          >
            {rooms.map((r) => {
              const cin = cinemas.find((c) => c.id === r.cinemaId);
              return (
                <option key={r.id} value={r.id}>
                  {cin?.name} — {r.name} ({r.totalSeats} ghế)
                </option>
              );
            })}
          </select>
        </div>

        {inspectedRoom && (
          <div className="overflow-x-auto pt-2">
            <div className="min-w-[460px] max-w-2xl mx-auto space-y-1.5">
              {Array.from({ length: inspectedRoom.rows }).map((_, rIdx) => {
                const rowSeats = inspectedSeats.slice(
                  rIdx * inspectedRoom.cols,
                  (rIdx + 1) * inspectedRoom.cols
                );
                return (
                  <div key={rIdx} className="flex items-center justify-center gap-1.5">
                    {rowSeats.map((s) => (
                      <span
                        key={s.id}
                        className={`h-7 w-7 rounded-t text-[10px] font-mono-num flex items-center justify-center border ${
                          s.type === 'vip'
                            ? 'bg-amber-950/30 border-amber-500/50 text-amber-300'
                            : s.type === 'couple'
                            ? 'bg-rose-950/30 border-rose-500/50 text-rose-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {s.id}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
