import React, { useEffect, useRef, useState } from 'react';
import { Eye, Layers, RotateCcw, Crosshair } from 'lucide-react';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';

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
import {
  OBSTACLE_PRESETS,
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

function luxToColor(lux: number, targetLux: number, maxLux: number): string {
  const ref = Math.max(targetLux * 1.4, maxLux, 150);
  const t = Math.max(0, Math.min(1, lux / ref));
  if (t < 0.25) return `rgba(30, 64, 175, ${0.52 + t})`;
  if (t < 0.5) return `rgba(6, 182, 212, 0.62)`;
  if (t < 0.72) return `rgba(34, 197, 94, 0.68)`;
  if (t < 0.9) return `rgba(250, 204, 21, 0.72)`;
  return `rgba(249, 115, 22, 0.78)`;
}

function kelvinToRgba(kelvin: number, alpha: number): string {
  if (kelvin <= 3300) return `rgba(253, 186, 116, ${alpha})`;
  if (kelvin >= 4800) return `rgba(224, 242, 254, ${alpha})`;
  return `rgba(254, 240, 138, ${alpha})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [100, 116, 139];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeHex(hex: string, factor: number, alpha = 0.9): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgba(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)}, ${alpha})`;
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
  const layersRef = useRef<HTMLDivElement>(null);

  const [yawDeg, setYawDeg] = useState(-38);
  const [pitchDeg, setPitchDeg] = useState(32);
  const [zoom, setZoom] = useState(1.0);
  const [showIsolux, setShowIsolux] = useState(true);
  const [showCones, setShowCones] = useState(true);
  const [showWindows, setShowWindows] = useState(true);
  const [showObstacles, setShowObstacles] = useState(true);
  const [showWalls, setShowWalls] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  useDismissiblePopover('lighting-layers', layersOpen, () => setLayersOpen(false), layersRef);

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
  } | null>(null);

  // Bounding box central de todos los recintos en el mundo 3D
  const worldSpan = React.useMemo(() => {
    if (rooms.length === 0) return { center: { x: 6, y: 4, z: 1.5 }, minX: 0, maxX: 12, spanApprox: 12 };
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
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: maxH * 0.35 },
      minX,
      maxX,
      spanApprox: Math.max(10, maxX - minX, maxY - minY),
    };
  }, [rooms]);
  const centerWorld = worldSpan.center;

  // Wheel zoom no pasivo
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

  // Render Loop 3D HiDPI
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

      // Fondo técnico espacial
      const grad = ctx.createLinearGradient(0, 0, 0, cssH);
      grad.addColorStop(0, '#070b14');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      const yaw = (yawDeg * Math.PI) / 180;
      const pitch = (pitchDeg * Math.PI) / 180;
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      const spanApprox = worldSpan.spanApprox;
      const baseScale = (Math.min(cssW, cssH) / Math.max(12, spanApprox * 1.18)) * zoom;
      const camDist = 36;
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
      };

      const project = (v: Vec3): ProjectedPt => {
        const dx = v.x - centerWorld.x;
        const dy = v.y - centerWorld.y;
        const dz = v.z - centerWorld.z;
        // Rotación Yaw alrededor de Z (vertical) y luego Pitch
        const rx = dx * cosY - dy * sinY;
        const ry0 = dx * sinY + dy * cosY;
        const ry = ry0 * sinP - dz * cosP;
        const rz = ry0 * cosP + dz * sinP;
        const persp = camDist / Math.max(4, camDist - rz);
        return {
          sx: cssW / 2 + rx * baseScale * persp,
          sy: cssH / 2 + ry * baseScale * persp,
          depth: rz,
        };
      };

      // 1. Grilla de referencia 1m
      if (showGrid) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        const minG = -2;
        const maxG = Math.ceil(spanApprox + 6);
        for (let g = minG; g <= maxG; g += 2) {
          const p1 = project({ x: g, y: -2, z: 0 });
          const p2 = project({ x: g, y: 16, z: 0 });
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

      // Ordenar recintos de atrás hacia adelante según centro proyectado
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

      // 2. Suelos, Malla Isolux 3D, Paredes Cutaway, Ventanas 3D, Obstáculos 3D, Conos y Luminarias por Recinto
      for (const { room, bounds } of roomOrder) {
        const poly = buildRoomPolygon(room);
        const isSel = room.id === selectedRoomId;
        const roomStats = summary.rooms.find((s) => s.roomId === room.id);

        // Polígono de suelo z=0
        const floorPts = poly.map((p) => project({ x: p.x, y: p.y, z: 0 }));
        ctx.beginPath();
        floorPts.forEach((fp, i) => (i === 0 ? ctx.moveTo(fp.sx, fp.sy) : ctx.lineTo(fp.sx, fp.sy)));
        ctx.closePath();
        ctx.fillStyle = isSel ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.85)';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#38bdf8' : '#475569';
        ctx.lineWidth = isSel ? 2.2 : 1.2;
        ctx.stroke();

        // Cotas perimetrales de pared y tiradores de vértices para polígono libre
        if (isSel) {
          for (let i = 0; i < poly.length; i++) {
            const pa = poly[i];
            const pb = poly[(i + 1) % poly.length];
            const lenM = Math.hypot(pb.x - pa.x, pb.y - pa.y);
            if (lenM >= 0.4) {
              const fa = floorPts[i];
              const fb = floorPts[(i + 1) % floorPts.length];
              const mx = (fa.sx + fb.sx) / 2;
              const my = (fa.sy + fb.sy) / 2;
              ctx.font = 'bold 9px monospace';
              const dimText = `${lenM.toFixed(1)}m`;
              const bw = ctx.measureText(dimText).width + 6;
              ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
              ctx.fillRect(mx - bw / 2, my - 7, bw, 12);
              ctx.fillStyle = '#bae6fd';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(dimText, mx, my - 1);
            }
          }
          if (room.shape === 'custom_poly' && room.customVertices && onMoveRoomVertex) {
            floorPts.forEach((fp, vIdx) => {
              ctx.beginPath();
              ctx.arc(fp.sx, fp.sy, 6.5, 0, Math.PI * 2);
              ctx.fillStyle = '#06b6d4';
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.6;
              ctx.stroke();
              newVertexHitBoxes.push({ roomId: room.id, vIdx, cx: fp.sx, cy: fp.sy, r: 10 });
            });
          }
        }

        // Hit-box aproximado para selección al clic
        const xs = floorPts.map((p) => p.sx);
        const ys = floorPts.map((p) => p.sy);
        newHitBoxes.push({
          id: room.id,
          cx: (Math.min(...xs) + Math.max(...xs)) / 2,
          cy: (Math.min(...ys) + Math.max(...ys)) / 2,
          rx: Math.max(24, (Math.max(...xs) - Math.min(...xs)) / 2),
          ry: Math.max(24, (Math.max(...ys) - Math.min(...ys)) / 2),
        });

        // Mapa Isolux 3D en plano de trabajo (z = workPlaneM)
        if (showIsolux) {
          const roomCells = summary.cells.filter((c) => c.roomId === room.id);
          for (const cell of roomCells) {
            const hs = cell.size * 0.48;
            const zWp = room.workPlaneM;
            const q0 = project({ x: cell.x - hs, y: cell.y - hs, z: zWp });
            const q1 = project({ x: cell.x + hs, y: cell.y - hs, z: zWp });
            const q2 = project({ x: cell.x + hs, y: cell.y + hs, z: zWp });
            const q3 = project({ x: cell.x - hs, y: cell.y + hs, z: zWp });
            ctx.beginPath();
            ctx.moveTo(q0.sx, q0.sy);
            ctx.lineTo(q1.sx, q1.sy);
            ctx.lineTo(q2.sx, q2.sy);
            ctx.lineTo(q3.sx, q3.sy);
            ctx.closePath();
            ctx.fillStyle = luxToColor(cell.lux, room.targetLux, summary.globalMaxLux);
            ctx.fill();
          }
        }

        // Volumen de Zona de Tarea si el método es task_zone
        if (room.method === 'task_zone') {
          const tz = room.taskZone;
          const x0 = room.originX + tz.xFrac * room.lengthM;
          const y0 = room.originY + tz.yFrac * room.widthM;
          const x1 = x0 + tz.wFrac * room.lengthM;
          const y1 = y0 + tz.dFrac * room.widthM;
          const tzPts = [
            project({ x: x0, y: y0, z: room.workPlaneM + 0.05 }),
            project({ x: x1, y: y0, z: room.workPlaneM + 0.05 }),
            project({ x: x1, y: y1, z: room.workPlaneM + 0.05 }),
            project({ x: x0, y: y1, z: room.workPlaneM + 0.05 }),
          ];
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          tzPts.forEach((tp, idx) => (idx === 0 ? ctx.moveTo(tp.sx, tp.sy) : ctx.lineTo(tp.sx, tp.sy)));
          ctx.closePath();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }

        // Separar paredes traseras (antes de obstáculos) y frontales (tras luminarias)
        const wallFaces = showWalls
          ? poly
              .map((a, i) => {
                const b = poly[(i + 1) % poly.length];
                const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: room.heightM / 2 };
                return { a, b, depth: project(mid).depth };
              })
              .sort((w1, w2) => w1.depth - w2.depth)
          : [];

        const drawWallFace = (wf: { a: { x: number; y: number }; b: { x: number; y: number }; depth: number }, isFront: boolean) => {
          const p0 = project({ x: wf.a.x, y: wf.a.y, z: 0 });
          const p1 = project({ x: wf.b.x, y: wf.b.y, z: 0 });
          const p2 = project({ x: wf.b.x, y: wf.b.y, z: room.heightM });
          const p3 = project({ x: wf.a.x, y: wf.a.y, z: room.heightM });
          ctx.beginPath();
          ctx.moveTo(p0.sx, p0.sy);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.lineTo(p3.sx, p3.sy);
          ctx.closePath();
          ctx.fillStyle = isFront
            ? 'rgba(148, 163, 184, 0.06)'
            : isSel ? 'rgba(56, 189, 248, 0.14)' : 'rgba(100, 116, 139, 0.16)';
          ctx.fill();
          ctx.strokeStyle = isSel ? 'rgba(56, 189, 248, 0.5)' : 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = 1;
          ctx.stroke();
        };

        for (const wf of wallFaces) {
          if (wf.depth <= 0) drawWallFace(wf, false);
        }

        // Obstáculos 3D dentro del recinto ordenados por profundidad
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
            const baseHex = obs.color || preset?.color || '#64748b';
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

            // Sombra sutil en suelo bajo vigas aéreas o cajas elevadas
            if (box.minZ > 0.1) {
              const g0 = project({ x: box.minX, y: box.minY, z: 0.01 });
              const g1 = project({ x: box.maxX, y: box.minY, z: 0.01 });
              const g2 = project({ x: box.maxX, y: box.maxY, z: 0.01 });
              const g3 = project({ x: box.minX, y: box.maxY, z: 0.01 });
              ctx.save();
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(g0.sx, g0.sy);
              ctx.lineTo(g1.sx, g1.sy);
              ctx.lineTo(g2.sx, g2.sy);
              ctx.lineTo(g3.sx, g3.sy);
              ctx.closePath();
              ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.restore();

              if (obs.kind === 'beam' && box.maxZ < room.heightM - 0.04) {
                const topCorners = [
                  { x: box.minX, y: box.minY },
                  { x: box.maxX, y: box.minY },
                  { x: box.maxX, y: box.maxY },
                  { x: box.minX, y: box.maxY },
                ];
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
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
            }

            const cx3 = (box.minX + box.maxX) / 2;
            const cy3 = (box.minY + box.maxY) / 2;
            const cz3 = (box.minZ + box.maxZ) / 2;
            const prismFaces = [
              { id: 'bottom', pts: [b0, b3, b2, b1], shade: 0.58, depth: project({ x: cx3, y: cy3, z: box.minZ }).depth },
              { id: 'front', pts: [b0, b1, t1, t0], shade: 0.78, depth: project({ x: cx3, y: box.minY, z: cz3 }).depth },
              { id: 'back', pts: [b3, b2, t2, t3], shade: 0.72, depth: project({ x: cx3, y: box.maxY, z: cz3 }).depth },
              { id: 'left', pts: [b0, b3, t3, t0], shade: 0.9, depth: project({ x: box.minX, y: cy3, z: cz3 }).depth },
              { id: 'right', pts: [b1, b2, t2, t1], shade: 0.85, depth: project({ x: box.maxX, y: cy3, z: cz3 }).depth },
              { id: 'top', pts: [t0, t1, t2, t3], shade: 1.15, depth: project({ x: cx3, y: cy3, z: box.maxZ }).depth },
            ].sort((f1, f2) => f1.depth - f2.depth);

            for (const f of prismFaces) {
              ctx.beginPath();
              f.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
              ctx.closePath();
              ctx.fillStyle = shadeHex(baseHex, f.shade, obsSel ? 0.95 : 0.88);
              ctx.fill();
              ctx.strokeStyle = obsSel
                ? '#facc15'
                : obs.kind === 'beam' && f.id === 'top'
                  ? '#f59e0b'
                  : 'rgba(15, 23, 42, 0.65)';
              ctx.lineWidth = obsSel ? 1.8 : 0.9;
              ctx.stroke();

              // Líneas de entrepaños en estanterías
              if (obs.kind === 'shelf' && (f.id === 'front' || f.id === 'back' || f.id === 'left' || f.id === 'right') && obs.heightZ > 0.8) {
                const levels = Math.floor(obs.heightZ / 0.65);
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
                ctx.lineWidth = 1;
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

            if (obs.kind === 'column') {
              ctx.strokeStyle = obsSel ? '#38bdf8' : 'rgba(226, 232, 240, 0.55)';
              ctx.lineWidth = obsSel ? 2.2 : 1.1;
              ctx.beginPath();
              [t0, t1, t2, t3].forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
              ctx.closePath();
              ctx.stroke();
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
              ctx.font = 'bold 10px monospace';
              const otw = ctx.measureText(obsTag).width + 10;
              ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.roundRect(topCenter.sx - otw / 2, topCenter.sy - 9, otw, 16, 4);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fef08a';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(obsTag, topCenter.sx, topCenter.sy - 1);
            }
          }
        }

        // Luminarias y conos volumétricos dentro del recinto
        const roomLums = luminaires
          .filter((l) => l.roomId === room.id)
          .map((l) => ({ lum: l, pTop: project({ x: l.x, y: l.y, z: room.heightM }), pFix: project({ x: l.x, y: l.y, z: l.z }) }))
          .sort((a, b) => a.pFix.depth - b.pFix.depth);

        for (const { lum, pTop, pFix } of roomLums) {
          // Cono fotométrico 3D hacia plano de trabajo (solo si luces artificiales encendidas)
          if (showCones && artOn) {
            const dz = Math.max(0.5, lum.z - room.workPlaneM);
            const rBeam = Math.min(2.6, dz * Math.tan(((lum.beamAngleDeg || 100) * Math.PI) / 360) * 0.65);
            const c0 = project({ x: lum.x - rBeam, y: lum.y - rBeam, z: room.workPlaneM });
            const c1 = project({ x: lum.x + rBeam, y: lum.y - rBeam, z: room.workPlaneM });
            const c2 = project({ x: lum.x + rBeam, y: lum.y + rBeam, z: room.workPlaneM });
            const c3 = project({ x: lum.x - rBeam, y: lum.y + rBeam, z: room.workPlaneM });

            const coneGrad = ctx.createLinearGradient(pFix.sx, pFix.sy, (c0.sx + c2.sx) / 2, (c0.sy + c2.sy) / 2);
            coneGrad.addColorStop(0, kelvinToRgba(lum.kelvin, 0.28));
            coneGrad.addColorStop(1, kelvinToRgba(lum.kelvin, 0.02));
            ctx.fillStyle = coneGrad;
            for (const [ca, cb] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]]) {
              ctx.beginPath();
              ctx.moveTo(pFix.sx, pFix.sy);
              ctx.lineTo(ca.sx, ca.sy);
              ctx.lineTo(cb.sx, cb.sy);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Cable/tensor de suspensión
          ctx.beginPath();
          ctx.moveTo(pTop.sx, pTop.sy);
          ctx.lineTo(pFix.sx, pFix.sy);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Cuerpo 3D de luminaria (batten / linear alargado vs panel / campana)
          const isWide = lum.shape === 'batten' || lum.shape === 'linear';
          const isLumSel = isSel && lum.id === selectedLuminaireId;
          const rx = Math.max(4, (isWide ? 11.5 : 6.5) * zoom);
          const ry = Math.max(3, (isWide ? 3.8 : 4.5) * zoom);
          const lumAngleRad = (((lum.rotationDeg || 0) * Math.PI) / 180) + (yawDeg * Math.PI) / 180;
          ctx.beginPath();
          ctx.ellipse(pFix.sx, pFix.sy, rx, ry, lumAngleRad, 0, Math.PI * 2);
          ctx.fillStyle = artOn ? kelvinToRgba(lum.kelvin, 0.96) : 'rgba(100, 116, 139, 0.65)';
          ctx.fill();
          ctx.strokeStyle = isLumSel ? '#38bdf8' : artOn ? '#f59e0b' : '#64748b';
          ctx.lineWidth = isLumSel ? 2.4 : 1.4;
          ctx.stroke();

          if (isLumSel) {
            ctx.beginPath();
            ctx.ellipse(pFix.sx, pFix.sy, rx + 5, ry + 4, lumAngleRad, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }

          newLumHitBoxes.push({
            roomId: room.id,
            lumId: lum.id,
            cx: pFix.sx,
            cy: pFix.sy,
            r: Math.max(11, rx + 4),
          });
        }

        // Haces de Luz Natural y Ventanas 3D
        const roomWinGeoms = (room.windows || [])
          .map((w) => {
            const g = getWindowWorldGeometry(room, w, daylight.northAngleDeg);
            if (!g) return null;
            return { w, g, depth: project({ x: g.cx, y: g.cy, z: g.cz }).depth };
          })
          .filter((item): item is { w: NonNullable<LightingRoom['windows']>[number]; g: NonNullable<ReturnType<typeof getWindowWorldGeometry>>; depth: number } => item !== null)
          .sort((a, b) => a.depth - b.depth);

        const drawWindow3D = (item: typeof roomWinGeoms[number]) => {
          const { w, g } = item;
          const isWinSel = isSel && w.id === selectedWindowId;
          const pA0 = project({ x: g.a.x, y: g.a.y, z: g.sillZ });
          const pB0 = project({ x: g.b.x, y: g.b.y, z: g.sillZ });
          const pB1 = project({ x: g.b.x, y: g.b.y, z: g.topZ });
          const pA1 = project({ x: g.a.x, y: g.a.y, z: g.topZ });

          // Haz volumétrico de luz natural entrando al interior cuando es de día
          if (isDaytime && showCones) {
            const reach = Math.min(4.2, Math.max(2.2, g.effHeight * 2.1));
            const fa = project({ x: g.a.x + g.inNx * reach, y: g.a.y + g.inNy * reach, z: room.workPlaneM });
            const fb = project({ x: g.b.x + g.inNx * reach, y: g.b.y + g.inNy * reach, z: room.workPlaneM });
            const beamGrad = ctx.createLinearGradient(
              (pA1.sx + pB1.sx) / 2,
              (pA1.sy + pB1.sy) / 2,
              (fa.sx + fb.sx) / 2,
              (fa.sy + fb.sy) / 2
            );
            const warmSun = daylight.scenario !== 'overcast';
            beamGrad.addColorStop(0, warmSun ? 'rgba(253, 224, 71, 0.24)' : 'rgba(186, 230, 253, 0.20)');
            beamGrad.addColorStop(1, warmSun ? 'rgba(253, 224, 71, 0.01)' : 'rgba(186, 230, 253, 0.01)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(pA0.sx, pA0.sy);
            ctx.lineTo(pB0.sx, pB0.sy);
            ctx.lineTo(fb.sx, fb.sy);
            ctx.lineTo(fa.sx, fa.sy);
            ctx.closePath();
            ctx.fill();
          }

          if (!showWindows) return;

          ctx.beginPath();
          ctx.moveTo(pA0.sx, pA0.sy);
          ctx.lineTo(pB0.sx, pB0.sy);
          ctx.lineTo(pB1.sx, pB1.sy);
          ctx.lineTo(pA1.sx, pA1.sy);
          ctx.closePath();
          ctx.fillStyle = isDaytime
            ? daylight.scenario === 'overcast'
              ? 'rgba(125, 211, 252, 0.45)'
              : 'rgba(254, 240, 138, 0.45)'
            : 'rgba(56, 189, 248, 0.28)';
          ctx.fill();
          ctx.strokeStyle = isWinSel ? '#facc15' : '#38bdf8';
          ctx.lineWidth = isWinSel ? 2.4 : 1.4;
          ctx.stroke();

          // Parteluz central del marco
          const pMid0 = project({ x: g.cx, y: g.cy, z: g.sillZ });
          const pMid1 = project({ x: g.cx, y: g.cy, z: g.topZ });
          ctx.beginPath();
          ctx.moveTo(pMid0.sx, pMid0.sy);
          ctx.lineTo(pMid1.sx, pMid1.sy);
          ctx.strokeStyle = isWinSel ? '#fef08a' : 'rgba(224, 242, 254, 0.8)';
          ctx.lineWidth = 1;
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
            const wTag = `${w.name} (${g.effWidth.toFixed(1)}×${g.effHeight.toFixed(1)}m · ${g.orientation})`;
            const tagPos = project({ x: g.cx, y: g.cy, z: g.topZ + 0.28 });
            ctx.font = 'bold 10px monospace';
            const wtw = ctx.measureText(wTag).width + 10;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(tagPos.sx - wtw / 2, tagPos.sy - 9, wtw, 16, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(wTag, tagPos.sx, tagPos.sy - 1);
          }
        };

        for (const item of roomWinGeoms) {
          if (item.depth <= 0) drawWindow3D(item);
        }

        // Paredes frontales translúcidas + ventanas frontales + borde superior de cielo raso
        for (const wf of wallFaces) {
          if (wf.depth > 0) drawWallFace(wf, true);
        }
        for (const item of roomWinGeoms) {
          if (item.depth > 0) drawWindow3D(item);
        }
        const ceilPts = poly.map((p) => project({ x: p.x, y: p.y, z: room.heightM }));
        ctx.beginPath();
        ceilPts.forEach((cp, i) => (i === 0 ? ctx.moveTo(cp.sx, cp.sy) : ctx.lineTo(cp.sx, cp.sy)));
        ctx.closePath();
        ctx.strokeStyle = isSel ? '#38bdf8' : 'rgba(148, 163, 184, 0.5)';
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.stroke();

        // Etiqueta flotante 3D de Recinto + E_med
        const lblPos = project({ x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2, z: room.heightM + 0.35 });
        const badgeText = `${room.name} · ${roomStats?.eAvg ?? 0} lx (${roomStats?.luminaireCount ?? 0}u)`;
        ctx.font = 'bold 11px monospace';
        const tw = ctx.measureText(badgeText).width + 14;
        ctx.fillStyle = isSel ? 'rgba(2, 132, 199, 0.92)' : 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = roomStats?.compliant ? '#22c55e' : '#f59e0b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(lblPos.sx - tw / 2, lblPos.sy - 11, tw, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, lblPos.sx, lblPos.sy - 1);
      }

      // Brújula Norte compacta sincronizada con cámara y ángulo Norte
      const nRad = ((daylight.northAngleDeg || 0) * Math.PI) / 180;
      const pCompO = project({ x: centerWorld.x, y: centerWorld.y, z: 0 });
      const pCompN = project({ x: centerWorld.x + Math.sin(nRad) * 2.5, y: centerWorld.y - Math.cos(nRad) * 2.5, z: 0 });
      const compAng = Math.atan2(pCompN.sy - pCompO.sy, pCompN.sx - pCompO.sx);
      const compX = 28;
      const compY = cssH - (cssW >= 640 ? 54 : 26);
      ctx.save();
      ctx.translate(compX, compY);
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.rotate(compAng);
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.rotate(-compAng);
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, -21);
      ctx.restore();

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
  }, [rooms, luminaires, summary, daylight, selectedRoomId, selectedObstacleId, selectedWindowId, selectedLuminaireId, yawDeg, pitchDeg, zoom, showIsolux, showCones, showWindows, showObstacles, showWalls, showGrid, centerWorld, worldSpan]);

  const setPreset = (y: number, p: number, z = 1.0) => {
    setYawDeg(y);
    setPitchDeg(p);
    setZoom(z);
  };

  /** Desproyección analítica exacta de un clic en pantalla al plano horizontal z = targetZ */
  const unprojectToPlane = (cx: number, cy: number, targetZ: number): { x: number; y: number } | null => {
    const p = projParamsRef.current;
    if (!p) return null;
    const u = (cx - p.cssW / 2) / p.baseScale;
    const v = (cy - p.cssH / 2) / p.baseScale;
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

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-[340px] w-full h-full rounded-xl border border-slate-700 bg-slate-950 overflow-hidden select-none touch-none"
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
        if (Math.hypot(dx, dy) > 4) d.moved = true;
        setYawDeg(d.yaw + dx * 0.45);
        setPitchDeg(Math.max(8, Math.min(89, d.pitch + dy * 0.35)));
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

      {/* Barra superior compacta: Vistas (izq) y Menú Capas (der) */}
      <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1.5 z-10 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1 pointer-events-auto">
          {[
            { label: '3D Iso', yaw: -38, pitch: 32 },
            { label: 'Planta 2D', yaw: 0, pitch: 88 },
            { label: 'Frente', yaw: 0, pitch: 14 },
          ].map((cam) => (
            <button
              key={cam.label}
              type="button"
              onClick={(e) => { e.stopPropagation(); setPreset(cam.yaw, cam.pitch); }}
              className="px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-sky-600 border border-slate-700 text-[10.5px] font-bold text-slate-200 flex items-center gap-1 shadow"
            >
              <Eye className="w-3 h-3" /> {cam.label}
            </button>
          ))}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setPreset(-38, 32, 1.0); }}
            className="px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10.5px] text-slate-300 flex items-center gap-1"
            title="Restablecer vista 3D"
          >
            <RotateCcw className="w-3 h-3" /> {Math.round(zoom * 100)}%
          </button>
        </div>

        <div ref={layersRef} className="relative pointer-events-auto ml-auto">
          <button
            type="button"
            aria-label="Capas 3D"
            onClick={(e) => { e.stopPropagation(); setLayersOpen((v) => !v); }}
            className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1.5 shadow transition ${
              layersOpen ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Capas
          </button>

          {layersOpen && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-slate-700 bg-slate-950/95 shadow-2xl p-2 space-y-1 z-20"
            >
              {[
                { label: 'Mapa Isolux', on: showIsolux, toggle: () => setShowIsolux((v) => !v) },
                { label: 'Conos de Luz', on: showCones, toggle: () => setShowCones((v) => !v) },
                { label: 'Ventanas', on: showWindows, toggle: () => setShowWindows((v) => !v) },
                { label: 'Obstáculos', on: showObstacles, toggle: () => setShowObstacles((v) => !v) },
                { label: 'Muros Cutaway', on: showWalls, toggle: () => setShowWalls((v) => !v) },
                { label: 'Grilla Suelo', on: showGrid, toggle: () => setShowGrid((v) => !v) },
                { label: 'Escala Isolux', on: showLegend, toggle: () => setShowLegend((v) => !v) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                    item.on ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-400 hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={`w-2 h-2 rounded-full ${item.on ? 'bg-amber-400' : 'bg-slate-600'}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {placeMode && (
        <div className="pointer-events-none absolute bottom-2.5 left-14 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 w-fit mx-auto px-2.5 sm:px-3 py-1 rounded-full bg-amber-500/95 text-slate-950 text-[10px] sm:text-[11px] font-extrabold shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Toca el recinto para colocar</span>
          <span className="hidden sm:inline">Haz clic en el recinto para colocar luminaria</span>
        </div>
      )}

      {/* Escala Isolux opcional desde Capas */}
      {showLegend && (
        <div className="hidden sm:flex items-center gap-2 absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800 text-[10px] font-mono text-slate-300">
          <span>Isolux (lx):</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-blue-700" />Bajo</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-cyan-500" />Medio</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-emerald-500" />Óptimo</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-yellow-400" />Alto</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-orange-500" />Máx</span>
        </div>
      )}
    </div>
  );
};
