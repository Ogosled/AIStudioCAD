import {
  type CircuitZoneId,
  type LightingRoom,
  type PhotometricSummary,
  type PlacedLuminaire,
} from './lightingTypes';
import { getCircuitDisplayLabel } from './lightingEngine';
import { calculateCircuitAea } from '../sizing/aea90364Engine';

export type LightingEnclosureMounting = 'recessed' | 'surface';
export type LightingEnclosureIp = 'IP40' | 'IP65';
export type LightingEnclosureCapacity = 'auto' | 12 | 18 | 24 | 36 | 54;
export type LightingPanelSimMode = 'day' | 'night';

export interface LightingPanelConfig {
  name: string;
  mounting: LightingEnclosureMounting;
  ipRating: LightingEnclosureIp;
  capacityModules: LightingEnclosureCapacity;
  includeTwilightRelay: boolean;
  includeSpd: boolean;
  includeSilentContactor: boolean;
  separateEmergency: boolean;
  feederLengthM: number;
}

export interface LightingPanelSimState {
  mode: LightingPanelSimMode;
  breakerStates: Record<string, boolean>; // moduleId -> closed (true = ON, false = OFF)
  rcdTripped: boolean;
}

export type LightingDinModuleKind =
  | 'main_mcb'
  | 'spd'
  | 'rcd'
  | 'twilight_relay'
  | 'silent_contactor'
  | 'circuit_mcb'
  | 'emergency_mcb';

export interface LightingDinModule {
  id: string;
  tag: string;
  shortLabel: string;
  description: string;
  kind: LightingDinModuleKind;
  railIndex: number; // 0-based DIN rail
  slotStart: number; // 0-based module offset on rail
  widthModules: number; // real DIN modules (1 mod = 17.5 mm)
  polesLabel: string; // e.g. '2P', '4P', '1P+N'
  ratingLabel: string; // e.g. 'C25', '40A / 30mA', 'C10', 'Tipo 2'
  inAmps?: number;
  isClosed: boolean; // lever physical position (ON/OFF)
  isEnergized: boolean; // live voltage output
  isTripped?: boolean; // e.g. RCD TEST trip
  autoOpenedByDaylight?: boolean; // opened automatically by RC1 during daytime
  isDaylightControlled?: boolean;
  roomId?: string;
  roomName?: string;
  zoneId?: CircuitZoneId;
  phaseAssign?: 'R' | 'S' | 'T' | 'RST';
  watts?: number;
  ibAmps?: number;
  sectionMm2?: number;
  deltaVPercent?: number;
  luminaireCount?: number;
  cableLabel?: string;
  powerLossW: number;
}

export interface LightingPanelCircuitBranch {
  id: string;
  moduleId: string;
  tag: string;
  label: string;
  roomId?: string;
  roomName: string;
  zoneId?: CircuitZoneId;
  isEmergency: boolean;
  isDaylightControlled: boolean;
  autoOpenedByDaylight: boolean;
  isClosed: boolean;
  isEnergized: boolean;
  watts: number;
  ibAmps: number;
  inAmps: number;
  sectionMm2: number;
  deltaVPercent: number;
  luminaireCount: number;
  cableLabel: string;
  phaseAssign: 'R' | 'S' | 'T' | 'RST';
}

export interface LightingPanelRail {
  index: number;
  label: string;
  capacityModules: number;
  usedModules: number;
  modules: LightingDinModule[];
}

export interface LightingPanelBomItem {
  code: string;
  description: string;
  spec: string;
  qty: number;
  unit: string;
}

export interface LightingPanelBoard {
  config: LightingPanelConfig;
  simState: LightingPanelSimState;
  phases: '1F' | '3F';
  voltageV: number;
  feederCableLabel: string;
  mainInA: number;
  rcdInA: number;
  totalInstalledWatts: number;
  activeWatts: number;
  totalAmps: number;
  activeAmps: number;
  daylightSavingsPct: number;
  rails: LightingPanelRail[];
  modules: LightingDinModule[];
  branches: LightingPanelCircuitBranch[];
  usedModules: number;
  capacityModules: number;
  reserveModules: number;
  reservePct: number;
  reserveOk: boolean; // AEA 90364 >= 20%
  overallOk: boolean;
  enclosureWidthMm: number;
  enclosureHeightMm: number;
  powerLossW: number;
  enclosureLabel: string;
  mainEnergized: boolean;
  busbarEnergized: boolean;
  twilightActiveOutput: boolean;
  warnings: string[];
}

