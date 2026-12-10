import React from 'react';
import { Wand2, Hand, Box, Zap, Gauge, RefreshCw, Flame, ClipboardList } from 'lucide-react';
import type { PanelConfig } from '@cad/shared-schemas';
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
  isDark?: boolean;
}

export const DuctControls: React.FC<DuctControlsProps> = ({
  config, effective, panelConfig, railCount, ductStats, estTempC,
  showThermal, showBomTable, onToggleThermal, onToggleBomTable,
  onChangeDuct, onUpdatePanel, onAutoOptimize,
  isDark = false,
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

  const selectCls = isDark
    ? 'px-2.5 py-1 rounded-xl bg-[#1C1C1E] border border-white/[0.10] text-[#F5F5F7] text-[11px] outline-none focus:border-[#0A84FF] disabled:opacity-50'
    : 'px-2.5 py-1 rounded-xl bg-white border border-black/[0.10] text-[#1D1D1F] text-[11px] outline-none focus:border-[#0066CC] disabled:opacity-50';

  const subtleBtn = isDark
    ? 'bg-white/[0.06] text-[#E5E5EA] border border-white/[0.08] hover:bg-white/[0.12]'
    : 'bg-white text-[#1D1D1F] border border-black/[0.08] hover:bg-black/[0.04]';

  const mutedText = isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]';

  const chk = (key: 'top' | 'between' | 'bottom' | 'left' | 'right', label: string) => (
    <label className={`flex items-center gap-1.5 text-[11px] ${isManual ? 'cursor-pointer' : 'opacity-50'}`}>
      <input
        type="checkbox"
        disabled={!isManual}
        checked={effective[key]}
        onChange={(e) => onChangeDuct({ mode: 'manual', [key]: e.target.checked })}
        className="accent-[#0066CC]"
      />
      {label}
    </label>
  );

  return (
    <div
      className={`rounded-2xl border text-[11px] p-3.5 space-y-2.5 max-h-[42dvh] overflow-y-auto backdrop-blur-xl ${
        isDark
          ? 'bg-[#141416] border-white/[0.08] text-[#F5F5F7]'
          : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'
      }`}
    >
      {/* Grupo 1: Gabinete, Rieles DIN y Alimentación Mando */}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`font-semibold flex items-center gap-1.5 ${mutedText}`}>
          <Box className="w-3.5 h-3.5" /> Distribución
        </span>
        <div
          className={`flex p-0.5 rounded-full border ${
            isDark ? 'bg-white/[0.06] border-white/[0.08]' : 'bg-black/[0.05] border-transparent'
          }`}
        >
          <button
            onClick={() => setMode('auto')}
            className={`px-2.5 py-0.5 rounded-full flex items-center gap-1 font-medium transition-colors ${
              !isManual
                ? isDark ? 'bg-[#2C2C2E] text-white shadow-sm' : 'bg-white text-[#1D1D1F] shadow-sm'
                : mutedText
            }`}
          >
            <Wand2 className="w-3 h-3" /> Auto
          </button>
          <button
            onClick={() => setMode('manual')}
            className={`px-2.5 py-0.5 rounded-full flex items-center gap-1 font-medium transition-colors ${
              isManual
                ? isDark ? 'bg-[#2C2C2E] text-white shadow-sm' : 'bg-white text-[#1D1D1F] shadow-sm'
                : mutedText
            }`}
          >
            <Hand className="w-3 h-3" /> Manual
          </button>
        </div>

        <label className="flex items-center gap-1.5">
          <span className={mutedText}>Rieles</span>
          <select
            value={String(panelConfig.numberOfDinRails)}
            onChange={(e) => updateDinRails(e.target.value)}
            className={selectCls}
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
              className={`${selectCls} !w-16 font-mono tabular-nums`}
              aria-label="Ancho gabinete mm"
            />
            <span className={mutedText}>×</span>
            <input
              type="number" min={300} max={2000} step={50} value={panelConfig.customHeightMm}
              onChange={(e) => onUpdatePanel({ customHeightMm: Math.max(300, Math.min(2000, Number(e.target.value) || 800)) })}
              className={`${selectCls} !w-16 font-mono tabular-nums`}
              aria-label="Alto gabinete mm"
            />
            <span className={mutedText}>mm</span>
          </div>
        )}

        <label className="flex items-center gap-1.5">
          <span className={`${mutedText} flex items-center gap-0.5`}><Zap className="w-3 h-3" /> Mando</span>
          <select
            value={effective.controlSupply}
            onChange={(e) => onChangeDuct({ controlSupply: e.target.value as ControlSupplyMode })}
            className={`${selectCls} max-w-[210px]`}
          >
            <option value="direct_230v">Directo 230V~ (Sin Trafo)</option>
            <option value="trafo_24v">Trafo T1 24V~ 160VA (105mm)</option>
            <option value="trafo_110v">Trafo T1 110V~ 250VA (120mm)</option>
            <option value="trafo_24v_400va">Trafo T1 24V~ 400VA (135mm)</option>
            <option value="trafo_220v_500va">Trafo T1 220V~ 500VA (150mm)</option>
          </select>
        </label>

        <button
          onClick={onAutoOptimize}
          className={`px-3 py-1 rounded-full text-white font-medium flex items-center gap-1 transition-colors ${
            isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0066CC] hover:bg-[#0055B3]'
          }`}
        >
          <RefreshCw className="w-3 h-3" /> Optimizar
        </button>
        <button
          onClick={onToggleThermal}
          className={`px-2.5 py-1 rounded-full font-medium flex items-center gap-1 transition-colors ${
            showThermal ? 'bg-[#D97706] text-white' : subtleBtn
          }`}
        >
          <Flame className="w-3 h-3" /> Térmico ({estTempC ?? 35}°C)
        </button>
        <button
          onClick={onToggleBomTable}
          className={`px-2.5 py-1 rounded-full font-medium flex items-center gap-1 transition-colors ${
            showBomTable
              ? isDark ? 'bg-[#0A84FF] text-white' : 'bg-[#0066CC] text-white'
              : subtleBtn
          }`}
        >
          <ClipboardList className="w-3 h-3" /> Ruteo y BOM
        </button>
      </div>

      {/* Grupo 2: Cablecanales */}
      <div className={`flex flex-wrap items-center gap-2.5 pt-2 border-t ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
        <label className="flex items-center gap-1.5">
          <span className={mutedText}>Canal H</span>
          <select disabled={!isManual} value={effective.hWidthMm} onChange={(e) => onChangeDuct({ mode: 'manual', hWidthMm: Number(e.target.value) })} className={selectCls}>
            {STD_DUCT_SIZES.map((s) => <option key={s} value={s}>{s}mm</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          <span className={mutedText}>Canal V</span>
          <select disabled={!isManual} value={effective.vWidthMm} onChange={(e) => onChangeDuct({ mode: 'manual', vWidthMm: Number(e.target.value) })} className={selectCls}>
            {STD_DUCT_SIZES.map((s) => <option key={s} value={s}>{s}mm</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          {chk('top', 'Sup')}
          {chk('between', 'Entre')}
          {chk('bottom', 'Inf')}
          {chk('left', 'Izq')}
          {chk('right', 'Der')}
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full font-mono tabular-nums text-[10.5px] font-medium border ${
            maxFill > 65
              ? isDark ? 'bg-[#FF453A]/15 text-[#FF453A] border-[#FF453A]/40' : 'bg-red-50 text-[#DC2626] border-red-200'
              : maxFill > 45
                ? isDark ? 'bg-[#FF9F0A]/15 text-[#FF9F0A] border-[#FF9F0A]/40' : 'bg-amber-50 text-[#D97706] border-amber-200'
                : isDark ? 'bg-[#30D158]/15 text-[#30D158] border-[#30D158]/30' : 'bg-emerald-50 text-[#16A34A] border-emerald-200'
          }`}
        >
          Ocup. Cablecanal: {maxFill}%
        </span>
      </div>

      {/* Grupo 3: Instrumentación en Puerta */}
      <div className={`flex flex-wrap items-center gap-1.5 pt-2 border-t ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
        <span className={`font-semibold flex items-center gap-1 mr-1 ${mutedText}`}>
          <Gauge className="w-3.5 h-3.5" /> Medición Puerta (96×96)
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
              className={`px-2.5 py-1 rounded-full font-medium transition-colors touch-manipulation ${
                active
                  ? isDark ? 'bg-[#0A84FF] text-white' : 'bg-[#0066CC] text-white'
                  : subtleBtn
              }`}
            >
              {active ? '✓ ' : '+ '}{label}
            </button>
          );
        })}

        {config.analogAmmeter && (
          <label className="flex items-center gap-1 ml-1 font-mono">
            <span className={mutedText}>SA1</span>
            <select value={config.ammeterPhase} onChange={(e) => onChangeDuct({ ammeterPhase: e.target.value as AmmeterPhasePos })} className={`${selectCls} font-mono text-[10.5px]`}>
              {['0', 'L1', 'L2', 'L3'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        )}

        {config.analogVoltmeter && (
          <label className="flex items-center gap-1 font-mono">
            <span className={mutedText}>SV1</span>
            <select value={config.voltmeterMode} onChange={(e) => onChangeDuct({ voltmeterMode: e.target.value as VoltmeterModePos })} className={`${selectCls} font-mono text-[10.5px]`}>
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
