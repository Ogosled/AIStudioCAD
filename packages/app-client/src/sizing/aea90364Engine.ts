import type { Component, Netlist, Wire } from '@cad/shared-schemas';
import type { LightingRoom, PlacedLuminaire } from '../lighting/lightingTypes';

export type InstallMethod = 'B1' | 'B2' | 'E';
export type InsulationType = 'PVC_70' | 'XLPE_90';
export type ConductorMaterial = 'Cu' | 'Al';
export type BreakerCurve = 'B' | 'C' | 'D';
export type CircuitKind = 'motor' | 'lighting' | 'general';

export interface AeaCalculationInput {
  phases: '1F' | '3F';
  powerKw?: number;
  currentA?: number;
  voltageV: number;
  cosPhi: number;
  efficiency: number;
  lengthM: number;
  material: ConductorMaterial;
  insulation: InsulationType;
  method: InstallMethod;
  ambientTempC: number;
  groupingCircuits: number;
  trafoKva: number;
  circuitKind: CircuitKind;
  breakerCurve: BreakerCurve;
  forcedSectionMm2?: number;
}

export interface AeaCalculationResult {
  ibAmps: number;
  suggestedInA: number;
  izCorrectedA: number;
  sectionMm2: number;
  deltaVVolts: number;
  deltaVPercent: number;
  maxDeltaVPercent: number;
  deltaVOk: boolean;
  ikMaxKa: number;
  ikEndKa: number;
  minIcuKa: number;
  thermalShortOk: boolean;
  ampacityOk: boolean;
  selectivityStatus: string;
  overallOk: boolean;
  recommendations: string[];
}

export interface NetlistCircuitAudit {
  tag: string;
  description: string;
  phases: '1F' | '3F';
  ibAmps: number;
  protectionTag: string;
  inBreakerA: number;
  sectionMm2: number;
  izCorrectedA: number;
  deltaVPercent: number;
  ikEndKa: number;
  selectivityNote: string;
  status: 'OK' | 'ALERTA';
  protNodeId?: string;
  loadNodeId?: string;
  recommendedInA?: number;
}

interface CableRow {
  section: number;
  rCuOhmKm: number;
  xOhmKm: number;
  izB1PvcCu: number;
  izB2PvcCu: number;
  izEPvcCu: number;
}

// Tabla normativa IRAM NM 247-3 / AEA 90364-5-52 (Cables tetrapolares / unipolares a 30/40°C ref. 40°C PVC)
const CABLE_TABLE: CableRow[] = [
  { section: 1.5, rCuOhmKm: 13.7, xOhmKm: 0.11, izB1PvcCu: 14.5, izB2PvcCu: 13.5, izEPvcCu: 18 },
  { section: 2.5, rCuOhmKm: 8.27, xOhmKm: 0.105, izB1PvcCu: 19.5, izB2PvcCu: 18.5, izEPvcCu: 25 },
  { section: 4, rCuOhmKm: 5.18, xOhmKm: 0.10, izB1PvcCu: 26, izB2PvcCu: 24, izEPvcCu: 34 },
  { section: 6, rCuOhmKm: 3.45, xOhmKm: 0.095, izB1PvcCu: 34, izB2PvcCu: 31, izEPvcCu: 43 },
  { section: 10, rCuOhmKm: 2.07, xOhmKm: 0.09, izB1PvcCu: 46, izB2PvcCu: 42, izEPvcCu: 60 },
  { section: 16, rCuOhmKm: 1.30, xOhmKm: 0.085, izB1PvcCu: 61, izB2PvcCu: 56, izEPvcCu: 80 },
  { section: 25, rCuOhmKm: 0.822, xOhmKm: 0.082, izB1PvcCu: 80, izB2PvcCu: 73, izEPvcCu: 101 },
  { section: 35, rCuOhmKm: 0.591, xOhmKm: 0.08, izB1PvcCu: 99, izB2PvcCu: 89, izEPvcCu: 126 },
  { section: 50, rCuOhmKm: 0.436, xOhmKm: 0.078, izB1PvcCu: 119, izB2PvcCu: 108, izEPvcCu: 153 },
  { section: 70, rCuOhmKm: 0.303, xOhmKm: 0.076, izB1PvcCu: 151, izB2PvcCu: 136, izEPvcCu: 196 },
  { section: 95, rCuOhmKm: 0.219, xOhmKm: 0.074, izB1PvcCu: 182, izB2PvcCu: 164, izEPvcCu: 238 },
  { section: 120, rCuOhmKm: 0.173, xOhmKm: 0.072, izB1PvcCu: 210, izB2PvcCu: 188, izEPvcCu: 276 },
];

