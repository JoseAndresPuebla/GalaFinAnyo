import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { EASE_OUT } from '../lib/motion';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
}

/**
 * Toast open/close: enters smoothly with ease-out, exits ~25% faster.
 */
export const Toast: React.FC<ToastProps> = ({ toast }) => {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.24, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              y: 8,
              scale: 0.96,
              transition: { duration: 0.17, ease: EASE_OUT },
            }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-medium shadow-[var(--shadow-elevated)] backdrop-blur-md"
            style={{
              backgroundColor:
                toast.tone === 'error'
                  ? 'rgba(54, 13, 24, 0.95)'
                  : 'rgba(35, 11, 19, 0.94)',
              borderColor:
                toast.tone === 'error'
                  ? 'var(--danger-border)'
                  : 'var(--velvet-border-strong)',
              color:
                toast.tone === 'error'
                  ? 'var(--danger-text)'
                  : 'var(--ivory-100)',
            }}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--danger-text)]" />
            ) : toast.tone === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-[var(--gold-400)]" />
            ) : (
              <motion.span
                initial={{ scale: 0.85 }}
                animate={{ scale: [0.85, 1.15, 1] }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="flex items-center"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--gold-400)]" />
              </motion.span>
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
