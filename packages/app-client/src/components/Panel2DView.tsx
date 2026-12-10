import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { ShieldAlert, Cable, Settings, ZoomIn, ZoomOut, Maximize2, Play, Square, Tag, Eye, FileCode2 } from 'lucide-react';
import { showToast } from '../utils/toastBus';
import type { CabinetPreset, SwitchgearBrand } from '@cad/shared-schemas';
import { useCadStore } from '../store/useCadStore';
import { PanelCanvasSvg } from './PanelCanvasSvg';
import { DuctControls } from './DuctControls';
import { buildPanelGeometry, computeAutoDuct } from '../panel/panelGeometry';
import { routePanelWiresWithStats } from '../panel/panelWireRouter';
import { SWITCHGEAR_BRAND_LIST } from '../panel/brandCatalog';

interface ViewTransform {
  scale: number;
  tx: number;
  ty: number;
}

const DEFAULT_VT: ViewTransform = { scale: 1, tx: 0, ty: 0 };

export const Panel2DView: React.FC = () => {
  const {
    theme, netlist, simResult, simRunning, setSimRunning, panelConfig, updatePanelConfig,
    ductConfig, updateDuctConfig,
    panelLayout, nudgeRailComponent, moveComponentToRail, toggleComponentAction, setMomentaryPress, recalculatePanelLayout,
  } = useCadStore();

  const [showWiring, setShowWiring] = useState(true);
  const [showThermal, setShowThermal] = useState(false);
  const [showBomTable, setShowBomTable] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [vt, setVt] = useState<ViewTransform>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? { scale: 1.95, tx: -4, ty: -330 } : DEFAULT_VT
  );

  const viewportRef = useRef<HTMLDivElement>(null);
  const vtRef = useRef<ViewTransform>(DEFAULT_VT);
  vtRef.current = vt;
  const panStateRef = useRef<{ active: boolean; startX: number; startY: number; initTx: number; initTy: number } | null>(null);
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number; initScale: number; initTx: number; initTy: number } | null>(null);

  const isDark = theme === 'dark';

  const ductEffective = useMemo(
    () => (ductConfig.mode === 'auto' && panelConfig.layoutMode === 'auto' ? computeAutoDuct(netlist, panelLayout.dinRails.length, ductConfig) : ductConfig),
    [ductConfig, panelConfig.layoutMode, netlist, panelLayout.dinRails.length]
  );
  const geo = useMemo(() => buildPanelGeometry(panelLayout, netlist, ductEffective), [panelLayout, netlist, ductEffective]);
  const { wires: routed, ductStats } = useMemo(
    () => routePanelWiresWithStats(geo, netlist, simResult.wirePotentials),
    [geo, netlist, simResult.wirePotentials]
  );

  const handleExportPanelDxf = async () => {
    try {
      const { generatePanelDxf, downloadDxfFile } = await import('../blueprint/dxfExporter');
      const dxf = generatePanelDxf(geo, routed, panelLayout, panelConfig.brand);
      downloadDxfFile(dxf, `tablero-2d-${panelConfig.brand || 'aea'}.dxf`);
      showToast('Plano Tablero 2D (.dxf) exportado', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar DXF del tablero', 'error');
    }
  };

  // Zoom continuo con rueda del mouse centrado en el cursor (non-passive)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      setVt((prev) => {
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        const nextScale = Math.max(0.45, Math.min(4.5, Math.round(prev.scale * factor * 100) / 100));
        if (Math.abs(nextScale - prev.scale) < 0.005) return prev;
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          tx: Math.round(cx - (cx - prev.tx) * ratio),
          ty: Math.round(cy - (cy - prev.ty) * ratio),
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const zoomStep = useCallback((dir: 1 | -1) => {
    const el = viewportRef.current;
    const cx = el ? el.clientWidth / 2 : 300;
    const cy = el ? el.clientHeight / 2 : 200;
    setVt((prev) => {
      const nextScale = Math.max(0.45, Math.min(4.5, Math.round((prev.scale + dir * 0.25) * 100) / 100));
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        tx: Math.round(cx - (cx - prev.tx) * ratio),
        ty: Math.round(cy - (cy - prev.ty) * ratio),
      };
    });
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement)?.closest('.cursor-pointer')) return;
    panStateRef.current = { active: true, startX: e.clientX, startY: e.clientY, initTx: vt.tx, initTy: vt.ty };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const p = panStateRef.current;
    if (!p?.active) return;
    setVt((prev) => ({
      ...prev,
      tx: Math.round(p.initTx + (e.clientX - p.startX)),
      ty: Math.round(p.initTy + (e.clientY - p.startY)),
    }));
  };

  const stopPan = () => { panStateRef.current = null; };

  const handleTouchStart = (e: React.TouchEvent) => {
    const el = viewportRef.current;
    if (!el) return;
    if (e.touches.length === 2) {
      panStateRef.current = null;
      const [a, b] = [e.touches[0], e.touches[1]];
      const rect = el.getBoundingClientRect();
      pinchStateRef.current = {
        dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
        midX: (a.clientX + b.clientX) / 2 - rect.left,
        midY: (a.clientY + b.clientY) / 2 - rect.top,
        initScale: vt.scale,
        initTx: vt.tx,
        initTy: vt.ty,
      };
    } else if (e.touches.length === 1 && !(e.target as HTMLElement)?.closest('.cursor-pointer')) {
      const t = e.touches[0];
      panStateRef.current = { active: true, startX: t.clientX, startY: t.clientY, initTx: vt.tx, initTy: vt.ty };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const pinch = pinchStateRef.current;
    if (pinch && e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      const nextScale = Math.max(0.45, Math.min(4.5, Math.round(pinch.initScale * (dist / Math.max(1, pinch.dist)) * 100) / 100));
      const ratio = nextScale / pinch.initScale;
      setVt({
        scale: nextScale,
        tx: Math.round(pinch.midX - (pinch.midX - pinch.initTx) * ratio),
        ty: Math.round(pinch.midY - (pinch.midY - pinch.initTy) * ratio),
      });
      return;
    }
    const p = panStateRef.current;
    if (p?.active && e.touches.length === 1) {
      const t = e.touches[0];
      setVt((prev) => ({
        ...prev,
        tx: Math.round(p.initTx + (t.clientX - p.startX)),
        ty: Math.round(p.initTy + (t.clientY - p.startY)),
      }));
    }
  };

  const handleTouchEnd = () => {
    panStateRef.current = null;
    pinchStateRef.current = null;
  };

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 w-full overflow-hidden p-1.5 sm:p-2 gap-1.5 text-xs ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Barra Principal Limpia del Tablero 2D */}
      <div className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border shrink-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300'}`}>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="font-bold text-amber-400 text-[11px] sm:text-xs whitespace-nowrap">
            {panelLayout.cabinetWidthMm}×{panelLayout.cabinetHeightMm}mm
          </span>

          <label className="flex items-center gap-1" title="Marca comercial de aparamenta DIN">
            <Tag className="w-3.5 h-3.5 text-sky-400 hidden sm:inline" />
            <select
              aria-label="Marca de Aparamenta"
              value={panelConfig.brand || 'schneider'}
              onChange={(e) => updatePanelConfig({ brand: e.target.value as SwitchgearBrand })}
              className="px-1.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-white font-semibold text-[11px]"
            >
              {SWITCHGEAR_BRAND_LIST.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </label>

          <select
            aria-label="Formato de Gabinete"
            value={panelConfig.cabinetPreset}
            onChange={(e) => updatePanelConfig({ cabinetPreset: e.target.value as CabinetPreset })}
            className="px-1.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-amber-200 font-semibold text-[11px] max-w-[112px] sm:max-w-none"
          >
            <option value="auto">Gabinete Auto</option>
            <option value="compact_350x450">350×450 mm</option>
            <option value="vertical_400x700">400×700 mm</option>
            <option value="standard_600x800">600×800 mm</option>
            <option value="wide_850x550">850×550 mm</option>
            <option value="industrial_800x1000">800×1000 mm</option>
            <option value="modular_1000x1200">1000×1200 mm</option>
            <option value="custom">Personalizado</option>
          </select>

          <button
            type="button"
            aria-label="Configurar tablero"
            title="Configurar tablero"
            onClick={() => setShowConfig((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 border touch-manipulation ${
              showConfig ? 'bg-sky-600 text-white border-sky-400' : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Configurar</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            onClick={() => setSimRunning(!simRunning)}
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 touch-manipulation ${
              simRunning ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-emerald-700'
            }`}
          >
            {simRunning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{simRunning ? 'Stop' : 'Simular'}</span>
          </button>

          <button
            onClick={() => setShowWiring(!showWiring)}
            aria-label="Mostrar u ocultar conductores"
            title="Mostrar/Ocultar Conductores"
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 touch-manipulation ${showWiring ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400'}`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Cables</span>
          </button>

          <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
            <button onClick={() => zoomStep(-1)} aria-label="Alejar" className="p-1.5 hover:bg-slate-700 text-slate-200" title="Alejar"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button onClick={() => setVt(DEFAULT_VT)} aria-label="Restablecer zoom 100%" className="px-2 py-1 text-[10.5px] font-mono font-bold text-white hover:bg-slate-700 flex items-center gap-1" title="Encuadrar 100%">
              <Maximize2 className="w-3 h-3" /> {Math.round(vt.scale * 100)}%
            </button>
            <button onClick={() => zoomStep(1)} aria-label="Acercar" className="p-1.5 hover:bg-slate-700 text-slate-200" title="Acercar"><ZoomIn className="w-3.5 h-3.5" /></button>
          </div>

          <button
            type="button"
            onClick={() => void handleExportPanelDxf()}
            aria-label="Exportar Tablero DXF"
            title="Exportar Tablero 2D en AutoCAD (.dxf)"
            className="px-2 py-1 rounded-lg font-semibold flex items-center gap-1 touch-manipulation bg-slate-800 text-emerald-300 hover:bg-slate-700 border border-slate-700"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>DXF</span>
          </button>

          <button
            onClick={() => setShowLegend((v) => !v)}
            aria-label="Mostrar u ocultar leyenda"
            title="Mostrar/Ocultar Leyenda de Conductores"
            className={`hidden sm:flex px-2 py-1 rounded-lg font-semibold items-center gap-1 touch-manipulation ${
              showLegend ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Leyenda</span>
          </button>
        </div>
      </div>

      {/* Panel Desplegable de Configuración (Rieles, Trafo, Cablecanales, Instrumentos Analógicos) */}
      {showConfig && (
        <div className="shrink-0">
          <DuctControls
            config={ductConfig} effective={ductEffective} panelConfig={panelConfig}
            railCount={panelLayout.dinRails.length} ductStats={ductStats} estTempC={panelLayout.estimatedInternalTempC}
            showThermal={showThermal} showBomTable={showBomTable}
            onToggleThermal={() => setShowThermal((v) => !v)}
            onToggleBomTable={() => setShowBomTable((v) => !v)}
            onChangeDuct={updateDuctConfig}
            onUpdatePanel={updatePanelConfig}
            onAutoOptimize={recalculatePanelLayout}
          />
        </div>
      )}

      {(panelLayout.safetyWarnings.length > 0 || geo.hasPhysicalOverflow) && (
        <div className="px-2.5 py-1.5 rounded-lg bg-amber-950/70 border border-amber-500 text-amber-200 flex flex-wrap gap-2 shrink-0 text-[10px]">
          {geo.hasPhysicalOverflow && (
            <span className="flex items-center gap-1 text-rose-300 font-bold">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              DESBORDE FÍSICO (Escala 1:1): aumente el formato del gabinete ({panelLayout.cabinetWidthMm}×{panelLayout.cabinetHeightMm}mm).
            </span>
          )}
          {panelLayout.safetyWarnings.map((w, i) => <span key={i} className="flex items-center gap-1"><ShieldAlert className="w-3 h-3 text-amber-400" /> {w}</span>)}
        </div>
      )}

      {/* Área Interactiva de Tablero 2D con Zoom Rueda Mouse / Pinch / Pan */}
      <div className="flex-1 min-h-0 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col relative">
        <div
          ref={viewportRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopPan}
          onMouseLeave={stopPan}
          onDoubleClick={() => setVt(DEFAULT_VT)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex-1 min-h-0 w-full overflow-hidden relative cursor-grab active:cursor-grabbing touch-none"
        >
          <div
            style={{
              transform: `translate(${vt.tx}px, ${vt.ty}px) scale(${vt.scale})`,
              transformOrigin: '0 0',
              width: '100%',
              height: '100%',
            }}
          >
            <PanelCanvasSvg
              geo={geo} wires={routed} ductStats={ductStats} netlist={netlist} simResult={simResult}
              doorComponents={panelLayout.doorComponents} brand={panelConfig.brand}
              showWires={showWiring} showThermal={showThermal}
              onToggle={toggleComponentAction} onMomentaryPress={setMomentaryPress}
              onNudge={nudgeRailComponent} onMoveRail={moveComponentToRail} onUpdateDuct={updateDuctConfig}
            />
          </div>
        </div>

        {showLegend && (
          <div className="flex flex-wrap items-center px-2.5 py-1 text-[9.5px] font-mono text-slate-400 bg-slate-950/90 border-t border-slate-800 shrink-0 gap-2">
            {[['#92400e', 'L1'], ['#1e293b', 'L2'], ['#64748b', 'L3'], ['#38bdf8', 'N'], ['#16a34a', 'PE'], ['#dc2626', 'Mando']].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1"><span className="w-2.5 h-1 rounded" style={{ background: c }} />{l}</span>
            ))}
          </div>
        )}
      </div>

      {showBomTable && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 max-h-40 overflow-y-auto shrink-0">
          <div className="p-2 rounded-lg border bg-slate-900 border-slate-800">
            <div className="font-bold text-sky-400 mb-1 text-[11px]">Conductores ({routed.length})</div>
            <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[9.5px]">
              {routed.map((w) => <div key={w.id} className="flex items-center gap-1.5 p-0.5 rounded bg-slate-800/60"><span className="w-2.5 h-1 rounded shrink-0" style={{ background: w.color }} /><span className="text-amber-300 truncate">{w.label}</span><span className="ml-auto text-emerald-300 shrink-0">{w.sectionMm2}mm²</span></div>)}
            </div>
          </div>
          <div className="p-2 rounded-lg border bg-slate-900 border-slate-800">
            <div className="font-bold text-emerald-400 mb-1 text-[11px]">Cablecanales y BOM ({panelLayout.bom?.length || 0})</div>
            <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[9.5px]">
              {ductStats.map((ds) => <div key={ds.id} className="flex justify-between p-0.5 rounded bg-slate-800/90 text-sky-300"><span>{ds.label} ({ds.widthMm}mm)</span><span>{ds.fillPercent}%</span></div>)}
              {(panelLayout.bom || []).map((b) => <div key={b.tag} className="flex justify-between p-0.5 rounded bg-slate-800/60"><span className="font-bold">{b.tag}</span><span>{b.widthMm}mm | {b.powerLossW}W</span></div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
