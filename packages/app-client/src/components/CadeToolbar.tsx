import React, { useMemo, useRef, useState } from 'react';
import {
  Play, Square, Pause, Sun, Moon, Search, Plus, X, Blocks, BookmarkPlus, Trash2,
  MousePointer, Cable, Layers, Eraser, Undo2, Redo2, FilePlus2, Maximize2, Workflow, ChevronDown,
} from 'lucide-react';
import { ALL_IEC_SYMBOLS, getCustomSymbols } from '@cad/symbol-assets';
import type { SymbolMeta, Component } from '@cad/shared-schemas';
import type { ToolMode } from '../store/useCadStore';
import { BUILTIN_MACROS, loadCustomMacros, deleteCustomMacro, type MacroBlock } from '../macros/macroLibrary';
import { IecPowerSvg } from './IecPowerSvg';
import { IecControlSvg } from './IecControlSvg';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { MobileBottomSheet } from './MobileBottomSheet';

export interface CadeToolbarProps {
  simRunning: boolean; onPlay: () => void; onStop: () => void; onPause: () => void;
  onStep?: () => void; onShortTest?: () => void; elapsedMs: number; hasShortCircuit: boolean;
  paperWhite: boolean; onTogglePaper: () => void;
  toolMode: ToolMode; onSetToolMode: (m: ToolMode) => void;
  pendingSymbol: SymbolMeta | null; onSelectSymbol: (sym: SymbolMeta) => void;
  onQuickInsertSymbol: (sym: SymbolMeta) => void;
  onInsertMacro?: (macro: MacroBlock) => void;
  onSaveSheetAsMacro?: (name: string) => void;
  onUndo: () => void; onRedo: () => void; onDuplicate?: () => void; onClearCanvas: () => void;
  onFitView?: () => void; onResetWireRoutes?: () => void;
  onOpenBlueprint?: () => void;
  mobilePaletteOpen?: boolean; onToggleMobilePalette?: (open: boolean) => void;
  customSymbols?: SymbolMeta[];
  isDark?: boolean;
}

const CADE_GROUPS: { id: string; label: string; symbolIds: string[] }[] = [
  { id: 'sources', label: 'Alimentaciones', symbolIds: ['power-source-3ph', 'power-line-l', 'power-line-n', 'power-source-dc', 'transformer-1ph', 'rectifier-bridge'] },
  { id: 'breakers', label: 'Protecciones', symbolIds: ['motor-breaker-qm', 'mcb-1p', 'mcb-2p', 'mcb-3p', 'mcb-4p', 'rcd-2p', 'rcd-4p', 'thermal-relay', 'fuse-1p', 'fuse-3p'] },
  { id: 'contactors', label: 'Contactores', symbolIds: ['contactor-1p', 'contactor-2p', 'contactor-3p', 'contactor-4p', 'solid-state-relay'] },
  { id: 'motors', label: 'Motores', symbolIds: ['motor-3ph-3t', 'motor-3ph-6t', 'motor-1ph', 'motor-dc'] },
  { id: 'sensors', label: 'Sensores', symbolIds: ['sensor-inductive', 'sensor-capacitive', 'sensor-photoelectric', 'sensor-pressure', 'sensor-thermostat', 'sensor-level', 'phase-failure-relay'] },
  { id: 'contacts', label: 'Aux / Temp', symbolIds: ['aux-contact-no', 'aux-contact-nc', 'timer-contact-no', 'timer-contact-nc', 'thermal-contact-nc', 'thermal-contact-no'] },
  { id: 'actuators', label: 'Pulsadores', symbolIds: ['pushbutton-no', 'pushbutton-nc', 'emergency-stop', 'selector-switch', 'limit-switch'] },
  { id: 'coils', label: 'Bobinas / PLC', symbolIds: ['coil-a1-a2', 'coil-timer-on', 'coil-timer-off', 'coil-brake', 'timer-on-delay', 'pilot-light', 'acoustic-buzzer', 'plc-mini-relay'] },
  { id: 'meters', label: 'Medidores', symbolIds: ['current-transformer-ti', 'selector-ammeter', 'selector-voltmeter', 'meter-ammeter', 'meter-voltmeter', 'meter-freq', 'meter-cosphi'] },
  { id: 'unifilar', label: 'Unifilar', symbolIds: ['unifilar-source-3ph', 'unifilar-breaker-1p', 'unifilar-breaker-3p', 'unifilar-contactor-3p', 'unifilar-thermal-3p', 'unifilar-transformer', 'unifilar-motor-3ph'] },
  { id: 'fuses', label: 'Fusibles / Bornes', symbolIds: ['fuse-2p', 'fuse-4p', 'surge-arrester', 'terminal-block'] },
];

