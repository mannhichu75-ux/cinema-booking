import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { MovieCard } from '../components/MovieCard';
import { MovieGridSkeleton } from '../components/Skeletons';
import { useGenres, useMovies } from '../hooks/useCinemaQueries';

export const MoviesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: movies = [], isLoading } = useMovies();
  const { data: genres = [] } = useGenres();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') || 'all'
  );
  const [genreFilter, setGenreFilter] = useState<string>(
    searchParams.get('genre') || 'all'
  );
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort') || 'popularity');

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setStatusFilter(searchParams.get('status') || 'all');
    setGenreFilter(searchParams.get('genre') || 'all');
    setSortBy(searchParams.get('sort') || 'popularity');
  }, [searchParams]);

  const filteredMovies = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = movies.filter((m) => {
      const matchQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.cast.some((c) => c.toLowerCase().includes(q));
      const matchStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchGenre = genreFilter === 'all' || m.genreIds.includes(genreFilter);
      const matchFormat =
        formatFilter === 'all' || m.formatTags.includes(formatFilter);
      return matchQuery && matchStatus && matchGenre && matchFormat;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'release_desc') return b.releaseDate.localeCompare(a.releaseDate);
      if (sortBy === 'release_asc') return a.releaseDate.localeCompare(b.releaseDate);
      return b.popularityScore - a.popularityScore;
    });
  }, [movies, query, statusFilter, genreFilter, formatFilter, sortBy]);

  const handleReset = () => {
    setQuery('');
    setStatusFilter('all');
    setGenreFilter('all');
    setFormatFilter('all');
    setSortBy('popularity');
    setSearchParams({});
  };

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#E50914] font-bold">
            Danh mục điện ảnh
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-white mt-1">
            Tất Cả Phim Chiếu Rạp
          </h1>
        </div>
        <p className="text-sm text-zinc-400 font-mono-num">
          Hiển thị {filteredMovies.length} / {movies.length} tác phẩm
        </p>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 bg-[#121215] border border-zinc-800/80 rounded-xl p-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm phim, đạo diễn, diễn viên..."
            className="w-full rounded-md border border-zinc-800 bg-[#080808] pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
          />
        </div>

        <select
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
          aria-label="Lọc theo thể loại"
        >
          <option value="all">Tất cả thể loại</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
          aria-label="Lọc theo trạng thái"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="now_showing">Đang chiếu</option>
          <option value="coming_soon">Sắp chiếu</option>
        </select>

        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
          aria-label="Lọc theo định dạng"
        >
          <option value="all">Mọi định dạng</option>
          <option value="IMAX Laser">IMAX Laser</option>
          <option value="4DX Motion">4DX Motion</option>
          <option value="Gold Class">Gold Class</option>
          <option value="2D Standard">2D Standard</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#080808] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
          aria-label="Sắp xếp phim"
        >
          <option value="popularity">Phổ biến nhất</option>
          <option value="rating">Đánh giá cao nhất</option>
          <option value="release_desc">Mới phát hành</option>
          <option value="release_asc">Khởi chiếu sớm nhất</option>
        </select>
      </div>

      {/* Movie Grid */}
      {isLoading ? (
        <MovieGridSkeleton count={8} />
      ) : filteredMovies.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-14 text-center space-y-3">
          <p className="text-lg font-semibold text-white">
            Không tìm thấy phim phù hợp với bộ lọc
          </p>
          <p className="text-sm text-zinc-400">
            Thử điều chỉnh từ khóa tìm kiếm, thể loại hoặc trạng thái chiếu.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-2 inline-flex rounded-md bg-[#E50914] hover:bg-[#f6121d] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {filteredMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
};
