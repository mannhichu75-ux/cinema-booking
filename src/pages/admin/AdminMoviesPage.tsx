import React, { useState } from 'react';
import { Film, Plus, Trash2, Upload } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  useAdminManagementMutations,
  useAdminMovieMutations,
  useGenres,
  useMovies,
} from '../../hooks/useCinemaQueries';
import type { AgeRating, MovieStatus } from '../../types';
import { sanitizeMediaUrl, sanitizeYoutubeId } from '../../utils/urlSafety';

const POSTER_PRESETS = [
  '/src/assets/images/cinema_poster_eclipse_1797567873099.jpg',
  '/src/assets/images/cinema_poster_ember_1797567872597.jpg',
  '/src/assets/images/cinema_poster_cyberpunk_1797567872664.jpg',
  '/src/assets/images/cinema_poster_abyss_1797567871844.jpg',
  '/src/assets/images/cinema_poster_nocturne_1797567873127.jpg',
  '/src/assets/images/cinema_poster_horizon_1797567885164.jpg',
];

export const AdminMoviesPage: React.FC = () => {
  const { data: movies = [] } = useMovies();
  const { data: genres = [] } = useGenres();
  const { createMovie, updateMovie, deleteMovie } = useAdminMovieMutations();
  const { createGenre, deleteGenre } = useAdminManagementMutations();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [director, setDirector] = useState('');
  const [castStr, setCastStr] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(125);
  const [releaseDate, setReleaseDate] = useState('2026-12-24');
  const [status, setStatus] = useState<MovieStatus>('now_showing');
  const [ageRating, setAgeRating] = useState<AgeRating>('T16');
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(['gen-action']);
  const [posterUrl, setPosterUrl] = useState(POSTER_PRESETS[0]);
  const [trailerYoutubeId, setTrailerYoutubeId] = useState('d9MyW72ELq0');
  const [synopsis, setSynopsis] = useState('');

  const [newGenreName, setNewGenreName] = useState('');
  const [newGenreDesc, setNewGenreDesc] = useState('');

  const handlePosterFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      showToast('Chỉ hỗ trợ ảnh PNG, JPG, WebP hoặc GIF.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa 2MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const safeUrl = sanitizeMediaUrl(reader.result, POSTER_PRESETS[0]);
        setPosterUrl(safeUrl);
        showToast('Đã nạp ảnh poster xem trước.', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !director.trim()) {
      showToast('Vui lòng nhập tên phim và đạo diễn.', 'error');
      return;
    }
    const genreNames = genres
      .filter((g) => selectedGenreIds.includes(g.id))
      .map((g) => g.name);

    try {
      await createMovie.mutateAsync({
        title: title.trim(),
        originalTitle: originalTitle.trim() || title.trim(),
        slug:
          title
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || `movie-${Date.now()}`,
        synopsis:
          synopsis.trim() ||
          'Tác phẩm điện ảnh mới nhất tại hệ thống rạp Cinema Booking.',
        durationMinutes: Number(durationMinutes) || 120,
        releaseDate,
        status,
        ageRating,
        director: director.trim(),
        cast: castStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        genreIds: selectedGenreIds,
        genres: genreNames.length > 0 ? genreNames : ['Hành động'],
        posterUrl: sanitizeMediaUrl(posterUrl, POSTER_PRESETS[0]),
        backdropUrl: '/src/assets/images/cinema_hero_eclipse_1797567870893.jpg',
        trailerYoutubeId: sanitizeYoutubeId(trailerYoutubeId),
        rating: 8.8,
        formatTags: ['IMAX Laser', '2D Standard'],
        language: 'Phụ đề Việt / Dolby Atmos',
        isFeaturedHero: false,
      });
      setTitle('');
      setOriginalTitle('');
      setDirector('');
      setCastStr('');
      setSynopsis('');
      showToast('Đã thêm phim mới vào danh mục rạp.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi thêm phim.', 'error');
    }
  };

  const handleCreateGenre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGenreName.trim()) return;
    try {
      await createGenre.mutateAsync({
        name: newGenreName.trim(),
        description: newGenreDesc.trim(),
      });
      setNewGenreName('');
      setNewGenreDesc('');
      showToast('Đã thêm thể loại mới.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi thêm thể loại.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#E50914] font-bold">
          Quản trị nội dung
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-white mt-1">
          Quản Lý Phim & Thể Loại
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-6">
        {/* Create Movie Form */}
        <form
          onSubmit={handleCreateMovie}
          className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#E50914]" />
            Thêm phim mới
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tên phim tiếng Việt *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Bóng Đêm Tĩnh Lặng"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tên gốc tiếng Anh</label>
              <input
                type="text"
                value={originalTitle}
                onChange={(e) => setOriginalTitle(e.target.value)}
                placeholder="Silent Shadow"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Đạo diễn *</label>
              <input
                type="text"
                required
                value={director}
                onChange={(e) => setDirector(e.target.value)}
                placeholder="Nguyễn Phan Quang Bình"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Diễn viên (cách nhau dấu phẩy)</label>
              <input
                type="text"
                value={castStr}
                onChange={(e) => setCastStr(e.target.value)}
                placeholder="Diễn viên A, Diễn viên B"
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Thời lượng (phút)</label>
              <input
                type="number"
                min={45}
                max={260}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Ngày khởi chiếu</label>
              <input
                type="date"
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Trạng thái</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MovieStatus)}
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              >
                <option value="now_showing">Đang chiếu</option>
                <option value="coming_soon">Sắp chiếu</option>
                <option value="ended">Ngừng chiếu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Phân loại độ tuổi</label>
              <select
                value={ageRating}
                onChange={(e) => setAgeRating(e.target.value as AgeRating)}
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              >
                <option value="P">P (Mọi lứa tuổi)</option>
                <option value="K">K (Dưới 13 cần người giám hộ)</option>
                <option value="T13">T13 (Từ 13+)</option>
                <option value="T16">T16 (Từ 16+)</option>
                <option value="T18">T18 (Từ 18+)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Thể loại</label>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => {
                const active = selectedGenreIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setSelectedGenreIds((prev) =>
                        prev.includes(g.id) ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                      )
                    }
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E50914] text-white'
                        : 'bg-[#080808] border border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">YouTube Trailer ID</label>
              <input
                type="text"
                value={trailerYoutubeId}
                onChange={(e) => setTrailerYoutubeId(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm font-mono-num text-white focus:border-[#E50914] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tải lên ảnh Poster</label>
              <div className="flex items-center gap-2.5">
                <img
                  src={sanitizeMediaUrl(posterUrl, POSTER_PRESETS[0])}
                  alt="Poster xem trước"
                  className="h-10 w-8 rounded object-cover border border-zinc-700 shrink-0"
                />
                <label className="flex-1 flex items-center justify-center gap-2 rounded-md border border-dashed border-zinc-700 bg-[#080808] px-3 py-2 text-xs text-zinc-300 hover:border-[#E50914] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Chọn tệp ảnh Poster
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handlePosterFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Tóm tắt nội dung</label>
            <textarea
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Mô tả cốt truyện ngắn gọn..."
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={createMovie.isPending}
            className="rounded-md bg-[#E50914] hover:bg-[#f6121d] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
          >
            {createMovie.isPending ? 'Đang lưu...' : 'Thêm phim vào hệ thống'}
          </button>
        </form>

        {/* Genres Manager */}
        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Quản lý Thể loại ({genres.length})
          </h2>

          <form onSubmit={handleCreateGenre} className="space-y-3">
            <input
              type="text"
              required
              value={newGenreName}
              onChange={(e) => setNewGenreName(e.target.value)}
              placeholder="Tên thể loại mới (VD: Tài liệu IMAX)"
              className="w-full rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={newGenreDesc}
                onChange={(e) => setNewGenreDesc(e.target.value)}
                placeholder="Mô tả ngắn..."
                className="flex-1 rounded-md border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-bold text-white"
              >
                Thêm
              </button>
            </div>
          </form>

          <div className="divide-y divide-zinc-800/70 max-h-80 overflow-y-auto">
            {genres.map((g) => (
              <div key={g.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">{g.name}</p>
                  <p className="text-xs text-zinc-500">{g.description || g.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteGenre.mutate(g.id)}
                  className="p-1.5 text-zinc-500 hover:text-[#E50914]"
                  title="Xóa thể loại"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Movies List */}
      <div className="rounded-xl border border-zinc-800 bg-[#121215] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Film className="h-4 w-4 text-[#E50914]" />
            Danh sách phim ({movies.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c0c0f] text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Phim</th>
                <th className="px-4 py-3">Thể loại</th>
                <th className="px-4 py-3">Thời lượng</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {movies.map((m) => (
                <tr key={m.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={m.posterUrl}
                        alt={m.title}
                        referrerPolicy="no-referrer"
                        className="h-12 w-9 rounded object-cover border border-zinc-800 shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-white">{m.title}</p>
                        <p className="text-zinc-500">{m.director} · {m.ageRating}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{m.genres.join(' · ')}</td>
                  <td className="px-4 py-3 font-mono-num text-zinc-300">{m.durationMinutes}p</td>
                  <td className="px-4 py-3">
                    <select
                      value={m.status}
                      onChange={(e) =>
                        updateMovie.mutate({
                          id: m.id,
                          patch: { status: e.target.value as MovieStatus },
                        })
                      }
                      className="rounded border border-zinc-700 bg-[#080808] px-2 py-1 text-xs text-white"
                    >
                      <option value="now_showing">Đang chiếu</option>
                      <option value="coming_soon">Sắp chiếu</option>
                      <option value="ended">Ngừng chiếu</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        deleteMovie.mutate(m.id);
                        showToast(`Đã xóa phim "${m.title}".`, 'info');
                      }}
                      className="inline-flex items-center gap-1 rounded border border-zinc-800 hover:border-[#E50914] px-2.5 py-1 text-zinc-400 hover:text-[#E50914]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
