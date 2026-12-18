const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,20}$/;

/**
 * Safely extracts and validates a YouTube video ID for embed iframe URLs.
 * Rejects path traversal, query injection, or non-ID characters.
 */
export function sanitizeYoutubeId(raw: string | undefined | null, fallback = 'd9MyW72ELq0'): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      const candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (candidate && YOUTUBE_ID_REGEX.test(candidate)) return candidate;
    }
    if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
      const vParam = parsed.searchParams.get('v') || '';
      if (YOUTUBE_ID_REGEX.test(vParam)) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1] && YOUTUBE_ID_REGEX.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    // Not a full URL; fall back safely
  }

  return fallback;
}

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Allows relative asset paths, http(s) URLs, and raster base64 data URLs.
 * Explicitly blocks javascript:, data:text/html, and data:image/svg+xml.
 */
export function sanitizeMediaUrl(
  raw: string | undefined | null,
  fallback = '/src/assets/images/cinema_poster_eclipse_1797567873099.jpg'
): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }

  return fallback;
}