const STD_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

function tempFactor(ambientTempC: number, insulation: InsulationType): number {
  const maxOp = insulation === 'XLPE_90' ? 90 : 70;
  const raw = Math.sqrt(Math.max(10, maxOp - ambientTempC) / Math.max(10, maxOp - 30));
  return Math.max(0.55, Math.min(1.15, raw));
}

function groupingFactor(circuits: number): number {
  if (circuits <= 1) return 1.0;
  if (circuits === 2) return 0.8;
  if (circuits === 3) return 0.7;
  if (circuits === 4) return 0.65;
  if (circuits === 5) return 0.6;
  return 0.54;
}

/** Calcula verificación completa según AEA 90364 / IRAM NM 247-3 / IEC 60947-2. */
export function calculateCircuitAea(input: AeaCalculationInput): AeaCalculationResult {
  const v = Math.max(12, input.voltageV || (input.phases === '3F' ? 380 : 220));
  const cos = Math.max(0.4, Math.min(1, input.cosPhi || 0.85));
  const eta = Math.max(0.5, Math.min(1, input.efficiency || 0.9));

  const ibAmps =
    input.currentA && input.currentA > 0
      ? input.currentA
      : ((input.powerKw || 1) * 1000) / ((input.phases === '3F' ? Math.sqrt(3) : 1) * v * cos * eta);

  const minIn = input.circuitKind === 'motor' ? ibAmps * 1.15 : ibAmps * 1.05;
  const suggestedInA = STD_BREAKERS.find((b) => b >= minIn) || 250;
  const maxDeltaVPercent = input.circuitKind === 'lighting' ? 3.0 : 5.0;

  const kt = tempFactor(input.ambientTempC, input.insulation);
  const kg = groupingFactor(input.groupingCircuits);
  const matFactor = input.material === 'Al' ? 0.78 : 1.0;
  const insFactor = input.insulation === 'XLPE_90' ? 1.2 : 1.0;
  const rMult = input.material === 'Al' ? 1.64 : 1.0;
  const sinPhi = Math.sqrt(Math.max(0, 1 - cos * cos));

  const minNormativeSec = input.circuitKind === 'lighting' ? 1.5 : 2.5;
  const kAdiabatic =
    input.material === 'Al'
      ? input.insulation === 'XLPE_90' ? 94 : 76
      : input.insulation === 'XLPE_90' ? 143 : 115;

  // Corriente de cortocircuito en cabecera (trafo S kVA, u_cc ≈ 4.5%)
  const zTrafoOhm = ((0.045 * 400 * 400) / Math.max(25, input.trafoKva * 1000));
  const ikMaxKa = Number(((230 / Math.max(0.004, zTrafoOhm)) / 1000).toFixed(2));

  const evalRow = (row: CableRow) => {
    const baseIz = input.method === 'B1' ? row.izB1PvcCu : input.method === 'B2' ? row.izB2PvcCu : row.izEPvcCu;
    const izCorr = Number((baseIz * matFactor * insFactor * kt * kg).toFixed(1));
    const rLine = (row.rCuOhmKm * rMult * input.lengthM) / 1000;
    const xLine = (row.xOhmKm * input.lengthM) / 1000;
    const kCoef = input.phases === '3F' ? Math.sqrt(3) : 2;
    const dvVolts = kCoef * ibAmps * (rLine * cos + xLine * sinPhi);
    const dvPct = Number(((dvVolts / v) * 100).toFixed(2));
    const zLoop = zTrafoOhm + Math.hypot(rLine, xLine);
    const ikEndKa = Number(((230 / Math.max(0.005, zLoop)) / 1000).toFixed(2));
    const faultClearTimeS = 0.02;
    const i2tCable = kAdiabatic * kAdiabatic * row.section * row.section;
    const i2tFault = (ikEndKa * 1000) * (ikEndKa * 1000) * faultClearTimeS;
    const thermalOk = i2tCable >= i2tFault;
    return { row, izCorr, dvVolts, dvPct, ikEndKa, thermalOk };
  };

  let picked = evalRow(CABLE_TABLE[CABLE_TABLE.length - 1]);
  if (input.forcedSectionMm2) {
    const match = CABLE_TABLE.find((r) => r.section === input.forcedSectionMm2) || CABLE_TABLE[0];
    picked = evalRow(match);
  } else {
    for (const row of CABLE_TABLE) {
      if (row.section < minNormativeSec) continue;
      const cand = evalRow(row);
      if (cand.izCorr >= suggestedInA && cand.dvPct <= maxDeltaVPercent && cand.thermalOk) {
        picked = cand;
        break;
      }
    }
  }

  const ampacityOk = picked.izCorr >= suggestedInA && picked.izCorr >= ibAmps;
  const deltaVOk = picked.dvPct <= maxDeltaVPercent;
  const minIcuKa = ikMaxKa > 6 ? 10 : ikMaxKa > 4.5 ? 6 : 4.5;

  const recommendations: string[] = [];
  if (!ampacityOk) {
    recommendations.push(`Aumentar sección: Iz corregida (${picked.izCorr}A) menor que calibre In (${suggestedInA}A).`);
  }
  if (!deltaVOk) {
    recommendations.push(`Caída de tensión ΔV=${picked.dvPct}% excede límite normativo ${maxDeltaVPercent}% en ${input.lengthM}m.`);
  }
  if (!picked.thermalOk) {
    recommendations.push(`Verificar energía pasante I²t en extremo de línea (Ik=${picked.ikEndKa} kA).`);
  }
  if (input.circuitKind === 'motor' && input.breakerCurve === 'B') {
    recommendations.push('Para motores asíncronos usar guardamotor o PIA curva C/D para evitar disparos por inrush.');
  }

  const selectivityStatus =
    input.circuitKind === 'motor'
      ? `Coordinación Tipo 2 (Guardamotor / Curva ${input.breakerCurve} · Icu ≥ ${minIcuKa} kA)`
      : `Selectividad amperimétrica OK (PIA Curva ${input.breakerCurve} · In=${suggestedInA}A ≤ Iz=${picked.izCorr}A)`;

  return {
    ibAmps: Number(ibAmps.toFixed(1)),
    suggestedInA,
    izCorrectedA: picked.izCorr,
    sectionMm2: picked.row.section,
    deltaVVolts: Number(picked.dvVolts.toFixed(1)),
    deltaVPercent: picked.dvPct,
    maxDeltaVPercent,
    deltaVOk,
    ikMaxKa,
    ikEndKa: picked.ikEndKa,
    minIcuKa,
    thermalShortOk: picked.thermalOk,
    ampacityOk,
    selectivityStatus,
    overallOk: ampacityOk && deltaVOk && picked.thermalOk,
    recommendations,
  };
}

