import type { Component, Netlist, Wire } from '@cad/shared-schemas';
import {
  LUMINAIRE_CATALOG,
  type CardinalOrientation,
  type CircuitZoneId,
  type DaylightConfig,
  type LightingRoom,
  type LuminaireSpec,
  type PhotometricCell,
  type PhotometricSummary,
  type PlacedLuminaire,
  type RoomCircuitStatus,
  type RoomObstacle,
  type RoomPhotometricStats,
  type RoomWindow,
} from './lightingTypes';
import { interpolateIesCandela } from './iesParser';

export interface Point2D {
  x: number;
  y: number;
}

export interface Aabb3D {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface RoomBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  spanX: number;
  spanY: number;
}

export interface WindowWorldGeometry {
  win: RoomWindow;
  a: Point2D;
  b: Point2D;
  cx: number;
  cy: number;
  cz: number;
  sillZ: number;
  topZ: number;
  effWidth: number;
  effHeight: number;
  areaM2: number;
  inNx: number;
  inNy: number;
  azimuthDeg: number;
  orientation: CardinalOrientation;
}

export interface LuminaireFootprintOptions {
  shape?: LuminaireSpec['shape'];
  fixtureId?: string;
  rotationDeg?: number;
}

export interface RoomOptimizationResult {
  luminaires: PlacedLuminaire[];
  nightAvgLux: number;
  dayAvgLux: number;
  nightUniformityU0: number;
  daylightSavingsPct: number;
  circuits: RoomCircuitStatus[];
  oversizedWarning?: string;
  suggestedFixture?: LuminaireSpec;
}

const DEFAULT_DAYLIGHT: DaylightConfig = {
  scenario: 'night',
  northAngleDeg: 0,
  artificialLightsOn: true,
  autoDaylightControl: true,
};

const CIRCUIT_IDS: CircuitZoneId[] = ['C1', 'C2', 'C3'];

export function getCircuitDisplayLabel(
  cid: CircuitZoneId,
  circuitCount: number,
  hasWindows: boolean
): string {
  if (circuitCount <= 1) return hasWindows ? 'C1 · General' : 'C1 · Principal';
  if (cid === 'C1') return hasWindows ? 'C1 · Ventana' : 'C1 · Zona A';
  if (cid === 'C2') return circuitCount === 3 ? 'C2 · Media' : 'C2 · Interior';
  return 'C3 · Fondo';
}

/** Devuelve las semidimensiones físicas reales (m) de la luminaria en planta (largo/2, ancho/2). */
export function getLuminaireFootprintM(
  shape: LuminaireSpec['shape'] = 'panel',
  fixtureId?: string
): { halfL: number; halfW: number } {
  if (fixtureId?.includes('60x120')) return { halfL: 0.6, halfW: 0.3 };
  if (fixtureId?.includes('emergency')) return { halfL: 0.22, halfW: 0.08 };
  if (shape === 'batten' || shape === 'linear') return { halfL: 0.68, halfW: 0.08 };
  if (shape === 'panel') return { halfL: 0.3, halfW: 0.3 };
  if (shape === 'highbay') return { halfL: 0.24, halfW: 0.24 };
  if (shape === 'flood') return { halfL: 0.22, halfW: 0.16 };
  return { halfL: 0.15, halfW: 0.15 };
}

/** Convierte un obstáculo local del recinto a caja AABB 3D en coordenadas de mundo (m). */
export function getObstacleWorldBox(room: LightingRoom, obs: RoomObstacle): Aabb3D {
  const minX = room.originX + obs.x;
  const minY = room.originY + obs.y;
  const minZ = Math.max(0, obs.baseZ);
  return {
    minX,
    minY,
    minZ,
    maxX: minX + Math.max(0.1, obs.lengthX),
    maxY: minY + Math.max(0.1, obs.widthY),
    maxZ: minZ + Math.max(0.1, obs.heightZ),
  };
}

/** Comprueba si el segmento 3D (x0,y0,z0)->(x1,y1,z1) intersecta el interior de una caja AABB. */
export function raySegmentIntersectsAabb(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  box: Aabb3D
): boolean {
  let tMin = 0.02;
  let tMax = 0.985;
  const axes: [number, number, number, number][] = [
    [x0, x1 - x0, box.minX, box.maxX],
    [y0, y1 - y0, box.minY, box.maxY],
    [z0, z1 - z0, box.minZ, box.maxZ],
  ];

  for (const [origin, dir, bMin, bMax] of axes) {
    if (Math.abs(dir) < 1e-8) {
      if (origin < bMin || origin > bMax) return false;
    } else {
      const inv = 1 / dir;
      let t1 = (bMin - origin) * inv;
      let t2 = (bMax - origin) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }
  }
  return tMin <= tMax;
}

