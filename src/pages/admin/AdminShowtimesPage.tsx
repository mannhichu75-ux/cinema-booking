import React, { useEffect, useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  useAdminManagementMutations,
  useAllShowtimes,
  useCinemas,
  useMovies,
  useRooms,
} from '../../hooks/useCinemaQueries';
import { formatDateVN, formatVND, getUpcomingDates } from '../../utils/format';

export const AdminShowtimesPage: React.FC = () => {
  const { data: movies = [] } = useMovies();
  const { data: cinemas = [] } = useCinemas();
  const { data: rooms = [] } = useRooms();
  const { data: showtimes = [] } = useAllShowtimes();
  const { createShowtime, deleteShowtime } = useAdminManagementMutations();
  const { showToast } = useToast();

  const [movieId, setMovieId] = useState('mov-eclipse-protocol');
  const [cinemaId, setCinemaId] = useState('cin-hcm-d1');
  const [roomId, setRoomId] = useState('room-hcm-imax');
  const [date, setDate] = useState(getUpcomingDates(1)[0]);
  const [startTime, setStartTime] = useState('19:30');
  const [endTime, setEndTime] = useState('21:55');
  const [basePrice, setBasePrice] = useState(175000);

  const cinemaRooms = rooms.filter((r) => r.cinemaId === cinemaId);

  useEffect(() => {
    if (movies.length > 0 && !movies.some((m) => m.id === movieId)) {
      setMovieId(movies[0].id);
    }
  }, [movies, movieId]);

  useEffect(() => {
    if (cinemas.length > 0 && !cinemas.some((c) => c.id === cinemaId)) {
      setCinemaId(cinemas[0].id);
    }
  }, [cinemas, cinemaId]);

  useEffect(() => {
    if (cinemaRooms.length > 0 && !cinemaRooms.some((r) => r.id === roomId)) {
      setRoomId(cinemaRooms[0].id);
    }
  }, [cinemaRooms, roomId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createShowtime.mutateAsync({
        movieId,
        cinemaId,
        roomId: cinemaRooms.some((r) => r.id === roomId)
          ? roomId
          : cinemaRooms[0]?.id || roomId,
        date,
        startTime,
        endTime,
        basePrice: Number(basePrice),
        language: 'Phụ đề Việt',
      });
      showToast('Đã mở suất chiếu mới thành công.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo suất chiếu.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Lập lịch rạp
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Quản Lý Lịch Chiếu Phim
        </h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4"
      >
        <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#E50914]" />
          Tạo suất chiếu mới
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <select
            value={movieId}
            onChange={(e) => setMovieId(e.target.value)}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          >
            {movies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <select
            value={cinemaId}
            onChange={(e) => {
              const nextCinema = e.target.value;
              setCinemaId(nextCinema);
              const firstRoom = rooms.find((r) => r.cinemaId === nextCinema);
              if (firstRoom) setRoomId(firstRoom.id);
            }}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          >
            {cinemas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
          >
            {cinemaRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.format})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
          />

          <div className="flex gap-2">
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-1/2 rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-1/2 rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
            />
          </div>

          <input
            type="number"
            min={50000}
            step={5000}
            value={basePrice}
            onChange={(e) => setBasePrice(Number(e.target.value))}
            placeholder="Giá vé cơ bản (VNĐ)"
            className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-5 py-2 text-xs font-bold uppercase text-white"
        >
          Mở bán suất chiếu
        </button>
      </form>

      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#E50914]" />
          <h2 className="text-sm font-bold uppercase text-white">
            Danh sách suất chiếu ({showtimes.length})
          </h2>
        </div>
        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase sticky top-0">
              <tr>
                <th className="px-4 py-3">Phim</th>
                <th className="px-4 py-3">Rạp & Phòng</th>
                <th className="px-4 py-3">Ngày & Giờ</th>
                <th className="px-4 py-3">Giá cơ bản</th>
                <th className="px-4 py-3">Ghế đã đặt/giữ</th>
                <th className="px-4 py-3 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {showtimes.slice(0, 40).map((st) => {
                const mov = movies.find((m) => m.id === st.movieId);
                const cin = cinemas.find((c) => c.id === st.cinemaId);
                const rm = rooms.find((r) => r.id === st.roomId);
                return (
                  <tr key={st.id} className="hover:bg-zinc-900/40">
                    <td className="px-4 py-3 font-medium text-white">
                      {mov?.title || st.movieId}
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {cin?.name} · {rm?.name}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-zinc-200">
                      {formatDateVN(st.date)} · {st.startTime}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-white">
                      {formatVND(st.basePrice)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-zinc-400">
                      {Object.keys(st.seatStates).length} ghế
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteShowtime.mutate(st.id)}
                        className="p-1 text-zinc-500 hover:text-[#E50914]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
