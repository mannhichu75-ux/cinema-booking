import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Info, Play, Star, Ticket } from 'lucide-react';
import type { Movie } from '../types';
import { formatDuration, getAgeRatingMeta } from '../utils/format';

interface HeroBannerProps {
  movies: Movie[];
  onPlayTrailer: (movie: Movie) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ movies, onPlayTrailer }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (movies.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % movies.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [movies.length]);

  if (movies.length === 0) return null;
  const movie = movies[activeIndex % movies.length];
  const ageMeta = getAgeRatingMeta(movie.ageRating);

  return (
    <section className="relative h-[82vh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-[#080808]">
      <AnimatePresence mode="wait">
        <motion.div
          key={movie.id}
          initial={{ opacity: 0.2, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0.2 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <img
            src={movie.backdropUrl}
            alt={`Phông nền phim ${movie.title}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/75 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]/50" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-14 sm:pb-20">
        <motion.div
          key={`copy-${movie.id}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="max-w-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            <span className="text-[#E50914] font-bold">Suất chiếu nổi bật</span>
            <span className="text-zinc-600">·</span>
            <span className={`px-1.5 py-0.5 border rounded font-mono-num ${ageMeta.accentClass}`}>
              {ageMeta.label}
            </span>
            <span className="text-zinc-600">·</span>
            <span className="inline-flex items-center gap-1 text-amber-400 font-mono-num">
              <Star className="h-3.5 w-3.5 fill-amber-400" />
              {movie.rating.toFixed(1)}
            </span>
            <span className="text-zinc-600">·</span>
            <span className="font-mono-num">{formatDuration(movie.durationMinutes)}</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95] text-white drop-shadow-lg">
            {movie.title}
          </h1>

          <p className="text-xs uppercase tracking-[0.18em] text-zinc-400 font-medium">
            {movie.originalTitle} · {movie.genres.join(' / ')}
          </p>

          <p className="text-sm sm:text-base text-zinc-300 line-clamp-3 leading-relaxed max-w-xl">
            {movie.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {movie.status === 'now_showing' ? (
              <Link
                to={`/showtimes/${movie.id}`}
                className="inline-flex items-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-[#E50914]/25 transition-all"
              >
                <Ticket className="h-4 w-4" />
                Đặt vé ngay
              </Link>
            ) : (
              <Link
                to={`/movies/${movie.id}`}
                className="inline-flex items-center gap-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-3 text-sm font-bold uppercase tracking-wider text-white transition-all"
              >
                <Info className="h-4 w-4" />
                Xem thông tin
              </Link>
            )}

            <button
              type="button"
              onClick={() => onPlayTrailer(movie)}
              className="inline-flex items-center gap-2 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-md px-5 py-3 text-sm font-semibold text-white transition-all"
            >
              <Play className="h-4 w-4 fill-white" />
              Xem Trailer
            </button>

            <Link
              to={`/movies/${movie.id}`}
              className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-black/50 hover:bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-200 transition-colors"
            >
              <Info className="h-4 w-4" />
              Chi tiết
            </Link>
          </div>
        </motion.div>

        {movies.length > 1 && (
          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {movies.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Chọn phim nổi bật ${m.title}`}
                  className={`h-1 rounded-full transition-all ${
                    idx === activeIndex ? 'w-10 bg-[#E50914]' : 'w-4 bg-zinc-700 hover:bg-zinc-500'
                  }`}
                />
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + movies.length) % movies.length)
                }
                className="p-2 rounded-md border border-zinc-800 bg-black/60 text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
                aria-label="Slide trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % movies.length)}
                className="p-2 rounded-md border border-zinc-800 bg-black/60 text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
                aria-label="Slide tiếp theo"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
