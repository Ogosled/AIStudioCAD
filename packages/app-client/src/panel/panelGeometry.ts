import type { Netlist, PanelLayout, Component } from '@cad/shared-schemas';
import { computeConductorSizing } from '@cad/simulation-engine';
import {
  buildDoorWiringMap, FIXED_MM_TO_PX, TRAFO_SPECS,
  type ControlSupplyMode, type DuctConfig, type DoorWiringMap,
} from './panelDoorMap';

export type { ControlSupplyMode, DuctConfig, DoorWiringMap };
export { FIXED_MM_TO_PX, TRAFO_SPECS };

export const STD_DUCT_SIZES = [25, 40, 60, 80, 100];
export const DEFAULT_DUCT: DuctConfig = {
  mode: 'auto', hWidthMm: 40, vWidthMm: 40, top: true, between: true, bottom: true, left: true, right: true,
  controlSupply: 'direct_230v', digitalMultimeter: true,
  analogAmmeter: false, analogVoltmeter: false, analogFreqmeter: false, analogCosPhi: false,
  ammeterPhase: 'L1', voltmeterMode: 'L1-L2',
};

export interface HDuct { row: number; y: number; h: number; widthMm: number; x1: number; x2: number; enabled: boolean }
export interface VDuct { side: 'left' | 'right'; x: number; w: number; widthMm: number; y1: number; y2: number; enabled: boolean }
export interface DevicePinBadge { label: string; x: number; y: number; side: 'top' | 'bottom' }
export interface PlacedDevice {
  id: string; tag: string; category: string; railId: number; row: number;
  x: number; y: number; w: number; h: number; widthMm: number; heightMm: number;
  loss: number; slots: string[]; coilLabel?: string; hasCoupledThermal?: boolean; overflowsRail?: boolean;
}
export interface PinPoint {
  x: number; y: number; side: 'top' | 'bottom'; row: number; label: string;
  zone?: 'panel' | 'door' | 'field'; rowKind?: 'pilot' | 'button' | 'meter' | 'motor';
  termX?: number; termYTop?: number; termYBot?: number; termRow?: number; termTag?: string;
}
export interface PanelGeometry {
  width: number; height: number; margin: number; mmToPx: number; xInner: number; xInnerRight: number;
  plate: { x: number; y: number; w: number; h: number; cabWidthMm: number; cabHeightMm: number; cabDepthMm: number };
  hDucts: HDuct[]; vDucts: VDuct[]; rails: { railId: number; y: number; name: string; freeSpacePercent: number }[];
  devices: PlacedDevice[]; devByTag: Map<string, PlacedDevice>; nodeMap: Map<string, Component>;
  supplyPins: { id: string; label: string; x: number; y: number }[]; netTermMap: Map<string, string>;
  duct: DuctConfig; door: { x: number; y: number; width: number; height: number }; doorMap: DoorWiringMap;
  totalWidth: number; hasPhysicalOverflow: boolean;
}

