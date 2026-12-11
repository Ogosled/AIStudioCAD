import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Download,
  LayoutGrid,
  SlidersHorizontal,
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
import { NumericStepperInput } from './NumericStepperInput';

export interface ElectricalCalcAeaViewProps {
  context?: 'automation' | 'lighting' | 'standalone';
  lightingRooms?: LightingRoom[];
  lightingLuminaires?: PlacedLuminaire[];
  onOpenLightingPanel?: () => void;
}

type AeaSubTab = 'circuits' | 'calculator' | 'schedule';

function fmtEs(val: number, decimals?: number): string {
  const str = typeof decimals === 'number' ? val.toFixed(decimals) : String(val);
  return str.replace('.', ',');
}

export const ElectricalCalcAeaView: React.FC<ElectricalCalcAeaViewProps> = ({
  context = 'standalone',
  lightingRooms = [],
  lightingLuminaires = [],
  onOpenLightingPanel,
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
  const hasProjectAudit = context === 'lighting' || context === 'automation';

  const [subTab, setSubTab] = useState<AeaSubTab>(hasProjectAudit ? 'circuits' : 'calculator');
  const [showAdvancedCalc, setShowAdvancedCalc] = useState(false);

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
    setSubTab(context === 'standalone' ? 'calculator' : 'circuits');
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
    [
      phases,
      powerKw,
      voltageV,
      cosPhi,
      lengthM,
      material,
      insulation,
      method,
      ambientTempC,
      groupingCircuits,
      trafoKva,
      circuitKind,
      breakerCurve,
    ]
  );

  const scheduleSummary = useMemo(
    () => calculateLoadScheduleSummary(scheduleItems, 0.95),
    [scheduleItems]
  );

  // KPIs agregados para la cabecera de "Circuitos del Proyecto"
  const projectKpis = useMemo(() => {
    const feederAudit = audits.find((a) => a.tag === 'ALIM');
    const branchAudits = audits.filter((a) => a.tag !== 'ALIM');
    const totalLightingWatts = lightingLuminaires.reduce((s, l) => s + l.watts, 0);
    const totalAutoWatts = branchAudits.reduce((s, a) => {
      const v = a.phases === '3F' ? 380 : 220;
      const mult = a.phases === '3F' ? Math.sqrt(3) : 1;
      return s + Math.round(mult * v * a.ibAmps * 0.85);
    }, 0);
    const totalWatts = isLightingCtx ? totalLightingWatts : totalAutoWatts;
    const totalAmps = feederAudit
      ? feederAudit.ibAmps
      : Number(branchAudits.reduce((s, a) => s + a.ibAmps, 0).toFixed(2));
    const maxDeltaV = audits.reduce((mx, a) => Math.max(mx, a.deltaVPercent), 0);
    const maxAllowedDv = isLightingCtx ? 3.0 : 5.0;
    const allOk = audits.length > 0 && audits.every((a) => a.status === 'OK');
    return {
      totalWatts,
      totalAmps,
      maxDeltaV,
      maxAllowedDv,
      allOk,
      branchCount: branchAudits.length,
      systemLabel: isLightingCtx
        ? totalWatts > 3500
          ? '380 V · cos φ 0,92'
          : '220 V · cos φ 0,92'
        : '380/220 V · AEA',
    };
  }, [audits, lightingLuminaires, isLightingCtx]);

  const handleAddToSchedule = () => {
    const kindName =
      circuitKind === 'motor' ? 'Fuerza Motriz' : circuitKind === 'lighting' ? 'Iluminación' : 'Uso General';
    const nextItem: LoadScheduleItem = {
      id: `circ-${Date.now().toString(36)}-${scheduleItems.length + 1}`,
      tag: `C${scheduleItems.length + 1}`,
      description: `${kindName} (${phases} ${fmtEs(powerKw)} kW)`,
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

  const handleImportAutomationToSchedule = () => {
    const imported: LoadScheduleItem[] = audits.map((a, i) => {
      const v = a.phases === '3F' ? 380 : 220;
      const pf = a.tag === 'MANDO' ? 0.95 : 0.85;
      const pW =
        a.phases === '3F'
          ? Math.round(Math.sqrt(3) * v * a.ibAmps * pf)
          : Math.round(v * a.ibAmps * pf);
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
  };

  const handleGenerateLightingPanel = () => {
    if (onOpenLightingPanel) {
      onOpenLightingPanel();
      showToast(`Tablero de iluminación TS-ILUM sincronizado (${lightingRooms.length} recintos)`, 'success');
      return;
    }
    const panelNetlist = buildLightingPanelNetlist(lightingRooms, lightingLuminaires);
    loadCustomNetlist(panelNetlist, 'panel2d');
    showToast(`Tablero seccional generado (${lightingRooms.length} recintos)`, 'success');
  };

  const handleGenerateSchedulePanel = () => {
    if (isLightingCtx && onOpenLightingPanel) {
      onOpenLightingPanel();
      showToast('Tablero de iluminación TS-ILUM abierto', 'success');
      return;
    }
    const panelNetlist = buildLoadSchedulePanelNetlist(scheduleSummary.items, scheduleSummary);
    loadCustomNetlist(panelNetlist, 'panel2d');
    showToast(`Tablero 2D generado (${scheduleSummary.items.length} circuitos)`, 'success');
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

  const applyCircuitKind = (kind: CircuitKind) => {
    setCircuitKind(kind);
    if (kind === 'motor') {
      setPhases('3F');
      setVoltageV(380);
      setCosPhi(0.85);
      setBreakerCurve('D');
    } else if (kind === 'lighting') {
      setPhases('1F');
      setVoltageV(220);
      setCosPhi(0.92);
      setBreakerCurve('C');
    } else {
      setPhases('1F');
      setVoltageV(220);
      setCosPhi(0.9);
      setBreakerCurve('C');
    }
  };

  // Apple architectural studio design tokens
  const cardCls = `rounded-[22px] border transition-colors ${
    isDark
      ? 'bg-[#161618] border-white/[0.08] shadow-[0_6px_28px_rgba(0,0,0,0.42)]'
      : 'bg-white border-black/[0.06] shadow-[0_2px_14px_rgba(15,23,42,0.04)]'
  }`;
  const subtleSurfaceCls = isDark
    ? 'bg-white/[0.05] border-white/[0.07]'
    : 'bg-[#F5F6F9] border-black/[0.05]';
  const mutedText = isDark ? 'text-[#98989D]' : 'text-[#6E6E73]';
  const primaryText = isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]';
  const labelTextCls = `block text-[12px] font-medium ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`;
  const inputCls = `mt-1.5 w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] font-medium tabular-nums outline-none transition-all ${
    isDark
      ? 'bg-[#1F1F23] border-white/[0.10] text-[#F5F5F7] focus:border-[#0A84FF] focus:ring-2 focus:ring-[#0A84FF]/20'
      : 'bg-[#F9FAFC] border-black/[0.09] text-[#1D1D1F] focus:bg-white focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15'
  }`;
  const segmentedTrackCls = `p-1 rounded-[14px] border ${
    isDark ? 'bg-white/[0.05] border-white/[0.08]' : 'bg-[#ECEEF3] border-black/[0.04]'
  }`;
  const segItemCls = (active: boolean) =>
    `px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-all ${
      active
        ? isDark
          ? 'bg-[#2C2C2E] text-white shadow-sm'
          : 'bg-white text-[#1D1D1F] shadow-[0_1px_5px_rgba(15,23,42,0.09)]'
        : `${mutedText} hover:opacity-100`
    }`;
  const primaryBtnCls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] ${
    isDark
      ? 'bg-[#0A84FF] hover:bg-[#2997FF] text-white shadow-[0_4px_14px_rgba(10,132,255,0.32)]'
      : 'bg-[#0071E3] hover:bg-[#0077ED] text-white shadow-[0_4px_14px_rgba(0,113,227,0.24)]'
  }`;
  const softBlueBtnCls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.99] ${
    isDark
      ? 'bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 text-[#47A3FF] border border-[#0A84FF]/25'
      : 'bg-[#E8F2FC] hover:bg-[#DAEAF9] text-[#0066CC] border border-[#0071E3]/15'
  }`;
  const secondaryBtnCls = `inline-flex items-center justify-center gap-1.5 rounded-xl border font-medium transition-colors ${
    isDark
      ? 'bg-[#1F1F23] border-white/[0.10] text-[#F5F5F7] hover:bg-[#2C2C2E]'
      : 'bg-white border-black/[0.09] text-[#1D1D1F] hover:bg-[#F5F6F9]'
  }`;

  const renderStatusPill = (ok: boolean, okText = 'Cumple', warnText = 'Revisar') => (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold tracking-[-0.01em] whitespace-nowrap ${
        ok
          ? isDark
            ? 'bg-[#30D158]/16 text-[#30D158]'
            : 'bg-[#E6F7EE] text-[#0F8A4B]'
          : isDark
            ? 'bg-[#FF9F0A]/16 text-[#FF9F0A]'
            : 'bg-[#FEF3E2] text-[#B45309]'
      }`}
    >
      {ok ? okText : warnText}
    </span>
  );

  // ---------------------------------------------------------------------------
  // SECCIÓN 1: AUDITORÍA DE CIRCUITOS DEL PROYECTO (Lighting / Automation)
  // ---------------------------------------------------------------------------
  const projectCircuitsSection = (
    <div className="space-y-5 animate-view-enter">
      {/* 4 Tarjetas KPI Bento superiores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className={`${cardCls} p-4 sm:p-5`}>
          <div className={`text-[12px] font-medium ${mutedText}`}>Potencia Instalada</div>
          <div className={`mt-1.5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] tabular-nums leading-none ${primaryText}`}>
            {projectKpis.totalWatts >= 10000
              ? `${fmtEs(projectKpis.totalWatts / 1000, 2)} kW`
              : `${projectKpis.totalWatts} W`}
          </div>
          <div className={`mt-2 text-[11.5px] ${mutedText}`}>
            {isLightingCtx
              ? `${projectKpis.branchCount} ${projectKpis.branchCount === 1 ? 'circuito activo' : 'circuitos activos'} · ${lightingLuminaires.length} u.`
              : `${projectKpis.branchCount} circuitos auditados`}
          </div>
        </div>

        <div className={`${cardCls} p-4 sm:p-5`}>
          <div className={`text-[12px] font-medium ${mutedText}`}>Corriente Total</div>
          <div className={`mt-1.5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] tabular-nums leading-none ${primaryText}`}>
            {fmtEs(projectKpis.totalAmps, 2)} A
          </div>
          <div className={`mt-2 text-[11.5px] tabular-nums ${mutedText}`}>{projectKpis.systemLabel}</div>
        </div>

        <div className={`${cardCls} p-4 sm:p-5`}>
          <div className={`text-[12px] font-medium ${mutedText}`}>Caída Máxima ΔV</div>
          <div className={`mt-1.5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] tabular-nums leading-none ${primaryText}`}>
            {fmtEs(projectKpis.maxDeltaV, 2)} %
          </div>
          <div className="mt-2.5 space-y-1">
            <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-[#E8ECEF]'}`}>
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  projectKpis.maxDeltaV <= projectKpis.maxAllowedDv
                    ? isDark
                      ? 'bg-[#30D158]'
                      : 'bg-[#10B981]'
                    : isDark
                      ? 'bg-[#FF9F0A]'
                      : 'bg-[#D97706]'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(4, (projectKpis.maxDeltaV / projectKpis.maxAllowedDv) * 100))}%`,
                }}
              />
            </div>
            <div className={`text-[11px] tabular-nums ${mutedText}`}>
              Límite {fmtEs(projectKpis.maxAllowedDv, 1)}%
            </div>
          </div>
        </div>

        <div className={`${cardCls} p-4 sm:p-5 flex flex-col justify-between`}>
          <div className={`text-[12px] font-medium ${mutedText}`}>Estado Normativo</div>
          <div className="mt-2">
            {audits.length === 0 ? (
              <span className={`inline-flex px-3 py-1.5 rounded-full text-[12px] font-semibold ${subtleSurfaceCls} ${mutedText}`}>
                Sin circuitos
              </span>
            ) : projectKpis.allOk ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold ${
                  isDark ? 'bg-[#30D158] text-[#05240E]' : 'bg-[#10B981] text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Cumple AEA
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold ${
                  isDark ? 'bg-[#FF9F0A] text-[#221500]' : 'bg-[#F59E0B] text-white'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Revisar AEA
              </span>
            )}
          </div>
          <div className={`mt-2 text-[11.5px] ${mutedText}`}>IRAM NM 247-3 · IEC 60898</div>
        </div>
      </div>

      {/* Tarjeta Principal: Auditoría de Circuitos */}
      <div className={`${cardCls} overflow-hidden`}>
        <div
          className={`px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
            isDark ? 'border-white/[0.07]' : 'border-black/[0.05]'
          }`}
        >
          <h2 className={`text-[16px] font-semibold tracking-[-0.015em] ${primaryText}`}>
            Auditoría de Circuitos
          </h2>

          <label
            className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-xl border text-[12px] ${subtleSurfaceCls}`}
          >
            <span className={mutedText}>{isLightingCtx ? 'Longitud circuito' : 'Distancia motor'}</span>
            <input
              type="number"
              inputMode="decimal"
              min={2}
              max={300}
              value={auditLengthM}
              onChange={(e) => setAuditLengthM(Math.max(2, Number(e.target.value) || 25))}
              className={`w-14 bg-transparent text-right font-semibold tabular-nums outline-none ${primaryText}`}
            />
            <span className={`text-[11.5px] ${mutedText}`}>m</span>
          </label>
        </div>

        {audits.length === 0 ? (
          <div className={`px-6 py-10 text-center text-[13.5px] ${mutedText}`}>
            {isLightingCtx
              ? 'Crea al menos un recinto en Escena 3D para auditar sus circuitos de iluminación.'
              : 'El esquema actual no tiene motores ni cargas activas asignadas. Usa la pestaña Calculadora Rápida.'}
          </div>
        ) : (
          <div className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-black/[0.05]'}`}>
            {audits.map((a) => {
              const limitDv = isLightingCtx || a.tag === 'MANDO' ? 3.0 : 5.0;
              const dvPctFill = Math.min(100, Math.max(5, (a.deltaVPercent / limitDv) * 100));
              const cableDesc =
                a.phases === '3F'
                  ? `4×${fmtEs(a.sectionMm2)}+T mm² Cu`
                  : `2×${fmtEs(a.sectionMm2)}+T mm² Cu`;
              const protLabel =
                a.tag === 'ALIM'
                  ? `PIA C${a.inBreakerA} + ID ${a.inBreakerA >= 40 ? 40 : 25}A`
                  : `PIA C${a.inBreakerA} (${a.protectionTag})`;

              return (
                <div
                  key={a.tag}
                  className={`px-4 sm:px-6 py-4 transition-colors ${
                    isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-[#FAFBFD]'
                  }`}
                >
                  {/* Tarjeta móvil compacta (< md) */}
                  <div className="md:hidden space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-[11.5px] font-semibold tabular-nums shrink-0 ${
                              a.tag === 'ALIM'
                                ? isDark
                                  ? 'bg-[#0A84FF]/18 text-[#47A3FF]'
                                  : 'bg-[#E8F2FC] text-[#0066CC]'
                                : isDark
                                  ? 'bg-white/[0.08] text-[#F5F5F7]'
                                  : 'bg-[#F0F2F6] text-[#1D1D1F]'
                            }`}
                          >
                            {a.tag}
                          </span>
                          <span className={`text-[13.5px] font-semibold tracking-[-0.01em] truncate ${primaryText}`}>
                            {a.description}
                          </span>
                        </div>
                        <div className={`mt-1 text-[11.5px] tabular-nums ${mutedText}`}>
                          Ib {fmtEs(a.ibAmps, 1)} A · Iz {fmtEs(a.izCorrectedA, 1)} A · Ik {fmtEs(a.ikEndKa, 2)} kA
                        </div>
                      </div>
                      <div className="shrink-0">{renderStatusPill(a.status === 'OK', 'Cumple', 'Revisar')}</div>
                    </div>

                    <div className={`grid grid-cols-2 gap-2 rounded-xl border p-2.5 text-[12px] ${subtleSurfaceCls}`}>
                      <div>
                        <div className={`text-[10.5px] ${mutedText}`}>Conductor</div>
                        <div className={`font-medium tabular-nums ${primaryText}`}>{cableDesc}</div>
                      </div>
                      <div>
                        <div className={`text-[10.5px] ${mutedText}`}>Protección</div>
                        <div className={`font-medium tabular-nums ${primaryText}`}>{protLabel}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className={`text-[11px] font-medium shrink-0 ${mutedText}`}>ΔV</span>
                      <div className={`flex-1 h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-[#E8ECEF]'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            a.deltaVPercent <= limitDv
                              ? isDark
                                ? 'bg-[#30D158]'
                                : 'bg-[#10B981]'
                              : isDark
                                ? 'bg-[#FF9F0A]'
                                : 'bg-[#D97706]'
                          }`}
                          style={{ width: `${dvPctFill}%` }}
                        />
                      </div>
                      <span className={`text-[12.5px] font-semibold tabular-nums w-12 text-right ${primaryText}`}>
                        {fmtEs(a.deltaVPercent, 2)}%
                      </span>
                    </div>
                  </div>

                  {/* Fila de tabla escritorio (≥ md) */}
                  <div className="hidden md:grid md:grid-cols-12 gap-4 items-center">
                    {/* Identificación del circuito */}
                    <div className="md:col-span-4 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-[11.5px] font-semibold tabular-nums shrink-0 ${
                            a.tag === 'ALIM'
                              ? isDark
                                ? 'bg-[#0A84FF]/18 text-[#47A3FF]'
                                : 'bg-[#E8F2FC] text-[#0066CC]'
                              : isDark
                                ? 'bg-white/[0.08] text-[#F5F5F7]'
                                : 'bg-[#F0F2F6] text-[#1D1D1F]'
                          }`}
                        >
                          {a.tag}
                        </span>
                        <span className={`text-[13.5px] font-semibold tracking-[-0.01em] truncate ${primaryText}`}>
                          {a.description}
                        </span>
                      </div>
                      <div className={`mt-1 text-[11.5px] tabular-nums ${mutedText}`}>
                        Ib {fmtEs(a.ibAmps, 1)} A · Iz {fmtEs(a.izCorrectedA, 1)} A · Ik {fmtEs(a.ikEndKa, 2)} kA
                      </div>
                    </div>

                    {/* Conductor */}
                    <div className="md:col-span-2">
                      <div className={`text-[13px] font-medium tabular-nums ${primaryText}`}>{cableDesc}</div>
                    </div>

                    {/* Protección */}
                    <div className="md:col-span-2">
                      <div className={`text-[13px] font-medium tabular-nums ${primaryText}`}>{protLabel}</div>
                    </div>

                    {/* Barra visual ΔV% */}
                    <div className="md:col-span-3 flex items-center gap-3">
                      <div className={`flex-1 h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-[#E8ECEF]'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            a.deltaVPercent <= limitDv
                              ? isDark
                                ? 'bg-[#30D158]'
                                : 'bg-[#10B981]'
                              : isDark
                                ? 'bg-[#FF9F0A]'
                                : 'bg-[#D97706]'
                          }`}
                          style={{ width: `${dvPctFill}%` }}
                        />
                      </div>
                      <span className={`text-[12.5px] font-semibold tabular-nums w-12 text-right ${primaryText}`}>
                        {fmtEs(a.deltaVPercent, 2)}%
                      </span>
                    </div>

                    {/* Estado */}
                    <div className="md:col-span-1 flex justify-end items-center gap-2">
                      {renderStatusPill(a.status === 'OK', 'Cumple', 'Revisar')}
                    </div>
                  </div>

                  {/* Acción de ajuste automático en Automatismo cuando aplica */}
                  {a.protNodeId && a.recommendedInA && (a.status === 'ALERTA' || a.recommendedInA !== a.inBreakerA) && (
                    <div className="mt-3 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-[11.5px] ${mutedText}`}>{a.selectivityNote}</span>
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
                        className={`${softBlueBtnCls} min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-[12px] sm:text-[11.5px] w-full sm:w-auto touch-manipulation`}
                      >
                        Aplicar ajuste AEA ({a.recommendedInA} A)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  // ---------------------------------------------------------------------------
  // SECCIÓN 2: CALCULADORA PARAMÉTRICA RÁPIDA + CURVA t-I
  // ---------------------------------------------------------------------------
  const dvBarRatio = Math.min(100, Math.max(4, (calc.deltaVPercent / calc.maxDeltaVPercent) * 100));

  const calculatorSection = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-view-enter">
      {/* Izquierda: Parámetros del Circuito */}
      <div className={`${cardCls} lg:col-span-5 p-5 sm:p-6 space-y-5`}>
        <h2 className={`text-[16px] font-semibold tracking-[-0.015em] ${primaryText}`}>
          Parámetros del Circuito
        </h2>

        {/* Controles segmentados estilo Apple: Sistema y Conductor */}
        <div className="space-y-3.5">
          <div className="grid grid-cols-12 items-center gap-3">
            <span className={`col-span-4 text-[12.5px] font-medium ${mutedText}`}>Sistema</span>
            <div className={`col-span-8 grid grid-cols-2 ${segmentedTrackCls}`} role="radiogroup" aria-label="Sistema eléctrico">
              <button
                type="button"
                role="radio"
                aria-checked={phases === '1F'}
                onClick={() => {
                  setPhases('1F');
                  setVoltageV(220);
                }}
                className={segItemCls(phases === '1F')}
              >
                1F 220V
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={phases === '3F'}
                onClick={() => {
                  setPhases('3F');
                  setVoltageV(380);
                }}
                className={segItemCls(phases === '3F')}
              >
                3F 380V
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-3">
            <span className={`col-span-4 text-[12.5px] font-medium ${mutedText}`}>Conductor</span>
            <div className={`col-span-8 grid grid-cols-2 ${segmentedTrackCls}`} role="radiogroup" aria-label="Material conductor">
              <button
                type="button"
                role="radio"
                aria-checked={material === 'Cu'}
                onClick={() => setMaterial('Cu')}
                className={segItemCls(material === 'Cu')}
              >
                Cobre
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={material === 'Al'}
                onClick={() => setMaterial('Al')}
                className={segItemCls(material === 'Al')}
              >
                Aluminio
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-3">
            <span className={`col-span-4 text-[12.5px] font-medium ${mutedText}`}>Aplicación</span>
            <div className={`col-span-8 grid grid-cols-3 ${segmentedTrackCls}`} role="radiogroup" aria-label="Tipo de circuito">
              <button
                type="button"
                role="radio"
                aria-checked={circuitKind === 'lighting'}
                onClick={() => applyCircuitKind('lighting')}
                className={`${segItemCls(circuitKind === 'lighting')} !px-1.5 text-[11.5px]`}
              >
                Ilum.
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={circuitKind === 'motor'}
                onClick={() => applyCircuitKind('motor')}
                className={`${segItemCls(circuitKind === 'motor')} !px-1.5 text-[11.5px]`}
              >
                Motor
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={circuitKind === 'general'}
                onClick={() => applyCircuitKind('general')}
                className={`${segItemCls(circuitKind === 'general')} !px-1.5 text-[11.5px]`}
              >
                General
              </button>
            </div>
          </div>
        </div>

        {/* Inputs numéricos principales con teclado decimal móvil y botones − / + */}
        <div className={`pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${isDark ? 'border-white/[0.07]' : 'border-black/[0.06]'}`}>
          <NumericStepperInput
            label="Potencia"
            unit="kW"
            min={0.2}
            max={250}
            step={0.5}
            value={powerKw}
            onChange={(next) => setPowerKw(Math.max(0.2, next))}
            isDark={isDark}
          />
          <NumericStepperInput
            label="Longitud"
            unit="m"
            min={1}
            max={500}
            step={5}
            value={lengthM}
            onChange={(next) => setLengthM(Math.max(1, next))}
            isDark={isDark}
          />
          <NumericStepperInput
            label="Factor de potencia (cos φ)"
            min={0.5}
            max={1}
            step={0.02}
            value={cosPhi}
            onChange={(next) => setCosPhi(Math.min(1, Math.max(0.5, next)))}
            isDark={isDark}
          />
          <NumericStepperInput
            label="Temperatura ambiente"
            unit="°C"
            min={15}
            max={60}
            step={5}
            value={ambientTempC}
            onChange={(next) => setAmbientTempC(Math.min(60, Math.max(15, next)))}
            isDark={isDark}
          />
          <label className="sm:col-span-2">
            <span className={labelTextCls}>Método de instalación</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as InstallMethod)}
              className={inputCls}
            >
              <option value="B1">B1 · Cañería embutida o a la vista</option>
              <option value="B2">B2 · Cablecanal ranurado</option>
              <option value="E">E · Bandeja portacables perforada</option>
            </select>
          </label>
        </div>

        {/* Parámetros técnicos avanzados colapsables (evita sobrecarga visual para estudiantes) */}
        <div className={`pt-2 border-t ${isDark ? 'border-white/[0.07]' : 'border-black/[0.06]'}`}>
          <button
            type="button"
            onClick={() => setShowAdvancedCalc((v) => !v)}
            className={`w-full flex items-center justify-between py-1.5 text-[12px] font-medium transition-colors ${mutedText} hover:opacity-100`}
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Avanzados
            </span>
            <span className="text-[11px]">{showAdvancedCalc ? 'Ocultar' : 'Mostrar'}</span>
          </button>

          {showAdvancedCalc && (
            <div className="mt-3 grid grid-cols-2 gap-3.5">
              <label>
                <span className={labelTextCls}>Aislación</span>
                <select
                  value={insulation}
                  onChange={(e) => setInsulation(e.target.value as InsulationType)}
                  className={inputCls}
                >
                  <option value="PVC_70">IRAM NM 247-3 (PVC 70°C)</option>
                  <option value="XLPE_90">IRAM 2178 (XLPE 90°C)</option>
                </select>
              </label>
              <label>
                <span className={labelTextCls}>Curva disparo</span>
                <select
                  value={breakerCurve}
                  onChange={(e) => setBreakerCurve(e.target.value as BreakerCurve)}
                  className={inputCls}
                >
                  <option value="B">Curva B (Resistivo)</option>
                  <option value="C">Curva C (Estándar)</option>
                  <option value="D">Curva D (Motores)</option>
                </select>
              </label>
              <label>
                <span className={labelTextCls}>Circuitos agrupados</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={9}
                  value={groupingCircuits}
                  onChange={(e) => setGroupingCircuits(Math.max(1, Number(e.target.value) || 1))}
                  className={inputCls}
                />
              </label>
              <label>
                <span className={labelTextCls}>Trafo aguas arriba (kVA)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="25"
                  min={25}
                  max={2500}
                  value={trafoKva}
                  onChange={(e) => setTrafoKva(Math.max(25, Number(e.target.value) || 315))}
                  className={inputCls}
                />
              </label>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddToSchedule}
          className={`${softBlueBtnCls} w-full py-2.5 px-4 text-[13.5px]`}
        >
          <Plus className="w-4 h-4" />
          Agregar a Planilla
        </button>
      </div>

      {/* Derecha: Resultado Normativo AEA + Curva de Coordinación t-I */}
      <div className="lg:col-span-7 space-y-5">
        <div className={`${cardCls} p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={`text-[16px] font-semibold tracking-[-0.015em] ${primaryText}`}>
              Resultado
            </h2>
            {calc.overallOk ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${
                  isDark ? 'bg-[#30D158] text-[#05240E]' : 'bg-[#10B981] text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Cumple AEA
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${
                  isDark ? 'bg-[#FF9F0A] text-[#221500]' : 'bg-[#F59E0B] text-white'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Requiere Revisión
              </span>
            )}
          </div>

          {/* Dos métricas hero estilo Apple */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-0 sm:divide-x ${
              isDark ? 'sm:divide-white/[0.08]' : 'sm:divide-black/[0.06]'
            }`}
          >
            <div className="sm:pr-6">
              <div className={`text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] tabular-nums leading-tight ${primaryText}`}>
                {fmtEs(calc.sectionMm2)} mm² {material}
              </div>
              <div className={`mt-1 text-[12.5px] ${mutedText}`}>
                {insulation === 'XLPE_90' ? 'IRAM 2178 XLPE' : 'IRAM NM 247-3'}
              </div>
            </div>

            <div className="sm:pl-6">
              <div className={`text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] tabular-nums leading-tight ${primaryText}`}>
                PIA {breakerCurve}
                {calc.suggestedInA}{' '}
                <span className={`text-[20px] font-medium ${mutedText}`}>· {fmtEs(calc.minIcuKa)} kA</span>
              </div>
            </div>
          </div>

          {/* Barra visual de Caída de Tensión ΔV */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[13px]">
              <div className="flex items-center gap-2">
                <span className={`font-medium ${primaryText}`}>Caída de tensión ΔV</span>
                <span
                  className={`font-semibold tabular-nums ${
                    calc.deltaVOk
                      ? isDark
                        ? 'text-[#30D158]'
                        : 'text-[#0F8A4B]'
                      : isDark
                        ? 'text-[#FF453A]'
                        : 'text-[#DC2626]'
                  }`}
                >
                  {fmtEs(calc.deltaVPercent, 2)} %
                </span>
                <span className={`text-[12px] tabular-nums ${mutedText}`}>({fmtEs(calc.deltaVVolts, 1)} V)</span>
              </div>
              <span className={`text-[12px] tabular-nums ${mutedText}`}>
                {fmtEs(calc.maxDeltaVPercent, 1)}% máx.
              </span>
            </div>

            <div className="relative">
              <div className={`h-2.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-[#EAECEF]'}`}>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    calc.deltaVOk
                      ? isDark
                        ? 'bg-[#30D158]'
                        : 'bg-[#10B981]'
                      : isDark
                        ? 'bg-[#FF453A]'
                        : 'bg-[#DC2626]'
                  }`}
                  style={{ width: `${dvBarRatio}%` }}
                />
              </div>
            </div>
          </div>

          {/* Pie de métricas técnicas secundarias */}
          <div
            className={`pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px] tabular-nums ${
              isDark ? 'border-white/[0.07]' : 'border-black/[0.06]'
            }`}
          >
            <div>
              <span className={mutedText}>Ib </span>
              <strong className={`font-semibold ${primaryText}`}>{fmtEs(calc.ibAmps, 1)} A</strong>
            </div>
            <div>
              <span className={mutedText}>Iz </span>
              <strong className={`font-semibold ${primaryText}`}>{fmtEs(calc.izCorrectedA, 1)} A</strong>
            </div>
            <div>
              <span className={mutedText}>Ik </span>
              <strong className={`font-semibold ${primaryText}`}>{fmtEs(calc.ikEndKa, 2)} kA</strong>
            </div>
            <div>
              <span className={mutedText}>I²t </span>
              <strong
                className={`font-semibold ${
                  calc.thermalShortOk
                    ? isDark
                      ? 'text-[#30D158]'
                      : 'text-[#0F8A4B]'
                    : isDark
                      ? 'text-[#FF453A]'
                      : 'text-[#DC2626]'
                }`}
              >
                {calc.thermalShortOk ? 'Cumple' : 'Excedido'}
              </strong>
            </div>
          </div>

          {calc.recommendations.length > 0 && (
            <div
              className={`rounded-2xl border px-4 py-3 text-[12px] space-y-1 ${
                isDark
                  ? 'bg-[#FF9F0A]/10 border-[#FF9F0A]/25 text-[#FFB340]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
              }`}
            >
              {calc.recommendations.map((rec) => (
                <div key={rec} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Gráfico de Coordinación t-I rediseñado */}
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

  // ---------------------------------------------------------------------------
  // SECCIÓN 3: PLANILLA DE CARGAS, EQUILIBRIO R-S-T Y FACTOR DE POTENCIA
  // ---------------------------------------------------------------------------
  const scheduleSection = (
    <div className="space-y-5 animate-view-enter">
      <div className={`${cardCls} overflow-hidden`}>
        <div
          className={`px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
            isDark ? 'border-white/[0.07]' : 'border-black/[0.05]'
          }`}
        >
          <h2 className={`text-[16px] font-semibold tracking-[-0.015em] ${primaryText}`}>
            Planilla de Cargas
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {context === 'automation' && audits.length > 0 && (
              <button
                type="button"
                onClick={handleImportAutomationToSchedule}
                className={`${secondaryBtnCls} px-3.5 py-2 text-[12px]`}
              >
                Importar Esquema ({audits.length})
              </button>
            )}

            {isLightingCtx && lightingRooms.length > 0 && (
              <button
                type="button"
                onClick={handleLoadLightingToSchedule}
                className={`${secondaryBtnCls} px-3.5 py-2 text-[12px]`}
              >
                Cargar Recintos ({lightingRooms.length})
              </button>
            )}

            {scheduleSummary.items.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportScheduleCsv}
                  className={`${secondaryBtnCls} px-3.5 py-2 text-[12px]`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={handleGenerateSchedulePanel}
                  className={`${primaryBtnCls} px-3.5 py-2 text-[12px]`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Generar Tablero 2D
                </button>
              </>
            )}
          </div>
        </div>

        {scheduleSummary.items.length === 0 ? (
          <div className={`px-6 py-8 text-center text-[13px] ${mutedText}`}>
            Sin circuitos en planilla.
          </div>
        ) : (
          <>
            {/* Vista móvil limpia en tarjetas (< md) */}
            <div className={`md:hidden divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-black/[0.05]'}`}>
              {scheduleSummary.items.map((it) => (
                <div key={it.id} className="px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold shrink-0 ${
                          isDark ? 'bg-[#0A84FF]/15 text-[#47A3FF]' : 'bg-[#E8F2FC] text-[#0066CC]'
                        }`}
                      >
                        {it.tag}
                      </span>
                      <span className={`text-[13px] font-semibold truncate ${primaryText}`}>{it.description}</span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Quitar ${it.tag}`}
                      onClick={() => setScheduleItems((prev) => prev.filter((x) => x.id !== it.id))}
                      className={`min-w-[40px] min-h-[40px] -mr-1.5 rounded-full flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
                        isDark ? 'text-[#8E8E93] active:text-[#FF453A] active:bg-white/[0.08]' : 'text-[#6E6E73] active:text-[#DC2626] active:bg-black/[0.05]'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`grid grid-cols-2 gap-2 rounded-xl border p-2.5 text-[12px] tabular-nums ${subtleSurfaceCls}`}>
                    <div>
                      <div className={`text-[10.5px] ${mutedText}`}>Potencia · Corriente</div>
                      <div className={`font-medium ${primaryText}`}>
                        {it.powerW} W · <span className={isDark ? 'text-[#30D158]' : 'text-[#0F8A4B]'}>{fmtEs(it.currentA)} A</span>
                      </div>
                    </div>
                    <div>
                      <div className={`text-[10.5px] ${mutedText}`}>Cable · PIA · ΔV</div>
                      <div className={`font-medium ${primaryText}`}>
                        {fmtEs(it.sectionMm2)} mm² · {it.breakerLabel} · {fmtEs(it.deltaVPercent, 2)}%
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[12px] tabular-nums">
                    <span className={mutedText}>cos φ {fmtEs(it.cosPhi, 2)}</span>
                    {it.phases === '1F' ? (
                      <select
                        aria-label={`Fase ${it.tag}`}
                        value={it.phaseAssign || 'R'}
                        onChange={(e) => {
                          const nextPh = e.target.value as 'R' | 'S' | 'T';
                          setScheduleItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x))
                          );
                        }}
                        className={`min-h-[38px] px-3 py-1 rounded-xl border text-[12px] font-medium touch-manipulation ${
                          isDark ? 'bg-[#1F1F23] border-white/[0.12] text-[#F5F5F7]' : 'bg-[#F5F6F9] border-black/[0.08] text-[#1D1D1F]'
                        }`}
                      >
                        <option value="R">Fase R</option>
                        <option value="S">Fase S</option>
                        <option value="T">Fase T</option>
                      </select>
                    ) : (
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${isDark ? 'bg-[#0A84FF]/15 text-[#47A3FF]' : 'bg-[#E8F2FC] text-[#0066CC]'}`}>
                        Trifásico R–S–T
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Tabla desktop aireada (≥ md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-[13px] tabular-nums border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11.5px] font-medium ${
                      isDark ? 'border-white/[0.07] text-[#8E8E93]' : 'border-black/[0.05] text-[#6E6E73]'
                    }`}
                  >
                    <th className="py-3 px-6">Circuito</th>
                    <th className="py-3 px-3">Descripción</th>
                    <th className="py-3 px-3">Fase</th>
                    <th className="py-3 px-3">Potencia</th>
                    <th className="py-3 px-3">cos φ</th>
                    <th className="py-3 px-3">Corriente</th>
                    <th className="py-3 px-3">Conductor y PIA</th>
                    <th className="py-3 px-3">ΔV</th>
                    <th className="py-3 px-4" />
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/[0.05]' : 'divide-black/[0.04]'}`}>
                  {scheduleSummary.items.map((it) => (
                    <tr
                      key={it.id}
                      className={`transition-colors ${isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-[#FAFBFD]'}`}
                    >
                      <td className="py-3.5 px-6">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11.5px] font-semibold ${
                            isDark ? 'bg-[#0A84FF]/15 text-[#47A3FF]' : 'bg-[#E8F2FC] text-[#0066CC]'
                          }`}
                        >
                          {it.tag}
                        </span>
                      </td>
                      <td className={`py-3.5 px-3 font-medium ${primaryText}`}>{it.description}</td>
                      <td className="py-3.5 px-3">
                        {it.phases === '1F' ? (
                          <select
                            aria-label={`Fase circuito ${it.tag}`}
                            value={it.phaseAssign || 'R'}
                            onChange={(e) => {
                              const nextPh = e.target.value as 'R' | 'S' | 'T';
                              setScheduleItems((prev) =>
                                prev.map((x) => (x.id === it.id ? { ...x, phaseAssign: nextPh } : x))
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[12px] font-medium outline-none ${
                              isDark ? 'bg-[#1F1F23] border-white/[0.10] text-[#F5F5F7]' : 'bg-[#F5F6F9] border-black/[0.08] text-[#1D1D1F]'
                            }`}
                          >
                            <option value="R">R</option>
                            <option value="S">S</option>
                            <option value="T">T</option>
                          </select>
                        ) : (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isDark ? 'bg-[#0A84FF]/15 text-[#47A3FF]' : 'bg-[#E8F2FC] text-[#0066CC]'
                            }`}
                          >
                            R–S–T
                          </span>
                        )}
                      </td>
                      <td className={`py-3.5 px-3 ${primaryText}`}>{it.powerW} W</td>
                      <td className={`py-3.5 px-3 ${mutedText}`}>{fmtEs(it.cosPhi, 2)}</td>
                      <td className={`py-3.5 px-3 font-semibold ${isDark ? 'text-[#30D158]' : 'text-[#0F8A4B]'}`}>
                        {fmtEs(it.currentA)} A
                      </td>
                      <td className={`py-3.5 px-3 ${primaryText}`}>
                        {fmtEs(it.sectionMm2)} mm² · {it.breakerLabel}
                      </td>
                      <td className={`py-3.5 px-3 font-medium ${primaryText}`}>{fmtEs(it.deltaVPercent, 2)}%</td>
                      <td className="py-3.5 px-4 text-right">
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
          </>
        )}
      </div>

      {/* Tarjetas de resumen R-S-T y Banco de Capacitores */}
      {scheduleSummary.items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`${cardCls} p-5 space-y-3.5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[14px] font-semibold tracking-[-0.01em] ${primaryText}`}>
                Equilibrio de Fases R-S-T
              </span>
              {renderStatusPill(
                scheduleSummary.balancedOk,
                `Desequilibrio ${fmtEs(scheduleSummary.imbalancePct)}% (OK ≤ 15%)`,
                `Desequilibrio ${fmtEs(scheduleSummary.imbalancePct)}% (Revisar)`
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 text-[12.5px] tabular-nums">
              {([
                { ph: 'R' as const, color: isDark ? 'bg-[#FF453A]' : 'bg-[#EF4444]', text: isDark ? 'text-[#FF6961]' : 'text-[#DC2626]' },
                { ph: 'S' as const, color: isDark ? 'bg-[#FF9F0A]' : 'bg-[#F59E0B]', text: isDark ? 'text-[#FFB340]' : 'text-[#D97706]' },
                { ph: 'T' as const, color: isDark ? 'bg-[#0A84FF]' : 'bg-[#0071E3]', text: isDark ? 'text-[#47A3FF]' : 'text-[#0066CC]' },
              ]).map((item) => {
                const maxPhaseW = Math.max(
                  1,
                  scheduleSummary.phaseWatts.R,
                  scheduleSummary.phaseWatts.S,
                  scheduleSummary.phaseWatts.T
                );
                const barW = Math.max(6, (scheduleSummary.phaseWatts[item.ph] / maxPhaseW) * 100);
                return (
                  <div key={item.ph} className={`rounded-2xl border p-3 ${subtleSurfaceCls}`}>
                    <div className={`text-[11px] font-semibold ${item.text}`}>Fase {item.ph}</div>
                    <div className={`mt-1 text-[14px] font-semibold ${primaryText}`}>
                      {fmtEs(scheduleSummary.phaseWatts[item.ph] / 1000, 2)} kW
                    </div>
                    <div className={`text-[11px] ${mutedText}`}>{fmtEs(scheduleSummary.phaseAmps[item.ph], 1)} A</div>
                    <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-black/[0.06]'}`}>
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${barW}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`${cardCls} p-5 flex flex-col justify-between gap-3.5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[14px] font-semibold tracking-[-0.01em] ${primaryText}`}>
                Factor de Potencia & Banco Capacitores
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums ${
                  scheduleSummary.weightedCosPhi >= 0.95
                    ? isDark
                      ? 'bg-[#30D158]/16 text-[#30D158]'
                      : 'bg-[#E6F7EE] text-[#0F8A4B]'
                    : isDark
                      ? 'bg-[#0A84FF]/16 text-[#47A3FF]'
                      : 'bg-[#E8F2FC] text-[#0066CC]'
                }`}
              >
                cos φ = {fmtEs(scheduleSummary.weightedCosPhi)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className={`rounded-2xl border p-3.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11.5px] ${mutedText}`}>Demanda total</div>
                <div className={`mt-1 text-[16px] font-semibold ${primaryText}`}>
                  {fmtEs(scheduleSummary.totalWatts / 1000, 2)} kW
                </div>
                <div className={`text-[11.5px] ${mutedText}`}>{fmtEs(scheduleSummary.totalVa / 1000, 2)} kVA aparentes</div>
              </div>

              <div className={`rounded-2xl border p-3.5 ${subtleSurfaceCls}`}>
                <div className={`text-[11.5px] ${mutedText}`}>Compensación a 0,95</div>
                {scheduleSummary.capacitorKvarRequired > 0 ? (
                  <>
                    <div className={`mt-1 text-[16px] font-semibold ${isDark ? 'text-[#FF9F0A]' : 'text-[#B45309]'}`}>
                      {fmtEs(scheduleSummary.capacitorKvarRequired)} kVAr
                    </div>
                    <div className={`text-[11.5px] ${mutedText}`}>
                      Banco sugerido: {fmtEs(scheduleSummary.suggestedCapacitorStepKvar)} kVAr
                    </div>
                  </>
                ) : (
                  <>
                    <div className={`mt-1 text-[16px] font-semibold ${isDark ? 'text-[#30D158]' : 'text-[#0F8A4B]'}`}>
                      0 kVAr
                    </div>
                    <div className={`text-[11.5px] ${mutedText}`}>Cumple cos φ ≥ 0,95</div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Acción primaria del encabezado (Generar Tablero 2D)
  const canGenerateHeaderPanel =
    (isLightingCtx && lightingRooms.length > 0) || scheduleSummary.items.length > 0;

  const handleHeaderGeneratePanel = () => {
    if (subTab === 'schedule' && scheduleSummary.items.length > 0) {
      handleGenerateSchedulePanel();
      return;
    }
    if (isLightingCtx && lightingRooms.length > 0) {
      handleGenerateLightingPanel();
      return;
    }
    if (scheduleSummary.items.length > 0) {
      handleGenerateSchedulePanel();
    }
  };

  return (
    <div
      className={`flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 animate-view-enter ${
        isDark ? 'bg-[#0A0B0F] text-[#F5F5F7]' : 'bg-[#F5F6F9] text-[#1D1D1F]'
      }`}
    >
      <div className="max-w-[1120px] mx-auto space-y-6">
        {/* Encabezado limpio estilo Apple */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <h1 className={`text-[24px] sm:text-[30px] font-semibold tracking-[-0.03em] leading-tight ${primaryText}`}>
            Cálculo Eléctrico
          </h1>

          {canGenerateHeaderPanel && (
            <button
              type="button"
              onClick={handleHeaderGeneratePanel}
              className={`${primaryBtnCls} px-4 sm:px-5 py-2.5 text-[13px] shrink-0`}
            >
              <LayoutGrid className="w-4 h-4" />
              Generar Tablero 2D
            </button>
          )}
        </header>

        {/* Sub-navegación segmentada limpia en contextos con auditoría de proyecto */}
        {hasProjectAudit && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Secciones de Cálculo AEA"
              className={`inline-flex flex-wrap items-center gap-1 ${segmentedTrackCls}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'circuits'}
                onClick={() => setSubTab('circuits')}
                className={segItemCls(subTab === 'circuits')}
              >
                Circuitos del Proyecto
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'calculator'}
                onClick={() => setSubTab('calculator')}
                className={segItemCls(subTab === 'calculator')}
              >
                Calculadora Rápida
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'schedule'}
                onClick={() => setSubTab('schedule')}
                className={segItemCls(subTab === 'schedule')}
              >
                Planilla de Cargas
                {scheduleSummary.items.length > 0 && (
                  <span
                    className={`ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-semibold tabular-nums ${
                      isDark ? 'bg-[#0A84FF]/25 text-[#47A3FF]' : 'bg-[#E8F2FC] text-[#0066CC]'
                    }`}
                  >
                    {scheduleSummary.items.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Contenido principal */}
        {context === 'standalone' ? (
          <>
            {calculatorSection}
            {scheduleSection}
          </>
        ) : (
          <>
            {subTab === 'circuits' && projectCircuitsSection}
            {subTab === 'calculator' && calculatorSection}
            {subTab === 'schedule' && scheduleSection}
          </>
        )}
      </div>
    </div>
  );
};
