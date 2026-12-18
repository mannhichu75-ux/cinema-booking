import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Film, MapPin, Monitor } from 'lucide-react';
import { PageLoader } from '../components/Skeletons';
import { useBookingContext } from '../context/BookingContext';
import {
  useAllShowtimes,
  useCinemas,
  useMovies,
  useRooms,
} from '../hooks/useCinemaQueries';
import { formatShortDateVN, formatVND, getUpcomingDates } from '../utils/format';

export const ShowtimesPage: React.FC = () => {
  const { preferredCity, setPreferredCity } = useBookingContext();
  const { data: movies = [], isLoading: loadingMovies } = useMovies();
  const { data: cinemas = [], isLoading: loadingCinemas } = useCinemas();
  const { data: rooms = [] } = useRooms();
  const { data: showtimes = [], isLoading: loadingShowtimes } = useAllShowtimes();

  const cities = useMemo(() => {
    const unique = Array.from(new Set(cinemas.map((c) => c.city)));
    return unique.length > 0 ? unique : ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'];
  }, [cinemas]);

  const dates = useMemo(() => getUpcomingDates(5), []);
  const [selectedCity, setSelectedCity] = useState(preferredCity);
  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [selectedCinemaId, setSelectedCinemaId] = useState('all');
  const [selectedFormat, setSelectedFormat] = useState('all');

  useEffect(() => {
    if (!cities.includes(selectedCity) && cities[0]) {
      setSelectedCity(cities[0]);
    }
  }, [cities, selectedCity]);

  const cityCinemas = useMemo(
    () => cinemas.filter((c) => c.city === selectedCity && c.isActive),
    [cinemas, selectedCity]
  );

  const groupedMovies = useMemo(() => {
    const relevantSlots = showtimes.filter((st) => {
      const matchCity = st.city === selectedCity;
      const matchDate = st.date === selectedDate;
      const matchCinema = selectedCinemaId === 'all' || st.cinemaId === selectedCinemaId;
      const matchFormat = selectedFormat === 'all' || st.format === selectedFormat;
      return st.isActive && matchCity && matchDate && matchCinema && matchFormat;
    });

    return movies
      .filter((m) => m.status === 'now_showing')
      .map((movie) => {
        const movieSlots = relevantSlots.filter((st) => st.movieId === movie.id);
        const byCinema = cityCinemas
          .map((cinema) => ({
            cinema,
            slots: movieSlots
              .filter((s) => s.cinemaId === cinema.id)
              .sort((a, b) => a.startTime.localeCompare(b.startTime)),
          }))
          .filter((g) => g.slots.length > 0);
        return { movie, byCinema };
      })
      .filter((item) => item.byCinema.length > 0);
  }, [movies, showtimes, cityCinemas, selectedCity, selectedDate, selectedCinemaId, selectedFormat]);

  if (loadingMovies || loadingCinemas || loadingShowtimes) {
    return <PageLoader label="Đang tải lịch chiếu toàn hệ thống rạp..." />;
  }

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#E50914] font-bold">
            Lịch chiếu toàn hệ thống
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-white mt-1">
            Lịch Chiếu Theo Rạp
          </h1>
        </div>
        <p className="text-xs text-zinc-400">
          Chọn thành phố, ngày chiếu và định dạng để đặt ghế trực tiếp
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-zinc-800/80 bg-[#121215] p-5 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
              Thành phố
            </p>
            <div className="flex flex-wrap gap-2">
              {cities.map((city) => (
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

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-[#E50914]" />
              Định dạng phòng chiếu
            </p>
            <div className="flex flex-wrap gap-2">
              {['all', 'IMAX Laser', '4DX Motion', 'Gold Class', '2D Standard'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
                    selectedFormat === fmt
                      ? 'bg-white text-black font-semibold'
                      : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {fmt === 'all' ? 'Tất cả định dạng' : fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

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
                  <div className="text-sm font-mono-num font-bold mt-0.5">{meta.dayMonth}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-zinc-400 mr-1">Cụm rạp:</span>
          <button
            type="button"
            onClick={() => setSelectedCinemaId('all')}
            className={`px-3 py-1.5 rounded text-xs font-medium ${
              selectedCinemaId === 'all'
                ? 'bg-zinc-200 text-black font-semibold'
                : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            Tất cả
          </button>
          {cityCinemas.map((cin) => (
            <button
              key={cin.id}
              type="button"
              onClick={() => setSelectedCinemaId(cin.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium ${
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

      {/* Movie + Cinema Showtime Blocks */}
      {groupedMovies.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-12 text-center space-y-3">
          <Film className="h-9 w-9 text-zinc-600 mx-auto" />
          <p className="text-base font-semibold text-white">
            Không có suất chiếu phù hợp với bộ lọc hiện tại
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCinemaId('all');
              setSelectedFormat('all');
            }}
            className="rounded-md bg-[#E50914] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Xem tất cả suất chiếu
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedMovies.map(({ movie, byCinema }) => (
            <article
              key={movie.id}
              className="rounded-xl border border-zinc-800/80 bg-[#121215] p-5 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/70 pb-4">
                <div className="flex items-center gap-4">
                  <Link to={`/movies/${movie.id}`} className="shrink-0">
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      className="h-24 w-16 rounded object-cover border border-zinc-800"
                    />
                  </Link>
                  <div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono-num font-bold text-[#E50914]">
                        {movie.ageRating}
                      </span>
                      <span>·</span>
                      <span className="font-mono-num">{movie.durationMinutes} phút</span>
                      <span>·</span>
                      <span>{movie.genres.slice(0, 2).join(' / ')}</span>
                    </div>
                    <Link
                      to={`/movies/${movie.id}`}
                      className="block font-display text-2xl sm:text-3xl text-white hover:text-[#E50914] transition-colors mt-1"
                    >
                      {movie.title}
                    </Link>
                  </div>
                </div>

                <Link
                  to={`/showtimes/${movie.id}`}
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-[#E50914]"
                >
                  Xem riêng phim này →
                </Link>
              </div>

              <div className="space-y-4">
                {byCinema.map(({ cinema, slots }) => (
                  <div key={cinema.id} className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      {cinema.name} ·{' '}
                      <span className="font-normal text-zinc-500">{cinema.address}</span>
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {slots.map((slot) => {
                        const room = rooms.find((r) => r.id === slot.roomId);
                        const totalSeats = room?.totalSeats || 90;
                        const nowMs = Date.now();
                        const occupiedCount = Object.values(slot.seatStates).filter(
                          (st) =>
                            st.status === 'booked' ||
                            (st.status === 'held' &&
                              (!st.heldUntil || new Date(st.heldUntil).getTime() > nowMs))
                        ).length;
                        const remaining = Math.max(0, totalSeats - occupiedCount);
                        return (
                          <Link
                            key={slot.id}
                            to={`/seats/${slot.id}`}
                            className="group rounded-lg border border-zinc-800 bg-[#080808] hover:border-[#E50914] p-3 transition-all"
                          >
                            <div className="flex items-baseline justify-between">
                              <span className="font-mono-num text-base font-bold text-white group-hover:text-[#E50914]">
                                {slot.startTime}
                              </span>
                              <span className="font-mono-num text-[11px] text-zinc-400">
                                {formatVND(slot.basePrice)}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate mt-1">
                              {slot.format}
                            </p>
                            <p className="text-[10px] text-zinc-500 inline-flex items-center gap-1 mt-0.5 font-mono-num">
                              <Clock className="h-2.5 w-2.5" />
                              Còn {remaining} ghế
                            </p>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
