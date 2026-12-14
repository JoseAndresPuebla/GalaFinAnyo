import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Maximize2,
  Minimize2,
  Music2,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Gala } from '../types/gala';
import { buildStageSlides, getNextActionLabel, type StageSlide } from '../lib/stage';
import { parseYouTubeUrl } from '../lib/youtube';
import { EntryImage } from './EntryImage';
import { TiltCard } from './TiltCard';
import { YouTubeAudioPlayer, type ActiveTrack } from './YouTubeAudioPlayer';
import {
  BUTTON_TAP,
  DETAIL_TRAIL,
  DURATION_STAGE_ENTER,
  DURATION_STAGE_EXIT,
  EASE_OUT,
  POPOVER_VARIANTS,
  STAGGER_ROW,
} from '../lib/motion';

interface GalaPresentationProps {
  gala: Gala;
  onExitToEditor: () => void;
  onExitToHome: () => void;
}

function fireGalaConfetti() {
  const palette = ['#f7e4b2', '#dfb55c', '#bc8e35', '#a62c4d', '#fbf4e9'];
  confetti({
    particleCount: 68,
    spread: 74,
    startVelocity: 42,
    origin: { x: 0.5, y: 0.62 },
    colors: palette,
    ticks: 240,
  });

  window.setTimeout(() => {
    confetti({
      particleCount: 38,
      angle: 60,
      spread: 56,
      startVelocity: 44,
      origin: { x: 0.06, y: 0.72 },
      colors: palette,
      ticks: 220,
    });
    confetti({
      particleCount: 38,
      angle: 120,
      spread: 56,
      startVelocity: 44,
      origin: { x: 0.94, y: 0.72 },
      colors: palette,
      ticks: 220,
    });
  }, 190);
}

/** Staggered digits pop-in for category numbers */
const NumberPopIn: React.FC<{ value: string }> = ({ value }) => (
  <span className="font-mono-slashed inline-flex overflow-hidden">
    {value.split('').map((digit, i) => (
      <motion.span
        key={`${value}-${i}`}
        initial={{ y: '100%', opacity: 0 }}
        animate={{
          y: '0%',
          opacity: 1,
          transition: {
            duration: 0.42,
            delay: 0.06 + i * 0.07,
            ease: EASE_OUT,
          },
        }}
        className="inline-block"
      >
        {digit}
      </motion.span>
    ))}
  </span>
);