export const DIN_MODULE_WIDTH_MM = 17.5;
const STD_CAPACITIES = [12, 18, 24, 36, 54] as const;
const STD_MAIN_BREAKERS = [16, 20, 25, 32, 40, 50, 63] as const;

export function createDefaultLightingPanelConfig(
  rooms: LightingRoom[] = [],
  luminaires: PlacedLuminaire[] = []
): LightingPanelConfig {
  const hasWindows = rooms.some((r) => (r.windows?.length ?? 0) > 0);
  const hasIndustrial = rooms.some(
    (r) =>
      r.name.toLowerCase().includes('nave') ||
      r.name.toLowerCase().includes('taller') ||
      r.heightM >= 4.2
  );
  const hasEmergency = luminaires.some((l) => l.fixtureId.includes('emergency'));
  return {
    name: 'TS-ILUM',
    mounting: hasIndustrial ? 'surface' : 'recessed',
    ipRating: hasIndustrial ? 'IP65' : 'IP40',
    capacityModules: 'auto',
    includeTwilightRelay: hasWindows,
    includeSpd: true,
    includeSilentContactor: hasWindows,
    separateEmergency: hasEmergency || rooms.length > 0,
    feederLengthM: 25,
  };
}

export function createDefaultLightingPanelSimState(
  initialMode: LightingPanelSimMode = 'night'
): LightingPanelSimState {
  return {
    mode: initialMode,
    breakerStates: {},
    rcdTripped: false,
  };
}

function getRailLayoutForCapacity(cap: number): { railCount: number; modsPerRail: number } {
  if (cap <= 12) return { railCount: 1, modsPerRail: 12 };
  if (cap <= 18) return { railCount: 1, modsPerRail: 18 };
  if (cap <= 24) return { railCount: 2, modsPerRail: 12 };
  if (cap <= 36) return { railCount: 3, modsPerRail: 12 };
  return { railCount: 3, modsPerRail: 18 };
}

function pickAutoCapacity(headerMods: number, branchMods: number): 12 | 18 | 24 | 36 | 54 {
  const totalUsed = headerMods + branchMods;
  for (const cap of STD_CAPACITIES) {
    const { railCount, modsPerRail } = getRailLayoutForCapacity(cap);
    // Verificar que los módulos entren físicamente en los rieles Y dejen >= 20% de reserva AEA
    const fitsLayout =
      railCount === 1
        ? totalUsed <= modsPerRail
        : headerMods <= modsPerRail && branchMods <= (railCount - 1) * modsPerRail;
    const reservePct = ((cap - totalUsed) / cap) * 100;
    if (fitsLayout && reservePct >= 20) return cap;
  }
  return 54;
}

/**
 * Construye el modelo físico y eléctrico 1:1 del Tablero Seccional de Iluminación (TS-ILUM)
 * sincronizado con los recintos, circuitos C1/C2/C3 de Escena 3D y normativa AEA 90364-7-770/771.
 */
