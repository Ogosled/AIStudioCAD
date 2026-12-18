import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ArrowLeft,
  Download,
  Upload,
  Save,
  Link2,
  Sun,
  Moon,
  AlertTriangle,
  FileText,
  MoreHorizontal,
  Trash2,
  BookmarkPlus,
  FolderOpen,
} from 'lucide-react';
import { useCadStore, type LightingTab, type WorkspaceTab } from '../store/useCadStore';
import { BUILTIN_CIRCUITS } from '../templates/builtin-circuits';
import { SUITE_MODULES } from '../modules/suiteRegistry';
import { computeSchematicWireRoutes } from '../schematic/schematicWireRouter';
import { computeCrossReferences } from '../schematic/crossReferences';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { showToast } from '../utils/toastBus';
import { ArtemisLogo } from './ArtemisLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallGuideModal } from './OfflineInstallBanner';

const LS_KEY = 'cad-ei:last-project';
const toB64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const TopBar: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    activeTab,
    setActiveTab,
    lightingTab,
    setLightingTab,
    theme,
    toggleTheme,
    activeTemplateId,
    loadTemplate,
    netlist,
    simResult,
    exportProjectJson,
    importProjectJson,
    savedProjects,
    saveProjectToLibrary,
    loadProjectFromLibrary,
    deleteProjectFromLibrary,
    setBlueprintMode,
  } = useCadStore();

  const [moreOpen, setMoreOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [libraryName, setLibraryName] = useState('');
  const moreRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useDismissiblePopover('topbar-more', moreOpen, () => setMoreOpen(false), moreRef);
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();

  const autoTabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'schematic', label: 'Esquema' },
    { id: 'panel2d', label: 'Tablero 2D' },
    { id: 'docs_catalog', label: 'BOM / Catálogo' },
    { id: 'calc_aea', label: 'Cálculo Eléctrico' },
  ];

  const lightTabs: { id: LightingTab; label: string }[] = [
    { id: 'studio3d', label: 'Escena 3D' },
    { id: 'calc_aea', label: 'Cálculo Eléctrico' },
    { id: 'panel', label: 'Tablero' },
    { id: 'report_plan', label: 'Memoria y Planos' },
  ];

  const handleDownloadProject = () => {
    const json = exportProjectJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTemplateId}.cadproj.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Archivo .cadproj descargado', 'success');
    setMoreOpen(false);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      importProjectJson(await f.text(), { restoreModule: true });
      showToast(`Proyecto cargado: ${f.name}`, 'success');
    } catch {
      showToast('Archivo .cadproj inválido', 'error');
    }
    e.target.value = '';
    setMoreOpen(false);
  };

  const handleDownloadDxf = async () => {
    try {
      const { generateSchematicDxf, downloadDxfFile } = await import('../blueprint/dxfExporter');
      const routes = computeSchematicWireRoutes(netlist.nodes, netlist.wires, simResult.wirePotentials);
      const refs = computeCrossReferences(netlist);
      downloadDxfFile(generateSchematicDxf(netlist, routes, refs, simResult.wirePotentials, netlist.name || 'ESQUEMA'), `${activeTemplateId}.dxf`);
      showToast('Esquema AutoCAD (.dxf) exportado', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar esquema DXF', 'error');
    }
    setMoreOpen(false);
  };

  const shareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#p=${toB64(exportProjectJson())}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Enlace copiado al portapapeles', 'success');
    } catch {
      window.prompt('Copia el enlace:', url);
    }
    setMoreOpen(false);
  };

  const isDark = theme === 'dark';
  const curMod = SUITE_MODULES.find((m) => m.id === activeModule) || SUITE_MODULES[0];
  const isDocsActive = activeTab === 'docs_catalog' || activeTab === 'terminals_bom' || activeTab === 'symbols';

  const segmentedShellCls = isDark
    ? 'bg-white/[0.08] p-0.5 rounded-full border border-white/[0.06]'
    : 'bg-black/[0.05] p-0.5 rounded-full';

  const segmentedActiveCls = isDark
    ? 'bg-[#2C2C2E] text-white shadow-sm'
    : 'bg-white text-[#1D1D1F] shadow-sm';

  const segmentedIdleCls = isDark
    ? 'text-white/65 hover:text-white'
    : 'text-[#1D1D1F]/65 hover:text-[#1D1D1F]';

  const iconBtnCls = isDark
    ? 'w-8 h-8 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/[0.08] transition-colors touch-manipulation'
    : 'w-8 h-8 rounded-full flex items-center justify-center text-[#1D1D1F]/75 hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors touch-manipulation';

  const menuItemCls = isDark
    ? 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[12px] text-white/85 hover:bg-white/[0.08] transition-colors'
    : 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[12px] text-[#1D1D1F]/85 hover:bg-black/[0.05] transition-colors';

  return (
    <header
      className={`flex items-center justify-between gap-2 px-3 sm:px-5 h-[52px] border-b backdrop-blur-xl text-xs select-none shrink-0 z-30 relative transition-colors ${
        isDark
          ? 'bg-black/85 border-white/[0.08] text-[#F5F5F7]'
          : 'bg-white/85 border-black/[0.06] text-[#1D1D1F]'
      }`}
    >
      <input ref={fileRef} type="file" accept=".cadproj,.json,application/json" className="hidden" onChange={onFile} />

      {/* Zona Izquierda: < Inicio + Selector de circuito en Automatización */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => { setMoreOpen(false); setActiveModule('home'); }}
          title="Volver a la página de Inicio — ArtElectrics"
          aria-label="Volver a Inicio — ArtElectrics"
          className={`inline-flex items-center gap-1.5 py-1.5 px-2 -ml-1.5 rounded-full text-[13px] font-medium tracking-[-0.01em] transition-colors touch-manipulation shrink-0 ${
            isDark
              ? 'text-white/85 hover:text-white hover:bg-white/[0.07]'
              : 'text-[#1D1D1F]/85 hover:text-[#1D1D1F] hover:bg-black/[0.05]'
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5 opacity-65 shrink-0" />
          <ArtemisLogo size={22} variant="badge" isDark={isDark} className="shrink-0" />
          <span className="hidden lg:inline font-semibold tracking-[-0.02em]">
            ArtElectrics
          </span>
          <span className="lg:hidden">Inicio</span>
        </button>

        {activeModule === 'automation' && (
          <>
            <span className={`hidden sm:block h-4 w-px ${isDark ? 'bg-white/[0.12]' : 'bg-black/[0.10]'}`} aria-hidden="true" />
            <select
              aria-label="Cargar Circuito Base"
              value={activeTemplateId}
              onChange={(e) => loadTemplate(e.target.value)}
              className={`px-2.5 py-1 rounded-full text-[12px] font-medium truncate max-w-[140px] sm:max-w-[210px] outline-none transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/[0.07] hover:bg-white/[0.11] text-white/90 border border-white/[0.08]'
                  : 'bg-[#F5F5F7] hover:bg-[#EBEBF0] text-[#1D1D1F] border border-transparent'
              }`}
            >
              {BUILTIN_CIRCUITS.map((t) => (
                <option key={t.id} value={t.id} className={isDark ? 'bg-[#1C1C1E] text-white' : 'bg-white text-[#1D1D1F]'}>
                  {t.title}
                </option>
              ))}
            </select>
          </>
        )}

        {activeModule === 'sizing' && (
          <span className={`md:hidden text-[13px] font-semibold tracking-[-0.015em] truncate ${isDark ? 'text-white' : 'text-[#1D1D1F]'}`}>
            {curMod.shortName}
          </span>
        )}
      </div>

      {/* Zona Central: Control Segmentado estilo macOS / Título centrado en Cálculo Eléctrico */}
      {activeModule === 'automation' && (
        <nav aria-label="Vistas de Automatismo" className={`hidden md:flex items-center gap-0.5 ${segmentedShellCls}`}>
          {autoTabs.map((t, idx) => {
            const active = t.id === 'docs_catalog' ? isDocsActive : activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1 rounded-full text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all ${
                  active ? segmentedActiveCls : segmentedIdleCls
                }`}
              >
                <span className="opacity-45 mr-1 text-[11px]">{idx + 1}.</span>
                {t.label}
              </button>
            );
          })}
        </nav>
      )}

      {activeModule === 'lighting' && (
        <nav aria-label="Vistas de Luminotecnia" className={`hidden md:flex items-center gap-0.5 ${segmentedShellCls}`}>
          {lightTabs.map((t, idx) => {
            const active = lightingTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setLightingTab(t.id)}
                className={`px-4 py-1 rounded-full text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all ${
                  active ? segmentedActiveCls : segmentedIdleCls
                }`}
              >
                <span className="sr-only">{idx + 1}. </span>
                {t.label}
              </button>
            );
          })}
        </nav>
      )}

      {activeModule === 'sizing' && (
        <div className="hidden md:block text-[14px] font-semibold tracking-[-0.02em] whitespace-nowrap">
          Cálculo Eléctrico
        </div>
      )}

      {/* Zona Derecha: Acción principal discreta + Switch Sol/Luna + Menú de proyecto */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeModule === 'automation' && simResult.faults.length > 0 && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              isDark ? 'bg-[#FF453A]/15 text-[#FF453A]' : 'bg-[#FF3B30]/10 text-[#D70015]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{simResult.hasShortCircuit ? 'Cortocircuito' : 'Falla'}</span>
          </span>
        )}

        {activeModule === 'automation' && (
          <button
            type="button"
            onClick={() => setBlueprintMode(activeTab === 'panel2d' ? 'panel' : activeTab === 'schematic' ? 'schematic' : 'both')}
            title="Exportar Planos IRAM A3 en PDF"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors touch-manipulation whitespace-nowrap ${
              isDark
                ? 'bg-[#0A84FF] hover:bg-[#2997FF] text-white'
                : 'bg-[#0066CC] hover:bg-[#0055B3] text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Planos PDF</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Cambiar a Tema Claro' : 'Cambiar a Tema Oscuro'}
          aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          className={`inline-flex items-center p-0.5 rounded-full border transition-colors touch-manipulation ${
            isDark
              ? 'bg-white/[0.08] border-white/[0.10]'
              : 'bg-black/[0.05] border-black/[0.06]'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
              !isDark
                ? 'bg-white text-[#1D1D1F] shadow-sm'
                : 'text-white/45'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
          </span>
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
              isDark
                ? 'bg-[#2C2C2E] text-white shadow-sm'
                : 'text-[#1D1D1F]/45'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
          </span>
        </button>

        <div ref={moreRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            title="Más acciones (Proyecto, DXF, Biblioteca, Tema)"
            aria-label="Más acciones de proyecto"
            className={iconBtnCls}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {moreOpen && (
            <div
              className={`absolute right-0 top-full mt-2 w-64 rounded-2xl border backdrop-blur-xl p-1.5 space-y-0.5 z-50 ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_20px_50px_rgba(0,0,0,0.65)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_16px_44px_rgba(0,0,0,0.12)]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem(LS_KEY, exportProjectJson());
                  showToast('Proyecto guardado en navegador', 'success');
                  setMoreOpen(false);
                }}
                className={menuItemCls}
              >
                <Save className="w-3.5 h-3.5 opacity-70" /> Guardar en navegador
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={menuItemCls}
              >
                <Upload className="w-3.5 h-3.5 opacity-70" /> Abrir .cadproj
              </button>
              <button
                type="button"
                onClick={handleDownloadProject}
                className={menuItemCls}
              >
                <Download className="w-3.5 h-3.5 opacity-70" /> Descargar .cadproj
              </button>
              {activeModule === 'automation' && (
                <button
                  type="button"
                  onClick={() => void handleDownloadDxf()}
                  className={menuItemCls}
                >
                  <Download className="w-3.5 h-3.5 opacity-70" /> Exportar AutoCAD .DXF
                </button>
              )}
              <button
                type="button"
                onClick={shareLink}
                className={menuItemCls}
              >
                <Link2 className="w-3.5 h-3.5 opacity-70" /> Compartir enlace
              </button>

              <div className={`my-1.5 border-t ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />

              <div className="px-2 py-1 space-y-1.5">
                <div className={`text-[11px] font-medium ${isDark ? 'text-white/50' : 'text-[#1D1D1F]/50'}`}>
                  Biblioteca local ({savedProjects.length})
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="Nombre para biblioteca"
                    placeholder="Nombre del proyecto..."
                    value={libraryName}
                    onChange={(e) => setLibraryName(e.target.value)}
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border text-[11.5px] outline-none ${
                      isDark
                        ? 'bg-black/40 border-white/[0.12] text-white placeholder:text-white/35 focus:border-[#0A84FF]'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder:text-black/35 focus:border-[#0066CC]'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label="Guardar en biblioteca"
                    onClick={() => {
                      const saved = saveProjectToLibrary(libraryName || netlist.name || 'Proyecto ArtElectrics');
                      setLibraryName('');
                      showToast(`Guardado en biblioteca: ${saved.name}`, 'success');
                    }}
                    className={`p-1.5 rounded-xl text-white shrink-0 transition-colors ${
                      isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0066CC] hover:bg-[#0055B3]'
                    }`}
                    title="Guardar proyecto actual en biblioteca"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {savedProjects.length > 0 && (
                  <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                    {savedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className={`flex items-center justify-between gap-1 px-2 py-1 rounded-xl text-[11.5px] ${
                          isDark ? 'bg-white/[0.05]' : 'bg-[#F5F5F7]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            loadProjectFromLibrary(proj.id);
                            showToast(`Proyecto cargado: ${proj.name}`, 'info');
                            setMoreOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left flex items-center gap-1.5 truncate font-medium hover:text-[#0066CC] dark:hover:text-[#2997FF]"
                          title={`Abrir ${proj.name}`}
                        >
                          <FolderOpen className="w-3 h-3 opacity-60 shrink-0" />
                          <span className="truncate">{proj.name}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${proj.name}`}
                          onClick={() => {
                            deleteProjectFromLibrary(proj.id);
                            showToast(`Eliminado: ${proj.name}`, 'info');
                          }}
                          className="p-0.5 opacity-60 hover:opacity-100 hover:text-[#FF453A] shrink-0"
                          title="Eliminar de biblioteca"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`my-1.5 border-t ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
              <a
                href="/"
                className={menuItemCls}
              >
                <ArrowLeft className="w-3.5 h-3.5 opacity-70" /> Portal ArtemiStudio
              </a>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    setMoreOpen(false);
                    if (isInstallable) {
                      const ok = await install();
                      if (ok) showToast('ArtElectrics instalada para uso sin conexión', 'success');
                    } else {
                      setInstallGuideOpen(true);
                    }
                  }}
                  className={menuItemCls}
                >
                  <Download className="w-3.5 h-3.5 opacity-70" /> Instalar app sin conexión
                </button>
              )}
              <button
                type="button"
                onClick={() => { toggleTheme(); setMoreOpen(false); }}
                className={menuItemCls}
              >
                {isDark ? <Sun className="w-3.5 h-3.5 opacity-70" /> : <Moon className="w-3.5 h-3.5 opacity-70" />}
                {isDark ? 'Cambiar a Tema Claro' : 'Cambiar a Tema Oscuro'}
              </button>
            </div>
          )}
        </div>
      </div>

      {installGuideOpen && (
        <InstallGuideModal
          isDark={isDark}
          isIOS={isIOS}
          isAndroid={isAndroid}
          onClose={() => setInstallGuideOpen(false)}
        />
      )}
    </header>
  );
};
