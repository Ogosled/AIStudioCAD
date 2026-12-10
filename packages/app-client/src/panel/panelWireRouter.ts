import type { Netlist, ElectricalPotential } from '@cad/shared-schemas';
import { pinPoint, type PanelGeometry, type HDuct, type VDuct, type PinPoint } from './panelGeometry';
import {
  buildWireScaleSpecs, NonOverlappingTrackAllocator, fmtDeferredPts,
  type CoordVal, type WireScaleSpec, type DuctFillStat,
} from './panelConductorScale';

export interface RoutedWire {
  id: string; d: string; color: string; energized: boolean; isPower: boolean;
  sectionMm2: number; diameterMm: number; strokePx: number; label: string;
  from: { x: number; y: number }; to: { x: number; y: number };
  via?: { x: number; yTop: number; yBot: number; tag: string };
}

type Pt = { x: CoordVal; y: CoordVal };
interface DeferredWire extends Omit<RoutedWire, 'd'> { polys: Pt[][] }

const POT_COLORS: Record<string, string> = {
  L1: '#92400e', L2: '#1e293b', L3: '#64748b', N: '#0ea5e9', PE: '#16a34a',
  DC_POS: '#dc2626', DC_NEG: '#2563eb', SHORT_CIRCUIT: '#e11d48',
};
const CTRL_PALETTE = ['#ef4444', '#f97316', '#eab308', '#a855f7', '#ec4899', '#10b981', '#6366f1'];

function powerWireColor(pot: ElectricalPotential | undefined, isPe: boolean, pinHint: string): string {
  if (isPe) return POT_COLORS.PE;
  if (pot === 'SHORT_CIRCUIT') return POT_COLORS.SHORT_CIRCUIT;
  if (pot && POT_COLORS[pot]) return POT_COLORS[pot];
  return ['1', '2', 'U1', 'U2', 'L1'].includes(pinHint) ? '#78350f' : ['3', '4', 'V1', 'V2', 'L2'].includes(pinHint) ? '#1e293b' : '#475569';
}

