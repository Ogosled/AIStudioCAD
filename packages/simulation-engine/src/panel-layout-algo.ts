import type { Component, Wire, PanelConfig, ThermalZone } from '@cad/shared-schemas';

export const STANDARD_ENCLOSURES = [
  { w: 350, h: 450, d: 200, rails: 3, label: 'Compacto 350x450' },
  { w: 450, h: 600, d: 200, rails: 3, label: 'Compacto 450x600' },
  { w: 400, h: 700, d: 200, rails: 4, label: 'Vertical 400x700' },
  { w: 600, h: 800, d: 250, rails: 4, label: 'Estándar 600x800' },
  { w: 850, h: 550, d: 250, rails: 3, label: 'Horizontal 850x550' },
  { w: 800, h: 1000, d: 300, rails: 4, label: 'Industrial 800x1000' },
  { w: 1000, h: 1200, d: 300, rails: 5, label: 'Gran Porte 1000x1200' },
];

const POWER_PIN_SET = new Set(['1', '2', '3', '4', '5', '6', '7', '8', 'U1', 'V1', 'W1', 'U2', 'V2', 'W2', 'Z1', 'Z2', 'E1', 'E2', 'L1', 'L2', 'L3', 'DC_POS', 'DC_NEG', 'PE']);
const CTRL_PIN_SET = new Set(['13', '14', '21', '22', '31', '32', '43', '44', '55', '56', '67', '68', '95', '96', '97', '98', 'X1', 'X2']);

/** Determina si un borne/aparato pertenece al circuito de comando (pulsadores, pilotos, Q2, bobinas, contactos aux). */
export function isControlEndpoint(node: Component | undefined, pin: string): boolean {
  if (CTRL_PIN_SET.has(pin)) return true;
  if (!node) return false;
  if ((pin === 'A1' || pin === 'A2') && !node.category.startsWith('motor_')) return true;
  if (node.linkedTag || node.mountType === 'panel_door') return true;
  if (node.id === 'l_ctrl' || node.id === 'n_ctrl' || node.tag === 'Q2' || node.id === 'q2') return true;
  if (node.symbolId === 'power-line-l' || node.symbolId === 'power-line-n') return true;
  return (
    node.category.startsWith('pushbutton') || node.category === 'emergency_stop' ||
    node.category === 'selector_switch' || node.category === 'pilot_light' ||
    node.category.startsWith('timer') || node.category === 'auxiliary_relay' ||
    node.category === 'phase_failure_relay' || node.category === 'plc_module' ||
    node.category === 'control_transformer' ||
    (node.category === 'panel_meter' && !['P1', 'P2'].includes(pin))
  );
}

export function sectionToOuterDiameterMm(s: number): number {
  return s <= 0.75 ? 2.5 : s <= 1 ? 2.7 : s <= 1.5 ? 3.0 : s <= 2.5 ? 3.6 : s <= 4 ? 4.2 : s <= 6 ? 4.8 : s <= 10 ? 6.0 : 7.2;
}

