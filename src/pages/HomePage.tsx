import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { HeroBanner } from '../components/HeroBanner';
import { MovieCard } from '../components/MovieCard';
import { MovieRow } from '../components/MovieRow';
import { MovieGridSkeleton } from '../components/Skeletons';
import { TrailerModal } from '../components/TrailerModal';
import { useGenres, useMovies } from '../hooks/useCinemaQueries';
import type { Movie } from '../types';

export const HomePage: React.FC = () => {
  const { data: movies = [], isLoading } = useMovies();
  const { data: genres = [] } = useGenres();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenreId, setSelectedGenreId] = useState<string>('all');
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  const featuredMovies = useMemo(() => {
    const flagged = movies.filter((m) => m.isFeaturedHero);
    return flagged.length > 0 ? flagged : movies.slice(0, 3);
  }, [movies]);

  const nowShowing = useMemo(
    () => movies.filter((m) => m.status === 'now_showing'),
    [movies]
  );

  const comingSoon = useMemo(
    () => movies.filter((m) => m.status === 'coming_soon'),
    [movies]
  );

  const topRated = useMemo(
    () => [...movies].sort((a, b) => b.rating - a.rating),
    [movies]
  );

  const popularMovies = useMemo(
    () => [...movies].sort((a, b) => b.popularityScore - a.popularityScore),
    [movies]
  );

  const isFiltering = searchTerm.trim().length > 0 || selectedGenreId !== 'all';

  const filteredResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return movies.filter((m) => {
      const matchQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q);
      const matchGenre =
        selectedGenreId === 'all' || m.genreIds.includes(selectedGenreId);
      return matchQuery && matchGenre;
    });
  }, [movies, searchTerm, selectedGenreId]);

  return (
    <div className="pb-20">
      <HeroBanner movies={featuredMovies} onPlayTrailer={setTrailerMovie} />

      {/* Search & Genre Filter Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-20">
        <div className="rounded-xl border border-zinc-800/90 bg-[#121215]/95 backdrop-blur-md p-4 sm:p-5 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm nhanh phim đang chiếu, đạo diễn hoặc tên gốc..."
                className="w-full rounded-md border border-zinc-800 bg-[#080808] pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <Link
              to="/movies"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 bg-zinc-900/70 hover:border-zinc-500 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E50914]" />
              Bộ lọc nâng cao
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedGenreId('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded text-xs font-semibold transition-colors ${
                selectedGenreId === 'all'
                  ? 'bg-[#E50914] text-white'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              Tất cả thể loại
            </button>
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGenreId(g.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded text-xs font-semibold transition-colors ${
                  selectedGenreId === g.id
                    ? 'bg-[#E50914] text-white'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-14">
        {isLoading ? (
          <MovieGridSkeleton count={5} />
        ) : isFiltering ? (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl sm:text-3xl text-white">
                Kết quả lọc ({filteredResults.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedGenreId('all');
                }}
                className="text-xs font-semibold text-[#E50914] hover:underline"
              >
                Xóa bộ lọc
              </button>
            </div>

            {filteredResults.length === 0 ? (
              <div className="rounded-xl border border-zinc-800 bg-[#121215] p-12 text-center space-y-2">
                <p className="text-base font-semibold text-white">
                  Không tìm thấy phim phù hợp
                </p>
                <p className="text-sm text-zinc-400">
                  Vui lòng thử từ khóa khác hoặc chọn lại thể loại.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                {filteredResults.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <MovieRow
              title="Phim Đang Chiếu"
              subtitle="Đặt vé ngay cho các suất chiếu IMAX Laser & 4DX hôm nay"
              movies={nowShowing}
              viewAllTo="/movies?status=now_showing"
            />

            <MovieRow
              title="Top Đánh Giá Cao"
              subtitle="Những tác phẩm đạt điểm IMDb & khán giả cao nhất tuần"
              movies={topRated}
              viewAllTo="/movies?sort=rating"
              ranked
            />

            <MovieRow
              title="Phim Phổ Biến Nhất"
              subtitle="Xu hướng đặt vé nhiều nhất tại TP. HCM, Hà Nội và Đà Nẵng"
              movies={popularMovies}
              viewAllTo="/movies"
            />

            <MovieRow
              title="Phim Sắp Chiếu"
              subtitle="Đón chờ những bom tấn điện ảnh sắp ra mắt"
              movies={comingSoon}
              viewAllTo="/movies?status=coming_soon"
            />
          </>
        )}
      </div>

      <TrailerModal
        isOpen={Boolean(trailerMovie)}
        onClose={() => setTrailerMovie(null)}
        title={trailerMovie?.title || ''}
        youtubeId={trailerMovie?.trailerYoutubeId || 'd9MyW72ELq0'}
      />
    </div>
  );
};
