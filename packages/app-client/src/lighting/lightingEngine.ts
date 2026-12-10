import type { Component, Netlist, Wire } from '@cad/shared-schemas';
import {
  LUMINAIRE_CATALOG,
  type CardinalOrientation,
  type DaylightConfig,
  type LightingRoom,
  type LuminaireSpec,
  type PhotometricCell,
  type PhotometricSummary,
  type PlacedLuminaire,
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

const DEFAULT_DAYLIGHT: DaylightConfig = {
  scenario: 'night',
  northAngleDeg: 0,
  artificialLightsOn: true,
};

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

/** Determina si una luminaria montada a altura mountZ colisiona con algún obstáculo del recinto. */
export function isPointBlockedByObstacle(
  pt: Point2D,
  mountZ: number,
  room: LightingRoom,
  marginM = 0.35
): boolean {
  const obstacles = room.obstacles;
  if (!obstacles || obstacles.length === 0) return false;

  for (const obs of obstacles) {
    const box = getObstacleWorldBox(room, obs);
    const interferesVertically = obs.blocksLuminaire || box.maxZ >= mountZ - 0.35;
    if (!interferesVertically) continue;

    if (
      pt.x >= box.minX - marginM &&
      pt.x <= box.maxX + marginM &&
      pt.y >= box.minY - marginM &&
      pt.y <= box.maxY + marginM
    ) {
      return true;
    }
  }
  return false;
}

const LOCAL_AVOID_OFFSETS: Point2D[] = [
  { x: 0.65, y: 0 },
  { x: -0.65, y: 0 },
  { x: 0, y: 0.65 },
  { x: 0, y: -0.65 },
  { x: 0.65, y: 0.65 },
  { x: -0.65, y: 0.65 },
  { x: 0.65, y: -0.65 },
  { x: -0.65, y: -0.65 },
];

function resolveValidPlacementPoint(
  pt: Point2D,
  poly: Point2D[],
  mountZ: number,
  room: LightingRoom,
  minWallMargin: number
): Point2D | null {
  if (!pointInPolygon(pt, poly, minWallMargin)) return null;
  if (!isPointBlockedByObstacle(pt, mountZ, room)) return pt;

  for (const off of LOCAL_AVOID_OFFSETS) {
    const shifted = { x: pt.x + off.x, y: pt.y + off.y };
    if (pointInPolygon(shifted, poly, minWallMargin) && !isPointBlockedByObstacle(shifted, mountZ, room)) {
      return shifted;
    }
  }
  return null;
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
  const reflBonus = (room.reflectanceCeiling - 0.7) * 0.2 + (room.reflectanceWall - 0.5) * 0.15;
  const cu = Math.max(0.42, Math.min(0.86, 0.38 + 0.16 * Math.min(2.6, kIndex) + reflBonus));
  return { kIndex, cu };
}

/**
 * Automatiza la ubicación 3D de luminarias dentro de cualquier recinto (Rect, L, U, T, Trapecio, Ochava o Libre)
 * respetando altura de montaje editable y evitando obstáculos.
 */
export function autoPlaceLuminairesForRoom(room: LightingRoom): PlacedLuminaire[] {
  const fixture = getFixture(room.luminaireId);
  const poly = buildRoomPolygon(room);
  const bounds = getRoomBounds(room);
  const area = Math.max(2, polygonArea(poly));
  const mountZ = getEffectiveMountHeight(room, fixture);
  const { cu } = estimateUtilizationFactor(room, area, bounds, mountZ);
  const Hm = Math.max(0.6, mountZ - room.workPlaneM);
  const bx0 = bounds.minX;
  const by0 = bounds.minY;
  const L = Math.max(2, bounds.spanX);
  const W = Math.max(2, bounds.spanY);
  const pts: Point2D[] = [];

  const totalLumensReq = (room.targetLux * area) / Math.max(0.2, cu * room.maintenanceFactor);
  const targetCount = Math.max(1, Math.ceil(totalLumensReq / Math.max(200, fixture.lumens)));
  const bboxRatio = Math.max(0.28, area / (L * W));

  if (room.method === 'max_spacing') {
    const sMax = Math.max(1.2, fixture.maxShr * Hm);
    const cols = Math.max(1, Math.ceil(L / sMax));
    const rows = Math.max(1, Math.ceil(W / sMax));
    const dx = L / cols;
    const dy = W / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const pt = { x: bx0 + (c + 0.5) * dx, y: by0 + (r + 0.5) * dy };
        const valid = resolveValidPlacementPoint(pt, poly, mountZ, room, 0.35);
        if (valid) pts.push(valid);
      }
    }
  } else if (room.method === 'staggered_hex') {
    const fullCount = Math.max(2, Math.ceil(targetCount / bboxRatio));
    const cols = Math.max(2, Math.round(Math.sqrt((fullCount * L) / W)));
    const rows = Math.max(2, Math.ceil(fullCount / cols));
    const dx = L / cols;
    const dy = W / rows;
    for (let r = 0; r < rows; r++) {
      const shiftX = r % 2 === 1 ? dx * 0.35 : -dx * 0.15;
      for (let c = 0; c < cols; c++) {
        const rawX = bx0 + (c + 0.5) * dx + shiftX;
        const clampedX = Math.max(bx0 + 0.55, Math.min(bx0 + L - 0.55, rawX));
        const pt = { x: clampedX, y: by0 + (r + 0.5) * dy };
        const valid = resolveValidPlacementPoint(pt, poly, mountZ, room, 0.35);
        if (valid && !pts.some((p) => Math.hypot(p.x - valid.x, p.y - valid.y) < 0.7)) {
          pts.push(valid);
        }
      }
    }
  } else if (room.method === 'perimeter_focus') {
    const step = Math.max(1.6, Math.min(3.4, Hm * 0.9));
    const inset = 0.95;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const countSeg = Math.max(1, Math.floor(segLen / step));
      const ux = (b.x - a.x) / Math.max(1e-6, segLen);
      const uy = (b.y - a.y) / Math.max(1e-6, segLen);
      const midTest1 = { x: (a.x + b.x) / 2 - uy * inset, y: (a.y + b.y) / 2 + ux * inset };
      const sign = pointInPolygon(midTest1, poly) ? 1 : -1;
      for (let k = 0; k < countSeg; k++) {
        const t = (k + 0.5) / countSeg;
        const cand = {
          x: a.x + ux * segLen * t - uy * inset * sign,
          y: a.y + uy * segLen * t + ux * inset * sign,
        };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.3);
        if (valid && !pts.some((p) => Math.hypot(p.x - valid.x, p.y - valid.y) < 1.15)) {
          pts.push(valid);
        }
      }
    }
    const gx = Math.max(1, Math.floor((L - 2.4) / 3));
    const gy = Math.max(1, Math.floor((W - 2.4) / 3));
    for (let r = 0; r < gy; r++) {
      for (let c = 0; c < gx; c++) {
        const cand = {
          x: bx0 + 1.5 + ((c + 0.5) * Math.max(1, L - 3)) / gx,
          y: by0 + 1.5 + ((r + 0.5) * Math.max(1, W - 3)) / gy,
        };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.7);
        if (valid && !pts.some((p) => Math.hypot(p.x - valid.x, p.y - valid.y) < 1.2)) {
          pts.push(valid);
        }
      }
    }
  } else if (room.method === 'task_zone') {
    const tz = room.taskZone;
    const tx0 = bx0 + tz.xFrac * L;
    const ty0 = by0 + tz.yFrac * W;
    const tw = Math.max(1.5, tz.wFrac * L);
    const td = Math.max(1.5, tz.dFrac * W);
    const taskTargetCount = Math.max(2, Math.ceil(targetCount * 0.65));
    const tCols = Math.max(1, Math.round(Math.sqrt((taskTargetCount * tw) / td)));
    const tRows = Math.max(1, Math.ceil(taskTargetCount / tCols));
    for (let r = 0; r < tRows; r++) {
      for (let c = 0; c < tCols; c++) {
        const cand = { x: tx0 + ((c + 0.5) * tw) / tCols, y: ty0 + ((r + 0.5) * td) / tRows };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.3);
        if (valid) pts.push(valid);
      }
    }
    const ambCols = Math.max(2, Math.round(L / 4));
    const ambRows = Math.max(2, Math.round(W / 4));
    for (let r = 0; r < ambRows; r++) {
      for (let c = 0; c < ambCols; c++) {
        const cand = { x: bx0 + ((c + 0.5) * L) / ambCols, y: by0 + ((r + 0.5) * W) / ambRows };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.4);
        if (valid && !pts.some((p) => Math.hypot(p.x - valid.x, p.y - valid.y) < 1.4)) {
          pts.push(valid);
        }
      }
    }
  } else {
    // 1. Grilla Método Lúmenes (IRAM-AADL)
    const fullCount = Math.max(1, Math.ceil(targetCount / bboxRatio));
    const cols = Math.max(1, Math.round(Math.sqrt((fullCount * L) / W)));
    const rows = Math.max(1, Math.ceil(fullCount / cols));
    const dx = L / cols;
    const dy = W / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cand = { x: bx0 + (c + 0.5) * dx, y: by0 + (r + 0.5) * dy };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.3);
        if (valid) pts.push(valid);
      }
    }
  }

  // Fallback robusto válido dentro del polígono aunque sea irregular o cóncavo
  if (pts.length === 0) {
    outer: for (let rf = 0.2; rf <= 0.85; rf += 0.15) {
      for (let cf = 0.2; cf <= 0.85; cf += 0.15) {
        const cand = { x: bx0 + L * cf, y: by0 + W * rf };
        const valid = resolveValidPlacementPoint(cand, poly, mountZ, room, 0.15);
        if (valid) {
          pts.push(valid);
          break outer;
        }
      }
    }
  }
  if (pts.length === 0) {
    pts.push({ x: bx0 + L * 0.5, y: by0 + W * 0.5 });
  }

  return pts.map((p, idx) => ({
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
    ...(fixture.iesCandelaCurve ? { iesCandelaCurve: fixture.iesCandelaCurve } : {}),
  }));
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
    ...(fixture.iesCandelaCurve ? { iesCandelaCurve: fixture.iesCandelaCurve } : {}),
  };
}