export function buildLightingPanelBoard(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  _summary: PhotometricSummary | null,
  config: LightingPanelConfig,
  simState: LightingPanelSimState
): LightingPanelBoard {
  const isClosed = (id: string) => simState.breakerStates[id] !== false;

  // 1. Extraer ramas reales de circuitos de iluminación desde los recintos y luminarias
  interface RawBranch {
    id: string;
    tag: string;
    shortLabel: string;
    roomId?: string;
    roomName: string;
    zoneId?: CircuitZoneId;
    isEmergency: boolean;
    isDaylightControlled: boolean;
    watts: number;
    luminaireCount: number;
  }

  const rawBranches: RawBranch[] = [];
  let emergencyWatts = 0;
  let emergencyCount = 0;
  let circuitCounter = 1;

  for (const room of rooms) {
    const roomLums = luminaires.filter((l) => l.roomId === room.id);
    const emergLums = roomLums.filter((l) => l.fixtureId.includes('emergency'));
    const genLums = roomLums.filter((l) => !l.fixtureId.includes('emergency'));
    emergencyWatts += emergLums.reduce((s, l) => s + l.watts, 0);
    emergencyCount += emergLums.length;

    const hasWindows = (room.windows?.length ?? 0) > 0;
    const zonesPresent = (['C1', 'C2', 'C3'] as CircuitZoneId[]).filter((z) =>
      genLums.some((l) => (l.circuitId || 'C1') === z)
    );

    if (zonesPresent.length > 1) {
      for (const z of zonesPresent) {
        const zLums = genLums.filter((l) => (l.circuitId || 'C1') === z);
        const zWatts = zLums.reduce((s, l) => s + l.watts, 0);
        const zLabel = getCircuitDisplayLabel(z, zonesPresent.length, hasWindows).replace(/^C\d\s*·\s*/, '');
        const tag = `C${circuitCounter}`;
        rawBranches.push({
          id: `mcb-${room.id}-${z}`,
          tag,
          shortLabel: rooms.length > 1 ? `${room.name.slice(0, 10)} · ${zLabel}` : zLabel,
          roomId: room.id,
          roomName: room.name,
          zoneId: z,
          isEmergency: false,
          isDaylightControlled: hasWindows && z === 'C1',
          watts: zWatts,
          luminaireCount: zLums.length,
        });
        circuitCounter += 1;
      }
    } else {
      const rWatts = genLums.reduce((s, l) => s + l.watts, 0);
      const tag = `C${circuitCounter}`;
      rawBranches.push({
        id: `mcb-${room.id}-C1`,
        tag,
        shortLabel: room.name,
        roomId: room.id,
        roomName: room.name,
        zoneId: 'C1',
        isEmergency: false,
        isDaylightControlled: hasWindows && rooms.length > 1 ? false : hasWindows && genLums.length > 0,
        watts: rWatts,
        luminaireCount: genLums.length,
      });
      circuitCounter += 1;
    }
  }

  if (config.separateEmergency || emergencyCount > 0) {
    const safeEmWatts = Math.max(emergencyCount > 0 ? emergencyWatts : 24, 12);
    rawBranches.push({
      id: 'mcb-emergency',
      tag: 'EM',
      shortLabel: 'Emergencia',
      roomName: 'Alumbrado Emergencia',
      isEmergency: true,
      isDaylightControlled: false,
      watts: safeEmWatts,
      luminaireCount: Math.max(emergencyCount, rooms.length > 0 ? Math.max(2, rooms.length * 2) : 2),
    });
  }

  const totalInstalledWatts = rawBranches.reduce((s, b) => s + b.watts, 0);
  const is3F = totalInstalledWatts > 3500;
  const phases: '1F' | '3F' = is3F ? '3F' : '1F';
  const voltageV = is3F ? 380 : 220;
  const cosPhi = 0.92;
  const totalAmps = Number(
    (
      totalInstalledWatts /
      ((is3F ? Math.sqrt(3) : 1) * voltageV * cosPhi)
    ).toFixed(2)
  );

  // Dimensionar interruptor general Q0 y alimentador
  const minMainIn = Math.max(16, totalAmps * 1.2);
  const mainInA = STD_MAIN_BREAKERS.find((b) => b >= minMainIn) ?? 63;
  const rcdInA = mainInA <= 25 ? 25 : mainInA <= 40 ? 40 : 63;

  const feederCalc = calculateCircuitAea({
    phases,
    currentA: Math.max(totalAmps, mainInA * 0.9),
    voltageV,
    cosPhi,
    efficiency: 1,
    lengthM: Math.max(5, Math.round(config.feederLengthM * 0.6)),
    material: 'Cu',
    insulation: 'PVC_70',
    method: 'B1',
    ambientTempC: 40,
    groupingCircuits: 1,
    trafoKva: 315,
    circuitKind: 'general',
    breakerCurve: 'C',
  });
  const feederSec = Math.max(2.5, feederCalc.sectionMm2);
  const feederCableLabel = is3F ? `4×${feederSec}+T mm² Cu` : `2×${feederSec}+T mm² Cu`;

  // 2. Calcular estado eléctrico simulado de cabecera y relé crepuscular
  const q0Closed = isClosed('q0');
  const id1Closed = isClosed('id1') && !simState.rcdTripped;
  const mainEnergized = q0Closed;
  const busbarEnergized = mainEnergized && id1Closed;
  // RC1 cierra de noche y abre en modo Día para circuitos de franja ventana (Daylight Harvesting)
  const twilightActiveOutput = busbarEnergized && simState.mode === 'night';

  // 3. Construir módulos de cabecera (Riel 0)
  const headerModules: LightingDinModule[] = [];
  let hSlot = 0;

  const mainWidth = is3F ? 4 : 2;
  headerModules.push({
    id: 'q0',
    tag: 'Q0',
    shortLabel: 'General',
    description: `Interruptor General ${is3F ? '4P' : '2P'} C${mainInA}`,
    kind: 'main_mcb',
    railIndex: 0,
    slotStart: hSlot,
    widthModules: mainWidth,
    polesLabel: is3F ? '4P' : '2P',
    ratingLabel: `C${mainInA}`,
    inAmps: mainInA,
    isClosed: q0Closed,
    isEnergized: mainEnergized,
    powerLossW: is3F ? 3.8 : 2.4,
  });
  hSlot += mainWidth;

  if (config.includeSpd) {
    const spdWidth = is3F ? 4 : 2;
    headerModules.push({
      id: 'dps',
      tag: 'DPS',
      shortLabel: 'Prot. LED',
      description: `Descargador Sobretensiones Tipo 2 (${is3F ? '4P' : '2P'} 20kA)`,
      kind: 'spd',
      railIndex: 0,
      slotStart: hSlot,
      widthModules: spdWidth,
      polesLabel: is3F ? '4P' : '2P',
      ratingLabel: 'T2 20kA',
      isClosed: true,
      isEnergized: mainEnergized,
      powerLossW: 0.4,
    });
    hSlot += spdWidth;
  }

  const rcdWidth = is3F ? 4 : 2;
  headerModules.push({
    id: 'id1',
    tag: 'ID1',
    shortLabel: 'Diferencial',
    description: `Interruptor Diferencial ${is3F ? '4P' : '2P'} ${rcdInA}A / 30mA Clase A`,
    kind: 'rcd',
    railIndex: 0,
    slotStart: hSlot,
    widthModules: rcdWidth,
    polesLabel: is3F ? '4P' : '2P',
    ratingLabel: `${rcdInA}A 30mA`,
    inAmps: rcdInA,
    isClosed: id1Closed,
    isEnergized: busbarEnergized,
    isTripped: simState.rcdTripped,
    powerLossW: 2.0,
  });
  hSlot += rcdWidth;

  if (config.includeTwilightRelay) {
    headerModules.push({
      id: 'rc1',
      tag: 'RC1',
      shortLabel: 'Crepuscular',
      description: 'Relé Horario / Crepuscular Astronómico DIN (Control Día/Noche)',
      kind: 'twilight_relay',
      railIndex: 0,
      slotStart: hSlot,
      widthModules: 2,
      polesLabel: '16A',
      ratingLabel: simState.mode === 'day' ? 'DÍA' : 'NOCHE',
      isClosed: simState.mode === 'night',
      isEnergized: twilightActiveOutput,
      powerLossW: 1.2,
    });
    hSlot += 2;
  }

  if (config.includeSilentContactor) {
    headerModules.push({
      id: 'km1',
      tag: 'KM1',
      shortLabel: 'Contactor',
      description: 'Contactor Modular Silencioso 25A 2NA (Mando Iluminación)',
      kind: 'silent_contactor',
      railIndex: 0,
      slotStart: hSlot,
      widthModules: 2,
      polesLabel: '2NA',
      ratingLabel: '25A',
      isClosed: config.includeTwilightRelay ? simState.mode === 'night' : true,
      isEnergized: config.includeTwilightRelay ? twilightActiveOutput : busbarEnergized,
      powerLossW: 1.8,
    });
    hSlot += 2;
  }

  // 4. Dimensionar cada circuito seccional AEA 90364 y construir módulos de salida
  const phaseCycle: ('R' | 'S' | 'T')[] = ['R', 'S', 'T'];
  const branches: LightingPanelCircuitBranch[] = [];
  const branchModules: LightingDinModule[] = [];

  rawBranches.forEach((rb, idx) => {
    const ib = Number(Math.max(0.1, rb.watts / (220 * cosPhi)).toFixed(2));
    const aea = calculateCircuitAea({
      phases: '1F',
      currentA: Math.max(0.2, ib),
      voltageV: 220,
      cosPhi,
      efficiency: 1,
      lengthM: config.feederLengthM,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: Math.min(6, Math.max(1, rawBranches.length)),
      trafoKva: 315,
      circuitKind: 'lighting',
      breakerCurve: 'C',
    });

    const inAmps = rb.isEmergency ? 6 : aea.suggestedInA <= 10 ? 10 : 16;
    const secMm2 = Math.max(1.5, aea.sectionMm2);
    const cableLabel = `2×${String(secMm2).replace('.', ',')}+T mm² Cu`;
    const mcbClosed = isClosed(rb.id);

    // Si es emergencia independiente, se alimenta aguas arriba del diferencial general (con protección propia / supervisión)
    // de modo que el Test ID1 de iluminación general permite verificar su independencia de respaldo
    const upstreamEnergized =
      rb.isEmergency && config.separateEmergency ? mainEnergized : busbarEnergized;
    const controlledByTwilight =
      !rb.isEmergency && config.includeTwilightRelay && rb.isDaylightControlled;
    const autoOpenedByDaylight = controlledByTwilight && simState.mode === 'day';
    const energized = upstreamEnergized && mcbClosed && !autoOpenedByDaylight;
    const phaseAssign: 'R' | 'S' | 'T' | 'RST' = is3F ? phaseCycle[idx % 3] : 'R';

    branches.push({
      id: rb.id,
      moduleId: rb.id,
      tag: rb.tag,
      label: rb.shortLabel,
      roomId: rb.roomId,
      roomName: rb.roomName,
      zoneId: rb.zoneId,
      isEmergency: rb.isEmergency,
      isDaylightControlled: controlledByTwilight,
      autoOpenedByDaylight,
      isClosed: mcbClosed,
      isEnergized: energized,
      watts: rb.watts,
      ibAmps: ib,
      inAmps,
      sectionMm2: secMm2,
      deltaVPercent: aea.deltaVPercent,
      luminaireCount: rb.luminaireCount,
      cableLabel,
      phaseAssign,
    });

    branchModules.push({
      id: rb.id,
      tag: rb.tag,
      shortLabel: rb.shortLabel,
      description: `${rb.isEmergency ? 'Alumbrado Emergencia' : `Circuito ${rb.roomName}`} (${rb.watts}W · ${cableLabel})`,
      kind: rb.isEmergency ? 'emergency_mcb' : 'circuit_mcb',
      railIndex: 1,
      slotStart: 0,
      widthModules: 2,
      polesLabel: '2P',
      ratingLabel: `C${inAmps}`,
      inAmps,
      isClosed: mcbClosed,
      isEnergized: energized,
      autoOpenedByDaylight,
      isDaylightControlled: controlledByTwilight,
      roomId: rb.roomId,
      roomName: rb.roomName,
      zoneId: rb.zoneId,
      phaseAssign,
      watts: rb.watts,
      ibAmps: ib,
      sectionMm2: secMm2,
      deltaVPercent: aea.deltaVPercent,
      luminaireCount: rb.luminaireCount,
      cableLabel,
      powerLossW: 1.4,
    });
  });

  // 5. Seleccionar gabinete DIN y distribuir módulos en rieles sin escalar nunca el ancho real (17.5 mm/mód)
  const headerMods = headerModules.reduce((s, m) => s + m.widthModules, 0);
  const branchMods = branchModules.reduce((s, m) => s + m.widthModules, 0);
  const resolvedCapacity =
    config.capacityModules === 'auto'
      ? pickAutoCapacity(headerMods, branchMods)
      : config.capacityModules;

  const { railCount, modsPerRail } = getRailLayoutForCapacity(resolvedCapacity);
  const rails: LightingPanelRail[] = Array.from({ length: railCount }, (_, i) => ({
    index: i,
    label:
      railCount === 1
        ? 'Riel DIN 1 · Cabecera y Circuitos'
        : i === 0
          ? 'Riel DIN 1 · Cabecera y Control'
          : `Riel DIN ${i + 1} · Circuitos Seccionales`,
    capacityModules: modsPerRail,
    usedModules: 0,
    modules: [],
  }));

  const warnings: string[] = [];

  const placeOnRail = (mod: LightingDinModule, preferredRail: number) => {
    let targetRail = Math.min(preferredRail, railCount - 1);
    while (
      targetRail < railCount &&
      rails[targetRail].usedModules + mod.widthModules > rails[targetRail].capacityModules
    ) {
      targetRail += 1;
    }
    if (targetRail >= railCount) {
      // Fallback: buscar cualquier riel con lugar
      const alt = rails.findIndex((r) => r.usedModules + mod.widthModules <= r.capacityModules);
      if (alt >= 0) {
        targetRail = alt;
      } else {
        targetRail = railCount - 1;
        warnings.push(`Capacidad excedida para ${mod.tag}: seleccione un gabinete mayor a ${resolvedCapacity} módulos.`);
      }
    }
    const assigned: LightingDinModule = {
      ...mod,
      railIndex: targetRail,
      slotStart: rails[targetRail].usedModules,
    };
    rails[targetRail].modules.push(assigned);
    rails[targetRail].usedModules += assigned.widthModules;
  };

  for (const hm of headerModules) placeOnRail(hm, 0);
  for (const bm of branchModules) placeOnRail(bm, railCount > 1 ? 1 : 0);

  const allModules = rails.flatMap((r) => r.modules);
  const usedModules = allModules.reduce((s, m) => s + m.widthModules, 0);
  const reserveModules = Math.max(0, resolvedCapacity - usedModules);
  const reservePct = Number(((reserveModules / resolvedCapacity) * 100).toFixed(1));
  const reserveOk = reservePct >= 20 && usedModules <= resolvedCapacity;

  if (!reserveOk) {
    warnings.push(
      `Reserva DIN actual ${reservePct}% menor al mínimo normativo AEA 90364 (≥ 20%). Aumente la capacidad del gabinete.`
    );
  }

  const activeWatts = branches.reduce((s, b) => s + (b.isEnergized ? b.watts : 0), 0);
  const activeAmps = Number(
    (activeWatts / ((is3F ? Math.sqrt(3) : 1) * voltageV * cosPhi)).toFixed(2)
  );
  const daylightSavingsPct =
    totalInstalledWatts > 0 && activeWatts < totalInstalledWatts
      ? Math.round(((totalInstalledWatts - activeWatts) / totalInstalledWatts) * 100)
      : 0;

  // Dimensiones físicas reales aproximadas del gabinete modular DIN (mm)
  const enclosureWidthMm = Math.round(modsPerRail * DIN_MODULE_WIDTH_MM + 95);
  const enclosureHeightMm = Math.round(railCount * 145 + 120);
  const powerLossW = Number(allModules.reduce((s, m) => s + m.powerLossW, 0).toFixed(1));
  const enclosureLabel = `${resolvedCapacity} mód. (${railCount}×${modsPerRail}) · ${config.ipRating} · ${
    config.mounting === 'recessed' ? 'Embutido' : 'Superficie'
  }`;

  const overallOk =
    reserveOk &&
    warnings.length === 0 &&
    branches.every((b) => b.deltaVPercent <= 3.0);

  return {
    config,
    simState,
    phases,
    voltageV,
    feederCableLabel,
    mainInA,
    rcdInA,
    totalInstalledWatts,
    activeWatts,
    totalAmps,
    activeAmps,
    daylightSavingsPct,
    rails,
    modules: allModules,
    branches,
    usedModules,
    capacityModules: resolvedCapacity,
    reserveModules,
    reservePct,
    reserveOk,
    overallOk,
    enclosureWidthMm,
    enclosureHeightMm,
    powerLossW,
    enclosureLabel,
    mainEnergized,
    busbarEnergized,
    twilightActiveOutput,
    warnings,
  };
}

