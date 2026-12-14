import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Check,
  Play,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { Category, EntryItem, Gala } from '../types/gala';
import {
  createEmptyCategory,
  createEmptyEntry,
  validateGala,
} from '../lib/storage';
import { EntryEditorCard } from './EntryEditorCard';
import { YouTubeAudioPlayer, type ActiveTrack } from './YouTubeAudioPlayer';
import {
  BUTTON_TAP,
  DURATION_ENTER,
  DURATION_EXIT,
  EASE_IN_OUT,
  EASE_OUT,
  ERROR_SHAKE,
  STAGGER_ROW,
} from '../lib/motion';

interface GalaEditorProps {
  gala: Gala;
  onUpdateGala: (updated: Gala) => void;
  onBack: () => void;
  onPresent: () => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const GalaEditor: React.FC<GalaEditorProps> = ({
  gala,
  onUpdateGala,
  onBack,
  onPresent,
  onNotify,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string>(
    () => gala.categories[0]?.id ?? ''
  );
  const [shakeCount, setShakeCount] = useState(0);
  const [justSaved, setJustSaved] = useState(false);
  const [previewTrack, setPreviewTrack] = useState<ActiveTrack | null>(null);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  // Keep selected category valid if deleted
  useEffect(() => {
    if (
      gala.categories.length > 0 &&
      !gala.categories.some((c) => c.id === selectedCatId)
    ) {
      setSelectedCatId(gala.categories[0].id);
    }
  }, [gala.categories, selectedCatId]);

  // Brief saved pulse feedback when gala changes
  useEffect(() => {
    setJustSaved(true);
    const id = window.setTimeout(() => setJustSaved(false), 1400);
    return () => window.clearTimeout(id);
  }, [gala.updatedAt]);

  const activeCategory =
    gala.categories.find((c) => c.id === selectedCatId) ?? gala.categories[0];

  const validation = validateGala(gala);

  const commit = (partial: Partial<Gala>) => {
    onUpdateGala({
      ...gala,
      ...partial,
      updatedAt: Date.now(),
    });
  };

  const updateCategory = (catId: string, updater: (c: Category) => Category) => {
    commit({
      categories: gala.categories.map((c) => (c.id === catId ? updater(c) : c)),
    });
  };

  const handleAddCategory = () => {
    const next = createEmptyCategory(gala.categories.length);
    commit({ categories: [...gala.categories, next] });
    setSelectedCatId(next.id);
    onNotify('Categoría añadida', 'success');
  };

  const handleDeleteCategory = (catId: string) => {
    if (gala.categories.length <= 1) {
      onNotify('La gala necesita al menos una categoría.', 'error');
      return;
    }
    const idx = gala.categories.findIndex((c) => c.id === catId);
    const nextCats = gala.categories.filter((c) => c.id !== catId);
    commit({ categories: nextCats });
    if (selectedCatId === catId) {
      setSelectedCatId(nextCats[Math.max(0, idx - 1)]?.id ?? '');
    }
    onNotify('Categoría eliminada', 'info');
  };

  const handleMoveCategory = (catId: string, dir: -1 | 1) => {
    const idx = gala.categories.findIndex((c) => c.id === catId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= gala.categories.length) return;
    const copy = [...gala.categories];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commit({ categories: copy });
  };

  const handleAddNominee = (cat: Category) => {
    if (cat.nominees.length >= 4) {
      onNotify(
        'Máximo 4 nominados por categoría. Añade los extra como mención honorífica.',
        'info'
      );
      return;
    }
    const entry = createEmptyEntry();
    updateCategory(cat.id, (c) => ({
      ...c,
      nominees: [...c.nominees, entry],
    }));
  };

  const handleAddMention = (cat: Category) => {
    const entry = createEmptyEntry();
    updateCategory(cat.id, (c) => ({
      ...c,
      honorableMentions: [...c.honorableMentions, entry],
    }));
  };

  const handleDeleteNominee = (cat: Category, entryId: string) => {
    if (previewItemId === entryId) {
      setPreviewTrack(null);
      setPreviewItemId(null);
    }
    updateCategory(cat.id, (c) => ({
      ...c,
      nominees: c.nominees.filter((n) => n.id !== entryId),
      winnerId: c.winnerId === entryId ? null : c.winnerId,
    }));
  };

  const handleDeleteMention = (cat: Category, entryId: string) => {
    if (previewItemId === entryId) {
      setPreviewTrack(null);
      setPreviewItemId(null);
    }
    updateCategory(cat.id, (c) => ({
      ...c,
      honorableMentions: c.honorableMentions.filter((m) => m.id !== entryId),
    }));
  };

  const handleDemoteNominee = (cat: Category, item: EntryItem) => {
    updateCategory(cat.id, (c) => ({
      ...c,
      nominees: c.nominees.filter((n) => n.id !== item.id),
      winnerId: c.winnerId === item.id ? null : c.winnerId,
      honorableMentions: [...c.honorableMentions, item],
    }));
    onNotify('Movido a menciones honoríficas', 'info');
  };

  const handlePromoteMention = (cat: Category, item: EntryItem) => {
    if (cat.nominees.length >= 4) {
      onNotify('Ya hay 4 nominados en esta categoría.', 'error');
      return;
    }
    updateCategory(cat.id, (c) => ({
      ...c,
      honorableMentions: c.honorableMentions.filter((m) => m.id !== item.id),
      nominees: [...c.nominees, item],
    }));
    onNotify('Promovido a nominado', 'success');
  };

  const handlePreviewAudio = (item: EntryItem) => {
    if (!item.youtubeUrl?.trim()) return;
    setPreviewItemId(item.id);
    setPreviewTrack({
      playKey: `${item.id}_${Date.now()}`,
      label: item.name.trim() || 'Vista previa de audio',
      youtubeUrl: item.youtubeUrl,
      startSec: item.youtubeStartSec ?? 0,
      durationSec: item.youtubeDurationSec ?? 12,
    });
  };

  const handleStopAudio = () => {
    setPreviewTrack(null);
    setPreviewItemId(null);
  };

  const handleAttemptPresent = () => {
    if (!validation.valid) {
      setShakeCount((c) => c + 1);
      const firstBadCatId = Object.keys(validation.categoryIssues)[0];
      if (firstBadCatId) {
        setSelectedCatId(firstBadCatId);
      }
      const firstError =
        validation.galaErrors[0] ??
        (firstBadCatId ? validation.categoryIssues[firstBadCatId][0] : 'Revisa los campos pendientes.');
      onNotify(firstError, 'error');
      return;
    }
    handleStopAudio();
    onPresent();
  };

  const readyCount = gala.categories.filter(
    (c) => !validation.categoryIssues[c.id]
  ).length;

  return (
    <div className="min-h-[100svh] pb-28">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--velvet-border)] bg-[var(--velvet-950)]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={() => {
                handleStopAudio();
                onBack();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-3 py-2 text-sm font-medium text-[var(--ivory-200)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--ivory-100)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Mis Galas</span>
            </motion.button>

            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-[var(--ivory-100)] sm:text-lg">
                {gala.title.trim() || 'Gala sin título'}
              </p>
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--ivory-300)]">
                <span className="font-mono-slashed">
                  {readyCount}/{gala.categories.length} listas
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[var(--gold-400)]">
                  <motion.span
                    key={justSaved ? 'pulse' : 'idle'}
                    animate={justSaved ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </motion.span>
                  Guardado local
                </span>
              </div>
            </div>
          </div>

          <motion.div
            key={shakeCount}
            animate={shakeCount > 0 ? ERROR_SHAKE : undefined}
          >
            <motion.button
              type="button"
              whileTap={BUTTON_TAP}
              onClick={handleAttemptPresent}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-[var(--shadow-gold)] transition-all"
              style={{
                background: validation.valid
                  ? 'linear-gradient(135deg, #f3dc9a 0%, #dfb55c 60%, #c89639 100%)'
                  : 'var(--velvet-800)',
                color: validation.valid
                  ? 'var(--velvet-950)'
                  : 'var(--ivory-200)',
                border: validation.valid
                  ? '1px solid rgba(255, 241, 201, 0.6)'
                  : '1px solid var(--velvet-border-strong)',
              }}
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Presentar Gala</span>
            </motion.button>
          </motion.div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Gala Cover / Metadata Card */}
        <section className="mb-6 rounded-2xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/75 p-5 shadow-[var(--shadow-card)]">
          <div className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--gold-400)]">
            <span>Portada de la Gala</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-medium text-[var(--ivory-300)]">
                Título de la gala
              </label>
              <input
                type="text"
                value={gala.title}
                onChange={(e) => commit({ title: e.target.value })}
                placeholder="Ej. Gala de Fin de Año"
                className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/80 px-3.5 py-2 font-display text-base font-semibold text-[var(--ivory-100)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-medium text-[var(--ivory-300)]">
                Subtítulo o dedicatoria (opcional)
              </label>
              <input
                type="text"
                value={gala.subtitle ?? ''}
                onChange={(e) => commit({ subtitle: e.target.value })}
                placeholder="Ej. Noche de premios entre amigos"
                className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/80 px-3.5 py-2 text-sm text-[var(--ivory-100)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--ivory-300)]">
                Año / Edición
              </label>
              <input
                type="text"
                value={gala.year ?? ''}
                onChange={(e) => commit({ year: e.target.value })}
                placeholder="2026"
                className="font-mono-slashed w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/80 px-3.5 py-2 text-sm font-medium text-[var(--gold-300)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Two-column Categories + Editor */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Categories Sidebar */}
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/75 p-4 shadow-[var(--shadow-card)] lg:sticky lg:top-20">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--gold-400)]">
                  Categorías ({gala.categories.length})
                </h2>
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={handleAddCategory}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-2.5 py-1.5 text-xs font-semibold text-[var(--gold-300)] transition-colors hover:bg-[var(--velvet-700)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Añadir</span>
                </motion.button>
              </div>

              <div className="space-y-1">
                {gala.categories.map((cat, idx) => {
                  const isActive = cat.id === activeCategory?.id;
                  const catIssues = validation.categoryIssues[cat.id];
                  const isReady = !catIssues;

                  return (
                    <motion.div
                      key={cat.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: 0.22,
                          delay: idx * STAGGER_ROW,
                          ease: EASE_OUT,
                        },
                      }}
                      className="relative"
                    >
                      {/* Highlight sticks out past text alignment edge with shared layoutId */}
                      {isActive && (
                        <motion.div
                          layoutId="active-category-pill"
                          transition={{ duration: 0.26, ease: EASE_IN_OUT }}
                          className="pointer-events-none absolute -inset-x-2 inset-y-0 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)]/95"
                        />
                      )}

                      <div className="relative flex items-center gap-2 py-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCatId(cat.id)}
                          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                        >
                          <span className="font-mono-slashed mt-0.5 text-xs font-medium text-[var(--gold-400)]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-semibold ${
                                isActive
                                  ? 'text-[var(--ivory-100)]'
                                  : 'text-[var(--ivory-200)]'
                              }`}
                            >
                              {cat.name.trim() || 'Categoría sin nombre'}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs font-medium text-[var(--ivory-400)]">
                              <span className="font-mono-slashed">
                                {cat.nominees.length}/4 nom.
                              </span>
                              {cat.honorableMentions.length > 0 && (
                                <span className="font-mono-slashed">
                                  · {cat.honorableMentions.length} menc.
                                </span>
                              )}
                            </div>
                          </div>
                          <span
                            className="mt-0.5 shrink-0"
                            title={
                              isReady
                                ? 'Categoría lista para presentar'
                                : catIssues.join(' ')
                            }
                          >
                            {isReady ? (
                              <Trophy className="h-4 w-4 text-[var(--gold-400)]" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-[var(--danger-text)]" />
                            )}
                          </span>
                        </button>

                        {/* Reorder / delete compact controls */}
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveCategory(cat.id, -1)}
                            title="Subir categoría"
                            aria-label="Subir categoría"
                            className="rounded-md p-1 text-[var(--ivory-200)] transition-colors hover:bg-[var(--velvet-700)]/60 hover:text-[var(--gold-300)] disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-[var(--ivory-200)]"
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === gala.categories.length - 1}
                            onClick={() => handleMoveCategory(cat.id, 1)}
                            title="Bajar categoría"
                            aria-label="Bajar categoría"
                            className="rounded-md p-1 text-[var(--ivory-200)] transition-colors hover:bg-[var(--velvet-700)]/60 hover:text-[var(--gold-300)] disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-[var(--ivory-200)]"
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={2.2} />
                          </button>
                          {gala.categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat.id)}
                              title="Eliminar categoría"
                              aria-label="Eliminar categoría"
                              className="rounded-md p-1 text-[var(--ivory-200)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={2.2} />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Active Category Workspace */}
          <section className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {activeCategory && (
                <motion.div
                  key={activeCategory.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: DURATION_ENTER, ease: EASE_OUT },
                  }}
                  exit={{
                    opacity: 0,
                    y: -6,
                    transition: { duration: DURATION_EXIT, ease: EASE_OUT },
                  }}
                  className="space-y-6"
                >
                  {/* Category header fields */}
                  <div className="rounded-2xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/75 p-5 shadow-[var(--shadow-card)]">
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--gold-400)]">
                          Nombre de la categoría
                        </label>
                        <input
                          type="text"
                          value={activeCategory.name}
                          onChange={(e) =>
                            updateCategory(activeCategory.id, (c) => ({
                              ...c,
                              name: e.target.value,
                            }))
                          }
                          placeholder="Ej. Canción del Año, Mejor Película..."
                          className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/85 px-4 py-2.5 font-display text-xl font-semibold text-[var(--ivory-100)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--ivory-300)]">
                          Frase de presentación (opcional)
                        </label>
                        <input
                          type="text"
                          value={activeCategory.description ?? ''}
                          onChange={(e) =>
                            updateCategory(activeCategory.id, (c) => ({
                              ...c,
                              description: e.target.value,
                            }))
                          }
                          placeholder="Una frase breve para introducir el premio en pantalla"
                          className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/65 px-4 py-2 text-sm text-[var(--ivory-200)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nominees Section (2 to 4 + Winner Selection) */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--ivory-100)]">
                          <Trophy className="h-4 w-4 text-[var(--gold-400)]" />
                          <span>Nominados y Ganador</span>
                          <span className="font-mono-slashed rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-2.5 py-0.5 text-xs font-medium text-[var(--gold-300)]">
                            {activeCategory.nominees.length} / 4
                          </span>
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-[var(--ivory-300)]">
                          Añade entre 2 y 4 nominados y marca quién gana. En la gala se mostrarán uno a uno antes de revelar al ganador.
                        </p>
                      </div>

                      {activeCategory.nominees.length < 4 ? (
                        <motion.button
                          type="button"
                          whileTap={BUTTON_TAP}
                          onClick={() => handleAddNominee(activeCategory)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)] px-3.5 py-2 text-xs font-semibold text-[var(--gold-300)] transition-colors hover:bg-[var(--velvet-700)]"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Añadir nominado</span>
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={BUTTON_TAP}
                          onClick={() => handleAddMention(activeCategory)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[var(--velvet-border-strong)] bg-[var(--velvet-900)] px-3.5 py-2 text-xs font-semibold text-[var(--gold-300)] transition-colors hover:bg-[var(--velvet-800)]"
                        >
                          <Award className="h-4 w-4" />
                          <span>Máx. 4 nominados · Añadir mención</span>
                        </motion.button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <AnimatePresence initial={false}>
                        {activeCategory.nominees.map((nom, idx) => (
                          <EntryEditorCard
                            key={nom.id}
                            item={nom}
                            index={idx}
                            kind="nominee"
                            isWinner={activeCategory.winnerId === nom.id}
                            isPlayingPreview={previewItemId === nom.id}
                            canMoveToOtherList={activeCategory.nominees.length > 2}
                            onChange={(updated) =>
                              updateCategory(activeCategory.id, (c) => ({
                                ...c,
                                nominees: c.nominees.map((n) =>
                                  n.id === nom.id ? updated : n
                                ),
                              }))
                            }
                            onDelete={() =>
                              handleDeleteNominee(activeCategory, nom.id)
                            }
                            onSelectWinner={() =>
                              updateCategory(activeCategory.id, (c) => ({
                                ...c,
                                winnerId: nom.id,
                              }))
                            }
                            onMoveToOtherList={() =>
                              handleDemoteNominee(activeCategory, nom)
                            }
                            onPreviewAudio={handlePreviewAudio}
                            onStopAudio={handleStopAudio}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Honorable Mentions Section */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--ivory-100)]">
                          <Award className="h-4 w-4 text-[var(--gold-400)]" />
                          <span>Menciones Honoríficas</span>
                          <span className="font-mono-slashed rounded-full border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-2.5 py-0.5 text-xs font-medium text-[var(--ivory-300)]">
                            {activeCategory.honorableMentions.length}
                          </span>
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-[var(--ivory-300)]">
                          Opcional. Se mostrarán antes de los nominados para destacar candidatos extra con foto y música opcional.
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={BUTTON_TAP}
                        onClick={() => handleAddMention(activeCategory)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-3.5 py-2 text-xs font-semibold text-[var(--ivory-200)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Añadir mención</span>
                      </motion.button>
                    </div>

                    {activeCategory.honorableMentions.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[var(--velvet-border)] bg-[var(--velvet-900)]/40 px-5 py-6 text-center">
                        <p className="text-sm font-medium text-[var(--ivory-300)]">
                          Sin menciones honoríficas en esta categoría.
                        </p>
                        <p className="mt-1 text-xs text-[var(--ivory-400)]">
                          Si tienes más de 4 candidatos o quieres un guiño especial, añádelos aquí.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <AnimatePresence initial={false}>
                          {activeCategory.honorableMentions.map((m, idx) => (
                            <EntryEditorCard
                              key={m.id}
                              item={m}
                              index={idx}
                              kind="mention"
                              isPlayingPreview={previewItemId === m.id}
                              canMoveToOtherList={
                                activeCategory.nominees.length < 4
                              }
                              onChange={(updated) =>
                                updateCategory(activeCategory.id, (c) => ({
                                  ...c,
                                  honorableMentions: c.honorableMentions.map(
                                    (item) => (item.id === m.id ? updated : item)
                                  ),
                                }))
                              }
                              onDelete={() =>
                                handleDeleteMention(activeCategory, m.id)
                              }
                              onMoveToOtherList={() =>
                                handlePromoteMention(activeCategory, m)
                              }
                              onPreviewAudio={handlePreviewAudio}
                              onStopAudio={handleStopAudio}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>

      {/* Floating Audio Preview Player inside Editor */}
      {previewTrack && (
        <div className="fixed bottom-5 right-5 z-40 w-[min(360px,calc(100vw-2.5rem))]">
          <div className="relative">
            <YouTubeAudioPlayer
              track={previewTrack}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              compact
            />
            <button
              type="button"
              onClick={handleStopAudio}
              aria-label="Cerrar vista previa de audio"
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-950)] text-[var(--ivory-200)] hover:text-[var(--gold-300)]"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