/** Determina la sección real (mm²) y el diámetro físico exterior (mm) de un conductor según su función y corriente. */
export function computeConductorSizing(w: Wire, nodeMap: Map<string, Component>, allNodes: Component[]): { isPower: boolean; sectionMm2: number; outerDiameterMm: number } {
  const nFrom = nodeMap.get(w.fromNode), nTo = nodeMap.get(w.toNode);
  const isCtrl = isControlEndpoint(nFrom, w.fromPin) || isControlEndpoint(nTo, w.toPin);
  const isPower = !isCtrl && (POWER_PIN_SET.has(w.fromPin) || POWER_PIN_SET.has(w.toPin) || Boolean(nFrom?.category.startsWith('motor_') || nTo?.category.startsWith('motor_')));
  if (w.gaugeMm2 && w.gaugeMm2 > 0) return { isPower, sectionMm2: w.gaugeMm2, outerDiameterMm: sectionToOuterDiameterMm(w.gaugeMm2) };
  if (!isPower) {
    const isAux = nFrom?.category.startsWith('timer') || nTo?.category.startsWith('timer') || nFrom?.category === 'pilot_light' || nTo?.category === 'pilot_light';
    const sec = isAux ? 1.0 : 1.5;
    return { isPower: false, sectionMm2: sec, outerDiameterMm: sectionToOuterDiameterMm(sec) };
  }
  const motor = allNodes.find((n) => n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm');
  const motorCurrentA = Number(motor?.state?.['ratedCurrentA'] || motor?.state?.['nominalCurrentA'] || 9);
  const hasStarDelta = allNodes.some((n) => n.tag === 'KMY' || n.state?.['role'] === 'star');
  const isMainFeed = nFrom?.category === 'power_source_ac' || nTo?.category === 'power_source_ac' || nFrom?.tag === 'Q1' || nTo?.tag === 'Q1';

  let sec = 2.5;
  if (motorCurrentA > 32) sec = 10.0;
  else if (motorCurrentA > 20) sec = 6.0;
  else if (motorCurrentA > 12 || (hasStarDelta && isMainFeed)) sec = 4.0;
  return { isPower: true, sectionMm2: sec, outerDiameterMm: sectionToOuterDiameterMm(sec) };
}

/** Resuelve dimensiones físicas del gabinete (Ancho x Alto x Profundidad en mm) y cantidad óptima de rieles DIN. */
export function resolveCabinetAndRails(
  config: PanelConfig,
  dinComponents: Component[],
  wires: Wire[]
): { widthMm: number; heightMm: number; depthMm: number; railsCount: number; shapeLabel: string } {
  const presetMap: Record<string, { w: number; h: number; d: number; label: string }> = {
    compact_350x450: { w: 350, h: 450, d: 200, label: 'Compacto (350×450 mm)' },
    vertical_400x700: { w: 400, h: 700, d: 200, label: 'Torre Vertical (400×700 mm)' },
    standard_600x800: { w: 600, h: 800, d: 250, label: 'Estándar (600×800 mm)' },
    wide_850x550: { w: 850, h: 550, d: 250, label: 'Horizontal Ancho (850×550 mm)' },
    industrial_800x1000: { w: 800, h: 1000, d: 300, label: 'Industrial (800×1000 mm)' },
    modular_1000x1200: { w: 1000, h: 1200, d: 300, label: 'Gran Porte (1000×1200 mm)' },
  };

  const reserveRatio = Math.max(0.2, 1 - config.reserveFactorPercent / 100);
  // El relé térmico acoplado bajo KM1 no suma ancho horizontal sobre el riel DIN
  const totalDinWidth = dinComponents.reduce((s, c) => s + (c.category === 'thermal_relay' ? 0 : (c.dinWidthMm || 35) + 6), 0);
  const hasDedicatedControlRail = dinComponents.some((c) => c.thermalZone === 'control_logic' && !c.category.includes('terminal'));

  let widthMm = 450, heightMm = 600, depthMm = 200, shapeLabel = 'Auto-Optimizado';
  if (config.cabinetPreset !== 'auto' && config.cabinetPreset !== 'custom' && presetMap[config.cabinetPreset]) {
    const p = presetMap[config.cabinetPreset];
    widthMm = p.w; heightMm = p.h; depthMm = p.d; shapeLabel = p.label;
  } else if (config.cabinetPreset === 'custom') {
    widthMm = config.customWidthMm;
    heightMm = config.customHeightMm;
    depthMm = config.customDepthMm;
    const ratio = widthMm / heightMm;
    shapeLabel = ratio >= 1.35 ? `Personalizado Horizontal (${widthMm}×${heightMm} mm)` : ratio <= 0.68 ? `Personalizado Torre (${widthMm}×${heightMm} mm)` : `Personalizado (${widthMm}×${heightMm} mm)`;
  } else {
    const reqPerRail = (totalDinWidth / (hasDedicatedControlRail ? 3.2 : 2.5) + 80) / reserveRatio;
    const minH = hasDedicatedControlRail || wires.length > 35 ? 700 : 600;
    const autoBoxes = STANDARD_ENCLOSURES.filter((e) => e.h >= minH);
    const pick = autoBoxes.find((e) => e.w >= reqPerRail) || STANDARD_ENCLOSURES[3];
    widthMm = Math.max(400, pick.w);
    heightMm = Math.max(600, pick.h);
    depthMm = pick.d;
    shapeLabel = `Auto (${widthMm}×${heightMm} mm)`;
  }

  let railsCount: number;
  if (config.numberOfDinRails !== 'auto') {
    railsCount = Math.min(5, Math.max(1, config.numberOfDinRails));
  } else if (config.cabinetPreset === 'auto') {
    railsCount = heightMm >= 1100 && totalDinWidth > 450 ? 5 : 4;
  } else {
    const aspect = widthMm / heightMm;
    if (heightMm <= 360) railsCount = 2;
    else if (heightMm <= 580 || aspect >= 1.4) railsCount = 3;
    else if (heightMm >= 980 && totalDinWidth > 420) railsCount = 5;
    else railsCount = 4;
  }
  return { widthMm, heightMm, depthMm, railsCount, shapeLabel };
}

/**
 * Algoritmo de distribución inteligente de aparamenta en rieles DIN:
 * - Ordena Contactores (KM1) ANTES que el Relé Térmico (F1) para que F1 quede acoplado debajo de KM1.
 * - Agrupa por zonas funcionales e afinidad de interconexión.
 */
export function distributeDevicesToRails(
  dinComponents: Component[],
  railsCount: number,
  usableWidthMm: number,
  config: PanelConfig,
  _wires: Wire[]
): Record<number, Component[]> {
  const buckets: Record<number, Component[]> = {};
  for (let i = 1; i <= railsCount; i++) buckets[i] = [];

  const zonePriority: Record<ThermalZone, number> = {
    top_incoming: 1,
    protection: 1,
    power_switching: 2,
    control_logic: 3,
    bottom_terminals: 4,
  };

  const sorted = [...dinComponents].sort((a, b) => {
    const za = zonePriority[a.thermalZone || 'control_logic'] || 3;
    const zb = zonePriority[b.thermalZone || 'control_logic'] || 3;
    if (za !== zb) return za - zb;
    // En la zona de potencia, los Contactores (KM1) van SIEMPRE antes que el Relé Térmico (F1) para acoplamiento directo
    const isThermA = a.category === 'thermal_relay' ? 1 : 0;
    const isThermB = b.category === 'thermal_relay' ? 1 : 0;
    if (isThermA !== isThermB) return isThermA - isThermB;
    const isTermA = a.category.includes('terminal');
    const isTermB = b.category.includes('terminal');
    if (isTermA && isTermB) {
      const groupA = a.tag.startsWith('X1') ? 1 : a.tag.startsWith('PE') ? 2 : 3;
      const groupB = b.tag.startsWith('X1') ? 1 : b.tag.startsWith('PE') ? 2 : 3;
      return groupA !== groupB ? groupA - groupB : a.tag.localeCompare(b.tag);
    }
    return a.tag.localeCompare(b.tag);
  });

  const railWidth = (r: number) => buckets[r].reduce((s, c) => s + (c.category === 'thermal_relay' ? 0 : (c.dinWidthMm || 35) + 6), 0);

  for (const comp of sorted) {
    const manualRail = config.manualRailMap?.[comp.id] ?? config.manualRailMap?.[comp.tag];
    if (manualRail && manualRail >= 1 && manualRail <= railsCount) {
      buckets[manualRail].push(comp);
      continue;
    }

    const z = comp.thermalZone || 'control_logic';
    let target = 1;
    if (railsCount === 1) target = 1;
    else if (railsCount === 2) target = ['top_incoming', 'protection', 'power_switching'].includes(z) ? 1 : 2;
    else if (railsCount === 3) {
      target = z === 'protection' || z === 'top_incoming' ? 1 : z === 'bottom_terminals' ? 3 : 2;
    } else {
      target = z === 'protection' || z === 'top_incoming' ? 1 : z === 'power_switching' ? 2 : z === 'bottom_terminals' ? railsCount : 3;
    }

    if (config.layoutMode === 'auto' && !comp.category.includes('terminal') && comp.category !== 'thermal_relay' && railWidth(target) + (comp.dinWidthMm || 35) > usableWidthMm) {
      for (let cand = Math.max(1, target - 1); cand <= Math.min(railsCount - 1, target + 1); cand++) {
        if (railWidth(cand) + (comp.dinWidthMm || 35) <= usableWidthMm) {
          target = cand;
          break;
        }
      }
    }
    buckets[target].push(comp);
  }
  return buckets;
}
