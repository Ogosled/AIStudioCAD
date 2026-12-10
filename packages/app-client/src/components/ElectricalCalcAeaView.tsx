import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Calculator,
  Zap,
  CheckCircle2,
  Info,
  Sun,
  Cpu,
  PlugZap,
  Plus,
  Trash2,
  Download,
  LayoutGrid,
} from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import type { LightingRoom, PlacedLuminaire } from '../lighting/lightingTypes';
import {
  auditActiveNetlistAea,
  auditLightingRoomsAea,
  buildLoadSchedulePanelNetlist,
  calculateCircuitAea,
  calculateLoadScheduleSummary,
  type BreakerCurve,
  type CircuitKind,
  type ConductorMaterial,
  type InstallMethod,
  type InsulationType,
  type LoadScheduleItem,
} from '../sizing/aea90364Engine';
import { ProtectionCoordinationChartSvg } from '../sizing/ProtectionCoordinationChartSvg';
import { buildLightingPanelNetlist } from '../lighting/lightingEngine';
import { downloadCsvFile } from '../utils/csvExporter';
import { showToast } from '../utils/toastBus';

export interface ElectricalCalcAeaViewProps {
  context?: 'automation' | 'lighting' | 'standalone';
  lightingRooms?: LightingRoom[];
  lightingLuminaires?: PlacedLuminaire[];
}

