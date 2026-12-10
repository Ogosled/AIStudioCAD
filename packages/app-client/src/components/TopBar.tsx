import React, { useRef, useState } from 'react';
import {
  Zap,
  CircuitBoard,
  LayoutGrid,
  Database,
  Download,
  Upload,
  Save,
  Link2,
  Sun,
  Moon,
  AlertTriangle,
  FileText,
  MoreVertical,
  Home,
  Calculator,
  Lightbulb,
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
  const [libraryName, setLibraryName] = useState('');
  const moreRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useDismissiblePopover('topbar-more', moreOpen, () => setMoreOpen(false), moreRef);

  const autoTabs: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'schematic', label: 'Esquema', icon: <CircuitBoard className="w-4 h-4" /> },
    { id: 'panel2d', label: 'Tablero 2D', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'docs_catalog', label: 'BOM / Catálogo', icon: <Database className="w-4 h-4" /> },
    { id: 'calc_aea', label: 'Cálculo AEA', icon: <Calculator className="w-4 h-4" /> },
  ];

  const lightTabs: { id: LightingTab; label: string; icon: React.ReactNode }[] = [
    { id: 'studio3d', label: 'Escena 3D', icon: <Lightbulb className="w-4 h-4" /> },
    { id: 'calc_aea', label: 'Cálculo AEA', icon: <Calculator className="w-4 h-4" /> },
    { id: 'report_plan', label: 'Memoria y Planos', icon: <FileText className="w-4 h-4" /> },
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

  return (
    <header
      className={`flex items-center justify-between gap-1.5 px-2 sm:px-3 min-h-[46px] py-1 border-b text-xs select-none shrink-0 z-30 relative ${
        isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
      }`}
    >
      <input ref={fileRef} type="file" accept=".cadproj,.json,application/json" className="hidden" onChange={onFile} />

      {/* Botón Inicio + Etiqueta de Módulo Activo + Plantilla */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => { setMoreOpen(false); setActiveModule('home'); }}
          title="Volver a la página de Inicio"
          className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border font-bold tracking-tight transition touch-manipulation shrink-0 ${
            isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-white' : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-900'
          }`}
        >
          <Home className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="hidden sm:inline">Inicio</span>
        </button>

        <div
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border font-bold tracking-tight truncate ${
            isDark ? 'bg-slate-950/70 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          {activeModule === 'lighting' ? (
            <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : activeModule === 'sizing' ? (
            <Calculator className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
          <span className="truncate max-w-[115px] sm:max-w-[175px]">{curMod.shortName}</span>
        </div>

        {activeModule === 'automation' && (
          <select
            aria-label="Cargar Circuito Base"
            value={activeTemplateId}
            onChange={(e) => loadTemplate(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium truncate max-w-[125px] sm:max-w-[220px] ${
              isDark ? 'bg-slate-800 border-slate-700 text-amber-300' : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          >
            {BUILTIN_CIRCUITS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Pestañas limpias en Desktop según módulo */}
      {activeModule === 'automation' && (
        <nav className="hidden md:flex items-center gap-1">
          {autoTabs.map((t, idx) => {
            const active = t.id === 'docs_catalog' ? isDocsActive : activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.icon}
                <span>{idx + 1}. {t.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {activeModule === 'lighting' && (
        <nav className="hidden md:flex items-center gap-1">
          {lightTabs.map((t, idx) => {
            const active = lightingTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setLightingTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.icon}
                <span>{idx + 1}. {t.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Acciones Esenciales por Módulo + Menú Universal de Proyecto */}
      <div className="flex items-center gap-1.5 shrink-0">
        {activeModule === 'automation' ? (
          <>
            {simResult.faults.length > 0 && (
              <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600/20 border border-red-500 text-red-400 font-semibold text-[10px]">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{simResult.hasShortCircuit ? 'CORTO' : 'FALLA'}</span>
              </span>
            )}

            <button
              onClick={() => setBlueprintMode(activeTab === 'panel2d' ? 'panel' : activeTab === 'schematic' ? 'schematic' : 'both')}
              title="Exportar Planos IRAM A3 en PDF"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-sm touch-manipulation"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Planos PDF</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Cambiar a Tema Claro' : 'Cambiar a Tema Oscuro'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition touch-manipulation ${
              isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
            }`}
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
            <span className="hidden sm:inline">{isDark ? 'Claro' : 'Oscuro'}</span>
          </button>
        )}

        <div ref={moreRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            title="Más acciones (Proyecto, DXF, Biblioteca, Tema)"
            aria-label="Más acciones de proyecto"
            className={`p-1.5 rounded-lg border touch-manipulation ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {moreOpen && (
            <div
              className={`absolute right-0 top-full mt-1 w-64 rounded-xl border shadow-2xl p-1.5 space-y-1 z-50 text-xs ${
                isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <button
                onClick={() => {
                  localStorage.setItem(LS_KEY, exportProjectJson());
                  showToast('Proyecto guardado en navegador', 'success');
                  setMoreOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" /> Guardar en navegador
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <Upload className="w-3.5 h-3.5 text-sky-400" /> Abrir .cadproj
              </button>
              <button
                onClick={handleDownloadProject}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <Download className="w-3.5 h-3.5 text-amber-400" /> Descargar .cadproj
              </button>
              {activeModule === 'automation' && (
                <button
                  onClick={() => void handleDownloadDxf()}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" /> Exportar AutoCAD .DXF
                </button>
              )}
              <button
                onClick={shareLink}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <Link2 className="w-3.5 h-3.5 text-purple-400" /> Compartir enlace
              </button>
              <div className={`my-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`} />
              <div className="px-1.5 py-1 space-y-1.5">
                <div className={`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Biblioteca local ({savedProjects.length})
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    aria-label="Nombre para biblioteca"
                    placeholder="Nombre proyecto..."
                    value={libraryName}
                    onChange={(e) => setLibraryName(e.target.value)}
                    className={`flex-1 min-w-0 px-2 py-1 rounded border text-[11px] ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label="Guardar en biblioteca"
                    onClick={() => {
                      const saved = saveProjectToLibrary(libraryName || netlist.name || 'Proyecto CAD');
                      setLibraryName('');
                      showToast(`Guardado en biblioteca: ${saved.name}`, 'success');
                    }}
                    className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center gap-1 shrink-0"
                    title="Guardar proyecto actual en biblioteca"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                  </button>
                </div>
                {savedProjects.length > 0 && (
                  <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                    {savedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded border text-[11px] ${
                          isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            loadProjectFromLibrary(proj.id);
                            showToast(`Proyecto cargado: ${proj.name}`, 'info');
                            setMoreOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left flex items-center gap-1.5 truncate font-medium hover:text-sky-400"
                          title={`Abrir ${proj.name}`}
                        >
                          <FolderOpen className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="truncate">{proj.name}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${proj.name}`}
                          onClick={() => {
                            deleteProjectFromLibrary(proj.id);
                            showToast(`Eliminado: ${proj.name}`, 'info');
                          }}
                          className="p-0.5 text-rose-400 hover:text-rose-300 shrink-0"
                          title="Eliminar de biblioteca"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className={`my-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`} />
              <button
                onClick={() => { toggleTheme(); setMoreOpen(false); }}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
                {isDark ? 'Cambiar a Tema Claro' : 'Cambiar a Tema Oscuro'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