const CARD_LABELS: Record<string, string> = {
  'power-source-3ph': 'Red 3F+N+PE', 'power-line-l': 'Fase L1', 'power-line-n': 'Neutro N',
  'power-source-dc': 'Fuente +24V/0V', 'transformer-1ph': 'Trafo 220/24V', 'rectifier-bridge': 'Rectificador',
  'unifilar-source-3ph': 'Red Unif. 3~', 'unifilar-breaker-1p': 'Autom. Unif. 1P', 'unifilar-breaker-3p': 'Autom. Unif. 3P',
  'unifilar-contactor-3p': 'Cont. Unif. 3P', 'unifilar-thermal-3p': 'Térm. Unif. 3P', 'unifilar-transformer': 'Trafo Unif. 3~', 'unifilar-motor-3ph': 'Motor Unif. 3~',
  'fuse-1p': 'Fusible 1P', 'fuse-2p': 'Fusible 2P', 'fuse-3p': 'Fusible 3P', 'fuse-4p': 'Fusible 4P',
  'surge-arrester': 'Descargador DPS', 'terminal-block': 'Borne (X)',
  'motor-breaker-qm': 'Guardamotor Q1', 'mcb-1p': 'Térmica 1P', 'mcb-2p': 'Térmica 2P',
  'mcb-3p': 'Térmica 3P', 'mcb-4p': 'Térmica 4P', 'rcd-2p': 'Diferencial 2P', 'rcd-4p': 'Diferencial 4P', 'thermal-relay': 'Relé Térmico F1',
  'contactor-1p': 'Contactor 1P', 'contactor-2p': 'Contactor 2P', 'contactor-3p': 'Contactor 3P', 'contactor-4p': 'Contactor 4P', 'solid-state-relay': 'SSR 3P',
  'motor-3ph-3t': 'Motor 3~ (3B)', 'motor-3ph-6t': 'Motor 3~ Y/Δ', 'motor-1ph': 'Motor 1~', 'motor-dc': 'Motor CC',
  'sensor-inductive': 'Inductivo (B)', 'sensor-capacitive': 'Capacitivo (B)', 'sensor-photoelectric': 'Fotoeléctr. (B)',
  'sensor-pressure': 'Presostato (SP)', 'sensor-thermostat': 'Termostato (ST)', 'sensor-level': 'Nivel / Boya (SL)', 'phase-failure-relay': 'Vigil. Fases',
  'aux-contact-no': 'Aux. NA (13-14)', 'aux-contact-nc': 'Aux. NC (21-22)', 'timer-contact-no': 'Temp. NA (67-68)', 'timer-contact-nc': 'Temp. NC (55-56)',
  'thermal-contact-nc': 'Térm. NC (95-96)', 'thermal-contact-no': 'Térm. NA (97-98)',
  'pushbutton-no': 'Pulsador NA', 'pushbutton-nc': 'Pulsador NC', 'emergency-stop': 'Parada Emerg.',
  'selector-switch': 'Selector (3-4)', 'limit-switch': 'Fin Carrera', 'coil-a1-a2': 'Bobina KM',
  'coil-timer-on': 'Temp. TON', 'coil-timer-off': 'Temp. TOF', 'coil-brake': 'Electrofreno',
  'timer-on-delay': 'Bloque KT Y/Δ', 'pilot-light': 'Piloto LED', 'acoustic-buzzer': 'Zumbador', 'plc-mini-relay': 'PLC LOGO/Zelio',
  'current-transformer-ti': 'Trafo TI /5A', 'selector-ammeter': 'Sel. Amp. SA', 'selector-voltmeter': 'Sel. Volt. SV',
  'meter-ammeter': 'Amperím. (A)', 'meter-voltmeter': 'Voltím. (V)', 'meter-freq': 'Frecuenc. (Hz)', 'meter-cosphi': 'Cofím. (cosφ)',
};