export function pairKey(pin: string, cat?: string, coupledKm = false): string {
  if (cat === 'plc_module') {
    const plcTop: Record<string, string> = { L1: 'p1', N: 'p2', I1: 'p3', I2: 'p4', I3: 'p5', I4: 'p6', I5: 'p7', I6: 'p8', I7: 'p8', I8: 'p8' };
    const plcBot: Record<string, string> = { 'Q1.1': 'p1', 'Q1.2': 'p2', 'Q2.1': 'p3', 'Q2.2': 'p4', 'Q3.1': 'p5', 'Q3.2': 'p6', 'Q4.1': 'p7', 'Q4.2': 'p8' };
    return plcTop[pin] || plcBot[pin] || 'p1';
  }
  if (cat === 'thermal_relay' && ['95', '96', '97', '98'].includes(pin)) return `s${pin}`;
  if (['95', '96', '97', '98'].includes(pin)) return `s${pin}`;
  if (coupledKm && ['13', '14', '21', '22', 'A1', 'A2'].includes(pin)) return `s${pin}`;
  if (pin === 'A1' || pin === 'A2') return 'aCoil';
  if (/^\d+$/.test(pin)) { const n = Number(pin); return n <= 8 ? `p${Math.ceil(n / 2)}` : `a${n % 2 === 0 ? n - 1 : n}`; }
  const map: Record<string, string> = {
    L1: 'p1', L2: 'p2', L3: 'p3', N: 'p2', U1: 'p1', V1: 'p2', W1: 'p3', U2: 'p1', V2: 'p2', W2: 'p3',
    H1: 'p1', H2: 'p2', DC_POS: 'p1', DC_NEG: 'p2', X1: 'p1', X2: 'p2', PE: 'pe',
    P1: 'p1', P2: 'p1', S1: 's1', S2: 's2', S1_1: 's1', S1_2: 's2', S1_3: 's3',
  };
  return map[pin] || `k${pin}`;
}

export function pinSide(pin: string, cat?: string, coupledKm = false): 'top' | 'bottom' {
  if (cat === 'plc_module') return pin.startsWith('Q') ? 'bottom' : 'top';
  if (cat === 'thermal_relay') return ['1', '3', '5'].includes(pin) ? 'top' : 'bottom';
  if (cat === 'control_transformer') return ['H1', 'H2', '1', '3'].includes(pin) ? 'top' : 'bottom';
  if (cat === 'panel_meter') return pin.startsWith('S1') || pin === 'P1' ? 'top' : 'bottom';
  if (coupledKm && ['13', '14', '21', '22', 'A1', 'A2'].includes(pin)) return 'top';
  if (['A1', '1', '3', '5', '7', '13', '21', '31', '43', '55', '67', 'L1', 'L2', 'L3', 'N', 'X1', 'H1', 'H2', 'P1'].includes(pin)) return 'top';
  if (['A2', '2', '4', '6', '8', '14', '22', '32', '44', '56', '68', '95', '96', '97', '98', 'X2', 'PE', 'P2', 'S2'].includes(pin)) return 'bottom';
  return /^\d+$/.test(pin) && Number(pin) % 2 === 0 ? 'bottom' : 'top';
}

function polesOf(cat: string, widthMm: number): number {
  if (cat.includes('terminal')) return 1;
  if (cat === 'plc_module') return 8;
  if (cat === 'thermal_relay') return 7;
  if (cat === 'panel_meter') return 4;
  if (cat.startsWith('timer') || cat === 'auxiliary_relay' || cat === 'phase_failure_relay') return 0;
  if (cat.startsWith('mcb_') || cat.startsWith('rcd_') || cat === 'breaker') return Math.max(2, cat.endsWith('_4p') ? 4 : cat.endsWith('_3p') ? 3 : 2);
  if (cat === 'power_source_dc' || cat === 'power_supply_dc' || cat === 'control_transformer') return 2;
  return cat.endsWith('_4p') ? 4 : widthMm <= 20 ? 1 : widthMm <= 38 ? 2 : widthMm >= 70 ? 4 : 3;
}

