import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, AlertTriangle, Calculator, Zap, CheckCircle2, Info, Sun, Cpu, PlugZap, Plus, Trash2, Download, LayoutGrid } from 'lucide-react';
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
  const { theme, netlist, loadCustomNetlist, loadScheduleItems: scheduleItems, setLoadScheduleItems: setScheduleItems, updateComponent } = useCadStore();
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

  const cardCls = `rounded-xl border p-3.5 sm:p-4 ${
    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
  }`;
  const subBoxCls = `p-2.5 rounded-lg border ${
    isDark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50 border-slate-200'
  }`;
  const inputCls = `mt-1 w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs ${
    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
  }`;

  const calculatorSection = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className={`${cardCls} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`font-bold text-xs uppercase flex items-center gap-1.5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
            <Calculator className="w-4 h-4" /> Parámetros de Línea y Protección (AEA 90364)
          </div>
          {context === 'standalone' && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => applyPreset('motor')}
                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border flex items-center gap-1 transition ${
                  circuitKind === 'motor'
                    ? 'bg-sky-600 text-white border-sky-500'
                    : isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Cpu className="w-3 h-3" /> Motor 3~
              </button>
              <button
                type="button"
                onClick={() => applyPreset('lighting')}
                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border flex items-center gap-1 transition ${
                  circuitKind === 'lighting'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Sun className="w-3 h-3" /> Iluminación 1~
              </button>
              <button
                type="button"
                onClick={() => applyPreset('general')}
                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border flex items-center gap-1 transition ${
                  circuitKind === 'general'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <PlugZap className="w-3 h-3" /> Toma General
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Sistema:</span>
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
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Potencia (kW):</span>
            <input type="number" step="0.5" min={0.2} max={250} value={powerKw} onChange={(e) => setPowerKw(Math.max(0.2, Number(e.target.value) || 1))} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Longitud (m):</span>
            <input type="number" step="5" min={1} max={500} value={lengthM} onChange={(e) => setLengthM(Math.max(1, Number(e.target.value) || 10))} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Uso Circuito:</span>
            <select value={circuitKind} onChange={(e) => setCircuitKind(e.target.value as CircuitKind)} className={inputCls}>
              <option value="motor">Fuerza Motriz (ΔV≤5%)</option>
              <option value="lighting">Iluminación (ΔV≤3%)</option>
              <option value="general">Toma / General (ΔV≤5%)</option>
            </select>
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Material:</span>
            <select value={material} onChange={(e) => setMaterial(e.target.value as ConductorMaterial)} className={inputCls}>
              <option value="Cu">Cobre (Cu)</option>
              <option value="Al">Aluminio (Al)</option>
            </select>
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Aislación:</span>
            <select value={insulation} onChange={(e) => setInsulation(e.target.value as InsulationType)} className={inputCls}>
              <option value="PVC_70">IRAM NM 247-3 (PVC 70°C)</option>
              <option value="XLPE_90">IRAM 2178 (XLPE 90°C)</option>
            </select>
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Instalación:</span>
            <select value={method} onChange={(e) => setMethod(e.target.value as InstallMethod)} className={inputCls}>
              <option value="B1">B1 - Caño embutido/vista</option>
              <option value="B2">B2 - Cablecanal ranurado</option>
              <option value="E">E - Bandeja perforada</option>
            </select>
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Temp. Amb (°C):</span>
            <input type="number" min={15} max={60} value={ambientTempC} onChange={(e) => setAmbientTempC(Number(e.target.value) || 40)} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Circuitos Agrup.:</span>
            <input type="number" min={1} max={9} value={groupingCircuits} onChange={(e) => setGroupingCircuits(Math.max(1, Number(e.target.value) || 1))} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>cos φ:</span>
            <input type="number" step="0.05" min={0.5} max={1} value={cosPhi} onChange={(e) => setCosPhi(Number(e.target.value) || 0.85)} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Trafo Aguas Arriba (kVA):</span>
            <input type="number" step="25" min={25} max={2500} value={trafoKva} onChange={(e) => setTrafoKva(Math.max(25, Number(e.target.value) || 315))} className={inputCls} />
          </label>
          <label>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Curva Disparo:</span>
            <select value={breakerCurve} onChange={(e) => setBreakerCurve(e.target.value as BreakerCurve)} className={inputCls}>
              <option value="B">Curva B (Resistivo)</option>
              <option value="C">Curva C (Estándar)</option>
              <option value="D">Curva D (Motores)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Resultados Normativos */}
      <div className={`${cardCls} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`font-bold text-xs uppercase flex items-center gap-1.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
            {calc.overallOk ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4 text-amber-500" />}
            Dimensionamiento y Verificación
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddToSchedule}
              className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Agregar a Planilla
            </button>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                calc.overallOk
                  ? isDark ? 'bg-emerald-600/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                  : isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-700'
              }`}
            >
              {calc.overallOk ? 'CUMPLE AEA 90364' : 'REQUIERE REVISIÓN'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
          <div className={subBoxCls}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Sección Sugerida</div>
            <div className={`text-base font-black ${isDark ? 'text-sky-400' : 'text-sky-600'}`}>{calc.sectionMm2} mm² {material}</div>
          </div>
          <div className={subBoxCls}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Protección PIA / QM</div>
            <div className={`text-base font-black ${isDark ? 'text-amber-300' : 'text-amber-600'}`}>{breakerCurve}{calc.suggestedInA} ({calc.minIcuKa} kA)</div>
          </div>
          <div className={`${subBoxCls} col-span-2 sm:col-span-1`}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Corriente Ib / Iz</div>
            <div className={`text-sm font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{calc.ibAmps} A / {calc.izCorrectedA} A</div>
          </div>
          <div className={subBoxCls}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Caída Tensión ΔV</div>
            <div className={`text-sm font-bold ${calc.deltaVOk ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : 'text-rose-500'}`}>
              {calc.deltaVPercent}% ({calc.deltaVVolts} V)
            </div>
          </div>
          <div className={subBoxCls}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Ik Tablero / Fin</div>
            <div className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{calc.ikMaxKa} / {calc.ikEndKa} kA</div>
          </div>
          <div className={`${subBoxCls} col-span-2 sm:col-span-1`}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Soportabilidad I²t</div>
            <div className={`text-sm font-bold ${calc.thermalShortOk ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : 'text-rose-500'}`}>
              {calc.thermalShortOk ? 'CUMPLE' : 'EXCEDIDO'}
            </div>
          </div>
        </div>

        <div className={`p-2.5 rounded-lg border text-xs space-y-1 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
          <div className={`font-semibold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>{calc.selectivityStatus}</div>
          {calc.recommendations.length > 0 && (
            <ul className={`list-disc pl-4 text-[11px] space-y-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              {calc.recommendations.map((rec) => <li key={rec}>{rec}</li>)}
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
    <div className={`flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 animate-view-enter ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className={`text-base sm:text-lg font-bold flex items-center gap-2 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              <ShieldCheck className="w-5 h-5" /> Verificación Eléctrica Normativa AEA 90364 / IRAM NM 247-3
            </h1>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {context === 'lighting'
                ? 'Dimensionamiento de circuitos seccionales de iluminación 3D, caídas ΔV ≤ 3% y selección de protecciones.'
                : context === 'automation'
                  ? 'Auditoría automática de cargas y comando del esquema activo + calculadora paramétrica normativa.'
                  : 'Calculadora de conductores IRAM NM 247-3, calibres PIA/QM, caída de tensión ΔV%, cortocircuito Ik y selectividad.'}
            </p>
          </div>
        </div>

        {context === 'standalone' ? (
          <>
            {calculatorSection}
            <div className={`rounded-xl border p-3 flex items-start gap-2.5 text-xs ${isDark ? 'bg-slate-900/70 border-slate-800 text-slate-300' : 'bg-sky-50 border-sky-200 text-slate-700'}`}>
              <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-sky-400' : 'text-sky-600'}`} />
              <span>
                Esta herramienta también se encuentra integrada con <strong>auditoría automática en vivo</strong> dentro de{' '}
                <strong>Automatización y Tableros</strong> (pestaña <em>4. Cálculo AEA</em>) y dentro de{' '}
                <strong>Luminotecnia 3D</strong> (pestaña <em>2. Cálculo AEA</em>).
              </span>
            </div>
          </>
        ) : (
          <>
            {/* Auditoría Automática según contexto (Automatización o Luminotecnia 3D) */}
            <div className={`${cardCls} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`font-bold text-xs uppercase flex items-center gap-1.5 ${isDark ? 'text-sky-400' : 'text-sky-600'}`}>
                  <Zap className="w-4 h-4" />{' '}
                  {context === 'lighting'
                    ? `Auditoría Automática de Circuitos de Iluminación (${lightingRooms.length} recintos)`
                    : `Auditoría Automática del Proyecto Activo (${netlist.name || 'Proyecto CAD'})`}
                </span>
                <label className="flex items-center gap-1.5 text-[11px] font-mono">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                    {context === 'lighting' ? 'Distancia circuito (m):' : 'Distancia motor (m):'}
                  </span>
                  <input
                    type="number"
                    min={2}
                    max={300}
                    value={auditLengthM}
                    onChange={(e) => setAuditLengthM(Math.max(2, Number(e.target.value) || 25))}
                    className={`w-16 px-2 py-1 rounded border font-mono ${
                      isDark ? 'bg-slate-800 border-slate-700 text-amber-300' : 'bg-slate-50 border-slate-300 text-amber-700'
                    }`}
                  />
                </label>
              </div>

              {audits.length === 0 ? (
                <div className={`text-xs py-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {context === 'lighting'
                    ? 'Agrega al menos un recinto en la escena 3D para auditar sus circuitos de iluminación.'
                    : 'El esquema actual no tiene motores ni cargas activas asignadas. Inserta un circuito o usa la calculadora inferior.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {audits.map((a) => (
                    <div
                      key={a.tag}
                      className={`p-3 rounded-lg border space-y-1.5 text-xs ${
                        a.status === 'OK'
                          ? isDark ? 'bg-emerald-950/20 border-emerald-700/50' : 'bg-emerald-50 border-emerald-200'
                          : isDark ? 'bg-amber-950/25 border-amber-600/60' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className={`font-mono truncate ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                          {a.tag} · {a.description}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0 ${a.status === 'OK' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}>
                          {a.status}
                        </span>
                      </div>
                      <div className={`grid grid-cols-2 gap-1 font-mono text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        <div>Ib / In: <strong>{a.ibAmps}A / {a.inBreakerA}A</strong></div>
                        <div>Sección Cu: <strong className={isDark ? 'text-sky-300' : 'text-sky-600'}>{a.sectionMm2} mm²</strong></div>
                        <div>Iz corr.: <strong>{a.izCorrectedA} A</strong></div>
                        <div>ΔV% / Ik: <strong>{a.deltaVPercent}% · {a.ikEndKa}kA</strong></div>
                      </div>
                      <div className={`text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{a.selectivityNote}</div>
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
                          className="mt-1 px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10.5px] font-bold"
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
        <div className={`${cardCls} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`font-bold text-xs uppercase flex items-center gap-1.5 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              <PlugZap className="w-4 h-4" /> Planilla Multicircuito, Equilibrio R-S-T y cos φ
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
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
                  className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                    isDark ? 'bg-slate-800 border-slate-700 text-emerald-300 hover:bg-slate-700' : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  Importar Esquema ({audits.length})
                </button>
              )}
              {isLightingCtx && lightingRooms.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleLoadLightingToSchedule}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                      isDark ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700' : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    }`}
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
                    className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <LayoutGrid className="w-3 h-3" /> Tablero Iluminación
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
                    className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <LayoutGrid className="w-3 h-3" /> Generar Tablero 2D
                  </button>
                  <button
                    type="button"
                    onClick={handleExportScheduleCsv}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                      isDark ? 'bg-slate-800 border-slate-700 text-sky-300 hover:bg-slate-700' : 'bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100'
                    }`}
                  >
                    <Download className="w-3 h-3" /> Exportar CSV
                  </button>
                </>
              )}
            </div>
          </div>

          {scheduleSummary.items.length === 0 ? (
            <div className={`text-xs py-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Usa <strong>Agregar a Planilla</strong> en la calculadora para acumular circuitos, verificar el equilibrio de fases R-S-T y dimensionar el banco de capacitores (cos φ ≥ 0,95).
            </div>
          ) : (
            <>
              {/* Tarjetas móviles */}
              <div className="sm:hidden space-y-1.5">
                {scheduleSummary.items.map((it) => (
                  <div key={it.id} className={`${subBoxCls} text-[11px] space-y-1`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-amber-400 truncate">{it.tag} · {it.description}</span>
                      <button
                        type="button"
                        aria-label={`Quitar ${it.tag}`}
                        onClick={() => setScheduleItems((prev) => prev.filter((x) => x.id !== it.id))}
                        className="text-rose-400 hover:text-rose-300 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                      <span>{it.powerW}W · cos {it.cosPhi} · {it.currentA}A</span>
                      {it.phases === '1F' ? (
                        <select
                          aria-label={`Fase ${it.tag}`}
                          value={it.phaseAssign || 'R'}
                          onChange={(e) => {
                            const nextPh = e.target.value as 'R' | 'S' | 'T';
                            setScheduleItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x)));
                          }}
                          className={`px-1.5 py-0.5 rounded border font-mono text-[10.5px] ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                        >
                          <option value="R">Fase R</option>
                          <option value="S">Fase S</option>
                          <option value="T">Fase T</option>
                        </select>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-600/20 text-indigo-300">R-S-T</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabla desktop */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs font-mono border-collapse">
                  <thead>
                    <tr className={`border-b text-[10px] uppercase ${isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-1.5 px-2">Circ.</th>
                      <th className="py-1.5 px-2">Descripción</th>
                      <th className="py-1.5 px-2">Fase</th>
                      <th className="py-1.5 px-2">Potencia</th>
                      <th className="py-1.5 px-2">cos φ</th>
                      <th className="py-1.5 px-2">Ib</th>
                      <th className="py-1.5 px-2">Cable / Prot.</th>
                      <th className="py-1.5 px-2">ΔV</th>
                      <th className="py-1.5 px-1"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleSummary.items.map((it) => (
                      <tr key={it.id} className={`border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <td className="py-1.5 px-2 font-bold text-amber-400">{it.tag}</td>
                        <td className="py-1.5 px-2 font-sans">{it.description}</td>
                        <td className="py-1.5 px-2">
                          {it.phases === '1F' ? (
                            <select
                              aria-label={`Fase circuito ${it.tag}`}
                              value={it.phaseAssign || 'R'}
                              onChange={(e) => {
                                const nextPh = e.target.value as 'R' | 'S' | 'T';
                                setScheduleItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x)));
                              }}
                              className={`px-1.5 py-0.5 rounded border font-mono text-[11px] ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                            >
                              <option value="R">R</option>
                              <option value="S">S</option>
                              <option value="T">T</option>
                            </select>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-600/20 text-indigo-400 font-bold">RST</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2">{it.powerW} W</td>
                        <td className="py-1.5 px-2">{it.cosPhi}</td>
                        <td className="py-1.5 px-2 text-emerald-400">{it.currentA} A</td>
                        <td className="py-1.5 px-2 text-sky-400">{it.sectionMm2} mm² · {it.breakerLabel}</td>
                        <td className="py-1.5 px-2">{it.deltaVPercent}%</td>
                        <td className="py-1.5 px-1 text-right">
                          <button
                            type="button"
                            aria-label={`Eliminar ${it.tag}`}
                            onClick={() => setScheduleItems((prev) => prev.filter((x) => x.id !== it.id))}
                            className="text-rose-400 hover:text-rose-300 p-1"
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
                <div className={`${subBoxCls} space-y-1.5 text-xs`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Equilibrio de Fases R-S-T</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${scheduleSummary.balancedOk ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}>
                      Desequilibrio {scheduleSummary.imbalancePct}% {scheduleSummary.balancedOk ? '(OK ≤ 15%)' : '(REVISAR)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                    <div><span className="text-rose-400 font-bold">R:</span> {(scheduleSummary.phaseWatts.R / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.R} A)</div>
                    <div><span className="text-amber-400 font-bold">S:</span> {(scheduleSummary.phaseWatts.S / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.S} A)</div>
                    <div><span className="text-purple-400 font-bold">T:</span> {(scheduleSummary.phaseWatts.T / 1000).toFixed(2)} kW ({scheduleSummary.phaseAmps.T} A)</div>
                  </div>
                </div>

                <div className={`${subBoxCls} space-y-1.5 text-xs`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Factor de Potencia & Banco Capacitores</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${scheduleSummary.weightedCosPhi >= 0.95 ? 'bg-emerald-600 text-white' : 'bg-sky-600 text-white'}`}>
                      cos φ = {scheduleSummary.weightedCosPhi}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                    <span>Total: <strong>{(scheduleSummary.totalWatts / 1000).toFixed(2)} kW</strong> / {(scheduleSummary.totalVa / 1000).toFixed(2)} kVA</span>
                    <span>
                      {scheduleSummary.capacitorKvarRequired > 0
                        ? <>Banco p/ 0,95: <strong className="text-amber-400">{scheduleSummary.capacitorKvarRequired} kVAr</strong> (Paso {scheduleSummary.suggestedCapacitorStepKvar} kVAr)</>
                        : <strong className="text-emerald-400">Cumple cos φ ≥ 0,95 (0 kVAr)</strong>}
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