/** Construye la lista de materiales DIN (BOM) propia del Tablero Seccional de Iluminación. */
export function buildLightingPanelBom(board: LightingPanelBoard): LightingPanelBomItem[] {
  const rows: LightingPanelBomItem[] = [
    {
      code: `GAB-${board.capacityModules}M`,
      description: `Gabinete Modular DIN ${board.capacityModules} módulos (${board.config.mounting === 'recessed' ? 'Embutido' : 'Superficie'})`,
      spec: `${board.config.ipRating} · ${board.enclosureWidthMm}×${board.enclosureHeightMm} mm · Puerta fumé`,
      qty: 1,
      unit: 'u.',
    },
  ];

  const grouped = new Map<string, LightingPanelBomItem>();
  for (const mod of board.modules) {
    const key = `${mod.kind}:${mod.polesLabel}:${mod.ratingLabel}`;
    const prev = grouped.get(key);
    if (prev) {
      prev.qty += 1;
    } else {
      let code = 'MOD-DIN';
      let desc = mod.description;
      if (mod.kind === 'main_mcb') {
        code = `PIA-${mod.polesLabel}-${mod.ratingLabel}`;
        desc = `Interruptor Termomagnético General ${mod.polesLabel} ${mod.ratingLabel} (4,5 kA)`;
      } else if (mod.kind === 'spd') {
        code = `DPS-${mod.polesLabel}-T2`;
        desc = `Descargador Sobretensiones DPS Tipo 2 ${mod.polesLabel} (Protección LED)`;
      } else if (mod.kind === 'rcd') {
        code = `ID-${mod.polesLabel}-${board.rcdInA}A`;
        desc = `Interruptor Diferencial ${mod.polesLabel} ${board.rcdInA}A / 30mA Clase A`;
      } else if (mod.kind === 'twilight_relay') {
        code = 'RC-ASTRO-DIN';
        desc = 'Relé Crepuscular / Horario Astronómico DIN 2 módulos (16A)';
      } else if (mod.kind === 'silent_contactor') {
        code = 'KM-SIL-25A';
        desc = 'Contactor Modular Silencioso DIN 25A 2NA para iluminación';
      } else if (mod.kind === 'circuit_mcb') {
        code = `PIA-2P-${mod.ratingLabel}`;
        desc = `Interruptor Termomagnético Seccional 2P ${mod.ratingLabel} (4,5 kA)`;
      } else if (mod.kind === 'emergency_mcb') {
        code = 'PIA-2P-C6-EM';
        desc = 'Interruptor Termomagnético 2P C6 (Rama Alumbrado Emergencia)';
      }
      grouped.set(key, {
        code,
        description: desc,
        spec: `${mod.widthModules} mód. DIN (${mod.widthModules * DIN_MODULE_WIDTH_MM} mm)`,
        qty: 1,
        unit: 'u.',
      });
    }
  }

  rows.push(...grouped.values());
  rows.push(
    {
      code: 'PEINE-DIN',
      description: `Peine de distribución bipolar/tetrapolar ${board.phases} 63A`,
      spec: `${board.capacityModules} módulos cortable con tapas`,
      qty: 1,
      unit: 'u.',
    },
    {
      code: 'BORN-N-PE',
      description: 'Juego de borneras de distribución Neutro (Celeste) + Tierra PE (Verde/Amarillo)',
      spec: '12 bornes c/u · Fijación riel/chasis AEA 90364',
      qty: 1,
      unit: 'jgo.',
    }
  );

  return rows;
}

