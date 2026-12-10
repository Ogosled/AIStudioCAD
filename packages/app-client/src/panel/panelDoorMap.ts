import type { Netlist, MountedDoorComponent } from '@cad/shared-schemas';

export const FIXED_MM_TO_PX = 0.62;

export type ControlSupplyMode =
  | 'direct_230v'
  | 'trafo_24v'
  | 'trafo_24v_400va'
  | 'trafo_110v'
  | 'trafo_220v_500va';

export type AmmeterPhasePos = '0' | 'L1' | 'L2' | 'L3';
export type VoltmeterModePos = '0' | 'L1-L2' | 'L2-L3' | 'L3-L1' | 'L1-N' | 'L2-N' | 'L3-N';

export interface DuctConfig {
  mode: 'auto' | 'manual';
  hWidthMm: number;
  vWidthMm: number;
  top: boolean;
  between: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
  controlSupply: ControlSupplyMode;
  digitalMultimeter: boolean;
  analogAmmeter: boolean;
  analogVoltmeter: boolean;
  analogFreqmeter: boolean;
  analogCosPhi: boolean;
  ammeterPhase: AmmeterPhasePos;
  voltmeterMode: VoltmeterModePos;
}

export interface TrafoPhysicalSpec {
  widthMm: number;
  heightMm: number;
  va: number;
  secLabel: string;
  titleLabel: string;
}

export const TRAFO_SPECS: Record<Exclude<ControlSupplyMode, 'direct_230v'>, TrafoPhysicalSpec> = {
  trafo_24v: { widthMm: 105, heightMm: 105, va: 160, secLabel: '0-24V~', titleLabel: '400/24V~ 160VA' },
  trafo_110v: { widthMm: 120, heightMm: 115, va: 250, secLabel: '0-110V~', titleLabel: '400/110V~ 250VA' },
  trafo_24v_400va: { widthMm: 135, heightMm: 122, va: 400, secLabel: '0-24V~', titleLabel: '400/24V~ 400VA' },
  trafo_220v_500va: { widthMm: 150, heightMm: 130, va: 500, secLabel: '0-220V~', titleLabel: '400/220V~ 500VA' },
};

export interface DoorTerminalPoint {
  key: string;
  nodeId: string;
  tag: string;
  pin: string;
  x: number;
  y: number;
  side: 'top' | 'bottom';
  zone: 'door' | 'field';
  rowKind?: 'pilot' | 'button' | 'meter' | 'motor';
  label: string;
}

export interface DoorBlockVisual {
  id: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  badge?: string;
  topPin: { label: string; x: number; y: number };
  botPin: { label: string; x: number; y: number };
}

export interface DoorInstrumentVisual {
  id: string;
  kind: 'pm1' | 'pa1' | 'pv1' | 'pf1' | 'pc1';
  tag: string;
  title: string;
  unit: string;
  cx: number;
  cy: number;
  size: number;
  pins: { label: string; x: number; y: number }[];
}

export interface DoorSelectorVisual {
  id: string;
  kind: 'sa1' | 'sv1';
  tag: string;
  label: string;
  cx: number;
  cy: number;
  size: number;
  positions: string[];
  topPins: { label: string; x: number; y: number }[];
  botPins: { label: string; x: number; y: number }[];
}

export interface DoorPlacementItem {
  componentId: string;
  tag: string;
  category: string;
  cx: number;
  cy: number;
}

export interface DoorWiringMap {
  door: { x: number; y: number; width: number; height: number };
  terminals: Map<string, DoorTerminalPoint>;
  blocks: DoorBlockVisual[];
  instruments: DoorInstrumentVisual[];
  selectors: DoorSelectorVisual[];
  pilotCoords: DoorPlacementItem[];
  buttonCoords: DoorPlacementItem[];
  motorBox: { x: number; y: number; w: number; h: number };
  rowY: { pilot: number; button: number; meterTop: number; meterBot: number; ruloX: number; peBarY: number; peBarRightX: number };
  overflowsDoor: boolean;
  meterStrip: { x: number; y: number; w: number; h: number; pins: { label: string; x: number; y: number }[] };
}

