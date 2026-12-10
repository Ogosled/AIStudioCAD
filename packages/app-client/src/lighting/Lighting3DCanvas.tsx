import React, { useEffect, useRef, useState } from 'react';
import { Layers, RotateCcw, Crosshair } from 'lucide-react';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import {
  OBSTACLE_PRESETS,
  getSurfaceToneFromReflectance,
  type DaylightConfig,
  type LightingRoom,
  type PhotometricSummary,
  type PlacedLuminaire,
} from './lightingTypes';
import {
  buildRoomPolygon,
  getEffectiveMountHeight,
  getFixture,
  getObstacleWorldBox,
  getRoomBounds,
  getWindowWorldGeometry,
  pointInPolygon,
} from './lightingEngine';

function clampPointToPolygon(
  pt: { x: number; y: number },
  poly: { x: number; y: number }[],
  snapM = 0.1
): { x: number; y: number } {
  const snapped = {
    x: Number((Math.round(pt.x / snapM) * snapM).toFixed(2)),
    y: Number((Math.round(pt.y / snapM) * snapM).toFixed(2)),
  };
  if (poly.length < 3 || pointInPolygon(snapped, poly)) return snapped;
  if (pointInPolygon(pt, poly)) {
    return { x: Number(pt.x.toFixed(2)), y: Number(pt.y.toFixed(2)) };
  }
  let best = poly[0];
  let bestD2 = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    const t = len2 > 1e-8 ? Math.max(0, Math.min(1, ((pt.x - a.x) * abx + (pt.y - a.y) * aby) / len2)) : 0;
    const qx = a.x + abx * t;
    const qy = a.y + aby * t;
    const d2 = (pt.x - qx) ** 2 + (pt.y - qy) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = { x: qx, y: qy };
    }
  }
  return { x: Number(best.x.toFixed(2)), y: Number(best.y.toFixed(2)) };
}

export interface Lighting3DCanvasProps {
  rooms: LightingRoom[];
  luminaires: PlacedLuminaire[];
  summary: PhotometricSummary;
  daylight?: DaylightConfig;
  selectedRoomId: string;
  selectedObstacleId?: string | null;
  selectedWindowId?: string | null;
  selectedLuminaireId?: string | null;
  placeMode?: boolean;
  isDark?: boolean;
  cameraMode?: '3d' | '2d';
  onCameraModeChange?: (mode: '3d' | '2d') => void;
  onSelectRoom: (id: string) => void;
  onSelectObstacle?: (roomId: string, obsId: string | null) => void;
  onSelectWindow?: (roomId: string, winId: string | null) => void;
  onSelectLuminaire?: (roomId: string, lumId: string | null) => void;
  onPlaceLuminaire?: (roomId: string, x: number, y: number) => void;
  onMoveLuminaire?: (roomId: string, lumId: string, x: number, y: number) => void;
  onMoveObstacle?: (roomId: string, obsId: string, x: number, y: number) => void;
  onMoveRoomVertex?: (roomId: string, vertexIndex: number, localX: number, localY: number) => void;
  onEntityDragStart?: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPt {
  sx: number;
  sy: number;
  depth: number;
}

// Smooth architectural photometric lux color ramp (periwinkle blue -> sky cyan -> warm cream -> radiant amber)
const LUX_STOPS: { t: number; rgb: [number, number, number] }[] = [
  { t: 0.0, rgb: [104, 142, 234] },
  { t: 0.28, rgb: [132, 198, 240] },
  { t: 0.52, rgb: [186, 232, 224] },
  { t: 0.72, rgb: [250, 234, 152] },
  { t: 0.88, rgb: [252, 194, 102] },
  { t: 1.0, rgb: [246, 152, 74] },
];

function luxToSmoothColor(
  lux: number,
  lowRef: number,
  highRef: number,
  alpha = 0.96
): string {
  const span = Math.max(40, highRef - lowRef);
  const t = Math.max(0, Math.min(1, (lux - lowRef) / span));
  for (let i = 0; i < LUX_STOPS.length - 1; i++) {
    const a = LUX_STOPS[i];
    const b = LUX_STOPS[i + 1];
    if (t <= b.t) {
      const f = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const r = Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * f);
      const g = Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * f);
      const bl = Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * f);
      return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
    }
  }
  const last = LUX_STOPS[LUX_STOPS.length - 1].rgb;
  return `rgba(${last[0]}, ${last[1]}, ${last[2]}, ${alpha})`;
}

function kelvinToRgba(kelvin: number, alpha: number): string {
  if (kelvin <= 3300) return `rgba(255, 214, 153, ${alpha})`;
  if (kelvin >= 4800) return `rgba(232, 246, 255, ${alpha})`;
  return `rgba(255, 248, 224, ${alpha})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [180, 188, 200];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeArchitecturalRgb(
  baseRgb: [number, number, number],
  factor: number,
  alpha = 0.96
): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgba(${clamp(baseRgb[0] * factor)}, ${clamp(baseRgb[1] * factor)}, ${clamp(baseRgb[2] * factor)}, ${alpha})`;
}

function architecturalObstacleRgb(kind: string, hex: string, isDark: boolean): [number, number, number] {
  if (kind === 'column') return isDark ? [92, 98, 112] : [224, 228, 234];
  if (kind === 'desk' || kind === 'table' || kind === 'workbench') return isDark ? [112, 118, 130] : [238, 240, 244];
  const [r, g, b] = hexToRgb(hex);
  if (!isDark) {
    // Soften saturated/dark slate presets into clean matte architectural material colors
    return [
      Math.round(r * 0.42 + 236 * 0.58),
      Math.round(g * 0.42 + 238 * 0.58),
      Math.round(b * 0.42 + 242 * 0.58),
    ];
  }
  return [
    Math.round(r * 0.52 + 64 * 0.48),
    Math.round(g * 0.52 + 68 * 0.48),
    Math.round(b * 0.52 + 78 * 0.48),
  ];
}