/** Genera plano AutoCAD DXF (AC1009 / R12) con Frente Modular 1:1 y Esquema Unifilar del Tablero de Iluminación. */
export function generateLightingPanelDxf(board: LightingPanelBoard): string {
  const out: string[] = [];
  const emit = (code: number, value: string | number) => {
    out.push(String(code), String(value));
  };
  const line = (layer: string, x1: number, y1: number, x2: number, y2: number, color = 7) => {
    emit(0, 'LINE');
    emit(8, layer);
    emit(62, color);
    emit(10, x1.toFixed(2));
    emit(20, y1.toFixed(2));
    emit(11, x2.toFixed(2));
    emit(21, y2.toFixed(2));
  };
  const rect = (layer: string, x: number, y: number, w: number, h: number, color = 7) => {
    line(layer, x, y, x + w, y, color);
    line(layer, x + w, y, x + w, y + h, color);
    line(layer, x + w, y + h, x, y + h, color);
    line(layer, x, y + h, x, y, color);
  };
  const text = (layer: string, x: number, y: number, h: number, str: string, color = 7) => {
    const clean = str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, ' ');
    emit(0, 'TEXT');
    emit(8, layer);
    emit(62, color);
    emit(10, x.toFixed(2));
    emit(20, y.toFixed(2));
    emit(40, h.toFixed(2));
    emit(1, clean);
  };

  emit(0, 'SECTION');
  emit(2, 'HEADER');
  emit(9, '$ACADVER');
  emit(1, 'AC1009');
  emit(9, '$INSUNITS');
  emit(70, 4); // mm
  emit(0, 'ENDSEC');

  emit(0, 'SECTION');
  emit(2, 'ENTITIES');

  const W = board.enclosureWidthMm;
  const H = board.enclosureHeightMm;

  // 1. Gabinete modular 1:1 (mm reales)
  rect('GABINETE', 0, 0, W, H, 7);
  rect('GABINETE', 12, 12, W - 24, H - 24, 8);
  text('TEXTO', 10, H + 18, 12, `TABLERO SECCIONAL DE ILUMINACION ${board.config.name} - ESCALA 1:1 (mm)`, 7);
  text(
    'TEXTO',
    10,
    H + 4,
    7.5,
    `ARTELECTRICS · ARTEMISTUDIO | ${board.enclosureLabel} | ${board.usedModules}/${board.capacityModules} mod. | Reserva ${board.reservePct}% | ${board.totalInstalledWatts}W`,
    3
  );

  // Barras N (celeste = 5) y PE (verde = 3)
  rect('BORNERAS', 32, H - 34, W - 64, 10, 5);
  text('BORNERAS', 36, H - 32, 5, 'BARRA NEUTRO (N)', 5);
  rect('BORNERAS', 32, 22, W - 64, 10, 3);
  text('BORNERAS', 36, 24, 5, 'BARRA TIERRA (PE)', 3);

  // Rieles DIN y módulos 1:1 (17.5 mm por módulo)
  board.rails.forEach((rail, rIdx) => {
    const railW = rail.capacityModules * DIN_MODULE_WIDTH_MM;
    const x0 = (W - railW) / 2;
    const yCenter = H - 105 - rIdx * 135;
    rect('RIEL_DIN', x0 - 10, yCenter - 17.5, railW + 20, 35, 8);

    for (const mod of rail.modules) {
      const mx = x0 + mod.slotStart * DIN_MODULE_WIDTH_MM;
      const mw = mod.widthModules * DIN_MODULE_WIDTH_MM;
      const mh = 82;
      const my = yCenter - mh / 2;
      const color = mod.kind === 'rcd' ? 5 : mod.kind === 'emergency_mcb' ? 1 : mod.kind === 'twilight_relay' ? 2 : 7;
      rect('MODULOS_DIN', mx + 0.5, my, mw - 1, mh, color);
      text('TEXTO', mx + 3, yCenter + 12, 5.5, mod.tag, color);
      text('TEXTO', mx + 3, yCenter - 2, 4.2, mod.ratingLabel, 7);
      text('TEXTO', mx + 3, my - 9, 3.8, mod.shortLabel.slice(0, 12), 8);
    }

    // Módulos de reserva rayados
    for (let s = rail.usedModules; s < rail.capacityModules; s++) {
      const rx = x0 + s * DIN_MODULE_WIDTH_MM;
      const ry = yCenter - 41;
      rect('RESERVA', rx + 0.8, ry, DIN_MODULE_WIDTH_MM - 1.6, 82, 8);
      line('RESERVA', rx + 2, ry + 2, rx + DIN_MODULE_WIDTH_MM - 2, ry + 80, 8);
    }
  });

  // 2. Esquema Unifilar a la derecha del gabinete
  const ux0 = W + 90;
  const uyTop = H - 20;
  text('TEXTO', ux0, H + 18, 12, 'ESQUEMA UNIFILAR AEA 90364', 7);
  const colSpacing = 72;
  const busW = Math.max(140, (board.branches.length - 1) * colSpacing + 40);
  const cx = ux0 + busW / 2;

  line('UNIFILAR', cx, uyTop, cx, uyTop - 42, 5);
  text('TEXTO', cx + 6, uyTop - 16, 5, `${board.voltageV}V ${board.phases} - ${board.feederCableLabel}`, 7);
  rect('UNIFILAR', cx - 14, uyTop - 64, 28, 22, 7);
  text('TEXTO', cx - 10, uyTop - 56, 5, `Q0 C${board.mainInA}`, 7);
  line('UNIFILAR', cx, uyTop - 64, cx, uyTop - 88, 5);
  rect('UNIFILAR', cx - 18, uyTop - 110, 36, 22, 5);
  text('TEXTO', cx - 14, uyTop - 102, 4.5, `ID1 ${board.rcdInA}A`, 5);
  line('UNIFILAR', cx, uyTop - 110, cx, uyTop - 134, 5);

  // Barra de distribución
  const busY = uyTop - 134;
  line('UNIFILAR', ux0 + 20, busY, ux0 + busW - 20, busY, 3);

  board.branches.forEach((br, i) => {
    const bx = ux0 + 20 + i * colSpacing;
    line('UNIFILAR', bx, busY, bx, busY - 26, 3);
    rect('UNIFILAR', bx - 12, busY - 46, 24, 20, br.isEmergency ? 1 : 7);
    text('TEXTO', bx - 9, busY - 38, 4.5, `${br.tag} C${br.inAmps}`, 7);
    line('UNIFILAR', bx, busY - 46, bx, busY - 82, 3);
    text('TEXTO', bx - 14, busY - 94, 4.2, br.label.slice(0, 12), 7);
    text('TEXTO', bx - 14, busY - 104, 3.8, `${br.watts}W - ${br.cableLabel}`, 8);
  });

  emit(0, 'ENDSEC');
  emit(0, 'EOF');
  return out.join('\n');
}