/** Comprueba colisión exacta 2D entre un rectángulo orientado (OBB) y una caja AABB (SAT en 4 ejes). */
function obbIntersectsAabb2D(
  cx: number,
  cy: number,
  halfL: number,
  halfW: number,
  rotationDeg: number,
  box: Aabb3D,
  padM: number
): boolean {
  const bCx = (box.minX + box.maxX) * 0.5;
  const bCy = (box.minY + box.maxY) * 0.5;
  const bHx = (box.maxX - box.minX) * 0.5 + padM;
  const bHy = (box.maxY - box.minY) * 0.5 + padM;

  const rad = (rotationDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const absC = Math.abs(c);
  const absS = Math.abs(s);

  const dx = cx - bCx;
  const dy = cy - bCy;

  // Ejes mundo X e Y
  const obbProjX = halfL * absC + halfW * absS;
  if (Math.abs(dx) > bHx + obbProjX) return false;
  const obbProjY = halfL * absS + halfW * absC;
  if (Math.abs(dy) > bHy + obbProjY) return false;

  // Ejes locales de la luminaria (u = (c, s), v = (-s, c))
  const distU = Math.abs(dx * c + dy * s);
  const boxProjU = bHx * absC + bHy * absS;
  if (distU > halfL + boxProjU) return false;

  const distV = Math.abs(-dx * s + dy * c);
  const boxProjV = bHx * absS + bHy * absC;
  if (distV > halfW + boxProjV) return false;

  return true;
}

/** Determina si una luminaria montada a altura mountZ colisiona físicamente con algún obstáculo del recinto. */
export function isPointBlockedByObstacle(
  pt: Point2D,
  mountZ: number,
  room: LightingRoom,
  marginM = 0.35,
  footprint?: LuminaireFootprintOptions
): boolean {
  const obstacles = room.obstacles;
  if (!obstacles || obstacles.length === 0) return false;

  const hasFootprint = Boolean(footprint && (footprint.shape || footprint.fixtureId));
  const fp = hasFootprint ? getLuminaireFootprintM(footprint?.shape, footprint?.fixtureId) : null;
  const rotDeg = footprint?.rotationDeg ?? 0;
  const bodyClearance = Math.min(0.22, marginM);

  for (const obs of obstacles) {
    const box = getObstacleWorldBox(room, obs);
    // Colisiona si bloquea luminarias explícitamente o si el cuerpo del obstáculo llega a la zona de montaje
    const interferesVertically =
      obs.blocksLuminaire ||
      (box.maxZ >= mountZ - 0.32 && box.minZ <= mountZ + 0.15);
    if (!interferesVertically) continue;

    // 1. Holgura mínima respecto al centro (compatibilidad normativa y montaje de caja octogonal)
    if (
      pt.x >= box.minX - marginM &&
      pt.x <= box.maxX + marginM &&
      pt.y >= box.minY - marginM &&
      pt.y <= box.maxY + marginM
    ) {
      return true;
    }

    // 2. Colisión exacta de la huella física real rotada (OBB) contra el obstáculo (evita que listones/paneles atraviesen columnas)
    if (fp && obbIntersectsAabb2D(pt.x, pt.y, fp.halfL, fp.halfW, rotDeg, box, bodyClearance)) {
      return true;
    }
  }
  return false;
}

/** Verifica si toda la huella física real de la luminaria queda contenida dentro del polígono del recinto. */
function isFootprintInsidePolygon(
  pt: Point2D,
  poly: Point2D[],
  minCenterMargin: number,
  footprint?: LuminaireFootprintOptions
): boolean {
  if (!pointInPolygon(pt, poly, minCenterMargin)) return false;
  if (!footprint || (!footprint.shape && !footprint.fixtureId)) return true;

  const { halfL, halfW } = getLuminaireFootprintM(footprint.shape, footprint.fixtureId);
  const rad = ((footprint.rotationDeg ?? 0) * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const wallGap = 0.08;

  const corners: [number, number][] = [
    [-halfL, -halfW],
    [halfL, -halfW],
    [halfL, halfW],
    [-halfL, halfW],
  ];
  for (const [lx, ly] of corners) {
    const wx = pt.x + lx * c - ly * s;
    const wy = pt.y + lx * s + ly * c;
    if (!pointInPolygon({ x: wx, y: wy }, poly, wallGap)) return false;
  }
  return true;
}

/** Detecta si una luminaria queda exactamente sobre un obstáculo alto que proyecta sombra (rack, tabique, máquina). */
function isOverTallShadowObstacle(pt: Point2D, mountZ: number, room: LightingRoom): boolean {
  const obstacles = room.obstacles;
  if (!obstacles || obstacles.length === 0) return false;
  const minTallZ = room.workPlaneM + 0.65;

  for (const obs of obstacles) {
    if (obs.castsShadow === false) continue;
    const box = getObstacleWorldBox(room, obs);
    if (box.maxZ < minTallZ || box.minZ > mountZ - 0.1) continue;
    if (
      pt.x >= box.minX - 0.12 &&
      pt.x <= box.maxX + 0.12 &&
      pt.y >= box.minY - 0.12 &&
      pt.y <= box.maxY + 0.12
    ) {
      return true;
    }
  }
  return false;
}

// Búsqueda expansiva en anillos concéntricos (12 direcciones × 6 radios hasta 2,4 m)
const EXPANDING_AVOID_OFFSETS: Point2D[] = (() => {
  const radii = [0.35, 0.7, 1.05, 1.45, 1.9, 2.4];
  const angles = 12;
  const list: Point2D[] = [];
  for (const r of radii) {
    for (let k = 0; k < angles; k++) {
      const ang = (k * 2 * Math.PI) / angles;
      list.push({
        x: Number((Math.cos(ang) * r).toFixed(3)),
        y: Number((Math.sin(ang) * r).toFixed(3)),
      });
    }
  }
  return list;
})();

const AISLE_SHIFT_OFFSETS: Point2D[] = (() => {
  const radii = [0.5, 0.85, 1.2];
  const angles = 8;
  const list: Point2D[] = [];
  for (const r of radii) {
    for (let k = 0; k < angles; k++) {
      const ang = (k * 2 * Math.PI) / angles;
      list.push({
        x: Number((Math.cos(ang) * r).toFixed(3)),
        y: Number((Math.sin(ang) * r).toFixed(3)),
      });
    }
  }
  return list;
})();

function resolveValidPlacementPoint(
  pt: Point2D,
  poly: Point2D[],
  mountZ: number,
  room: LightingRoom,
  minWallMargin: number,
  footprint?: LuminaireFootprintOptions
): Point2D | null {
  const isClean = (p: Point2D) =>
    isFootprintInsidePolygon(p, poly, minWallMargin, footprint) &&
    !isPointBlockedByObstacle(p, mountZ, room, 0.35, footprint);

  if (isClean(pt)) {
    // Si cae justo encima de una estantería/tabique alto, intentar alinear al pasillo libre más cercano
    if (isOverTallShadowObstacle(pt, mountZ, room)) {
      for (const off of AISLE_SHIFT_OFFSETS) {
        const shifted = { x: pt.x + off.x, y: pt.y + off.y };
        if (isClean(shifted) && !isOverTallShadowObstacle(shifted, mountZ, room)) {
          return shifted;
        }
      }
    }
    return pt;
  }

  // Si el punto original está fuera del polígono (ej. hueco en L/U/T), no invadir desde afuera
  if (!pointInPolygon(pt, poly, 0.02)) return null;

  // Buscar punto libre más cercano evitando columnas/vigas y prefiriendo zonas sin estanterías altas debajo
  let firstCollisionFree: Point2D | null = null;
  for (const off of EXPANDING_AVOID_OFFSETS) {
    const shifted = { x: pt.x + off.x, y: pt.y + off.y };
    if (!isClean(shifted)) continue;
    if (!isOverTallShadowObstacle(shifted, mountZ, room)) return shifted;
    if (!firstCollisionFree) firstCollisionFree = shifted;
  }
  return firstCollisionFree;
}

/** Devuelve el polígono del recinto en coordenadas locales (m) relativas a originX/originY. */
export function getRoomLocalPolygon(room: LightingRoom): Point2D[] {
  if (room.shape === 'custom_poly' && room.customVertices && room.customVertices.length >= 3) {
    return room.customVertices.map((v) => ({ x: v.x, y: v.y }));
  }

  const L = Math.max(2, room.lengthM);
  const W = Math.max(2, room.widthM);
  const cwFrac = Math.max(0.2, Math.min(0.7, room.cutWidthFrac || 0.45));
  const cdFrac = Math.max(0.2, Math.min(0.7, room.cutDepthFrac || 0.45));
  const cw = cwFrac * L;
  const cd = cdFrac * W;

  if (room.shape === 'l_shape') {
    return [
      { x: 0, y: 0 },
      { x: L - cw, y: 0 },
      { x: L - cw, y: cd },
      { x: L, y: cd },
      { x: L, y: W },
      { x: 0, y: W },
    ];
  }

  if (room.shape === 'u_shape') {
    const sideW = (L - cw) / 2;
    return [
      { x: 0, y: 0 },
      { x: sideW, y: 0 },
      { x: sideW, y: cd },
      { x: L - sideW, y: cd },
      { x: L - sideW, y: 0 },
      { x: L, y: 0 },
      { x: L, y: W },
      { x: 0, y: W },
    ];
  }

  if (room.shape === 't_shape') {
    const stemW = cw;
    const wingSide = Math.max(0.5, (L - stemW) / 2);
    const barDepth = Math.max(1.0, W - cd);
    return [
      { x: 0, y: 0 },
      { x: L, y: 0 },
      { x: L, y: barDepth },
      { x: L - wingSide, y: barDepth },
      { x: L - wingSide, y: W },
      { x: wingSide, y: W },
      { x: wingSide, y: barDepth },
      { x: 0, y: barDepth },
    ];
  }

  if (room.shape === 'trapezoid') {
    const taper = L * Math.min(0.45, Math.max(0.12, cwFrac * 0.65));
    return [
      { x: 0, y: 0 },
      { x: Number((L - taper).toFixed(2)), y: 0 },
      { x: L, y: W },
      { x: 0, y: W },
    ];
  }

  if (room.shape === 'chamfer') {
    const chX = Math.min(L * 0.48, Math.max(0.8, cw * 0.72));
    const chY = Math.min(W * 0.48, Math.max(0.8, cd * 0.72));
    return [
      { x: 0, y: 0 },
      { x: Number((L - chX).toFixed(2)), y: 0 },
      { x: L, y: Number(chY.toFixed(2)) },
      { x: L, y: W },
      { x: 0, y: W },
    ];
  }

  return [
    { x: 0, y: 0 },
    { x: L, y: 0 },
    { x: L, y: W },
    { x: 0, y: W },
  ];
}

/** Construye el polígono cerrado en coordenadas absolutas (metros) según forma del recinto. */
export function buildRoomPolygon(room: LightingRoom): Point2D[] {
  const x0 = room.originX;
  const y0 = room.originY;
  return getRoomLocalPolygon(room).map((p) => ({ x: x0 + p.x, y: y0 + p.y }));
}

export function getRoomBounds(room: LightingRoom): RoomBounds {
  const poly = buildRoomPolygon(room);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    spanX: Math.max(1, maxX - minX),
    spanY: Math.max(1, maxY - minY),
  };
}

export function polygonArea(poly: Point2D[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function pointInPolygon(pt: Point2D, poly: Point2D[], marginM = 0): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (!inside || marginM <= 0) return inside;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 1e-6 ? Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2)) : 0;
    const dist = Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
    if (dist < marginM) return false;
  }
  return true;
}

let runtimeCustomFixtures: LuminaireSpec[] = [];

export function registerCustomLuminaires(specs: LuminaireSpec[]): void {
  runtimeCustomFixtures = [...specs];
}

export function getFixture(luminaireId: string, customFixtures: LuminaireSpec[] = []): LuminaireSpec {
  return (
    customFixtures.find((f) => f.id === luminaireId) ||
    runtimeCustomFixtures.find((f) => f.id === luminaireId) ||
    LUMINAIRE_CATALOG.find((f) => f.id === luminaireId) ||
    LUMINAIRE_CATALOG[0]
  );
}

/** Altura real de montaje efectiva (m) respetando altura del local y plano de trabajo. */
export function getEffectiveMountHeight(room: LightingRoom, fixture: LuminaireSpec): number {
  const minZ = Math.min(room.heightM, room.workPlaneM + 0.5);
  const raw =
    typeof room.mountHeightM === 'number' && Number.isFinite(room.mountHeightM)
      ? room.mountHeightM
      : Math.max(1.9, room.heightM - (fixture.shape === 'highbay' ? 0.35 : 0.08));
  return Number(Math.max(minZ, Math.min(room.heightM, raw)).toFixed(2));
}

export function computeInterReflectionFactor(room: LightingRoom): number {
  const rhoC = Math.max(0.05, Math.min(0.95, room.reflectanceCeiling ?? 0.8));
  const rhoW = Math.max(0.05, Math.min(0.95, room.reflectanceWall ?? 0.5));
  const rhoF = Math.max(0.05, Math.min(0.9, room.reflectanceFloor ?? 0.2));
  // Factor de inter-reflexión múltiple techo-paredes-piso (IRAM-AADL / CIE)
  return Math.max(0.05, rhoC * 0.15 + rhoW * 0.11 + rhoF * 0.14);
}

function estimateUtilizationFactor(
  room: LightingRoom,
  area: number,
  bounds: RoomBounds,
  mountZ: number
): { kIndex: number; cu: number } {
  const L = Math.max(1, bounds.spanX);
  const W = Math.max(1, bounds.spanY);
  const Hm = Math.max(0.6, mountZ - room.workPlaneM);
  const kIndex = area / Math.max(0.5, Hm * (L + W));
  const rhoFloor = room.reflectanceFloor ?? 0.2;
  const reflBonus =
    (room.reflectanceCeiling - 0.7) * 0.2 +
    (room.reflectanceWall - 0.5) * 0.15 +
    (rhoFloor - 0.2) * 0.12;
  const cu = Math.max(0.42, Math.min(0.92, 0.54 + 0.15 * Math.min(2.6, kIndex) + reflBonus));
  return { kIndex, cu };
}

