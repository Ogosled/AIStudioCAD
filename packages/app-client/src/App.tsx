import React, { Suspense, lazy, useEffect } from 'react';
import '@xyflow/react/dist/style.css';
import { CircuitBoard, LayoutGrid, Database, Calculator, Lightbulb, FileText } from 'lucide-react';
import { CadStoreProvider, useCadStore } from './store/useCadStore';
import { TopBar } from './components/TopBar';
import { HomeLandingView } from './components/HomeLandingView';
import { ModuleErrorBoundary } from './components/ModuleErrorBoundary';
import { ToastHost } from './components/ToastHost';
import { OfflineIndicator } from './components/OfflineInstallBanner';

const SchematicView = lazy(() =>
  import('./components/SchematicView').then((m) => ({ default: m.SchematicView }))
);
const Panel2DView = lazy(() =>
  import('./components/Panel2DView').then((m) => ({ default: m.Panel2DView }))
);
const DocsAndCatalogView = lazy(() =>
  import('./components/DocsAndCatalogView').then((m) => ({ default: m.DocsAndCatalogView }))
);
const LightingModuleView = lazy(() =>
  import('./components/LightingModuleView').then((m) => ({ default: m.LightingModuleView }))
);
const ElectricalCalcAeaView = lazy(() =>
  import('./components/ElectricalCalcAeaView').then((m) => ({ default: m.ElectricalCalcAeaView }))
);
const IramBlueprintModal = lazy(() =>
  import('./blueprint/IramBlueprintModal').then((m) => ({ default: m.IramBlueprintModal }))
);

const ModuleLoadingFallback: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <div className={`flex flex-1 items-center justify-center text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
    Cargando módulo...
  </div>
);

const fromB64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

const WorkspaceContent: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    activeTab,
    setActiveTab,
    lightingTab,
    setLightingTab,
    theme,
    importProjectJson,
  } = useCadStore();

  useEffect(() => {
    try {
      const m = window.location.hash.match(/^#p=(.+)$/);
      if (m) {
        importProjectJson(fromB64(m[1]), { restoreModule: true });
      }
    } catch { /* enlace inválido */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDark = theme === 'dark';
  const isDocs = activeTab === 'docs_catalog' || activeTab === 'terminals_bom' || activeTab === 'symbols';

  return (
    <div
      className={`flex flex-col w-screen h-[100dvh] overflow-hidden antialiased transition-colors duration-200 ${
        isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'
      }`}
    >
      {activeModule !== 'home' && <TopBar />}

      <main className="flex flex-1 min-h-0 overflow-hidden relative">
        <ModuleErrorBoundary key={activeModule} onGoHome={() => setActiveModule('home')}>
          <Suspense fallback={<ModuleLoadingFallback isDark={isDark} />}>
            {activeModule === 'home' ? (
              <HomeLandingView />
            ) : activeModule === 'lighting' ? (
              <LightingModuleView />
            ) : activeModule === 'sizing' ? (
              <ElectricalCalcAeaView context="standalone" />
            ) : (
              <>
                {activeTab === 'schematic' && <SchematicView />}
                {activeTab === 'panel2d' && <Panel2DView />}
                {isDocs && <DocsAndCatalogView />}
                {activeTab === 'calc_aea' && <ElectricalCalcAeaView context="automation" />}
              </>
            )}
          </Suspense>
        </ModuleErrorBoundary>
      </main>

      {/* Navegación Inferior Táctil para iPhone / Android (< md) en Automatismo */}
      {activeModule === 'automation' && (
        <nav
          aria-label="Navegación Móvil Automatismo"
          className={`md:hidden grid grid-cols-4 border-t backdrop-blur-xl shrink-0 z-30 pb-[env(safe-area-inset-bottom)] ${
            isDark
              ? 'bg-[#141416]/90 border-white/[0.08] text-white/60'
              : 'bg-white/90 border-black/[0.08] text-[#1D1D1F]/60'
          }`}
        >
          {(
            [
              { id: 'schematic', label: 'Esquema', active: activeTab === 'schematic', icon: <CircuitBoard className="w-4 h-4" /> },
              { id: 'panel2d', label: 'Tablero', active: activeTab === 'panel2d', icon: <LayoutGrid className="w-4 h-4" /> },
              { id: 'docs_catalog', label: 'BOM', active: isDocs, icon: <Database className="w-4 h-4" /> },
              { id: 'calc_aea', label: 'Cálculo', active: activeTab === 'calc_aea', icon: <Calculator className="w-4 h-4" /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium touch-manipulation transition-colors ${
                item.active ? (isDark ? 'text-[#2997FF]' : 'text-[#0066CC]') : ''
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Navegación Inferior Táctil para iPhone / Android (< md) en Luminotecnia */}
      {activeModule === 'lighting' && (
        <nav
          aria-label="Navegación Móvil Luminotecnia"
          className={`md:hidden grid grid-cols-4 border-t backdrop-blur-xl shrink-0 z-30 pb-[env(safe-area-inset-bottom)] ${
            isDark
              ? 'bg-[#141416]/90 border-white/[0.08] text-white/60'
              : 'bg-white/90 border-black/[0.08] text-[#1D1D1F]/60'
          }`}
        >
          {(
            [
              { id: 'studio3d', label: 'Escena 3D', active: lightingTab === 'studio3d', icon: <Lightbulb className="w-4 h-4" /> },
              { id: 'calc_aea', label: 'Cálculo', active: lightingTab === 'calc_aea', icon: <Calculator className="w-4 h-4" /> },
              { id: 'panel', label: 'Tablero', active: lightingTab === 'panel', icon: <LayoutGrid className="w-4 h-4" /> },
              { id: 'report_plan', label: 'Memoria', active: lightingTab === 'report_plan', icon: <FileText className="w-4 h-4" /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setLightingTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium touch-manipulation transition-colors ${
                item.active ? (isDark ? 'text-[#2997FF]' : 'text-[#0066CC]') : ''
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      )}

      <Suspense fallback={null}>
        <IramBlueprintModal />
      </Suspense>
      <ToastHost />
      <OfflineIndicator isDark={isDark} />
    </div>
  );
};

export const App: React.FC = () => (
  <CadStoreProvider>
    <WorkspaceContent />
  </CadStoreProvider>
);

export default App;
