import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Lightbulb,
  Moon,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { DaylightConfig, LightingRoom, PhotometricSummary, PlacedLuminaire } from './lightingTypes';
import {
  buildLightingPanelBoard,
  buildLightingPanelBom,
  createDefaultLightingPanelConfig,
  createDefaultLightingPanelSimState,
  generateLightingPanelDxf,
  type LightingEnclosureCapacity,
  type LightingPanelConfig,
  type LightingPanelSimState,
} from './lightingPanelEngine';
import { LightingPanelBoardSvg } from './LightingPanelBoardSvg';
import { LightingPanelUnifilarSvg } from './LightingPanelUnifilarSvg';
import { LightingPanelMiniPlanSvg } from './LightingPanelMiniPlanSvg';
import { buildPdfDocumentFromPages, svgElementToJpegBytesCustom } from '../blueprint/pdfGenerator';
import { downloadCsvFile } from '../utils/csvExporter';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { showToast } from '../utils/toastBus';

export interface LightingPanelViewProps {
  rooms: LightingRoom[];
  luminaires: PlacedLuminaire[];
  summary: PhotometricSummary;
  daylight: DaylightConfig;
  isDark: boolean;
  onGoToStudio3D?: () => void;
}

type RightPanelTab = 'unifilar' | 'miniplan' | 'materials';

function fmtEs(val: number, decimals = 1): string {
  return val.toFixed(decimals).replace('.', ',');
}