/** Calcula la contribución fotométrica directa de una luminaria en el punto (gx, gy) sobre el plano de trabajo. */
function computeLuminaireDirectLux(
  l: Pick<PlacedLuminaire, 'x' | 'y' | 'z' | 'lumens' | 'beamAngleDeg' | 'shape' | 'rotationDeg' | 'iesCandelaCurve'>,
  gx: number,
  gy: number,
  workPlaneM: number,
  maintenanceFactor: number,
  occluded: boolean
): number {
  const dz = Math.max(0.5, l.z - workPlaneM);
  const dx = gx - l.x;
  const dy = gy - l.y;
  const d2 = dx * dx + dy * dy + dz * dz;
  const d = Math.sqrt(d2);
  const cosTheta = dz / d;
  const halfRad = ((l.beamAngleDeg || 100) * Math.PI) / 360;
  const expo = Math.max(1, Math.log(0.5) / Math.log(Math.max(0.25, Math.cos(halfRad))));
  const i0 = (l.lumens * (expo + 1)) / (2 * Math.PI);
  const offAxisDeg = (Math.acos(Math.max(0, Math.min(1, cosTheta))) * 180) / Math.PI;
  const baseIntensity =
    l.iesCandelaCurve && l.iesCandelaCurve.length >= 2
      ? interpolateIesCandela(l.iesCandelaCurve, offAxisDeg)
      : i0 * Math.pow(cosTheta, expo);
  let intensity = baseIntensity;
  if (l.rotationDeg !== undefined && (l.shape === 'batten' || l.shape === 'linear' || l.shape === 'panel')) {
    const rotRad = (l.rotationDeg * Math.PI) / 180;
    const phi = Math.atan2(dy, dx);
    const radialSin2 = Math.min(1, (dx * dx + dy * dy) / Math.max(0.5, d2));
    intensity *= 1 + 0.22 * radialSin2 * Math.cos(2 * (phi - rotRad));
  }
  const contrib = ((intensity * cosTheta) / d2) * maintenanceFactor;
  return occluded ? contrib * 0.06 : contrib;
}

interface FastEvalContext {
  room: LightingRoom;
  fixture: LuminaireSpec;
  mountZ: number;
  area: number;
  samplePts: Point2D[];
  taskMask: boolean[];
  shadowBoxes: Aabb3D[];
}

interface LayoutEvalMetrics {
  eAvg: number;
  eMin: number;
  u0: number;
  shadowedPct: number;
  taskAvg: number;
  score: number;
}

function buildFastEvalContext(
  room: LightingRoom,
  poly: Point2D[],
  bounds: RoomBounds,
  area: number,
  fixture: LuminaireSpec,
  mountZ: number
): FastEvalContext {
  const obstacles = room.obstacles || [];
  const shadowBoxes = obstacles
    .filter((obs) => obs.castsShadow !== false)
    .map((obs) => getObstacleWorldBox(room, obs));
  const solidBoxes = obstacles
    .map((obs) => getObstacleWorldBox(room, obs))
    .filter((box) => box.minZ <= room.workPlaneM && box.maxZ > room.workPlaneM + 0.05);

  // Grilla compacta (~64-100 puntos) fiel a la fotometría real para evaluar candidatos en <2 ms
  const cols = Math.max(5, Math.min(10, Math.round(bounds.spanX / 1.1)));
  const rows = Math.max(5, Math.min(10, Math.round(bounds.spanY / 1.1)));
  const stepX = bounds.spanX / cols;
  const stepY = bounds.spanY / rows;

  const tz = room.taskZone;
  const tx0 = bounds.minX + tz.xFrac * bounds.spanX;
  const ty0 = bounds.minY + tz.yFrac * bounds.spanY;
  const tx1 = tx0 + Math.max(1.2, tz.wFrac * bounds.spanX);
  const ty1 = ty0 + Math.max(1.2, tz.dFrac * bounds.spanY);

  const samplePts: Point2D[] = [];
  const taskMask: boolean[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx = bounds.minX + (c + 0.5) * stepX;
      const gy = bounds.minY + (r + 0.5) * stepY;
      if (!pointInPolygon({ x: gx, y: gy }, poly)) continue;
      if (solidBoxes.some((b) => gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY)) continue;
      samplePts.push({ x: gx, y: gy });
      taskMask.push(gx >= tx0 && gx <= tx1 && gy >= ty0 && gy <= ty1);
    }
  }

  return { room, fixture, mountZ, area, samplePts, taskMask, shadowBoxes };
}

function evaluateCandidateLayout(
  ctx: FastEvalContext,
  pts: Point2D[],
  rotationDeg: number,
  spacingPenalty = 0
): LayoutEvalMetrics {
  const { room, fixture, mountZ, area, samplePts, taskMask, shadowBoxes } = ctx;
  if (pts.length === 0 || samplePts.length === 0) {
    return { eAvg: 0, eMin: 0, u0: 0, shadowedPct: 100, taskAvg: 0, score: 1e9 };
  }

  const bounceLux =
    ((pts.length * fixture.lumens * room.maintenanceFactor) / area) *
    computeInterReflectionFactor(room);

  let sumLux = 0;
  let minLux = Infinity;
  let shadowedCount = 0;
  let taskSum = 0;
  let taskCount = 0;

  for (let i = 0; i < samplePts.length; i++) {
    const sp = samplePts[i];
    let direct = 0;
    let visible = 0;

    for (const p of pts) {
      const occluded =
        shadowBoxes.length > 0 &&
        shadowBoxes.some((b) => raySegmentIntersectsAabb(p.x, p.y, mountZ, sp.x, sp.y, room.workPlaneM, b));
      if (!occluded) visible += 1;
      direct += computeLuminaireDirectLux(
        {
          x: p.x,
          y: p.y,
          z: mountZ,
          lumens: fixture.lumens,
          beamAngleDeg: fixture.beamAngleDeg,
          shape: fixture.shape,
          rotationDeg,
          iesCandelaCurve: fixture.iesCandelaCurve,
        },
        sp.x,
        sp.y,
        room.workPlaneM,
        room.maintenanceFactor,
        occluded
      );
    }

    if (visible < pts.length) shadowedCount += 1;
    const effBounce = visible === 0 ? bounceLux * 0.48 : bounceLux;
    const cellLux = direct + effBounce;
    sumLux += cellLux;
    if (cellLux < minLux) minLux = cellLux;
    if (taskMask[i]) {
      taskSum += cellLux;
      taskCount += 1;
    }
  }

  const eAvg = sumLux / samplePts.length;
  const eMin = Number.isFinite(minLux) ? minLux : 0;
  const u0 = eAvg > 0 ? eMin / eAvg : 0;
  const shadowedPct = (shadowedCount / samplePts.length) * 100;
  const taskAvg = taskCount > 0 ? taskSum / taskCount : eAvg;

  // Función de costo en lazo cerrado:
  // Banda óptima IRAM: 98%..118% del objetivo, penalización severa por sub-iluminar o sobre-iluminar (>120%)
  const target = Math.max(50, room.targetLux);
  const ratio = eAvg / target;
  let luxPenalty = 0;
  if (ratio < 0.96) {
    const deficit = 0.96 - ratio;
    luxPenalty = 65 + deficit * deficit * 1600 + deficit * 140;
  } else if (ratio > 1.18) {
    const excess = ratio - 1.18;
    luxPenalty = excess * excess * 420 + excess * 85;
  } else {
    luxPenalty = Math.abs(ratio - 1.06) * 24;
  }

  let taskPenalty = 0;
  if (room.method === 'task_zone' && taskCount > 0) {
    const taskRatio = taskAvg / target;
    if (taskRatio < 0.98) {
      taskPenalty = (0.98 - taskRatio) * 140;
    } else if (taskRatio > 1.35) {
      taskPenalty = (taskRatio - 1.35) * 45;
    }
  }

  const uniformityPenalty = (1 - u0) * 32 + (u0 < 0.45 ? (0.45 - u0) * 70 : 0);
  const shadowPenalty = shadowedPct * 0.14;
  const efficiencyPenalty = pts.length * 0.35;

  const score = luxPenalty + taskPenalty + uniformityPenalty + shadowPenalty + spacingPenalty + efficiencyPenalty;
  return { eAvg, eMin, u0, shadowedPct, taskAvg, score };
}

function dedupeAndFilterPoints(
  candidates: Point2D[],
  poly: Point2D[],
  mountZ: number,
  room: LightingRoom,
  minWallMargin: number,
  minDistBetween: number,
  footprint: LuminaireFootprintOptions
): Point2D[] {
  const pts: Point2D[] = [];
  for (const cand of candidates) {
    const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, minWallMargin, footprint);
    if (!valid) continue;
    if (pts.some((p) => Math.hypot(p.x - valid.x, p.y - valid.y) < minDistBetween)) continue;
    pts.push(valid);
  }
  return pts;
}

function buildGridCandidates(
  bounds: RoomBounds,
  cols: number,
  rows: number,
  staggered = false
): Point2D[] {
  const pts: Point2D[] = [];
  const dx = bounds.spanX / cols;
  const dy = bounds.spanY / rows;
  for (let r = 0; r < rows; r++) {
    const shiftX = staggered && rows >= 2 ? (r % 2 === 1 ? dx * 0.25 : -dx * 0.25) : 0;
    for (let c = 0; c < cols; c++) {
      const rawX = bounds.minX + (c + 0.5) * dx + shiftX;
      const clampedX = Math.max(bounds.minX + 0.4, Math.min(bounds.maxX - 0.4, rawX));
      pts.push({ x: clampedX, y: bounds.minY + (r + 0.5) * dy });
    }
  }
  return pts;
}

function findBestSafeFallbackPoint(
  poly: Point2D[],
  bounds: RoomBounds,
  mountZ: number,
  room: LightingRoom,
  footprint: LuminaireFootprintOptions
): Point2D {
  const stepX = Math.max(0.35, bounds.spanX / 12);
  const stepY = Math.max(0.35, bounds.spanY / 12);
  let bestFree: Point2D | null = null;
  let bestCenterDist = Infinity;
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cy = (bounds.minY + bounds.maxY) * 0.5;

  for (let y = bounds.minY + 0.35; y <= bounds.maxY - 0.35; y += stepY) {
    for (let x = bounds.minX + 0.35; x <= bounds.maxX - 0.35; x += stepX) {
      const cand = { x, y };
      if (!isFootprintInsidePolygon(cand, poly, 0.2, footprint)) continue;
      if (isPointBlockedByObstacle(cand, mountZ, room, 0.35, footprint)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestCenterDist) {
        bestCenterDist = d;
        bestFree = cand;
      }
    }
  }
  if (bestFree) return bestFree;

  // Último recurso si el recinto es extremadamente pequeño o casi totalmente ocupado:
  // buscar punto interior más alejado de obstáculos bloqueantes (nunca ciego al centro)
  const blockingBoxes = (room.obstacles || [])
    .map((o) => ({ obs: o, box: getObstacleWorldBox(room, o) }))
    .filter(({ obs, box }) => obs.blocksLuminaire || box.maxZ >= mountZ - 0.32);

  let farthestPt: Point2D = { x: cx, y: cy };
  let farthestScore = -Infinity;
  for (let rf = 0.15; rf <= 0.85; rf += 0.1) {
    for (let cf = 0.15; cf <= 0.85; cf += 0.1) {
      const cand = { x: bounds.minX + bounds.spanX * cf, y: bounds.minY + bounds.spanY * rf };
      if (!pointInPolygon(cand, poly, 0.1)) continue;
      let minObsDist = 10;
      for (const { box } of blockingBoxes) {
        const dx = Math.max(box.minX - cand.x, 0, cand.x - box.maxX);
        const dy = Math.max(box.minY - cand.y, 0, cand.y - box.maxY);
        minObsDist = Math.min(minObsDist, Math.hypot(dx, dy));
      }
      if (minObsDist > farthestScore) {
        farthestScore = minObsDist;
        farthestPt = cand;
      }
    }
  }
  return farthestPt;
}