export const GalaPresentation: React.FC<GalaPresentationProps> = ({
  gala,
  onExitToEditor,
  onExitToHome,
}) => {
  const slides = useMemo(() => buildStageSlides(gala), [gala]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentSlide: StageSlide = slides[slideIndex] ?? slides[0];
  const nextSlide: StageSlide | undefined = slides[slideIndex + 1];
  const isFirst = slideIndex === 0;
  const isLast = slideIndex === slides.length - 1;

  const goNext = useCallback(() => {
    setNavMenuOpen(false);
    setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setNavMenuOpen(false);
    setSlideIndex((i) => Math.max(0, i - 1));
  }, []);

  const jumpToCategory = (catId: string) => {
    const idx = slides.findIndex(
      (s) => s.type === 'category-intro' && s.category.id === catId
    );
    if (idx >= 0) {
      setSlideIndex(idx);
    }
    setNavMenuOpen(false);
  };

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen denial
    }
  }, []);

  useEffect(() => {
    const onFsChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (navMenuOpen) {
          setNavMenuOpen(false);
        } else if (!document.fullscreenElement) {
          onExitToEditor();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, toggleFullscreen, navMenuOpen, onExitToEditor]);

  // Confetti on winner reveal
  useEffect(() => {
    if (currentSlide.type === 'winner-reveal') {
      const id = window.setTimeout(() => fireGalaConfetti(), 220);
      return () => window.clearTimeout(id);
    }
  }, [currentSlide.id, currentSlide.type]);

  // Compute active YouTube track for current slide
  const activeTrack: ActiveTrack | null = useMemo(() => {
    let entry = null;
    if (currentSlide.type === 'mention-reveal') {
      entry = currentSlide.mention;
    } else if (currentSlide.type === 'nominee-reveal') {
      entry = currentSlide.nominee;
    } else if (currentSlide.type === 'winner-reveal') {
      entry = currentSlide.winner;
    }

    if (!entry || !parseYouTubeUrl(entry.youtubeUrl)) return null;

    return {
      playKey: `${currentSlide.id}`,
      label: entry.name,
      youtubeUrl: entry.youtubeUrl!,
      startSec: entry.youtubeStartSec ?? 0,
      durationSec: entry.youtubeDurationSec ?? 12,
    };
  }, [currentSlide]);

  const progressRatio =
    slides.length > 1 ? slideIndex / (slides.length - 1) : 1;

  return (
    <div
      ref={containerRef}
      className="velvet-backdrop velvet-grain relative flex h-[100svh] w-full flex-col overflow-hidden text-[var(--ivory-100)]"
    >
      {/* Top Stage Bar */}
      <header className="relative z-30 flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={BUTTON_TAP}
            onClick={onExitToEditor}
            title="Volver al editor (Esc)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/80 px-3 py-1.5 text-xs font-semibold text-[var(--ivory-200)] backdrop-blur-md transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--ivory-100)]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Salir</span>
          </motion.button>

          {/* Jump to category dropdown (morphs from trigger at scale 0.95) */}
          <div className="relative">
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={() => setNavMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/80 px-3 py-1.5 text-xs font-semibold text-[var(--gold-300)] backdrop-blur-md transition-colors hover:border-[var(--velvet-border-strong)]"
            >
              <span>Índice</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  navMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </motion.button>

            <AnimatePresence>
              {navMenuOpen && (
                <motion.div
                  variants={POPOVER_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  style={{ transformOrigin: 'top left' }}
                  className="absolute left-0 top-10 z-40 max-h-72 w-64 overflow-y-auto rounded-2xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-950)]/96 p-2 shadow-[var(--shadow-elevated)] backdrop-blur-xl"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSlideIndex(0);
                      setNavMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--ivory-200)] hover:bg-[var(--velvet-800)] hover:text-[var(--gold-300)]"
                  >
                    <span>Portada de la Gala</span>
                  </button>

                  <div className="my-1 border-t border-[var(--velvet-border)]" />

                  {gala.categories.map((cat, idx) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => jumpToCategory(cat.id)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--ivory-200)] hover:bg-[var(--velvet-800)] hover:text-[var(--ivory-100)]"
                    >
                      <span className="font-mono-slashed text-[11px] text-[var(--gold-400)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  ))}

                  <div className="my-1 border-t border-[var(--velvet-border)]" />

                  <button
                    type="button"
                    onClick={() => {
                      setSlideIndex(slides.length - 1);
                      setNavMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--gold-300)] hover:bg-[var(--velvet-800)]"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>Palmarés Final</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Progress Indicator */}
        <div className="hidden items-center gap-3 sm:flex">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-[var(--velvet-800)] md:w-48">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[var(--gold-600)] via-[var(--gold-400)] to-[var(--gold-300)]"
              animate={{ width: `${progressRatio * 100}%` }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            />
          </div>
          <span className="font-mono-slashed text-xs font-medium text-[var(--ivory-300)]">
            {String(slideIndex + 1).padStart(2, '0')} /{' '}
            {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        {/* Right Audio & Fullscreen toggles */}
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={BUTTON_TAP}
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/80 text-[var(--ivory-200)] backdrop-blur-md transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[var(--danger-text)]" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={BUTTON_TAP}
            onClick={toggleFullscreen}
            title="Pantalla completa (F)"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/80 text-[var(--ivory-200)] backdrop-blur-md transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </motion.button>
        </div>
      </header>

      {/* Main Stage Viewport: flex-col with my-auto on children so short viewports never clip top */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-clip px-4 py-3 sm:px-8">
        <AnimatePresence mode="wait">
          {/* 1. COVER SLIDE */}
          {currentSlide.type === 'cover' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -12,
                scale: 0.98,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-3xl flex-col items-center text-center"
            >
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.06, ease: EASE_OUT }}
                className="font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl md:text-7xl"
              >
                <span className="text-gold-gradient">{gala.title}</span>
              </motion.h1>

              {gala.subtitle && (
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.18, ease: EASE_OUT }}
                  className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ivory-200)] sm:text-xl"
                >
                  {gala.subtitle}
                </motion.p>
              )}

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.25, ease: EASE_OUT }}
                className="mt-8 flex flex-col items-center gap-4"
              >
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={goNext}
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-[rgba(255,241,201,0.65)] px-7 py-3.5 text-base font-semibold text-[var(--velvet-950)] shadow-[var(--shadow-gold)]"
                  style={{
                    background:
                      'linear-gradient(135deg, #f8e7b7 0%, #dfb55c 55%, #c29135 100%)',
                  }}
                >
                  <span>Comenzar la Gala</span>
                  <ChevronRight className="h-5 w-5" />
                </motion.button>
                <p className="text-xs font-medium text-[var(--ivory-400)]">
                  {gala.categories.length}{' '}
                  {gala.categories.length === 1 ? 'categoría' : 'categorías'} · Pulsa{' '}
                  <kbd className="font-mono-slashed rounded border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-1.5 py-0.5 text-[11px] text-[var(--ivory-200)]">
                    Espacio
                  </kbd>{' '}
                  o{' '}
                  <kbd className="font-mono-slashed rounded border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-1.5 py-0.5 text-[11px] text-[var(--ivory-200)]">
                    →
                  </kbd>{' '}
                  para avanzar
                </p>
              </motion.div>
            </motion.section>
          )}

          {/* 2. CATEGORY INTRO SLIDE */}
          {currentSlide.type === 'category-intro' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -12,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-3xl flex-col items-center text-center"
            >
              <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/85 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gold-300)]">
                <span>Categoría</span>
                <NumberPopIn
                  value={String(currentSlide.categoryIndex + 1).padStart(2, '0')}
                />
                <span className="text-[var(--ivory-400)]">
                  / {String(gala.categories.length).padStart(2, '0')}
                </span>
              </div>

              {/* Masked clip-path reveal for category title */}
              <motion.h2
                initial={{ clipPath: 'inset(0 0 100% 0)', y: 18, opacity: 0 }}
                animate={{
                  clipPath: 'inset(0 0 0% 0)',
                  y: 0,
                  opacity: 1,
                  transition: { duration: 0.56, delay: 0.08, ease: EASE_OUT },
                }}
                className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-[var(--ivory-100)] sm:text-6xl md:text-7xl"
              >
                {currentSlide.category.name}
              </motion.h2>

              {currentSlide.category.description && (
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.46, delay: 0.2, ease: EASE_OUT },
                  }}
                  className="hang-quotes mt-6 max-w-xl font-display text-lg italic leading-relaxed text-[var(--ivory-200)] sm:text-2xl"
                >
                  “{currentSlide.category.description}”
                </motion.p>
              )}

              <motion.div
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  transition: { duration: 0.4, delay: 0.32, ease: EASE_OUT },
                }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-[var(--gold-300)]"
              >
                {currentSlide.category.honorableMentions.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--velvet-border)] bg-[var(--velvet-900)]/75 px-3.5 py-1.5">
                    <Award className="h-3.5 w-3.5 text-[var(--gold-400)]" />
                    {currentSlide.category.honorableMentions.length}{' '}
                    {currentSlide.category.honorableMentions.length === 1
                      ? 'mención honorífica'
                      : 'menciones honoríficas'}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--velvet-border)] bg-[var(--velvet-900)]/75 px-3.5 py-1.5">
                  <Trophy className="h-3.5 w-3.5 text-[var(--gold-400)]" />
                  {currentSlide.category.nominees.length} nominados
                </span>
              </motion.div>
            </motion.section>
          )}

          {/* 3. HONORABLE MENTION REVEAL (1 by 1) */}
          {currentSlide.type === 'mention-reveal' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -12,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center"
            >
              <div className="mb-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ivory-300)]">
                  {currentSlide.category.name}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/85 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gold-300)]">
                  <Award className="h-3.5 w-3.5 text-[var(--gold-400)]" />
                  <span>
                    Mención Honorífica{' '}
                    <span className="font-mono-slashed">
                      {currentSlide.mentionIndex + 1}/
                      {currentSlide.category.honorableMentions.length}
                    </span>
                  </span>
                </div>
              </div>

              <TiltCard
                maxTilt={7}
                glareOpacity={0.2}
                className="w-full max-w-md rounded-3xl"
              >
                <div className="overflow-hidden rounded-3xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)] shadow-[var(--shadow-elevated)]">
                  <div className="relative aspect-[16/11] w-full overflow-hidden">
                    <EntryImage
                      src={currentSlide.mention.imageUrl}
                      alt={currentSlide.mention.name}
                      fallbackLabel={currentSlide.mention.name}
                      className="h-full w-full"
                    />
                    <div className="eased-scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-24" />
                    {parseYouTubeUrl(currentSlide.mention.youtubeUrl) && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          transition: { delay: DETAIL_TRAIL + 0.15, duration: 0.25 },
                        }}
                        className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-950)]/85 px-2.5 py-1 text-[11px] font-semibold text-[var(--gold-300)] backdrop-blur-md"
                      >
                        <Music2 className="h-3 w-3" />
                        <span>Audio</span>
                      </motion.span>
                    )}
                  </div>
                  <div className="p-5 text-center sm:p-6">
                    <h3 className="font-display text-2xl font-bold text-[var(--ivory-100)] sm:text-3xl">
                      {currentSlide.mention.name}
                    </h3>
                    {currentSlide.mention.subtitle && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: { delay: 0.12, duration: 0.35, ease: EASE_OUT },
                        }}
                        className="mt-1.5 text-sm font-medium text-[var(--ivory-300)] sm:text-base"
                      >
                        {currentSlide.mention.subtitle}
                      </motion.p>
                    )}
                  </div>
                </div>
              </TiltCard>

              {/* Progress dots for mentions */}
              {currentSlide.category.honorableMentions.length > 1 && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {currentSlide.category.honorableMentions.map((m, idx) => {
                    const revealed = idx <= currentSlide.mentionIndex;
                    const active = idx === currentSlide.mentionIndex;
                    return (
                      <span
                        key={m.id}
                        className="rounded-full border px-3 py-1 text-xs font-medium transition-all duration-300"
                        style={{
                          borderColor: active
                            ? 'var(--gold-400)'
                            : 'var(--velvet-border)',
                          backgroundColor: active
                            ? 'rgba(235, 208, 136, 0.16)'
                            : 'rgba(28, 8, 14, 0.65)',
                          color: active
                            ? 'var(--gold-300)'
                            : revealed
                              ? 'var(--ivory-200)'
                              : 'var(--ivory-400)',
                          opacity: revealed ? 1 : 0.45,
                        }}
                      >
                        {revealed ? m.name : `Mención ${idx + 1}`}
                      </span>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}

          {/* 4. NOMINEE REVEAL (1 by 1 with suspense) */}
          {currentSlide.type === 'nominee-reveal' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -12,
                scale: 0.98,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center"
            >
              <div className="mb-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ivory-300)]">
                  {currentSlide.category.name}
                </p>
                <div className="mt-1.5 inline-flex items-center rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/85 px-4 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gold-300)]">
                  <span>
                    Nominado{' '}
                    <span className="font-mono-slashed">
                      {currentSlide.nomineeIndex + 1}/
                      {currentSlide.category.nominees.length}
                    </span>
                  </span>
                </div>
              </div>

              <TiltCard
                maxTilt={8}
                glareOpacity={0.24}
                className="w-full max-w-lg rounded-3xl"
              >
                <div className="overflow-hidden rounded-3xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)] shadow-[var(--shadow-elevated)]">
                  <div className="relative aspect-[16/9] max-h-[38svh] w-full overflow-hidden">
                    <EntryImage
                      src={currentSlide.nominee.imageUrl}
                      alt={currentSlide.nominee.name}
                      fallbackLabel={currentSlide.nominee.name}
                      className="h-full w-full"
                    />
                    <div className="eased-scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-28" />
                    <span className="font-mono-slashed absolute left-4 top-4 rounded-lg border border-[var(--velvet-border-strong)] bg-[var(--velvet-950)]/85 px-2.5 py-1 text-xs font-semibold text-[var(--gold-300)] backdrop-blur-md">
                      #{String(currentSlide.nomineeIndex + 1).padStart(2, '0')}
                    </span>
                    {parseYouTubeUrl(currentSlide.nominee.youtubeUrl) && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          transition: { delay: DETAIL_TRAIL + 0.15, duration: 0.25 },
                        }}
                        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-950)]/85 px-2.5 py-1 text-[11px] font-semibold text-[var(--gold-300)] backdrop-blur-md"
                      >
                        <Music2 className="h-3 w-3" />
                        <span>Audio</span>
                      </motion.span>
                    )}
                  </div>

                  <div className="p-6 text-center">
                    <h3 className="font-display text-3xl font-bold leading-tight text-[var(--ivory-100)] sm:text-4xl">
                      {currentSlide.nominee.name}
                    </h3>
                    {currentSlide.nominee.subtitle && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: { delay: 0.12, duration: 0.35, ease: EASE_OUT },
                        }}
                        className="mt-2 text-sm font-medium text-[var(--ivory-300)] sm:text-base"
                      >
                        {currentSlide.nominee.subtitle}
                      </motion.p>
                    )}
                  </div>
                </div>
              </TiltCard>

              {/* Revealed nominees lineup pills */}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {currentSlide.category.nominees.map((nom, idx) => {
                  const revealed = idx <= currentSlide.nomineeIndex;
                  const active = idx === currentSlide.nomineeIndex;
                  return (
                    <span
                      key={nom.id}
                      className="rounded-full border px-3 py-1 text-xs font-medium transition-all duration-300"
                      style={{
                        borderColor: active
                          ? 'var(--gold-400)'
                          : 'var(--velvet-border)',
                        backgroundColor: active
                          ? 'rgba(235, 208, 136, 0.16)'
                          : 'rgba(28, 8, 14, 0.65)',
                        color: active
                          ? 'var(--gold-300)'
                          : revealed
                            ? 'var(--ivory-200)'
                            : 'var(--ivory-400)',
                        opacity: revealed ? 1 : 0.4,
                      }}
                    >
                      {revealed ? nom.name : `Nominado ${idx + 1}`}
                    </span>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* 5. ALL NOMINEES SUSPENSE SLIDE */}
          {currentSlide.type === 'suspense' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                scale: 0.97,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center"
            >
              <div className="mb-6 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gold-400)]">
                  {currentSlide.category.name}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold text-[var(--ivory-100)] sm:text-5xl">
                  ¿Y el ganador es...?
                </h2>
              </div>

              <div
                className={`grid w-full gap-4 ${
                  currentSlide.category.nominees.length === 2
                    ? 'max-w-2xl grid-cols-1 sm:grid-cols-2'
                    : currentSlide.category.nominees.length === 3
                      ? 'max-w-4xl grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {currentSlide.category.nominees.map((nom, idx) => (
                  <motion.div
                    key={nom.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: 0.36,
                        delay: idx * 0.06,
                        ease: EASE_OUT,
                      },
                    }}
                  >
                    <TiltCard
                      maxTilt={6}
                      glareOpacity={0.18}
                      className="h-full rounded-2xl"
                    >
                      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/90 shadow-[var(--shadow-card)]">
                        <div className="relative aspect-[4/3] w-full overflow-hidden">
                          <EntryImage
                            src={nom.imageUrl}
                            alt={nom.name}
                            fallbackLabel={nom.name}
                            className="h-full w-full"
                          />
                          <div className="eased-scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-16" />
                        </div>
                        <div className="flex flex-1 flex-col justify-center p-3.5 text-center">
                          <h3 className="font-display text-lg font-bold leading-snug text-[var(--ivory-100)]">
                            {nom.name}
                          </h3>
                          {nom.subtitle && (
                            <p className="mt-1 line-clamp-2 text-xs font-medium text-[var(--ivory-300)]">
                              {nom.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  </motion.div>
                ))}
              </div>

              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={goNext}
                initial={{ opacity: 0, y: 10 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { delay: 0.25, duration: 0.36, ease: EASE_OUT },
                }}
                className="mt-7 inline-flex items-center gap-2.5 rounded-2xl border border-[rgba(255,241,201,0.65)] px-7 py-3.5 text-base font-semibold text-[var(--velvet-950)] shadow-[var(--shadow-gold)]"
                style={{
                  background:
                    'linear-gradient(135deg, #f8e7b7 0%, #dfb55c 55%, #c29135 100%)',
                }}
              >
                <Trophy className="h-5 w-5" />
                <span>Abrir el sobre · Revelar Ganador</span>
              </motion.button>
            </motion.section>
          )}

          {/* 6. WINNER REVEAL SLIDE */}
          {currentSlide.type === 'winner-reveal' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{
                opacity: 1,
                scale: 1,
                transition: { duration: 0.54, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -12,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-3xl flex-col items-center text-center"
            >
              <motion.p
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                className="mb-4 font-display text-lg font-semibold tracking-wide text-[var(--gold-300)] sm:text-2xl"
              >
                {currentSlide.category.name}
              </motion.p>

              <TiltCard
                maxTilt={9}
                glareOpacity={0.28}
                className="w-full max-w-lg rounded-3xl"
              >
                <motion.div
                  initial={{ clipPath: 'inset(10% 0% 10% 0% round 24px)' }}
                  animate={{
                    clipPath: 'inset(0% 0% 0% 0% round 24px)',
                    transition: { duration: 0.55, ease: EASE_OUT },
                  }}
                  className="winner-edge-glow overflow-hidden rounded-3xl bg-[var(--velvet-900)] shadow-[var(--shadow-gold)]"
                >
                  <div className="relative aspect-[16/9] max-h-[38svh] w-full overflow-hidden">
                    <EntryImage
                      src={currentSlide.winner.imageUrl}
                      alt={currentSlide.winner.name}
                      fallbackLabel={currentSlide.winner.name}
                      className="h-full w-full"
                    />
                    <div className="eased-scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-32" />
                  </div>

                  <div className="p-6 sm:p-7">
                    <h2 className="shimmer-gold font-display text-3xl font-extrabold leading-tight sm:text-5xl">
                      {currentSlide.winner.name}
                    </h2>
                    {currentSlide.winner.subtitle && (
                      <motion.p
                        initial={{ opacity: 0, y: 8 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: { delay: 0.2, duration: 0.4, ease: EASE_OUT },
                        }}
                        className="mt-2.5 text-sm font-medium text-[var(--ivory-200)] sm:text-lg"
                      >
                        {currentSlide.winner.subtitle}
                      </motion.p>
                    )}
                  </div>
                </motion.div>
              </TiltCard>
            </motion.section>
          )}

          {/* 7. FINAL SUMMARY / PALMARÉS SLIDE */}
          {currentSlide.type === 'summary' && (
            <motion.section
              key={currentSlide.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: DURATION_STAGE_ENTER, ease: EASE_OUT },
              }}
              exit={{
                opacity: 0,
                y: -10,
                transition: { duration: DURATION_STAGE_EXIT, ease: EASE_OUT },
              }}
              className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center py-2"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/85 px-4 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gold-300)]">
                <Crown className="h-3.5 w-3.5 text-[var(--gold-400)]" />
                Palmarés Oficial
              </span>
              <h2 className="mt-3 text-center font-display text-3xl font-bold sm:text-5xl">
                <span className="text-gold-gradient">{gala.title}</span>
              </h2>

              <div className="mt-6 grid w-full min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {gala.categories.map((cat, idx) => {
                  const winner =
                    cat.nominees.find((n) => n.id === cat.winnerId) ??
                    cat.nominees[0];
                  return (
                    <motion.div
                      key={cat.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: 0.34,
                          delay: idx * STAGGER_ROW * 1.6,
                          ease: EASE_OUT,
                        },
                      }}
                      className="flex min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/88 p-3.5 shadow-[var(--shadow-card)]"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--velvet-border)]">
                        <EntryImage
                          src={winner?.imageUrl}
                          alt={winner?.name ?? cat.name}
                          fallbackLabel={winner?.name ?? cat.name}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--gold-400)]">
                          {cat.name}
                        </p>
                        <p className="mt-0.5 truncate font-display text-lg font-bold text-[var(--ivory-100)]">
                          {winner?.name ?? '—'}
                        </p>
                        {winner?.subtitle && (
                          <p className="truncate text-xs text-[var(--ivory-300)]">
                            {winner.subtitle}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={() => setSlideIndex(0)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-4 py-2.5 text-sm font-semibold text-[var(--gold-300)] hover:bg-[var(--velvet-700)]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Repetir Gala</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={onExitToEditor}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-4 py-2.5 text-sm font-semibold text-[var(--ivory-100)] hover:border-[var(--velvet-border-strong)]"
                >
                  <span>Volver al editor</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={onExitToHome}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--gold-400)] px-4 py-2.5 text-sm font-semibold text-[var(--velvet-950)]"
                >
                  <span>Ir a Mis Galas</span>
                </motion.button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Controls + Active YouTube Audio Pill */}
      <footer className="relative z-30 flex flex-col items-center gap-3 px-4 pb-4 pt-2 sm:flex-row sm:justify-between sm:px-6">
        <div className="w-full max-w-sm sm:w-80">
          <YouTubeAudioPlayer
            track={activeTrack}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            compact
          />
        </div>

        <div className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={BUTTON_TAP}
            disabled={isFirst}
            onClick={goPrev}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/85 px-3.5 py-2.5 text-xs font-semibold text-[var(--ivory-200)] backdrop-blur-md transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--ivory-100)] disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </motion.button>

          {!isLast && (
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={goNext}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(255,241,201,0.5)] px-4 py-2.5 text-xs font-semibold text-[var(--velvet-950)] shadow-[var(--shadow-gold)]"
              style={{
                background:
                  'linear-gradient(135deg, #f6e1a7 0%, #dfb55c 62%, #c69436 100%)',
              }}
            >
              <span>{getNextActionLabel(currentSlide, nextSlide)}</span>
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          )}
        </div>
      </footer>
    </div>
  );
};