export const ElectricalCalcAeaView: React.FC<ElectricalCalcAeaViewProps> = ({
  context = 'standalone',
  lightingRooms = [],
  lightingLuminaires = [],
}) => {
  const {
    theme,
    netlist,
    loadCustomNetlist,
    loadScheduleItems: scheduleItems,
    setLoadScheduleItems: setScheduleItems,
    updateComponent,
  } = useCadStore();
  const isDark = theme === 'dark';

  const isLightingCtx = context === 'lighting';

  const [auditLengthM, setAuditLengthM] = useState(25);
  const [phases, setPhases] = useState<'1F' | '3F'>(isLightingCtx ? '1F' : '3F');
  const [powerKw, setPowerKw] = useState(isLightingCtx ? 1.5 : 7.5);
  const [voltageV, setVoltageV] = useState(isLightingCtx ? 220 : 380);
  const [cosPhi, setCosPhi] = useState(isLightingCtx ? 0.92 : 0.85);
  const [lengthM, setLengthM] = useState(isLightingCtx ? 35 : 45);
  const [material, setMaterial] = useState<ConductorMaterial>('Cu');
  const [insulation, setInsulation] = useState<InsulationType>('PVC_70');
  const [method, setMethod] = useState<InstallMethod>('B1');
  const [ambientTempC, setAmbientTempC] = useState(40);
  const [groupingCircuits, setGroupingCircuits] = useState(2);
  const [trafoKva, setTrafoKva] = useState(315);
  const [circuitKind, setCircuitKind] = useState<CircuitKind>(isLightingCtx ? 'lighting' : 'motor');
  const [breakerCurve, setBreakerCurve] = useState<BreakerCurve>(
    isLightingCtx ? 'C' : context === 'automation' ? 'D' : 'C'
  );

  useEffect(() => {
    if (context === 'lighting') {
      setPhases('1F');
      setVoltageV(220);
      setPowerKw(1.5);
      setCosPhi(0.92);
      setLengthM(35);
      setCircuitKind('lighting');
      setBreakerCurve('C');
    } else if (context === 'automation') {
      setPhases('3F');
      setVoltageV(380);
      setPowerKw(7.5);
      setCosPhi(0.85);
      setLengthM(45);
      setCircuitKind('motor');
      setBreakerCurve('D');
    }
  }, [context]);

  const audits = useMemo(() => {
    if (context === 'lighting') {
      return auditLightingRoomsAea(lightingRooms, lightingLuminaires, auditLengthM);
    }
    if (context === 'automation') {
      return auditActiveNetlistAea(netlist, auditLengthM);
    }
    return [];
  }, [context, lightingRooms, lightingLuminaires, netlist, auditLengthM]);

  const calc = useMemo(
    () =>
      calculateCircuitAea({
        phases,
        powerKw,
        voltageV,
        cosPhi,
        efficiency: circuitKind === 'motor' ? 0.9 : 1.0,
        lengthM,
        material,
        insulation,
        method,
        ambientTempC,
        groupingCircuits,
        trafoKva,
        circuitKind,
        breakerCurve,
      }),
    [phases, powerKw, voltageV, cosPhi, lengthM, material, insulation, method, ambientTempC, groupingCircuits, trafoKva, circuitKind, breakerCurve]
  );

  const scheduleSummary = useMemo(
    () => calculateLoadScheduleSummary(scheduleItems, 0.95),
    [scheduleItems]
  );

  const handleAddToSchedule = () => {
    const kindName = circuitKind === 'motor' ? 'Fuerza Motriz' : circuitKind === 'lighting' ? 'Iluminación' : 'Uso General';
    const nextItem: LoadScheduleItem = {
      id: `circ-${Date.now().toString(36)}-${scheduleItems.length + 1}`,
      tag: `C${scheduleItems.length + 1}`,
      description: `${kindName} (${phases} ${powerKw} kW)`,
      phases,
      powerW: Math.round(powerKw * 1000),
      cosPhi,
      voltageV,
      currentA: calc.ibAmps,
      sectionMm2: calc.sectionMm2,
      breakerLabel: `${breakerCurve}${calc.suggestedInA}`,
      deltaVPercent: calc.deltaVPercent,
    };
    setScheduleItems((prev) => [...prev, nextItem]);
    showToast(`Circuito ${nextItem.tag} agregado a la planilla`, 'success');
  };

  const handleLoadLightingToSchedule = () => {
    const built: LoadScheduleItem[] = lightingRooms.map((rm, i) => {
      const rmWatts = lightingLuminaires.filter((l) => l.roomId === rm.id).reduce((s, l) => s + l.watts, 0);
      const safeW = Math.max(40, Math.round(rmWatts));
      const ib = Number((safeW / (220 * 0.92)).toFixed(2));
      return {
        id: `light-${rm.id}`,
        tag: `CI${i + 1}`,
        description: `Ilum. ${rm.name}`,
        phases: '1F',
        powerW: safeW,
        cosPhi: 0.92,
        voltageV: 220,
        currentA: ib,
        sectionMm2: ib > 14 ? 2.5 : 1.5,
        breakerLabel: `C${ib > 12 ? 16 : 10}`,
        deltaVPercent: Number((ib * 0.12).toFixed(2)),
      };
    });
    if (built.length === 0) return;
    setScheduleItems(built);
    showToast(`Planilla cargada con ${built.length} circuitos de Luminotecnia`, 'success');
  };

  const handleExportScheduleCsv = () => {
    const headers = [
      'Circuito',
      'Descripción',
      'Sistema',
      'Fase',
      'Potencia (W)',
      'cos φ',
      'Tensión (V)',
      'Corriente (A)',
      'Sección (mm²)',
      'Protección',
      'ΔV (%)',
    ];
    const rows = scheduleSummary.items.map((it) => [
      it.tag,
      it.description,
      it.phases,
      it.phaseAssign || it.phases,
      it.powerW,
      it.cosPhi,
      it.voltageV,
      it.currentA,
      it.sectionMm2,
      it.breakerLabel,
      it.deltaVPercent,
    ]);
    downloadCsvFile('planilla-cargas-aea90364.csv', headers, rows);
    showToast(`Planilla CSV exportada (${scheduleSummary.items.length} circuitos)`, 'success');
  };

  const applyPreset = (preset: 'motor' | 'lighting' | 'general') => {
    if (preset === 'motor') {
      setPhases('3F');
      setVoltageV(380);
      setPowerKw(7.5);
      setCosPhi(0.85);
      setLengthM(45);
      setCircuitKind('motor');
      setBreakerCurve('D');
    } else if (preset === 'lighting') {
      setPhases('1F');
      setVoltageV(220);
      setPowerKw(1.5);
      setCosPhi(0.92);
      setLengthM(35);
      setCircuitKind('lighting');
      setBreakerCurve('C');
    } else {
      setPhases('1F');
      setVoltageV(220);
      setPowerKw(3.5);
      setCosPhi(0.9);
      setLengthM(30);
      setCircuitKind('general');
      setBreakerCurve('C');
    }
  };

  // Apple Bento Option A design tokens
  const bentoCardCls = `rounded-3xl border p-5 sm:p-6 transition-colors ${
    isDark
      ? 'bg-[#141416] border-white/[0.08]'
      : 'bg-[#F5F5F7] border-black/[0.06]'
  }`;
  const elevatedTileCls = `rounded-2xl border p-3.5 transition-colors ${
    isDark
      ? 'bg-[#1C1C1E] border-white/[0.07]'
      : 'bg-white border-black/[0.05] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
  }`;
  const labelTextCls = `block text-[11px] font-medium ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`;
  const inputCls = `mt-1.5 w-full px-3 py-2 rounded-xl border font-mono tabular-nums text-[12px] outline-none transition-colors ${
    isDark
      ? 'bg-[#1C1C1E] border-white/[0.12] text-[#F5F5F7] focus:border-[#0A84FF]'
      : 'bg-white border-black/[0.10] text-[#1D1D1F] focus:border-[#0066CC]'
  }`;
  const primaryBtnCls = `inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors ${
    isDark
      ? 'bg-[#0A84FF] hover:bg-[#2997FF] text-white'
      : 'bg-[#0066CC] hover:bg-[#0055B3] text-white'
  }`;
  const secondaryBtnCls = `inline-flex items-center justify-center gap-1.5 rounded-full border font-medium transition-colors ${
    isDark
      ? 'bg-[#1C1C1E] border-white/[0.12] text-[#F5F5F7] hover:bg-[#2C2C2E]'
      : 'bg-white border-black/[0.10] text-[#1D1D1F] hover:bg-black/[0.04]'
  }`;

  const calculatorSection = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Izquierda: Parámetros de Línea y Protección */}
      <div className={`${bentoCardCls} lg:col-span-5 flex flex-col justify-between gap-5`}>
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className={`w-4 h-4 ${isDark ? 'text-[#0A84FF]' : 'text-[#0066CC]'}`} />
                <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                  Parámetros de Línea y Protección
                </h2>
              </div>
              <span className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>
                AEA 90364
              </span>
            </div>

            {context === 'standalone' && (
              <div
                className={`grid grid-cols-3 p-1 rounded-full border ${
                  isDark ? 'bg-white/[0.06] border-white/[0.06]' : 'bg-black/[0.05] border-black/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => applyPreset('motor')}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium flex items-center justify-center gap-1 transition-all ${
                    circuitKind === 'motor'
                      ? isDark
                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                        : 'bg-white text-[#1D1D1F] shadow-sm'
                      : isDark
                        ? 'text-[#A1A1A6] hover:text-white'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Cpu className="w-3 h-3 shrink-0" />
                  <span className="truncate">Motor 3~</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('lighting')}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium flex items-center justify-center gap-1 transition-all ${
                    circuitKind === 'lighting'
                      ? isDark
                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                        : 'bg-white text-[#1D1D1F] shadow-sm'
                      : isDark
                        ? 'text-[#A1A1A6] hover:text-white'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Sun className="w-3 h-3 shrink-0" />
                  <span className="truncate">Iluminación 1~</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('general')}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium flex items-center justify-center gap-1 transition-all ${
                    circuitKind === 'general'
                      ? isDark
                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                        : 'bg-white text-[#1D1D1F] shadow-sm'
                      : isDark
                        ? 'text-[#A1A1A6] hover:text-white'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <PlugZap className="w-3 h-3 shrink-0" />
                  <span className="truncate">Toma General</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="col-span-2 sm:col-span-1">
              <span className={labelTextCls}>Sistema:</span>
              <select
                value={phases}
                onChange={(e) => {
                  const p = e.target.value as '1F' | '3F';
                  setPhases(p);
                  setVoltageV(p === '3F' ? 380 : 220);
                }}
                className={inputCls}
              >
                <option value="3F">Trifásico 380/400V</option>
                <option value="1F">Monofásico 220/230V</option>
              </select>
            </label>
            <label className="col-span-2 sm:col-span-1">
              <span className={labelTextCls}>Uso Circuito:</span>
              <select value={circuitKind} onChange={(e) => setCircuitKind(e.target.value as CircuitKind)} className={inputCls}>
                <option value="motor">Fuerza Motriz (ΔV≤5%)</option>
                <option value="lighting">Iluminación (ΔV≤3%)</option>
                <option value="general">Toma / General (ΔV≤5%)</option>
              </select>
            </label>
            <label>
              <span className={labelTextCls}>Potencia (kW):</span>
              <input
                type="number"
                step="0.5"
                min={0.2}
                max={250}
                value={powerKw}
                onChange={(e) => setPowerKw(Math.max(0.2, Number(e.target.value) || 1))}
                className={inputCls}
              />
            </label>
            <label>
              <span className={labelTextCls}>Longitud (m):</span>
              <input
                type="number"
                step="5"
                min={1}
                max={500}
                value={lengthM}
                onChange={(e) => setLengthM(Math.max(1, Number(e.target.value) || 10))}
                className={inputCls}
              />
            </label>
            <label>
              <span className={labelTextCls}>Material:</span>
              <select value={material} onChange={(e) => setMaterial(e.target.value as ConductorMaterial)} className={inputCls}>
                <option value="Cu">Cobre (Cu)</option>
                <option value="Al">Aluminio (Al)</option>
              </select>
            </label>
            <label>
              <span className={labelTextCls}>Aislación:</span>
              <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationType)} className={inputCls}>
                <option value="PVC_70">IRAM NM 247-3 (PVC 70°C)</option>
                <option value="XLPE_90">IRAM 2178 (XLPE 90°C)</option>
              </select>
            </label>
            <label>
              <span className={labelTextCls}>Instalación:</span>
              <select value={method} onChange={(e) => setMethod(e.target.value as InstallMethod)} className={inputCls}>
                <option value="B1">B1 - Caño embutido/vista</option>
                <option value="B2">B2 - Cablecanal ranurado</option>
                <option value="E">E - Bandeja perforada</option>
              </select>
            </label>
            <label>
              <span className={labelTextCls}>Curva Disparo:</span>
              <select value={breakerCurve} onChange={(e) => setBreakerCurve(e.target.value as BreakerCurve)} className={inputCls}>
                <option value="B">Curva B (Resistivo)</option>
                <option value="C">Curva C (Estándar)</option>
                <option value="D">Curva D (Motores)</option>
              </select>
            </label>
            <label>
              <span className={labelTextCls}>Temp. Amb (°C):</span>
              <input
                type="number"
                min={15}
                max={60}
                value={ambientTempC}
                onChange={(e) => setAmbientTempC(Number(e.target.value) || 40)}
                className={inputCls}
              />
            </label>
            <label>
              <span className={labelTextCls}>Circuitos Agrup.:</span>
              <input
                type="number"
                min={1}
                max={9}
                value={groupingCircuits}
                onChange={(e) => setGroupingCircuits(Math.max(1, Number(e.target.value) || 1))}
                className={inputCls}
              />
            </label>
            <label>
              <span className={labelTextCls}>cos φ:</span>
              <input
                type="number"
                step="0.05"
                min={0.5}
                max={1}
                value={cosPhi}
                onChange={(e) => setCosPhi(Number(e.target.value) || 0.85)}
                className={inputCls}
              />
            </label>
            <label>
              <span className={labelTextCls}>Trafo Aguas Arriba (kVA):</span>
              <input
                type="number"
                step="25"
                min={25}
                max={2500}
                value={trafoKva}
                onChange={(e) => setTrafoKva(Math.max(25, Number(e.target.value) || 315))}
                className={inputCls}
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddToSchedule}
          className={`${primaryBtnCls} w-full py-2.5 px-4 text-[13px]`}
        >
          <Plus className="w-4 h-4" /> Agregar a Planilla
        </button>
      </div>

      {/* Derecha: Resultados Normativos y Curva t-I */}
      <div className={`${bentoCardCls} lg:col-span-7 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {calc.overallOk ? (
              <CheckCircle2 className={`w-4 h-4 ${isDark ? 'text-[#30D158]' : 'text-[#16A34A]'}`} />
            ) : (
              <AlertTriangle className={`w-4 h-4 ${isDark ? 'text-[#FF9F0A]' : 'text-[#D97706]'}`} />
            )}
            <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
              Dimensionamiento y Verificación
            </h2>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-tight ${
              calc.overallOk
                ? isDark
                  ? 'bg-[#30D158]/15 text-[#30D158]'
                  : 'bg-[#16A34A]/10 text-[#15803D]'
                : isDark
                  ? 'bg-[#FF9F0A]/15 text-[#FF9F0A]'
                  : 'bg-[#D97706]/10 text-[#B45309]'
            }`}
          >
            {calc.overallOk ? 'CUMPLE AEA 90364' : 'REQUIERE REVISIÓN'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className={elevatedTileCls}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Sección Sugerida</div>
            <div className={`mt-1 font-mono tabular-nums text-lg font-bold tracking-tight ${isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}`}>
              {calc.sectionMm2} mm² {material}
            </div>
          </div>

          <div className={elevatedTileCls}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Protección PIA / QM</div>
            <div className={`mt-1 font-mono tabular-nums text-lg font-bold tracking-tight ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
              {breakerCurve}{calc.suggestedInA} <span className={`text-xs font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>({calc.minIcuKa} kA)</span>
            </div>
          </div>

          <div className={`${elevatedTileCls} col-span-2 sm:col-span-1`}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Corriente Ib / Iz</div>
            <div className={`mt-1 font-mono tabular-nums text-[15px] font-semibold ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
              {calc.ibAmps} A / {calc.izCorrectedA} A
            </div>
          </div>

          <div className={elevatedTileCls}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Caída Tensión ΔV</div>
            <div
              className={`mt-1 font-mono tabular-nums text-[15px] font-semibold ${
                calc.deltaVOk
                  ? isDark ? 'text-[#30D158]' : 'text-[#16A34A]'
                  : isDark ? 'text-[#FF453A]' : 'text-[#DC2626]'
              }`}
            >
              {calc.deltaVPercent}% <span className={`text-xs font-normal ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>({calc.deltaVVolts} V)</span>
            </div>
          </div>

          <div className={elevatedTileCls}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Ik Tablero / Fin</div>
            <div className={`mt-1 font-mono tabular-nums text-[15px] font-semibold ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
              {calc.ikMaxKa} / {calc.ikEndKa} kA
            </div>
          </div>

          <div className={`${elevatedTileCls} col-span-2 sm:col-span-1`}>
            <div className={`text-[11px] font-medium ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>Soportabilidad I²t</div>
            <div
              className={`mt-1 font-mono tabular-nums text-[15px] font-semibold ${
                calc.thermalShortOk
                  ? isDark ? 'text-[#30D158]' : 'text-[#16A34A]'
                  : isDark ? 'text-[#FF453A]' : 'text-[#DC2626]'
              }`}
            >
              {calc.thermalShortOk ? 'CUMPLE' : 'EXCEDIDO'}
            </div>
          </div>
        </div>

        <div className={`${elevatedTileCls} space-y-1.5 text-[12px]`}>
          <div className={`font-medium ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
            {calc.selectivityStatus}
          </div>
          {calc.recommendations.length > 0 && (
            <ul className={`list-disc pl-4 text-[11.5px] space-y-0.5 ${isDark ? 'text-[#FF9F0A]' : 'text-[#B45309]'}`}>
              {calc.recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          )}
        </div>

        <ProtectionCoordinationChartSvg
          input={{
            phases,
            powerKw,
            voltageV,
            cosPhi,
            efficiency: circuitKind === 'motor' ? 0.9 : 1.0,
            lengthM,
            material,
            insulation,
            method,
            ambientTempC,
            groupingCircuits,
            trafoKva,
            circuitKind,
            breakerCurve,
          }}
          result={calc}
          isDark={isDark}
        />
      </div>
    </div>
  );

  return (
    <div
      className={`flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 animate-view-enter ${
        isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'
      }`}
    >
      <div className="max-w-[1140px] mx-auto space-y-6">
        {/* Encabezado limpio estilo Apple */}
        <header className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className={`w-5 h-5 shrink-0 ${isDark ? 'text-[#0A84FF]' : 'text-[#0066CC]'}`} />
            <h1 className={`text-lg sm:text-2xl font-semibold tracking-[-0.02em] ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
              Verificación Eléctrica Normativa AEA 90364 / IRAM NM 247-3
            </h1>
          </div>
          <p className={`text-[13px] leading-relaxed ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
            {context === 'lighting'
              ? 'Dimensionamiento de circuitos seccionales de iluminación 3D, caídas ΔV ≤ 3% y selección de protecciones.'
              : context === 'automation'
                ? 'Auditoría automática de cargas y comando del esquema activo junto a la calculadora paramétrica normativa.'
                : 'Calculadora de conductores IRAM NM 247-3, calibres PIA/QM, caída de tensión ΔV%, cortocircuito Ik y selectividad.'}
          </p>
        </header>

        {context === 'standalone' ? (
          <>
            {calculatorSection}
            <div
              className={`rounded-2xl border px-4 py-3 flex items-start gap-3 text-[12.5px] leading-relaxed ${
                isDark
                  ? 'bg-[#141416] border-white/[0.08] text-[#A1A1A6]'
                  : 'bg-[#F5F5F7] border-black/[0.06] text-[#6E6E73]'
              }`}
            >
              <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-[#0A84FF]' : 'text-[#0066CC]'}`} />
              <span>
                Esta herramienta también se encuentra integrada con{' '}
                <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>auditoría automática en vivo</strong> dentro de{' '}
                <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>Automatización y Tableros</strong> (pestaña <em>4. Cálculo AEA</em>) y dentro de{' '}
                <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>Luminotecnia 3D</strong> (pestaña <em>2. Cálculo AEA</em>).
              </span>
            </div>
          </>
        ) : (
          <>
            {/* Auditoría Automática según contexto */}
            <div className={`${bentoCardCls} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${isDark ? 'text-[#0A84FF]' : 'text-[#0066CC]'}`} />
                  <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                    {context === 'lighting'
                      ? `Auditoría Automática de Circuitos de Iluminación (${lightingRooms.length} recintos)`
                      : `Auditoría Automática del Proyecto Activo (${netlist.name || 'Proyecto CAD'})`}
                  </h2>
                </div>
                <label className="flex items-center gap-2 text-[12px]">
                  <span className={isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}>
                    {context === 'lighting' ? 'Distancia circuito (m):' : 'Distancia motor (m):'}
                  </span>
                  <input
                    type="number"
                    min={2}
                    max={300}
                    value={auditLengthM}
                    onChange={(e) => setAuditLengthM(Math.max(2, Number(e.target.value) || 25))}
                    className={`w-20 px-2.5 py-1.5 rounded-xl border font-mono tabular-nums text-[12px] outline-none ${
                      isDark
                        ? 'bg-[#1C1C1E] border-white/[0.12] text-[#F5F5F7] focus:border-[#0A84FF]'
                        : 'bg-white border-black/[0.10] text-[#1D1D1F] focus:border-[#0066CC]'
                    }`}
                  />
                </label>
              </div>

              {audits.length === 0 ? (
                <div className={`text-[13px] py-2 ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
                  {context === 'lighting'
                    ? 'Agrega al menos un recinto en la escena 3D para auditar sus circuitos de iluminación.'
                    : 'El esquema actual no tiene motores ni cargas activas asignadas. Inserta un circuito o usa la calculadora inferior.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {audits.map((a) => (
                    <div key={a.tag} className={`${elevatedTileCls} space-y-2 text-xs`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono font-semibold truncate ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                          {a.tag} · {a.description}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                            a.status === 'OK'
                              ? isDark
                                ? 'bg-[#30D158]/15 text-[#30D158]'
                                : 'bg-[#16A34A]/10 text-[#15803D]'
                              : isDark
                                ? 'bg-[#FF9F0A]/15 text-[#FF9F0A]'
                                : 'bg-[#D97706]/10 text-[#B45309]'
                          }`}
                        >
                          {a.status}
                        </span>
                      </div>
                      <div className={`grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[11px] ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
                        <div>
                          Ib / In: <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>{a.ibAmps}A / {a.inBreakerA}A</strong>
                        </div>
                        <div>
                          Sección Cu: <strong className={isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}>{a.sectionMm2} mm²</strong>
                        </div>
                        <div>
                          Iz corr.: <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>{a.izCorrectedA} A</strong>
                        </div>
                        <div>
                          ΔV% / Ik: <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>{a.deltaVPercent}% · {a.ikEndKa}kA</strong>
                        </div>
                      </div>
                      <div className={`text-[11px] leading-snug ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]'}`}>
                        {a.selectivityNote}
                      </div>
                      {a.protNodeId && a.recommendedInA && (a.status === 'ALERTA' || a.recommendedInA !== a.inBreakerA) && (
                        <button
                          type="button"
                          onClick={() => {
                            const targetNode = netlist.nodes.find((n) => n.id === a.protNodeId);
                            if (!targetNode) return;
                            updateComponent(targetNode.id, {
                              ratedCurrentA: a.recommendedInA,
                              state: { ...targetNode.state, irAmps: a.recommendedInA },
                            });
                            showToast(`Protección ${a.protectionTag} ajustada a ${a.recommendedInA}A (AEA 90364)`, 'success');
                          }}
                          className={`${primaryBtnCls} mt-1 px-3 py-1 text-[11px]`}
                        >
                          Aplicar ajuste AEA ({a.recommendedInA}A)
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {calculatorSection}
          </>
        )}

        {/* Planilla Multicircuito, Equilibrio R-S-T y Banco de Capacitores */}
        <div className={`${bentoCardCls} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PlugZap className={`w-4 h-4 ${isDark ? 'text-[#0A84FF]' : 'text-[#0066CC]'}`} />
              <h2 className={`text-[14px] font-semibold tracking-[-0.01em] ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                Planilla Multicircuito, Equilibrio R-S-T y cos φ
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {context === 'automation' && audits.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const imported: LoadScheduleItem[] = audits.map((a, i) => {
                      const v = a.phases === '3F' ? 380 : 220;
                      const pf = a.tag === 'MANDO' ? 0.95 : 0.85;
                      const pW = a.phases === '3F' ? Math.round(Math.sqrt(3) * v * a.ibAmps * pf) : Math.round(v * a.ibAmps * pf);
                      return {
                        id: `sch-${a.tag}-${i}`,
                        tag: a.tag,
                        description: a.description,
                        phases: a.phases,
                        powerW: Math.max(50, pW),
                        cosPhi: pf,
                        voltageV: v,
                        currentA: a.ibAmps,
                        sectionMm2: a.sectionMm2,
                        breakerLabel: `C${a.inBreakerA}`,
                        deltaVPercent: a.deltaVPercent,
                      };
                    });
                    setScheduleItems(imported);
                    showToast(`Importados ${imported.length} circuitos desde el esquema`, 'success');
                  }}
                  className={`${secondaryBtnCls} px-3 py-1.5 text-[11.5px]`}
                >
                  Importar Esquema ({audits.length})
                </button>
              )}

              {isLightingCtx && lightingRooms.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleLoadLightingToSchedule}
                    className={`${secondaryBtnCls} px-3 py-1.5 text-[11.5px]`}
                  >
                    Cargar Recintos ({lightingRooms.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const panelNetlist = buildLightingPanelNetlist(lightingRooms, lightingLuminaires);
                      loadCustomNetlist(panelNetlist, 'panel2d');
                      showToast(`Tablero seccional generado (${lightingRooms.length} circuitos)`, 'success');
                    }}
                    className={`${primaryBtnCls} px-3 py-1.5 text-[11.5px]`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" /> Tablero Iluminación
                  </button>
                </>
              )}

              {scheduleSummary.items.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const panelNetlist = buildLoadSchedulePanelNetlist(scheduleSummary.items, scheduleSummary);
                      loadCustomNetlist(panelNetlist, 'panel2d');
                      showToast(`Tablero 2D generado (${scheduleSummary.items.length} circuitos)`, 'success');
                    }}
                    className={`${primaryBtnCls} px-3 py-1.5 text-[11.5px]`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" /> Generar Tablero 2D
                  </button>
                  <button
                    type="button"
                    onClick={handleExportScheduleCsv}
                    className={`${secondaryBtnCls} px-3 py-1.5 text-[11.5px]`}
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar CSV
                  </button>
                </>
              )}
            </div>
          </div>

          {scheduleSummary.items.length === 0 ? (
            <div className={`text-[13px] py-2 leading-relaxed ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
              Usa <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>Agregar a Planilla</strong> en la calculadora para acumular circuitos, verificar el equilibrio de fases R-S-T y dimensionar el banco de capacitores (cos φ ≥ 0,95).
            </div>
          ) : (
            <>
              {/* Tarjetas móviles */}
              <div className="sm:hidden space-y-2">
                {scheduleSummary.items.map((it) => (
                  <div key={it.id} className={`${elevatedTileCls} text-[12px] space-y-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono font-semibold truncate ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                        <span className={isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}>{it.tag}</span> · {it.description}
                      </span>
                      <button
                        type="button"
                        aria-label={`Quitar ${it.tag}`}
                        onClick={() => setScheduleItems((prev) => prev.filter((x) => x.id !== it.id))}
                        className={`p-1 rounded-lg transition-colors ${
                          isDark ? 'text-[#FF453A] hover:bg-white/[0.06]' : 'text-[#DC2626] hover:bg-black/[0.04]'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[11px]">
                      <span className={isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}>
                        {it.powerW}W · cos {it.cosPhi} · {it.currentA}A
                      </span>
                      {it.phases === '1F' ? (
                        <select
                          aria-label={`Fase ${it.tag}`}
                          value={it.phaseAssign || 'R'}
                          onChange={(e) => {
                            const nextPh = e.target.value as 'R' | 'S' | 'T';
                            setScheduleItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x)));
                          }}
                          className={`px-2 py-0.5 rounded-lg border font-mono text-[11px] ${
                            isDark ? 'bg-[#141416] border-white/[0.12] text-[#F5F5F7]' : 'bg-[#F5F5F7] border-black/[0.10] text-[#1D1D1F]'
                          }`}
                        >
                          <option value="R">Fase R</option>
                          <option value="S">Fase S</option>
                          <option value="T">Fase T</option>
                        </select>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            isDark ? 'bg-[#0A84FF]/15 text-[#2997FF]' : 'bg-[#0066CC]/10 text-[#0066CC]'
                          }`}
                        >
                          R-S-T
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabla desktop */}
              <div
                className={`hidden sm:block overflow-x-auto rounded-2xl border ${
                  isDark ? 'bg-[#1C1C1E] border-white/[0.07]' : 'bg-white border-black/[0.05]'
                }`}
              >
                <table className="w-full text-left text-[12px] font-mono tabular-nums border-collapse">
                  <thead>
                    <tr
                      className={`border-b text-[10.5px] font-sans font-semibold ${
                        isDark ? 'border-white/[0.08] text-[#8E8E93]' : 'border-black/[0.06] text-[#6E6E73]'
                      }`}
                    >
                      <th className="py-2.5 px-3.5">Circ.</th>
                      <th className="py-2.5 px-3">Descripción</th>
                      <th className="py-2.5 px-3">Fase</th>
                      <th className="py-2.5 px-3">Potencia</th>
                      <th className="py-2.5 px-3">cos φ</th>
                      <th className="py-2.5 px-3">Ib</th>
                      <th className="py-2.5 px-3">Cable / Prot.</th>
                      <th className="py-2.5 px-3">ΔV</th>
                      <th className="py-2.5 px-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleSummary.items.map((it) => (
                      <tr
                        key={it.id}
                        className={`border-b last:border-b-0 transition-colors ${
                          isDark
                            ? 'border-white/[0.06] hover:bg-white/[0.02]'
                            : 'border-black/[0.05] hover:bg-black/[0.015]'
                        }`}
                      >
                        <td className={`py-2.5 px-3.5 font-semibold ${isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}`}>
                          {it.tag}
                        </td>
                        <td className={`py-2.5 px-3 font-sans ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                          {it.description}
                        </td>
                        <td className="py-2.5 px-3">
                          {it.phases === '1F' ? (
                            <select
                              aria-label={`Fase circuito ${it.tag}`}
                              value={it.phaseAssign || 'R'}
                              onChange={(e) => {
                                const nextPh = e.target.value as 'R' | 'S' | 'T';
                                setScheduleItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x)));
                              }}
                              className={`px-2 py-0.5 rounded-lg border font-mono text-[11px] ${
                                isDark ? 'bg-[#141416] border-white/[0.12] text-[#F5F5F7]' : 'bg-[#F5F5F7] border-black/[0.10] text-[#1D1D1F]'
                              }`}
                            >
                              <option value="R">R</option>
                              <option value="S">S</option>
                              <option value="T">T</option>
                            </select>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                isDark ? 'bg-[#0A84FF]/15 text-[#2997FF]' : 'bg-[#0066CC]/10 text-[#0066CC]'
                              }`}
                            >
                              RST
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">{it.powerW} W</td>
                        <td className="py-2.5 px-3">{it.cosPhi}</td>
                        <td className={`py-2.5 px-3 font-medium ${isDark ? 'text-[#30D158]' : 'text-[#16A34A]'}`}>
                          {it.currentA} A
                        </td>
                        <td className={`py-2.5 px-3 ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                          {it.sectionMm2} mm² · {it.breakerLabel}
                        </td>
                        <td className="py-2.5 px-3">{it.deltaVPercent}%</td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            aria-label={`Eliminar ${it.tag}`}
                            onClick={() => setScheduleItems((prev) => prev.filter((x) => x.id !== it.id))}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isDark ? 'text-[#8E8E93] hover:text-[#FF453A] hover:bg-white/[0.06]' : 'text-[#6E6E73] hover:text-[#DC2626] hover:bg-black/[0.04]'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Resumen R-S-T y Banco de Capacitores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className={`${elevatedTileCls} space-y-2.5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[12.5px] font-semibold ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                      Equilibrio de Fases R-S-T
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono tabular-nums text-[10.5px] font-semibold ${
                        scheduleSummary.balancedOk
                          ? isDark
                            ? 'bg-[#30D158]/15 text-[#30D158]'
                            : 'bg-[#16A34A]/10 text-[#15803D]'
                          : isDark
                            ? 'bg-[#FF9F0A]/15 text-[#FF9F0A]'
                            : 'bg-[#D97706]/10 text-[#B45309]'
                      }`}
                    >
                      Desequilibrio {scheduleSummary.imbalancePct}% {scheduleSummary.balancedOk ? '(OK ≤ 15%)' : '(REVISAR)'}
                    </span>
                  </div>
                  <div className={`grid grid-cols-3 gap-2 font-mono tabular-nums text-[11.5px] ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
                    <div>
                      <span className={`font-semibold ${isDark ? 'text-[#FF453A]' : 'text-[#DC2626]'}`}>R:</span>{' '}
                      {(scheduleSummary.phaseWatts.R / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.R} A)
                    </div>
                    <div>
                      <span className={`font-semibold ${isDark ? 'text-[#FF9F0A]' : 'text-[#D97706]'}`}>S:</span>{' '}
                      {(scheduleSummary.phaseWatts.S / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.S} A)
                    </div>
                    <div>
                      <span className={`font-semibold ${isDark ? 'text-[#BF5AF2]' : 'text-[#7C3AED]'}`}>T:</span>{' '}
                      {(scheduleSummary.phaseWatts.T / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.T} A)
                    </div>
                  </div>
                </div>

                <div className={`${elevatedTileCls} space-y-2.5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[12.5px] font-semibold ${isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}`}>
                      Factor de Potencia & Banco Capacitores
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono tabular-nums text-[10.5px] font-semibold ${
                        scheduleSummary.weightedCosPhi >= 0.95
                          ? isDark
                            ? 'bg-[#30D158]/15 text-[#30D158]'
                            : 'bg-[#16A34A]/10 text-[#15803D]'
                          : isDark
                            ? 'bg-[#0A84FF]/15 text-[#2997FF]'
                            : 'bg-[#0066CC]/10 text-[#0066CC]'
                      }`}
                    >
                      cos φ = {scheduleSummary.weightedCosPhi}
                    </span>
                  </div>
                  <div className={`font-mono tabular-nums text-[11.5px] flex flex-wrap items-center justify-between gap-2 ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
                    <span>
                      Total: <strong className={isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]'}>{(scheduleSummary.totalWatts / 1000).toFixed(2)} kW</strong> / {(scheduleSummary.totalVa / 1000).toFixed(2)} kVA
                    </span>
                    <span>
                      {scheduleSummary.capacitorKvarRequired > 0 ? (
                        <>
                          Banco p/ 0,95:{' '}
                          <strong className={isDark ? 'text-[#FF9F0A]' : 'text-[#B45309]'}>
                            {scheduleSummary.capacitorKvarRequired} kVAr
                          </strong>{' '}
                          (Paso {scheduleSummary.suggestedCapacitorStepKvar} kVAr)
                        </>
                      ) : (
                        <strong className={isDark ? 'text-[#30D158]' : 'text-[#16A34A]'}>Cumple cos φ ≥ 0,95 (0 kVAr)</strong>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