/** Distancia mínima desde un punto 2D a un segmento AB. */
function distPointToSegment2D(pt: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-8) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

/**
 * Clasifica automáticamente las luminarias de un recinto en circuitos por franja de luz natural
 * (C1 = Zona Ventana, C2 = Zona Interior, C3 = Zona Fondo en locales profundos) respetando filas geométricas.
 */
export function assignDaylightCircuits(
  room: LightingRoom,
  luminaires: PlacedLuminaire[],
  northAngleDeg = 0
): PlacedLuminaire[] {
  if (luminaires.length === 0) return luminaires;

  const winGeoms = (room.windows || [])
    .map((w) => getWindowWorldGeometry(room, w, northAngleDeg))
    .filter((wg): wg is WindowWorldGeometry => wg !== null);

  if (winGeoms.length === 0 || luminaires.length < 2) {
    return luminaires.map((l) => ({ ...l, circuitId: 'C1' }));
  }

  // Calcular exposición solar/natural de cada luminaria no-emergencia según cercanía y orientación a ventanas
  const scored = luminaires.map((lum, idx) => {
    const isEmerg = getFixture(lum.fixtureId).category === 'emergencia';
    if (isEmerg) {
      return { idx, lum, isEmerg: true, score: 0, minDist: 99 };
    }
    let score = 0;
    let minDist = Infinity;
    for (const wg of winGeoms) {
      const dist = distPointToSegment2D({ x: lum.x, y: lum.y }, wg.a, wg.b);
      if (dist < minDist) minDist = dist;
      const vx = lum.x - wg.cx;
      const vy = lum.y - wg.cy;
      const dCenter = Math.max(0.5, Math.hypot(vx, vy));
      const cosIn = Math.max(0.15, (vx * wg.inNx + vy * wg.inNy) / dCenter);
      score += (wg.areaM2 * wg.win.transmittance * cosIn) / (dist * dist + 1.0);
    }
    return { idx, lum, isEmerg: false, score, minDist };
  });

  const nonEmerg = scored.filter((s) => !s.isEmerg);
  if (nonEmerg.length < 2) {
    return luminaires.map((l) => ({ ...l, circuitId: 'C1' }));
  }

  const sorted = [...nonEmerg].sort((a, b) => b.score - a.score);
  const maxScore = sorted[0].score;
  const minScore = sorted[sorted.length - 1].score;
  const distSpread =
    Math.max(...nonEmerg.map((s) => s.minDist)) - Math.min(...nonEmerg.map((s) => s.minDist));

  // Si todas las luminarias reciben prácticamente la misma luz natural, mantener 1 solo circuito limpio
  if (maxScore / Math.max(1e-6, minScore) < 1.28 && distSpread < 1.4) {
    return luminaires.map((l) => ({ ...l, circuitId: 'C1' }));
  }

  const assignments = new Map<number, CircuitZoneId>();

  // En locales profundos con >= 9 luminarias y fuerte gradiente, permitir 3 franjas (C1 Ventana / C2 Media / C3 Fondo)
  const useThreeZones = nonEmerg.length >= 9 && distSpread >= 5.2 && maxScore / Math.max(1e-6, minScore) >= 2.6;

  if (useThreeZones) {
    const t1 = Math.max(1, Math.round(sorted.length / 3));
    const t2 = Math.max(t1 + 1, Math.round((sorted.length * 2) / 3));
    // Ajustar cortes al salto natural más marcado cerca de los tercios para no partir una misma fila
    const pickGapCut = (targetIdx: number, lo: number, hi: number): number => {
      let bestIdx = targetIdx;
      let bestGap = -1;
      for (let i = Math.max(1, lo); i <= Math.min(sorted.length - 1, hi); i++) {
        const gap = (sorted[i - 1].score - sorted[i].score) / Math.max(1e-5, sorted[i - 1].score);
        if (gap > bestGap) {
          bestGap = gap;
          bestIdx = i;
        }
      }
      return bestIdx;
    };
    const cut1 = pickGapCut(t1, Math.max(1, t1 - 2), Math.min(sorted.length - 2, t1 + 2));
    const cut2 = pickGapCut(t2, Math.max(cut1 + 1, t2 - 2), Math.min(sorted.length - 1, t2 + 2));

    sorted.forEach((item, rank) => {
      assignments.set(item.idx, rank < cut1 ? 'C1' : rank < cut2 ? 'C2' : 'C3');
    });
  } else {
    // 2 circuitos: C1 (Zona Ventana) y C2 (Zona Interior), buscando el mayor salto natural entre filas
    const lo = Math.max(1, Math.floor(sorted.length * 0.25));
    const hi = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.72));
    let bestCut = Math.max(1, Math.round(sorted.length * 0.5));
    let bestGap = -1;
    for (let i = lo; i <= hi; i++) {
      const gap = (sorted[i - 1].score - sorted[i].score) / Math.max(1e-5, sorted[i - 1].score);
      // Desempate suave hacia un reparto equilibrado (~40-50% ventana)
      const balanceBonus = 1 - Math.abs(i / sorted.length - 0.45) * 0.35;
      const weighted = gap * balanceBonus;
      if (weighted > bestGap) {
        bestGap = weighted;
        bestCut = i;
      }
    }
    sorted.forEach((item, rank) => {
      assignments.set(item.idx, rank < bestCut ? 'C1' : 'C2');
    });
  }

  return luminaires.map((lum, idx) => ({
    ...lum,
    circuitId: assignments.get(idx) ?? 'C1',
  }));
}

/**
 * Optimiza en lazo cerrado la distribución 3D de luminarias de un recinto:
 * - Evalúa múltiples layouts candidatos contra el motor fotométrico real (evitando excesos de lux >120%).
 * - Respeta huella física real rotada de cada artefacto para no intersectar columnas/vigas ni muros.
 * - Alinea luminarias sobre pasillos libres cuando hay racks/tabiques altos.
 * - Zonifica automáticamente en circuitos C1/C2(/C3) si existen ventanas para control Día/Noche.
 */