const MOTOR_PIN_ORDER = ['U1', 'V1', 'W1', 'PE', 'U2', 'V2', 'W2', 'A1', 'A2', 'E1', 'E2', 'Z1', 'Z2'];

export function sortDoorComponents(doorComponents: MountedDoorComponent[] = []) {
  const onlyControls = doorComponents.filter((d) => d.category !== 'panel_meter');
  const pilots = [...onlyControls.filter((d) => d.category === 'pilot_light')].sort((a, b) => a.tag.localeCompare(b.tag));
  const btnRank = (d: MountedDoorComponent) =>
    d.category === 'emergency_stop' || d.tag === 'S_EMG' || d.tag.includes('EMERG') ? 0
      : d.category === 'pushbutton_nc' || d.tag === 'S0' ? 1 : 2;
  const buttons = [...onlyControls.filter((d) => d.category !== 'pilot_light')].sort((a, b) => btnRank(a) - btnRank(b) || a.tag.localeCompare(b.tag));
  return { pilots, buttons };
}

/** Calcula coordenadas exactas a escala física fija (FIXED_MM_TO_PX) en Puerta Frontal IP65 y bloque de Motor externo. */
export function buildDoorWiringMap(
  netlist: Netlist,
  doorComponents: MountedDoorComponent[] = [],
  cfg?: Partial<DuctConfig>,
  doorRect?: { x: number; y: number; width: number; height: number },
  plateGeom?: { plateX: number; plateW: number; plateH: number; peBarY: number; peBarRightX: number }
): DoorWiringMap {
  const s = FIXED_MM_TO_PX;
  const door = doorRect || { x: 480, y: 34, width: Math.round(600 * s), height: Math.round(800 * s) };
  const terminals = new Map<string, DoorTerminalPoint>();
  const blocks: DoorBlockVisual[] = [];
  const instruments: DoorInstrumentVisual[] = [];
  const selectors: DoorSelectorVisual[] = [];
  const pilotCoords: DoorPlacementItem[] = [];
  const buttonCoords: DoorPlacementItem[] = [];
  const { pilots, buttons } = sortDoorComponents(doorComponents);

  const meterSize = Math.round(96 * s); // Cuadrante normalizado DIN 96x96mm (~60px)
  const selSize = Math.round(48 * s);   // Conmutador rotativo 48x48mm (~30px)
  const hasSchMeter = (id: string) => netlist.nodes.some((n) => n.symbolId === id);

  const activeKinds: DoorInstrumentVisual['kind'][] = [];
  if (cfg?.digitalMultimeter !== false) activeKinds.push('pm1');
  if (cfg?.analogAmmeter || hasSchMeter('meter-ammeter')) activeKinds.push('pa1');
  if (cfg?.analogVoltmeter || hasSchMeter('meter-voltmeter')) activeKinds.push('pv1');
  if (cfg?.analogFreqmeter || hasSchMeter('meter-freq')) activeKinds.push('pf1');
  if (cfg?.analogCosPhi || hasSchMeter('meter-cosphi')) activeKinds.push('pc1');

  const mCols = Math.max(1, Math.floor((door.width - 16) / (meterSize + 8)));
  const mRows = Math.max(1, Math.ceil(activeKinds.length / mCols));
  const mGapY = 10;
  let maxMeterBot = door.y + 34;

  const addMeterTerm = (id: string, tag: string, pin: string, x: number, y: number, side: 'top' | 'bottom') => {
    terminals.set(`${id}:${pin}`, { key: `${id}:${pin}`, nodeId: id, tag, pin, x, y, side, zone: 'door', rowKind: 'meter', label: `${tag}:${pin}` });
  };

  activeKinds.forEach((kind, i) => {
    const row = Math.floor(i / mCols);
    const col = i % mCols;
    const rowCount = row === mRows - 1 ? activeKinds.length - row * mCols : mCols;
    const rowW = rowCount * meterSize + Math.max(0, rowCount - 1) * 10;
    const startX = door.x + Math.max(12, (door.width - rowW) / 2);
    const cx = startX + col * (meterSize + 10) + meterSize / 2;
    const cy = door.y + 32 + meterSize / 2 + row * (meterSize + mGapY);
    const bot = cy + meterSize / 2;
    maxMeterBot = Math.max(maxMeterBot, bot);

    if (kind === 'pm1') {
      const pmNames = ['L1', 'L2', 'L3', 'N', 'I1', 'I2', 'I3', 'A1', 'A2'];
      const pins = pmNames.map((label, pi) => ({ label, x: cx - meterSize / 2 + 5 + pi * ((meterSize - 10) / 8), y: bot + 4 }));
      instruments.push({ id: 'pm1', kind, tag: 'PM1', title: 'ANALIZADOR', unit: '400V', cx, cy, size: meterSize, pins });
    } else if (kind === 'pa1') {
      const pins = [{ label: 'k', x: cx - 10, y: bot + 3 }, { label: 'l', x: cx + 10, y: bot + 3 }];
      instruments.push({ id: 'pa1', kind, tag: 'PA1', title: 'AMPERÍMETRO', unit: 'A~', cx, cy, size: meterSize, pins });
      addMeterTerm('pa1', 'PA1', 'k', pins[0].x, pins[0].y, 'bottom');
      addMeterTerm('pa1', 'PA1', 'l', pins[1].x, pins[1].y, 'bottom');
    } else if (kind === 'pv1') {
      const pins = [{ label: 'V1', x: cx - 10, y: bot + 3 }, { label: 'V2', x: cx + 10, y: bot + 3 }];
      instruments.push({ id: 'pv1', kind, tag: 'PV1', title: 'VOLTÍMETRO', unit: 'V~', cx, cy, size: meterSize, pins });
      addMeterTerm('pv1', 'PV1', 'V1', pins[0].x, pins[0].y, 'bottom');
      addMeterTerm('pv1', 'PV1', 'V2', pins[1].x, pins[1].y, 'bottom');
    } else if (kind === 'pf1') {
      const pins = [{ label: '1', x: cx - 10, y: bot + 3 }, { label: '2', x: cx + 10, y: bot + 3 }];
      instruments.push({ id: 'pf1', kind, tag: 'PF1', title: 'FRECUENC.', unit: 'Hz', cx, cy, size: meterSize, pins });
      addMeterTerm('pf1', 'PF1', '1', pins[0].x, pins[0].y, 'bottom');
      addMeterTerm('pf1', 'PF1', '2', pins[1].x, pins[1].y, 'bottom');
    } else if (kind === 'pc1') {
      const pins = [
        { label: 'U1', x: cx - 18, y: bot + 3 }, { label: 'U2', x: cx - 6, y: bot + 3 },
        { label: 'I1', x: cx + 6, y: bot + 3 }, { label: 'I2', x: cx + 18, y: bot + 3 },
      ];
      instruments.push({ id: 'pc1', kind, tag: 'PC1', title: 'COFÍMETRO', unit: 'cosφ', cx, cy, size: meterSize, pins });
      pins.forEach((p) => addMeterTerm('pc1', 'PC1', p.label, p.x, p.y, 'bottom'));
    }
  });

  // Selectoras SA1 (Amperimétrica) y SV1 (Voltimétrica) debajo de los medidores
  const needSa = activeKinds.includes('pa1') || hasSchMeter('selector-ammeter');
  const needSv = activeKinds.includes('pv1') || hasSchMeter('selector-voltmeter');
  const selList: { kind: 'sa1' | 'sv1'; tag: string; label: string; anchor?: DoorInstrumentVisual; pos: string[]; top: string[]; bot: string[] }[] = [];
  if (needSa) selList.push({ kind: 'sa1', tag: 'SA1', label: 'SEL. AMP', anchor: instruments.find((m) => m.kind === 'pa1'), pos: ['0', 'L1', 'L2', 'L3'], top: ['L1', 'L2', 'L3', 'COM'], bot: ['Ia', 'Ib'] });
  if (needSv) selList.push({ kind: 'sv1', tag: 'SV1', label: 'SEL. VOLT', anchor: instruments.find((m) => m.kind === 'pv1'), pos: ['0', 'L1-L2', 'L2-L3', 'L3-L1', 'L1-N', 'L2-N', 'L3-N'], top: ['L1', 'L2', 'L3', 'N'], bot: ['V1', 'V2'] });

  let selectorBot = maxMeterBot;
  if (selList.length > 0) {
    const selCy = maxMeterBot + 24 + selSize / 2;
    selList.forEach((sl, idx) => {
      const scx = sl.anchor ? sl.anchor.cx : door.x + (door.width / (selList.length + 1)) * (idx + 1);
      const topPins = sl.top.map((lbl, pi) => ({ label: lbl, x: scx - 12 + pi * 8, y: selCy - selSize / 2 - 2 }));
      const botPins = sl.bot.map((lbl, pi) => ({ label: lbl, x: scx - 6 + pi * 12, y: selCy + selSize / 2 + 2 }));
      selectors.push({ id: sl.kind, kind: sl.kind, tag: sl.tag, label: sl.label, cx: scx, cy: selCy, size: selSize, positions: sl.pos, topPins, botPins });
      topPins.forEach((p) => addMeterTerm(sl.kind, sl.tag, p.label, p.x, p.y, 'top'));
      botPins.forEach((p) => addMeterTerm(sl.kind, sl.tag, p.label, p.x, p.y, 'bottom'));
    });
    selectorBot = selCy + selSize / 2 + 8;
  }

  // Pilotos Luminosos Ø22.5mm y Pulsadores Ø22.5mm distribuidos proporcionalmente dentro de door.width
  const displayPilots = pilots.length > 0 ? pilots : [{ componentId: 'h1', tag: 'H1', category: 'pilot_light' as const, xMm: 0, yMm: 0, widthMm: 30, heightMm: 30 }];
  const displayButtons = buttons.length > 0 ? buttons : [
    { componentId: 's1', tag: 'S1', category: 'pushbutton_no' as const, xMm: 0, yMm: 0, widthMm: 30, heightMm: 30 },
    { componentId: 's0', tag: 'S0', category: 'pushbutton_nc' as const, xMm: 0, yMm: 0, widthMm: 30, heightMm: 30 },
  ];

  const pilotY = Math.max(selectorBot + 36, door.y + Math.round(door.height * 0.48));
  const btnY = Math.max(pilotY + 58, door.y + Math.round(door.height * 0.74));
  const overflowsDoor = btnY + 30 > door.y + door.height - 8 || mCols < activeKinds.length && mRows * (meterSize + 10) + 120 > door.height;

  displayPilots.forEach((p, i) => {
    const cx = door.x + (door.width / (displayPilots.length + 1)) * (i + 1);
    const cy = pilotY;
    pilotCoords.push({ componentId: p.componentId, tag: p.tag, category: p.category, cx, cy });
    const bx = cx + 14;
    const bw = 12;
    const top = { label: 'X1', x: bx + bw / 2, y: cy - 10 };
    const bot = { label: 'X2', x: bx + bw / 2, y: cy + 10 };
    blocks.push({ id: p.componentId, tag: p.tag, x: bx, y: cy - 10, w: bw, h: 20, fill: '#e2e8f0', topPin: top, botPin: bot });
    for (const alias of ['X1', '1']) terminals.set(`${p.componentId}:${alias}`, { key: `${p.componentId}:${alias}`, nodeId: p.componentId, tag: p.tag, pin: alias, x: top.x, y: top.y, side: 'top', zone: 'door', rowKind: 'pilot', label: `${p.tag}:X1` });
    for (const alias of ['X2', '2']) terminals.set(`${p.componentId}:${alias}`, { key: `${p.componentId}:${alias}`, nodeId: p.componentId, tag: p.tag, pin: alias, x: bot.x, y: bot.y, side: 'bottom', zone: 'door', rowKind: 'pilot', label: `${p.tag}:X2` });
  });

  displayButtons.forEach((b, i) => {
    const cx = door.x + (door.width / (displayButtons.length + 1)) * (i + 1);
    const cy = btnY;
    buttonCoords.push({ componentId: b.componentId, tag: b.tag, category: b.category, cx, cy });
    const isEmerg = b.category === 'emergency_stop' || b.tag.includes('EMERG') || b.tag === 'S_EMG';
    const isSelSwitch = b.category === 'selector_switch';
    const isNc = !isSelSwitch && (isEmerg || b.category === 'pushbutton_nc' || b.tag === 'S0');
    const bx = cx + (isEmerg ? 16 : 14);
    const bw = 12;
    const topLbl = isNc ? '1' : '3';
    const botLbl = isNc ? '2' : '4';
    const top = { label: topLbl, x: bx + bw / 2, y: cy - 11 };
    const bot = { label: botLbl, x: bx + bw / 2, y: cy + 11 };
    blocks.push({ id: b.componentId, tag: b.tag, x: bx, y: cy - 11, w: bw, h: 22, fill: isNc ? '#dc2626' : isSelSwitch ? '#0284c7' : '#16a34a', badge: isNc ? 'NC' : isSelSwitch ? 'SEL' : 'NA', topPin: top, botPin: bot });
    for (const alias of ['1', '3', '13', '21']) terminals.set(`${b.componentId}:${alias}`, { key: `${b.componentId}:${alias}`, nodeId: b.componentId, tag: b.tag, pin: alias, x: top.x, y: top.y, side: 'top', zone: 'door', rowKind: 'button', label: `${b.tag}:${topLbl}` });
    for (const alias of ['2', '4', '14', '22']) terminals.set(`${b.componentId}:${alias}`, { key: `${b.componentId}:${alias}`, nodeId: b.componentId, tag: b.tag, pin: alias, x: bot.x, y: bot.y, side: 'bottom', zone: 'door', rowKind: 'button', label: `${b.tag}:${botLbl}` });
  });

  const pm1 = instruments.find((m) => m.kind === 'pm1');
  const meterStrip = pm1
    ? { x: pm1.cx - meterSize / 2, y: pm1.cy + meterSize / 2 - 2, w: meterSize, h: 9, pins: pm1.pins }
    : { x: door.x + 10, y: door.y + 40, w: 60, h: 8, pins: [] };

  const plateBot = plateGeom ? plateGeom.plateH + 34 : door.y + door.height;
  const motorBoxY = Math.max(plateBot, door.y + door.height) + 18;
  const motorBox = { x: door.x, y: motorBoxY, w: Math.max(210, Math.min(360, door.width)), h: 84 };

  for (const n of netlist.nodes) {
    if (n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm') {
      const usedPins = new Set<string>();
      for (const w of netlist.wires) {
        if (w.fromNode === n.id) usedPins.add(w.fromPin);
        if (w.toNode === n.id) usedPins.add(w.toPin);
      }
      const activePins = usedPins.size > 0 ? MOTOR_PIN_ORDER.filter((p) => usedPins.has(p)) : ['U1', 'V1', 'W1', 'PE'];
      activePins.forEach((pin, idx) => {
        const px = motorBox.x + 20 + idx * 12;
        terminals.set(`${n.id}:${pin}`, {
          key: `${n.id}:${pin}`, nodeId: n.id, tag: n.tag, pin,
          x: px, y: motorBox.y + 18, side: 'top', zone: 'field', rowKind: 'motor', label: `${n.tag}:${pin}`,
        });
      });
    }
  }

  return {
    door, terminals, blocks, instruments, selectors, pilotCoords, buttonCoords, motorBox, overflowsDoor, meterStrip,
    rowY: {
      pilot: pilotY, button: btnY, meterTop: door.y + 20, meterBot: selectorBot + 6,
      ruloX: door.x - 24, peBarY: plateGeom?.peBarY ?? (door.y + door.height - 14), peBarRightX: plateGeom?.peBarRightX ?? (door.x - 74),
    },
  };
}
