import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  MapPin,
  Play,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import { MovieCard } from '../components/MovieCard';
import { PageLoader } from '../components/Skeletons';
import { TrailerModal } from '../components/TrailerModal';
import {
  useCinemas,
  useMovie,
  useMovies,
  useMovieShowtimes,
  useRooms,
} from '../hooks/useCinemaQueries';
import {
  formatDateVN,
  formatDuration,
  formatVND,
  getAgeRatingMeta,
  getUpcomingDates,
} from '../utils/format';
import { sanitizeYoutubeId } from '../utils/urlSafety';

export const MovieDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const { data: movie, isLoading } = useMovie(id);
  const { data: allMovies = [] } = useMovies();
  const { data: showtimes = [] } = useMovieShowtimes(movie?.id || '');
  const { data: cinemas = [] } = useCinemas();
  const { data: rooms = [] } = useRooms();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [quickCity, setQuickCity] = useState('TP. Hồ Chí Minh');
  const todayStr = getUpcomingDates(1)[0];

  const quickCinemaGroups = useMemo(() => {
    const todaySlots = showtimes.filter(
      (st) => st.date === todayStr && st.city === quickCity
    );
    return cinemas
      .filter((c) => c.city === quickCity && c.isActive)
      .map((cinema) => ({
        cinema,
        slots: todaySlots
          .filter((s) => s.cinemaId === cinema.id)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .filter((g) => g.slots.length > 0);
  }, [showtimes, cinemas, quickCity, todayStr]);

  const relatedMovies = useMemo(() => {
    if (!movie) return [];
    return allMovies
      .filter(
        (m) =>
          m.id !== movie.id &&
          m.genreIds.some((gid) => movie.genreIds.includes(gid))
      )
      .slice(0, 4);
  }, [allMovies, movie]);

  if (isLoading) return <PageLoader label="Đang tải thông tin phim..." />;

  if (!movie) {
    return (
      <div className="pt-28 pb-20 max-w-4xl mx-auto px-4 text-center space-y-4">
        <h1 className="font-display text-4xl text-white">Không tìm thấy phim</h1>
        <p className="text-zinc-400 text-sm">
          Bộ phim bạn tìm kiếm không tồn tại hoặc đã ngừng phát hành.
        </p>
        <Link
          to="/movies"
          className="inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  const ageMeta = getAgeRatingMeta(movie.ageRating);

  return (
    <div className="pb-20">
      {/* Backdrop Hero */}
      <div className="relative h-[52vh] min-h-[380px] w-full overflow-hidden">
        <img
          src={movie.backdropUrl}
          alt={`Backdrop phim ${movie.title}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/65 to-[#080808]/40" />
        <div className="absolute top-24 left-4 sm:left-8">
          <Link
            to="/movies"
            className="inline-flex items-center gap-2 rounded-md bg-black/60 hover:bg-black/80 border border-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-200 backdrop-blur-sm transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Danh sách phim
          </Link>
        </div>
      </div>

      {/* Main Detail Card */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-44 relative z-10 space-y-14">
        <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-8 items-start">
          {/* Poster */}
          <div className="mx-auto md:mx-0 w-56 sm:w-64 md:w-full rounded-lg overflow-hidden border border-zinc-800 shadow-2xl bg-zinc-900">
            <img
              src={movie.posterUrl}
              alt={`Poster ${movie.title}`}
              referrerPolicy="no-referrer"
              className="w-full aspect-[3/4] object-cover"
            />
          </div>

          {/* Info */}
          <div className="space-y-5 pt-2">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className={`px-2 py-0.5 rounded border font-mono-num ${ageMeta.accentClass}`}>
                {ageMeta.label} · {ageMeta.description}
              </span>
              <span className="text-zinc-500">·</span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-mono-num">
                <Star className="h-4 w-4 fill-amber-400" />
                {movie.rating.toFixed(1)} ({movie.voteCount.toLocaleString('vi-VN')} đánh giá)
              </span>
              <span className="text-zinc-500">·</span>
              <span className="uppercase tracking-wider text-emerald-400">
                {movie.status === 'now_showing' ? 'Đang chiếu' : 'Sắp chiếu'}
              </span>
            </div>

            <div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-white leading-none">
                {movie.title}
              </h1>
              <p className="text-sm uppercase tracking-[0.18em] text-zinc-400 mt-2">
                {movie.originalTitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-300 border-y border-zinc-800/80 py-3.5">
              <span className="inline-flex items-center gap-2 font-mono-num">
                <Clock className="h-4 w-4 text-[#E50914]" />
                {formatDuration(movie.durationMinutes)}
              </span>
              <span className="inline-flex items-center gap-2 font-mono-num">
                <Calendar className="h-4 w-4 text-[#E50914]" />
                Khởi chiếu: {formatDateVN(movie.releaseDate)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Film className="h-4 w-4 text-[#E50914]" />
                {movie.formatTags.join(' / ')}
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs uppercase tracking-widest text-zinc-400 font-bold">
                Nội dung phim
              </h2>
              <p className="text-zinc-200 leading-relaxed text-sm sm:text-base">
                {movie.synopsis}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#121215] border border-zinc-800/80 rounded-lg p-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wider text-zinc-500">Đạo diễn</p>
                <p className="font-semibold text-white mt-0.5">{movie.director}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-zinc-500">Thể loại</p>
                <p className="font-semibold text-white mt-0.5">{movie.genres.join(' · ')}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-zinc-500 inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Diễn viên chính
                </p>
                <p className="text-zinc-200 mt-0.5">{movie.cast.join(', ')}</p>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {movie.status === 'now_showing' ? (
                <Link
                  to={`/showtimes/${movie.id}`}
                  className="inline-flex items-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-[#E50914]/25 transition-all"
                >
                  <Ticket className="h-4.5 w-4.5" />
                  Chọn lịch chiếu & Đặt vé ({showtimes.length} suất)
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-800 px-6 py-3.5 text-sm font-semibold text-zinc-400 cursor-not-allowed"
                >
                  Phim sắp khởi chiếu · Chưa mở bán vé
                </button>
              )}

              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-[#121215] hover:border-white px-5 py-3.5 text-sm font-semibold text-white transition-colors"
              >
                <Play className="h-4 w-4 fill-white" />
                Xem Trailer YouTube
              </button>
            </div>
          </div>
        </div>

        {/* Quick Today Showtimes */}
        {movie.status === 'now_showing' && (
          <section className="rounded-xl border border-zinc-800/80 bg-[#121215] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/70 pb-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-white">
                  Suất Chiếu Hôm Nay ({formatDateVN(todayStr)})
                </h2>
                <p className="text-xs text-zinc-400">
                  Chọn nhanh giờ chiếu để đi thẳng tới sơ đồ chọn ghế
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setQuickCity(city)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      quickCity === city
                        ? 'bg-[#E50914] text-white'
                        : 'bg-[#080808] border border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {quickCinemaGroups.length === 0 ? (
              <p className="text-sm text-zinc-400 py-4">
                Chưa có suất chiếu hôm nay tại {quickCity}.{' '}
                <Link
                  to={`/showtimes/${movie.id}`}
                  className="text-[#E50914] font-semibold hover:underline"
                >
                  Xem lịch các ngày tiếp theo →
                </Link>
              </p>
            ) : (
              <div className="space-y-4">
                {quickCinemaGroups.map(({ cinema, slots }) => (
                  <div key={cinema.id} className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {cinema.name}
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {slots.map((slot) => {
                        const rm = rooms.find((r) => r.id === slot.roomId);
                        return (
                          <Link
                            key={slot.id}
                            to={`/seats/${slot.id}`}
                            className="rounded-md border border-zinc-800 bg-[#080808] hover:border-[#E50914] px-3.5 py-2 transition-colors"
                          >
                            <div className="font-mono-num text-sm font-bold text-white">
                              {slot.startTime}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {rm?.format || slot.format} · {formatVND(slot.basePrice)}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Embedded Trailer Preview Section */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl text-white">
            Trailer Chính Thức
          </h2>
          <div className="aspect-video w-full max-w-4xl rounded-xl overflow-hidden border border-zinc-800 bg-black shadow-2xl">
            <iframe
              src={`https://www.youtube.com/embed/${sanitizeYoutubeId(movie.trailerYoutubeId)}?rel=0`}
              title={`Trailer ${movie.title}`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>

        {/* Related Movies */}
        {relatedMovies.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl text-white">
              Phim Cùng Thể Loại
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              {relatedMovies.map((rm) => (
                <MovieCard key={rm.id} movie={rm} />
              ))}
            </div>
          </section>
        )}
      </div>

      <TrailerModal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={movie.title}
        youtubeId={movie.trailerYoutubeId}
      />
    </div>
  );
};
