export interface ParsedYouTube {
  videoId: string;
  startFromUrl?: number;
}

/**
 * Extracts YouTube video ID and optional timestamp from standard, short, music, or embed URLs.
 */
export function parseYouTubeUrl(raw?: string): ParsedYouTube | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Allow pasting bare 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { videoId: trimmed };
  }

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  let videoId: string | null = null;

  if (host === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v');
    } else if (
      url.pathname.startsWith('/embed/') ||
      url.pathname.startsWith('/shorts/') ||
      url.pathname.startsWith('/live/')
    ) {
      videoId = url.pathname.split('/').filter(Boolean)[1] ?? null;
    }
  }

  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return null;
  }

  const tParam = url.searchParams.get('t') ?? url.searchParams.get('start');
  const startFromUrl = tParam ? parseTimestampParam(tParam) : undefined;

  return { videoId, startFromUrl };
}

function parseTimestampParam(val: string): number | undefined {
  if (/^\d+$/.test(val)) return parseInt(val, 10);
  const match = val.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (!match) return undefined;
  const h = parseInt(match[1] ?? '0', 10);
  const m = parseInt(match[2] ?? '0', 10);
  const s = parseInt(match[3] ?? '0', 10);
  const total = h * 3600 + m * 60 + s;
  return total > 0 ? total : undefined;
}

/**
 * Formats seconds as m:ss (e.g., 75 -> "1:15").
 */
export function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Parses user input like "1:15" or "75" into seconds.
 */
export function parseTimeInput(input: string): number {
  const clean = input.trim();
  if (!clean) return 0;
  if (clean.includes(':')) {
    const parts = clean.split(':').map((p) => parseInt(p, 10));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }
  const n = parseInt(clean, 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

// Singleton loader for YouTube IFrame API
declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayerInstance {
  loadVideoById: (args: {
    videoId: string;
    startSeconds?: number;
    endSeconds?: number;
  }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (vol: number) => void;
  getCurrentTime: () => number;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

export function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export function getYouTubeErrorMessage(code: number): string {
  switch (code) {
    case 2:
      return 'El enlace de YouTube no es válido.';
    case 5:
      return 'El navegador no pudo reproducir este vídeo.';
    case 100:
      return 'El vídeo no existe o es privado.';
    case 101:
    case 150:
      return 'El autor bloquea la reproducción fuera de YouTube. Prueba otro vídeo o versión con letra.';
    default:
      return 'No se pudo cargar el audio de YouTube.';
  }
}
