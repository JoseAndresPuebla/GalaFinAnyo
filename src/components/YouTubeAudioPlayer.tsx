import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ExternalLink,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  formatSeconds,
  getYouTubeErrorMessage,
  loadYouTubeIframeAPI,
  parseYouTubeUrl,
  type YTPlayerInstance,
} from '../lib/youtube';
import { BUTTON_TAP, EASE_OUT } from '../lib/motion';

export interface ActiveTrack {
  /** Unique key per trigger so replaying the same track restarts cleanly */
  playKey: string;
  label: string;
  youtubeUrl: string;
  startSec?: number;
  durationSec?: number;
}

interface YouTubeAudioPlayerProps {
  track: ActiveTrack | null;
  muted?: boolean;
  onToggleMute?: () => void;
  compact?: boolean;
}

/**
 * Persistent YouTube IFrame audio controller.
 * Keeps a single mounted YT player to preserve browser autoplay permissions across slides,
 * auto-stops after `durationSec`, and exposes Play/Pause/Replay/Mute controls + clear error feedback.
 */
export const YouTubeAudioPlayer: React.FC<YouTubeAudioPlayerProps> = ({
  track,
  muted = false,
  onToggleMute,
  compact = false,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const stopTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const pendingTrackRef = useRef<ActiveTrack | null>(null);

  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(12);

  const clearTimers = () => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  };

  const startCountdown = (dur: number) => {
    clearTimers();
    const startedAt = Date.now();
    setRemainingSec(dur);
    tickTimerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, dur - elapsed);
      setRemainingSec(Math.ceil(left));
      if (left <= 0) {
        clearTimers();
        try {
          playerRef.current?.pauseVideo();
        } catch {
          // ignore
        }
        setStatus('ended');
      }
    }, 200);
  };

  const playTrack = (t: ActiveTrack) => {
    clearTimers();
    setErrorMsg(null);
    const parsed = parseYouTubeUrl(t.youtubeUrl);
    if (!parsed) {
      setStatus('error');
      setErrorMsg('Enlace de YouTube no reconocido.');
      return;
    }

    const start = Math.max(0, t.startSec ?? parsed.startFromUrl ?? 0);
    const dur = Math.min(60, Math.max(3, t.durationSec ?? 12));
    setDurationSec(dur);
    setRemainingSec(dur);

    if (!readyRef.current || !playerRef.current) {
      pendingTrackRef.current = t;
      setStatus('loading');
      return;
    }

    setStatus('loading');
    try {
      if (muted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
        playerRef.current.setVolume(88);
      }
      playerRef.current.loadVideoById({
        videoId: parsed.videoId,
        startSeconds: start,
        endSeconds: start + dur,
      });
    } catch {
      setStatus('error');
      setErrorMsg('No se pudo iniciar la reproducción.');
    }
  };

  // Mount persistent YT player once
  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeAPI().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;

      const inner = document.createElement('div');
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(inner);

      playerRef.current = new window.YT.Player(inner, {
        height: 200,
        width: 200,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            readyRef.current = true;
            if (muted) {
              ev.target.mute();
            } else {
              ev.target.unMute();
              ev.target.setVolume(88);
            }
            if (pendingTrackRef.current) {
              const queued = pendingTrackRef.current;
              pendingTrackRef.current = null;
              playTrack(queued);
            }
          },
          onStateChange: (ev) => {
            if (cancelled || !window.YT) return;
            const st = ev.data;
            if (st === window.YT.PlayerState.PLAYING) {
              setStatus('playing');
              setErrorMsg(null);
              // Start countdown on first PLAYING after loading
              if (tickTimerRef.current === null) {
                startCountdown(durationRef.current);
              }
            } else if (st === window.YT.PlayerState.PAUSED) {
              setStatus((prev) => (prev === 'ended' ? 'ended' : 'paused'));
              clearTimers();
            } else if (st === window.YT.PlayerState.ENDED) {
              clearTimers();
              setRemainingSec(0);
              setStatus('ended');
            }
          },
          onError: (ev) => {
            if (cancelled) return;
            clearTimers();
            setStatus('error');
            setErrorMsg(getYouTubeErrorMessage(ev.data));
          },
        },
      });
    });

    return () => {
      cancelled = true;
      clearTimers();
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
      readyRef.current = false;
    };
  }, []);

  const durationRef = useRef(durationSec);
  useEffect(() => {
    durationRef.current = durationSec;
  }, [durationSec]);

  // Sync mute state
  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      if (muted) playerRef.current.mute();
      else {
        playerRef.current.unMute();
        playerRef.current.setVolume(88);
      }
    } catch {
      // ignore
    }
  }, [muted]);

  // Trigger playback whenever active track changes
  useEffect(() => {
    if (!track) {
      clearTimers();
      pendingTrackRef.current = null;
      setStatus('idle');
      setErrorMsg(null);
      if (readyRef.current && playerRef.current) {
        try {
          playerRef.current.stopVideo();
        } catch {
          // ignore
        }
      }
      return;
    }
    playTrack(track);
  }, [track?.playKey]);

  const handleTogglePlay = () => {
    if (!track || !playerRef.current || !readyRef.current) return;
    if (status === 'playing') {
      playerRef.current.pauseVideo();
    } else if (status === 'ended') {
      playTrack({ ...track, playKey: `${track.playKey}_replay_${Date.now()}` });
    } else {
      playerRef.current.playVideo();
      if (remainingSec > 0) startCountdown(remainingSec);
    }
  };

  const handleReplay = () => {
    if (!track) return;
    playTrack({ ...track, playKey: `${track.playKey}_r_${Date.now()}` });
  };

  const progress =
    durationSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSec / durationSec)) : 0;

  return (
    <>
      {/* Off-screen rendered YT container portaled to document.body so no stacking context or ancestor can ever expose it visually */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={hostRef}
            aria-hidden="true"
            tabIndex={-1}
            style={{
              position: 'fixed',
              left: '-10000px',
              top: '-10000px',
              width: '200px',
              height: '200px',
              overflow: 'hidden',
              opacity: 0.001,
              pointerEvents: 'none',
              clipPath: 'inset(100%)',
              zIndex: -1,
            }}
          />,
          document.body
        )}

      <AnimatePresence>
        {track && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.28, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              y: 6,
              scale: 0.96,
              transition: { duration: 0.2, ease: EASE_OUT },
            }}
            className={`relative overflow-hidden rounded-2xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/92 backdrop-blur-md shadow-[var(--shadow-card)] ${
              compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
            }`}
          >
            <div className="flex items-center gap-3">
              {/* Equalizer / Music icon */}
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-800)]">
                {status === 'playing' && !muted ? (
                  <div className="flex h-4 items-end gap-[3px]" aria-hidden="true">
                    <span className="eq-bar h-full w-[3px] rounded-full bg-[var(--gold-400)]" style={{ animationDelay: '0ms' }} />
                    <span className="eq-bar h-full w-[3px] rounded-full bg-[var(--gold-300)]" style={{ animationDelay: '220ms' }} />
                    <span className="eq-bar h-full w-[3px] rounded-full bg-[var(--gold-500)]" style={{ animationDelay: '410ms' }} />
                  </div>
                ) : status === 'error' ? (
                  <AlertTriangle className="h-4 w-4 text-[var(--danger-text)]" />
                ) : (
                  <Music2 className="h-4 w-4 text-[var(--gold-400)]" />
                )}
              </div>

              {/* Track info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold text-[var(--ivory-100)]">
                    {track.label}
                  </span>
                  {status !== 'error' && (
                    <span className="font-mono-slashed shrink-0 text-xs font-medium text-[var(--gold-400)]">
                      {status === 'loading'
                        ? 'Cargando…'
                        : status === 'ended'
                          ? 'Fin'
                          : formatSeconds(remainingSec)}
                    </span>
                  )}
                </div>

                {status === 'error' && errorMsg ? (
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--danger-text)]">
                    <span>{errorMsg}</span>
                    <a
                      href={track.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline hover:text-[var(--ivory-100)]"
                    >
                      Abrir en YouTube
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--velvet-700)]">
                    <div
                      className="h-full rounded-full bg-[var(--gold-400)] transition-[width] duration-200 ease-linear"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex shrink-0 items-center gap-1">
                {status !== 'error' && (
                  <>
                    <motion.button
                      type="button"
                      whileTap={BUTTON_TAP}
                      onClick={handleTogglePlay}
                      title={status === 'playing' ? 'Pausar música' : 'Reproducir música'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-800)] text-[var(--ivory-100)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                    >
                      {status === 'playing' ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                      )}
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={BUTTON_TAP}
                      onClick={handleReplay}
                      title="Repetir fragmento"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-800)] text-[var(--ivory-200)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </motion.button>
                  </>
                )}
                {onToggleMute && (
                  <motion.button
                    type="button"
                    whileTap={BUTTON_TAP}
                    onClick={onToggleMute}
                    title={muted ? 'Activar sonido (M)' : 'Silenciar (M)'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-800)] text-[var(--ivory-200)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-[var(--danger-text)]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
