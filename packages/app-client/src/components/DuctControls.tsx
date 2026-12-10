import React from 'react';
import { Wand2, Hand, Box, Zap, Gauge, RefreshCw, Flame, ClipboardList } from 'lucide-react';
import type { PanelConfig, CabinetPreset } from '@cad/shared-schemas';
import { STD_DUCT_SIZES, type DuctConfig, type ControlSupplyMode } from '../panel/panelGeometry';
import type { AmmeterPhasePos, VoltmeterModePos } from '../panel/panelDoorMap';
import type { DuctFillStat } from '../panel/panelConductorScale';

export interface DuctControlsProps {
  config: DuctConfig;
  effective: DuctConfig;
  panelConfig: PanelConfig;
  railCount: number;
  ductStats: DuctFillStat[];
  estTempC?: number;
  showThermal: boolean;
  showBomTable: boolean;
  onToggleThermal: () => void;
  onToggleBomTable: () => void;
  onChangeDuct: (patch: Partial<DuctConfig>) => void;
  onUpdatePanel: (patch: Partial<PanelConfig>) => void;
  onAutoOptimize: () => void;
}

export const DuctControls: React.FC<DuctControlsProps> = ({
  config, effective, panelConfig, railCount, ductStats, estTempC,
  showThermal, showBomTable, onToggleThermal, onToggleBomTable,
  onChangeDuct, onUpdatePanel, onAutoOptimize,
}) => {
  const isManual = panelConfig.layoutMode === 'manual' || config.mode === 'manual';
  const maxFill = ductStats.reduce((m, s) => Math.max(m, s.fillPercent), 0);

  const setMode = (mode: 'auto' | 'manual') => {
    if (mode === 'auto') {
      onChangeDuct({ mode: 'auto' });
      onAutoOptimize();
    } else {
      onChangeDuct({ ...effective, mode: 'manual' });
      onUpdatePanel({ layoutMode: 'manual' });
    }
  };

  const chk = (key: 'top' | 'between' | 'bottom' | 'left' | 'right', label: string) => (
    <label className={`flex items-center gap-1 ${isManual ? 'cursor-pointer' : 'opacity-60'}`}>
      <input type="checkbox" disabled={!isManual} checked={effective[key]} onChange={(e) => onChangeDuct({ mode: 'manual', [key]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 text-[11px] p-2.5 space-y-2 max-h-[42dvh] overflow-y-auto">
      {/* Grupo 1: Gabinete, Rieles DIN y Alimentación Mando */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-amber-400 flex items-center gap-1">
          <Box className="w-3.5 h-3.5" /> Distribución:
        </span>
        <div className="flex rounded-lg overflow-hidden border border-slate-700">
          <button
            onClick={() => setMode('auto')}
            className={`px-2 py-1 flex items-center gap-1 font-bold ${!isManual ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'}`}
          >
            <Wand2 className="w-3 h-3" /> Auto
          </button>
          <button
            onClick={() => setMode('manual')}
            className={`px-2 py-1 flex items-center gap-1 font-bold ${isManual ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}
          >
            <Hand className="w-3 h-3" /> Manual
          </button>
        </div>

        <label className="flex items-center gap-1">
          <span className="text-slate-400">Rieles:</span>
          <select
            value={String(panelConfig.numberOfDinRails)}
            onChange={(e) => updateDinRails(e.target.value)}
            className="px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-white"
          >
            <option value="auto">Auto ({railCount})</option>
            <option value="2">2 Rieles</option>
            <option value="3">3 Rieles</option>
            <option value="4">4 Rieles</option>
            <option value="5">5 Rieles</option>
          </select>
        </label>

        {panelConfig.cabinetPreset === 'custom' && (
          <div className="flex items-center gap-1">
            <input
              type="number" min={250} max={1600} step={50} value={panelConfig.customWidthMm}
              onChange={(e) => onUpdatePanel({ customWidthMm: Math.max(250, Math.min(1600, Number(e.target.value) || 600)) })}
              className="w-14 px-1 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono"
              aria-label="Ancho gabinete mm"
            />
            <span className="text-slate-400">×</span>
            <input
              type="number" min={300} max={2000} step={50} value={panelConfig.customHeightMm}
              onChange={(e) => onUpdatePanel({ customHeightMm: Math.max(300, Math.min(2000, Number(e.target.value) || 800)) })}
              className="w-14 px-1 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono"
              aria-label="Alto gabinete mm"
            />
            <span className="text-slate-500">mm</span>
          </div>
        )}

        <label className="flex items-center gap-1">
          <span className="text-amber-300 font-semibold flex items-center gap-0.5"><Zap className="w-3 h-3" /> Mando:</span>
          <select
            value={effective.controlSupply}
            onChange={(e) => onChangeDuct({ controlSupply: e.target.value as ControlSupplyMode })}
            className="px-1.5 py-1 rounded bg-slate-800 border border-amber-600/70 text-amber-200 font-semibold max-w-[205px]"
          >
            <option value="direct_230v">Directo 230V~ (Sin Trafo)</option>
            <option value="trafo_24v">Trafo T1 24V~ 160VA (105mm)</option>
            <option value="trafo_110v">Trafo T1 110V~ 250VA (120mm)</option>
            <option value="trafo_24v_400va">Trafo T1 24V~ 400VA (135mm)</option>
            <option value="trafo_220v_500va">Trafo T1 220V~ 500VA (150mm)</option>
          </select>
        </label>

        <button onClick={onAutoOptimize} className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1">
          <RefreshCw className="w-3 h-3" /> Optimizar
        </button>
        <button onClick={onToggleThermal} className={`px-2 py-1 rounded font-semibold flex items-center gap-1 ${showThermal ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
          <Flame className="w-3 h-3" /> Térmico ({estTempC ?? 35}°C)
        </button>
        <button onClick={onToggleBomTable} className={`px-2 py-1 rounded font-semibold flex items-center gap-1 ${showBomTable ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
          <ClipboardList className="w-3 h-3" /> Ruteo y BOM
        </button>
      </div>

      {/* Grupo 2: Cablecanales */}
      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800">
        <label className="flex items-center gap-1">
          <span className="text-slate-400">Canal H:</span>
          <select disabled={!isManual} value={effective.hWidthMm} onChange={(e) => onChangeDuct({ mode: 'manual', hWidthMm: Number(e.target.value) })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white disabled:opacity-60">
            {STD_DUCT_SIZES.map((s) => <option key={s} value={s}>{s}mm</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-slate-400">Canal V:</span>
          <select disabled={!isManual} value={effective.vWidthMm} onChange={(e) => onChangeDuct({ mode: 'manual', vWidthMm: Number(e.target.value) })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white disabled:opacity-60">
            {STD_DUCT_SIZES.map((s) => <option key={s} value={s}>{s}mm</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2 text-slate-300">
          {chk('top', 'Sup')}
          {chk('between', 'Entre')}
          {chk('bottom', 'Inf')}
          {chk('left', 'Izq')}
          {chk('right', 'Der')}
        </div>
        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${maxFill > 65 ? 'bg-rose-950 text-rose-300 border border-rose-600' : maxFill > 45 ? 'bg-amber-950 text-amber-300 border border-amber-600' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-700'}`}>
          Ocup. Cablecanal: {maxFill}%
        </span>
      </div>

      {/* Grupo 3: Instrumentación en Puerta */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-800">
        <span className="font-bold text-sky-300 flex items-center gap-1 mr-1">
          <Gauge className="w-3.5 h-3.5" /> Medición Puerta (96×96):
        </span>
        {(
          [
            ['analogAmmeter', 'Amperímetro PA1+TI+SA1'],
            ['analogVoltmeter', 'Voltímetro PV1+SV1'],
            ['analogFreqmeter', 'Frecuencím. PF1'],
            ['analogCosPhi', 'Cofímetro PC1'],
            ['digitalMultimeter', 'Multímetro PM1'],
          ] as const
        ).map(([key, label]) => {
          const active = Boolean(config[key]);
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChangeDuct({ [key]: !active })}
              className={`px-2 py-0.5 rounded border font-semibold transition touch-manipulation ${
                active ? 'bg-sky-700 text-white border-sky-400' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              {active ? '✓ ' : '+ '}{label}
            </button>
          );
        })}

        {config.analogAmmeter && (
          <label className="flex items-center gap-1 ml-1 text-amber-300 font-mono">
            <span>SA1:</span>
            <select value={config.ammeterPhase} onChange={(e) => onChangeDuct({ ammeterPhase: e.target.value as AmmeterPhasePos })} className="px-1 py-0.5 rounded bg-slate-800 border border-amber-600 text-white text-[10px]">
              {['0', 'L1', 'L2', 'L3'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        )}

        {config.analogVoltmeter && (
          <label className="flex items-center gap-1 text-sky-300 font-mono">
            <span>SV1:</span>
            <select value={config.voltmeterMode} onChange={(e) => onChangeDuct({ voltmeterMode: e.target.value as VoltmeterModePos })} className="px-1 py-0.5 rounded bg-slate-800 border border-sky-600 text-white text-[10px]">
              {['0', 'L1-L2', 'L2-L3', 'L3-L1', 'L1-N', 'L2-N', 'L3-N'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
        )}
      </div>
    </div>
  );

  function updateDinRails(val: string) {
    onUpdatePanel({ numberOfDinRails: val === 'auto' ? 'auto' : Number(val) });
  }
};
