import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Cloud, Share2, X } from 'lucide-react';
import { CloudSyncProvider, useCloudSync } from './context/CloudSyncContext';
import { PaletteProvider } from './context/PaletteContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhysicsDrawer } from './components/PhysicsDrawer';
import { AppSection, TopNav } from './components/TopNav';
import { HomeView } from './components/home/HomeView';
import { SharedSimPayload, SimulatorsView } from './components/simulators/SimulatorsView';
import { TheoryView } from './components/theory/TheoryView';
import { ProblemsView } from './components/problems/ProblemsView';
import { SharedExperimentPayload, TrackerLabView } from './components/lab/TrackerLabView';
import type { SimulatorId } from './physics/curriculum';
import type { UnitSystem } from './physics/units';

function ArtPhysicsShell() {
  const { syncBanner, dismissSyncBanner, signInWithGoogle, loadSharedSnapshot } = useCloudSync();

  const [section, setSection] = useState<AppSection>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'simulators';
    }
    return 'home';
  });
  const [activeSim, setActiveSim] = useState<SimulatorId>('projectile');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('SI');
  const [selectedTheoryChapterId, setSelectedTheoryChapterId] = useState<string | null>(null);
  const [problemModuleFilter, setProblemModuleFilter] = useState<string | null>(null);

  const [sharedBannerTitle, setSharedBannerTitle] = useState<string | null>(null);
  const [sharedSimPayload, setSharedSimPayload] = useState<SharedSimPayload | null>(null);
  const [sharedExpPayload, setSharedExpPayload] = useState<SharedExperimentPayload | null>(null);

  // Restore read-only snapshot when opened with ?share=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (!shareId) return;
    let active = true;

    void loadSharedSnapshot(shareId).then((snap) => {
      if (!active || !snap) return;
      setSharedBannerTitle(snap.title);
      if (snap.kind === 'simulator' && snap.payload && typeof snap.payload === 'object') {
        const p = snap.payload as SharedSimPayload;
        if (p.simType) {
          setActiveSim(p.simType);
          setSharedSimPayload(p);
          setSection('simulators');
        }
      } else if (snap.kind === 'experiment' && snap.payload && typeof snap.payload === 'object') {
        setSharedExpPayload(snap.payload as SharedExperimentPayload);
        setSection('lab');
      }
    });

    return () => {
      active = false;
    };
  }, [loadSharedSnapshot]);

  const handleOpenSimulator = (sim: SimulatorId) => {
    setActiveSim(sim);
    setSection('simulators');
  };

  const handleContinueChapter = (chapterId: string) => {
    setSelectedTheoryChapterId(chapterId);
    setSection('theory');
  };

  const handleOpenProblems = (moduleId: string) => {
    setProblemModuleFilter(moduleId);
    setSection('problems');
  };

  const handleToggleUnits = () => {
    setUnitSystem((prev) => (prev === 'SI' ? 'CGS' : 'SI'));
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <TopNav
        activeSection={section}
        onNavigate={(next) => {
          if (next === 'theory') setSelectedTheoryChapterId(null);
          setSection(next);
        }}
      />

      {/* Shared read-only link banner */}
      {sharedBannerTitle && (
        <div
          role="status"
          className="bg-[var(--accent)] text-[var(--accent-fg)] text-xs px-4 py-2 flex items-center justify-center gap-2.5"
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            Vista compartida: <strong>{sharedBannerTitle}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSharedBannerTitle(null)}
            aria-label="Cerrar aviso"
            className="p-0.5 hover:opacity-80 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtle non-blocking account reminder when guest performs a saveable action */}
      {syncBanner && (
        <div
          role="status"
          className="fixed bottom-[68px] md:bottom-5 left-4 z-50 max-w-sm rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-xl px-4 py-3 flex items-center gap-3 text-xs"
        >
          <Cloud className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span className="text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug flex-1">
            {syncBanner}
          </span>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={dismissSyncBanner}
            aria-label="Cerrar aviso"
            className="p-1 text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator />

      <main className="flex-1 min-h-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="h-full"
          >
            {section === 'home' && (
              <HomeView
                onNavigate={(next) => {
                  if (next === 'theory') setSelectedTheoryChapterId(null);
                  setSection(next);
                }}
                onContinueChapter={handleContinueChapter}
              />
            )}
            {section === 'simulators' && (
              <SimulatorsView
                activeSim={activeSim}
                onSelectSim={setActiveSim}
                unitSystem={unitSystem}
                onToggleUnitSystem={handleToggleUnits}
                sharedPayload={sharedSimPayload}
              />
            )}
            {section === 'theory' && (
              <TheoryView
                initialChapterId={selectedTheoryChapterId}
                onOpenSimulator={handleOpenSimulator}
                onOpenLab={() => setSection('lab')}
                onOpenProblems={handleOpenProblems}
              />
            )}
            {section === 'problems' && (
              <ProblemsView initialModuleFilter={problemModuleFilter} />
            )}
            {section === 'lab' && <TrackerLabView sharedPayload={sharedExpPayload} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <PhysicsDrawer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <PaletteProvider>
          <CloudSyncProvider>
            <ArtPhysicsShell />
          </CloudSyncProvider>
        </PaletteProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