const POWER_SYM_IDS = new Set([
  'power-source-3ph', 'power-line-l', 'power-line-n', 'power-source-dc', 'transformer-1ph', 'rectifier-bridge',
  'unifilar-source-3ph', 'unifilar-breaker-1p', 'unifilar-breaker-3p', 'unifilar-contactor-3p', 'unifilar-thermal-3p', 'unifilar-transformer', 'unifilar-motor-3ph',
  'fuse-1p', 'fuse-2p', 'fuse-3p', 'fuse-4p', 'surge-arrester', 'motor-breaker-qm', 'mcb-1p', 'mcb-2p', 'mcb-3p', 'mcb-4p',
  'rcd-2p', 'rcd-4p', 'thermal-relay', 'contactor-1p', 'contactor-2p', 'contactor-3p', 'contactor-4p', 'solid-state-relay',
  'motor-3ph-3t', 'motor-3ph-6t', 'motor-1ph', 'motor-dc', 'current-transformer-ti',
]);

const TRANSPARENT_DRAG_IMG = typeof Image !== 'undefined' ? (() => {
  const img = new Image();
  img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  return img;
})() : null;

export const CadeToolbar: React.FC<CadeToolbarProps> = ({
  simRunning, onPlay, onStop, onPause,
  elapsedMs, hasShortCircuit, paperWhite, onTogglePaper,
  toolMode, onSetToolMode, pendingSymbol, onSelectSymbol, onQuickInsertSymbol,
  onInsertMacro, onSaveSheetAsMacro,
  onUndo, onRedo, onClearCanvas, onFitView, onResetWireRoutes,
  mobilePaletteOpen = false, onToggleMobilePalette,
  customSymbols,
  isDark = false,
}) => {
  const [activeGroupId, setActiveGroupId] = useState<string>('sources');
  const [desktopPaletteOpen, setDesktopPaletteOpen] = useState<boolean>(false);
  const [toolsOpen, setToolsOpen] = useState<boolean>(false);
  const [macrosOpen, setMacrosOpen] = useState<boolean>(false);
  const [macroNameDraft, setMacroNameDraft] = useState<string>('Mi Bloque Guardado');
  const [customMacros, setCustomMacros] = useState<MacroBlock[]>(() => loadCustomMacros());
  const [query, setQuery] = useState<string>('');
  const toolsRef = useRef<HTMLDivElement>(null);
  const macrosRef = useRef<HTMLDivElement>(null);
  useDismissiblePopover('toolbar-tools', toolsOpen, () => setToolsOpen(false), toolsRef);
  useDismissiblePopover('toolbar-macros', macrosOpen, () => setMacrosOpen(false), macrosRef);
  const allMacros = useMemo(() => [...BUILTIN_MACROS, ...customMacros], [customMacros]);

  const resolvedCustomSymbols = useMemo(
    () => (customSymbols && customSymbols.length > 0 ? customSymbols : getCustomSymbols()),
    [customSymbols]
  );

  const visibleGroups = useMemo(
    () =>
      resolvedCustomSymbols.length > 0
        ? [...CADE_GROUPS, { id: 'custom', label: `Personalizados (${resolvedCustomSymbols.length})`, symbolIds: resolvedCustomSymbols.map((s) => s.id) }]
        : CADE_GROUPS,
    [resolvedCustomSymbols]
  );

  const groupSymbols = useMemo(() => {
    const q = query.trim().toLowerCase();
    const combined = [...ALL_IEC_SYMBOLS, ...resolvedCustomSymbols];
    if (q.length > 0) {
      return combined.filter((s) => {
        const lbl = (CARD_LABELS[s.id] || s.name).toLowerCase();
        return lbl.includes(q) || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      });
    }
    if (activeGroupId === 'custom') return resolvedCustomSymbols;
    const activeGroup = visibleGroups.find((g) => g.id === activeGroupId) || visibleGroups[0];
    return activeGroup.symbolIds
      .map((id) => combined.find((s) => s.id === id))
      .filter((s): s is SymbolMeta => Boolean(s));
  }, [activeGroupId, query, resolvedCustomSymbols, visibleGroups]);

  const subtleBtn = isDark
    ? 'bg-white/[0.06] text-[#E5E5EA] border-white/[0.08] hover:bg-white/[0.11] hover:text-white'
    : 'bg-white text-[#1D1D1F] border-black/[0.08] hover:bg-black/[0.04]';

  const activePill = isDark
    ? 'bg-[#0A84FF] text-white border-transparent shadow-sm'
    : 'bg-[#0066CC] text-white border-transparent shadow-sm';

  const toolBtn = (mode: ToolMode, label: string, icon: React.ReactNode, destructive = false) => {
    const isActive = toolMode === mode;
    const activeCls = destructive
      ? isDark
        ? 'bg-[#FF453A] text-white border-transparent shadow-sm'
        : 'bg-[#DC2626] text-white border-transparent shadow-sm'
      : activePill;
    return (
      <button
        onClick={() => onSetToolMode(mode)}
        title={label}
        className={`h-7 px-2.5 rounded-full text-[11px] font-medium flex items-center gap-1.5 border transition-colors touch-manipulation ${
          isActive ? activeCls : subtleBtn
        }`}
      >
        {icon} <span className="hidden sm:inline">{label}</span>
      </button>
    );
  };

  const renderPaletteCards = (isMobileSheet: boolean) => (
    <div
      className={
        isMobileSheet
          ? 'grid grid-cols-3 gap-2 p-2.5 overflow-y-auto max-h-[38dvh]'
          : `flex items-center gap-2 px-3 py-2 overflow-x-auto ${isDark ? 'bg-[#141416]' : 'bg-white'}`
      }
    >
      {groupSymbols.map((sym) => {
        const previewComp: Component = {
          id: sym.id, tag: sym.id, symbolId: sym.id, category: sym.category,
          state: { closed: false, energized: false, lit: false }, dinWidthMm: sym.dinWidthMm,
          powerLossW: sym.powerLossW, thermalZone: sym.thermalZone, pins: sym.pins,
        };
        const isPower = POWER_SYM_IDS.has(sym.id);
        const isPending = pendingSymbol?.id === sym.id;
        return (
          <div
            key={sym.id}
            draggable={!isMobileSheet}
            onDragStart={(e) => {
              e.dataTransfer.setData('application/cad-symbol', sym.id);
              if (TRANSPARENT_DRAG_IMG) e.dataTransfer.setDragImage(TRANSPARENT_DRAG_IMG, 0, 0);
              onSelectSymbol(sym);
            }}
            onClick={() => {
              onSelectSymbol(sym);
              if (isMobileSheet) onToggleMobilePalette?.(false);
            }}
            onDoubleClick={() => onQuickInsertSymbol(sym)}
            title={`Clic o Arrastrar para ubicar en hoja (Tecla R rota): ${sym.name}`}
            className={`group cursor-pointer flex flex-col items-center justify-between px-2 py-1.5 rounded-xl border transition-all touch-manipulation ${
              isMobileSheet ? 'min-h-[78px]' : 'shrink-0 min-w-[96px] h-[72px]'
            } ${
              isPending
                ? isDark
                  ? 'bg-[#0A84FF]/15 border-[#0A84FF] shadow-sm'
                  : 'bg-[#0066CC]/10 border-[#0066CC] shadow-sm'
                : isDark
                  ? 'border-white/[0.08] bg-[#1C1C1E] hover:border-white/[0.2] hover:bg-[#242426]'
                  : 'border-black/[0.06] bg-[#F5F5F7] hover:border-[#0066CC]/40 hover:bg-white'
            }`}
          >
            <div className="w-[42px] h-[38px] flex items-center justify-center shrink-0 pointer-events-none">
              <div className={`scale-[0.46] origin-center flex items-center justify-center ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                {isPower ? (
                  <IecPowerSvg comp={previewComp} closed={false} tripped={false} paperWhite={!isDark} />
                ) : (
                  <IecControlSvg comp={previewComp} closed={sym.id.endsWith('-nc') || sym.id === 'emergency-stop'} energized={false} paperWhite={!isDark} />
                )}
              </div>
            </div>
            <span className={`text-[9.5px] font-medium text-center leading-tight truncate w-full ${
              isDark ? 'text-[#D1D1D6] group-hover:text-white' : 'text-[#3A3A3C] group-hover:text-[#0066CC]'
            }`}>
              {CARD_LABELS[sym.id] || sym.name}
            </span>
          </div>
        );
      })}
      {groupSymbols.length === 0 && (
        <div className={`text-xs py-3 px-2 col-span-3 ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`}>
          Sin coincidencias para &ldquo;{query}&rdquo;
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`flex flex-col border-b select-none z-20 shrink-0 backdrop-blur-xl transition-colors ${
        isDark
          ? 'bg-[#141416]/95 border-white/[0.08] text-[#F5F5F7]'
          : 'bg-[#F5F5F7]/95 border-black/[0.06] text-[#1D1D1F]'
      }`}
    >
      {/* Barra Principal Minimalista estilo macOS */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between px-3 py-1.5 gap-1.5">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 min-w-0">
          {toolBtn('select', 'Selección', <MousePointer className="w-3.5 h-3.5" />)}
          {toolBtn('wire_single', 'Cable', <Cable className="w-3.5 h-3.5" />)}
          {toolBtn('wire_bus3', 'Bus 3F', <Layers className="w-3.5 h-3.5" />)}
          {toolBtn('eraser', 'Borrar', <Eraser className="w-3.5 h-3.5" />, true)}

          <div className={`h-4 w-px mx-1 hidden sm:block ${isDark ? 'bg-white/[0.10]' : 'bg-black/[0.10]'}`} />

          <button
            onClick={onUndo}
            aria-label="Deshacer"
            title="Deshacer (Ctrl+Z)"
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors touch-manipulation ${subtleBtn}`}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRedo}
            aria-label="Rehacer"
            title="Rehacer (Ctrl+Y)"
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors touch-manipulation ${subtleBtn}`}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          {onFitView && (
            <button
              onClick={onFitView}
              aria-label="Encuadrar Esquema"
              title="Encuadrar Esquema"
              className={`h-7 px-2.5 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors touch-manipulation ${subtleBtn}`}
            >
              <Maximize2 className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Encuadrar</span>
            </button>
          )}

          <div ref={toolsRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              title="Herramientas de hoja y auto-ruteo"
              className={`h-7 px-2.5 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                toolsOpen ? activePill : subtleBtn
              }`}
            >
              <Workflow className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Hoja</span> <ChevronDown className="w-3 h-3 opacity-70" />
            </button>
            {toolsOpen && (
              <div
                className={`absolute left-0 top-full mt-1.5 w-52 rounded-2xl border backdrop-blur-xl p-1.5 space-y-0.5 z-50 ${
                  isDark
                    ? 'bg-[#1C1C1E]/95 border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.6)] text-[#F5F5F7]'
                    : 'bg-white/95 border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.12)] text-[#1D1D1F]'
                }`}
              >
                {onResetWireRoutes && (
                  <button
                    type="button"
                    onClick={() => { onResetWireRoutes(); setToolsOpen(false); }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-[12px] font-medium transition-colors ${
                      isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                    }`}
                  >
                    <Workflow className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#2997FF]" /> Recalcular Auto-Ruteo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onClearCanvas(); setToolsOpen(false); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-[12px] font-medium transition-colors ${
                    isDark ? 'text-[#FF9F0A] hover:bg-white/[0.08]' : 'text-[#D97706] hover:bg-black/[0.05]'
                  }`}
                >
                  <FilePlus2 className="w-3.5 h-3.5" /> Limpiar Hoja Actual
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setDesktopPaletteOpen((v) => !v)}
            className={`hidden md:flex h-7 px-2.5 rounded-full border text-[11px] font-medium items-center gap-1 transition-colors ${
              desktopPaletteOpen ? activePill : subtleBtn
            }`}
            title="Mostrar/ocultar paleta de símbolos"
          >
            <Plus className="w-3.5 h-3.5" /> Símbolos
          </button>

          {onInsertMacro && (
            <div ref={macrosRef} className="relative">
              <button
                type="button"
                onClick={() => setMacrosOpen((v) => !v)}
                className={`h-7 px-2.5 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors touch-manipulation ${
                  macrosOpen ? activePill : subtleBtn
                }`}
                title="Insertar o guardar Bloques Macro reutilizables"
              >
                <Blocks className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Macros</span>
              </button>
              {macrosOpen && (
                <div
                  className={`fixed sm:absolute left-2 right-2 sm:left-0 sm:right-auto top-24 sm:top-full mt-1.5 sm:w-80 rounded-2xl border backdrop-blur-xl p-3 space-y-2.5 z-50 ${
                    isDark
                      ? 'bg-[#1C1C1E]/95 border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.6)] text-[#F5F5F7]'
                      : 'bg-white/95 border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.12)] text-[#1D1D1F]'
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-2 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                    <span className="text-[12px] font-semibold flex items-center gap-1.5">
                      <Blocks className="w-3.5 h-3.5 text-[#0066CC]" /> Biblioteca de Macros
                    </span>
                    <button
                      onClick={() => setMacrosOpen(false)}
                      className={`p-1 rounded-full ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1.5">
                    {allMacros.map((mac) => (
                      <div
                        key={mac.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded-xl border transition-colors ${
                          isDark
                            ? 'border-white/[0.07] bg-white/[0.03] hover:border-[#0A84FF]/50 hover:bg-white/[0.06]'
                            : 'border-black/[0.06] bg-[#F5F5F7] hover:border-[#0066CC]/40 hover:bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => { onInsertMacro(mac); setMacrosOpen(false); }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-[11.5px] font-semibold truncate">{mac.name}</div>
                          <div className={`text-[10px] truncate ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`}>
                            {mac.description}
                          </div>
                        </button>
                        {mac.category === 'Usuario' && (
                          <button
                            type="button"
                            onClick={() => setCustomMacros(deleteCustomMacro(mac.id))}
                            className="p-1.5 text-[#DC2626] hover:bg-[#DC2626]/10 rounded-full"
                            title="Eliminar macro personalizada"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {onSaveSheetAsMacro && (
                    <div className={`pt-2 border-t flex gap-1.5 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                      <input
                        type="text"
                        value={macroNameDraft}
                        onChange={(e) => setMacroNameDraft(e.target.value)}
                        placeholder="Nombre macro..."
                        className={`flex-1 px-2.5 py-1.5 text-[11px] border rounded-xl outline-none ${
                          isDark
                            ? 'bg-[#141416] border-white/[0.12] text-white focus:border-[#0A84FF]'
                            : 'bg-white border-black/[0.10] text-[#1D1D1F] focus:border-[#0066CC]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSaveSheetAsMacro(macroNameDraft);
                          setCustomMacros(loadCustomMacros());
                        }}
                        className={`px-3 py-1.5 rounded-xl font-medium text-[11px] text-white flex items-center gap-1 shrink-0 transition-colors ${
                          isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0066CC] hover:bg-[#0055B3]'
                        }`}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" /> Guardar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cápsula de Simulación */}
        <div
          className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-full border shrink-0 ml-auto ${
            isDark
              ? 'bg-white/[0.05] border-white/[0.08]'
              : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
          }`}
        >
          {!simRunning ? (
            <button
              onClick={onPlay}
              title="Simular Circuito"
              className={`h-6 px-3 rounded-full text-white flex items-center gap-1.5 text-[11px] font-medium transition-colors touch-manipulation ${
                isDark ? 'bg-[#30D158] text-[#052e16] hover:bg-[#34D399]' : 'bg-[#16A34A] hover:bg-[#15803D]'
              }`}
            >
              <Play className="w-3 h-3 fill-current" /> <span>Simular</span>
            </button>
          ) : (
            <>
              <button
                onClick={onPause}
                title="Pausa"
                className="h-6 px-2.5 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white flex items-center gap-1 text-[11px] font-medium touch-manipulation"
              >
                <Pause className="w-3 h-3" /> <span className="hidden sm:inline">Pausa</span>
              </button>
              <button
                onClick={onStop}
                title="Stop / Reset"
                className="h-6 px-2.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white flex items-center gap-1 text-[11px] font-medium touch-manipulation"
              >
                <Square className="w-3 h-3 fill-current" /> <span className="hidden sm:inline">Stop</span>
              </button>
            </>
          )}
          <button
            onClick={onTogglePaper}
            aria-label="Alternar fondo claro u oscuro"
            title="Fondo Papel / Técnico Oscuro"
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors touch-manipulation ${
              isDark ? 'hover:bg-white/[0.10] text-[#D1D1D6]' : 'hover:bg-black/[0.05] text-[#6E6E73]'
            }`}
          >
            {paperWhite ? <Sun className="w-3.5 h-3.5 text-[#D97706]" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <span
            className={`font-mono tabular-nums text-[10.5px] font-medium pl-1.5 pr-1 border-l whitespace-nowrap ${
              isDark ? 'border-white/[0.10] text-[#D1D1D6]' : 'border-black/[0.08] text-[#6E6E73]'
            }`}
          >
            {hasShortCircuit ? <span className="text-[#DC2626] font-semibold animate-pulse">CORTO</span> : `${(elapsedMs / 1000).toFixed(1)}s`}
          </span>
        </div>
      </div>

      {/* Paleta de Símbolos Desktop (Colapsable + Con Buscador) */}
      {desktopPaletteOpen && (
        <div
          className={`hidden md:flex flex-col border-t ${
            isDark ? 'border-white/[0.08] bg-[#101012]' : 'border-black/[0.06] bg-[#F5F5F7]'
          }`}
        >
          <div className="flex items-center gap-1 px-3 py-1.5 overflow-x-auto">
            {visibleGroups.map((grp) => {
              const active = activeGroupId === grp.id && !query;
              return (
                <button
                  key={grp.id}
                  onClick={() => { setActiveGroupId(grp.id); setQuery(''); }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-full transition-colors whitespace-nowrap ${
                    active
                      ? isDark
                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                        : 'bg-white text-[#1D1D1F] shadow-sm'
                      : isDark
                        ? 'text-[#A1A1A6] hover:text-white hover:bg-white/[0.06]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                  }`}
                >
                  {grp.label}
                </button>
              );
            })}
            <div
              className={`ml-auto flex items-center gap-1.5 border rounded-full px-2.5 py-1 shrink-0 ${
                isDark
                  ? 'bg-[#1C1C1E] border-white/[0.10] text-white'
                  : 'bg-white border-black/[0.08] text-[#1D1D1F]'
              }`}
            >
              <Search className="w-3 h-3 opacity-50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar símbolo..."
                className="w-32 text-[11px] outline-none bg-transparent"
              />
              {query && (
                <button onClick={() => setQuery('')} className="opacity-60 hover:opacity-100">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          {renderPaletteCards(false)}
        </div>
      )}

      {/* Hoja deslizable inferior de símbolos para celular */}
      <MobileBottomSheet
        open={mobilePaletteOpen}
        onClose={() => onToggleMobilePalette?.(false)}
        title="Símbolos"
        isDark={isDark}
        desktopHiddenClass="md:hidden"
      >
        <div className="flex flex-col">
          <div className={`px-3.5 py-2.5 border-b ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
            <div
              className={`flex items-center gap-2 border rounded-xl px-3 min-h-[40px] ${
                isDark ? 'bg-[#1C1C1E] border-white/[0.10]' : 'bg-[#F5F5F7] border-black/[0.06]'
              }`}
            >
              <Search className="w-4 h-4 opacity-50 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar contactor, sensor, KT..."
                className="w-full text-[13px] outline-none bg-transparent"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="p-1 opacity-60 hover:opacity-100 touch-manipulation"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-2 overflow-x-auto border-b ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
            {visibleGroups.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => { setActiveGroupId(grp.id); setQuery(''); }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap touch-manipulation transition-colors ${
                  activeGroupId === grp.id && !query
                    ? activePill
                    : isDark
                      ? 'bg-white/[0.06] text-[#D1D1D6]'
                      : 'bg-[#F5F5F7] text-[#3A3A3C]'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>
          {renderPaletteCards(true)}
        </div>
      </MobileBottomSheet>
    </div>
  );
};
