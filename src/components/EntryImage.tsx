import React, { useEffect, useRef, useState } from 'react';
import { Award } from 'lucide-react';

interface EntryImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  onErrorStateChange?: (failed: boolean) => void;
}

/**
 * Image with velvet skeleton shimmer & blurred cross-fade reveal.
 * Handles synchronously cached images cleanly via ref check and falls back
 * to an editorial monogram card if empty or broken.
 */
export const EntryImage: React.FC<EntryImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  onErrorStateChange,
}) => {
  const trimmed = src?.trim() ?? '';
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    onErrorStateChange?.(false);

    if (!trimmed) {
      setLoaded(false);
      return;
    }

    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [trimmed]);

  const initials = (fallbackLabel || alt || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  const showFallback = !trimmed || failed;

  return (
    <div
      className={`relative overflow-hidden bg-[var(--velvet-850)] select-none ${className}`}
    >
      {showFallback ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 25%, rgba(112, 41, 63, 0.55) 0%, rgba(52, 18, 30, 0.35) 48%, rgba(28, 8, 14, 0.92) 100%)',
          }}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--velvet-border-strong)] bg-[var(--velvet-800)]/80 text-[var(--gold-400)]">
            {initials ? (
              <span className="font-display text-lg font-semibold tracking-wide">
                {initials}
              </span>
            ) : (
              <Award className="h-5 w-5" />
            )}
          </div>
          {failed && (
            <span className="text-xs font-medium text-[var(--ivory-300)]">
              Sin vista previa
            </span>
          )}
        </div>
      ) : (
        <>
          {/* Skeleton shimmer underneath until loaded */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-300 ${
              loaded ? 'opacity-0' : 'opacity-100'
            }`}
            style={{
              background:
                'linear-gradient(110deg, #250b13 20%, #3a1420 45%, #250b13 70%)',
              backgroundSize: '200% 100%',
              animation: 'shimmerSweep 1.8s ease-in-out infinite',
            }}
          />
          <img
            ref={imgRef}
            src={trimmed}
            alt={alt}
            loading="eager"
            referrerPolicy="no-referrer"
            onLoad={() => {
              setLoaded(true);
              setFailed(false);
              onErrorStateChange?.(false);
            }}
            onError={() => {
              setFailed(true);
              setLoaded(false);
              onErrorStateChange?.(true);
            }}
            className={`h-full w-full object-cover transition-all duration-500 ease-out ${
              loaded ? 'scale-100 opacity-100 blur-0' : 'scale-[1.03] opacity-0 blur-sm'
            }`}
          />
        </>
      )}
    </div>
  );
};
