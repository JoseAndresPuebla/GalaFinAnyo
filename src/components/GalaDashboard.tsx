import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  Edit3,
  Play,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { Gala } from '../types/gala';
import { validateGala } from '../lib/storage';
import {
  BUTTON_TAP,
  EASE_OUT,
  POPOVER_VARIANTS,
  STAGGER_ROW,
} from '../lib/motion';

interface GalaDashboardProps {
  galas: Gala[];
  onCreateGala: () => void;
  onLoadSample: () => void;
  onEditGala: (id: string) => void;
  onPresentGala: (id: string) => void;
  onDuplicateGala: (id: string) => void;
  onDeleteGala: (id: string) => void;
}

export const GalaDashboard: React.FC<GalaDashboardProps> = ({
  galas,
  onCreateGala,
  onLoadSample,
  onEditGala,
  onPresentGala,
  onDuplicateGala,
  onDeleteGala,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="min-h-[100svh] pb-16">
      {/* Hero Header */}
      <header className="mx-auto max-w-5xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
        <div className="flex flex-col items-start gap-6">
          {/* Text reveal with second line trailing */}
          <div className="max-w-3xl space-y-3">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EASE_OUT }}
              className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-[var(--ivory-100)] sm:text-5xl md:text-6xl"
            >
              Crea y presenta tu propia{' '}
              <span className="text-gold-gradient">Gala de Premios</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE_OUT }}
              className="max-w-2xl text-base leading-relaxed text-[var(--ivory-300)] sm:text-lg"
            >
              Prepara categorías, menciones honoríficas, hasta 4 nominados con foto y música de YouTube, elige a cada ganador y sube el telón en pantalla completa.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.14, ease: EASE_OUT }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={onCreateGala}
              className="inline-flex items-center gap-2 rounded-xl border border-[rgba(255,241,201,0.55)] px-5 py-3 text-sm font-semibold text-[var(--velvet-950)] shadow-[var(--shadow-gold)] transition-transform"
              style={{
                background:
                  'linear-gradient(135deg, #f6e1a7 0%, #dfb55c 58%, #c69436 100%)',
              }}
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Crear nueva gala</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/85 px-4 py-3 text-sm font-semibold text-[var(--gold-300)] transition-colors hover:bg-[var(--velvet-800)]"
            >
              <span>Cargar gala de ejemplo</span>
            </motion.button>
          </motion.div>
        </div>
      </header>

      {/* Galas Grid */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-5 flex items-center justify-between border-b border-[var(--velvet-border)] pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--gold-400)]">
            Tus Galas Guardadas ({galas.length})
          </h2>
        </div>

        {galas.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="rounded-3xl border border-dashed border-[var(--velvet-border-strong)] bg-[var(--velvet-900)]/55 px-6 py-14 text-center shadow-[var(--shadow-card)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] text-[var(--gold-400)]">
              <Trophy className="h-7 w-7" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[var(--ivory-100)]">
              El escenario está listo
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ivory-300)]">
              Empieza creando tu primera gala desde cero o carga la gala de ejemplo para probar el modo presentación con música y confeti.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={onCreateGala}
                className="inline-flex items-center gap-2 rounded-xl border border-[rgba(255,241,201,0.5)] bg-[var(--gold-400)] px-4 py-2.5 text-sm font-semibold text-[var(--velvet-950)]"
              >
                <Plus className="h-4 w-4" />
                <span>Empezar desde cero</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={onLoadSample}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-4 py-2.5 text-sm font-semibold text-[var(--gold-300)]"
              >
                <span>Probar gala de ejemplo</span>
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {galas.map((gala, idx) => {
              const validation = validateGala(gala);
              const isConfirming = confirmDeleteId === gala.id;

              return (
                <motion.div
                  key={gala.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.34,
                      delay: idx * STAGGER_ROW * 1.5,
                      ease: EASE_OUT,
                    },
                  }}
                >
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/85 p-5 shadow-[var(--shadow-card)] transition-all duration-200 ease-out will-change-transform hover:scale-[1.02] hover:border-[var(--velvet-border-strong)] hover:shadow-[var(--shadow-elevated)]">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate font-display text-2xl font-bold text-[var(--ivory-100)]">
                              {gala.title.trim() || 'Gala sin título'}
                            </h3>
                          </div>

                          <div className="relative flex shrink-0 items-center gap-1.5">
                            <motion.button
                              type="button"
                              whileTap={BUTTON_TAP}
                              onClick={() => onDuplicateGala(gala.id)}
                              title="Duplicar gala"
                              aria-label="Duplicar gala"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-850)] text-[var(--ivory-200)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                            >
                              <Copy className="h-4 w-4" strokeWidth={2.4} />
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={BUTTON_TAP}
                              onClick={() =>
                                setConfirmDeleteId(isConfirming ? null : gala.id)
                              }
                              title="Eliminar gala"
                              aria-label="Eliminar gala"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-850)] text-[var(--ivory-200)] transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={2.4} />
                            </motion.button>

                            {/* Confirmation popover entering from trigger (top right) */}
                            <AnimatePresence>
                              {isConfirming && (
                                <motion.div
                                  variants={POPOVER_VARIANTS}
                                  initial="initial"
                                  animate="animate"
                                  exit="exit"
                                  style={{ transformOrigin: 'top right' }}
                                  className="absolute right-0 top-10 z-20 w-56 rounded-xl border border-[var(--danger-border)] bg-[var(--velvet-950)] p-3 shadow-[var(--shadow-elevated)]"
                                >
                                  <p className="text-xs font-medium text-[var(--ivory-100)]">
                                    ¿Eliminar esta gala permanentemente?
                                  </p>
                                  <div className="mt-2.5 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-lg border border-[var(--velvet-border)] px-2.5 py-1 text-xs font-medium text-[var(--ivory-300)] hover:text-[var(--ivory-100)]"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        onDeleteGala(gala.id);
                                      }}
                                      className="rounded-lg bg-[var(--danger-border)] px-2.5 py-1 text-xs font-semibold text-[var(--velvet-950)]"
                                    >
                                      Eliminar
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        {gala.subtitle && (
                          <p className="mt-1.5 line-clamp-2 text-sm text-[var(--ivory-300)]">
                            {gala.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 border-t border-[var(--velvet-border)] pt-4">
                        <div className="flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={BUTTON_TAP}
                            onClick={() => onEditGala(gala.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-3.5 py-2.5 text-sm font-semibold text-[var(--ivory-100)] transition-colors hover:bg-[var(--velvet-700)]"
                          >
                            <Edit3 className="h-4 w-4" />
                            <span>Editar</span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={BUTTON_TAP}
                            onClick={() => onPresentGala(gala.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors"
                            style={{
                              background: validation.valid
                                ? 'linear-gradient(135deg, #f3dc9a 0%, #dfb55c 62%, #c69436 100%)'
                                : 'var(--velvet-850)',
                              color: validation.valid
                                ? 'var(--velvet-950)'
                                : 'var(--ivory-300)',
                              border: validation.valid
                                ? '1px solid rgba(255,241,201,0.5)'
                                : '1px solid var(--velvet-border)',
                            }}
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>Presentar</span>
                          </motion.button>
                        </div>
                      </div>
                    </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
