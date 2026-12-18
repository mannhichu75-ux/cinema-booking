import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, Monitor } from 'lucide-react';
import { PageLoader } from '../components/Skeletons';
import { useBookingContext } from '../context/BookingContext';
import {
  useCinemas,
  useMovie,
  useMovieShowtimes,
  useRooms,
} from '../hooks/useCinemaQueries';
import { formatShortDateVN, formatVND, getUpcomingDates } from '../utils/format';

export const ShowtimeSelectPage: React.FC = () => {
  const { movieId = '' } = useParams();
  const { preferredCity, setPreferredCity } = useBookingContext();

  const { data: movie, isLoading: loadingMovie } = useMovie(movieId);
  const { data: showtimes = [], isLoading: loadingShowtimes } = useMovieShowtimes(movieId);
  const { data: cinemas = [] } = useCinemas();
  const { data: rooms = [] } = useRooms();

  const availableCities = useMemo(() => {
    const cities = Array.from(new Set(cinemas.map((c) => c.city)));
    return cities.length > 0 ? cities : ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'];
  }, [cinemas]);

  const dates = useMemo(() => getUpcomingDates(5), []);
  const [selectedCity, setSelectedCity] = useState<string>(preferredCity);
  const [selectedDate, setSelectedDate] = useState<string>(dates[0]);
  const [selectedCinemaId, setSelectedCinemaId] = useState<string>('all');
  const [selectedFormat, setSelectedFormat] = useState<string>('all');

  useEffect(() => {
    if (!availableCities.includes(selectedCity) && availableCities[0]) {
      setSelectedCity(availableCities[0]);
    }
  }, [availableCities, selectedCity]);

  const cityCinemas = useMemo(
    () => cinemas.filter((c) => c.city === selectedCity && c.isActive),
    [cinemas, selectedCity]
  );

  const groupedByCinema = useMemo(() => {
    const filtered = showtimes.filter((st) => {
      const matchCity = st.city === selectedCity;
      const matchDate = st.date === selectedDate;
      const matchCinema = selectedCinemaId === 'all' || st.cinemaId === selectedCinemaId;
      const matchFormat = selectedFormat === 'all' || st.format === selectedFormat;
      return matchCity && matchDate && matchCinema && matchFormat;
    });

    return cityCinemas
      .map((cinema) => ({
        cinema,
        slots: filtered
          .filter((st) => st.cinemaId === cinema.id)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .filter((group) => group.slots.length > 0);
  }, [showtimes, cityCinemas, selectedCity, selectedDate, selectedCinemaId, selectedFormat]);

  if (loadingMovie || loadingShowtimes) {
    return <PageLoader label="Đang tải lịch chiếu các cụm rạp..." />;
  }

  if (!movie) {
    return (
      <div className="pt-28 pb-20 text-center space-y-4">
        <h1 className="font-display text-3xl text-white">Không tìm thấy thông tin phim</h1>
        <Link to="/movies" className="text-[#E50914] text-sm font-semibold hover:underline">
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="flex items-center gap-4">
          <img
            src={movie.posterUrl}
            alt={movie.title}
            referrerPolicy="no-referrer"
            className="h-20 w-14 rounded object-cover border border-zinc-800 shrink-0"
          />
          <div>
            <Link
              to={`/movies/${movie.id}`}
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white mb-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Chi tiết phim
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl text-white leading-none">
              {movie.title}
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Chọn thành phố, rạp, ngày và suất chiếu phù hợp
            </p>
          </div>
        </div>

        <div className="text-xs text-zinc-400 font-mono-num">
          Bước 1/3 · Chọn suất chiếu
        </div>
      </div>

      {/* Controls: City + Date + Cinema + Format */}
      <div className="space-y-5 bg-[#121215] border border-zinc-800/80 rounded-xl p-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* City Tabs */}
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
              Thành phố
            </p>
            <div className="flex flex-wrap gap-2">
              {availableCities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setSelectedCity(city);
                    setPreferredCity(city);
                    setSelectedCinemaId('all');
                  }}
                  className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                    selectedCity === city
                      ? 'bg-[#E50914] text-white'
                      : 'bg-[#080808] border border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Format Filter */}
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-[#E50914]" />
              Định dạng chiếu
            </p>
            <div className="flex flex-wrap gap-2">
              {['all', 'IMAX Laser', '4DX Motion', 'Gold Class', '2D Standard'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                    selectedFormat === fmt
                      ? 'bg-white text-black font-semibold'
                      : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {fmt === 'all' ? 'Tất cả' : fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Date Tabs */}
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#E50914]" />
            Ngày chiếu
          </p>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {dates.map((dateStr) => {
              const meta = formatShortDateVN(dateStr);
              const active = selectedDate === dateStr;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`shrink-0 min-w-[92px] rounded-md px-3.5 py-2.5 text-left border transition-colors ${
                    active
                      ? 'bg-[#E50914] border-[#E50914] text-white'
                      : 'bg-[#080808] border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <div className="text-[11px] opacity-80">{meta.weekday}</div>
                  <div className="text-sm font-mono-num font-bold mt-0.5">
                    {meta.dayMonth}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cinema Filter */}
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Cụm rạp tại {selectedCity}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCinemaId('all')}
              className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                selectedCinemaId === 'all'
                  ? 'bg-zinc-200 text-black font-semibold'
                  : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              Tất cả cụm rạp ({cityCinemas.length})
            </button>
            {cityCinemas.map((cin) => (
              <button
                key={cin.id}
                type="button"
                onClick={() => setSelectedCinemaId(cin.id)}
                className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                  selectedCinemaId === cin.id
                    ? 'bg-zinc-200 text-black font-semibold'
                    : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cin.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Showtimes List */}
      <div className="space-y-4">
        {groupedByCinema.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-[#121215] p-12 text-center space-y-3">
            <p className="text-base font-semibold text-white">
              Chưa có suất chiếu cho bộ lọc này
            </p>
            <p className="text-sm text-zinc-400">
              Vui lòng chọn định dạng khác hoặc chuyển sang cụm rạp lân cận.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCinemaId('all');
                setSelectedFormat('all');
              }}
              className="rounded-md bg-[#E50914] px-4 py-2 text-xs font-bold uppercase text-white"
            >
              Hiện tất cả định dạng
            </button>
          </div>
        ) : (
          groupedByCinema.map(({ cinema, slots }) => (
            <div
              key={cinema.id}
              className="rounded-xl border border-zinc-800/80 bg-[#121215] p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/70 pb-3.5">
                <div>
                  <h2 className="text-base font-bold text-white">{cinema.name}</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">{cinema.address}</p>
                </div>
                <span className="text-xs text-zinc-400">
                  {cinema.facilities.join(' · ')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {slots.map((slot) => {
                  const room = rooms.find((r) => r.id === slot.roomId);
                  const totalSeats = room?.totalSeats || 90;
                  const nowMs = Date.now();
                  const occupied = Object.values(slot.seatStates).filter(
                    (st) =>
                      st.status === 'booked' ||
                      (st.status === 'held' &&
                        (!st.heldUntil || new Date(st.heldUntil).getTime() > nowMs))
                  ).length;
                  const remaining = Math.max(0, totalSeats - occupied);

                  return (
                    <Link
                      key={slot.id}
                      to={`/seats/${slot.id}`}
                      className="group rounded-lg border border-zinc-800 bg-[#080808] hover:border-[#E50914] p-4 transition-all flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-lg font-bold text-white group-hover:text-[#E50914] transition-colors">
                            {slot.startTime}
                          </span>
                          <span className="text-xs text-zinc-500 font-mono-num">
                            ~ {slot.endTime}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 font-medium">
                          {room?.name || 'Phòng chiếu'} · {slot.format}
                        </p>
                        <p className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Còn {remaining}/{totalSeats} ghế
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="font-mono-num text-sm font-bold text-white">
                          {formatVND(slot.basePrice)}
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E50914]">
                          Chọn ghế →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
