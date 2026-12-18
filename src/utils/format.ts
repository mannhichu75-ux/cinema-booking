export function formatVND(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} phút`;
  return `${h}g ${m.toString().padStart(2, '0')}p`;
}

export function formatDateVN(dateStr: string): string {
  if (!dateStr) return '';
  const dt = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatShortDateVN(dateStr: string): {
  weekday: string;
  dayMonth: string;
  isToday: boolean;
} {
  const dt = new Date(`${dateStr}T00:00:00`);
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekdayMap = ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'];
  const day = String(dt.getDate()).padStart(2, '0');
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return {
    weekday: dateStr === todayStr ? 'Hôm nay' : weekdayMap[dt.getDay()],
    dayMonth: `${day}/${month}`,
    isToday: dateStr === todayStr,
  };
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getAgeRatingMeta(rating: string): {
  label: string;
  description: string;
  accentClass: string;
} {
  switch (rating) {
    case 'P':
      return {
        label: 'P',
        description: 'Phổ biến mọi lứa tuổi',
        accentClass: 'border-emerald-500/60 text-emerald-400',
      };
    case 'K':
      return {
        label: 'K',
        description: 'Dưới 13 tuổi cần người giám hộ',
        accentClass: 'border-sky-500/60 text-sky-400',
      };
    case 'T13':
      return {
        label: 'T13',
        description: 'Khán giả từ 13 tuổi trở lên',
        accentClass: 'border-amber-500/60 text-amber-400',
      };
    case 'T16':
      return {
        label: 'T16',
        description: 'Khán giả từ 16 tuổi trở lên',
        accentClass: 'border-orange-500/60 text-orange-400',
      };
    case 'T18':
    default:
      return {
        label: 'T18',
        description: 'Khán giả từ 18 tuổi trở lên',
        accentClass: 'border-[#E50914]/80 text-[#E50914]',
      };
  }
}

export function getUpcomingDates(days = 6): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = 0; i < days; i++) {
    const dt = new Date(now);
    dt.setDate(now.getDate() + i);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    result.push(`${yyyy}-${mm}-${dd}`);
  }
  return result;
}