/** Devuelve las luminarias vigentes del recinto (manuales exactas o calculadas automáticamente). */
export function getRoomLuminaires(room: LightingRoom): PlacedLuminaire[] {
  if (room.placementMode === 'manual') {
    return room.manualLuminaires || [];
  }
  return autoPlaceLuminairesForRoom(room);
}

export function autoPlaceAllRooms(rooms: LightingRoom[]): PlacedLuminaire[] {
  return rooms.flatMap((r) => getRoomLuminaires(r));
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
 * combinando iluminación artificial (ley inversa² + coseno + obstáculos) e iluminación natural por ventanas.
 */
export function computePhotometricGrid(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  daylight: DaylightConfig = DEFAULT_DAYLIGHT
): PhotometricSummary {
  const cells: PhotometricCell[] = [];
  const stats: RoomPhotometricStats[] = [];
  let totalWatts = 0;
  let totalLumsActive = 0;
  let globalMaxLux = 100;

  const isEmerg = Boolean(daylight.emergencyMode);
  const isDaytime = !isEmerg && daylight.scenario !== 'night';
  const artOn = isEmerg || daylight.artificialLightsOn !== false;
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

    const bounceLux = artOn
      ? ((roomLums.reduce((s, l) => s + l.lumens, 0) * room.maintenanceFactor) / area) *
        Math.max(0.08, room.reflectanceCeiling * 0.16 + room.reflectanceWall * 0.12)
      : 0;

    let sumLux = 0;
    let sumDayLux = 0;
    let countCells = 0;
    let shadowedCellCount = 0;
    let minLux = Infinity;
    let maxLux = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gx = bounds.minX + (c + 0.5) * stepX;
        const gy = bounds.minY + (r + 0.5) * stepY;
        if (!pointInPolygon({ x: gx, y: gy }, poly)) continue;
        if (solidBoxes.some((b) => gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY)) continue;

        let directLux = 0;
        let visibleCount = 0;
        if (artOn) {
          for (const l of roomLums) {
            const occluded =
              shadowBoxes.length > 0 &&
              shadowBoxes.some((b) => raySegmentIntersectsAabb(l.x, l.y, l.z, gx, gy, room.workPlaneM, b));
            if (!occluded) visibleCount += 1;

            const dz = Math.max(0.5, l.z - room.workPlaneM);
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
            const contrib = ((intensity * cosTheta) / d2) * room.maintenanceFactor;
            directLux += occluded ? contrib * 0.06 : contrib;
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
            const ambientDay =
              skyExtLux * (wg.areaM2 / area) * wg.win.transmittance * 0.045 * (room.reflectanceWall + 0.35);
            cellDayLux += occludedDay ? directDay * 0.12 + ambientDay * 0.55 : directDay + ambientDay;
          }
        }

        if (artOn && roomLums.length > 0 && visibleCount < roomLums.length) shadowedCellCount += 1;
        const effectiveBounce =
          artOn && roomLums.length > 0 && visibleCount === 0 ? bounceLux * 0.48 : bounceLux;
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
    }

    const eAvg = countCells > 0 ? Math.round(sumLux / countCells) : 0;
    const eAvgDaylight = countCells > 0 ? Math.round(sumDayLux / countCells) : 0;
    const eMin = countCells > 0 && Number.isFinite(minLux) ? minLux : 0;
    const u0 = eAvg > 0 ? Number((eMin / eAvg).toFixed(2)) : 0;
    const shadowedPercent = countCells > 0 ? Math.round((shadowedCellCount / countCells) * 100) : 0;
    const watts = artOn ? roomLums.reduce((s, l) => s + l.watts, 0) : 0;
    const windowAreaM2 = Number(winGeoms.reduce((s, w) => s + w.areaM2, 0).toFixed(2));
    const daylightFactorPct = extRefLux > 0 ? Number(((eAvgDaylight / extRefLux) * 100).toFixed(1)) : 0;
    const powerDensityWm2 = Number((watts / area).toFixed(2));
    const powerDensityPer100Lx = eAvg > 0 ? Number(((powerDensityWm2 / eAvg) * 100).toFixed(2)) : 0;
    const maxUgrLimit = room.targetLux >= 500 ? 19 : room.targetLux >= 300 ? 22 : 25;
    let estimatedUgr = 10;
    if (artOn && roomLums.length > 0 && !isEmerg) {
      const hEye = Math.max(0.6, mountZ - 1.2);
      const lb = Math.max(5, (Math.max(20, eAvg) * Math.max(0.2, room.reflectanceWall)) / Math.PI);
      const omega = Math.min(0.18, 0.25 / Math.max(0.8, hEye * hEye + area * 0.12));
      const posFactor = Math.max(1.35, 2.15 - (hEye - 1.5) * 0.14);
      let glareSum = 0;
      for (const l of roomLums) {
        const halfRad = Math.min(1.3, ((l.beamAngleDeg || 100) * Math.PI) / 360);
        const lumCd = Math.max(300, (l.lumens / 0.28) * Math.sin(halfRad) * 0.45);
        glareSum += (lumCd * lumCd * omega) / (posFactor * posFactor);
      }
      const rawUgr = glareSum > 0 ? 8 * Math.log10((0.25 / lb) * glareSum) : 10;
      estimatedUgr = Number(Math.max(10, Math.min(30, rawUgr)).toFixed(1));
    }
    const ugrCompliant = estimatedUgr <= maxUgrLimit;

    totalWatts += watts;
    totalLumsActive += roomLums.length;

    stats.push({
      roomId: room.id,
      roomName: room.name,
      areaM2: Number(area.toFixed(1)),
      luminaireCount: roomLums.length,
      eAvg,
      eMin,
      eMax: maxLux,
      uniformityU0: u0,
      totalWatts: watts,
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

  return {
    cells,
    rooms: stats,
    totalWatts,
    totalAmps220: Number((totalWatts / 220).toFixed(1)),
    totalLuminaires: totalLumsActive,
    globalMaxLux,
  };
}

/**
 * Genera automáticamente un Netlist completo de Tablero Seccional de Iluminación
 * (Acometida + Interruptor General Q0 + Diferencial ID1 + Térmica + Llave + Carga por Recinto).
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

  rooms.forEach((room, idx) => {
    const colX = 360 + idx * 140;
    const lums = luminaires.filter((l) => l.roomId === room.id);
    const totalW = lums.reduce((s, l) => s + l.watts, 0);
    const amps = Math.max(1, totalW / 220);
    const breakerIn = amps > 10 ? 16 : 10;
    const qId = `q_r${idx + 1}`;
    const sId = `sa_r${idx + 1}`;
    const hId = `h_r${idx + 1}`;

    nodes.push(
      {
        id: qId, tag: `Q${idx + 1}`, category: 'mcb_1p', symbolId: 'mcb-1p',
        state: { closed: true, irAmps: breakerIn }, dinWidthMm: 18, powerLossW: 1.4, thermalZone: 'protection', mountType: 'din_rail', x: colX, y: 120,
      },
      {
        id: sId, tag: `SA${idx + 1}`, category: 'selector_switch', symbolId: 'selector-switch',
        state: { closed: false, pressed: false, actuated: false }, dinWidthMm: 22, powerLossW: 0.2, thermalZone: 'control_logic', mountType: 'panel_door', x: colX, y: 240,
      },
      {
        id: hId, tag: `H${idx + 1}`, category: 'pilot_light', symbolId: 'pilot-light',
        state: { color: idx % 2 === 0 ? 'amber' : 'green', lit: false, roomName: room.name, powerW: totalW, fixtures: lums.length },
        dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: colX, y: 370,
      }
    );

    wires.push(
      { fromNode: 'id1', fromPin: '2', toNode: qId, toPin: '1' },
      { fromNode: qId, fromPin: '2', toNode: sId, toPin: '3' },
      { fromNode: sId, fromPin: '4', toNode: hId, toPin: 'X1' },
      { fromNode: hId, fromPin: 'X2', toNode: 'n_bus', toPin: 'N' }
    );
  });

  return {
    name: `Tablero Seccional Iluminación (${rooms.length} Recintos)`,
    description: `Generado desde Luminotecnia 3D · ${luminaires.length} luminarias · ${luminaires.reduce((s, l) => s + l.watts, 0)}W`,
    sheets: [{ id: 'sheet-1', name: 'Hoja 1: Tablero Iluminación' }],
    nodes,
    wires,
  };
}
