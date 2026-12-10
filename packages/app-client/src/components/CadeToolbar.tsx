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

  const toolBtn = (mode: ToolMode, label: string, icon: React.ReactNode, color = 'bg-emerald-700 text-white') => (
    <button
      onClick={() => onSetToolMode(mode)}
      title={label}
      className={`px-2 py-1 rounded-md text-[10.5px] font-bold flex items-center gap-1 border transition touch-manipulation ${
        toolMode === mode ? `${color} border-slate-700 shadow-sm` : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
      }`}
    >
      {icon} <span className="hidden sm:inline">{label}</span>
    </button>
  );

  const renderPaletteCards = (isMobileSheet: boolean) => (
    <div className={isMobileSheet ? 'grid grid-cols-3 gap-2 p-2.5 overflow-y-auto max-h-[38dvh]' : 'flex items-center gap-1.5 px-2.5 py-1.5 bg-white overflow-x-auto'}>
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
            className={`group cursor-pointer flex flex-col items-center justify-between px-2 py-1.5 rounded-lg border transition touch-manipulation ${
              isMobileSheet ? 'h-[74px]' : 'shrink-0 min-w-[96px] h-[72px]'
            } ${
              isPending ? 'bg-cyan-50 border-2 border-cyan-600 shadow-sm' : 'border-slate-300 bg-slate-50 hover:bg-emerald-50/70 hover:border-emerald-600'
            }`}
          >
            <div className="w-[42px] h-[38px] flex items-center justify-center shrink-0 pointer-events-none">
              <div className="scale-[0.46] origin-center flex items-center justify-center text-slate-900">
                {isPower ? (
                  <IecPowerSvg comp={previewComp} closed={false} tripped={false} />
                ) : (
                  <IecControlSvg comp={previewComp} closed={sym.id.endsWith('-nc') || sym.id === 'emergency-stop'} energized={false} />
                )}
              </div>
            </div>
            <span className="text-[9.5px] font-mono font-bold text-slate-800 group-hover:text-emerald-900 text-center leading-tight truncate w-full">
              {CARD_LABELS[sym.id] || sym.name}
            </span>
          </div>
        );
      })}
      {groupSymbols.length === 0 && (
        <div className="text-xs text-slate-500 py-3 px-2 col-span-3">Sin coincidencias para &ldquo;{query}&rdquo;</div>
      )}
    </div>
  );

  return (
    <div className="flex flex-col border-b border-slate-300 bg-slate-100 text-slate-900 select-none z-20 shadow-sm shrink-0">
      {/* Barra Principal Única: Herramientas Esenciales + Simulación (sin recorte horizontal en móvil) */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between px-2 py-1 gap-1 sm:gap-1.5">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 min-w-0">
          {toolBtn('select', 'Selección', <MousePointer className="w-3.5 h-3.5" />)}
          {toolBtn('wire_single', 'Cable', <Cable className="w-3.5 h-3.5" />, 'bg-sky-700 text-white')}
          {toolBtn('wire_bus3', 'Bus 3F', <Layers className="w-3.5 h-3.5" />, 'bg-red-700 text-white')}
          {toolBtn('eraser', 'Borrar', <Eraser className="w-3.5 h-3.5" />, 'bg-rose-700 text-white')}

          <div className="h-4 w-px bg-slate-300 mx-0.5 hidden sm:block" />
          <button onClick={onUndo} aria-label="Deshacer" title="Deshacer (Ctrl+Z)" className="p-2 sm:p-1 rounded-md bg-white border border-slate-300 hover:bg-slate-50 touch-manipulation"><Undo2 className="w-3.5 h-3.5" /></button>
          <button onClick={onRedo} aria-label="Rehacer" title="Rehacer (Ctrl+Y)" className="p-2 sm:p-1 rounded-md bg-white border border-slate-300 hover:bg-slate-50 touch-manipulation"><Redo2 className="w-3.5 h-3.5" /></button>
          {onFitView && (
            <button onClick={onFitView} aria-label="Encuadrar Esquema" title="Encuadrar Esquema" className="p-2 sm:px-2 sm:py-1 rounded-md bg-white border border-slate-300 hover:bg-emerald-50 text-[10.5px] font-bold text-emerald-800 flex items-center gap-1 touch-manipulation">
              <Maximize2 className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Encuadrar</span>
            </button>
          )}

          <div ref={toolsRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              title="Herramientas de hoja y auto-ruteo"
              className={`px-2 py-1 rounded-md border text-[10.5px] font-bold flex items-center gap-1 ${
                toolsOpen ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Hoja</span> <ChevronDown className="w-3 h-3" />
            </button>
            {toolsOpen && (
              <div className="absolute left-0 top-full mt-1 w-48 rounded-xl border border-slate-300 bg-white shadow-2xl p-1.5 space-y-1 z-50 text-slate-900">
                {onResetWireRoutes && (
                  <button
                    type="button"
                    onClick={() => { onResetWireRoutes(); setToolsOpen(false); }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] font-bold text-sky-800 hover:bg-sky-50"
                  >
                    <Workflow className="w-3.5 h-3.5" /> Recalcular Auto-Ruteo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onClearCanvas(); setToolsOpen(false); }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] font-bold text-amber-900 hover:bg-amber-50"
                >
                  <FilePlus2 className="w-3.5 h-3.5" /> Limpiar Hoja Actual
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setDesktopPaletteOpen((v) => !v)}
            className={`hidden md:flex px-2 py-1 rounded-md border text-[10.5px] font-bold items-center gap-1 ${
              desktopPaletteOpen ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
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
                className={`px-2 py-1.5 sm:py-1 rounded-md border text-[10.5px] font-bold flex items-center gap-1 touch-manipulation ${
                  macrosOpen ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-indigo-800 border-slate-300 hover:bg-indigo-50'
                }`}
                title="Insertar o guardar Bloques Macro reutilizables"
              >
                <Blocks className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Macros</span>
              </button>
              {macrosOpen && (
                <div className="fixed sm:absolute left-2 right-2 sm:left-0 sm:right-auto top-24 sm:top-full mt-1 sm:w-80 rounded-xl border border-slate-300 bg-white shadow-2xl p-2.5 space-y-2 z-50 text-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                      <Blocks className="w-4 h-4" /> Biblioteca de Macros
                    </span>
                    <button onClick={() => setMacrosOpen(false)} className="p-1 rounded hover:bg-slate-100"><X className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1.5">
                    {allMacros.map((mac) => (
                      <div key={mac.id} className="flex items-center justify-between gap-1.5 p-1.5 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/60">
                        <button
                          type="button"
                          onClick={() => { onInsertMacro(mac); setMacrosOpen(false); }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-[11px] font-bold text-slate-900 truncate">{mac.name}</div>
                          <div className="text-[9.5px] text-slate-500 truncate">{mac.description}</div>
                        </button>
                        {mac.category === 'Usuario' && (
                          <button
                            type="button"
                            onClick={() => setCustomMacros(deleteCustomMacro(mac.id))}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            title="Eliminar macro personalizada"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {onSaveSheetAsMacro && (
                    <div className="pt-1.5 border-t border-slate-200 flex gap-1">
                      <input
                        type="text"
                        value={macroNameDraft}
                        onChange={(e) => setMacroNameDraft(e.target.value)}
                        placeholder="Nombre macro..."
                        className="flex-1 px-2 py-1 text-[11px] border border-slate-300 rounded bg-slate-50"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSaveSheetAsMacro(macroNameDraft);
                          setCustomMacros(loadCustomMacros());
                        }}
                        className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10.5px] flex items-center gap-1 shrink-0"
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

        {/* Bloque de Simulación */}
        <div className="flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-lg border border-slate-300 shrink-0 ml-auto">
          {!simRunning ? (
            <button onClick={onPlay} title="Simular Circuito" className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 text-[10.5px] font-bold touch-manipulation">
              <Play className="w-3.5 h-3.5 fill-current" /> <span>Simular</span>
            </button>
          ) : (
            <>
              <button onClick={onPause} title="Pausa" className="px-2 py-1 rounded-md bg-amber-500 text-white flex items-center gap-1 text-[10.5px] font-bold touch-manipulation">
                <Pause className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Pausa</span>
              </button>
              <button onClick={onStop} title="Stop / Reset" className="px-2 py-1 rounded-md bg-red-600 text-white flex items-center gap-1 text-[10.5px] font-bold touch-manipulation">
                <Square className="w-3.5 h-3.5 fill-current" /> <span className="hidden sm:inline">Stop</span>
              </button>
            </>
          )}
          <button onClick={onTogglePaper} aria-label="Alternar fondo claro u oscuro" title="Fondo Papel / Técnico Oscuro" className="p-1.5 sm:p-1 rounded hover:bg-slate-100 touch-manipulation">
            {paperWhite ? <Sun className="w-3.5 h-3.5 text-amber-600" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
          </button>
          <span className="font-mono text-[10px] font-bold text-slate-700 pl-1 border-l border-slate-300 whitespace-nowrap">
            {hasShortCircuit ? <span className="text-red-600 animate-pulse">CORTO</span> : `${(elapsedMs / 1000).toFixed(1)}s`}
          </span>
        </div>
      </div>

      {/* Paleta de Símbolos Desktop (Colapsable + Con Buscador) */}
      {desktopPaletteOpen && (
        <div className="hidden md:flex flex-col border-t border-slate-300 bg-slate-200/80">
          <div className="flex items-center gap-1 px-2 pt-1 overflow-x-auto">
            {visibleGroups.map((grp) => (
              <button
                key={grp.id}
                onClick={() => { setActiveGroupId(grp.id); setQuery(''); }}
                className={`px-2 py-1 text-[10.5px] font-bold rounded-t border transition whitespace-nowrap ${
                  activeGroupId === grp.id && !query ? 'bg-white border-slate-400 border-b-white text-emerald-800' : 'bg-transparent border-transparent hover:bg-slate-300/60 text-slate-700'
                }`}
              >
                {grp.label}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-1 bg-white border border-slate-300 rounded px-1.5 py-0.5 my-0.5 shrink-0">
              <Search className="w-3 h-3 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar símbolo..."
                className="w-28 text-[10.5px] outline-none bg-transparent text-slate-800"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-700"><X className="w-3 h-3" /></button>
              )}
            </div>
          </div>
          {renderPaletteCards(false)}
        </div>
      )}

      {/* Cajón Deslizable de Símbolos para Celular (iPhone / Android < md) */}
      {mobilePaletteOpen && (
        <div className="md:hidden fixed inset-x-0 bottom-[52px] z-40 bg-white border-t-2 border-sky-600 rounded-t-2xl shadow-2xl flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 bg-slate-50 rounded-t-2xl gap-2">
            <div className="flex items-center gap-1.5 flex-1 bg-white border border-slate-300 rounded-lg px-2 py-1">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar contactor, sensor, KT..."
                className="w-full text-xs outline-none bg-transparent text-slate-900"
              />
            </div>
            <button onClick={() => onToggleMobilePalette?.(false)} className="p-1.5 rounded-lg bg-slate-200 text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto bg-slate-100 border-b border-slate-200">
            {visibleGroups.map((grp) => (
              <button
                key={grp.id}
                onClick={() => { setActiveGroupId(grp.id); setQuery(''); }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap touch-manipulation ${
                  activeGroupId === grp.id && !query ? 'bg-sky-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>
          {renderPaletteCards(true)}
        </div>
      )}
    </div>
  );
};