/** Ruteador Físico Ortogonal a Escala Invariante con Trafo T1, Neutro Real Q2 y Circuito Analógico TI/SA/SV/Medidores. */
export function routePanelWiresWithStats(
  geo: PanelGeometry, netlist: Netlist, wirePotentials: Record<number, ElectricalPotential>
): { wires: RoutedWire[]; ductStats: DuctFillStat[] } {
  const specs = buildWireScaleSpecs(netlist, geo.mmToPx), alloc = new NonOverlappingTrackAllocator(), lastRow = geo.hDucts.length - 1;
  const defaultCtrlSpec: WireScaleSpec = specs.find((s) => !s.isPower) || { wireIndex: 999, isPower: false, sectionMm2: 1.5, diameterMm: 3.0, strokePx: 1.4 };
  const { door, doorMap } = geo;
  const { rowY } = doorMap;

  const nearestRow = (r: number): HDuct => {
    for (let d = 0; d <= lastRow; d++) for (const c of [r - d, r + d]) if (c >= 0 && c <= lastRow && geo.hDucts[c].enabled) return geo.hDucts[c];
    return geo.hDucts[Math.min(lastRow, Math.max(0, r))];
  };
  const laneY = (duct: HDuct, x1: number, x2: number, spec: WireScaleSpec, rev = false) =>
    alloc.allocateTrack(`H${duct.row}`, duct.y + 2.2, duct.y + duct.h - 2.2, x1, x2, spec, rev);
  const pickCol = (isPower: boolean): VDuct => {
    const [l, r] = geo.vDucts;
    return (isPower ? l : r).enabled ? (isPower ? l : r) : (isPower ? r : l).enabled ? (isPower ? r : l) : l;
  };
  const laneX = (col: VDuct, y1: number, y2: number, spec: WireScaleSpec) =>
    alloc.allocateTrack(`V_${col.side}`, col.x + 2.2, col.x + col.w - 2.2, y1, y2, spec, col.side === 'right');
  const dropPin = (p: PinPoint, targetX: number, spec: WireScaleSpec): PinPoint => ({
    ...p, x: alloc.allocateDropX(`${p.zone || 'panel'}_${p.rowKind || p.row}_${p.side}`, p.label, p.x, targetX, spec.strokePx),
  });

  const doorRowY = (p: PinPoint, spanX: number, spec: WireScaleSpec): CoordVal => {
    if (p.rowKind === 'meter') {
      return p.side === 'top'
        ? alloc.allocateTrack('DOOR_METER_TOP', rowY.meterTop - 6, rowY.meterBot - 16, spanX, p.x, spec)
        : alloc.allocateTrack('DOOR_METER_BOT', rowY.meterBot - 8, rowY.meterBot + 10, spanX, p.x, spec);
    }
    if (p.rowKind === 'pilot') {
      return alloc.allocateTrack(p.side === 'top' ? 'DOOR_PILOT_TOP' : 'DOOR_PILOT_BOT', p.side === 'top' ? rowY.pilot - 22 : rowY.pilot + 12, p.side === 'top' ? rowY.pilot - 10 : rowY.pilot + 24, spanX, p.x, spec);
    }
    return alloc.allocateTrack(p.side === 'top' ? 'DOOR_BTN_TOP' : 'DOOR_BTN_BOT', p.side === 'top' ? rowY.button - 22 : rowY.button + 12, p.side === 'top' ? rowY.button - 10 : rowY.button + 24, spanX, p.x, spec);
  };

  const routePanelToPanel = (rawA: PinPoint, rawB: PinPoint, spec: WireScaleSpec): { poly: Pt[]; a: PinPoint; b: PinPoint } => {
    const da = nearestRow(rawA.row), db = nearestRow(rawB.row);
    if (da.row === db.row) {
      const a = dropPin(rawA, rawB.x, spec), b = dropPin(rawB, rawA.x, spec), ly = laneY(da, a.x, b.x, spec);
      return { a, b, poly: [a, { x: a.x, y: ly }, { x: b.x, y: ly }, b] };
    }
    const col = pickCol(spec.isPower), a = dropPin(rawA, col.x, spec), b = dropPin(rawB, col.x, spec);
    const cx = laneX(col, da.y, db.y, spec), ly1 = laneY(da, a.x, col.x, spec), ly2 = laneY(db, col.x, b.x, spec);
    return { a, b, poly: [a, { x: a.x, y: ly1 }, { x: cx, y: ly1 }, { x: cx, y: ly2 }, { x: b.x, y: ly2 }, b] };
  };

  const routeDoorBridge = (rawA: PinPoint, rawB: PinPoint, spec: WireScaleSpec): { poly: Pt[]; a: PinPoint; b: PinPoint } => {
    if (rawA.rowKind === rawB.rowKind && rawA.side === rawB.side) {
      const a = dropPin(rawA, rawB.x, spec), b = dropPin(rawB, rawA.x, spec), yTr = doorRowY(a, b.x, spec);
      return { a, b, poly: [a, { x: a.x, y: yTr }, { x: b.x, y: yTr }, b] };
    }
    if (rawA.rowKind === rawB.rowKind) {
      const minX = Math.min(rawA.x, rawB.x), gapX = minX + 18, a = dropPin(rawA, gapX, spec), b = dropPin(rawB, gapX, spec);
      const midX = alloc.allocateTrack(`DOOR_GAP_${Math.round(minX / 25)}`, minX + 12, minX + 24, a.y, b.y, spec);
      const yA = doorRowY(a, gapX, spec), yB = doorRowY(b, gapX, spec);
      return { a, b, poly: [a, { x: a.x, y: yA }, { x: midX, y: yA }, { x: midX, y: yB }, { x: b.x, y: yB }, b] };
    }
    const rEdge = door.x + door.width - 14;
    const a = dropPin(rawA, rEdge, spec), b = dropPin(rawB, rEdge, spec);
    const trunkX = alloc.allocateTrack('DOOR_TRUNK_R', rEdge - 10, door.x + door.width - 4, a.y, b.y, spec, true);
    const yA = doorRowY(a, rEdge, spec), yB = doorRowY(b, rEdge, spec);
    return { a, b, poly: [a, { x: a.x, y: yA }, { x: trunkX, y: yA }, { x: trunkX, y: yB }, { x: b.x, y: yB }, b] };
  };

  const routePanelToDoorViaX2 = (rawP: PinPoint, rawD: PinPoint, spec: WireScaleSpec) => {
    const lastRailY = geo.rails[geo.rails.length - 1]?.y ?? (geo.plate.y + geo.plate.h - 40);
    const tx = rawD.termX ?? rawP.termX ?? geo.xInner + 120;
    const tTopY = rawD.termYTop ?? rawP.termYTop ?? lastRailY - 14;
    const tBotY = rawD.termYBot ?? rawP.termYBot ?? lastRailY + 14;
    const tRow = rawD.termRow ?? rawP.termRow ?? Math.max(0, lastRow - 1);
    const tTag = rawD.termTag || rawP.termTag || 'X2';
    const lEdge = door.x + 14, dPt = dropPin(rawD, lEdge, spec);
    const botY = laneY(geo.hDucts[lastRow], tx, rowY.ruloX, spec);
    const colaPlateY = door.y + door.height - 56;
    const colaDoorY = door.y + door.height - 28;
    const botDuctY = geo.hDucts[lastRow]?.y ?? colaDoorY;
    const ruloX = alloc.allocateTrack('RULO_V', rowY.ruloX - 8, rowY.ruloX + 8, Math.min(colaPlateY, colaDoorY, botDuctY), Math.max(colaPlateY, colaDoorY, botDuctY), spec);
    const doorEnterY = alloc.allocateTrack('DOOR_ENTER', colaDoorY - 5, door.y + door.height - 16, rowY.ruloX - 6, lEdge + 8, spec);
    const trunkX = alloc.allocateTrack('DOOR_TRUNK_L', door.x + 6, lEdge + 8, dPt.y, colaDoorY, spec);
    const rowChanY = doorRowY(dPt, lEdge, spec);
    const ruloEntryX: CoordVal = () => (typeof ruloX === 'function' ? ruloX() : ruloX) - 14;
    const doorPoly: Pt[] = [
      { x: tx, y: tBotY },
      { x: tx, y: botY },
      { x: ruloEntryX, y: botY },
      { x: ruloEntryX, y: colaPlateY },
      { x: ruloX, y: colaPlateY },
      { x: ruloX, y: doorEnterY },
      { x: trunkX, y: doorEnterY },
      { x: trunkX, y: rowChanY },
      { x: dPt.x, y: rowChanY },
      dPt,
    ];
    const topTerm: PinPoint = { x: tx, y: tTopY, side: 'top', row: tRow, label: tTag, zone: 'panel' };
    if (rawP.label === tTag) return { polys: [doorPoly], pPt: topTerm, dPt, via: { x: tx, yTop: tTopY, yBot: tBotY, tag: tTag }, tTag };
    const pRoute = routePanelToPanel(rawP, topTerm, spec);
    return { polys: [pRoute.poly, doorPoly], pPt: pRoute.a, dPt, via: { x: tx, yTop: tTopY, yBot: tBotY, tag: tTag }, tTag };
  };

  const parent = new Map<string, string>(), find = (k: string): string => { if (!parent.has(k)) parent.set(k, k); const p = parent.get(k)!; if (p !== k) parent.set(k, find(p)); return parent.get(k)!; };
  const netMeta = new Map<string, { pot?: ElectricalPotential; spec: WireScaleSpec }>();
  netlist.wires.forEach((w, i) => {
    if (specs[i].isPower) return;
    const ka = `${w.fromNode}:${w.fromPin}`, kb = `${w.toNode}:${w.toPin}`;
    parent.set(find(ka), find(kb)); netMeta.set(ka, { pot: wirePotentials[i], spec: specs[i] }); netMeta.set(kb, { pot: wirePotentials[i], spec: specs[i] });
  });
  const ctrlNets = new Map<string, string[]>();
  for (const k of parent.keys()) { const r = find(k); ctrlNets.set(r, [...(ctrlNets.get(r) || []), k]); }

  const parsedNets = Array.from(ctrlNets.values()).map((members) => {
    const sample = members.map((m) => netMeta.get(m)).find(Boolean), isNeu = members.some((m) => m.endsWith(':N') || m.endsWith(':X2') || m.endsWith(':A2'));
    const resolved = members.map((k) => { const [nid, pin] = k.split(':'); const pt = pinPoint(geo, nid, pin); return pt ? { key: k, nid, pin, pt } : null; }).filter((x): x is NonNullable<typeof x> => x !== null);
    const doorPts = resolved.filter((r) => r.pt.zone === 'door').sort((a, b) => (a.pt.rowKind === 'button' ? 0 : 1) - (b.pt.rowKind === 'button' ? 0 : 1) || a.pt.x - b.pt.x);
    const panelPts = resolved.filter((r) => r.pt.zone === 'panel').sort((a, b) => a.pt.row - b.pt.row || a.pt.x - b.pt.x);
    for (let k = 0; k < doorPts.length - 1; k++) { alloc.registerPin(doorPts[k].pt.label); alloc.registerPin(doorPts[k + 1].pt.label); }
    for (let k = 0; k < panelPts.length - 1; k++) { alloc.registerPin(panelPts[k].pt.label); alloc.registerPin(panelPts[k + 1].pt.label); }
    if (doorPts.length > 0 && (panelPts.length > 0 || isNeu)) { alloc.registerPin(doorPts[0].pt.label); if (panelPts.length > 0) alloc.registerPin(panelPts[panelPts.length - 1].pt.label); }
    return { sample, isNeu, doorPts, panelPts };
  });

  const q1 = geo.devByTag.get('Q1'), q2 = geo.devByTag.get('Q2') || Array.from(geo.devByTag.values()).find((d) => d.category.startsWith('mcb_'));
  const t1 = geo.devByTag.get('T1'), ta1 = geo.devByTag.get('TA1..3'), redN = geo.supplyPins.find((s) => s.label === 'N');
  if (t1 && q1 && q2) { alloc.registerPin('Q1:1'); alloc.registerPin('Q1:3'); }
  const deferred: DeferredWire[] = [];
  let wireSeq = 1, ctrlColorIdx = 0;

  const pushPanelWire = (ra: PinPoint, rb: PinPoint, color: string, lbl: string, en = true) => {
    const { poly, a, b } = routePanelToPanel(ra, rb, defaultCtrlSpec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
    deferred.push({ id: `pw-${wNum}`, polys: [poly], color, energized: en, isPower: false, sectionMm2: 1.5, diameterMm: 3.0, strokePx: defaultCtrlSpec.strokePx, label: `${wNum} [1.5mm²]: ${a.label} → ${b.label} (${lbl})`, from: a, to: b });
  };
  const pushDoorWire = (da: PinPoint, db: PinPoint, color: string, lbl: string, en = true) => {
    const { poly, a, b } = routeDoorBridge(da, db, defaultCtrlSpec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
    deferred.push({ id: `pw-${wNum}`, polys: [poly], color, energized: en, isPower: false, sectionMm2: 1.5, diameterMm: 3.0, strokePx: defaultCtrlSpec.strokePx, label: `${wNum} [1.5mm²]: ${a.label} → ${b.label} (${lbl})`, from: a, to: b });
  };
  const pushPanelDoorViaTerm = (pPin: PinPoint, dPin: PinPoint, termTag: string, color: string, lbl: string, en = true) => {
    const tDev = geo.devByTag.get(termTag);
    const dWithTerm: PinPoint = {
      ...dPin, termTag,
      termX: tDev ? tDev.x + tDev.w / 2 : geo.xInner + 140,
      termYTop: tDev ? tDev.y + 3.5 : (geo.rails[lastRow - 1]?.y ?? 300) - 14,
      termYBot: tDev ? tDev.y + tDev.h - 3.5 : (geo.rails[lastRow - 1]?.y ?? 300) + 14,
      termRow: tDev ? tDev.row : Math.max(0, lastRow - 1),
    };
    const { polys, pPt, dPt, via } = routePanelToDoorViaX2(pPin, dWithTerm, defaultCtrlSpec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
    deferred.push({ id: `pw-${wNum}`, polys, color, energized: en, isPower: false, sectionMm2: 1.5, diameterMm: 3.0, strokePx: defaultCtrlSpec.strokePx, label: `${wNum} [1.5mm²]: ${pPt.label} → [${termTag}] → ${dPt.label} (${lbl})`, from: pPt, to: dPt, via });
  };

  if (q2 && q2.slots.length >= 2) {
    const q2InN: PinPoint = { x: q2.x + q2.w * 0.75, y: q2.y + 3.5, side: 'top', row: q2.row, label: `${q2.tag}:3N`, zone: 'panel' };
    if (t1 && q1) {
      const p1a: PinPoint = { x: q1.x + q1.w * (0.5 / 3), y: q1.y + 3.5, side: 'top', row: q1.row, label: 'Q1:1', zone: 'panel' };
      const p1b: PinPoint = { x: t1.x + t1.w * 0.25, y: t1.y + 3.5, side: 'top', row: t1.row, label: 'T1:H1', zone: 'panel' };
      const p2a: PinPoint = { x: q1.x + q1.w * (1.5 / 3), y: q1.y + 3.5, side: 'top', row: q1.row, label: 'Q1:3', zone: 'panel' };
      const p2b: PinPoint = { x: t1.x + t1.w * 0.75, y: t1.y + 3.5, side: 'top', row: t1.row, label: 'T1:H2', zone: 'panel' };
      const t1X2: PinPoint = { x: t1.x + t1.w * 0.75, y: t1.y + t1.h - 3.5, side: 'bottom', row: t1.row + 1, label: 'T1:X2', zone: 'panel' };
      pushPanelWire(p1a, p1b, '#92400e', 'Primario 400V L1');
      pushPanelWire(p2a, p2b, '#1e293b', 'Primario 400V L2');
      pushPanelWire(t1X2, q2InN, POT_COLORS.N, 'Secundario 0V (Neutro)');
    } else if (redN) {
      pushPanelWire({ x: redN.x, y: redN.y, side: 'top', row: 0, label: 'Red:N', zone: 'panel' }, q2InN, POT_COLORS.N, 'Acometida Neutro a Q2 Bipolar');
    }
  }

  // Cableado lógico automático de TI (TA1..3) + Llaves Selectoras (SA1, SV1) + Medidores Analógicos (PA1, PV1, PF1, PC1)
  const dTerm = (idPin: string): PinPoint | null => {
    const t = doorMap.terminals.get(idPin);
    return t ? { x: t.x, y: t.y, side: t.side, row: lastRow, label: t.label, zone: 'door', rowKind: t.rowKind } : null;
  };
  if (ta1) {
    const s1Phases: [string, string, string][] = [['S1_1', 'X2:I1', 'L1'], ['S1_2', 'X2:I2', 'L2'], ['S1_3', 'X2:I3', 'L3']];
    s1Phases.forEach(([pin, termTag, ph], idx) => {
      const tiPt: PinPoint = { x: ta1.x + (ta1.w * (idx + 0.5)) / 3, y: ta1.y + 3.5, side: 'top', row: ta1.row, label: `TA1:${pin}`, zone: 'panel' };
      const saPt = dTerm(`sa1:${ph}`);
      if (saPt) pushPanelDoorViaTerm(tiPt, saPt, termTag, '#f97316', `Secundario TI Fase ${ph}`);
      else if (idx === 0 && dTerm('pc1:I1')) pushPanelDoorViaTerm(tiPt, dTerm('pc1:I1')!, termTag, '#f97316', 'Corriente TI a Cofímetro');
    });
    const paK = dTerm('pa1:k'), paL = dTerm('pa1:l'), saIa = dTerm('sa1:Ia'), saIb = dTerm('sa1:Ib'), pcI1 = dTerm('pc1:I1'), pcI2 = dTerm('pc1:I2');
    if (saIa && paK) pushDoorWire(saIa, paK, '#ef4444', 'Señal TI Selectora a Amperímetro k');
    if (paL && pcI1 && pcI2 && saIb) {
      pushDoorWire(paL, pcI1, '#ea580c', 'Serie Corriente PA1 → Cofímetro I1');
      pushDoorWire(pcI2, saIb, '#0ea5e9', 'Retorno Corriente Cofímetro → Selectora Ib');
    } else if (paL && saIb) {
      pushDoorWire(paL, saIb, '#0ea5e9', 'Retorno Amperímetro l → Selectora Ib');
    }
    const tiS2: PinPoint = { x: ta1.x + ta1.w * 0.5, y: ta1.y + ta1.h - 3.5, side: 'bottom', row: ta1.row + 1, label: 'TA1:S2', zone: 'panel' };
    if (saIb) pushPanelDoorViaTerm(tiS2, saIb, 'X2:S2', POT_COLORS.PE, 'Común S2 de TI puesto a tierra');
    else if (pcI2) pushPanelDoorViaTerm(tiS2, pcI2, 'X2:S2', POT_COLORS.PE, 'Retorno S2 TI Cofímetro');
  }
  if (q1) {
    const qPhases: [number, string, string, string, string][] = [
      [0.5 / 3, 'Q1:1', 'X2:VL1', 'L1', '#92400e'],
      [1.5 / 3, 'Q1:3', 'X2:VL2', 'L2', '#1e293b'],
      [2.5 / 3, 'Q1:5', 'X2:VL3', 'L3', '#64748b'],
    ];
    qPhases.forEach(([ratio, qLbl, tTag, svPin, col]) => {
      const qPt: PinPoint = { x: q1.x + q1.w * ratio, y: q1.y + 3.5, side: 'top', row: q1.row, label: qLbl, zone: 'panel' };
      const svPt = dTerm(`sv1:${svPin}`);
      if (svPt) pushPanelDoorViaTerm(qPt, svPt, tTag, col, `Referencia Tensión ${svPin}`);
      else if (svPin === 'L1' && dTerm('pf1:1')) pushPanelDoorViaTerm(qPt, dTerm('pf1:1')!, tTag, col, 'Tensión L1 Frecuencímetro');
      else if (svPin === 'L1' && dTerm('pc1:U1')) pushPanelDoorViaTerm(qPt, dTerm('pc1:U1')!, tTag, col, 'Tensión U1 Cofímetro');
    });
    const svN = dTerm('sv1:N'), svV1 = dTerm('sv1:V1'), svV2 = dTerm('sv1:V2'), pv1 = dTerm('pv1:V1'), pv2 = dTerm('pv1:V2');
    const pf1 = dTerm('pf1:1'), pf2 = dTerm('pf1:2'), pcU1 = dTerm('pc1:U1'), pcU2 = dTerm('pc1:U2');
    if (svN && redN) pushPanelDoorViaTerm({ x: redN.x, y: redN.y, side: 'top', row: 0, label: 'Red:N', zone: 'panel' }, svN, 'X2:N', POT_COLORS.N, 'Neutro Referencia Selectora V');
    if (svV1 && pv1) pushDoorWire(svV1, pv1, '#92400e', 'Selectora V1 a Voltímetro');
    if (svV2 && pv2) pushDoorWire(svV2, pv2, '#0ea5e9', 'Selectora V2 a Voltímetro');
    if (pv1 && pf1) pushDoorWire(pv1, pf1, '#a855f7', 'Derivación Tensión a Frecuencímetro');
    if (pv2 && pf2) pushDoorWire(pv2, pf2, '#0ea5e9', 'Retorno Neutro/Fase Frecuencímetro');
    if (pf1 && pcU1) pushDoorWire(pf1, pcU1, '#a855f7', 'Bobina Tensión Cofímetro U1');
    else if (pv1 && pcU1) pushDoorWire(pv1, pcU1, '#a855f7', 'Bobina Tensión Cofímetro U1');
    if (pf2 && pcU2) pushDoorWire(pf2, pcU2, '#0ea5e9', 'Bobina Tensión Cofímetro U2');
    else if (pv2 && pcU2) pushDoorWire(pv2, pcU2, '#0ea5e9', 'Bobina Tensión Cofímetro U2');
  }

  for (const { sample, isNeu, doorPts, panelPts } of parsedNets) {
    if (!sample) continue;
    const { pot, spec } = sample, col = pot === 'SHORT_CIRCUIT' ? POT_COLORS.SHORT_CIRCUIT : isNeu ? POT_COLORS.N : CTRL_PALETTE[ctrlColorIdx++ % CTRL_PALETTE.length];
    const en = Boolean(pot && pot !== 'FLOATING'), gaugeTag = `[${spec.sectionMm2}mm² Ø${spec.diameterMm}mm]`;
    for (let k = 0; k < doorPts.length - 1; k++) {
      const { poly, a, b } = routeDoorBridge(doorPts[k].pt, doorPts[k + 1].pt, spec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
      deferred.push({ id: `pw-${wNum}`, polys: [poly], color: col, energized: en, isPower: false, sectionMm2: spec.sectionMm2, diameterMm: spec.diameterMm, strokePx: spec.strokePx, label: `${wNum} ${gaugeTag}: ${a.label} → ${b.label} (Puente Tapa)`, from: a, to: b });
    }
    for (let k = 0; k < panelPts.length - 1; k++) {
      const { poly, a, b } = routePanelToPanel(panelPts[k].pt, panelPts[k + 1].pt, spec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
      deferred.push({ id: `pw-${wNum}`, polys: [poly], color: col, energized: en, isPower: false, sectionMm2: spec.sectionMm2, diameterMm: spec.diameterMm, strokePx: spec.strokePx, label: `${wNum} ${gaugeTag}: ${a.label} → ${b.label} (Guirnalda Gabinete)`, from: a, to: b });
    }
    if (doorPts.length > 0 && (panelPts.length > 0 || isNeu)) {
      const dAnchor = doorPts[0].pt, pAnchor = panelPts[panelPts.length - 1]?.pt ?? { x: dAnchor.termX ?? geo.xInner + 120, y: dAnchor.termYTop ?? 300, side: 'top', row: dAnchor.termRow ?? Math.max(0, lastRow - 1), label: dAnchor.termTag || 'X2:N', zone: 'panel' };
      const { polys, pPt, dPt, via, tTag } = routePanelToDoorViaX2(pAnchor, dAnchor, spec), wNum = `W${String(wireSeq++).padStart(3, '0')}`;
      deferred.push({ id: `pw-${wNum}`, polys, color: col, energized: en, isPower: false, sectionMm2: spec.sectionMm2, diameterMm: spec.diameterMm, strokePx: spec.strokePx, label: `${wNum} ${gaugeTag}: ${pPt.label} → [Bornera ${tTag}] → ${dPt.label}`, from: pPt, to: dPt, via });
    }
  }

  netlist.wires.forEach((w, i) => {
    const spec = specs[i], nA = geo.nodeMap.get(w.fromNode), nB = geo.nodeMap.get(w.toNode);
    const isCoupledKmF = (nA?.category.includes('contactor') && nB?.category === 'thermal_relay') || (nA?.category === 'thermal_relay' && nB?.category.includes('contactor'));
    if (!spec.isPower || isCoupledKmF) return;
    const rawA = pinPoint(geo, w.fromNode, w.fromPin), rawB = pinPoint(geo, w.toNode, w.toPin);
    if (!rawA || !rawB) return;
    const pot = wirePotentials[i], isPe = w.fromPin === 'PE' || w.toPin === 'PE', col = powerWireColor(pot, isPe, w.fromPin), wNum = `W${String(wireSeq++).padStart(3, '0')}`, gaugeTag = `[${spec.sectionMm2}mm² Ø${spec.diameterMm}mm]`;
    if (rawA.zone === 'field' || rawB.zone === 'field') {
      const pRaw = rawA.zone === 'panel' ? rawA : rawB, fRaw = rawA.zone === 'field' ? rawA : rawB, tx = fRaw.termX ?? (geo.xInner + 20), tTopY = fRaw.termYTop ?? (geo.rails[lastRow]?.y ?? 400) - 14, tBotY = fRaw.termYBot ?? (geo.rails[lastRow]?.y ?? 400) + 14, tRow = fRaw.termRow ?? Math.max(0, lastRow - 1), tTag = fRaw.termTag || 'X1', topTerm: PinPoint = { x: tx, y: tTopY, side: 'top', row: tRow, label: tTag, zone: 'panel' };
      const pRoute = routePanelToPanel(pRaw, topTerm, spec), fPt = dropPin(fRaw, tx, spec), botY = laneY(geo.hDucts[lastRow], tx, fPt.x, spec);
      deferred.push({ id: `pw-${wNum}`, polys: [pRoute.poly, [{ x: tx, y: tBotY }, { x: tx, y: botY }, { x: fPt.x, y: botY }, fPt]], color: col, energized: Boolean(pot && pot !== 'FLOATING'), isPower: true, sectionMm2: spec.sectionMm2, diameterMm: spec.diameterMm, strokePx: spec.strokePx, label: `${wNum} ${gaugeTag}: ${pRoute.a.label} → [${tTag}] → ${fPt.label}`, from: pRoute.a, to: fPt, via: { x: tx, yTop: tTopY, yBot: tBotY, tag: tTag } });
    } else {
      const { poly, a, b } = routePanelToPanel(rawA, rawB, spec);
      deferred.push({ id: `pw-${wNum}`, polys: [poly], color: col, energized: Boolean(pot && pot !== 'FLOATING'), isPower: true, sectionMm2: spec.sectionMm2, diameterMm: spec.diameterMm, strokePx: spec.strokePx, label: `${wNum} ${gaugeTag}: ${a.label} → ${b.label}`, from: a, to: b });
    }
  });

  alloc.finalize();
  const wires: RoutedWire[] = deferred.map(({ polys, ...rest }) => ({ ...rest, d: polys.map((p) => fmtDeferredPts(p)).join(' ') }));
  const ductStats: DuctFillStat[] = [
    ...geo.hDucts.filter((d) => d.enabled).map((d) => alloc.getDuctFillStat(`H${d.row}`, `Canal H${d.row + 1}`, d.widthMm)),
    ...geo.vDucts.filter((v) => v.enabled).map((v) => alloc.getDuctFillStat(`V_${v.side}`, v.side === 'left' ? 'Vertical Izq (Fuerza)' : 'Vertical Der (Mando)', v.widthMm)),
  ];
  return { wires, ductStats };
}

export const routePanelWires = (geo: PanelGeometry, netlist: Netlist, wirePotentials: Record<number, ElectricalPotential>): RoutedWire[] =>
  routePanelWiresWithStats(geo, netlist, wirePotentials).wires;
