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

  const selectCls = isDark
    ? 'h-7 px-2.5 rounded-full bg-[#1C1C1E] border border-white/[0.10] text-[#F5F5F7] font-medium text-[11px] outline-none focus:border-[#0A84FF]'
    : 'h-7 px-2.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] font-medium text-[11px] outline-none focus:border-[#0066CC]';

  const subtleBtn = isDark
    ? 'h-7 px-2.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[#E5E5EA] hover:bg-white/[0.12] font-medium text-[11px] transition-colors'
    : 'h-7 px-2.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.04] font-medium text-[11px] transition-colors';

  const activeBtn = isDark
    ? 'h-7 px-2.5 rounded-full bg-[#0A84FF] border border-transparent text-white font-medium text-[11px] shadow-sm transition-colors'
    : 'h-7 px-2.5 rounded-full bg-[#0066CC] border border-transparent text-white font-medium text-[11px] shadow-sm transition-colors';

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 w-full overflow-hidden p-2.5 sm:p-3 gap-2.5 text-xs ${isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'}`}>
      {/* Barra Flotante Limpia del Tablero 2D */}
      <div
        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 rounded-2xl border shrink-0 ${
          isDark
            ? 'bg-[#141416] border-white/[0.08]'
            : 'bg-[#F5F5F7] border-black/[0.06]'
        }`}
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
          <span
            className={`font-mono tabular-nums font-semibold text-[11.5px] whitespace-nowrap px-2.5 py-0.5 rounded-full ${
              isDark ? 'bg-white/[0.07] text-[#F5F5F7]' : 'bg-white text-[#1D1D1F] border border-black/[0.06]'
            }`}
          >
            {panelLayout.cabinetWidthMm}×{panelLayout.cabinetHeightMm} mm
          </span>

          <label className="flex items-center gap-1.5" title="Marca comercial de aparamenta DIN">
            <Tag className={`w-3.5 h-3.5 hidden sm:inline ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`} />
            <select
              aria-label="Marca de Aparamenta"
              value={panelConfig.brand || 'schneider'}
              onChange={(e) => updatePanelConfig({ brand: e.target.value as SwitchgearBrand })}
              className={selectCls}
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
            className={`${selectCls} max-w-[125px] sm:max-w-none`}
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
            className={`flex items-center gap-1.5 touch-manipulation ${showConfig ? activeBtn : subtleBtn}`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Configurar</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            onClick={() => setSimRunning(!simRunning)}
            className={`h-7 px-3 rounded-full font-medium text-[11px] flex items-center gap-1.5 transition-colors touch-manipulation ${
              simRunning
                ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                : 'bg-[#16A34A] hover:bg-[#15803D] text-white'
            }`}
          >
            {simRunning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{simRunning ? 'Stop' : 'Simular'}</span>
          </button>

          <button
            onClick={() => setShowWiring(!showWiring)}
            aria-label="Mostrar u ocultar conductores"
            title="Mostrar/Ocultar Conductores"
            className={`flex items-center gap-1 touch-manipulation ${showWiring ? activeBtn : subtleBtn}`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Cables</span>
          </button>

          <div
            className={`flex items-center rounded-full border overflow-hidden h-7 ${
              isDark ? 'bg-[#1C1C1E] border-white/[0.10]' : 'bg-white border-black/[0.08]'
            }`}
          >
            <button onClick={() => zoomStep(-1)} aria-label="Alejar" className={`px-2 h-full ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'}`} title="Alejar">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setVt(DEFAULT_VT)}
              aria-label="Restablecer zoom 100%"
              className={`px-2 h-full text-[10.5px] font-mono tabular-nums font-medium flex items-center gap-1 ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'}`}
              title="Encuadrar 100%"
            >
              <Maximize2 className="w-3 h-3 opacity-60" /> {Math.round(vt.scale * 100)}%
            </button>
            <button onClick={() => zoomStep(1)} aria-label="Acercar" className={`px-2 h-full ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'}`} title="Acercar">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleExportPanelDxf()}
            aria-label="Exportar Tablero DXF"
            title="Exportar Tablero 2D en AutoCAD (.dxf)"
            className={`flex items-center gap-1 touch-manipulation ${subtleBtn}`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>DXF</span>
          </button>

          <button
            onClick={() => setShowLegend((v) => !v)}
            aria-label="Mostrar u ocultar leyenda"
            title="Mostrar/Ocultar Leyenda de Conductores"
            className={`hidden sm:flex items-center gap-1 touch-manipulation ${showLegend ? activeBtn : subtleBtn}`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Leyenda</span>
          </button>
        </div>
      </div>

      {/* Panel Desplegable de Configuración */}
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
            isDark={isDark}
          />
        </div>
      )}

      {(panelLayout.safetyWarnings.length > 0 || geo.hasPhysicalOverflow) && (
        <div
          className={`px-3 py-2 rounded-2xl border flex flex-wrap gap-2.5 shrink-0 text-[11px] ${
            isDark
              ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/35 text-[#FFD60A]'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {geo.hasPhysicalOverflow && (
            <span className="flex items-center gap-1.5 text-[#DC2626] dark:text-[#FF453A] font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              DESBORDE FÍSICO (Escala 1:1): aumente el formato del gabinete ({panelLayout.cabinetWidthMm}×{panelLayout.cabinetHeightMm}mm).
            </span>
          )}
          {panelLayout.safetyWarnings.map((w, i) => (
            <span key={i} className="flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 shrink-0" /> {w}
            </span>
          ))}
        </div>
      )}

      {/* Área Interactiva de Tablero 2D */}
      <div
        className={`flex-1 min-h-0 w-full overflow-hidden rounded-2xl border flex flex-col relative ${
          isDark
            ? 'border-white/[0.08] bg-[#101114]'
            : 'border-black/[0.08] bg-[#16181D] shadow-[0_8px_30px_rgba(0,0,0,0.06)]'
        }`}
      >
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
          <div className="flex flex-wrap items-center px-3.5 py-2 text-[10.5px] font-mono text-[#D1D1D6] bg-[#141416]/90 backdrop-blur-xl border-t border-white/[0.08] shrink-0 gap-3">
            {[['#92400e', 'L1'], ['#1e293b', 'L2'], ['#64748b', 'L3'], ['#38bdf8', 'N'], ['#16a34a', 'PE'], ['#dc2626', 'Mando']].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full" style={{ background: c }} />
                {l}
              </span>
            ))}
          </div>
        )}
      </div>

      {showBomTable && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 max-h-44 overflow-y-auto shrink-0">
          <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#141416] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
            <div className="font-semibold mb-2 text-[11.5px]">Conductores ({routed.length})</div>
            <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[10px]">
              {routed.map((w) => (
                <div key={w.id} className={`flex items-center gap-2 px-2 py-1 rounded-lg ${isDark ? 'bg-white/[0.04]' : 'bg-white'}`}>
                  <span className="w-2.5 h-1 rounded-full shrink-0" style={{ background: w.color }} />
                  <span className="truncate">{w.label}</span>
                  <span className="ml-auto text-[#0066CC] dark:text-[#2997FF] shrink-0">{w.sectionMm2} mm²</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#141416] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
            <div className="font-semibold mb-2 text-[11.5px]">Cablecanales y BOM ({panelLayout.bom?.length || 0})</div>
            <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[10px]">
              {ductStats.map((ds) => (
                <div key={ds.id} className={`flex justify-between px-2 py-1 rounded-lg ${isDark ? 'bg-white/[0.04]' : 'bg-white'}`}>
                  <span>{ds.label} ({ds.widthMm}mm)</span>
                  <span className="tabular-nums font-semibold">{ds.fillPercent}%</span>
                </div>
              ))}
              {(panelLayout.bom || []).map((b) => (
                <div key={b.tag} className={`flex justify-between px-2 py-1 rounded-lg ${isDark ? 'bg-white/[0.04]' : 'bg-white'}`}>
                  <span className="font-semibold">{b.tag}</span>
                  <span className="tabular-nums opacity-80">{b.widthMm}mm · {b.powerLossW}W</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
