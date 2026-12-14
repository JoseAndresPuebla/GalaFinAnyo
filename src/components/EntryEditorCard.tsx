import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Clock,
  Image as ImageIcon,
  Music2,
  Play,
  Square,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { EntryItem } from '../types/gala';
import { EntryImage } from './EntryImage';
import { formatSeconds, parseTimeInput, parseYouTubeUrl } from '../lib/youtube';
import { BUTTON_TAP, DURATION_ENTER, DURATION_EXIT, EASE_OUT } from '../lib/motion';

interface EntryEditorCardProps {
  item: EntryItem;
  index: number;
  kind: 'nominee' | 'mention';
  isWinner?: boolean;
  isPlayingPreview?: boolean;
  canMoveToOtherList?: boolean;
  onChange: (updated: EntryItem) => void;
  onDelete: () => void;
  onSelectWinner?: () => void;
  onMoveToOtherList?: () => void;
  onPreviewAudio: (item: EntryItem) => void;
  onStopAudio: () => void;
}

export const EntryEditorCard: React.FC<EntryEditorCardProps> = ({
  item,
  index,
  kind,
  isWinner = false,
  isPlayingPreview = false,
  canMoveToOtherList = false,
  onChange,
  onDelete,
  onSelectWinner,
  onMoveToOtherList,
  onPreviewAudio,
  onStopAudio,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [showAudioFields, setShowAudioFields] = useState(
    Boolean(item.youtubeUrl?.trim())
  );
  const [startText, setStartText] = useState(() =>
    formatSeconds(item.youtubeStartSec ?? 0)
  );

  const parsedYt = parseYouTubeUrl(item.youtubeUrl);
  const hasYtText = Boolean(item.youtubeUrl?.trim());
  const ytInvalid = hasYtText && !parsedYt;

  const handleYouTubeChange = (val: string) => {
    const parsed = parseYouTubeUrl(val);
    const nextStart =
      parsed?.startFromUrl !== undefined
        ? parsed.startFromUrl
        : item.youtubeStartSec ?? 0;

    if (parsed?.startFromUrl !== undefined) {
      setStartText(formatSeconds(parsed.startFromUrl));
    }

    onChange({
      ...item,
      youtubeUrl: val,
      youtubeStartSec: nextStart,
      youtubeDurationSec: item.youtubeDurationSec ?? 12,
    });
  };

  const handleStartBlur = () => {
    const secs = parseTimeInput(startText);
    setStartText(formatSeconds(secs));
    onChange({ ...item, youtubeStartSec: secs });
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { duration: DURATION_ENTER, ease: EASE_OUT },
      }}
      exit={{
        opacity: 0,
        y: -6,
        scale: 0.98,
        transition: { duration: DURATION_EXIT, ease: EASE_OUT },
      }}
      className="group relative rounded-2xl border p-4 transition-colors duration-200"
      style={{
        backgroundColor: isWinner ? 'rgba(54, 19, 30, 0.92)' : 'rgba(34, 11, 19, 0.85)',
        borderColor: isWinner
          ? 'rgba(235, 208, 136, 0.65)'
          : 'var(--velvet-border)',
        boxShadow: isWinner ? 'var(--shadow-gold)' : 'var(--shadow-card)',
      }}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Live image preview */}
        <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-[var(--velvet-border)] sm:h-28 sm:w-28">
          <EntryImage
            src={item.imageUrl}
            alt={item.name || (kind === 'nominee' ? 'Nominado' : 'Mención')}
            fallbackLabel={item.name || `${index + 1}`}
            onErrorStateChange={setImgFailed}
            className="h-full w-full"
          />
          <span className="font-mono-slashed absolute left-2 top-2 rounded-md border border-[var(--velvet-border)] bg-[var(--velvet-950)]/85 px-1.5 py-0.5 text-[11px] font-medium text-[var(--gold-300)] backdrop-blur-sm">
            {String(index + 1).padStart(2, '0')}
          </span>
          {isWinner && (
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.22, delay: 0.05, ease: EASE_OUT }}
              className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--gold-400)] text-[var(--velvet-950)] shadow-md"
              title="Ganador seleccionado"
            >
              <Trophy className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </div>

        {/* Form fields */}
        <div className="min-w-0 flex-1 space-y-3">
          {/* Top row: Name + Winner & actions */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="relative">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => onChange({ ...item, name: e.target.value })}
                  placeholder={
                    kind === 'nominee'
                      ? `Nombre del nominado ${index + 1}`
                      : `Nombre de la mención ${index + 1}`
                  }
                  aria-label="Nombre"
                  className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/90 px-3.5 py-2 pr-8 text-sm font-semibold text-[var(--ivory-100)] placeholder-[var(--ivory-400)] transition-colors focus:border-[var(--gold-400)] focus:outline-none"
                />
                {item.name && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...item, name: '' })}
                    aria-label="Limpiar nombre"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--ivory-400)] transition-colors hover:text-[var(--ivory-100)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <input
                type="text"
                value={item.subtitle ?? ''}
                onChange={(e) => onChange({ ...item, subtitle: e.target.value })}
                placeholder="Subtítulo o detalle corto (opcional, ej. artista o anécdota)"
                aria-label="Subtítulo"
                className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/65 px-3.5 py-1.5 text-sm font-normal text-[var(--ivory-200)] placeholder-[var(--ivory-400)] transition-colors focus:border-[var(--gold-400)] focus:outline-none"
              />
            </div>

            {/* Action buttons */}
            <div className="flex shrink-0 items-center gap-1.5">
              {kind === 'nominee' && onSelectWinner && (
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={onSelectWinner}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: isWinner
                      ? 'var(--gold-400)'
                      : 'var(--velvet-800)',
                    borderColor: isWinner
                      ? 'var(--gold-300)'
                      : 'var(--velvet-border-strong)',
                    color: isWinner ? 'var(--velvet-950)' : 'var(--gold-300)',
                  }}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>{isWinner ? 'Ganador' : 'Elegir ganador'}</span>
                </motion.button>
              )}

              {canMoveToOtherList && onMoveToOtherList && (
                <motion.button
                  type="button"
                  whileTap={BUTTON_TAP}
                  onClick={onMoveToOtherList}
                  title={
                    kind === 'nominee'
                      ? 'Mover a menciones honoríficas'
                      : 'Promover a nominado'
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-800)] text-[var(--ivory-300)] transition-colors hover:border-[var(--velvet-border-strong)] hover:text-[var(--gold-300)]"
                >
                  {kind === 'nominee' ? (
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUpFromLine className="h-3.5 w-3.5" />
                  )}
                </motion.button>
              )}

              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={onDelete}
                title="Eliminar"
                aria-label="Eliminar elemento"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-800)] text-[var(--ivory-300)] transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          </div>

          {/* Image URL input */}
          <div className="space-y-1">
            <div className="relative flex items-center">
              <ImageIcon className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ivory-400)]" />
              <input
                type="url"
                value={item.imageUrl ?? ''}
                onChange={(e) => onChange({ ...item, imageUrl: e.target.value })}
                placeholder="Enlace de foto (URL de internet, opcional)"
                aria-label="Enlace de imagen"
                className="w-full rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-900)]/65 py-1.5 pl-9 pr-8 text-sm text-[var(--ivory-200)] placeholder-[var(--ivory-400)] transition-colors focus:border-[var(--gold-400)] focus:outline-none"
              />
              {item.imageUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ ...item, imageUrl: '' })}
                  aria-label="Limpiar enlace de imagen"
                  className="absolute right-2 rounded-md p-1 text-[var(--ivory-400)] hover:text-[var(--ivory-100)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {imgFailed && item.imageUrl?.trim() && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>No se pudo cargar esa imagen. Comprueba que el enlace acabe en una imagen pública.</span>
              </p>
            )}
          </div>

          {/* YouTube Music Toggle + Fields */}
          <div>
            {!showAudioFields ? (
              <motion.button
                type="button"
                whileTap={BUTTON_TAP}
                onClick={() => setShowAudioFields(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--velvet-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--gold-300)] transition-colors hover:bg-[var(--velvet-800)]"
              >
                <Music2 className="h-3.5 w-3.5" />
                <span>Añadir música de YouTube (opcional)</span>
              </motion.button>
            ) : (
              <AnimatePresence initial={false}>
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{
                    opacity: 1,
                    height: 'auto',
                    transition: { duration: DURATION_ENTER, ease: EASE_OUT },
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    transition: { duration: DURATION_EXIT, ease: EASE_OUT },
                  }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 rounded-xl border border-[var(--velvet-border)] bg-[var(--velvet-950)]/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gold-300)]">
                        <Music2 className="h-3.5 w-3.5" />
                        Fragmento musical de YouTube
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlayingPreview) onStopAudio();
                          onChange({
                            ...item,
                            youtubeUrl: '',
                            youtubeStartSec: 0,
                            youtubeDurationSec: 12,
                          });
                          setStartText('0:00');
                          setShowAudioFields(false);
                        }}
                        className="text-xs font-medium text-[var(--ivory-400)] transition-colors hover:text-[var(--ivory-100)]"
                      >
                        Quitar audio
                      </button>
                    </div>

                    <input
                      type="url"
                      value={item.youtubeUrl ?? ''}
                      onChange={(e) => handleYouTubeChange(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... o youtu.be/..."
                      aria-label="Enlace de YouTube"
                      className="w-full rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-3 py-1.5 text-sm text-[var(--ivory-100)] placeholder-[var(--ivory-400)] focus:border-[var(--gold-400)] focus:outline-none"
                    />

                    {ytInvalid && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Enlace no válido. Pega un enlace de YouTube o YouTube Music.</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ivory-300)]">
                        <Clock className="h-3.5 w-3.5 text-[var(--gold-400)]" />
                        <span>Empieza en</span>
                        <input
                          type="text"
                          value={startText}
                          onChange={(e) => setStartText(e.target.value)}
                          onBlur={handleStartBlur}
                          placeholder="0:00"
                          className="font-mono-slashed w-16 rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-2 py-1 text-center text-xs font-medium text-[var(--ivory-100)] focus:border-[var(--gold-400)] focus:outline-none"
                        />
                      </label>

                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ivory-300)]">
                        <span>Duración</span>
                        <select
                          value={item.youtubeDurationSec ?? 12}
                          onChange={(e) =>
                            onChange({
                              ...item,
                              youtubeDurationSec: Number(e.target.value),
                            })
                          }
                          className="font-mono-slashed rounded-lg border border-[var(--velvet-border)] bg-[var(--velvet-900)] px-2 py-1 text-xs font-medium text-[var(--ivory-100)] focus:border-[var(--gold-400)] focus:outline-none"
                        >
                          {[6, 8, 10, 12, 15, 20, 25, 30].map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}s
                            </option>
                          ))}
                        </select>
                      </label>

                      {parsedYt && (
                        <motion.button
                          type="button"
                          whileTap={BUTTON_TAP}
                          onClick={() =>
                            isPlayingPreview ? onStopAudio() : onPreviewAudio(item)
                          }
                          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                          style={{
                            backgroundColor: isPlayingPreview
                              ? 'rgba(235, 208, 136, 0.18)'
                              : 'var(--velvet-800)',
                            borderColor: 'var(--velvet-border-strong)',
                            color: 'var(--gold-300)',
                          }}
                        >
                          {isPlayingPreview ? (
                            <>
                              <Square className="h-3 w-3 fill-current" />
                              <span>Detener</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 fill-current" />
                              <span>Probar audio</span>
                            </>
                          )}
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