function polygonSignedArea(pts: { x: number; y: number }[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

export const Lighting3DCanvas: React.FC<Lighting3DCanvasProps> = ({
  rooms,
  luminaires,
  summary,
  daylight = { scenario: 'night', northAngleDeg: 0, artificialLightsOn: true },
  selectedRoomId,
  selectedObstacleId = null,
  selectedWindowId = null,
  selectedLuminaireId = null,
  placeMode = false,
  isDark = false,
  cameraMode,
  onCameraModeChange,
  onSelectRoom,
  onSelectObstacle,
  onSelectWindow,
  onSelectLuminaire,
  onPlaceLuminaire,
  onMoveLuminaire,
  onMoveObstacle,
  onMoveRoomVertex,
  onEntityDragStart,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heatmapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heatmapBlurRef = useRef<HTMLCanvasElement | null>(null);
  const layersRef = useRef<HTMLDivElement>(null);

  const [yawDeg, setYawDeg] = useState(-40);
  const [pitchDeg, setPitchDeg] = useState(34);
  const [zoom, setZoom] = useState(1.06);
  const [showIsolux, setShowIsolux] = useState(true);
  const [showCones, setShowCones] = useState(false);
  const [showWindows, setShowWindows] = useState(true);
  const [showObstacles, setShowObstacles] = useState(true);
  const [showWalls, setShowWalls] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  useDismissiblePopover('lighting-layers', layersOpen, () => setLayersOpen(false), layersRef);

  // Sync external cameraMode ('3d' | '2d') from floating top capsule
  useEffect(() => {
    if (cameraMode === '2d') {
      setYawDeg(0);
      setPitchDeg(88);
    } else if (cameraMode === '3d') {
      setYawDeg(-40);
      setPitchDeg(34);
    }
  }, [cameraMode]);

  const camRef = useRef({ yawDeg, pitchDeg, zoom });
  camRef.current = { yawDeg, pitchDeg, zoom };

  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null);
  const entityDragRef = useRef<{
    kind: 'luminaire' | 'obstacle' | 'vertex';
    roomId: string;
    entityId: string;
    vIdx?: number;
    startX: number;
    startY: number;
    zPlane: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);
  const pinchRef = useRef<{ dist: number; initZoom: number } | null>(null);
  const roomHitBoxesRef = useRef<{ id: string; cx: number; cy: number; rx: number; ry: number }[]>([]);
  const obstacleHitBoxesRef = useRef<{ roomId: string; obsId: string; minX: number; maxX: number; minY: number; maxY: number }[]>([]);
  const windowHitBoxesRef = useRef<{ roomId: string; winId: string; minX: number; maxX: number; minY: number; maxY: number }[]>([]);
  const luminaireHitBoxesRef = useRef<{ roomId: string; lumId: string; cx: number; cy: number; r: number }[]>([]);
  const vertexHitBoxesRef = useRef<{ roomId: string; vIdx: number; cx: number; cy: number; r: number }[]>([]);
  const projParamsRef = useRef<{
    cssW: number;
    cssH: number;
    baseScale: number;
    cosY: number;
    sinY: number;
    cosP: number;
    sinP: number;
    camDist: number;
    center: Vec3;
    shiftX: number;
  } | null>(null);

  const worldSpan = React.useMemo(() => {
    if (rooms.length === 0) return { center: { x: 4, y: 3, z: 1.4 }, minX: 0, maxX: 8, spanApprox: 10 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, maxH = 3;
    for (const r of rooms) {
      const b = getRoomBounds(r);
      minX = Math.min(minX, b.minX);
      minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX);
      maxY = Math.max(maxY, b.maxY);
      maxH = Math.max(maxH, r.heightM);
    }
    return {
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: maxH * 0.42 },
      minX,
      maxX,
      spanApprox: Math.max(8, maxX - minX, maxY - minY),
    };
  }, [rooms]);
  const centerWorld = worldSpan.center;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((prev) => {
        const next = prev * (e.deltaY < 0 ? 1.12 : 1 / 1.12);
        return Math.max(0.45, Math.min(2.8, Math.round(next * 100) / 100));
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Architectural 3D Studio Render Loop HiDPI
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const renderFrame = () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(240, Math.floor(rect.width));
      const cssH = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clean architectural studio backdrop (bright Apple studio in Light / matte graphite in Dark)
      const bgGrad = ctx.createRadialGradient(
        cssW * 0.46,
        cssH * 0.45,
        Math.min(cssW, cssH) * 0.08,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.78
      );
      if (isDark) {
        bgGrad.addColorStop(0, '#141720');
        bgGrad.addColorStop(1, '#0A0B0F');
      } else {
        bgGrad.addColorStop(0, '#F8F9FC');
        bgGrad.addColorStop(1, '#ECEFF5');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      const yaw = (yawDeg * Math.PI) / 180;
      const pitch = (pitchDeg * Math.PI) / 180;
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      // Gentle left optical balance on wide desktop when floating right inspector is present
      const shiftX = cssW >= 1100 ? -Math.min(115, cssW * 0.085) : 0;
      const spanApprox = worldSpan.spanApprox;
      const baseScale = (Math.min(cssW * 0.88, cssH) / Math.max(10.5, spanApprox * 1.15)) * zoom;
      const camDist = 42;

      projParamsRef.current = {
        cssW,
        cssH,
        baseScale,
        cosY,
        sinY,
        cosP,
        sinP,
        camDist,
        center: centerWorld,
        shiftX,
      };

      const project = (v: Vec3): ProjectedPt => {
        const dx = v.x - centerWorld.x;
        const dy = v.y - centerWorld.y;
        const dz = v.z - centerWorld.z;
        const rx = dx * cosY - dy * sinY;
        const ry0 = dx * sinY + dy * cosY;
        const ry = ry0 * sinP - dz * cosP;
        const rz = ry0 * cosP + dz * sinP;
        const persp = camDist / Math.max(4, camDist - rz);
        return {
          sx: cssW / 2 + shiftX + rx * baseScale * persp,
          sy: cssH / 2 + 12 + ry * baseScale * persp,
          depth: rz,
        };
      };

      const drawPoly = (pts: ProjectedPt[]) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
      };

      // Optional subtle studio reference grid
      if (showGrid) {
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)';
        ctx.lineWidth = 1;
        const minG = -2;
        const maxG = Math.ceil(spanApprox + 6);
        for (let g = minG; g <= maxG; g += 2) {
          const p1 = project({ x: g, y: -2, z: 0 });
          const p2 = project({ x: g, y: maxG, z: 0 });
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();

          const q1 = project({ x: -2, y: g, z: 0 });
          const q2 = project({ x: maxG, y: g, z: 0 });
          ctx.beginPath();
          ctx.moveTo(q1.sx, q1.sy);
          ctx.lineTo(q2.sx, q2.sy);
          ctx.stroke();
        }
      }

      const roomOrder = [...rooms]
        .map((r) => {
          const b = getRoomBounds(r);
          return {
            room: r,
            bounds: b,
            depth: project({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, z: 0 }).depth,
          };
        })
        .sort((a, b) => a.depth - b.depth);

      const newHitBoxes: { id: string; cx: number; cy: number; rx: number; ry: number }[] = [];
      const newObsHitBoxes: { roomId: string; obsId: string; minX: number; maxX: number; minY: number; maxY: number }[] = [];
      const newWinHitBoxes: { roomId: string; winId: string; minX: number; maxX: number; minY: number; maxY: number }[] = [];
      const newLumHitBoxes: { roomId: string; lumId: string; cx: number; cy: number; r: number }[] = [];
      const newVertexHitBoxes: { roomId: string; vIdx: number; cx: number; cy: number; r: number }[] = [];
      const isDaytime = daylight.scenario !== 'night';
      const artOn = daylight.artificialLightsOn !== false;
      const isTopDown = pitchDeg >= 76;
      const WALL_T = 0.2;

      for (const { room, bounds } of roomOrder) {
        const poly = buildRoomPolygon(room);
        const isSel = room.id === selectedRoomId;
        const roomStats = summary.rooms.find((s) => s.roomId === room.id);
        const ccwSign = polygonSignedArea(poly) >= 0 ? 1 : -1;

        // Compute outer wall polygon (extruded outward by WALL_T for crisp architectural thickness)
        const edgeMeta = poly.map((a, i) => {
          const b = poly[(i + 1) % poly.length];
          const ex = b.x - a.x;
          const ey = b.y - a.y;
          const len = Math.max(1e-6, Math.hypot(ex, ey));
          // Outward unit normal in XY plane
          const outNx = (ccwSign * ey) / len;
          const outNy = (-ccwSign * ex) / len;
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: room.heightM * 0.5 };
          const dMid = project(mid).depth;
          const dOut = project({ x: mid.x + outNx * 0.4, y: mid.y + outNy * 0.4, z: mid.z }).depth;
          const isBackWall = dOut < dMid - 0.02;
          const hasWindows = (room.windows || []).some((w) => (w.wallIndex % poly.length) === i);
          return { i, a, b, len, outNx, outNy, depth: dMid, isBackWall, hasWindows };
        });

        // Build clean outer mitered corners for the architectural floor plinth & wall caps
        const outerPoly = poly.map((p, idx) => {
          const prevE = edgeMeta[(idx - 1 + edgeMeta.length) % edgeMeta.length];
          const nextE = edgeMeta[idx];
          const nx = prevE.outNx + nextE.outNx;
          const ny = prevE.outNy + nextE.outNy;
          const nLen = Math.hypot(nx, ny);
          if (nLen < 1e-4) {
            return { x: p.x + nextE.outNx * WALL_T, y: p.y + nextE.outNy * WALL_T };
          }
          const dot = Math.max(0.45, (nx / nLen) * nextE.outNx + (ny / nLen) * nextE.outNy);
          const dist = Math.min(WALL_T * 1.9, WALL_T / dot);
          return { x: p.x + (nx / nLen) * dist, y: p.y + (ny / nLen) * dist };
        });

        // 1. Soft architectural studio drop shadow under the diorama slab
        const outerFloorPts = outerPoly.map((p) => project({ x: p.x, y: p.y, z: -0.06 }));
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(15, 23, 42, 0.14)';
        ctx.shadowBlur = 34;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 16;
        drawPoly(outerFloorPts);
        ctx.fillStyle = isDark ? '#1A1D24' : '#DFE3EA';
        ctx.fill();
        ctx.restore();

        // Architectural floor slab plinth side bevel (gives physical 3D maquette thickness)
        const slabDepth = 0.14;
        for (const em of edgeMeta) {
          if (em.isBackWall && !isTopDown) continue;
          const nextIdx = (em.i + 1) % outerPoly.length;
          const oa = outerPoly[em.i];
          const ob = outerPoly[nextIdx];
          const s0 = project({ x: oa.x, y: oa.y, z: 0 });
          const s1 = project({ x: ob.x, y: ob.y, z: 0 });
          const s2 = project({ x: ob.x, y: ob.y, z: -slabDepth });
          const s3 = project({ x: oa.x, y: oa.y, z: -slabDepth });
          drawPoly([s0, s1, s2, s3]);
          ctx.fillStyle = isDark ? '#181B22' : '#D2D7E0';
          ctx.fill();
        }

        // Surface material tones derived from ceiling/wall/floor reflectances (Claro / Medio / Oscuro)
        const ceilingTone = getSurfaceToneFromReflectance('ceiling', room.reflectanceCeiling);
        const wallTone = getSurfaceToneFromReflectance('wall', room.reflectanceWall);
        const floorTone = getSurfaceToneFromReflectance('floor', room.reflectanceFloor);

        const floorBaseColor = isDark
          ? floorTone === 'light'
            ? '#384050'
            : floorTone === 'dark'
              ? '#11141B'
              : '#1E2330'
          : floorTone === 'light'
            ? '#F3F5F9'
            : floorTone === 'dark'
              ? '#4B5362'
              : '#D8DEE8';

        // 2. Interior Floor Polygon (z = 0)
        const floorPts = poly.map((p) => project({ x: p.x, y: p.y, z: 0 }));
        drawPoly(floorPts);
        ctx.fillStyle = floorBaseColor;
        ctx.fill();

        // 3. Silky-Smooth Continuous Photographic Lux Heatmap clipped cleanly inside floor polygon
        // Uses a tiny offscreen canvas + single 1-call blur pass (<1.5ms/frame, zero grid squares!)
        // Calibrated with 10th/92nd percentile photometric range (standard DIALux false-color practice)
        const roomCells = summary.cells.filter((c) => c.roomId === room.id);
        let roomMaxLux = 0;
        for (const c of roomCells) {
          if (c.lux > roomMaxLux) roomMaxLux = c.lux;
        }
        if (showIsolux && roomCells.length > 0 && roomMaxLux >= 1) {
          const sortedLux = roomCells.map((c) => c.lux).sort((a, b) => a - b);
          const p10 = sortedLux[Math.floor(sortedLux.length * 0.08)] ?? 0;
          const p92 = sortedLux[Math.min(sortedLux.length - 1, Math.floor(sortedLux.length * 0.92))] ?? roomMaxLux;
          const lowRef = Math.min(p10 * 0.92, room.targetLux * 0.55);
          const highRef = Math.max(p92 * 1.04, room.targetLux * 1.12, lowRef + 80);

          const fxs = floorPts.map((p) => p.sx);
          const fys = floorPts.map((p) => p.sy);
          const padPx = 18;
          const bx0 = Math.max(0, Math.floor(Math.min(...fxs) - padPx));
          const by0 = Math.max(0, Math.floor(Math.min(...fys) - padPx));
          const bx1 = Math.min(cssW, Math.ceil(Math.max(...fxs) + padPx));
          const by1 = Math.min(cssH, Math.ceil(Math.max(...fys) + padPx));
          const bw = Math.max(32, bx1 - bx0);
          const bh = Math.max(32, by1 - by0);

          if (!heatmapCanvasRef.current) {
            heatmapCanvasRef.current = document.createElement('canvas');
          }
          if (!heatmapBlurRef.current) {
            heatmapBlurRef.current = document.createElement('canvas');
          }
          const offCanvas = heatmapCanvasRef.current;
          const blurCanvas = heatmapBlurRef.current;

          const offScale = 0.22;
          const ow = Math.max(48, Math.min(200, Math.round(bw * offScale)));
          const oh = Math.max(48, Math.min(200, Math.round(bh * offScale)));
          if (offCanvas.width !== ow || offCanvas.height !== oh) {
            offCanvas.width = ow;
            offCanvas.height = oh;
          }
          if (blurCanvas.width !== ow || blurCanvas.height !== oh) {
            blurCanvas.width = ow;
            blurCanvas.height = oh;
          }

          const sxFactor = ow / bw;
          const syFactor = oh / bh;
          const octx = offCanvas.getContext('2d');
          if (octx) {
            octx.clearRect(0, 0, ow, oh);
            octx.fillStyle = isDark ? 'rgba(84, 118, 212, 0.90)' : 'rgba(104, 142, 234, 0.94)';
            octx.fillRect(0, 0, ow, oh);

            for (const cell of roomCells) {
              const hs = cell.size * 0.64;
              const q0 = project({ x: cell.x - hs, y: cell.y - hs, z: 0.01 });
              const q1 = project({ x: cell.x + hs, y: cell.y - hs, z: 0.01 });
              const q2 = project({ x: cell.x + hs, y: cell.y + hs, z: 0.01 });
              const q3 = project({ x: cell.x - hs, y: cell.y + hs, z: 0.01 });
              octx.beginPath();
              octx.moveTo((q0.sx - bx0) * sxFactor, (q0.sy - by0) * syFactor);
              octx.lineTo((q1.sx - bx0) * sxFactor, (q1.sy - by0) * syFactor);
              octx.lineTo((q2.sx - bx0) * sxFactor, (q2.sy - by0) * syFactor);
              octx.lineTo((q3.sx - bx0) * sxFactor, (q3.sy - by0) * syFactor);
              octx.closePath();
              octx.fillStyle = luxToSmoothColor(cell.lux, lowRef, highRef, isDark ? 0.92 : 0.97);
              octx.fill();
            }

            // Single ultra-fast Gaussian blur on the tiny offscreen canvas (1 draw call -> <0.5ms)
            const bctx = blurCanvas.getContext('2d');
            if (bctx) {
              bctx.clearRect(0, 0, ow, oh);
              bctx.fillStyle = isDark ? 'rgba(84, 118, 212, 0.90)' : 'rgba(104, 142, 234, 0.94)';
              bctx.fillRect(0, 0, ow, oh);
              bctx.filter = `blur(${Math.max(4, Math.round(Math.min(ow, oh) * 0.055))}px)`;
              bctx.drawImage(offCanvas, 0, 0, ow, oh);
              bctx.filter = 'none';
            }

            ctx.save();
            drawPoly(floorPts);
            ctx.clip();
            ctx.globalAlpha = floorTone === 'dark' ? (isDark ? 0.80 : 0.82) : floorTone === 'medium' ? (isDark ? 0.88 : 0.90) : 0.96;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(bctx ? blurCanvas : offCanvas, bx0, by0, bw, bh);
            ctx.globalAlpha = 1;

            // Subtle inner wall ambient occlusion vignette along baseboards
            drawPoly(floorPts);
            ctx.strokeStyle = isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(30, 58, 138, 0.14)';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Crisp subtle floor perimeter outline
        drawPoly(floorPts);
        ctx.strokeStyle = isSel && rooms.length > 1
          ? (isDark ? '#0A84FF' : '#0066CC')
          : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)');
        ctx.lineWidth = isSel && rooms.length > 1 ? 1.8 : 1;
        ctx.stroke();

        // Hit-box for room selection
        const xs = floorPts.map((p) => p.sx);
        const ys = floorPts.map((p) => p.sy);
        newHitBoxes.push({
          id: room.id,
          cx: (Math.min(...xs) + Math.max(...xs)) / 2,
          cy: (Math.min(...ys) + Math.max(...ys)) / 2,
          rx: Math.max(24, (Math.max(...xs) - Math.min(...xs)) / 2),
          ry: Math.max(24, (Math.max(...ys) - Math.min(...ys)) / 2),
        });

        // Custom polygon draggable vertex handles
        if (isSel && room.shape === 'custom_poly' && room.customVertices && onMoveRoomVertex) {
          floorPts.forEach((fp, vIdx) => {
            ctx.beginPath();
            ctx.arc(fp.sx, fp.sy, 6.5, 0, Math.PI * 2);
            ctx.fillStyle = isDark ? '#0A84FF' : '#0066CC';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            newVertexHitBoxes.push({ roomId: room.id, vIdx, cx: fp.sx, cy: fp.sy, r: 11 });
          });
        }

        // Task zone indicator if task_zone method is active
        if (room.method === 'task_zone') {
          const tz = room.taskZone;
          const x0 = room.originX + tz.xFrac * room.lengthM;
          const y0 = room.originY + tz.yFrac * room.widthM;
          const x1 = x0 + tz.wFrac * room.lengthM;
          const y1 = y0 + tz.dFrac * room.widthM;
          const tzPts = [
            project({ x: x0, y: y0, z: 0.04 }),
            project({ x: x1, y: y0, z: 0.04 }),
            project({ x: x1, y: y1, z: 0.04 }),
            project({ x: x0, y: y1, z: 0.04 }),
          ];
          ctx.save();
          ctx.setLineDash([5, 4]);
          drawPoly(tzPts);
          ctx.strokeStyle = isDark ? '#FFD60A' : '#D97706';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }

        // Helper: draw a solid architectural wall segment with real thickness, shading & top cap
        const drawArchitecturalWall = (em: typeof edgeMeta[number], wallHeight: number, alpha = 1.0) => {
          const nextIdx = (em.i + 1) % poly.length;
          const ia = poly[em.i];
          const ib = poly[nextIdx];
          const oa = outerPoly[em.i];
          const ob = outerPoly[nextIdx];

          // Directional studio shading tinted by room wall & ceiling reflectance tones
          const lightDir = em.outNx * 0.65 + em.outNy * 0.76;
          const wallPalette = isDark
            ? wallTone === 'light'
              ? {
                  topA: '#484F60',
                  topB: '#3E4554',
                  botA: '#363C4A',
                  botB: '#2E3442',
                  outerA: '#303644',
                  outerB: '#282D3A',
                }
              : wallTone === 'dark'
                ? {
                    topA: '#1B1F27',
                    topB: '#161920',
                    botA: '#13161D',
                    botB: '#0F1218',
                    outerA: '#151820',
                    outerB: '#10131A',
                  }
                : {
                    topA: '#2C313D',
                    topB: '#252A35',
                    botA: '#20242E',
                    botB: '#1B1E27',
                    outerA: '#1E222B',
                    outerB: '#181B23',
                  }
            : wallTone === 'light'
              ? {
                  topA: '#F8F9FB',
                  topB: '#EFF2F6',
                  botA: '#EBEEF4',
                  botB: '#E2E6EE',
                  outerA: '#DDE1E9',
                  outerB: '#D2D7E1',
                }
              : wallTone === 'dark'
                ? {
                    topA: '#6E7584',
                    topB: '#606775',
                    botA: '#575E6C',
                    botB: '#4B5260',
                    outerA: '#545B69',
                    outerB: '#484E5B',
                  }
                : {
                    topA: '#D8DDE6',
                    topB: '#CCD2DC',
                    botA: '#C5CCD7',
                    botB: '#B9C1CE',
                    outerA: '#C1C7D3',
                    outerB: '#B4BBC8',
                  };

          const shadeOuter = lightDir > 0 ? wallPalette.outerA : wallPalette.outerB;
          const shadeTop = isDark
            ? ceilingTone === 'light'
              ? '#586073'
              : ceilingTone === 'dark'
                ? '#1F232C'
                : '#383D4B'
            : ceilingTone === 'light'
              ? '#FFFFFF'
              : ceilingTone === 'dark'
                ? '#5B6270'
                : '#CFD5DF';
          const edgeStroke = isDark ? 'rgba(255,255,255,0.11)' : 'rgba(15,23,42,0.12)';

          const iA0 = project({ x: ia.x, y: ia.y, z: 0 });
          const iB0 = project({ x: ib.x, y: ib.y, z: 0 });
          const iB1 = project({ x: ib.x, y: ib.y, z: wallHeight });
          const iA1 = project({ x: ia.x, y: ia.y, z: wallHeight });

          const oA0 = project({ x: oa.x, y: oa.y, z: 0 });
          const oB0 = project({ x: ob.x, y: ob.y, z: 0 });
          const oB1 = project({ x: ob.x, y: ob.y, z: wallHeight });
          const oA1 = project({ x: oa.x, y: oa.y, z: wallHeight });

          ctx.save();
          ctx.globalAlpha = alpha;

          // Outer face (visible on side cutaway walls or front-facing walls with windows)
          if (!em.isBackWall) {
            drawPoly([oA0, oB0, oB1, oA1]);
            ctx.fillStyle = shadeOuter;
            ctx.fill();
            ctx.strokeStyle = edgeStroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Inner architectural wall face (with subtle vertical gradient from floor to ceiling)
          if (em.isBackWall || isTopDown) {
            const wallGrad = ctx.createLinearGradient(iA1.sx, iA1.sy, iA0.sx, iA0.sy);
            wallGrad.addColorStop(0, lightDir > 0 ? wallPalette.topA : wallPalette.topB);
            wallGrad.addColorStop(1, lightDir > 0 ? wallPalette.botA : wallPalette.botB);
            drawPoly([iA0, iB0, iB1, iA1]);
            ctx.fillStyle = wallGrad;
            ctx.fill();
            ctx.strokeStyle = edgeStroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Cutaway end-caps (if adjacent wall is NOT full-height)
          const prevEdge = edgeMeta[(em.i - 1 + edgeMeta.length) % edgeMeta.length];
          const nextEdge = edgeMeta[(em.i + 1) % edgeMeta.length];
          if (!prevEdge.isBackWall && !prevEdge.hasWindows && !isTopDown) {
            drawPoly([iA0, oA0, oA1, iA1]);
            ctx.fillStyle = shadeOuter;
            ctx.fill();
            ctx.strokeStyle = edgeStroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
          if (!nextEdge.isBackWall && !nextEdge.hasWindows && !isTopDown) {
            drawPoly([iB0, oB0, oB1, iB1]);
            ctx.fillStyle = shadeOuter;
            ctx.fill();
            ctx.strokeStyle = edgeStroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Crisp architectural top wall-thickness cap
          drawPoly([iA1, iB1, oB1, oA1]);
          ctx.fillStyle = shadeTop;
          ctx.fill();
          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          ctx.restore();
        };

        // Precompute windows with depth
        const roomWinGeoms = (room.windows || [])
          .map((w) => {
            const g = getWindowWorldGeometry(room, w, daylight.northAngleDeg);
            if (!g) return null;
            const wallIdx = w.wallIndex % poly.length;
            const em = edgeMeta[wallIdx];
            return {
              w,
              g,
              em,
              depth: project({ x: g.cx, y: g.cy, z: g.cz }).depth,
            };
          })
          .filter(
            (
              item
            ): item is {
              w: NonNullable<LightingRoom['windows']>[number];
              g: NonNullable<ReturnType<typeof getWindowWorldGeometry>>;
              em: typeof edgeMeta[number];
              depth: number;
            } => item !== null
          )
          .sort((a, b) => a.depth - b.depth);

        const drawWindow3D = (item: typeof roomWinGeoms[number]) => {
          const { w, g, em } = item;
          const isWinSel = isSel && w.id === selectedWindowId;
          const outNx = em?.outNx ?? -g.inNx;
          const outNy = em?.outNy ?? -g.inNy;
          const recD = WALL_T * 0.68;

          const pA0 = project({ x: g.a.x, y: g.a.y, z: g.sillZ });
          const pB0 = project({ x: g.b.x, y: g.b.y, z: g.sillZ });
          const pB1 = project({ x: g.b.x, y: g.b.y, z: g.topZ });
          const pA1 = project({ x: g.a.x, y: g.a.y, z: g.topZ });

          // Recessed outer pane coordinates for true architectural window reveal
          const rA0 = project({ x: g.a.x + outNx * recD, y: g.a.y + outNy * recD, z: g.sillZ });
          const rB0 = project({ x: g.b.x + outNx * recD, y: g.b.y + outNy * recD, z: g.sillZ });
          const rB1 = project({ x: g.b.x + outNx * recD, y: g.b.y + outNy * recD, z: g.topZ });
          const rA1 = project({ x: g.a.x + outNx * recD, y: g.a.y + outNy * recD, z: g.topZ });

          // Soft natural daylight spill entering room on daytime scenarios
          if (isDaytime && showCones) {
            const reach = Math.min(3.8, Math.max(2.0, g.effHeight * 1.9));
            const fa = project({ x: g.a.x + g.inNx * reach, y: g.a.y + g.inNy * reach, z: 0.03 });
            const fb = project({ x: g.b.x + g.inNx * reach, y: g.b.y + g.inNy * reach, z: 0.03 });
            const beamGrad = ctx.createLinearGradient(
              (pA1.sx + pB1.sx) / 2,
              (pA1.sy + pB1.sy) / 2,
              (fa.sx + fb.sx) / 2,
              (fa.sy + fb.sy) / 2
            );
            const warmSun = daylight.scenario !== 'overcast';
            beamGrad.addColorStop(0, warmSun ? 'rgba(255, 241, 180, 0.28)' : 'rgba(204, 232, 255, 0.22)');
            beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = beamGrad;
            drawPoly([pA0, pB0, fb, fa]);
            ctx.fill();
          }

          if (!showWindows) return;

          // Recessed window glass
          const glassGrad = ctx.createLinearGradient(rA1.sx, rA1.sy, rB0.sx, rB0.sy);
          if (isDaytime) {
            if (daylight.scenario === 'overcast') {
              glassGrad.addColorStop(0, isDark ? 'rgba(148, 198, 245, 0.55)' : '#C6DCF2');
              glassGrad.addColorStop(1, isDark ? 'rgba(110, 165, 225, 0.35)' : '#E2EEF9');
            } else {
              glassGrad.addColorStop(0, isDark ? 'rgba(253, 234, 160, 0.52)' : '#D7E7F8');
              glassGrad.addColorStop(1, isDark ? 'rgba(148, 200, 245, 0.38)' : '#F1F6FC');
            }
          } else {
            glassGrad.addColorStop(0, isDark ? '#1A2438' : '#C6D5E6');
            glassGrad.addColorStop(1, isDark ? '#111827' : '#DCE6F2');
          }

          drawPoly([pA0, pB0, pB1, pA1]);
          ctx.fillStyle = glassGrad;
          ctx.fill();

          // Architectural window sill & side reveal depth
          drawPoly([pA0, pB0, rB0, rA0]);
          ctx.fillStyle = isDark ? '#353B48' : '#CFD5E0';
          ctx.fill();

          drawPoly([pA0, rA0, rA1, pA1]);
          ctx.fillStyle = isDark ? '#2A2F3B' : '#BFC6D4';
          ctx.fill();

          // Crisp white/aluminum frame + central mullion
          const frameStroke = isWinSel
            ? (isDark ? '#0A84FF' : '#0066CC')
            : (isDark ? 'rgba(255,255,255,0.42)' : '#FFFFFF');
          drawPoly([pA0, pB0, pB1, pA1]);
          ctx.strokeStyle = frameStroke;
          ctx.lineWidth = isWinSel ? 2.4 : 2.2;
          ctx.stroke();

          // Outer crisp jamb shadow outline
          drawPoly([pA0, pB0, pB1, pA1]);
          ctx.strokeStyle = isWinSel
            ? (isDark ? '#2997FF' : '#0066CC')
            : (isDark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.24)');
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Central vertical mullion with crisp hairline edge
          const pMid0 = project({ x: g.cx, y: g.cy, z: g.sillZ });
          const pMid1 = project({ x: g.cx, y: g.cy, z: g.topZ });
          ctx.beginPath();
          ctx.moveTo(pMid0.sx, pMid0.sy);
          ctx.lineTo(pMid1.sx, pMid1.sy);
          ctx.strokeStyle = isWinSel ? '#0066CC' : (isDark ? 'rgba(255,255,255,0.38)' : 'rgba(15,23,42,0.20)');
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(pMid0.sx, pMid0.sy);
          ctx.lineTo(pMid1.sx, pMid1.sy);
          ctx.strokeStyle = isWinSel ? '#0066CC' : (isDark ? 'rgba(255,255,255,0.55)' : '#FFFFFF');
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const wxs = [pA0.sx, pB0.sx, pB1.sx, pA1.sx];
          const wys = [pA0.sy, pB0.sy, pB1.sy, pA1.sy];
          newWinHitBoxes.push({
            roomId: room.id,
            winId: w.id,
            minX: Math.min(...wxs) - 5,
            maxX: Math.max(...wxs) + 5,
            minY: Math.min(...wys) - 5,
            maxY: Math.max(...wys) + 5,
          });

          if (isWinSel) {
            const wTag = `${w.name} (${g.effWidth.toFixed(1)}×${g.effHeight.toFixed(1)}m)`;
            const tagPos = project({ x: g.cx, y: g.cy, z: g.topZ + 0.25 });
            ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
            const wtw = ctx.measureText(wTag).width + 14;
            ctx.fillStyle = isDark ? 'rgba(28, 28, 30, 0.94)' : 'rgba(255, 255, 255, 0.95)';
            ctx.strokeStyle = isDark ? '#0A84FF' : '#0066CC';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(tagPos.sx - wtw / 2, tagPos.sy - 10, wtw, 19, 9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isDark ? '#F5F5F7' : '#1D1D1F';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(wTag, tagPos.sx, tagPos.sy - 0.5);
          }
        };

        // 4. Back Architectural Walls (sorted back-to-front) + Back Windows
        const sortedWalls = [...edgeMeta].sort((a, b) => a.depth - b.depth);
        if (showWalls) {
          for (const em of sortedWalls) {
            if (em.isBackWall || isTopDown) {
              drawArchitecturalWall(em, isTopDown ? 0.35 : room.heightM, 1.0);
            }
          }
        }
        for (const item of roomWinGeoms) {
          if (item.em?.isBackWall || isTopDown) drawWindow3D(item);
        }

        // 5. Obstacles 3D with soft floor contact AO shadows & clean architectural matte shading
        if (showObstacles && room.obstacles && room.obstacles.length > 0) {
          const obsOrdered = room.obstacles
            .map((obs) => {
              const box = getObstacleWorldBox(room, obs);
              const centerDepth = project({
                x: (box.minX + box.maxX) / 2,
                y: (box.minY + box.maxY) / 2,
                z: (box.minZ + box.maxZ) / 2,
              }).depth;
              return { obs, box, depth: centerDepth };
            })
            .sort((a, b) => a.depth - b.depth);

          for (const { obs, box } of obsOrdered) {
            const preset = OBSTACLE_PRESETS.find((p) => p.kind === obs.kind);
            const baseHex = obs.color || preset?.color || '#94a3b8';
            const archRgb = architecturalObstacleRgb(obs.kind, baseHex, isDark);
            const obsSel = isSel && obs.id === selectedObstacleId;

            const corners3D = [
              { x: box.minX, y: box.minY, z: box.minZ },
              { x: box.maxX, y: box.minY, z: box.minZ },
              { x: box.maxX, y: box.maxY, z: box.minZ },
              { x: box.minX, y: box.maxY, z: box.minZ },
              { x: box.minX, y: box.minY, z: box.maxZ },
              { x: box.maxX, y: box.minY, z: box.maxZ },
              { x: box.maxX, y: box.maxY, z: box.maxZ },
              { x: box.minX, y: box.maxY, z: box.maxZ },
            ];
            const pts2D = corners3D.map(project);
            const [b0, b1, b2, b3, t0, t1, t2, t3] = pts2D;

            // Soft layered architectural floor contact shadow (fast AO, zero ctx.filter overhead)
            for (const [aoPad, aoAlpha] of [
              [0.15, isDark ? 0.22 : 0.06],
              [0.06, isDark ? 0.42 : 0.13],
            ] as const) {
              const g0 = project({ x: box.minX - aoPad, y: box.minY - aoPad, z: 0.015 });
              const g1 = project({ x: box.maxX + aoPad, y: box.minY - aoPad, z: 0.015 });
              const g2 = project({ x: box.maxX + aoPad, y: box.maxY + aoPad, z: 0.015 });
              const g3 = project({ x: box.minX - aoPad, y: box.maxY + aoPad, z: 0.015 });
              drawPoly([g0, g1, g2, g3]);
              ctx.fillStyle = isDark ? `rgba(0, 0, 0, ${aoAlpha})` : `rgba(15, 23, 42, ${aoAlpha})`;
              ctx.fill();
            }

            // Beam ceiling hangers if suspended
            if (obs.kind === 'beam' && box.minZ > 0.1 && box.maxZ < room.heightM - 0.04) {
              const topCorners = [
                { x: box.minX, y: box.minY },
                { x: box.maxX, y: box.minY },
                { x: box.maxX, y: box.maxY },
                { x: box.minX, y: box.maxY },
              ];
              ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.22)';
              ctx.lineWidth = 1;
              topCorners.forEach((tc, idx) => {
                const ceilP = project({ x: tc.x, y: tc.y, z: room.heightM });
                const topP = pts2D[4 + idx];
                ctx.beginPath();
                ctx.moveTo(topP.sx, topP.sy);
                ctx.lineTo(ceilP.sx, ceilP.sy);
                ctx.stroke();
              });
            }

            const cx3 = (box.minX + box.maxX) / 2;
            const cy3 = (box.minY + box.maxY) / 2;
            const cz3 = (box.minZ + box.maxZ) / 2;
            const prismFaces = [
              { id: 'bottom', pts: [b0, b3, b2, b1], shade: 0.72, depth: project({ x: cx3, y: cy3, z: box.minZ }).depth },
              { id: 'front', pts: [b0, b1, t1, t0], shade: 0.88, depth: project({ x: cx3, y: box.minY, z: cz3 }).depth },
              { id: 'back', pts: [b3, b2, t2, t3], shade: 0.84, depth: project({ x: cx3, y: box.maxY, z: cz3 }).depth },
              { id: 'left', pts: [b0, b3, t3, t0], shade: 0.96, depth: project({ x: box.minX, y: cy3, z: cz3 }).depth },
              { id: 'right', pts: [b1, b2, t2, t1], shade: 0.91, depth: project({ x: box.maxX, y: cy3, z: cz3 }).depth },
              { id: 'top', pts: [t0, t1, t2, t3], shade: 1.06, depth: project({ x: cx3, y: cy3, z: box.maxZ }).depth },
            ].sort((f1, f2) => f1.depth - f2.depth);

            for (const f of prismFaces) {
              drawPoly(f.pts);
              ctx.fillStyle = shadeArchitecturalRgb(archRgb, f.shade, 0.98);
              ctx.fill();
              ctx.strokeStyle = obsSel
                ? (isDark ? '#0A84FF' : '#0066CC')
                : (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.14)');
              ctx.lineWidth = obsSel ? 1.8 : 0.75;
              ctx.stroke();

              // Subtle architectural shelf dividers
              if (obs.kind === 'shelf' && (f.id === 'front' || f.id === 'back' || f.id === 'left' || f.id === 'right') && obs.heightZ > 0.8) {
                const levels = Math.floor(obs.heightZ / 0.65);
                ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
                ctx.lineWidth = 0.8;
                for (let lv = 1; lv < levels; lv++) {
                  const frac = lv / levels;
                  const sA = { sx: f.pts[0].sx + (f.pts[3].sx - f.pts[0].sx) * frac, sy: f.pts[0].sy + (f.pts[3].sy - f.pts[0].sy) * frac };
                  const sB = { sx: f.pts[1].sx + (f.pts[2].sx - f.pts[1].sx) * frac, sy: f.pts[1].sy + (f.pts[2].sy - f.pts[1].sy) * frac };
                  ctx.beginPath();
                  ctx.moveTo(sA.sx, sA.sy);
                  ctx.lineTo(sB.sx, sB.sy);
                  ctx.stroke();
                }
              }
            }

            const oxs = pts2D.map((p) => p.sx);
            const oys = pts2D.map((p) => p.sy);
            newObsHitBoxes.push({
              roomId: room.id,
              obsId: obs.id,
              minX: Math.min(...oxs) - 4,
              maxX: Math.max(...oxs) + 4,
              minY: Math.min(...oys) - 4,
              maxY: Math.max(...oys) + 4,
            });

            if (obsSel) {
              const obsTag = `${obs.name} · ${obs.heightZ}m`;
              const topCenter = project({ x: cx3, y: cy3, z: box.maxZ + 0.28 });
              ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
              const otw = ctx.measureText(obsTag).width + 14;
              ctx.fillStyle = isDark ? 'rgba(28, 28, 30, 0.94)' : 'rgba(255, 255, 255, 0.95)';
              ctx.strokeStyle = isDark ? '#0A84FF' : '#0066CC';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.roundRect(topCenter.sx - otw / 2, topCenter.sy - 10, otw, 19, 9);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = isDark ? '#F5F5F7' : '#1D1D1F';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(obsTag, topCenter.sx, topCenter.sy - 0.5);
            }
          }
        }

        // 6. Realistic Architectural 3D Extruded Suspended Luminaires
        const roomLums = luminaires
          .filter((l) => l.roomId === room.id)
          .map((l) => ({
            lum: l,
            pTop: project({ x: l.x, y: l.y, z: room.heightM }),
            pFix: project({ x: l.x, y: l.y, z: l.z }),
          }))
          .sort((a, b) => a.pFix.depth - b.pFix.depth);

        const roomCircuitOnMap = new Map<string, boolean>();
        if (roomStats?.circuits) {
          for (const c of roomStats.circuits) {
            roomCircuitOnMap.set(c.id, c.isOn);
          }
        }
        const isEmergMode = Boolean(daylight.emergencyMode);

        for (const { lum, pTop, pFix } of roomLums) {
          const isLumSel = isSel && lum.id === selectedLuminaireId;
          const isEmergency = lum.fixtureId.includes('emergency');
          const cid = lum.circuitId || 'C1';
          const lumLit = isEmergMode
            ? isEmergency
            : artOn && (roomCircuitOnMap.size > 0 ? roomCircuitOnMap.get(cid) !== false : true);
          const rotRad = ((lum.rotationDeg || 0) * Math.PI) / 180;
          const cosR = Math.cos(rotRad);
          const sinR = Math.sin(rotRad);

          // Ultra-soft subtle volumetric light glow downward when enabled
          if (showCones && lumLit && !isTopDown) {
            const dz = Math.max(0.5, lum.z - room.workPlaneM);
            const rBeam = Math.min(2.1, dz * Math.tan(((lum.beamAngleDeg || 100) * Math.PI) / 360) * 0.45);
            const c0 = project({ x: lum.x - rBeam, y: lum.y - rBeam, z: 0.05 });
            const c1 = project({ x: lum.x + rBeam, y: lum.y - rBeam, z: 0.05 });
            const c2 = project({ x: lum.x + rBeam, y: lum.y + rBeam, z: 0.05 });
            const c3 = project({ x: lum.x - rBeam, y: lum.y + rBeam, z: 0.05 });

            const coneGrad = ctx.createLinearGradient(pFix.sx, pFix.sy, (c0.sx + c2.sx) / 2, (c0.sy + c2.sy) / 2);
            coneGrad.addColorStop(0, kelvinToRgba(lum.kelvin, isDark ? 0.16 : 0.14));
            coneGrad.addColorStop(1, kelvinToRgba(lum.kelvin, 0));
            ctx.fillStyle = coneGrad;
            for (const [ca, cb] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]]) {
              drawPoly([pFix, ca, cb]);
              ctx.fill();
            }
          }

          const isLinear = lum.shape === 'batten' || lum.shape === 'linear' || isEmergency;
          const isPanel = lum.shape === 'panel';

          if (isLinear || isPanel) {
            // 3D extruded architectural luminaire dimensions (in meters)
            const halfL = isPanel ? 0.34 : (isEmergency ? 0.22 : 0.68);
            const halfW = isPanel ? 0.34 : 0.065;
            const bodyH = isPanel ? 0.045 : 0.055;

            const toWorld = (lx: number, ly: number, z: number): Vec3 => ({
              x: lum.x + lx * cosR - ly * sinR,
              y: lum.y + lx * sinR + ly * cosR,
              z,
            });

            // Fine architectural steel suspension wires from ceiling (z = room.heightM) down to fixture
            if (!isTopDown && room.heightM - lum.z > 0.06) {
              const wireOffsets = isPanel
                ? [
                    { lx: -halfL * 0.78, ly: -halfW * 0.78 },
                    { lx: halfL * 0.78, ly: -halfW * 0.78 },
                    { lx: halfL * 0.78, ly: halfW * 0.78 },
                    { lx: -halfL * 0.78, ly: halfW * 0.78 },
                  ]
                : [
                    { lx: -halfL * 0.74, ly: 0 },
                    { lx: halfL * 0.74, ly: 0 },
                  ];
              ctx.strokeStyle = isDark ? 'rgba(200, 208, 220, 0.38)' : 'rgba(100, 112, 130, 0.45)';
              ctx.lineWidth = 0.9;
              for (const wo of wireOffsets) {
                const wTop = project(toWorld(wo.lx, wo.ly, room.heightM));
                const wBot = project(toWorld(wo.lx, wo.ly, lum.z + bodyH));
                ctx.beginPath();
                ctx.moveTo(wTop.sx, wTop.sy);
                ctx.lineTo(wBot.sx, wBot.sy);
                ctx.stroke();
              }
            }

            const lb0 = project(toWorld(-halfL, -halfW, lum.z));
            const lb1 = project(toWorld(halfL, -halfW, lum.z));
            const lb2 = project(toWorld(halfL, halfW, lum.z));
            const lb3 = project(toWorld(-halfL, halfW, lum.z));
            const lt0 = project(toWorld(-halfL, -halfW, lum.z + bodyH));
            const lt1 = project(toWorld(halfL, -halfW, lum.z + bodyH));
            const lt2 = project(toWorld(halfL, halfW, lum.z + bodyH));
            const lt3 = project(toWorld(-halfL, halfW, lum.z + bodyH));

            // Soft glowing LED diffuser underside (fast multi-pass glow without shadowBlur)
            if (lumLit) {
              const glowR = Math.max(14, (isPanel ? 24 : 18) * zoom);
              const haloGrad = ctx.createRadialGradient(pFix.sx, pFix.sy + 3, 2, pFix.sx, pFix.sy + 3, glowR);
              haloGrad.addColorStop(0, kelvinToRgba(lum.kelvin, isDark ? 0.36 : 0.28));
              haloGrad.addColorStop(1, kelvinToRgba(lum.kelvin, 0));
              ctx.fillStyle = haloGrad;
              ctx.beginPath();
              ctx.arc(pFix.sx, pFix.sy + 3, glowR, 0, Math.PI * 2);
              ctx.fill();

              drawPoly([lb0, lb1, lb2, lb3]);
              ctx.fillStyle = kelvinToRgba(lum.kelvin, 0.98);
              ctx.fill();
            } else {
              drawPoly([lb0, lb1, lb2, lb3]);
              ctx.fillStyle = isDark ? '#3A3F4B' : '#CBD2DC';
              ctx.fill();
            }

            // Crisp metallic aluminum side walls
            const sideColor = isDark ? '#6E7484' : '#B9C0CC';
            const sideStroke = isLumSel ? (isDark ? '#0A84FF' : '#0066CC') : (isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.22)');
            for (const face of [
              [lb0, lb1, lt1, lt0],
              [lb1, lb2, lt2, lt1],
              [lb2, lb3, lt3, lt2],
              [lb3, lb0, lt0, lt3],
            ]) {
              drawPoly(face);
              ctx.fillStyle = sideColor;
              ctx.fill();
              ctx.strokeStyle = sideStroke;
              ctx.lineWidth = isLumSel ? 1.4 : 0.65;
              ctx.stroke();
            }

            // Top sleek aluminum housing face
            drawPoly([lt0, lt1, lt2, lt3]);
            ctx.fillStyle = lumLit
              ? (isPanel ? (isDark ? '#E8ECF2' : '#FFFFFF') : (isDark ? '#9BA2B0' : '#E2E6EE'))
              : (isDark ? '#4A505E' : '#C8CED8');
            ctx.fill();
            ctx.strokeStyle = isLumSel ? (isDark ? '#2997FF' : '#0066CC') : (isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.20)');
            ctx.lineWidth = isLumSel ? 2.0 : 0.75;
            ctx.stroke();

            // Subtle emergency green indicator dot
            if (isEmergency) {
              ctx.beginPath();
              ctx.arc(pFix.sx, pFix.sy, 2.5, 0, Math.PI * 2);
              ctx.fillStyle = '#22C55E';
              ctx.fill();
            }

            const lxs = [lb0.sx, lb1.sx, lb2.sx, lb3.sx, lt0.sx, lt1.sx, lt2.sx, lt3.sx];
            const lys = [lb0.sy, lb1.sy, lb2.sy, lb3.sy, lt0.sy, lt1.sy, lt2.sy, lt3.sy];
            const hitR = Math.max(12, Math.hypot(Math.max(...lxs) - Math.min(...lxs), Math.max(...lys) - Math.min(...lys)) * 0.45);
            newLumHitBoxes.push({ roomId: room.id, lumId: lum.id, cx: pFix.sx, cy: pFix.sy, r: hitR });
          } else {
            // Highbay / Flood / Bulkhead crisp 3D circular pendant
            if (!isTopDown && room.heightM - lum.z > 0.05) {
              ctx.beginPath();
              ctx.moveTo(pTop.sx, pTop.sy);
              ctx.lineTo(pFix.sx, pFix.sy);
              ctx.strokeStyle = isDark ? 'rgba(200, 208, 220, 0.42)' : 'rgba(100, 112, 130, 0.48)';
              ctx.lineWidth = 1.1;
              ctx.stroke();
            }

            const rx = Math.max(6, 9 * zoom);
            const ry = Math.max(4, 5.5 * zoom);
            if (lumLit) {
              const haloGrad = ctx.createRadialGradient(pFix.sx, pFix.sy + 2, 1, pFix.sx, pFix.sy + 2, rx * 2.1);
              haloGrad.addColorStop(0, kelvinToRgba(lum.kelvin, isDark ? 0.38 : 0.28));
              haloGrad.addColorStop(1, kelvinToRgba(lum.kelvin, 0));
              ctx.fillStyle = haloGrad;
              ctx.beginPath();
              ctx.arc(pFix.sx, pFix.sy + 2, rx * 2.1, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.beginPath();
            ctx.ellipse(pFix.sx, pFix.sy + 2, rx, ry, 0, 0, Math.PI * 2);
            ctx.fillStyle = lumLit ? kelvinToRgba(lum.kelvin, 0.98) : (isDark ? '#4A505E' : '#C8CED8');
            ctx.fill();

            ctx.beginPath();
            ctx.ellipse(pFix.sx, pFix.sy - 1.5, rx * 0.88, ry * 0.82, 0, 0, Math.PI * 2);
            ctx.fillStyle = isDark ? '#7E8696' : '#DCE1EA';
            ctx.fill();
            ctx.strokeStyle = isLumSel ? (isDark ? '#2997FF' : '#0066CC') : (isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.24)');
            ctx.lineWidth = isLumSel ? 2.2 : 1.0;
            ctx.stroke();

            newLumHitBoxes.push({ roomId: room.id, lumId: lum.id, cx: pFix.sx, cy: pFix.sy, r: Math.max(12, rx + 4) });
          }

          // Selection ring around selected luminaire
          if (isLumSel) {
            ctx.beginPath();
            ctx.arc(pFix.sx, pFix.sy, Math.max(14, 15 * zoom), 0, Math.PI * 2);
            ctx.strokeStyle = isDark ? 'rgba(10, 132, 255, 0.9)' : 'rgba(0, 102, 204, 0.85)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        // 7. Front Architectural Walls that have Windows (drawn cleanly like the right cutaway wall in reference!)
        if (showWalls && !isTopDown) {
          for (const em of sortedWalls) {
            if (!em.isBackWall && em.hasWindows) {
              drawArchitecturalWall(em, room.heightM, 0.86);
            }
          }
          for (const item of roomWinGeoms) {
            if (item.em && !item.em.isBackWall) {
              drawWindow3D(item);
            }
          }
        }

        // Only show floating room name pill when there are multiple rooms (keeps single-room studio spotless)
        if (rooms.length > 1) {
          const lblPos = project({ x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2, z: room.heightM + 0.3 });
          const badgeText = `${room.name} · ${roomStats?.eAvg ?? 0} lx`;
          ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
          const tw = ctx.measureText(badgeText).width + 16;
          ctx.fillStyle = isSel
            ? (isDark ? 'rgba(10, 132, 255, 0.92)' : 'rgba(0, 102, 204, 0.92)')
            : (isDark ? 'rgba(28, 28, 30, 0.88)' : 'rgba(255, 255, 255, 0.92)');
          ctx.strokeStyle = isSel ? 'transparent' : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)');
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(lblPos.sx - tw / 2, lblPos.sy - 11, tw, 22, 11);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isSel ? '#FFFFFF' : (isDark ? '#F5F5F7' : '#1D1D1F');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText, lblPos.sx, lblPos.sy);
        }
      }

      // Subtle minimal North compass (bottom-left above KPI pill on mobile, or subtle corner)
      if (daylight.scenario !== 'night') {
        const nRad = ((daylight.northAngleDeg || 0) * Math.PI) / 180;
        const pCompO = project({ x: centerWorld.x, y: centerWorld.y, z: 0 });
        const pCompN = project({ x: centerWorld.x + Math.sin(nRad) * 2.5, y: centerWorld.y - Math.cos(nRad) * 2.5, z: 0 });
        const compAng = Math.atan2(pCompN.sy - pCompO.sy, pCompN.sx - pCompO.sx);
        const compX = 28;
        const compY = cssH - 86;
        ctx.save();
        ctx.translate(compX, compY);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(28, 28, 30, 0.85)' : 'rgba(255, 255, 255, 0.88)';
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.rotate(compAng);
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-1.5, 0);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.fillStyle = isDark ? '#FF9F0A' : '#D97706';
        ctx.fill();
        ctx.rotate(-compAng);
        ctx.font = '600 8px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = isDark ? '#A1A1A6' : '#6E6E73';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N', 0, -20);
        ctx.restore();
      }

      roomHitBoxesRef.current = newHitBoxes;
      obstacleHitBoxesRef.current = newObsHitBoxes;
      windowHitBoxesRef.current = newWinHitBoxes;
      luminaireHitBoxesRef.current = newLumHitBoxes;
      vertexHitBoxesRef.current = newVertexHitBoxes;
    };

    const raf = window.requestAnimationFrame(renderFrame);
    const ro = new ResizeObserver(() => renderFrame());
    ro.observe(container);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [
    rooms,
    luminaires,
    summary,
    daylight,
    selectedRoomId,
    selectedObstacleId,
    selectedWindowId,
    selectedLuminaireId,
    yawDeg,
    pitchDeg,
    zoom,
    showIsolux,
    showCones,
    showWindows,
    showObstacles,
    showWalls,
    showGrid,
    isDark,
    centerWorld,
    worldSpan,
  ]);

  const unprojectToPlane = (cx: number, cy: number, targetZ: number): { x: number; y: number } | null => {
    const p = projParamsRef.current;
    if (!p) return null;
    const u = (cx - (p.cssW / 2 + p.shiftX)) / p.baseScale;
    const v = (cy - (p.cssH / 2 + 12)) / p.baseScale;
    const dz = targetZ - p.center.z;
    const denom = p.camDist * p.sinP + v * p.cosP;
    if (Math.abs(denom) < 0.25) return null;
    const ry0 = (v * (p.camDist - dz * p.sinP) + p.camDist * p.cosP * dz) / denom;
    const rz = ry0 * p.cosP + dz * p.sinP;
    const persp = p.camDist / Math.max(4, p.camDist - rz);
    const rx = u / persp;
    return {
      x: p.center.x + rx * p.cosY + ry0 * p.sinY,
      y: p.center.y - rx * p.sinY + ry0 * p.cosY,
    };
  };

  const glassPillCls = isDark
    ? 'bg-[#1C1C1E]/85 border-white/[0.12] text-[#F5F5F7] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
    : 'bg-white/90 border-black/[0.08] text-[#1D1D1F] shadow-[0_6px_22px_rgba(0,0,0,0.07)]';

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 w-full h-full min-h-[380px] overflow-hidden select-none touch-none ${
        isDark ? 'bg-[#0A0B0F]' : 'bg-[#EFF2F6]'
      }`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (layersOpen) setLayersOpen(false);
        if (!placeMode && (onMoveLuminaire || onMoveObstacle || onMoveRoomVertex) && containerRef.current) {
          const r = containerRef.current.getBoundingClientRect();
          const cx = e.clientX - r.left;
          const cy = e.clientY - r.top;

          if (onMoveRoomVertex) {
            const vHits = vertexHitBoxesRef.current;
            for (let i = vHits.length - 1; i >= 0; i--) {
              const vh = vHits[i];
              if (Math.hypot(cx - vh.cx, cy - vh.cy) <= vh.r) {
                entityDragRef.current = {
                  kind: 'vertex',
                  roomId: vh.roomId,
                  entityId: `v-${vh.vIdx}`,
                  vIdx: vh.vIdx,
                  startX: e.clientX,
                  startY: e.clientY,
                  zPlane: 0,
                  offsetX: 0,
                  offsetY: 0,
                  moved: false,
                };
                return;
              }
            }
          }

          if (onMoveLuminaire) {
            const lumHits = luminaireHitBoxesRef.current;
            for (let i = lumHits.length - 1; i >= 0; i--) {
              const lh = lumHits[i];
              if (Math.hypot(cx - lh.cx, cy - lh.cy) <= lh.r) {
                const lum = luminaires.find((l) => l.id === lh.lumId && l.roomId === lh.roomId);
                if (lum) {
                  const wp = unprojectToPlane(cx, cy, lum.z);
                  entityDragRef.current = {
                    kind: 'luminaire',
                    roomId: lh.roomId,
                    entityId: lh.lumId,
                    startX: e.clientX,
                    startY: e.clientY,
                    zPlane: lum.z,
                    offsetX: wp ? lum.x - wp.x : 0,
                    offsetY: wp ? lum.y - wp.y : 0,
                    moved: false,
                  };
                  return;
                }
              }
            }
          }

          if (onMoveObstacle) {
            const obsHits = obstacleHitBoxesRef.current;
            for (let i = obsHits.length - 1; i >= 0; i--) {
              const ob = obsHits[i];
              if (cx >= ob.minX && cx <= ob.maxX && cy >= ob.minY && cy <= ob.maxY) {
                const rm = rooms.find((item) => item.id === ob.roomId);
                const obs = rm?.obstacles?.find((o) => o.id === ob.obsId);
                if (rm && obs) {
                  const zPlane = Math.max(0, obs.baseZ) + Math.max(0.1, obs.heightZ) * 0.5;
                  const wp = unprojectToPlane(cx, cy, zPlane);
                  entityDragRef.current = {
                    kind: 'obstacle',
                    roomId: ob.roomId,
                    entityId: ob.obsId,
                    startX: e.clientX,
                    startY: e.clientY,
                    zPlane,
                    offsetX: wp ? rm.originX + obs.x - wp.x : 0,
                    offsetY: wp ? rm.originY + obs.y - wp.y : 0,
                    moved: false,
                  };
                  return;
                }
              }
            }
          }
        }
        dragRef.current = { active: true, x: e.clientX, y: e.clientY, yaw: camRef.current.yawDeg, pitch: camRef.current.pitchDeg, moved: false };
      }}
      onPointerMove={(e) => {
        const ed = entityDragRef.current;
        if (ed && containerRef.current) {
          const dx = e.clientX - ed.startX;
          const dy = e.clientY - ed.startY;
          if (!ed.moved && Math.hypot(dx, dy) > 4) {
            ed.moved = true;
            onEntityDragStart?.();
          }
          if (ed.moved) {
            const r = containerRef.current.getBoundingClientRect();
            const pt = unprojectToPlane(e.clientX - r.left, e.clientY - r.top, ed.zPlane);
            const rm = rooms.find((item) => item.id === ed.roomId);
            if (pt && rm) {
              const poly = buildRoomPolygon(rm);
              if (ed.kind === 'vertex' && ed.vIdx !== undefined && onMoveRoomVertex) {
                const lx = Number((Math.round((pt.x - rm.originX) * 10) / 10).toFixed(2));
                const ly = Number((Math.round((pt.y - rm.originY) * 10) / 10).toFixed(2));
                onMoveRoomVertex(rm.id, ed.vIdx, lx, ly);
              } else if (ed.kind === 'luminaire' && onMoveLuminaire) {
                const clamped = clampPointToPolygon({ x: pt.x + ed.offsetX, y: pt.y + ed.offsetY }, poly, 0.1);
                onMoveLuminaire(rm.id, ed.entityId, clamped.x, clamped.y);
              } else if (ed.kind === 'obstacle' && onMoveObstacle) {
                const obs = (rm.obstacles || []).find((o) => o.id === ed.entityId);
                if (obs) {
                  const snappedLx = Math.round((pt.x + ed.offsetX - rm.originX) * 10) / 10;
                  const snappedLy = Math.round((pt.y + ed.offsetY - rm.originY) * 10) / 10;
                  const centerWorld = {
                    x: rm.originX + snappedLx + obs.lengthX / 2,
                    y: rm.originY + snappedLy + obs.widthY / 2,
                  };
                  if (pointInPolygon(centerWorld, poly)) {
                    onMoveObstacle(rm.id, ed.entityId, Number(snappedLx.toFixed(2)), Number(snappedLy.toFixed(2)));
                  } else {
                    const clampedCenter = clampPointToPolygon(centerWorld, poly, 0.1);
                    onMoveObstacle(
                      rm.id,
                      ed.entityId,
                      Number((clampedCenter.x - obs.lengthX / 2 - rm.originX).toFixed(2)),
                      Number((clampedCenter.y - obs.widthY / 2 - rm.originY).toFixed(2))
                    );
                  }
                }
              }
            }
          }
          return;
        }
        const d = dragRef.current;
        if (!d?.active) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.hypot(dx, dy) > 4) {
          d.moved = true;
          if (cameraMode === '2d') onCameraModeChange?.('3d');
        }
        setYawDeg(d.yaw + dx * 0.45);
        setPitchDeg(Math.max(10, Math.min(89, d.pitch + dy * 0.35)));
      }}
      onPointerUp={(e) => {
        const ed = entityDragRef.current;
        if (ed) {
          entityDragRef.current = null;
          dragRef.current = null;
          if (!ed.moved) {
            onSelectRoom(ed.roomId);
            if (ed.kind === 'luminaire') {
              onSelectLuminaire?.(ed.roomId, ed.entityId);
              onSelectObstacle?.(ed.roomId, null);
              onSelectWindow?.(ed.roomId, null);
            } else {
              onSelectObstacle?.(ed.roomId, ed.entityId);
              onSelectLuminaire?.(ed.roomId, null);
              onSelectWindow?.(ed.roomId, null);
            }
          }
          return;
        }
        const d = dragRef.current;
        dragRef.current = null;
        if (d && !d.moved && containerRef.current) {
          const r = containerRef.current.getBoundingClientRect();
          const cx = e.clientX - r.left;
          const cy = e.clientY - r.top;

          if (placeMode && onPlaceLuminaire) {
            const selRoom = rooms.find((rm) => rm.id === selectedRoomId) || rooms[0];
            if (selRoom) {
              const tryPlaceIn = (rm: LightingRoom, zPlane: number) => {
                const pt = unprojectToPlane(cx, cy, zPlane);
                if (!pt) return false;
                if (!pointInPolygon(pt, buildRoomPolygon(rm))) return false;
                onPlaceLuminaire(rm.id, Number(pt.x.toFixed(2)), Number(pt.y.toFixed(2)));
                return true;
              };
              const mountZ = getEffectiveMountHeight(selRoom, getFixture(selRoom.luminaireId));
              if (tryPlaceIn(selRoom, mountZ) || tryPlaceIn(selRoom, 0)) return;
              for (const rm of rooms) {
                if (rm.id === selRoom.id) continue;
                if (tryPlaceIn(rm, getEffectiveMountHeight(rm, getFixture(rm.luminaireId)))) return;
              }
            }
            return;
          }

          const lumHits = luminaireHitBoxesRef.current;
          for (let i = lumHits.length - 1; i >= 0; i--) {
            const lh = lumHits[i];
            if (Math.hypot(cx - lh.cx, cy - lh.cy) <= lh.r) {
              onSelectRoom(lh.roomId);
              onSelectLuminaire?.(lh.roomId, lh.lumId);
              onSelectObstacle?.(lh.roomId, null);
              onSelectWindow?.(lh.roomId, null);
              return;
            }
          }

          const obsHits = obstacleHitBoxesRef.current;
          for (let i = obsHits.length - 1; i >= 0; i--) {
            const ob = obsHits[i];
            if (cx >= ob.minX && cx <= ob.maxX && cy >= ob.minY && cy <= ob.maxY) {
              onSelectRoom(ob.roomId);
              onSelectObstacle?.(ob.roomId, ob.obsId);
              onSelectLuminaire?.(ob.roomId, null);
              return;
            }
          }
          const winHits = windowHitBoxesRef.current;
          for (let i = winHits.length - 1; i >= 0; i--) {
            const wh = winHits[i];
            if (cx >= wh.minX && cx <= wh.maxX && cy >= wh.minY && cy <= wh.maxY) {
              onSelectRoom(wh.roomId);
              onSelectWindow?.(wh.roomId, wh.winId);
              onSelectLuminaire?.(wh.roomId, null);
              return;
            }
          }
          const hit = roomHitBoxesRef.current.find(
            (hb) => Math.abs(cx - hb.cx) <= hb.rx * 0.85 && Math.abs(cy - hb.cy) <= hb.ry * 0.85
          );
          if (hit) {
            onSelectRoom(hit.id);
            onSelectObstacle?.(hit.id, null);
            onSelectWindow?.(hit.id, null);
            onSelectLuminaire?.(hit.id, null);
          }
        }
      }}
      onTouchStart={(e) => {
        if (e.touches.length === 2) {
          dragRef.current = null;
          const [a, b] = [e.touches[0], e.touches[1]];
          pinchRef.current = { dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY), initZoom: camRef.current.zoom };
        }
      }}
      onTouchMove={(e) => {
        const p = pinchRef.current;
        if (p && e.touches.length === 2) {
          const [a, b] = [e.touches[0], e.touches[1]];
          const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
          setZoom(Math.max(0.45, Math.min(2.8, Number((p.initZoom * (dist / Math.max(1, p.dist))).toFixed(2)))));
        }
      }}
      onTouchEnd={() => { pinchRef.current = null; }}
    >
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${placeMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* Discreet bottom-center/left Capas & Zoom Reset pill (stays out of the way of floating top bar & right inspector) */}
      <div
        ref={layersRef}
        className="absolute bottom-4 right-4 lg:right-[348px] flex items-center gap-1.5 z-10"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            setYawDeg(-40);
            setPitchDeg(34);
            setZoom(1.06);
            onCameraModeChange?.('3d');
          }}
          title="Restablecer vista 3D"
          className={`h-8 px-2.5 rounded-full border backdrop-blur-xl text-[11px] font-mono tabular-nums flex items-center gap-1 transition-colors ${glassPillCls}`}
        >
          <RotateCcw className="w-3 h-3 opacity-70" /> {Math.round(zoom * 100)}%
        </button>

        <div className="relative">
          <button
            type="button"
            aria-label="Capas 3D"
            onClick={() => setLayersOpen((v) => !v)}
            className={`h-8 px-3 rounded-full border backdrop-blur-xl text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
              layersOpen
                ? isDark
                  ? 'bg-[#0A84FF] text-white border-transparent shadow-lg'
                  : 'bg-[#0066CC] text-white border-transparent shadow-lg'
                : glassPillCls
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Capas</span>
          </button>

          {layersOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute right-0 bottom-full mb-2 w-48 rounded-2xl border backdrop-blur-2xl p-2 space-y-0.5 z-30 ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_14px_36px_rgba(0,0,0,0.12)]'
              }`}
            >
              {[
                { label: 'Mapa Isolux', on: showIsolux, toggle: () => setShowIsolux((v) => !v) },
                { label: 'Conos de Luz', on: showCones, toggle: () => setShowCones((v) => !v) },
                { label: 'Ventanas', on: showWindows, toggle: () => setShowWindows((v) => !v) },
                { label: 'Obstáculos', on: showObstacles, toggle: () => setShowObstacles((v) => !v) },
                { label: 'Muros 3D', on: showWalls, toggle: () => setShowWalls((v) => !v) },
                { label: 'Grilla Suelo', on: showGrid, toggle: () => setShowGrid((v) => !v) },
                { label: 'Escala Isolux', on: showLegend, toggle: () => setShowLegend((v) => !v) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11.5px] font-medium transition-colors ${
                    item.on
                      ? isDark
                        ? 'bg-[#0A84FF]/20 text-white'
                        : 'bg-[#0066CC]/10 text-[#0066CC]'
                      : isDark
                        ? 'text-[#A1A1A6] hover:bg-white/[0.08]'
                        : 'text-[#6E6E73] hover:bg-black/[0.04]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.on
                        ? isDark ? 'bg-[#0A84FF]' : 'bg-[#0066CC]'
                        : isDark ? 'bg-white/20' : 'bg-black/15'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {placeMode && (
        <div
          className={`pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 lg:-translate-x-[68%] px-3.5 py-1.5 rounded-full backdrop-blur-xl text-white text-[11.5px] font-medium shadow-lg flex items-center gap-1.5 whitespace-nowrap ${
            isDark ? 'bg-[#0A84FF]/95' : 'bg-[#0066CC]/95'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span>Haz clic dentro del recinto para colocar</span>
        </div>
      )}

      {showLegend && (
        <div
          className={`hidden sm:flex items-center gap-2.5 absolute bottom-16 left-4 px-3 py-1.5 rounded-full border backdrop-blur-xl text-[10.5px] font-medium ${glassPillCls}`}
        >
          <span className="opacity-70">Lux</span>
          <span
            className="w-24 h-2 rounded-full"
            style={{
              background: 'linear-gradient(90deg, #6086E8 0%, #70B6F0 25%, #98DCE6 48%, #F8EA9E 70%, #FCC468 88%, #F69C4A 100%)',
            }}
          />
          <span className="font-mono text-[10px] opacity-75">Bajo → Alto</span>
        </div>
      )}
    </div>
  );
};
