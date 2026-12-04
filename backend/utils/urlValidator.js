const { AppError } = require('../middleware/errorHandler');

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function normalizeYouTubeUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null) {
    return null;
  }

  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError('Invalid YouTube video URL format.', 400);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError('Video URL must use https:// or http://.', 400);
  }

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    throw new AppError(
      'Only YouTube URLs (youtube.com or youtu.be) are allowed for lesson videos.',
      400
    );
  }

  let videoId = '';
  const pathSegments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    videoId = pathSegments[0] || '';
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v') || '';
  } else if (
    pathSegments.length >= 2 &&
    ['embed', 'shorts', 'live'].includes(pathSegments[0])
  ) {
    videoId = pathSegments[1];
  }

  if (!VIDEO_ID_REGEX.test(videoId)) {
    throw new AppError(
      'Unable to extract a valid 11-character YouTube video ID from the URL.',
      400
    );
  }

  return `https://www.youtube.com/embed/${videoId}`;
}

function normalizePdfUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null) {
    return null;
  }

  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return null;
  }

  // Block dangerous schemes upfront before URL parsing
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    throw new AppError('Unsafe document URL protocol is not allowed.', 400);
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError('Invalid PDF/document URL format.', 400);
  }

  if (parsed.protocol !== 'https:') {
    throw new AppError('PDF/document URL must be a valid https:// URL.', 400);
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch && DRIVE_ID_REGEX.test(fileMatch[1])) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }

    const queryId = parsed.searchParams.get('id');
    if (queryId && DRIVE_ID_REGEX.test(queryId) && ['/open', '/uc'].includes(parsed.pathname)) {
      return `https://drive.google.com/file/d/${queryId}/preview`;
    }
  }

  return parsed.toString();
}

module.exports = {
  normalizeYouTubeUrl,
  normalizePdfUrl,
};