export const LightingPanelView: React.FC<LightingPanelViewProps> = ({
  rooms,
  luminaires,
  summary,
  daylight,
  isDark,
  onGoToStudio3D,
}) => {
  const [config, setConfig] = useState<LightingPanelConfig>(() =>
    createDefaultLightingPanelConfig(rooms, luminaires)
  );
  const [simState, setSimState] = useState<LightingPanelSimState>(() =>
    createDefaultLightingPanelSimState(daylight.scenario === 'night' ? 'night' : 'day')
  );
  const [rightTab, setRightTab] = useState<RightPanelTab>('unifilar');
  const [configOpen, setConfigOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const boardSvgRef = useRef<SVGSVGElement>(null);
  useDismissiblePopover('lighting-panel-export', exportMenuOpen, () => setExportMenuOpen(false), exportMenuRef);

  // Sincronizar escenario inicial Día/Noche cuando cambia en Escena 3D
  useEffect(() => {
    setSimState((prev) => ({
      ...prev,
      mode: daylight.scenario === 'night' ? 'night' : 'day',
    }));
  }, [daylight.scenario]);

  // Activar automáticamente el relé crepuscular si aparecen ventanas y el usuario no lo tocó
  const hasAnyWindows = useMemo(() => rooms.some((r) => (r.windows?.length ?? 0) > 0), [rooms]);
  const prevHasWindowsRef = useRef(hasAnyWindows);
  useEffect(() => {
    if (!prevHasWindowsRef.current && hasAnyWindows) {
      setConfig((prev) => ({ ...prev, includeTwilightRelay: true, includeSilentContactor: true }));
    }
    prevHasWindowsRef.current = hasAnyWindows;
  }, [hasAnyWindows]);

  const board = useMemo(
    () => buildLightingPanelBoard(rooms, luminaires, summary, config, simState),
    [rooms, luminaires, summary, config, simState]
  );

  const bomItems = useMemo(() => buildLightingPanelBom(board), [board]);

  const hasCustomBreakerTrip = useMemo(
    () => simState.rcdTripped || Object.values(simState.breakerStates).some((v) => v === false),
    [simState]
  );

  const selectedModule = useMemo(
    () => board.modules.find((m) => m.id === selectedModuleId) ?? null,
    [board.modules, selectedModuleId]
  );

  const handleToggleModule = (moduleId: string) => {
    setSelectedModuleId(moduleId);
    setSimState((prev) => {
      if (moduleId === 'id1' && prev.rcdTripped) {
        return {
          ...prev,
          rcdTripped: false,
          breakerStates: { ...prev.breakerStates, id1: true },
        };
      }
      const current = prev.breakerStates[moduleId] ?? true;
      return {
        ...prev,
        breakerStates: {
          ...prev.breakerStates,
          [moduleId]: !current,
        },
      };
    });
  };

  const handleTestRcd = () => {
    const willReset = simState.rcdTripped;
    setSelectedModuleId('id1');
    setSimState((prev) => ({
      ...prev,
      rcdTripped: !willReset,
      breakerStates: { ...prev.breakerStates, id1: willReset },
    }));
    if (willReset) {
      showToast('Diferencial ID1 rearmado', 'success');
    } else {
      showToast('Test 30 mA ejecutado: ID1 disparado', 'info');
    }
  };

  const handleResetSim = () => {
    setSimState((prev) => ({
      ...prev,
      breakerStates: {},
      rcdTripped: false,
    }));
    showToast('Protecciones restablecidas (ON)', 'success');
  };

  const handleExportDxf = () => {
    const dxf = generateLightingPanelDxf(board);
    const blob = new Blob([dxf], { type: 'application/dxf;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${board.config.name.toLowerCase()}-tablero-iluminacion.dxf`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    showToast('Plano AutoCAD .DXF del tablero exportado', 'success');
  };

  const handleExportCsv = () => {
    const headers = ['Código', 'Descripción', 'Especificación', 'Cantidad', 'Unidad'];
    const rows = bomItems.map((it) => [it.code, it.description, it.spec, it.qty, it.unit]);
    downloadCsvFile(`${board.config.name.toLowerCase()}-materiales-din.csv`, headers, rows);
    setExportMenuOpen(false);
    showToast(`Lista de materiales DIN exportada (${bomItems.length} ítems)`, 'success');
  };

  const handleExportPdf = async () => {
    const svgEl = boardSvgRef.current;
    if (!svgEl) {
      showToast('No se encontró la vista del frente modular para exportar', 'error');
      return;
    }
    setExportingPdf(true);
    try {
      const vb = svgEl.getAttribute('viewBox')?.split(/\s+/).map(Number) ?? [0, 0, 584, 410];
      const aspect = (vb[2] || 584) / Math.max(1, vb[3] || 410);
      const widthPx = 2200;
      const heightPx = Math.round(widthPx / aspect);
      const jpeg = await svgElementToJpegBytesCustom(svgEl, widthPx, heightPx);
      const pageWidthPt = 841.89; // A4 apaisado
      const pageHeightPt = Math.max(420, Math.min(595.28, pageWidthPt / aspect));
      const pdfBytes = buildPdfDocumentFromPages(
        [{ jpeg, widthPx, heightPx, pageWidthPt, pageHeightPt }],
        `Tablero Seccional ${board.config.name} - AEA 90364`
      );
      const blob = new Blob([pdfBytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${board.config.name.toLowerCase()}-frente-modular.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMenuOpen(false);
      showToast('Plano PDF del tablero descargado', 'success');
    } catch {
      showToast('No se pudo generar el PDF del tablero', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  // Estado vacío elegante estilo Apple
  if (rooms.length === 0) {
    return (
      <div
        className={`flex flex-1 items-center justify-center p-6 ${
          isDark ? 'bg-[#0A0B0F] text-[#F5F5F7]' : 'bg-[#F5F6F9] text-[#1D1D1F]'
        }`}
      >
        <div
          className={`max-w-md w-full rounded-[24px] border p-8 text-center space-y-4 ${
            isDark
              ? 'bg-[#161618] border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
              : 'bg-white border-black/[0.06] shadow-[0_4px_20px_rgba(15,23,42,0.05)]'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
              isDark ? 'bg-[#0A84FF]/15 text-[#0A84FF]' : 'bg-[#0071E3]/10 text-[#0071E3]'
            }`}
          >
            <Lightbulb className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-[18px] tracking-tight">Sin recintos creados aún</h3>
          <p className={`text-[13px] leading-relaxed ${isDark ? 'text-[#98989D]' : 'text-[#6E6E73]'}`}>
            Creá al menos un recinto en Escena 3D para dimensionar automáticamente el Tablero Seccional de Iluminación (TS-ILUM).
          </p>
          {onGoToStudio3D && (
            <button
              type="button"
              onClick={onGoToStudio3D}
              className={`px-5 py-2.5 rounded-full text-white font-semibold text-[13px] transition-colors ${
                isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0071E3] hover:bg-[#0077ED]'
              }`}
            >
              Ir a Escena 3D
            </button>
          )}
        </div>
      </div>
    );
  }

  // Tokens Apple architectural studio
  const cardCls = `rounded-[22px] border transition-colors ${
    isDark
      ? 'bg-[#161618] border-white/[0.08] shadow-[0_6px_28px_rgba(0,0,0,0.42)]'
      : 'bg-white border-black/[0.06] shadow-[0_2px_14px_rgba(15,23,42,0.04)]'
  }`;
  const subtleSurfaceCls = isDark
    ? 'bg-white/[0.04] border-white/[0.07]'
    : 'bg-[#F5F6F9] border-black/[0.05]';
  const mutedText = isDark ? 'text-[#98989D]' : 'text-[#6E6E73]';
  const primaryText = isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]';
  const segmentedTrackCls = `inline-flex items-center p-1 rounded-[14px] border ${
    isDark ? 'bg-white/[0.05] border-white/[0.08]' : 'bg-[#ECEEF3] border-black/[0.04]'
  }`;
  const segItemCls = (active: boolean) =>
    `inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-all whitespace-nowrap ${
      active
        ? isDark
          ? 'bg-[#2C2C2E] text-white shadow-sm'
          : 'bg-white text-[#1D1D1F] shadow-[0_1px_5px_rgba(15,23,42,0.09)]'
        : `${mutedText} hover:opacity-100`
    }`;

  const capacityOptions: { value: LightingEnclosureCapacity; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 12, label: '12' },
    { value: 18, label: '18' },
    { value: 24, label: '24' },
    { value: 36, label: '36' },
    { value: 54, label: '54' },
  ];

  const switchRow = (
    label: string,
    hint: string,
    checked: boolean,
    onChange: (next: boolean) => void
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
        isDark
          ? 'bg-[#1D1E22] border-white/[0.07] hover:border-white/[0.14]'
          : 'bg-white border-black/[0.06] hover:border-black/[0.14]'
      }`}
    >
      <div className="min-w-0">
        <div className={`text-[12.5px] font-medium truncate ${primaryText}`}>{label}</div>
        <div className={`text-[11px] truncate ${mutedText}`}>{hint}</div>
      </div>
      <span
        className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full transition-colors ${
          checked
            ? isDark
              ? 'bg-[#30D158]'
              : 'bg-[#34C759]'
            : isDark
            ? 'bg-white/[0.16]'
            : 'bg-black/[0.14]'
        }`}
      >
        <span
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </button>
  );

  return (
    <div
      className={`flex-1 overflow-y-auto overflow-x-hidden ${
        isDark ? 'bg-[#0A0B0F] text-[#F5F5F7]' : 'bg-[#F5F6F9] text-[#1D1D1F]'
      }`}
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {/* Encabezado limpio estilo Apple Studio */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className={`text-[21px] sm:text-[24px] font-semibold tracking-[-0.02em] ${primaryText}`}>
                Tablero Seccional de Iluminación
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold tabular-nums ${
                  isDark
                    ? 'bg-[#0A84FF]/15 text-[#60A5FA]'
                    : 'bg-[#0071E3]/10 text-[#0071E3]'
                }`}
              >
                {board.config.name} · {board.phases} {board.voltageV}V
              </span>
            </div>
            <p className={`text-[13px] mt-0.5 ${mutedText}`}>
              Sincronizado en tiempo real con Escena 3D y normativa AEA 90364-7-770/771
            </p>
          </div>

          {/* Controles superiores: Día/Noche + Test ID + Exportar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Switch Día / Noche */}
            <div className={segmentedTrackCls} role="group" aria-label="Modo de simulación Día o Noche">
              <button
                type="button"
                onClick={() => setSimState((prev) => ({ ...prev, mode: 'day' }))}
                className={segItemCls(simState.mode === 'day')}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Día</span>
              </button>
              <button
                type="button"
                onClick={() => setSimState((prev) => ({ ...prev, mode: 'night' }))}
                className={segItemCls(simState.mode === 'night')}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Noche</span>
              </button>
            </div>

            {/* Botón Test ID / Rearmar ID */}
            <button
              type="button"
              onClick={handleTestRcd}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold border transition-all active:scale-[0.98] ${
                simState.rcdTripped
                  ? isDark
                    ? 'bg-[#FF453A]/20 border-[#FF453A]/40 text-[#FF6961] hover:bg-[#FF453A]/30'
                    : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                  : isDark
                  ? 'bg-white/[0.06] border-white/[0.10] text-[#F5F5F7] hover:bg-white/[0.10]'
                  : 'bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{simState.rcdTripped ? 'Rearmar ID' : 'Test ID'}</span>
            </button>

            {/* Menú Exportar */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white transition-all active:scale-[0.98] ${
                  isDark
                    ? 'bg-[#0A84FF] hover:bg-[#2997FF] shadow-[0_4px_14px_rgba(10,132,255,0.30)]'
                    : 'bg-[#0071E3] hover:bg-[#0077ED] shadow-[0_4px_14px_rgba(0,113,227,0.22)]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {exportMenuOpen && (
                <div
                  className={`absolute right-0 mt-2 w-56 rounded-2xl border p-1.5 z-40 shadow-xl ${
                    isDark
                      ? 'bg-[#1D1E22] border-white/[0.12] text-[#F5F5F7]'
                      : 'bg-white border-black/[0.08] text-[#1D1D1F]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={handleExportPdf}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium text-left transition-colors ${
                      isDark ? 'hover:bg-white/[0.07]' : 'hover:bg-[#F5F6F9]'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-[#0071E3]" />
                    <div className="min-w-0">
                      <div>{exportingPdf ? 'Generando PDF…' : 'Plano Tablero PDF'}</div>
                      <div className={`text-[11px] ${mutedText}`}>Frente modular 1:1</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDxf}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium text-left transition-colors ${
                      isDark ? 'hover:bg-white/[0.07]' : 'hover:bg-[#F5F6F9]'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-emerald-500" />
                    <div className="min-w-0">
                      <div>AutoCAD .DXF</div>
                      <div className={`text-[11px] ${mutedText}`}>Frente 1:1 + Unifilar</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium text-left transition-colors ${
                      isDark ? 'hover:bg-white/[0.07]' : 'hover:bg-[#F5F6F9]'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-amber-500" />
                    <div className="min-w-0">
                      <div>Lista DIN .CSV</div>
                      <div className={`text-[11px] ${mutedText}`}>Materiales para Excel</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Grid Bento Híbrido A + B: Frente Modular 1:1 (izquierda) + Unifilar / Mini-Planta / Materiales (derecha) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* COLUMNA IZQUIERDA: Frente Modular 1:1 + Configuración inline */}
          <section className={`xl:col-span-7 ${cardCls} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h2 className={`text-[16px] font-semibold tracking-tight ${primaryText}`}>
                  Frente Modular 1:1
                </h2>
                <p className={`text-[12px] mt-0.5 tabular-nums ${mutedText}`}>
                  {board.enclosureLabel} · {board.enclosureWidthMm}×{board.enclosureHeightMm} mm · Riel DIN 35 mm
                </p>
              </div>

              <div className="flex items-center gap-2">
                {hasCustomBreakerTrip && (
                  <button
                    type="button"
                    onClick={handleResetSim}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors ${
                      isDark
                        ? 'bg-white/[0.05] border-white/[0.10] text-[#F5F5F7] hover:bg-white/[0.10]'
                        : 'bg-[#F5F6F9] border-black/[0.08] text-[#1D1D1F] hover:bg-[#ECEEF3]'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restablecer</span>
                  </button>
                )}

                <button
                  type="button"
                  aria-expanded={configOpen}
                  onClick={() => setConfigOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors ${
                    configOpen
                      ? isDark
                        ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#60A5FA]'
                        : 'bg-[#0071E3]/10 border-[#0071E3]/30 text-[#0071E3]'
                      : isDark
                      ? 'bg-white/[0.05] border-white/[0.09] text-[#F5F5F7] hover:bg-white/[0.09]'
                      : 'bg-[#F5F6F9] border-black/[0.07] text-[#1D1D1F] hover:bg-[#ECEEF3]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Configurar</span>
                </button>
              </div>
            </div>

            {/* Panel de configuración desplegable estilo Apple */}
            {configOpen && (
              <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-3.5 ${subtleSurfaceCls}`}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className={`block text-[11px] font-medium mb-1.5 ${mutedText}`}>Montaje</span>
                    <div className={`${segmentedTrackCls} w-full grid grid-cols-2`}>
                      <button
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, mounting: 'recessed' }))}
                        className={segItemCls(config.mounting === 'recessed')}
                      >
                        Embutido
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, mounting: 'surface' }))}
                        className={segItemCls(config.mounting === 'surface')}
                      >
                        Superficie
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className={`block text-[11px] font-medium mb-1.5 ${mutedText}`}>Grado IP</span>
                    <div className={`${segmentedTrackCls} w-full grid grid-cols-2`}>
                      <button
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, ipRating: 'IP40' }))}
                        className={segItemCls(config.ipRating === 'IP40')}
                      >
                        IP40
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, ipRating: 'IP65' }))}
                        className={segItemCls(config.ipRating === 'IP65')}
                      >
                        IP65
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className={`block text-[11px] font-medium mb-1.5 ${mutedText}`}>Capacidad (mód.)</span>
                    <div className={`${segmentedTrackCls} w-full grid grid-cols-6`}>
                      {capacityOptions.map((opt) => (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, capacityModules: opt.value }))}
                          className={`${segItemCls(config.capacityModules === opt.value)} !px-1 text-[11.5px] tabular-nums`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {switchRow(
                    'Relé Crepuscular RC1',
                    'Apaga zonas ventana en modo Día',
                    config.includeTwilightRelay,
                    (v) => setConfig((p) => ({ ...p, includeTwilightRelay: v }))
                  )}
                  {switchRow(
                    'Descargador DPS Tipo 2',
                    'Protección contra sobretensiones',
                    config.includeSpd,
                    (v) => setConfig((p) => ({ ...p, includeSpd: v }))
                  )}
                  {switchRow(
                    'Contactor Silencioso KM1',
                    'Conmutación sin zumbido para LEDs',
                    config.includeSilentContactor,
                    (v) => setConfig((p) => ({ ...p, includeSilentContactor: v }))
                  )}
                  {switchRow(
                    'Emergencia Independiente EM',
                    'Aguas arriba del diferencial ID1',
                    config.separateEmergency,
                    (v) => setConfig((p) => ({ ...p, separateEmergency: v }))
                  )}
                </div>
              </div>
            )}

            {/* Elevación física 1:1 interactiva del gabinete DIN */}
            <div className={`rounded-2xl border p-2.5 sm:p-3 overflow-x-auto ${subtleSurfaceCls}`}>
              <LightingPanelBoardSvg
                board={board}
                isDark={isDark}
                selectedModuleId={selectedModuleId}
                onToggleModule={handleToggleModule}
                onTestRcd={handleTestRcd}
                onSelectModule={setSelectedModuleId}
                svgRef={boardSvgRef}
              />
            </div>

            {/* Inspector compacto del módulo seleccionado (si existe) */}
            {selectedModule && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-[12px] ${subtleSurfaceCls}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      selectedModule.isTripped
                        ? 'bg-red-500'
                        : selectedModule.autoOpenedByDaylight
                        ? 'bg-amber-500'
                        : selectedModule.isEnergized
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span className={`font-semibold ${primaryText}`}>{selectedModule.tag}</span>
                  <span className={`truncate ${mutedText}`}>{selectedModule.description}</span>
                </div>
                <div className={`flex items-center gap-3 tabular-nums font-medium ${mutedText}`}>
                  <span>{selectedModule.polesLabel} · {selectedModule.ratingLabel}</span>
                  {selectedModule.watts !== undefined && <span>{Math.round(selectedModule.watts)} W</span>}
                  {selectedModule.cableLabel && <span>{selectedModule.cableLabel}</span>}
                </div>
              </div>
            )}

            {/* Barra de KPIs normativos AEA 90364 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className={`rounded-xl border px-3 py-2.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11px] ${mutedText}`}>Ocupación DIN</div>
                <div className={`text-[14.5px] font-semibold tabular-nums mt-0.5 ${primaryText}`}>
                  {board.usedModules} / {board.capacityModules} mód.
                </div>
              </div>
              <div className={`rounded-xl border px-3 py-2.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11px] ${mutedText}`}>Reserva AEA</div>
                <div
                  className={`text-[14.5px] font-semibold tabular-nums mt-0.5 ${
                    board.reserveOk
                      ? isDark
                        ? 'text-[#30D158]'
                        : 'text-emerald-600'
                      : isDark
                      ? 'text-[#FF9F0A]'
                      : 'text-amber-600'
                  }`}
                >
                  {board.reservePct}% ({board.reserveModules} lib.)
                </div>
              </div>
              <div className={`rounded-xl border px-3 py-2.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11px] ${mutedText}`}>Potencia Activa</div>
                <div className={`text-[14.5px] font-semibold tabular-nums mt-0.5 ${primaryText}`}>
                  {board.activeWatts} W{' '}
                  <span className={`text-[11.5px] font-normal ${mutedText}`}>/ {board.totalInstalledWatts} W</span>
                </div>
              </div>
              <div className={`rounded-xl border px-3 py-2.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11px] ${mutedText}`}>Verificación</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {board.overallOk ? (
                    <>
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#30D158]' : 'text-emerald-600'}`} />
                      <span className={`text-[13px] font-semibold ${isDark ? 'text-[#30D158]' : 'text-emerald-700'}`}>
                        Cumple AEA
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#FF9F0A]' : 'text-amber-600'}`} />
                      <span className={`text-[13px] font-semibold ${isDark ? 'text-[#FF9F0A]' : 'text-amber-700'}`}>
                        Revisar
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {board.warnings.length > 0 && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-[12px] space-y-1 ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-400/25 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {board.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* COLUMNA DERECHA: Switcher Apple [ Unifilar | Mini-Planta | Materiales ] */}
          <section className={`xl:col-span-5 ${cardCls} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div
                className={`${segmentedTrackCls} w-full sm:w-auto grid grid-cols-3`}
                role="tablist"
                aria-label="Vista secundaria del tablero de iluminación"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'unifilar'}
                  onClick={() => setRightTab('unifilar')}
                  className={segItemCls(rightTab === 'unifilar')}
                >
                  Unifilar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'miniplan'}
                  onClick={() => setRightTab('miniplan')}
                  className={segItemCls(rightTab === 'miniplan')}
                >
                  Mini-Planta
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'materials'}
                  onClick={() => setRightTab('materials')}
                  className={segItemCls(rightTab === 'materials')}
                >
                  Materiales
                </button>
              </div>

              {board.daylightSavingsPct > 0 && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold tabular-nums ${
                    isDark
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                  }`}
                >
                  Ahorro solar {board.daylightSavingsPct}%
                </span>
              )}
            </div>

            {/* TAB 1: Esquema Unifilar Sincronizado */}
            {rightTab === 'unifilar' && (
              <div className="space-y-3">
                <div className={`rounded-2xl border p-2.5 overflow-x-auto ${subtleSurfaceCls}`}>
                  <LightingPanelUnifilarSvg
                    board={board}
                    isDark={isDark}
                    onToggleModule={handleToggleModule}
                    onTestRcd={handleTestRcd}
                  />
                </div>
                <div className={`flex flex-wrap items-center justify-between gap-2 text-[12px] px-1 ${mutedText}`}>
                  <span className="tabular-nums">
                    Acometida: <strong className={primaryText}>{board.feederCableLabel}</strong> · Q0 C{board.mainInA}
                  </span>
                  <span>Clic en Q0, ID1 o circuitos para simular corte</span>
                </div>
              </div>
            )}

            {/* TAB 2: Mini-Planta Simuladora */}
            {rightTab === 'miniplan' && (
              <div className="space-y-3.5">
                <div className={`rounded-2xl border p-2 overflow-hidden ${subtleSurfaceCls}`}>
                  <LightingPanelMiniPlanSvg
                    rooms={rooms}
                    luminaires={luminaires}
                    board={board}
                    isDark={isDark}
                    onToggleModule={handleToggleModule}
                  />
                </div>

                {/* Chips interactivos de circuitos en tiempo real */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className={`font-medium ${mutedText}`}>Circuitos del tablero (clic para operar)</span>
                    <span className={`tabular-nums font-medium ${primaryText}`}>
                      {fmtEs(board.activeAmps, 2)} A · {board.activeWatts} W
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {board.branches.map((br) => (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() => handleToggleModule(br.moduleId)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-all active:scale-[0.98] ${
                          br.isEnergized
                            ? isDark
                              ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200'
                              : 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                            : br.autoOpenedByDaylight
                            ? isDark
                              ? 'bg-amber-500/12 border-amber-400/30 text-amber-200'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                            : isDark
                            ? 'bg-white/[0.04] border-white/[0.08] text-[#98989D]'
                            : 'bg-[#F5F6F9] border-black/[0.07] text-[#6E6E73]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            br.isEnergized
                              ? 'bg-emerald-500'
                              : br.autoOpenedByDaylight
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        <span className="font-semibold">{br.tag}</span>
                        <span className="tabular-nums opacity-80">{br.watts} W</span>
                        <span className="text-[10.5px] uppercase opacity-75">
                          {br.isEnergized ? 'ON' : br.autoOpenedByDaylight ? 'Auto Día' : 'OFF'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Lista de Materiales DIN */}
            {rightTab === 'materials' && (
              <div className="space-y-3">
                <div className={`rounded-2xl border overflow-hidden ${subtleSurfaceCls}`}>
                  <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr
                          className={`border-b text-[11px] uppercase tracking-wider ${
                            isDark
                              ? 'border-white/[0.08] text-[#98989D] bg-white/[0.03]'
                              : 'border-black/[0.06] text-[#6E6E73] bg-black/[0.02]'
                          }`}
                        >
                          <th className="py-2.5 px-3 font-medium">Ítem</th>
                          <th className="py-2.5 px-3 font-medium">Descripción</th>
                          <th className="py-2.5 px-3 font-medium text-right">Cant.</th>
                        </tr>
                      </thead>
                      <tbody className={isDark ? 'divide-y divide-white/[0.06]' : 'divide-y divide-black/[0.05]'}>
                        {bomItems.map((item) => (
                          <tr key={item.code}>
                            <td className={`py-2.5 px-3 font-semibold tabular-nums whitespace-nowrap ${primaryText}`}>
                              {item.code}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className={`font-medium ${primaryText}`}>{item.description}</div>
                              <div className={`text-[11px] ${mutedText}`}>{item.spec}</div>
                            </td>
                            <td className={`py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${primaryText}`}>
                              {item.qty} {item.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className={mutedText}>
                    Pérdida térmica est.: <strong className={`tabular-nums ${primaryText}`}>{fmtEs(board.powerLossW, 1)} W</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium border transition-colors ${
                      isDark
                        ? 'bg-white/[0.06] border-white/[0.10] text-[#F5F5F7] hover:bg-white/[0.10]'
                        : 'bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-[#F5F6F9]'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Exportar CSV</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