export function getDevicePinBadges(dev: PlacedDevice): DevicePinBadge[] {
  const cat = dev.category, out: DevicePinBadge[] = [];
  if (cat.includes('terminal')) {
    const short = dev.tag.replace('X1:', '').replace('PE_M1', 'PE');
    return [{ label: short, x: dev.x + dev.w / 2, y: dev.y + 3.5, side: 'top' }, { label: short, x: dev.x + dev.w / 2, y: dev.y + dev.h - 3.5, side: 'bottom' }];
  }
  if (cat === 'plc_module') {
    const tops = ['L1', 'N', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6'];
    const bots = ['Q1', 'Q1', 'Q2', 'Q2', 'Q3', 'Q3', 'Q4', 'Q4'];
    return Array.from({ length: 8 }, (_, idx) => {
      const cx = dev.x + (dev.w * (idx + 0.5)) / 8;
      return [
        { label: tops[idx], x: cx, y: dev.y + 3.5, side: 'top' as const },
        { label: bots[idx], x: cx, y: dev.y + dev.h - 3.5, side: 'bottom' as const },
      ];
    }).flat();
  }
  const slotLabels: Record<string, [string?, string?]> = cat === 'thermal_relay'
    ? { p1: ['1', '2'], p2: ['3', '4'], p3: ['5', '6'], s95: [undefined, '95'], s96: [undefined, '96'], s97: [undefined, '97'], s98: [undefined, '98'] }
    : cat === 'control_transformer' ? { p1: ['H1', 'X1'], p2: ['H2', 'X2'] }
    : cat === 'panel_meter' ? { s1: ['S1₁', undefined], s2: ['S1₂', 'S2'], s3: ['S1₃', undefined], p1: ['P1', 'P2'] }
    : (cat.startsWith('mcb_') || cat === 'breaker') && dev.slots.length === 2 ? { p1: ['1L', '2L'], p2: ['3N', '4N'] }
    : { p1: ['1', '2'], p2: ['3', '4'], p3: ['5', '6'], p4: ['7', '8'], a13: ['13', '14'], a21: ['21', '22'], a31: ['31', '32'], a43: ['43', '44'], a55: ['55', '56'], a67: ['67', '68'], aCoil: ['A1', 'A2'], s13: ['13', undefined], s14: ['14', undefined], s21: ['21', undefined], s22: ['22', undefined], sA1: ['A1', undefined], sA2: ['A2', undefined] };
  dev.slots.forEach((sk, idx) => {
    const cx = dev.x + (dev.w * (idx + 0.5)) / dev.slots.length, [tLbl, bLbl] = slotLabels[sk] || [sk.replace(/^[ask]/, '').toUpperCase(), undefined];
    if (tLbl && !(cat === 'thermal_relay' && ['1', '3', '5'].includes(tLbl))) out.push({ label: tLbl, x: cx, y: dev.y + 3.5, side: 'top' });
    if (bLbl && !(dev.hasCoupledThermal && ['2', '4', '6'].includes(bLbl))) out.push({ label: bLbl, x: cx, y: dev.y + dev.h - 3.5, side: 'bottom' });
  });
  return out;
}

export function computeAutoDuct(netlist: Netlist, railsCount: number, base?: Partial<DuctConfig>): DuctConfig {
  const nodeMap = new Map(netlist.nodes.map((n) => [n.id, n]));
  const totalLinearMm = netlist.wires.reduce((s, w) => s + computeConductorSizing(w, nodeMap, netlist.nodes).outerDiameterMm + 0.5, 0);
  const hasCtrl = netlist.wires.some((w) => !computeConductorSizing(w, nodeMap, netlist.nodes).isPower);
  const pick = (reqMm: number) => STD_DUCT_SIZES.find((s) => (s - 6) * 0.85 >= reqMm) || 80;
  return {
    ...DEFAULT_DUCT,
    ...base,
    mode: 'auto',
    hWidthMm: pick((totalLinearMm * 1.1) / Math.max(2, railsCount + 1)),
    vWidthMm: pick(totalLinearMm * 0.48),
    top: true, between: true, bottom: true, left: true, right: hasCtrl || Boolean(base?.analogAmmeter || base?.analogVoltmeter),
  };
}

function resolveEnd(geo: PanelGeometry, nodeId: string, pin: string) {
  const node = geo.nodeMap.get(nodeId), dev = node ? geo.devByTag.get(node.linkedTag || node.tag) : undefined;
  return dev && !dev.category.includes('terminal') ? { dev, key: pairKey(pin, dev.category, Boolean(dev.hasCoupledThermal)), side: pinSide(pin, dev.category, Boolean(dev.hasCoupledThermal)) } : null;
}

export function pinPoint(geo: PanelGeometry, nodeId: string, pin: string): PinPoint | null {
  const node = geo.nodeMap.get(nodeId);
  const isMainAc = node?.category === 'power_source_ac' && node.symbolId !== 'power-line-l' && node.symbolId !== 'power-line-n';
  const sp = geo.supplyPins.find((s) => s.id === `${nodeId}:${pin}` || ((nodeId === 'src' || isMainAc) && s.label === pin));
  if (sp) return { x: sp.x, y: sp.y, side: 'top', row: 0, label: `Red:${sp.label}`, zone: 'panel' };
  const dTerm = geo.doorMap.terminals.get(`${nodeId}:${pin}`);
  if (dTerm) {
    const tTag = dTerm.zone === 'field' ? (pin === 'PE' ? `PE_${dTerm.tag}` : `X1:${pin}`) : (geo.netTermMap.get(`${nodeId}:${pin}`) || (pin === 'X2' ? 'X2:N' : `X2:${dTerm.tag}`)), tDev = geo.devByTag.get(tTag);
    return { x: dTerm.x, y: dTerm.y, side: dTerm.side, row: geo.hDucts.length - 1, label: dTerm.label, zone: dTerm.zone, rowKind: dTerm.rowKind, termX: tDev ? tDev.x + tDev.w / 2 : undefined, termYTop: tDev ? tDev.y + 3.5 : undefined, termYBot: tDev ? tDev.y + tDev.h - 3.5 : undefined, termRow: tDev ? tDev.row : geo.hDucts.length - 2, termTag: tDev?.tag };
  }
  if (!node) return null;
  if (node.symbolId === 'power-line-l') {
    const t1 = geo.devByTag.get('T1'), q1 = geo.devByTag.get('Q1'), spL1 = geo.supplyPins.find((s) => s.label === 'L1');
    if (t1) return { x: t1.x + t1.w * 0.25, y: t1.y + t1.h - 4, side: 'bottom', row: t1.row + 1, label: 'T1:X1', zone: 'panel' };
    if (q1) return { x: q1.x + (q1.w * 0.5) / q1.slots.length, y: q1.y + 4, side: 'top', row: q1.row, label: 'Q1:1', zone: 'panel' };
    if (spL1) return { x: spL1.x, y: spL1.y, side: 'top', row: 0, label: 'Red:L1', zone: 'panel' };
  }
  if (node.symbolId === 'power-line-n' || (node.category === 'power_source_ac' && pin === 'N' && node.tag === 'N')) {
    const q2 = geo.devByTag.get('Q2') || Array.from(geo.devByTag.values()).find((d) => d.category.startsWith('mcb_')), x2n = geo.devByTag.get('X2:N'), spN = geo.supplyPins.find((s) => s.label === 'N');
    if (q2 && q2.slots.length >= 2) return { x: q2.x + q2.w * 0.75, y: q2.y + q2.h - 4, side: 'bottom', row: q2.row + 1, label: `${q2.tag}:4N`, zone: 'panel' };
    if (x2n) return { x: x2n.x + x2n.w / 2, y: x2n.y + 4, side: 'top', row: x2n.row, label: 'X2:N', zone: 'panel', termX: x2n.x + x2n.w / 2, termYTop: x2n.y + 4, termYBot: x2n.y + x2n.h - 4, termRow: x2n.row, termTag: 'X2:N' };
    if (spN) return { x: spN.x, y: spN.y, side: 'top', row: 0, label: 'Red:N', zone: 'panel' };
  }
  const r = resolveEnd(geo, nodeId, pin);
  if (!r) return null;
  const idx = Math.max(0, r.dev.slots.indexOf(r.key)), x = r.dev.x + (r.dev.w * (idx + 0.5)) / Math.max(1, r.dev.slots.length), top = r.side === 'top';
  return { x, y: top ? r.dev.y + 3.5 : r.dev.y + r.dev.h - 3.5, side: r.side, row: top ? r.dev.row : r.dev.row + 1, label: `${r.dev.tag}:${pin}`, zone: 'panel' };
}

function getRealDeviceSizeMm(cat: string, mcWidthMm: number | undefined, cfg: DuctConfig): { wMm: number; hMm: number } {
  if (cat === 'control_transformer') {
    const spec = cfg.controlSupply !== 'direct_230v' ? TRAFO_SPECS[cfg.controlSupply] : TRAFO_SPECS.trafo_24v;
    return { wMm: spec.widthMm, hMm: spec.heightMm };
  }
  if (cat === 'motor_breaker_qm') return { wMm: 45, hMm: 89 };
  if (cat === 'mcb_1p') return { wMm: 18, hMm: 85 };
  if (cat === 'mcb_2p' || cat === 'rcd_2p') return { wMm: 36, hMm: 85 };
  if (cat === 'mcb_3p') return { wMm: 54, hMm: 85 };
  if (cat === 'mcb_4p' || cat === 'rcd_4p') return { wMm: 72, hMm: 85 };
  if (cat.includes('contactor')) return { wMm: Math.max(45, mcWidthMm || 45), hMm: 85 };
  if (cat === 'thermal_relay') return { wMm: 45, hMm: 68 };
  if (cat === 'panel_meter') return { wMm: Math.max(45, mcWidthMm || 105), hMm: 78 };
  if (cat === 'power_source_dc' || cat === 'power_supply_dc') return { wMm: 60, hMm: 115 };
  if (cat === 'plc_module') return { wMm: Math.max(72, mcWidthMm || 72), hMm: 90 };
  if (cat.startsWith('timer') || cat === 'auxiliary_relay' || cat === 'phase_failure_relay') return { wMm: 22.5, hMm: 85 };
  return { wMm: Math.max(24, mcWidthMm || 36), hMm: 85 };
}

/** Construye la geometría física a escala invariante (FIXED_MM_TO_PX = 0.62 px/mm) sin deformar aparamenta ni gabinete. */
export function buildPanelGeometry(layout: PanelLayout, netlist: Netlist, cfg: DuctConfig): PanelGeometry {
  const s = FIXED_MM_TO_PX;
  const cabW = layout.cabinetWidthMm || 450, cabH = layout.cabinetHeightMm || 600, cabD = layout.cabinetDepthMm || 200;
  const plateW = Math.round(cabW * s), plateH = Math.round(cabH * s);
  const plateX = 36, plateY = 34;

  const vd = Math.max(12, Math.round(cfg.vWidthMm * s));
  const hd = Math.max(12, Math.round(cfg.hWidthMm * s));
  const xInner = plateX + (cfg.left ? vd + 6 : 12);
  const xInnerRight = plateX + plateW - (cfg.right ? vd + 6 : 12);

  const activeRails = layout.dinRails.filter((r, i) => r.mountedComponents.some((m) => !(m.category || '').includes('terminal')) || i === 0 || i === layout.dinRails.length - 1);
  const railsCount = Math.max(1, activeRails.length);
  const topY = plateY + 12, botY = plateY + plateH - 22 - (cfg.bottom ? hd : 0), stepY = (botY - topY) / railsCount;
  const hDucts: HDuct[] = Array.from({ length: railsCount + 1 }, (_, r) => ({
    row: r, y: Math.round(topY + r * stepY), h: hd, widthMm: cfg.hWidthMm, x1: plateX + 4, x2: plateX + plateW - 4,
    enabled: r === 0 ? cfg.top : r === railsCount ? cfg.bottom : cfg.between,
  }));
  const vDucts: VDuct[] = [
    { side: 'left', x: plateX + 4, w: vd, widthMm: cfg.vWidthMm, y1: plateY + 8, y2: plateY + plateH - 8, enabled: cfg.left },
    { side: 'right', x: plateX + plateW - 4 - vd, w: vd, widthMm: cfg.vWidthMm, y1: plateY + 8, y2: plateY + plateH - 8, enabled: cfg.right },
  ];
  const rails = activeRails.map((r, idx) => ({
    railId: idx + 1, y: Math.round(hDucts[idx].y + (hDucts[idx].enabled ? hd : 4) + (stepY - (hDucts[idx].enabled ? hd : 4)) / 2),
    name: r.name || `Riel DIN ${idx + 1}`, freeSpacePercent: r.freeSpacePercent,
  }));

  const devices: PlacedDevice[] = [];
  let hasPhysicalOverflow = false;
  const trafoSpec = cfg.controlSupply !== 'direct_230v' ? TRAFO_SPECS[cfg.controlSupply] : undefined;
  const coilLbl = cfg.controlSupply === 'direct_230v' ? '230V~ (L+N)' : trafoSpec!.titleLabel;
  const gapPx = Math.round(8 * s); // 8mm separación física entre módulos

  activeRails.forEach((rail, ri) => {
    let currX = xInner + Math.round(8 * s);
    let expectedMm = cfg.left ? 50 : 15;
    const centerY = rails[ri]?.y || plateY + 70;
    const nonTerm = rail.mountedComponents
      .filter((m) => !(m.category || '').includes('terminal'))
      .sort((a, b) => ((a.category || '') === 'thermal_relay' ? 1 : 0) - ((b.category || '') === 'thermal_relay' ? 1 : 0));
    const hasThermal = nonTerm.some((m) => (m.category || '') === 'thermal_relay');
    let lastKmX = currX;

    for (const mc of nonTerm) {
      const cat = mc.category || 'mcb_3p';
      const isCoupledKm = cat.includes('contactor') && hasThermal && !devices.some((d) => d.category.includes('contactor') && d.row === ri);
      const { wMm, hMm } = getRealDeviceSizeMm(cat, mc.widthMm, cfg);
      const w = Math.max(8, Math.round(wMm * s)), h = Math.max(16, Math.round(hMm * s));
      const rawOff = mc.xOffsetMm ?? expectedMm;
      const deltaMm = cat === 'thermal_relay' ? 0 : rawOff - expectedMm;
      let x = currX + Math.round(deltaMm * s);
      let y = centerY - h / 2;

      if (cat === 'thermal_relay') {
        const parentKm = devices.find((d) => d.category.includes('contactor') && d.row === ri);
        if (parentKm) { x = parentKm.x; y = parentKm.y + parentKm.h; } else { currX += w + gapPx; expectedMm += wMm + 6; }
      } else if (isCoupledKm) {
        y = centerY - Math.round((85 * s) * 0.72);
        lastKmX = x;
        currX += w + gapPx;
        expectedMm += wMm + 6;
      } else {
        currX += w + gapPx;
        expectedMm += wMm + 6;
      }
      void lastKmX;

      const overflows = x + w > xInnerRight - 2 || (rail.mountedComponents.length > 0 && h > stepY + 12);
      if (overflows) hasPhysicalOverflow = true;
      const initSlots = cat === 'thermal_relay' ? ['p1', 'p2', 'p3', 's95', 's96', 's97', 's98'] : Array.from({ length: polesOf(cat, wMm) }, (_, i) => `p${i + 1}`);
      devices.push({
        id: mc.componentId, tag: mc.tag || mc.componentId, category: cat, railId: ri + 1, row: ri,
        x, y, w, h, widthMm: wMm, heightMm: hMm, loss: mc.powerLossW || 1, slots: initSlots,
        coilLabel: cat.includes('contactor') ? coilLbl : cat === 'control_transformer' ? (trafoSpec?.titleLabel || '400/24V~ 160VA') : undefined,
        hasCoupledThermal: isCoupledKm, overflowsRail: overflows,
      });
    }

    // Añadir Trafo T1 a escala real cuando se selecciona alimentación por transformador
    if (ri === 0 && trafoSpec && !devices.some((d) => d.category === 'control_transformer')) {
      const tw = Math.round(trafoSpec.widthMm * s), th = Math.round(trafoSpec.heightMm * s);
      const overflows = currX + tw > xInnerRight - 2;
      if (overflows) hasPhysicalOverflow = true;
      devices.push({
        id: 'trafo_t1', tag: 'T1', category: 'control_transformer', railId: 1, row: 0,
        x: currX, y: centerY - th / 2, w: tw, h: th, widthMm: trafoSpec.widthMm, heightMm: trafoSpec.heightMm,
        loss: Number((trafoSpec.va * 0.045).toFixed(1)), slots: ['p1', 'p2'], coilLabel: trafoSpec.titleLabel, overflowsRail: overflows,
      });
      currX += tw + gapPx;
    }

    // Añadir Bloque TI Trifásico (TA1..3) sobre Riel 1 si Amperímetro o Cofímetro están activos
    const needTi = (cfg.analogAmmeter || cfg.analogCosPhi) && !devices.some((d) => d.category === 'panel_meter');
    if (ri === 0 && needTi) {
      const tiW = Math.round(105 * s), tiH = Math.round(78 * s);
      const overflows = currX + tiW > xInnerRight - 2;
      if (overflows) hasPhysicalOverflow = true;
      devices.push({
        id: 'ti_ta1', tag: 'TA1..3', category: 'panel_meter', railId: 1, row: 0,
        x: currX, y: centerY - tiH / 2, w: tiW, h: tiH, widthMm: 105, heightMm: 78,
        loss: 1.8, slots: ['s1', 's2', 's3'], coilLabel: 'TI 25/5A Cl.1', overflowsRail: overflows,
      });
      currX += tiW + gapPx;
    }
  });

  const peBarY = plateY + plateH - 18;
  const doorRect = { x: plateX + plateW + 68, y: plateY, width: plateW, height: plateH };
  const doorMap = buildDoorWiringMap(netlist, layout.doorComponents || [], cfg, doorRect, { plateX, plateW, plateH, peBarY, peBarRightX: xInnerRight });
  if (doorMap.overflowsDoor) hasPhysicalOverflow = true;

  // Construcción de borneras X1 / X2 / PE a escala fija (8 mm = 5 px cada bornera)
  const devByTag = new Map(devices.map((d) => [d.tag, d])), netTermMap = new Map<string, string>();
  const lastRailIdx = railsCount - 1, lastRailY = rails[lastRailIdx]?.y || (plateY + plateH - 50);
  const termW = Math.max(6, Math.round(8 * s)), termH = Math.round(48 * s), termStep = termW + 1.5;
  let termX1 = xInner + 8, termX2 = Math.max(xInner + 110, Math.round(xInner + (xInnerRight - xInner) * 0.44)), x2Counter = 1;
  const addTerm = (tag: string, isX1: boolean) => {
    if (devByTag.has(tag)) return;
    const x = isX1 ? termX1 : termX2;
    if (isX1) termX1 += termStep; else termX2 += termStep;
    const d: PlacedDevice = {
      id: `term_${tag}`, tag, category: tag.startsWith('PE') ? 'pe_terminal' : isX1 ? 'terminal_block_power' : 'terminal_block_control',
      railId: railsCount, row: lastRailIdx, x, y: lastRailY - termH / 2, w: termW, h: termH, widthMm: 8, heightMm: 48,
      loss: 0.1, slots: ['t'], overflowsRail: x + termW > xInnerRight,
    };
    devices.push(d); devByTag.set(tag, d);
  };

  const parent = new Map<string, string>(), find = (k: string): string => { if (!parent.has(k)) parent.set(k, k); const p = parent.get(k)!; if (p !== k) parent.set(k, find(p)); return parent.get(k)!; };
  for (const w of netlist.wires) parent.set(find(`${w.fromNode}:${w.fromPin}`), find(`${w.toNode}:${w.toPin}`));
  const nets = new Map<string, string[]>();
  for (const k of parent.keys()) { const r = find(k); nets.set(r, [...(nets.get(r) || []), k]); }

  for (const members of nets.values()) {
    const ext = members.map((k) => doorMap.terminals.get(k)).filter(Boolean);
    if (!members.some((k) => !doorMap.terminals.has(k)) || ext.length === 0) continue;
    if (ext.some((e) => e!.zone === 'field')) {
      for (const e of ext.filter((x) => x!.zone === 'field')) { const tTag = e!.pin === 'PE' ? `PE_${e!.tag}` : `X1:${e!.pin}`; addTerm(tTag, true); netTermMap.set(e!.key, tTag); }
    } else {
      const tTag = members.some((m) => m.endsWith(':N') || m.endsWith(':X2') || m.endsWith(':A2')) ? 'X2:N' : `X2:${x2Counter++}`;
      addTerm(tTag, false); for (const m of members) netTermMap.set(m, tTag);
    }
  }
  // Borneras X2 para instrumentación analógica cuando esté activa
  if (cfg.analogAmmeter || cfg.analogCosPhi) ['X2:I1', 'X2:I2', 'X2:I3', 'X2:S2'].forEach((t) => addTerm(t, false));
  if (cfg.analogVoltmeter || cfg.analogFreqmeter || cfg.analogCosPhi) ['X2:VL1', 'X2:VL2', 'X2:VL3', 'X2:N'].forEach((t) => addTerm(t, false));

  const q1 = devByTag.get('Q1'), q2 = devByTag.get('Q2') || Array.from(devByTag.values()).find((d) => d.category.startsWith('mcb_'));
  const supplyPins = [
    { id: 'src:L1', label: 'L1', x: q1 ? q1.x + q1.w * (0.5 / Math.max(2, q1.slots.length)) : xInner + 14, y: plateY + 4 },
    { id: 'src:L2', label: 'L2', x: q1 ? q1.x + q1.w * (1.5 / 3) : xInner + 24, y: plateY + 4 },
    { id: 'src:L3', label: 'L3', x: q1 ? q1.x + q1.w * (2.5 / 3) : xInner + 34, y: plateY + 4 },
    { id: 'src:N', label: 'N', x: q2 ? q2.x + q2.w * 0.75 : xInner + 56, y: plateY + 4 },
    { id: 'src:PE', label: 'PE', x: xInner + 6, y: plateY + 4 },
  ];

  const totalWidth = Math.max(1400, doorRect.x + doorRect.width + 40);
  const totalHeight = Math.max(920, doorMap.motorBox.y + doorMap.motorBox.h + 24);
  const geo: PanelGeometry = {
    width: plateX + plateW + 24, height: totalHeight, margin: 20, plate: { x: plateX, y: plateY, w: plateW, h: plateH, cabWidthMm: cabW, cabHeightMm: cabH, cabDepthMm: cabD },
    mmToPx: s, xInner, xInnerRight, hDucts, vDucts, rails, devices, devByTag, nodeMap: new Map(netlist.nodes.map((n) => [n.id, n])),
    supplyPins, netTermMap, duct: cfg, door: doorRect, doorMap, totalWidth, hasPhysicalOverflow,
  };
  for (const w of netlist.wires) for (const [nid, pin] of [[w.fromNode, w.fromPin], [w.toNode, w.toPin]] as const) { const r = resolveEnd(geo, nid, pin); if (r && !r.dev.slots.includes(r.key)) r.dev.slots.push(r.key); }
  for (const d of devices) if (d.slots.length === 0) d.slots.push('p1');
  return geo;
}
