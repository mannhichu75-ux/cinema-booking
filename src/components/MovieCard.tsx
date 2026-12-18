import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Star, Ticket, Clock } from 'lucide-react';
import type { Movie } from '../types';
import { formatDuration, getAgeRatingMeta } from '../utils/format';

interface MovieCardProps {
  movie: Movie;
  rank?: number;
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, rank }) => {
  const ageMeta = getAgeRatingMeta(movie.ageRating);

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="group relative flex flex-col bg-[#121215] rounded-md overflow-hidden border border-zinc-800/70 hover:border-zinc-600/80 transition-colors"
    >
      <Link to={`/movies/${movie.id}`} className="relative aspect-[3/4] overflow-hidden bg-zinc-900">
        <img
          src={movie.posterUrl}
          alt={`Poster phim ${movie.title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/20 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {/* Top Rating & Age marker */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-xs font-semibold">
          <span
            className={`px-2 py-0.5 rounded bg-black/80 backdrop-blur-sm border text-[11px] font-mono-num ${ageMeta.accentClass}`}
          >
            {ageMeta.label}
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 backdrop-blur-sm text-amber-400 font-mono-num">
            <Star className="h-3 w-3 fill-amber-400" />
            {movie.rating.toFixed(1)}
          </span>
        </div>

        {typeof rank === 'number' && (
          <div className="absolute bottom-2 left-3 font-display text-6xl leading-none text-white/20 group-hover:text-[#E50914]/60 transition-colors select-none">
            {rank}
          </div>
        )}

        {/* Quick action reveal on hover */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <span className="flex-1 inline-flex items-center justify-center gap-1.5 rounded bg-[#E50914] hover:bg-[#f6121d] px-3 py-2 text-xs font-bold uppercase tracking-wider text-white">
            <Ticket className="h-3.5 w-3.5" />
            {movie.status === 'now_showing' ? 'Đặt vé' : 'Chi tiết'}
          </span>
          <span className="inline-flex items-center justify-center rounded bg-zinc-900/90 border border-zinc-700 p-2 text-white">
            <Play className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div>
          <Link
            to={`/movies/${movie.id}`}
            className="block text-[15px] font-bold text-white line-clamp-1 group-hover:text-[#E50914] transition-colors"
          >
            {movie.title}
          </Link>
          <p className="mt-1 text-xs text-zinc-400 line-clamp-1">
            {movie.genres.slice(0, 2).join(' · ')}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-zinc-800/70 text-[11px] text-zinc-400 font-mono-num">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 text-zinc-500" />
            {formatDuration(movie.durationMinutes)}
          </span>
          <span className="uppercase tracking-wider text-zinc-300">
            {movie.formatTags[0] || '2D'}
          </span>
        </div>
      </div>
    </motion.article>
  );
};