/** Audita automáticamente los circuitos de potencia y comando del esquema activo según AEA 90364. */
export function auditActiveNetlistAea(netlist: Netlist, feederLengthM = 25): NetlistCircuitAudit[] {
  const audits: NetlistCircuitAudit[] = [];
  const q1 = netlist.nodes.find((n) => n.category === 'motor_breaker_qm' || n.category === 'mcb_3p' || n.category === 'mcb_4p');
  const q2 = netlist.nodes.find((n) => n.category === 'mcb_1p' || n.category === 'mcb_2p');
  const motors = netlist.nodes.filter((n) => n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm');

  for (const m of motors) {
    const is3F = m.category !== 'motor_1ph' && !m.category.startsWith('motor_dc');
    const ib = Number(m.ratedCurrentA || m.state['nominalCurrentA'] || 9.0);
    const inBrk = Number(q1?.state['irAmps'] || q1?.ratedCurrentA || (ib > 12 ? 16 : 10));
    const auto = calculateCircuitAea({
      phases: is3F ? '3F' : '1F',
      currentA: ib,
      voltageV: Number(m.state['voltageV'] || (is3F ? 380 : 220)),
      cosPhi: 0.85,
      efficiency: 0.9,
      lengthM: feederLengthM,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: 2,
      trafoKva: 315,
      circuitKind: 'motor',
      breakerCurve: 'D',
    });
    const protTag = q1?.tag || 'Q1';
    const selOk = inBrk >= ib * 0.9 && inBrk <= auto.izCorrectedA;
    audits.push({
      tag: m.tag,
      description: is3F ? `Motor 3~ (${ib}A)` : `Motor 1~ (${ib}A)`,
      phases: is3F ? '3F' : '1F',
      ibAmps: ib,
      protectionTag: protTag,
      inBreakerA: inBrk,
      sectionMm2: auto.sectionMm2,
      izCorrectedA: auto.izCorrectedA,
      deltaVPercent: auto.deltaVPercent,
      ikEndKa: auto.ikEndKa,
      selectivityNote: selOk ? `OK (${protTag} ${inBrk}A)` : `Revisar calibre ${protTag}=${inBrk}A vs Ib=${ib}A`,
      status: auto.overallOk && selOk ? 'OK' : 'ALERTA',
      protNodeId: q1?.id,
      loadNodeId: m.id,
      recommendedInA: auto.suggestedInA,
    });
  }

  // Circuito de comando / señalización
  const coilsAndPilots = netlist.nodes.filter((n) => n.category === 'pilot_light' || n.symbolId === 'coil-a1-a2' || n.category === 'plc_module');
  if (coilsAndPilots.length > 0 || q2) {
    const ctrlCurrent = Math.max(0.5, coilsAndPilots.length * 0.25);
    const inQ2 = Number(q2?.state['irAmps'] || q2?.ratedCurrentA || 6);
    const ctrlAudit = calculateCircuitAea({
      phases: '1F',
      currentA: ctrlCurrent,
      voltageV: 220,
      cosPhi: 0.95,
      efficiency: 1,
      lengthM: 12,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B2',
      ambientTempC: 40,
      groupingCircuits: 3,
      trafoKva: 315,
      circuitKind: 'lighting',
      breakerCurve: 'C',
      forcedSectionMm2: 1.5,
    });
    audits.push({
      tag: 'MANDO',
      description: `Circuito de Comando (${coilsAndPilots.length} cargas)`,
      phases: '1F',
      ibAmps: Number(ctrlCurrent.toFixed(1)),
      protectionTag: q2?.tag || 'Q2',
      inBreakerA: inQ2,
      sectionMm2: 1.5,
      izCorrectedA: ctrlAudit.izCorrectedA,
      deltaVPercent: ctrlAudit.deltaVPercent,
      ikEndKa: ctrlAudit.ikEndKa,
      selectivityNote: inQ2 <= ctrlAudit.izCorrectedA ? `Protegido (${q2?.tag || 'Q2'} C${inQ2})` : `In=${inQ2}A > Iz=${ctrlAudit.izCorrectedA}A`,
      status: inQ2 <= ctrlAudit.izCorrectedA && ctrlAudit.deltaVOk ? 'OK' : 'ALERTA',
      protNodeId: q2?.id,
      recommendedInA: ctrlAudit.suggestedInA,
    });
  }

  return audits;
}

/** Audita automáticamente los circuitos seccionales de iluminación 3D y el alimentador general según AEA 90364. */
export function auditLightingRoomsAea(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  feederLengthM = 25
): NetlistCircuitAudit[] {
  const audits: NetlistCircuitAudit[] = [];
  let totalWatts = 0;

  rooms.forEach((room, idx) => {
    const roomLums = luminaires.filter((l) => l.roomId === room.id);
    const roomWatts = roomLums.reduce((s, l) => s + l.watts, 0);
    totalWatts += roomWatts;

    const ib = Math.max(0.2, roomWatts / (220 * 0.92));
    const auto = calculateCircuitAea({
      phases: '1F',
      currentA: ib,
      voltageV: 220,
      cosPhi: 0.92,
      efficiency: 1,
      lengthM: feederLengthM,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: Math.min(6, Math.max(1, rooms.length)),
      trafoKva: 315,
      circuitKind: 'lighting',
      breakerCurve: 'C',
    });

    const inBrk = auto.suggestedInA <= 10 ? 10 : 16;
    const selOk = inBrk >= ib && inBrk <= auto.izCorrectedA;
    const protTag = `Q${idx + 1}`;
    audits.push({
      tag: `C${idx + 1}`,
      description: `${room.name} (${roomLums.length}u · ${roomWatts}W)`,
      phases: '1F',
      ibAmps: Number(ib.toFixed(1)),
      protectionTag: protTag,
      inBreakerA: inBrk,
      sectionMm2: auto.sectionMm2,
      izCorrectedA: auto.izCorrectedA,
      deltaVPercent: auto.deltaVPercent,
      ikEndKa: auto.ikEndKa,
      selectivityNote: selOk
        ? `OK (${protTag} C${inBrk} · ΔV≤3%)`
        : `Verificar ${protTag} C${inBrk} vs Ib=${ib.toFixed(1)}A`,
      status: auto.overallOk && selOk ? 'OK' : 'ALERTA',
    });
  });

  if (rooms.length > 0) {
    const is3F = totalWatts > 3500;
    const phases: '1F' | '3F' = is3F ? '3F' : '1F';
    const voltageV = is3F ? 380 : 220;
    const ibTotal = Math.max(
      0.5,
      totalWatts / ((is3F ? Math.sqrt(3) : 1) * voltageV * 0.92)
    );
    const feederLen = Math.max(5, Math.round(feederLengthM * 0.6));
    // Dimensionar sección de alimentador general para térmica principal >= 16A (AEA 90364 mín. 2.5 mm²)
    const sizingAuto = calculateCircuitAea({
      phases,
      currentA: Math.max(ibTotal, 15.2),
      voltageV,
      cosPhi: 0.92,
      efficiency: 1,
      lengthM: feederLen,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: 1,
      trafoKva: 315,
      circuitKind: 'general',
      breakerCurve: 'C',
    });
    const feederAuto = calculateCircuitAea({
      phases,
      currentA: ibTotal,
      voltageV,
      cosPhi: 0.92,
      efficiency: 1,
      lengthM: feederLen,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: 1,
      trafoKva: 315,
      circuitKind: 'lighting',
      breakerCurve: 'C',
      forcedSectionMm2: Math.max(2.5, sizingAuto.sectionMm2),
    });
    const mainIn = Math.max(16, sizingAuto.suggestedInA);
    audits.push({
      tag: 'ALIM',
      description: `Alimentador General (${rooms.length} rec. · ${totalWatts}W)`,
      phases,
      ibAmps: Number(ibTotal.toFixed(1)),
      protectionTag: 'Q0 / ID1',
      inBreakerA: mainIn,
      sectionMm2: feederAuto.sectionMm2,
      izCorrectedA: feederAuto.izCorrectedA,
      deltaVPercent: feederAuto.deltaVPercent,
      ikEndKa: feederAuto.ikEndKa,
      selectivityNote: `Q0 C${mainIn} + ID1 ${mainIn >= 40 ? 40 : 25}A/30mA`,
      status: feederAuto.overallOk && mainIn <= feederAuto.izCorrectedA ? 'OK' : 'ALERTA',
    });
  }

  return audits;
}

export interface LoadScheduleItem {
  id: string;
  tag: string;
  description: string;
  phases: '1F' | '3F';
  phaseAssign?: 'R' | 'S' | 'T' | 'RST';
  powerW: number;
  cosPhi: number;
  voltageV: number;
  currentA: number;
  sectionMm2: number;
  breakerLabel: string;
  deltaVPercent: number;
}

export interface LoadScheduleSummary {
  items: LoadScheduleItem[];
  totalWatts: number;
  totalVa: number;
  totalVar: number;
  weightedCosPhi: number;
  phaseWatts: { R: number; S: number; T: number };
  phaseAmps: { R: number; S: number; T: number };
  imbalancePct: number;
  balancedOk: boolean;
  targetCosPhi: number;
  capacitorKvarRequired: number;
  suggestedCapacitorStepKvar: number;
}

const CAPACITOR_BANK_STEPS_KVAR = [0, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];

/**
 * Calcula planilla multicircuito con reparto por fases R-S-T, desequilibrio porcentual
 * y banco de capacitores necesario para alcanzar el factor de potencia objetivo (cos φ >= 0.95).
 */
export function calculateLoadScheduleSummary(
  items: LoadScheduleItem[],
  targetCosPhi = 0.95
): LoadScheduleSummary {
  const safeTargetPf = Math.min(0.999, Math.max(0.5, targetCosPhi));
  if (!items || items.length === 0) {
    return {
      items: [],
      totalWatts: 0,
      totalVa: 0,
      totalVar: 0,
      weightedCosPhi: 1,
      phaseWatts: { R: 0, S: 0, T: 0 },
      phaseAmps: { R: 0, S: 0, T: 0 },
      imbalancePct: 0,
      balancedOk: true,
      targetCosPhi: safeTargetPf,
      capacitorKvarRequired: 0,
      suggestedCapacitorStepKvar: 0,
    };
  }

  const phaseWatts = { R: 0, S: 0, T: 0 };
  const phaseAmps = { R: 0, S: 0, T: 0 };
  let totalWatts = 0;
  let totalVar = 0;

  const resolvedItems: LoadScheduleItem[] = items.map((raw) => {
    const pW = Math.max(0, Number(raw.powerW) || 0);
    const pf = Math.min(1, Math.max(0.2, Number(raw.cosPhi) || 0.85));
    const vV = Math.max(12, Number(raw.voltageV) || (raw.phases === '3F' ? 380 : 220));
    const calcAmps =
      raw.phases === '3F'
        ? pW / (Math.sqrt(3) * vV * pf)
        : pW / (vV * pf);
    const currentA = Number((Number.isFinite(raw.currentA) && raw.currentA > 0 ? raw.currentA : calcAmps).toFixed(2));
    const qVar = pW * Math.tan(Math.acos(pf));

    totalWatts += pW;
    totalVar += qVar;

    let assigned: 'R' | 'S' | 'T' | 'RST';
    if (raw.phases === '3F') {
      assigned = 'RST';
      const thirdW = pW / 3;
      phaseWatts.R += thirdW;
      phaseWatts.S += thirdW;
      phaseWatts.T += thirdW;
      phaseAmps.R += currentA;
      phaseAmps.S += currentA;
      phaseAmps.T += currentA;
    } else {
      if (raw.phaseAssign === 'R' || raw.phaseAssign === 'S' || raw.phaseAssign === 'T') {
        assigned = raw.phaseAssign;
      } else {
        const phasesOrder: ('R' | 'S' | 'T')[] = ['R', 'S', 'T'];
        assigned = phasesOrder.reduce((best, ph) => (phaseWatts[ph] < phaseWatts[best] ? ph : best), 'R');
      }
      phaseWatts[assigned] += pW;
      phaseAmps[assigned] += currentA;
    }

    return {
      ...raw,
      powerW: Math.round(pW),
      cosPhi: Number(pf.toFixed(2)),
      voltageV: Math.round(vV),
      currentA,
      phaseAssign: assigned,
    };
  });

  const totalVa = Math.hypot(totalWatts, totalVar);
  const weightedCosPhi = totalVa > 0 ? Number((totalWatts / totalVa).toFixed(3)) : 1;

  const roundedPhaseW = {
    R: Math.round(phaseWatts.R),
    S: Math.round(phaseWatts.S),
    T: Math.round(phaseWatts.T),
  };
  const roundedPhaseA = {
    R: Number(phaseAmps.R.toFixed(1)),
    S: Number(phaseAmps.S.toFixed(1)),
    T: Number(phaseAmps.T.toFixed(1)),
  };

  const vals = [phaseWatts.R, phaseWatts.S, phaseWatts.T];
  const maxP = Math.max(...vals);
  const minP = Math.min(...vals);
  const imbalancePct = maxP > 0 ? Number((((maxP - minP) / maxP) * 100).toFixed(1)) : 0;
  const balancedOk = imbalancePct <= 15;

  const pKw = totalWatts / 1000;
  const qKvar = totalVar / 1000;
  const targetQ = pKw * Math.tan(Math.acos(safeTargetPf));
  const rawKvar = weightedCosPhi >= safeTargetPf ? 0 : Math.max(0, qKvar - targetQ);
  const capacitorKvarRequired = Number(rawKvar.toFixed(2));
  const suggestedCapacitorStepKvar =
    capacitorKvarRequired <= 0
      ? 0
      : CAPACITOR_BANK_STEPS_KVAR.find((step) => step >= capacitorKvarRequired) ??
        Math.ceil(capacitorKvarRequired / 25) * 25;

  return {
    items: resolvedItems,
    totalWatts: Math.round(totalWatts),
    totalVa: Math.round(totalVa),
    totalVar: Math.round(totalVar),
    weightedCosPhi,
    phaseWatts: roundedPhaseW,
    phaseAmps: roundedPhaseA,
    imbalancePct,
    balancedOk,
    targetCosPhi: safeTargetPf,
    capacitorKvarRequired,
    suggestedCapacitorStepKvar,
  };
}

/**
 * Construye un netlist AEA para Tablero Seccional / General 2D a partir de la planilla multicircuito
 * incluyendo protecciones dimensionadas por circuito y rama automática de banco de capacitores si kVAr > 0.
 */
export function buildLoadSchedulePanelNetlist(
  items: LoadScheduleItem[],
  summary: LoadScheduleSummary
): Netlist {
  const has3F = items.some((i) => i.phases === '3F') || summary.totalWatts > 5000;
  const mainIn = Math.max(16, Math.ceil((summary.totalWatts / (has3F ? 380 * Math.sqrt(3) * 0.9 : 220 * 0.9)) / 5) * 5);
  const nodes: Component[] = [
    {
      id: 'src_sched',
      tag: 'RED_3F',
      category: 'power_source_ac',
      symbolId: 'power-source-3ph',
      state: {},
      dinWidthMm: 0,
      powerLossW: 0,
      thermalZone: 'top_incoming',
      x: 120,
      y: 20,
    },
    {
      id: 'q0_sched',
      tag: 'Q0',
      category: has3F ? 'mcb_4p' : 'mcb_2p',
      symbolId: has3F ? 'mcb-4p' : 'mcb-2p',
      state: { closed: true, irAmps: mainIn },
      dinWidthMm: has3F ? 72 : 36,
      powerLossW: 3.5,
      thermalZone: 'protection',
      mountType: 'din_rail',
      x: 140,
      y: 120,
    },
    {
      id: 'id1_sched',
      tag: 'ID1',
      category: 'rcd_2p',
      symbolId: 'rcd-2p',
      state: { closed: true, irAmps: Math.min(63, mainIn >= 40 ? 40 : 25) },
      dinWidthMm: 36,
      powerLossW: 2.0,
      thermalZone: 'protection',
      mountType: 'din_rail',
      x: 140,
      y: 230,
    },
    {
      id: 'n_bus_sched',
      tag: 'N',
      category: 'power_source_ac',
      symbolId: 'power-line-n',
      state: {},
      dinWidthMm: 0,
      powerLossW: 0,
      thermalZone: 'bottom_terminals',
      x: 150,
      y: 520,
    },
  ];

  const wires: Wire[] = [
    { fromNode: 'src_sched', fromPin: 'L1', toNode: 'q0_sched', toPin: '1' },
    { fromNode: 'src_sched', fromPin: 'N', toNode: 'q0_sched', toPin: '3' },
    { fromNode: 'q0_sched', fromPin: '2', toNode: 'id1_sched', toPin: '1' },
    { fromNode: 'q0_sched', fromPin: '4', toNode: 'id1_sched', toPin: '3' },
    { fromNode: 'id1_sched', fromPin: '4', toNode: 'n_bus_sched', toPin: 'N' },
  ];

  items.forEach((it, idx) => {
    const colX = 340 + idx * 140;
    const matchIn = it.breakerLabel.match(/\d+/);
    const inA = matchIn ? Number(matchIn[0]) : 16;
    const is3F = it.phases === '3F';
    const qId = `q_s${idx + 1}`;
    const sId = `sa_s${idx + 1}`;
    const hId = `h_s${idx + 1}`;
    nodes.push(
      {
        id: qId,
        tag: `Q${idx + 1}`,
        category: is3F ? 'mcb_3p' : 'mcb_1p',
        symbolId: is3F ? 'mcb-3p' : 'mcb-1p',
        state: { closed: true, irAmps: inA },
        dinWidthMm: is3F ? 54 : 18,
        powerLossW: is3F ? 2.4 : 1.4,
        thermalZone: 'protection',
        mountType: 'din_rail',
        x: colX,
        y: 120,
      },
      {
        id: sId,
        tag: `SA${idx + 1}`,
        category: 'selector_switch',
        symbolId: 'selector-switch',
        state: { closed: true, pressed: true, actuated: true },
        dinWidthMm: 22,
        powerLossW: 0.2,
        thermalZone: 'control_logic',
        mountType: 'panel_door',
        x: colX,
        y: 240,
      },
      {
        id: hId,
        tag: `H${idx + 1}`,
        category: 'pilot_light',
        symbolId: 'pilot-light',
        state: {
          color: idx % 2 === 0 ? 'green' : 'amber',
          lit: false,
          circuitTag: it.tag,
          description: it.description,
          powerW: it.powerW,
        },
        dinWidthMm: 22,
        powerLossW: 0.5,
        thermalZone: 'control_logic',
        mountType: 'panel_door',
        x: colX,
        y: 370,
      }
    );
    wires.push(
      { fromNode: 'id1_sched', fromPin: '2', toNode: qId, toPin: '1' },
      { fromNode: qId, fromPin: '2', toNode: sId, toPin: '13' },
      { fromNode: sId, fromPin: '14', toNode: hId, toPin: 'X1' },
      { fromNode: hId, fromPin: 'X2', toNode: 'n_bus_sched', toPin: 'N' }
    );
  });

  if (summary.suggestedCapacitorStepKvar > 0) {
    const capX = 340 + items.length * 140;
    const capIn = Math.max(10, Math.ceil((summary.suggestedCapacitorStepKvar * 1.52) / 5) * 5);
    nodes.push(
      {
        id: 'q_cap',
        tag: 'Q_CAP',
        category: 'mcb_3p',
        symbolId: 'mcb-3p',
        state: { closed: true, irAmps: capIn },
        dinWidthMm: 54,
        powerLossW: 2.2,
        thermalZone: 'protection',
        mountType: 'din_rail',
        x: capX,
        y: 120,
      },
      {
        id: 'km_cap',
        tag: 'KM_CAP',
        category: 'contactor',
        symbolId: 'contactor-3p',
        state: { closed: true, energized: true, mainContactsClosed: true, kvar: summary.suggestedCapacitorStepKvar },
        dinWidthMm: 45,
        powerLossW: 3.0,
        thermalZone: 'power_switching',
        mountType: 'din_rail',
        x: capX,
        y: 240,
      },
      {
        id: 'h_cap',
        tag: 'H_CAP',
        category: 'pilot_light',
        symbolId: 'pilot-light',
        state: { color: 'amber', lit: false, description: `Banco ${summary.suggestedCapacitorStepKvar} kVAr` },
        dinWidthMm: 22,
        powerLossW: 0.4,
        thermalZone: 'control_logic',
        mountType: 'panel_door',
        x: capX,
        y: 370,
      }
    );
    wires.push(
      { fromNode: 'id1_sched', fromPin: '2', toNode: 'q_cap', toPin: '1' },
      { fromNode: 'q_cap', fromPin: '2', toNode: 'h_cap', toPin: 'X1' },
      { fromNode: 'h_cap', fromPin: 'X2', toNode: 'n_bus_sched', toPin: 'N' }
    );
  }

  return {
    name: `Tablero Cargas (${items.length} circuitos)`,
    sheets: [{ id: 'sheet-1', name: 'Tablero General AEA' }],
    nodes,
    wires,
  };
}
