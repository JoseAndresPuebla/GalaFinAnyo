import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Gala } from './types/gala';
import {
  createEmptyGala,
  createId,
  createSampleGala,
  loadGalas,
  saveGalas,
  validateGala,
} from './lib/storage';
import { GalaDashboard } from './components/GalaDashboard';
import { GalaEditor } from './components/GalaEditor';
import { GalaPresentation } from './components/GalaPresentation';
import { Toast, type ToastMessage } from './components/Toast';
import { DURATION_ENTER, DURATION_EXIT, EASE_OUT } from './lib/motion';

type ViewState =
  | { screen: 'home' }
  | { screen: 'edit'; galaId: string }
  | { screen: 'present'; galaId: string };

export const App: React.FC = () => {
  const [galas, setGalas] = useState<Gala[]>(() => loadGalas());
  const [view, setView] = useState<ViewState>({ screen: 'home' });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveGalas(galas);
  }, [galas]);

  const notify = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  const handleCreateGala = () => {
    const fresh = createEmptyGala();
    setGalas((prev) => [fresh, ...prev]);
    setView({ screen: 'edit', galaId: fresh.id });
    notify('Nueva gala creada', 'success');
  };

  const handleLoadSample = () => {
    const sample = createSampleGala();
    setGalas((prev) => [sample, ...prev]);
    setView({ screen: 'edit', galaId: sample.id });
    notify('Gala de ejemplo cargada', 'success');
  };

  const handleUpdateGala = (updated: Gala) => {
    setGalas((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  };

  const handleDuplicateGala = (id: string) => {
    const source = galas.find((g) => g.id === id);
    if (!source) return;
    const now = Date.now();
    const copy: Gala = {
      ...structuredClone(source),
      id: createId(),
      title: `${source.title} (Copia)`,
      createdAt: now,
      updatedAt: now,
    };
    setGalas((prev) => [copy, ...prev]);
    notify('Gala duplicada', 'success');
  };

  const handleDeleteGala = (id: string) => {
    setGalas((prev) => prev.filter((g) => g.id !== id));
    if (view.screen !== 'home' && view.galaId === id) {
      setView({ screen: 'home' });
    }
    notify('Gala eliminada', 'info');
  };

  const handlePresentFromDashboard = (id: string) => {
    const target = galas.find((g) => g.id === id);
    if (!target) return;
    const check = validateGala(target);
    if (!check.valid) {
      setView({ screen: 'edit', galaId: id });
      notify(
        'Completa los nominados y ganadores pendientes antes de presentar.',
        'error'
      );
      return;
    }
    setView({ screen: 'present', galaId: id });
  };

  const activeGala =
    view.screen !== 'home'
      ? galas.find((g) => g.id === view.galaId) ?? null
      : null;

  return (
    <div className="velvet-backdrop velvet-grain min-h-[100svh] text-[var(--ivory-100)]">
      <AnimatePresence mode="wait">
        {view.screen === 'home' && (
          <motion.div
            key="screen-home"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: DURATION_ENTER, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              transition: { duration: DURATION_EXIT, ease: EASE_OUT },
            }}
          >
            <GalaDashboard
              galas={galas}
              onCreateGala={handleCreateGala}
              onLoadSample={handleLoadSample}
              onEditGala={(id) => setView({ screen: 'edit', galaId: id })}
              onPresentGala={handlePresentFromDashboard}
              onDuplicateGala={handleDuplicateGala}
              onDeleteGala={handleDeleteGala}
            />
          </motion.div>
        )}

        {view.screen === 'edit' && activeGala && (
          <motion.div
            key={`screen-edit-${activeGala.id}`}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: DURATION_ENTER, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              transition: { duration: DURATION_EXIT, ease: EASE_OUT },
            }}
          >
            <GalaEditor
              gala={activeGala}
              onUpdateGala={handleUpdateGala}
              onBack={() => setView({ screen: 'home' })}
              onPresent={() =>
                setView({ screen: 'present', galaId: activeGala.id })
              }
              onNotify={notify}
            />
          </motion.div>
        )}

        {view.screen === 'present' && activeGala && (
          <motion.div
            key={`screen-present-${activeGala.id}`}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.34, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.24, ease: EASE_OUT },
            }}
          >
            <GalaPresentation
              gala={activeGala}
              onExitToEditor={() =>
                setView({ screen: 'edit', galaId: activeGala.id })
              }
              onExitToHome={() => setView({ screen: 'home' })}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <Toast toast={toast} />
    </div>
  );
};

export default App;