export function autoPlaceLuminairesForRoom(
  room: LightingRoom,
  daylight?: DaylightConfig
): PlacedLuminaire[] {
  const fixture = getFixture(room.luminaireId);
  const poly = buildRoomPolygon(room);
  const bounds = getRoomBounds(room);
  const area = Math.max(2, polygonArea(poly));
  const mountZ = getEffectiveMountHeight(room, fixture);
  const { cu } = estimateUtilizationFactor(room, area, bounds, mountZ);
  const Hm = Math.max(0.6, mountZ - room.workPlaneM);
  const L = Math.max(2, bounds.spanX);
  const W = Math.max(2, bounds.spanY);
  const bboxRatio = Math.max(0.28, area / (L * W));

  // Orientación base natural para luminarias lineales/rectangulares (paralela al lado mayor del recinto)
  const isElongated =
    fixture.shape === 'batten' || fixture.shape === 'linear' || fixture.id.includes('60x120');
  const preferredRot = isElongated && W > L * 1.15 ? 90 : 0;
  const footprint: LuminaireFootprintOptions = {
    shape: fixture.shape,
    fixtureId: fixture.id,
    rotationDeg: preferredRot,
  };
  const fpDims = getLuminaireFootprintM(fixture.shape, fixture.id);
  const minDistBetween = Math.max(0.75, Math.min(1.4, Math.max(fpDims.halfL, fpDims.halfW) * 1.65));

  const totalLumensReq = (room.targetLux * area) / Math.max(0.25, cu * room.maintenanceFactor);
  const estCount = Math.max(1, Math.round(totalLumensReq / Math.max(250, fixture.lumens)));
  const maxGridTotal = Math.min(64, Math.max(14, Math.ceil((estCount / bboxRatio) * 2.2) + 6));

  const evalCtx = buildFastEvalContext(room, poly, bounds, area, fixture, mountZ);

  type Candidate = { pts: Point2D[]; rotDeg: number; spacingPenalty: number };
  const candidates: Candidate[] = [];
  const seenKeys = new Set<string>();

  const pushCandidate = (rawPts: Point2D[], minWall: number, minSep: number, rotDeg: number, spacingPenalty = 0) => {
    const fp: LuminaireFootprintOptions = { shape: fixture.shape, fixtureId: fixture.id, rotationDeg: rotDeg };
    const pts = dedupeAndFilterPoints(rawPts, poly, mountZ, room, minWall, minSep, fp);
    if (pts.length === 0) return;
    const key = `${rotDeg}|${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(';')}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    candidates.push({ pts, rotDeg, spacingPenalty });
  };

  const aspect = L / Math.max(1, W);

  if (room.method === 'max_spacing') {
    const sMax = Math.max(1.15, fixture.maxShr * Hm);
    const minCols = Math.max(1, Math.ceil(L / sMax));
    const minRows = Math.max(1, Math.ceil(W / sMax));

    // Evaluar grillas que cumplen estrictamente S/Hm <= maxShr y variantes cercanas para no disparar lux sin necesidad
    const colOpts = Array.from(new Set([Math.max(1, minCols - 1), minCols, minCols + 1, minCols + 2])).filter(
      (c) => c >= 1 && c <= 12
    );
    const rowOpts = Array.from(new Set([Math.max(1, minRows - 1), minRows, minRows + 1, minRows + 2])).filter(
      (r) => r >= 1 && r <= 12
    );

    for (const cols of colOpts) {
      for (const rows of rowOpts) {
        if (cols * rows > maxGridTotal + 12) continue;
        const dx = L / cols;
        const dy = W / rows;
        const shrOverX = Math.max(0, dx / sMax - 1);
        const shrOverY = Math.max(0, dy / sMax - 1);
        const shrPenalty = (shrOverX + shrOverY) * 55;
        pushCandidate(buildGridCandidates(bounds, cols, rows, false), 0.3, minDistBetween, preferredRot, shrPenalty);
      }
    }
  } else if (room.method === 'staggered_hex') {
    const maxCols = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(maxGridTotal * aspect)) + 1));
    const maxRows = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(maxGridTotal / Math.max(0.25, aspect))) + 1));

    for (let cols = 1; cols <= maxCols; cols++) {
      for (let rows = 1; rows <= maxRows; rows++) {
        const n = cols * rows;
        if (n < 2 && estCount > 1) continue;
        if (n > maxGridTotal) continue;
        const gridAspect = cols / rows;
        if (n >= 4 && (gridAspect > aspect * 2.4 || gridAspect < aspect / 2.4)) continue;
        pushCandidate(buildGridCandidates(bounds, cols, rows, true), 0.3, minDistBetween, preferredRot, 0);
      }
    }
  } else if (room.method === 'perimeter_focus') {
    const stepScales = [0.75, 0.95, 1.2, 1.5, 1.85, 2.3, 2.9];
    const inset = Math.max(0.75, Math.min(1.2, Math.min(L, W) * 0.16));

    for (const scale of stepScales) {
      const step = Math.max(1.5, Hm * 0.9 * scale);
      const ringPts: Point2D[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);
        if (segLen < 1.4) continue;
        const countSeg = Math.max(1, Math.round(segLen / step));
        const ux = (b.x - a.x) / segLen;
        const uy = (b.y - a.y) / segLen;
        const midTest1 = { x: (a.x + b.x) * 0.5 - uy * inset, y: (a.y + b.y) * 0.5 + ux * inset };
        const sign = pointInPolygon(midTest1, poly) ? 1 : -1;
        for (let k = 0; k < countSeg; k++) {
          const t = (k + 0.5) / countSeg;
          ringPts.push({
            x: a.x + ux * segLen * t - uy * inset * sign,
            y: a.y + uy * segLen * t + ux * inset * sign,
          });
        }
      }
      // Variante A: solo anillo perimetral
      pushCandidate(ringPts, 0.28, Math.max(1.05, minDistBetween), preferredRot, 0);

      // Variante B: anillo perimetral + refuerzo central acotado
      if (L > 4.5 && W > 4.5) {
        const gx = Math.max(1, Math.round((L - 2.6) / Math.max(2.6, step * 1.15)));
        const gy = Math.max(1, Math.round((W - 2.6) / Math.max(2.6, step * 1.15)));
        const fillPts: Point2D[] = [...ringPts];
        for (let r = 0; r < gy; r++) {
          for (let c = 0; c < gx; c++) {
            fillPts.push({
              x: bounds.minX + 1.4 + ((c + 0.5) * Math.max(1, L - 2.8)) / gx,
              y: bounds.minY + 1.4 + ((r + 0.5) * Math.max(1, W - 2.8)) / gy,
            });
          }
        }
        pushCandidate(fillPts, 0.28, Math.max(1.15, minDistBetween), preferredRot, 0);
      }
    }
  } else if (room.method === 'task_zone') {
    const tz = room.taskZone;
    const tx0 = bounds.minX + tz.xFrac * L;
    const ty0 = bounds.minY + tz.yFrac * W;
    const tw = Math.max(1.5, tz.wFrac * L);
    const td = Math.max(1.5, tz.dFrac * W);

    const taskOptions: [number, number][] = [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2],
      [3, 2],
      [2, 3],
      [3, 3],
      [4, 2],
    ];
    const ambOptions: [number, number][] = [
      [0, 0],
      [2, 1],
      [2, 2],
      [3, 2],
      [3, 3],
    ];

    for (const [tc, tr] of taskOptions) {
      if (tc * tr > Math.max(6, estCount + 2)) continue;
      const tPts: Point2D[] = [];
      for (let r = 0; r < tr; r++) {
        for (let c = 0; c < tc; c++) {
          tPts.push({
            x: tx0 + ((c + 0.5) * tw) / tc,
            y: ty0 + ((r + 0.5) * td) / tr,
          });
        }
      }
      for (const [ac, ar] of ambOptions) {
        if (tc * tr + ac * ar > maxGridTotal) continue;
        const comb = [...tPts];
        if (ac > 0 && ar > 0) {
          for (let r = 0; r < ar; r++) {
            for (let c = 0; c < ac; c++) {
              const ax = bounds.minX + ((c + 0.5) * L) / ac;
              const ay = bounds.minY + ((r + 0.5) * W) / ar;
              // Omitir puntos de ambiente que caen encima de la zona de tarea ya iluminada
              if (ax >= tx0 - 0.3 && ax <= tx0 + tw + 0.3 && ay >= ty0 - 0.3 && ay <= ty0 + td + 0.3) continue;
              comb.push({ x: ax, y: ay });
            }
          }
        }
        pushCandidate(comb, 0.28, Math.max(1.1, minDistBetween), preferredRot, 0);
      }
    }
  } else {
    // 1. Grilla Método Lúmenes (IRAM-AADL) en lazo cerrado contra fotometría real
    const maxCols = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(maxGridTotal * aspect)) + 2));
    const maxRows = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(maxGridTotal / Math.max(0.25, aspect))) + 2));
    const rotOptions = isElongated ? [preferredRot, preferredRot === 0 ? 90 : 0] : [0];

    for (const rotDeg of rotOptions) {
      for (let cols = 1; cols <= maxCols; cols++) {
        for (let rows = 1; rows <= maxRows; rows++) {
          const n = cols * rows;
          if (n > maxGridTotal) continue;
          const gridAspect = cols / rows;
          if (n >= 4 && (gridAspect > aspect * 2.5 || gridAspect < aspect / 2.5)) continue;
          const dx = L / cols;
          const dy = W / rows;
          const sMax = fixture.maxShr * Hm * 1.25;
          const mildShrPen = (Math.max(0, dx / sMax - 1) + Math.max(0, dy / sMax - 1)) * 12;
          pushCandidate(buildGridCandidates(bounds, cols, rows, false), 0.28, minDistBetween, rotDeg, mildShrPen);
        }
      }
    }
  }

  let bestPts: Point2D[] = [];
  let bestRot = preferredRot;
  let bestScore = Infinity;

  for (const cand of candidates) {
    const metrics = evaluateCandidateLayout(evalCtx, cand.pts, cand.rotDeg, cand.spacingPenalty);
    if (metrics.score < bestScore) {
      bestScore = metrics.score;
      bestPts = cand.pts;
      bestRot = cand.rotDeg;
    }
  }

  // Respaldo seguro que NUNCA coloca luminarias sobre columnas ni fuera del polígono
  if (bestPts.length === 0) {
    bestPts = [findBestSafeFallbackPoint(poly, bounds, mountZ, room, footprint)];
  }

  const placed: PlacedLuminaire[] = bestPts.map((p, idx) => ({
    id: `${room.id}-lum-${idx + 1}`,
    roomId: room.id,
    fixtureId: fixture.id,
    x: Number(p.x.toFixed(2)),
    y: Number(p.y.toFixed(2)),
    z: mountZ,
    watts: fixture.watts,
    lumens: fixture.lumens,
    kelvin: fixture.kelvin,
    beamAngleDeg: fixture.beamAngleDeg,
    shape: fixture.shape,
    ...(bestRot !== 0 ? { rotationDeg: bestRot } : {}),
    ...(fixture.iesCandelaCurve ? { iesCandelaCurve: fixture.iesCandelaCurve } : {}),
  }));

  return assignDaylightCircuits(room, placed, daylight?.northAngleDeg ?? 0);
}

/**
 * Ejecuta la optimización completa de un recinto devolviendo luminarias zonificadas en circuitos,
 * métricas nocturnas vs. diurnas, ahorro energético y sugerencia de artefacto si el modelo elegido es sobredimensionado.
 */
export function optimizeRoomLuminaires(
  room: LightingRoom,
  daylight: DaylightConfig = DEFAULT_DAYLIGHT
): RoomOptimizationResult {
  const optimized = autoPlaceLuminairesForRoom({ ...room, placementMode: 'auto' }, daylight);
  const nightSummary = computePhotometricGrid([room], optimized, {
    ...daylight,
    scenario: 'night',
    artificialLightsOn: true,
    emergencyMode: false,
  });
  const daySummary = computePhotometricGrid([room], optimized, {
    ...daylight,
    emergencyMode: false,
  });

  const nightStats = nightSummary.rooms[0];
  const dayStats = daySummary.rooms[0];
  const nightAvgLux = nightStats?.eAvg ?? 0;
  const dayAvgLux = dayStats?.eAvg ?? nightAvgLux;
  const nightUniformityU0 = nightStats?.uniformityU0 ?? 0;
  const daylightSavingsPct = dayStats?.daylightSavingsPct ?? 0;
  const circuits = dayStats?.circuits ?? nightStats?.circuits ?? [];

  let oversizedWarning: string | undefined;
  let suggestedFixture: LuminaireSpec | undefined;

  // Si incluso el óptimo nocturno supera >135% el nivel deseado, sugerir luminaria de menor flujo en el catálogo
  if (nightAvgLux > room.targetLux * 1.35) {
    const currentSpec = getFixture(room.luminaireId);
    const sameCat = LUMINAIRE_CATALOG.filter(
      (f) => f.category !== 'emergencia' && f.lumens < currentSpec.lumens * 0.85
    );
    const prioritized = [
      ...sameCat.filter((f) => f.category === currentSpec.category),
      ...sameCat.filter((f) => f.category !== currentSpec.category),
    ];
    let bestDelta = Infinity;
    for (const candSpec of prioritized.slice(0, 6)) {
      const testRoom: LightingRoom = { ...room, luminaireId: candSpec.id, placementMode: 'auto' };
      const testLums = autoPlaceLuminairesForRoom(testRoom, daylight);
      const testSum = computePhotometricGrid([testRoom], testLums, {
        scenario: 'night',
        northAngleDeg: daylight.northAngleDeg,
        artificialLightsOn: true,
      });
      const testAvg = testSum.rooms[0]?.eAvg ?? 0;
      if (testAvg >= room.targetLux * 0.92 && testAvg <= room.targetLux * 1.25) {
        const delta = Math.abs(testAvg - room.targetLux * 1.06);
        if (delta < bestDelta) {
          bestDelta = delta;
          suggestedFixture = candSpec;
        }
      }
    }
    oversizedWarning = suggestedFixture
      ? `El artefacto actual excede el objetivo (${nightAvgLux} lx). Sugerencia: ${suggestedFixture.brand} ${suggestedFixture.code} (${suggestedFixture.lumens} lm).`
      : `El artefacto elegido entrega más flujo del necesario (${nightAvgLux} lx vs ${room.targetLux} lx).`;
  }

  return {
    luminaires: optimized,
    nightAvgLux,
    dayAvgLux,
    nightUniformityU0,
    daylightSavingsPct,
    circuits,
    oversizedWarning,
    suggestedFixture,
  };
}

export function createManualLuminaire(
  room: LightingRoom,
  x: number,
  y: number,
  fixtureId?: string,
  customFixtures: LuminaireSpec[] = []
): PlacedLuminaire {
  const fixture = getFixture(fixtureId || room.luminaireId, customFixtures);
  const z = getEffectiveMountHeight(room, fixture);
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: `${room.id}-man-${suffix}`,
    roomId: room.id,
    fixtureId: fixture.id,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    z,
    watts: fixture.watts,
    lumens: fixture.lumens,
    kelvin: fixture.kelvin,
    beamAngleDeg: fixture.beamAngleDeg,
    shape: fixture.shape,
    circuitId: 'C1',
    ...(fixture.iesCandelaCurve ? { iesCandelaCurve: fixture.iesCandelaCurve } : {}),
  };
}

/** Devuelve las luminarias vigentes del recinto (manuales exactas o calculadas automáticamente). */
export function getRoomLuminaires(room: LightingRoom, daylight?: DaylightConfig): PlacedLuminaire[] {
  if (room.placementMode === 'manual') {
    return room.manualLuminaires || [];
  }
  return autoPlaceLuminairesForRoom(room, daylight);
}

export function autoPlaceAllRooms(rooms: LightingRoom[], daylight?: DaylightConfig): PlacedLuminaire[] {
  return rooms.flatMap((r) => getRoomLuminaires(r, daylight));
}

const CARDINAL_LIST: CardinalOrientation[] = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

/** Calcula geometría 3D de una ventana sobre la arista `wallIndex` del recinto y su orientación cardinal. */
export function getWindowWorldGeometry(
  room: LightingRoom,
  win: RoomWindow,
  northAngleDeg = 0
): WindowWorldGeometry | null {
  const poly = buildRoomPolygon(room);
  if (poly.length < 3) return null;

  const idx = ((Math.floor(win.wallIndex) % poly.length) + poly.length) % poly.length;
  const wA = poly[idx];
  const wB = poly[(idx + 1) % poly.length];
  const wallLen = Math.hypot(wB.x - wA.x, wB.y - wA.y);
  if (wallLen < 0.5) return null;

  const ux = (wB.x - wA.x) / wallLen;
  const uy = (wB.y - wA.y) / wallLen;
  const effWidth = Math.max(0.35, Math.min(wallLen - 0.2, win.widthM));
  const sillZ = Math.max(0.1, Math.min(room.heightM - 0.4, win.sillHeightM));
  const effHeight = Math.max(0.35, Math.min(room.heightM - sillZ - 0.05, win.heightM));

  const clampedOffset = Math.max(0.08, Math.min(0.92, win.offsetFrac));
  const centerDist = Math.max(
    effWidth / 2 + 0.08,
    Math.min(wallLen - effWidth / 2 - 0.08, clampedOffset * wallLen)
  );

  const a = { x: wA.x + ux * (centerDist - effWidth / 2), y: wA.y + uy * (centerDist - effWidth / 2) };
  const b = { x: wA.x + ux * (centerDist + effWidth / 2), y: wA.y + uy * (centerDist + effWidth / 2) };
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const cz = sillZ + effHeight * 0.65;

  // Detectar normal interior probando un pequeño paso perpendicular
  const testPt = { x: cx - uy * 0.14, y: cy + ux * 0.14 };
  const inFirst = pointInPolygon(testPt, poly);
  const inNx = inFirst ? -uy : uy;
  const inNy = inFirst ? ux : -ux;
  const outNx = -inNx;
  const outNy = -inNy;

  // En planta 2D (-Y es arriba = Norte cuando northAngleDeg = 0)
  const rawAz = (Math.atan2(outNx, -outNy) * 180) / Math.PI;
  const azimuthDeg = ((rawAz - northAngleDeg) % 360 + 360) % 360;
  const orientation = CARDINAL_LIST[Math.round(azimuthDeg / 45) % 8];

  return {
    win,
    a,
    b,
    cx,
    cy,
    cz,
    sillZ,
    topZ: sillZ + effHeight,
    effWidth,
    effHeight,
    areaM2: Number((effWidth * effHeight).toFixed(2)),
    inNx,
    inNy,
    azimuthDeg,
    orientation,
  };
}

function getExteriorWindowLux(scenario: DaylightConfig['scenario'], azimuthDeg: number): number {
  if (scenario === 'night') return 0;
  if (scenario === 'overcast') return 6500;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  if (scenario === 'clear_morning') {
    const sunAlign = Math.max(0, Math.cos(rad(azimuthDeg - 80)));
    return 5500 + 19000 * sunAlign;
  }
  if (scenario === 'clear_afternoon') {
    const sunAlign = Math.max(0, Math.cos(rad(azimuthDeg - 280)));
    return 6000 + 19000 * sunAlign;
  }
  // clear_noon (Hemisferio Sur: sol en cuadrante Norte = 0°)
  const sunAlign = Math.max(0, Math.cos(rad(azimuthDeg)));
  return 7500 + 22000 * sunAlign;
}

/**
 * Resuelve la malla fotométrica punto-a-punto sobre el plano de trabajo
 * combinando iluminación artificial (ley inversa² + coseno + obstáculos + conmutación automática por circuitos)
 * e iluminación natural por ventanas.
 */
export function computePhotometricGrid(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  daylight: DaylightConfig = DEFAULT_DAYLIGHT
): PhotometricSummary {
  const cells: PhotometricCell[] = [];
  const stats: RoomPhotometricStats[] = [];
  let totalWatts = 0;
  let totalInstalledWatts = 0;
  let totalLumsActive = 0;
  let globalMaxLux = 100;

  const isEmerg = Boolean(daylight.emergencyMode);
  const isDaytime = !isEmerg && daylight.scenario !== 'night';
  const artOn = isEmerg || daylight.artificialLightsOn !== false;
  const autoDaylight = !isEmerg && isDaytime && daylight.autoDaylightControl !== false;
  const overrides = daylight.circuitOverrides || {};
  const extRefLux = isEmerg ? 0 : daylight.scenario === 'overcast' ? 6500 : daylight.scenario === 'night' ? 0 : 18000;

  for (const room of rooms) {
    const poly = buildRoomPolygon(room);
    const bounds = getRoomBounds(room);
    const area = Math.max(1, polygonArea(poly));
    const fixture = getFixture(room.luminaireId);
    const mountZ = getEffectiveMountHeight(room, fixture);
    const roomLums = luminaires.filter(
      (l) => l.roomId === room.id && (!isEmerg || getFixture(l.fixtureId).category === 'emergencia')
    );

    const cellSize = bounds.spanX * bounds.spanY > 180 ? 0.9 : 0.65;
    const cols = Math.max(4, Math.round(bounds.spanX / cellSize));
    const rows = Math.max(4, Math.round(bounds.spanY / cellSize));
    const stepX = bounds.spanX / cols;
    const stepY = bounds.spanY / rows;

    const obstacles = room.obstacles || [];
    const shadowBoxes = obstacles
      .filter((obs) => obs.castsShadow !== false)
      .map((obs) => getObstacleWorldBox(room, obs));
    const solidBoxes = obstacles
      .map((obs) => getObstacleWorldBox(room, obs))
      .filter((box) => box.minZ <= room.workPlaneM && box.maxZ > room.workPlaneM + 0.05);

    const winGeoms = (room.windows || [])
      .map((w) => getWindowWorldGeometry(room, w, daylight.northAngleDeg))
      .filter((wg): wg is WindowWorldGeometry => wg !== null);

    // Agrupar luminarias del recinto por circuito (C1 / C2 / C3)
    const presentCircuitIds = CIRCUIT_IDS.filter((cid) =>
      roomLums.some((l) => (l.circuitId || 'C1') === cid)
    );
    const activeCircuitIds: CircuitZoneId[] = presentCircuitIds.length > 0 ? presentCircuitIds : ['C1'];
    const circuitLumsMap = new Map<CircuitZoneId, PlacedLuminaire[]>();
    for (const cid of activeCircuitIds) {
      circuitLumsMap.set(
        cid,
        roomLums.filter((l) => (l.circuitId || 'C1') === cid)
      );
    }

    const bounceFactor = computeInterReflectionFactor(room);
    const circuitBounce = new Map<CircuitZoneId, number>();
    for (const cid of activeCircuitIds) {
      const cLums = circuitLumsMap.get(cid) || [];
      const lumensSum = cLums.reduce((s, l) => s + l.lumens, 0);
      circuitBounce.set(cid, ((lumensSum * room.maintenanceFactor) / area) * bounceFactor);
    }

    // 1. Precalcular vectores por celda: luz natural + contribución directa por cada circuito (un solo ray-cast)
    const validCells: { gx: number; gy: number }[] = [];
    const dayLuxArr: number[] = [];
    const circuitDirectArr = new Map<CircuitZoneId, number[]>();
    const circuitVisibleArr = new Map<CircuitZoneId, number[]>();
    for (const cid of activeCircuitIds) {
      circuitDirectArr.set(cid, []);
      circuitVisibleArr.set(cid, []);
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gx = bounds.minX + (c + 0.5) * stepX;
        const gy = bounds.minY + (r + 0.5) * stepY;
        if (!pointInPolygon({ x: gx, y: gy }, poly)) continue;
        if (solidBoxes.some((b) => gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY)) continue;

        validCells.push({ gx, gy });

        if (artOn) {
          for (const cid of activeCircuitIds) {
            const cLums = circuitLumsMap.get(cid) || [];
            let dir = 0;
            let vis = 0;
            for (const l of cLums) {
              const occluded =
                shadowBoxes.length > 0 &&
                shadowBoxes.some((b) => raySegmentIntersectsAabb(l.x, l.y, l.z, gx, gy, room.workPlaneM, b));
              if (!occluded) vis += 1;
              dir += computeLuminaireDirectLux(l, gx, gy, room.workPlaneM, room.maintenanceFactor, occluded);
            }
            circuitDirectArr.get(cid)!.push(dir);
            circuitVisibleArr.get(cid)!.push(vis);
          }
        } else {
          for (const cid of activeCircuitIds) {
            circuitDirectArr.get(cid)!.push(0);
            circuitVisibleArr.get(cid)!.push(0);
          }
        }

        let cellDayLux = 0;
        if (isDaytime && winGeoms.length > 0) {
          for (const wg of winGeoms) {
            const vx = gx - wg.cx;
            const vy = gy - wg.cy;
            const vz = room.workPlaneM - wg.cz;
            const dotIn = vx * wg.inNx + vy * wg.inNy;
            if (dotIn <= 0.05) continue;

            const occludedDay =
              shadowBoxes.length > 0 &&
              shadowBoxes.some((b) => raySegmentIntersectsAabb(wg.cx, wg.cy, wg.cz, gx, gy, room.workPlaneM, b));
            const skyExtLux = getExteriorWindowLux(daylight.scenario, wg.azimuthDeg);
            const d2 = Math.max(0.8, vx * vx + vy * vy + vz * vz);
            const d = Math.sqrt(d2);
            const cosWall = Math.max(0.05, dotIn / d);
            const cosWp = Math.max(0.18, Math.abs(vz) / d);
            const directDay =
              (skyExtLux * wg.areaM2 * wg.win.transmittance * 0.24 * cosWall * cosWp) / (Math.PI * d2);
            const rhoFloor = room.reflectanceFloor ?? 0.2;
            const ambientDay =
              skyExtLux *
              (wg.areaM2 / area) *
              wg.win.transmittance *
              0.045 *
              (room.reflectanceWall * 0.75 + room.reflectanceCeiling * 0.25 + rhoFloor * 0.35 + 0.22);
            cellDayLux += occludedDay ? directDay * 0.12 + ambientDay * 0.55 : directDay + ambientDay;
          }
        }
        dayLuxArr.push(cellDayLux);
      }
    }

    // 2. Determinar estado ON/OFF de cada circuito (Automático Día/Noche por Daylight Harvesting + overrides manuales)
    const installedWatts = roomLums.reduce((s, l) => s + l.watts, 0);
    const circuitOnMap = new Map<CircuitZoneId, boolean>();
    const circuitReasonMap = new Map<CircuitZoneId, string>();
    const circuitManualMap = new Map<CircuitZoneId, boolean>();

    if (!artOn) {
      for (const cid of activeCircuitIds) {
        circuitOnMap.set(cid, false);
        circuitReasonMap.set(cid, 'Luz artificial OFF');
      }
    } else if (isEmerg) {
      for (const cid of activeCircuitIds) {
        circuitOnMap.set(cid, true);
        circuitReasonMap.set(cid, 'Emergencia');
      }
    } else {
      // Identificar overrides manuales primero
      const autoDecideIds: CircuitZoneId[] = [];
      for (const cid of activeCircuitIds) {
        const key = `${room.id}:${cid}`;
        if (typeof overrides[key] === 'boolean') {
          circuitOnMap.set(cid, overrides[key]);
          circuitManualMap.set(cid, true);
          circuitReasonMap.set(cid, 'Manual');
        } else if (autoDaylight && winGeoms.length > 0 && validCells.length > 0 && roomLums.length > 0) {
          autoDecideIds.push(cid);
        } else {
          circuitOnMap.set(cid, true);
          circuitReasonMap.set(cid, isDaytime ? 'Encendido' : 'Nocturno (IRAM)');
        }
      }

      // Evaluar las 2^k combinaciones (k <= 3 -> máx 8 combinaciones, <0.1 ms) para elegir el encendido diurno óptimo
      if (autoDecideIds.length > 0) {
        const k = autoDecideIds.length;
        const totalMasks = 1 << k;
        let bestMask = totalMasks - 1;
        let bestMaskScore = Infinity;

        for (let mask = 0; mask < totalMasks; mask++) {
          const testOn = new Map<CircuitZoneId, boolean>(circuitOnMap);
          for (let bit = 0; bit < k; bit++) {
            testOn.set(autoDecideIds[bit], Boolean(mask & (1 << bit)));
          }

          let maskBounce = 0;
          let maskWatts = 0;
          let maskLumCount = 0;
          for (const cid of activeCircuitIds) {
            if (!testOn.get(cid)) continue;
            maskBounce += circuitBounce.get(cid) || 0;
            const cLums = circuitLumsMap.get(cid) || [];
            maskWatts += cLums.reduce((s, l) => s + l.watts, 0);
            maskLumCount += cLums.length;
          }

          let sumL = 0;
          let minL = Infinity;
          for (let i = 0; i < validCells.length; i++) {
            let dir = 0;
            let vis = 0;
            for (const cid of activeCircuitIds) {
              if (!testOn.get(cid)) continue;
              dir += circuitDirectArr.get(cid)![i];
              vis += circuitVisibleArr.get(cid)![i];
            }
            const effB = maskLumCount > 0 && vis === 0 ? maskBounce * 0.48 : maskBounce;
            const lux = dir + effB + dayLuxArr[i];
            sumL += lux;
            if (lux < minL) minL = lux;
          }

          const avgL = sumL / validCells.length;
          const target = Math.max(50, room.targetLux);
          const ratio = avgL / target;

          let pen = 0;
          if (ratio < 0.94) {
            const def = 0.94 - ratio;
            pen += 90 + def * def * 1400 + def * 160;
          } else if (ratio > 1.18) {
            const exc = ratio - 1.18;
            pen += exc * exc * 380 + exc * 90;
          } else {
            pen += Math.abs(ratio - 1.04) * 18;
          }
          // Evitar dejar sectores interiores muy oscuros cuando otro circuito puede cubrirlos
          if (minL < target * 0.35) {
            pen += ((target * 0.35 - minL) / target) * 65;
          }
          // Incentivar ahorro de potencia activa cuando el nivel fotométrico cumple
          pen += (maskWatts / Math.max(1, installedWatts)) * 16;

          if (pen < bestMaskScore) {
            bestMaskScore = pen;
            bestMask = mask;
          }
        }

        for (let bit = 0; bit < k; bit++) {
          const cid = autoDecideIds[bit];
          const isOn = Boolean(bestMask & (1 << bit));
          circuitOnMap.set(cid, isOn);
          circuitReasonMap.set(cid, isOn ? 'Refuerzo interior' : 'Ahorro luz natural');
        }
      }
    }

    // 3. Ensamblar celdas finales y métricas fotométricas reales con los circuitos activos
    const litLums = roomLums.filter((l) => Boolean(circuitOnMap.get(l.circuitId || 'C1')));
    const totalActiveBounce = activeCircuitIds.reduce(
      (s, cid) => s + (circuitOnMap.get(cid) ? circuitBounce.get(cid) || 0 : 0),
      0
    );

    let sumLux = 0;
    let sumDayLux = 0;
    let countCells = 0;
    let shadowedCellCount = 0;
    let minLux = Infinity;
    let maxLux = 0;

    for (let i = 0; i < validCells.length; i++) {
      const { gx, gy } = validCells[i];
      let directLux = 0;
      let visibleCount = 0;
      if (artOn && litLums.length > 0) {
        for (const cid of activeCircuitIds) {
          if (!circuitOnMap.get(cid)) continue;
          directLux += circuitDirectArr.get(cid)![i];
          visibleCount += circuitVisibleArr.get(cid)![i];
        }
      }
      const cellDayLux = dayLuxArr[i];
      if (artOn && litLums.length > 0 && visibleCount < litLums.length) shadowedCellCount += 1;
      const effectiveBounce =
        artOn && litLums.length > 0 && visibleCount === 0 ? totalActiveBounce * 0.48 : totalActiveBounce;
      const totalLux = Math.round(directLux + effectiveBounce + cellDayLux);
      const dayRounded = Math.round(cellDayLux);

      cells.push({
        roomId: room.id,
        x: gx,
        y: gy,
        size: Math.min(stepX, stepY),
        lux: totalLux,
        daylightLux: dayRounded,
      });
      sumLux += totalLux;
      sumDayLux += dayRounded;
      countCells += 1;
      if (totalLux < minLux) minLux = totalLux;
      if (totalLux > maxLux) maxLux = totalLux;
      if (totalLux > globalMaxLux) globalMaxLux = totalLux;
    }

    const eAvg = countCells > 0 ? Math.round(sumLux / countCells) : 0;
    const eAvgDaylight = countCells > 0 ? Math.round(sumDayLux / countCells) : 0;
    const eMin = countCells > 0 && Number.isFinite(minLux) ? minLux : 0;
    const u0 = eAvg > 0 ? Number((eMin / eAvg).toFixed(2)) : 0;
    const shadowedPercent = countCells > 0 ? Math.round((shadowedCellCount / countCells) * 100) : 0;
    const activeWatts = artOn ? litLums.reduce((s, l) => s + l.watts, 0) : 0;
    const daylightSavingsPct =
      installedWatts > 0 && artOn && isDaytime
        ? Math.max(0, Math.round(((installedWatts - activeWatts) / installedWatts) * 100))
        : 0;

    const windowAreaM2 = Number(winGeoms.reduce((s, w) => s + w.areaM2, 0).toFixed(2));
    const daylightFactorPct = extRefLux > 0 ? Number(((eAvgDaylight / extRefLux) * 100).toFixed(1)) : 0;
    const powerDensityWm2 = Number((activeWatts / area).toFixed(2));
    const powerDensityPer100Lx = eAvg > 0 ? Number(((powerDensityWm2 / eAvg) * 100).toFixed(2)) : 0;
    const maxUgrLimit = room.targetLux >= 500 ? 19 : room.targetLux >= 300 ? 22 : 25;
    let estimatedUgr = 10;
    if (artOn && litLums.length > 0 && !isEmerg) {
      const hEye = Math.max(0.6, mountZ - 1.2);
      const lb = Math.max(5, (Math.max(20, eAvg) * Math.max(0.2, room.reflectanceWall)) / Math.PI);
      const omega = Math.min(0.18, 0.25 / Math.max(0.8, hEye * hEye + area * 0.12));
      const posFactor = Math.max(1.35, 2.15 - (hEye - 1.5) * 0.14);
      let glareSum = 0;
      for (const l of litLums) {
        const halfRad = Math.min(1.3, ((l.beamAngleDeg || 100) * Math.PI) / 360);
        const lumCd = Math.max(300, (l.lumens / 0.28) * Math.sin(halfRad) * 0.45);
        glareSum += (lumCd * lumCd * omega) / (posFactor * posFactor);
      }
      const rawUgr = glareSum > 0 ? 8 * Math.log10((0.25 / lb) * glareSum) : 10;
      estimatedUgr = Number(Math.max(10, Math.min(30, rawUgr)).toFixed(1));
    }
    const ugrCompliant = estimatedUgr <= maxUgrLimit;

    const circuitsStatus: RoomCircuitStatus[] = presentCircuitIds.map((cid) => {
      const cLums = circuitLumsMap.get(cid) || [];
      return {
        id: cid,
        label: getCircuitDisplayLabel(cid, presentCircuitIds.length, winGeoms.length > 0),
        count: cLums.length,
        watts: cLums.reduce((s, l) => s + l.watts, 0),
        isOn: Boolean(circuitOnMap.get(cid)),
        isManualOverride: Boolean(circuitManualMap.get(cid)),
        autoReason: circuitReasonMap.get(cid),
      };
    });

    totalWatts += activeWatts;
    totalInstalledWatts += installedWatts;
    totalLumsActive += roomLums.length;

    stats.push({
      roomId: room.id,
      roomName: room.name,
      areaM2: Number(area.toFixed(1)),
      luminaireCount: roomLums.length,
      activeLuminaireCount: litLums.length,
      eAvg,
      eMin,
      eMax: maxLux,
      uniformityU0: u0,
      totalWatts: activeWatts,
      installedWatts,
      daylightSavingsPct,
      circuits: circuitsStatus,
      targetLux: isEmerg ? (daylight.emergencyMinLux ?? 1) : room.targetLux,
      compliant: isEmerg
        ? eMin >= (daylight.emergencyMinLux ?? 1) && roomLums.length > 0
        : eAvg >= room.targetLux * 0.92,
      obstacleCount: obstacles.length,
      shadowedPercent,
      eAvgDaylight,
      daylightFactorPct,
      windowCount: winGeoms.length,
      windowAreaM2,
      mountHeightM: mountZ,
      powerDensityWm2,
      powerDensityPer100Lx,
      estimatedUgr,
      maxUgrLimit,
      ugrCompliant,
    });
  }

  const globalSavingsPct =
    totalInstalledWatts > 0 && artOn && isDaytime
      ? Math.max(0, Math.round(((totalInstalledWatts - totalWatts) / totalInstalledWatts) * 100))
      : 0;

  return {
    cells,
    rooms: stats,
    totalWatts,
    installedWatts: totalInstalledWatts,
    daylightSavingsPct: globalSavingsPct,
    totalAmps220: Number((totalWatts / 220).toFixed(1)),
    totalLuminaires: totalLumsActive,
    globalMaxLux,
  };
}

/**
 * Genera automáticamente un Netlist completo de Tablero Seccional de Iluminación
 * (Acometida + Interruptor General Q0 + Diferencial ID1 + Térmica + Llave + Carga por Recinto/Circuito).
 * Si un recinto posee circuitos zonificados Día/Noche (C1 Ventana / C2 Interior), genera comandos independientes.
 */
export function buildLightingPanelNetlist(rooms: LightingRoom[], luminaires: PlacedLuminaire[]): Netlist {
  const nodes: Component[] = [
    { id: 'src_light', tag: 'RED_3F', category: 'power_source_ac', symbolId: 'power-source-3ph', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 140, y: 20 },
    { id: 'q0_main', tag: 'Q0', category: 'mcb_2p', symbolId: 'mcb-2p', state: { closed: true, irAmps: 25 }, dinWidthMm: 36, powerLossW: 2.5, thermalZone: 'protection', mountType: 'din_rail', x: 160, y: 120 },
    { id: 'id1', tag: 'ID1', category: 'rcd_2p', symbolId: 'rcd-2p', state: { closed: true, irAmps: 25 }, dinWidthMm: 36, powerLossW: 2.0, thermalZone: 'protection', mountType: 'din_rail', x: 160, y: 230 },
    { id: 'n_bus', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', x: 170, y: 520 },
  ];

  const wires: Wire[] = [
    { fromNode: 'src_light', fromPin: 'L1', toNode: 'q0_main', toPin: '1' },
    { fromNode: 'src_light', fromPin: 'N', toNode: 'q0_main', toPin: '3' },
    { fromNode: 'q0_main', fromPin: '2', toNode: 'id1', toPin: '1' },
    { fromNode: 'q0_main', fromPin: '4', toNode: 'id1', toPin: '3' },
    { fromNode: 'id1', fromPin: '4', toNode: 'n_bus', toPin: 'N' },
  ];

  let branchIdx = 0;
  rooms.forEach((room, rIdx) => {
    const lums = luminaires.filter((l) => l.roomId === room.id);
    const zoneIds = CIRCUIT_IDS.filter((cid) => lums.some((l) => (l.circuitId || 'C1') === cid));
    const effectiveZones: CircuitZoneId[] = zoneIds.length > 0 ? zoneIds : ['C1'];
    const multiZone = effectiveZones.length > 1;
    const hasWins = (room.windows?.length || 0) > 0;

    effectiveZones.forEach((cid, zIdx) => {
      const zLums = multiZone ? lums.filter((l) => (l.circuitId || 'C1') === cid) : lums;
      const totalW = zLums.reduce((s, l) => s + l.watts, 0);
      const amps = Math.max(1, totalW / 220);
      const breakerIn = amps > 10 ? 16 : 10;
      const colX = 360 + branchIdx * 135;
      const suffix = multiZone ? String.fromCharCode(97 + zIdx) : '';
      const qId = `q_r${rIdx + 1}${suffix}`;
      const sId = `sa_r${rIdx + 1}${suffix}`;
      const hId = `h_r${rIdx + 1}${suffix}`;
      const zoneLabel = multiZone
        ? `${room.name} (${getCircuitDisplayLabel(cid, effectiveZones.length, hasWins)})`
        : room.name;

      nodes.push(
        {
          id: qId, tag: `Q${rIdx + 1}${suffix.toUpperCase()}`, category: 'mcb_1p', symbolId: 'mcb-1p',
          state: { closed: true, irAmps: breakerIn }, dinWidthMm: 18, powerLossW: 1.4, thermalZone: 'protection', mountType: 'din_rail', x: colX, y: 120,
        },
        {
          id: sId, tag: `SA${rIdx + 1}${suffix.toUpperCase()}`, category: 'selector_switch', symbolId: 'selector-switch',
          state: { closed: false, pressed: false, actuated: false }, dinWidthMm: 22, powerLossW: 0.2, thermalZone: 'control_logic', mountType: 'panel_door', x: colX, y: 240,
        },
        {
          id: hId, tag: `H${rIdx + 1}${suffix.toUpperCase()}`, category: 'pilot_light', symbolId: 'pilot-light',
          state: { color: branchIdx % 2 === 0 ? 'amber' : 'green', lit: false, roomName: zoneLabel, powerW: totalW, fixtures: zLums.length },
          dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: colX, y: 370,
        }
      );

      wires.push(
        { fromNode: 'id1', fromPin: '2', toNode: qId, toPin: '1' },
        { fromNode: qId, fromPin: '2', toNode: sId, toPin: '3' },
        { fromNode: sId, fromPin: '4', toNode: hId, toPin: 'X1' },
        { fromNode: hId, fromPin: 'X2', toNode: 'n_bus', toPin: 'N' }
      );
      branchIdx += 1;
    });
  });

  return {
    name: `Tablero Seccional Iluminación (${branchIdx} Circuitos)`,
    description: `Generado desde Luminotecnia 3D · ${luminaires.length} luminarias · ${luminaires.reduce((s, l) => s + l.watts, 0)}W`,
    sheets: [{ id: 'sheet-1', name: 'Hoja 1: Tablero Iluminación' }],
    nodes,
    wires,
  };
}
