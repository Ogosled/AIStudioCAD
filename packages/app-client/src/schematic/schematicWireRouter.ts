import type { Component, ElectricalPotential, WayPoint, Wire } from '@cad/shared-schemas';
import { getDefaultSymbolForCategory, getSymbolById } from '@cad/symbol-assets';

export interface Point {
  x: number;
  y: number;
}

export interface RoutedSchematicWire {
  wireIndex: number;
  points: Point[];
  isManual: boolean;
  netId: string;
  netLabel: string;
  labelPoint: Point;
  junctionPoints: Point[];
  crossingPoints: Point[];
}

export interface NetEndpointInfo {
  nodeId: string;
  nodeTag: string;
  pinId: string;
}

export interface NetSummary {
  netId: string;
  label: string;
  potential: ElectricalPotential;
  wireIndices: number[];
  endpoints: NetEndpointInfo[];
  summaryText: string;
}

interface ObstacleBox {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface PinKeepout {
  nodeId: string;
  pinId: string;
  netId?: string;
  x: number;
  y: number;
}

interface PlacedSeg {
  wireIndex: number;
  netId: string;
  axis: 'h' | 'v';
  coord: number;
  min: number;
  max: number;
}

const round10 = (v: number): number => Math.round(v / 10) * 10;

export function getSymbolDimensions(comp: Component): { width: number; height: number } {
  const sym = (comp.symbolId ? getSymbolById(comp.symbolId) : undefined) || getDefaultSymbolForCategory(comp.category);
  return {
    width: sym?.widthPx || 80,
    height: sym?.heightPx || 80,
  };
}

export function getNodePinWorldPos(
  comp: Component,
  pinId: string,
  dragPositions?: Record<string, Point>
): { pos: Point; normal: Point } {
  const sym = (comp.symbolId ? getSymbolById(comp.symbolId) : undefined) || getDefaultSymbolForCategory(comp.category);
  const w = sym?.widthPx || 80;
  const h = sym?.heightPx || 80;
  const pin = sym?.pins.find((p) => p.id === pinId) || comp.pins?.find((p) => p.id === pinId);
  const lx = pin ? pin.x : w / 2;
  const ly = pin ? pin.y : h / 2;
  const cx = w / 2;
  const cy = h / 2;
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = (lx - cx) * cos - (ly - cy) * sin + cx;
  const ry = (lx - cx) * sin + (ly - cy) * cos + cy;
  const baseX = dragPositions?.[comp.id]?.x ?? comp.x ?? 0;
  const baseY = dragPositions?.[comp.id]?.y ?? comp.y ?? 0;

  let lnx = 0;
  let lny = 0;
  if (ly <= 4) lny = -1;
  else if (ly >= h - 4) lny = 1;
  else if (lx <= 4) lnx = -1;
  else if (lx >= w - 4) lnx = 1;

  const nx = Math.round(lnx * cos - lny * sin);
  const ny = Math.round(lnx * sin + lny * cos);

  return {
    pos: {
      x: Math.round((baseX + rx) * 10) / 10,
      y: Math.round((baseY + ry) * 10) / 10,
    },
    normal: { x: nx, y: ny },
  };
}

export function computeNetIds(wires: Wire[]): string[] {
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let cur = parent.get(k) || k;
    while (cur !== (parent.get(cur) || cur)) {
      cur = parent.get(cur) || cur;
    }
    let root = k;
    while (root !== cur) {
      const next = parent.get(root) || root;
      parent.set(root, cur);
      root = next;
    }
    return cur;
  };
  const unite = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  for (const w of wires) {
    unite(`${w.fromNode}:${w.fromPin}`, `${w.toNode}:${w.toPin}`);
  }

  return wires.map((w) => find(`${w.fromNode}:${w.fromPin}`));
}

export function cleanupOrthogonalPolyline(raw: Point[]): Point[] {
  if (raw.length < 2) return raw.map((p) => ({ x: p.x, y: p.y }));
  const step1: Point[] = [{ x: raw[0].x, y: raw[0].y }];
  for (let i = 1; i < raw.length; i++) {
    const prev = step1[step1.length - 1];
    const cur = raw[i];
    if (Math.abs(cur.x - prev.x) < 0.5 && Math.abs(cur.y - prev.y) < 0.5) continue;
    if (Math.abs(cur.x - prev.x) > 0.5 && Math.abs(cur.y - prev.y) > 0.5) {
      step1.push({ x: cur.x, y: prev.y });
    }
    step1.push({ x: cur.x, y: cur.y });
  }
  if (step1.length < 2) return [raw[0], raw[raw.length - 1]];

  const out: Point[] = [step1[0]];
  for (let i = 1; i < step1.length - 1; i++) {
    const a = out[out.length - 1];
    const b = step1[i];
    const c = step1[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!sameX && !sameY) out.push(b);
  }
  out.push(step1[step1.length - 1]);
  return out;
}

export function normalizeOrthogonalPolyline(waypoints: WayPoint[], src: Point, tgt: Point): Point[] {
  if (waypoints.length < 2) return cleanupOrthogonalPolyline([src, tgt]);
  const pts = waypoints.map((p) => ({ x: p.x, y: p.y }));
  pts[0] = { x: src.x, y: src.y };
  pts[pts.length - 1] = { x: tgt.x, y: tgt.y };

  if (pts.length === 2) {
    if (Math.abs(src.x - tgt.x) < 1 || Math.abs(src.y - tgt.y) < 1) {
      return cleanupOrthogonalPolyline(pts);
    }
    const midY = round10((src.y + tgt.y) / 2);
    return cleanupOrthogonalPolyline([src, { x: src.x, y: midY }, { x: tgt.x, y: midY }, tgt]);
  }

  // Re-alinear el primer tramo sin mover el resto de la traza manual
  const p1 = pts[1];
  const p2 = pts[2];
  if (Math.abs(p1.y - p2.y) < 2) {
    pts[1] = { x: src.x, y: p1.y };
  } else {
    pts[1] = { x: p1.x, y: src.y };
  }

  const last = pts.length - 1;
  const q1 = pts[last - 1];
  const q2 = pts[last - 2];
  if (Math.abs(q1.y - q2.y) < 2) {
    pts[last - 1] = { x: tgt.x, y: q1.y };
  } else {
    pts[last - 1] = { x: q1.x, y: tgt.y };
  }

  return cleanupOrthogonalPolyline(pts);
}

export function dragPolylineSegment(points: Point[], segIndex: number, dx: number, dy: number): Point[] {
  const pts = cleanupOrthogonalPolyline(points).map((p) => ({ ...p }));
  if (segIndex < 0 || segIndex >= pts.length - 1) return pts;

  const a = pts[segIndex];
  const b = pts[segIndex + 1];
  const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);

  if (isHoriz) {
    const stepY = round10(dy);
    if (stepY === 0) return pts;
    const newY = round10(a.y + stepY);

    if (segIndex === 0 && pts.length === 2) {
      return cleanupOrthogonalPolyline([
        a,
        { x: a.x, y: newY },
        { x: b.x, y: newY },
        b,
      ]);
    }
    if (segIndex === 0) {
      pts[1] = { ...pts[1], y: newY };
      pts.splice(1, 0, { x: a.x, y: newY });
      return cleanupOrthogonalPolyline(pts);
    }
    if (segIndex + 1 === pts.length - 1) {
      const endPt = { ...b };
      pts[segIndex] = { ...pts[segIndex], y: newY };
      pts.splice(pts.length - 1, 0, { x: endPt.x, y: newY });
      return cleanupOrthogonalPolyline(pts);
    }
    pts[segIndex].y = newY;
    pts[segIndex + 1].y = newY;
    return cleanupOrthogonalPolyline(pts);
  }

  const stepX = round10(dx);
  if (stepX === 0) return pts;
  const newX = round10(a.x + stepX);

  if (pts.length === 2) {
    const dir = b.y >= a.y ? 1 : -1;
    const span = Math.abs(b.y - a.y);
    const stub = span >= 30 ? 10 * dir : 0;
    const y1 = round10(a.y + stub);
    const y2 = round10(b.y - stub);
    return cleanupOrthogonalPolyline([
      a,
      ...(stub !== 0 ? [{ x: a.x, y: y1 }] : []),
      { x: newX, y: y1 },
      { x: newX, y: y2 },
      ...(stub !== 0 ? [{ x: b.x, y: y2 }] : []),
      b,
    ]);
  }

  if (segIndex === 0) {
    const dir = b.y >= a.y ? 1 : -1;
    const yStub = Math.abs(b.y - a.y) >= 20 ? round10(a.y + 10 * dir) : a.y;
    pts[1] = { x: newX, y: b.y };
    pts.splice(1, 0, { x: a.x, y: yStub }, { x: newX, y: yStub });
    return cleanupOrthogonalPolyline(pts);
  }
  if (segIndex + 1 === pts.length - 1) {
    const dir = a.y >= b.y ? 1 : -1;
    const yStub = Math.abs(a.y - b.y) >= 20 ? round10(b.y + 10 * dir) : b.y;
    pts[segIndex] = { x: newX, y: a.y };
    pts.splice(pts.length - 1, 0, { x: newX, y: yStub }, { x: b.x, y: yStub });
    return cleanupOrthogonalPolyline(pts);
  }

  pts[segIndex].x = newX;
  pts[segIndex + 1].x = newX;
  return cleanupOrthogonalPolyline(pts);
}

export function legacyBendToPolyline(src: Point, tgt: Point, bendX = 0, bendY = 0): Point[] {
  const baseMidX = round10((src.x + tgt.x) / 2);
  const baseMidY = round10((src.y + tgt.y) / 2);
  const midX = round10(baseMidX + bendX);
  const midY = round10(baseMidY + bendY);
  const alignedX = Math.abs(src.x - tgt.x) < 3;
  if (alignedX && bendX === 0 && bendY === 0) return [src, tgt];
  if (bendX === 0) return cleanupOrthogonalPolyline([src, { x: src.x, y: midY }, { x: tgt.x, y: midY }, tgt]);
  const yStub = round10(src.y + (tgt.y >= src.y ? 10 : -10));
  const yBottom = alignedX && bendY === 0 ? round10(tgt.y + (tgt.y >= src.y ? -10 : 10)) : midY;
  return cleanupOrthogonalPolyline([
    src,
    { x: src.x, y: yStub },
    { x: midX, y: yStub },
    { x: midX, y: yBottom },
    { x: tgt.x, y: yBottom },
    tgt,
  ]);
}

export function pointsToSvgPath(points: Point[]): string {
  if (points.length === 0) return '';
  return points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
}

/**
 * Genera el path SVG ortogonal insertando arcos semicirculares de salto ("puentes / jump-overs")
 * en los cruces horizontales sobre conductores verticales de distinta red eléctrica.
 */
export function pointsToSvgPathWithCrossings(
  points: Point[],
  crossings?: Point[],
  radius = 4.5
): string {
  if (points.length === 0) return '';
  if (!crossings || crossings.length === 0) return pointsToSvgPath(points);

  const cmds: string[] = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const isH = Math.abs(a.y - b.y) < 1 && Math.abs(a.x - b.x) > radius * 3;
    if (!isH) {
      cmds.push(`L ${b.x} ${b.y}`);
      continue;
    }

    const dir = b.x > a.x ? 1 : -1;
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const segCrossings = crossings
      .filter((c) => Math.abs(c.y - a.y) < 1.5 && c.x > minX + radius + 2 && c.x < maxX - radius - 2)
      .sort((p, q) => (dir > 0 ? p.x - q.x : q.x - p.x));

    if (segCrossings.length === 0) {
      cmds.push(`L ${b.x} ${b.y}`);
      continue;
    }

    let cursorX = a.x;
    for (const c of segCrossings) {
      const startArcX = c.x - dir * radius;
      const endArcX = c.x + dir * radius;
      // Evitar solapamiento si dos cruces están muy próximos
      if (dir > 0 ? startArcX < cursorX + 1 : startArcX > cursorX - 1) continue;
      if (dir > 0 ? endArcX > b.x - 1 : endArcX < b.x + 1) continue;
      // Arco siempre hacia arriba (sweep = 1 en izq→der, sweep = 0 en der→izq)
      const sweep = dir > 0 ? 1 : 0;
      cmds.push(`L ${startArcX.toFixed(1)} ${a.y.toFixed(1)}`);
      cmds.push(`A ${radius} ${radius} 0 0 ${sweep} ${endArcX.toFixed(1)} ${a.y.toFixed(1)}`);
      cursorX = endArcX;
    }
    cmds.push(`L ${b.x} ${b.y}`);
  }
  return cmds.join(' ');
}

/** Construye una polilínea ortogonal paso a paso para dibujo manual estilo CADe_SIMU (90° estrictos). */
export function buildInteractiveOrthoPreview(
  start: Point,
  waypoints: Point[],
  cursor: Point | null
): Point[] {
  const pts: Point[] = [start];
  const pushOrtho = (target: Point) => {
    const prev = pts[pts.length - 1];
    if (Math.abs(target.x - prev.x) < 1 && Math.abs(target.y - prev.y) < 1) return;
    if (Math.abs(target.x - prev.x) >= 1 && Math.abs(target.y - prev.y) >= 1) {
      // Elegir esquina en L siguiendo la dirección predominante del trazo
      const dx = Math.abs(target.x - prev.x);
      const dy = Math.abs(target.y - prev.y);
      if (dy >= dx) {
        pts.push({ x: prev.x, y: target.y });
      } else {
        pts.push({ x: target.x, y: prev.y });
      }
    }
    pts.push(target);
  };

  for (const wp of waypoints) pushOrtho(wp);
  if (cursor) pushOrtho(cursor);
  return cleanupOrthogonalPolyline(pts);
}

/** Proyecta un punto del cursor sobre el tramo ortogonal más cercano de una polilínea (grilla 10px). */
export function projectPointOntoPolyline(
  points: Point[],
  cursor: Point
): { point: Point; distance: number; segIndex: number } | null {
  if (points.length < 2) return null;
  let best: { point: Point; distance: number; segIndex: number } | null = null;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const isH = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
    let cand: Point;
    if (isH) {
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const clampedX = Math.max(minX, Math.min(maxX, cursor.x));
      const snappedX = Math.max(minX, Math.min(maxX, round10(clampedX)));
      cand = { x: Math.round(snappedX * 10) / 10, y: Math.round(a.y * 10) / 10 };
    } else {
      const minY = Math.min(a.y, b.y);
      const maxY = Math.max(a.y, b.y);
      const clampedY = Math.max(minY, Math.min(maxY, cursor.y));
      const snappedY = Math.max(minY, Math.min(maxY, round10(clampedY)));
      cand = { x: Math.round(a.x * 10) / 10, y: Math.round(snappedY * 10) / 10 };
    }
    const d = Math.hypot(cursor.x - cand.x, cursor.y - cand.y);
    if (!best || d < best.distance) {
      best = { point: cand, distance: d, segIndex: i };
    }
  }
  return best;
}

function hasPlacedNetSegmentNear(placed: PlacedSeg[], netId: string, pt: Point, tol = 6): boolean {
  return placed.some(
    (seg) =>
      seg.netId === netId &&
      ((seg.axis === 'h' &&
        Math.abs(seg.coord - pt.y) <= tol &&
        pt.x >= seg.min - tol &&
        pt.x <= seg.max + tol) ||
        (seg.axis === 'v' &&
          Math.abs(seg.coord - pt.x) <= tol &&
          pt.y >= seg.min - tol &&
          pt.y <= seg.max + tol))
  );
}

function buildObstacleBoxes(nodes: Component[], dragPositions?: Record<string, Point>): Map<string, ObstacleBox> {
  const map = new Map<string, ObstacleBox>();
  for (const n of nodes) {
    if (n.category === 'power_source_ac') continue;
    const { width, height } = getSymbolDimensions(n);
    const x = dragPositions?.[n.id]?.x ?? n.x ?? 0;
    const y = dragPositions?.[n.id]?.y ?? n.y ?? 0;
    map.set(n.id, {
      id: n.id,
      left: x + 2,
      right: x + width - 2,
      top: y + 6,
      bottom: y + height - 6,
    });
  }
  return map;
}

function buildPinKeepouts(
  nodes: Component[],
  wires: Wire[],
  netIds: string[],
  dragPositions?: Record<string, Point>
): PinKeepout[] {
  const pinToNet = new Map<string, string>();
  wires.forEach((w, idx) => {
    pinToNet.set(`${w.fromNode}:${w.fromPin}`, netIds[idx]);
    pinToNet.set(`${w.toNode}:${w.toPin}`, netIds[idx]);
  });

  const keepouts: PinKeepout[] = [];
  for (const n of nodes) {
    if (n.category === 'power_source_ac') continue;
    const sym = (n.symbolId ? getSymbolById(n.symbolId) : undefined) || getDefaultSymbolForCategory(n.category);
    const pins = sym?.pins?.length ? sym.pins : n.pins || [];
    for (const p of pins) {
      const world = getNodePinWorldPos(n, p.id, dragPositions).pos;
      keepouts.push({
        nodeId: n.id,
        pinId: p.id,
        netId: pinToNet.get(`${n.id}:${p.id}`),
        x: world.x,
        y: world.y,
      });
    }
  }
  return keepouts;
}

function horizHitsBox(y: number, x1: number, x2: number, box: ObstacleBox): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  return y > box.top && y < box.bottom && maxX > box.left && minX < box.right;
}

function vertHitsBox(x: number, y1: number, y2: number, box: ObstacleBox): boolean {
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return x > box.left && x < box.right && maxY > box.top && minY < box.bottom;
}

function segmentNearPoint(a: Point, b: Point, px: number, py: number, clearance: number): boolean {
  const isH = Math.abs(a.y - b.y) < 1;
  if (isH) {
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    return Math.abs(a.y - py) < clearance && px >= minX - clearance * 0.6 && px <= maxX + clearance * 0.6;
  }
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  return Math.abs(a.x - px) < clearance && py >= minY - clearance * 0.6 && py <= maxY + clearance * 0.6;
}

function scorePolyline(
  pts: Point[],
  netId: string,
  fromNode: string,
  fromPin: string,
  toNode: string,
  toPin: string,
  srcNormal: Point,
  tgtNormal: Point,
  boxes: Map<string, ObstacleBox>,
  pinKeepouts: PinKeepout[],
  placed: PlacedSeg[],
  preferredBusY?: number,
  prevHubY?: number,
  preferredTrackY?: number
): number {
  let score = 0;
  let totalLen = 0;
  let hitsPreferredBus = false;
  let hitsPrevHub = false;
  let hitsPreferredTrack = false;

  // Penalizar si el primer o último tramo sale en contra de la normal del borne o dobla sin cuello recto (pin stub)
  if (pts.length >= 3) {
    const p0 = pts[0];
    const p1 = pts[1];
    const dx0 = p1.x - p0.x;
    const dy0 = p1.y - p0.y;
    const len0 = Math.abs(dx0) + Math.abs(dy0);
    if (srcNormal.y !== 0) {
      // Borne superior/inferior: preferir salida vertical siguiendo normal de al menos 10px
      if (Math.abs(dy0) < 1) score += 160;
      else if (Math.sign(dy0) !== Math.sign(srcNormal.y)) score += 260;
      else if (len0 < 9) score += 65;
    } else if (srcNormal.x !== 0) {
      if (Math.abs(dx0) < 1) score += 120;
      else if (Math.sign(dx0) !== Math.sign(srcNormal.x)) score += 220;
    }

    const q1 = pts[pts.length - 2];
    const q0 = pts[pts.length - 1];
    const dxEnd = q1.x - q0.x;
    const dyEnd = q1.y - q0.y;
    const lenEnd = Math.abs(dxEnd) + Math.abs(dyEnd);
    if (tgtNormal.y !== 0) {
      if (Math.abs(dyEnd) < 1) score += 160;
      else if (Math.sign(dyEnd) !== Math.sign(tgtNormal.y)) score += 260;
      else if (lenEnd < 9) score += 65;
    } else if (tgtNormal.x !== 0) {
      if (Math.abs(dxEnd) < 1) score += 120;
      else if (Math.sign(dxEnd) !== Math.sign(tgtNormal.x)) score += 220;
    }
  }

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const isH = Math.abs(a.y - b.y) < 1;
    const min = isH ? Math.min(a.x, b.x) : Math.min(a.y, b.y);
    const max = isH ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
    totalLen += max - min;

    if (isH && max - min > 1) {
      if (preferredBusY !== undefined && Math.abs(a.y - preferredBusY) < 1) hitsPreferredBus = true;
      if (prevHubY !== undefined && Math.abs(a.y - prevHubY) < 1) hitsPrevHub = true;
      if (preferredTrackY !== undefined && Math.abs(a.y - preferredTrackY) < 1) hitsPreferredTrack = true;
    }

    for (const [id, box] of boxes.entries()) {
      const skipEndpoint = id === fromNode || id === toNode;
      if (isH) {
        if (!skipEndpoint && horizHitsBox(a.y, a.x, b.x, box)) score += 1300;
      } else {
        if (vertHitsBox(a.x, a.y, b.y, box)) {
          score += skipEndpoint ? 320 : 1300;
        }
      }
    }

    // Zona de exclusión de bornes ajenos: un cable nunca debe rozar un borne al que no está conectado
    for (const pk of pinKeepouts) {
      if (pk.netId === netId) continue;
      if ((pk.nodeId === fromNode && pk.pinId === fromPin) || (pk.nodeId === toNode && pk.pinId === toPin)) continue;
      if (segmentNearPoint(a, b, pk.x, pk.y, 8.5)) {
        score += 460;
      }
    }

    for (const seg of placed) {
      if (seg.netId === netId) continue;
      if (isH && seg.axis === 'h') {
        const dy = Math.abs(seg.coord - a.y);
        if (Math.max(min, seg.min) <= Math.min(max, seg.max)) {
          if (dy < 4) score += 1200; // Superposición prohibida
          else if (dy < 10) score += 240; // Carriles demasiado pegados (< 10px)
        }
      } else if (!isH && seg.axis === 'v') {
        const dx = Math.abs(seg.coord - a.x);
        if (Math.max(min, seg.min) <= Math.min(max, seg.max)) {
          if (dx < 4) score += 1200;
          else if (dx < 10) score += 240;
        }
      } else if (isH && seg.axis === 'v') {
        if (seg.coord > min && seg.coord < max && a.y > seg.min && a.y < seg.max) score += 22;
      } else if (!isH && seg.axis === 'h') {
        if (a.x > seg.min && a.x < seg.max && seg.coord > min && seg.coord < max) score += 22;
      }
    }
  }

  score += Math.round(totalLen) * 0.01;
  score += Math.max(0, pts.length - 4) * 8;
  if (hitsPreferredBus) score -= 45;
  if (hitsPrevHub) score -= 12;
  if (hitsPreferredTrack) score -= 55;
  return score;
}

function recordSegments(wireIndex: number, netId: string, pts: Point[], placed: PlacedSeg[]) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (Math.abs(a.y - b.y) < 1) {
      placed.push({ wireIndex, netId, axis: 'h', coord: a.y, min: Math.min(a.x, b.x), max: Math.max(a.x, b.x) });
    } else if (Math.abs(a.x - b.x) < 1) {
      placed.push({ wireIndex, netId, axis: 'v', coord: a.x, min: Math.min(a.y, b.y), max: Math.max(a.y, b.y) });
    }
  }
}

/** Calcula la etiqueta equipotencial normativa IEC para cada red (L1/L2/L3/N/PE/+24V/0V o 1, 2, 3...). */
function assignNetLabels(
  wires: Wire[],
  netIds: string[],
  routes: RoutedSchematicWire[],
  wirePotentials?: Record<number, ElectricalPotential>
): Map<string, string> {
  const byNet = new Map<string, number[]>();
  netIds.forEach((nid, idx) => {
    if (!byNet.has(nid)) byNet.set(nid, []);
    byNet.get(nid)!.push(idx);
  });

  const labels = new Map<string, string>();
  const unnamed: { netId: string; minY: number; minX: number }[] = [];

  for (const [netId, indices] of byNet.entries()) {
    let supplyLabel: string | null = null;
    for (const idx of indices) {
      const w = wires[idx];
      const pot = wirePotentials?.[idx];
      if (w.fromPin === 'PE' || w.toPin === 'PE' || pot === 'PE') { supplyLabel = 'PE'; break; }
      if (w.fromPin === 'N' || w.toPin === 'N' || pot === 'N') { supplyLabel = 'N'; break; }
      if (w.fromPin === 'DC_NEG' || w.toPin === 'DC_NEG' || pot === 'DC_NEG') { supplyLabel = '0V'; break; }
      if (w.fromPin === 'DC_POS' || w.toPin === 'DC_POS' || pot === 'DC_POS') { supplyLabel = '+24V'; break; }
      if (w.fromPin === 'L1' || w.toPin === 'L1') { supplyLabel = 'L1'; break; }
      if (w.fromPin === 'L2' || w.toPin === 'L2') { supplyLabel = 'L2'; break; }
      if (w.fromPin === 'L3' || w.toPin === 'L3') { supplyLabel = 'L3'; break; }
    }
    if (supplyLabel) {
      labels.set(netId, supplyLabel);
    } else {
      let minY = Infinity;
      let minX = Infinity;
      for (const idx of indices) {
        for (const pt of routes[idx]?.points || []) {
          if (pt.y < minY || (Math.abs(pt.y - minY) < 4 && pt.x < minX)) {
            minY = pt.y;
            minX = pt.x;
          }
        }
      }
      unnamed.push({ netId, minY: Number.isFinite(minY) ? minY : 0, minX: Number.isFinite(minX) ? minX : 0 });
    }
  }

  unnamed.sort((a, b) => (Math.abs(a.minY - b.minY) > 15 ? a.minY - b.minY : a.minX - b.minX));
  unnamed.forEach((item, i) => {
    labels.set(item.netId, String(i + 1));
  });

  return labels;
}

/** Selecciona el punto más despejado sobre el tramo recto más largo para ubicar la etiqueta de cable. */
function pickWireLabelPoint(points: Point[], junctions: Point[], crossings: Point[]): Point {
  if (points.length < 2) return points[0] || { x: 0, y: 0 };
  let bestPt: Point = {
    x: Math.round((points[0].x + points[1].x) / 2),
    y: Math.round((points[0].y + points[1].y) / 2),
  };
  let bestScore = -Infinity;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 16) continue;
    const isH = Math.abs(a.y - b.y) < 1;
    // Evaluar 3 posiciones candidatas a lo largo del tramo (50%, 35%, 65%)
    for (const frac of [0.5, 0.35, 0.65]) {
      const cand: Point = {
        x: Math.round(a.x + (b.x - a.x) * frac),
        y: Math.round(a.y + (b.y - a.y) * frac),
      };
      let score = len + (isH ? 18 : 0) - Math.abs(frac - 0.5) * 14;
      for (const jp of junctions) {
        if (Math.hypot(cand.x - jp.x, cand.y - jp.y) < 16) score -= 80;
      }
      for (const cp of crossings) {
        if (Math.hypot(cand.x - cp.x, cand.y - cp.y) < 16) score -= 70;
      }
      if (score > bestScore) {
        bestScore = score;
        bestPt = cand;
      }
    }
  }
  return bestPt;
}

export function computeSchematicWireRoutes(
  nodes: Component[],
  wires: Wire[],
  wirePotentials?: Record<number, ElectricalPotential>,
  dragPositions?: Record<string, Point>
): RoutedSchematicWire[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const netIds = computeNetIds(wires);
  const boxes = buildObstacleBoxes(nodes, dragPositions);
  const pinKeepouts = buildPinKeepouts(nodes, wires, netIds, dragPositions);
  const endpoints = wires.map((w) => {
    const fn = nodeMap.get(w.fromNode);
    const tn = nodeMap.get(w.toNode);
    const s = fn ? getNodePinWorldPos(fn, w.fromPin, dragPositions) : { pos: { x: 0, y: 0 }, normal: { x: 0, y: 1 } };
    const t = tn ? getNodePinWorldPos(tn, w.toPin, dragPositions) : { pos: { x: 0, y: 0 }, normal: { x: 0, y: -1 } };
    return { s, t, fn, tn };
  });

  // 1. Detectar haces trifásicos paralelos entre el mismo par de aparatos (ej. Q1->KM1, QM1->KM3)
  //    para asignarles carriles horizontales paralelos escalonados (estilo CADe_SIMU sin cruces)
  const bundlePreferredTrackY = new Map<number, number>();
  const pairGroups = new Map<string, number[]>();
  wires.forEach((w, idx) => {
    if (w.waypoints?.length || w.bendX || w.bendY || w.tapPoint || w.fromTapPoint) return;
    const { s, t } = endpoints[idx];
    // Solo agrupar cuando hay desplazamiento horizontal (si ya son verticales rectos, van directo)
    if (Math.abs(s.pos.x - t.pos.x) < 10) return;
    const key = `${w.fromNode}=>${w.toNode}`;
    if (!pairGroups.has(key)) pairGroups.set(key, []);
    pairGroups.get(key)!.push(idx);
  });

  for (const [, indices] of pairGroups.entries()) {
    if (indices.length < 2 || indices.length > 4) continue;
    // Ordenar de izquierda a derecha según borne de salida para mantener paralelismo sin entrelazar
    const sorted = [...indices].sort((a, b) => endpoints[a].s.pos.x - endpoints[b].s.pos.x);
    const first = endpoints[sorted[0]];
    const goingRight = first.t.pos.x > first.s.pos.x;
    const avgMidY = round10(
      sorted.reduce((acc, i) => acc + (endpoints[i].s.pos.y + endpoints[i].t.pos.y) / 2, 0) / sorted.length
    );
    const count = sorted.length;
    sorted.forEach((wireIdx, rank) => {
      // Si el haz gira hacia la derecha, el cable de más a la izquierda sube/baja al carril exterior para 0 cruces
      const orderedRank = goingRight ? count - 1 - rank : rank;
      const offset = (orderedRank - Math.floor((count - 1) / 2)) * 10;
      bundlePreferredTrackY.set(wireIdx, round10(avgMidY + offset));
    });
  }

  // 2. Agrupar retornos comunes (Neutro N, Tierra PE, 0V DC_NEG) en barra horizontal inferior ordenada
  const sharedBusY = new Map<string, number>();
  const busMembers = new Map<string, number[]>();
  wires.forEach((w, idx) => {
    if (w.waypoints?.length || w.bendX || w.bendY || w.tapPoint || w.fromTapPoint) return;
    const pot = wirePotentials?.[idx];
    const isNeutralOrBus =
      pot === 'N' || pot === 'PE' || pot === 'DC_NEG' ||
      w.toPin === 'N' || w.fromPin === 'N' ||
      w.toPin === 'PE' || w.fromPin === 'PE' ||
      w.toPin === 'DC_NEG' || w.fromPin === 'DC_NEG';
    if (!isNeutralOrBus) return;
    const key = `bus:${netIds[idx]}`;
    if (!busMembers.has(key)) busMembers.set(key, []);
    busMembers.get(key)!.push(idx);
  });

  for (const [key, indices] of busMembers.entries()) {
    if (indices.length < 2) continue;
    const ys: number[] = [];
    let minBusX = Infinity;
    let maxBusX = -Infinity;
    for (const idx of indices) {
      const { s, t, fn, tn } = endpoints[idx];
      minBusX = Math.min(minBusX, s.pos.x, t.pos.x);
      maxBusX = Math.max(maxBusX, s.pos.x, t.pos.x);
      if (fn?.symbolId === 'power-line-n' || wires[idx].fromPin === 'N' || wires[idx].fromPin === 'DC_NEG') {
        ys.push(s.pos.y);
      }
      if (tn?.symbolId === 'power-line-n' || wires[idx].toPin === 'N' || wires[idx].toPin === 'DC_NEG') {
        ys.push(t.pos.y);
      }
    }
    const maxLoadY = Math.max(
      ...indices.map((i) => {
        const w = wires[i];
        const { s, t, fn, tn } = endpoints[i];
        const sy = fn?.symbolId === 'power-line-n' || w.fromPin === 'N' || w.fromPin === 'DC_NEG' ? -Infinity : s.pos.y;
        const ty = tn?.symbolId === 'power-line-n' || w.toPin === 'N' || w.toPin === 'DC_NEG' ? -Infinity : t.pos.y;
        return Math.max(sy, ty);
      })
    );
    const busPinY = ys.length > 0 ? ys[0] : maxLoadY + 10;
    const busCandidates = [
      Math.floor(busPinY / 10) * 10,
      Math.ceil(busPinY / 10) * 10,
      round10(Math.max(maxLoadY, busPinY) + 10),
      round10(Math.max(maxLoadY, busPinY) + 20),
    ];
    let picked = busCandidates[0];
    for (const cy of busCandidates) {
      let hits = false;
      for (const box of boxes.values()) {
        if (horizHitsBox(cy, minBusX, maxBusX, box)) {
          hits = true;
          break;
        }
      }
      if (!hits && cy >= maxLoadY) {
        picked = cy;
        break;
      }
    }
    sharedBusY.set(key, picked);
  }

  // 3. Agrupar bajadas superiores de mando desde una barra de fase L1 / +24V en riel horizontal limpio
  const topBusMembers = new Map<string, number[]>();
  wires.forEach((w, idx) => {
    if (w.waypoints?.length || w.bendX || w.bendY || w.tapPoint || w.fromTapPoint) return;
    if (sharedBusY.has(`bus:${netIds[idx]}`)) return;
    const { fn, tn } = endpoints[idx];
    const fromTopBar = fn?.symbolId === 'power-line-l' || fn?.symbolId === 'power-source-dc';
    const toTopBar = tn?.symbolId === 'power-line-l' || tn?.symbolId === 'power-source-dc';
    if (!fromTopBar && !toTopBar) return;
    const key = `bus:${netIds[idx]}`;
    if (!topBusMembers.has(key)) topBusMembers.set(key, []);
    topBusMembers.get(key)!.push(idx);
  });

  for (const [key, indices] of topBusMembers.entries()) {
    if (indices.length < 2) continue;
    let minBusX = Infinity;
    let maxBusX = -Infinity;
    let supplyY = Infinity;
    let minLoadY = Infinity;
    for (const idx of indices) {
      const { s, t, fn, tn } = endpoints[idx];
      minBusX = Math.min(minBusX, s.pos.x, t.pos.x);
      maxBusX = Math.max(maxBusX, s.pos.x, t.pos.x);
      const isFromSup = fn?.symbolId === 'power-line-l' || fn?.symbolId === 'power-source-dc';
      const isToSup = tn?.symbolId === 'power-line-l' || tn?.symbolId === 'power-source-dc';
      if (isFromSup) {
        supplyY = Math.min(supplyY, s.pos.y);
        minLoadY = Math.min(minLoadY, t.pos.y);
      } else if (isToSup) {
        supplyY = Math.min(supplyY, t.pos.y);
        minLoadY = Math.min(minLoadY, s.pos.y);
      }
    }
    if (!Number.isFinite(supplyY) || !Number.isFinite(minLoadY) || minLoadY <= supplyY + 15) continue;
    const candidates = [
      round10(supplyY + 10),
      round10(supplyY + 20),
      round10((supplyY + minLoadY) / 2),
    ];
    for (const cy of candidates) {
      if (cy >= minLoadY - 8) continue;
      let hits = false;
      for (const box of boxes.values()) {
        if (horizHitsBox(cy, minBusX, maxBusX, box)) {
          hits = true;
          break;
        }
      }
      if (!hits) {
        sharedBusY.set(key, cy);
        break;
      }
    }
  }

  const placed: PlacedSeg[] = [];
  const results: RoutedSchematicWire[] = new Array(wires.length);

  // Primero registrar cables manuales para que los cables automáticos respeten su trazo
  wires.forEach((w, idx) => {
    const { s, t } = endpoints[idx];
    const mSrc = w.fromTapPoint ? { x: w.fromTapPoint.x, y: w.fromTapPoint.y } : s.pos;
    const mTgt = w.tapPoint ? { x: w.tapPoint.x, y: w.tapPoint.y } : t.pos;
    if (w.waypoints && w.waypoints.length >= 2) {
      const pts = normalizeOrthogonalPolyline(w.waypoints, mSrc, mTgt);
      const jps: Point[] = [];
      if (w.fromTapPoint) jps.push(mSrc);
      if (w.tapPoint) jps.push(mTgt);
      results[idx] = {
        wireIndex: idx,
        points: pts,
        isManual: true,
        netId: netIds[idx],
        netLabel: '',
        labelPoint: pts[0],
        junctionPoints: jps,
        crossingPoints: [],
      };
      recordSegments(idx, netIds[idx], pts, placed);
    } else if (w.bendX || w.bendY) {
      const pts = legacyBendToPolyline(mSrc, mTgt, w.bendX || 0, w.bendY || 0);
      const jps: Point[] = [];
      if (w.fromTapPoint) jps.push(mSrc);
      if (w.tapPoint) jps.push(mTgt);
      results[idx] = {
        wireIndex: idx,
        points: pts,
        isManual: true,
        netId: netIds[idx],
        netLabel: '',
        labelPoint: pts[0],
        junctionPoints: jps,
        crossingPoints: [],
      };
      recordSegments(idx, netIds[idx], pts, placed);
    }
  });

  // Ordenar cables automáticos: anfitriones (barras compartidas -> haces 3F -> cortos -> largos), luego derivaciones tapPoint
  const autoIndices = wires
    .map((_, i) => i)
    .filter((i) => !results[i])
    .sort((ia, ib) => {
      const aTap = wires[ia].tapPoint || wires[ia].fromTapPoint ? 1 : 0;
      const bTap = wires[ib].tapPoint || wires[ib].fromTapPoint ? 1 : 0;
      if (aTap !== bTap) return aTap - bTap;
      const aBus = (busMembers.get(`bus:${netIds[ia]}`)?.length || 0) + (topBusMembers.get(`bus:${netIds[ia]}`)?.length || 0);
      const bBus = (busMembers.get(`bus:${netIds[ib]}`)?.length || 0) + (topBusMembers.get(`bus:${netIds[ib]}`)?.length || 0);
      if (aBus >= 2 && bBus < 2) return -1;
      if (bBus >= 2 && aBus < 2) return 1;
      const aBundle = bundlePreferredTrackY.has(ia) ? 1 : 0;
      const bBundle = bundlePreferredTrackY.has(ib) ? 1 : 0;
      if (aBundle !== bBundle) return bBundle - aBundle;
      const da = Math.abs(endpoints[ia].s.pos.x - endpoints[ia].t.pos.x) + Math.abs(endpoints[ia].s.pos.y - endpoints[ia].t.pos.y);
      const db = Math.abs(endpoints[ib].s.pos.x - endpoints[ib].t.pos.x) + Math.abs(endpoints[ib].s.pos.y - endpoints[ib].t.pos.y);
      return da - db;
    });

  // Memorizar corredores horizontales ya usados por el mismo hub de net para consolidar derivaciones limpias
  const netHubMidY = new Map<string, number>();

  for (const idx of autoIndices) {
    const w = wires[idx];
    const { s, t } = endpoints[idx];
    const netId = netIds[idx];
    const hasNetHost = placed.some((p) => p.netId === netId);
    const useFromTap = Boolean(w.fromTapPoint && (!hasNetHost || hasPlacedNetSegmentNear(placed, netId, w.fromTapPoint)));
    const useToTap = Boolean(w.tapPoint && (!hasNetHost || hasPlacedNetSegmentNear(placed, netId, w.tapPoint)));
    const src = useFromTap && w.fromTapPoint ? { x: w.fromTapPoint.x, y: w.fromTapPoint.y } : s.pos;
    const tgt = useToTap && w.tapPoint ? { x: w.tapPoint.x, y: w.tapPoint.y } : t.pos;
    const busKey = `bus:${netId}`;
    const preferredBusY = useFromTap || useToTap ? undefined : sharedBusY.get(busKey);
    const preferredTrackY = useFromTap || useToTap ? undefined : bundlePreferredTrackY.get(idx);

    const candidates: Point[][] = [];

    if (Math.abs(src.x - tgt.x) < 3 || Math.abs(src.y - tgt.y) < 3) {
      candidates.push(cleanupOrthogonalPolyline([src, tgt]));
    }
    if (useToTap || useFromTap) {
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: tgt.y }, tgt]));
      candidates.push(cleanupOrthogonalPolyline([src, { x: tgt.x, y: src.y }, tgt]));
    }

    if (preferredBusY !== undefined) {
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: preferredBusY }, { x: tgt.x, y: preferredBusY }, tgt]));
      for (const dx of [-30, 30, -40, 40]) {
        const sidex = round10(src.x + dx);
        const exitY = round10(src.y + (s.normal.y !== 0 ? 15 * s.normal.y : 15));
        candidates.push(cleanupOrthogonalPolyline([
          src,
          { x: src.x, y: exitY },
          { x: sidex, y: exitY },
          { x: sidex, y: preferredBusY },
          { x: tgt.x, y: preferredBusY },
          tgt,
        ]));
      }
    }

    if (preferredTrackY !== undefined) {
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: preferredTrackY }, { x: tgt.x, y: preferredTrackY }, tgt]));
    }

    // Candidatos respetando cuello recto (stub de salida) desde bornes superior/inferior
    const exitSy = round10(src.y + (s.normal.y !== 0 ? 15 * s.normal.y : 10));
    const enterTy = round10(tgt.y + (t.normal.y !== 0 ? 15 * t.normal.y : -10));
    const baseMidY = round10((src.y + tgt.y) / 2);
    const prevHubY = netHubMidY.get(`${netId}:${w.fromNode}:${w.fromPin}`) ?? netHubMidY.get(`${netId}:${w.toNode}:${w.toPin}`);
    const midYOffsets = [0, 10, -10, 20, -20, 30, -30, 40, -40, 50, -50, 60, -60, 80, -80];
    if (prevHubY !== undefined) {
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: prevHubY }, { x: tgt.x, y: prevHubY }, tgt]));
    }
    candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: exitSy }, { x: tgt.x, y: exitSy }, tgt]));
    candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: enterTy }, { x: tgt.x, y: enterTy }, tgt]));
    for (const off of midYOffsets) {
      const y = baseMidY + off;
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y }, { x: tgt.x, y }, tgt]));
    }

    // Desvíos laterales por canal vertical con cuello recto de salida y llegada
    const minX = Math.min(src.x, tgt.x);
    const maxX = Math.max(src.x, tgt.x);
    for (const dx of [-30, 30, -50, 50, -70, 70, -90, 90, -120, 120]) {
      const vx1 = round10(minX + dx);
      const vx2 = round10(maxX + dx);
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: exitSy }, { x: vx1, y: exitSy }, { x: vx1, y: enterTy }, { x: tgt.x, y: enterTy }, tgt]));
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: exitSy }, { x: vx2, y: exitSy }, { x: vx2, y: enterTy }, { x: tgt.x, y: enterTy }, tgt]));
    }

    let bestPts = candidates[0] || [src, tgt];
    let bestScore = Infinity;
    for (const cand of candidates) {
      const sc = scorePolyline(
        cand,
        netId,
        w.fromNode,
        w.fromPin,
        w.toNode,
        w.toPin,
        useFromTap ? { x: 0, y: 0 } : s.normal,
        useToTap ? { x: 0, y: 0 } : t.normal,
        boxes,
        pinKeepouts,
        placed,
        preferredBusY,
        prevHubY,
        preferredTrackY
      );
      if (sc < bestScore) {
        bestScore = sc;
        bestPts = cand;
      }
    }

    for (let pi = 0; pi < bestPts.length - 1; pi++) {
      if (Math.abs(bestPts[pi].y - bestPts[pi + 1].y) < 1 && Math.abs(bestPts[pi].x - bestPts[pi + 1].x) > 1) {
        netHubMidY.set(`${netId}:${w.fromNode}:${w.fromPin}`, bestPts[pi].y);
        netHubMidY.set(`${netId}:${w.toNode}:${w.toPin}`, bestPts[pi].y);
        break;
      }
    }

    results[idx] = {
      wireIndex: idx,
      points: bestPts,
      isManual: false,
      netId,
      netLabel: '',
      labelPoint: bestPts[0],
      junctionPoints: [],
      crossingPoints: [],
    };
    recordSegments(idx, netId, bestPts, placed);
  }

  // 4. Detectar puntos de empalme (T-junctions) entre cables del mismo net sobre barras compartidas y tapPoints explícitos
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const w = wires[i];
    if (!r || r.points.length < 2) continue;
    const junctions: Point[] = [...r.junctionPoints];
    const addUnique = (pt: Point) => {
      if (!junctions.some((j) => Math.abs(j.x - pt.x) < 1 && Math.abs(j.y - pt.y) < 1)) {
        junctions.push(pt);
      }
    };
    const pFirst = r.points[0];
    const pLast = r.points[r.points.length - 1];
    if (w?.fromTapPoint && Math.hypot(pFirst.x - w.fromTapPoint.x, pFirst.y - w.fromTapPoint.y) < 2) addUnique(pFirst);
    if (w?.tapPoint && Math.hypot(pLast.x - w.tapPoint.x, pLast.y - w.tapPoint.y) < 2) addUnique(pLast);
    for (let pi = 0; pi < r.points.length; pi++) {
      const pt = r.points[pi];
      const touchesOtherSeg = placed.some(
        (seg) =>
          seg.wireIndex !== i &&
          seg.netId === r.netId &&
          ((seg.axis === 'h' && Math.abs(seg.coord - pt.y) < 1 && pt.x > seg.min + 1 && pt.x < seg.max - 1) ||
            (seg.axis === 'v' && Math.abs(seg.coord - pt.x) < 1 && pt.y > seg.min + 1 && pt.y < seg.max - 1))
      );
      if (touchesOtherSeg) addUnique(pt);
    }
    r.junctionPoints = junctions;
  }

  // 5. Detectar cruces ortogonales (jump-overs) entre tramos horizontales y verticales de distinta red
  const verticalSegs = placed.filter((s) => s.axis === 'v');
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (!r || r.points.length < 2) continue;
    const crossings: Point[] = [];
    for (let pi = 0; pi < r.points.length - 1; pi++) {
      const a = r.points[pi];
      const b = r.points[pi + 1];
      if (Math.abs(a.y - b.y) >= 1) continue; // Solo saltos en segmentos horizontales
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      if (maxX - minX < 16) continue;
      for (const vSeg of verticalSegs) {
        if (vSeg.netId === r.netId) continue;
        if (vSeg.coord > minX + 7 && vSeg.coord < maxX - 7 && a.y > vSeg.min + 4 && a.y < vSeg.max - 4) {
          const cx = vSeg.coord;
          const cy = a.y;
          const nearJunction = r.junctionPoints.some((j) => Math.hypot(j.x - cx, j.y - cy) < 8);
          if (!nearJunction && !crossings.some((c) => Math.hypot(c.x - cx, c.y - cy) < 4)) {
            crossings.push({ x: cx, y: cy });
          }
        }
      }
    }
    r.crossingPoints = crossings;
  }

  // 6. Numeración automática equipotencial y posición limpia de etiquetas
  const netLabels = assignNetLabels(wires, netIds, results, wirePotentials);
  for (const r of results) {
    if (!r) continue;
    r.netLabel = netLabels.get(r.netId) || '1';
    r.labelPoint = pickWireLabelPoint(r.points, r.junctionPoints, r.crossingPoints);
  }

  return results;
}

/** Construye un mapa de resúmenes legibles por red eléctrica para inspección/resaltado en tiempo real. */
export function buildNetSummaries(
  nodes: Component[],
  wires: Wire[],
  routes: RoutedSchematicWire[],
  wirePotentials?: Record<number, ElectricalPotential>
): Map<string, NetSummary> {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const map = new Map<string, NetSummary>();

  routes.forEach((route, idx) => {
    const w = wires[idx];
    if (!route || !w) return;
    let entry = map.get(route.netId);
    if (!entry) {
      entry = {
        netId: route.netId,
        label: route.netLabel || '1',
        potential: wirePotentials?.[idx] || 'FLOATING',
        wireIndices: [],
        endpoints: [],
        summaryText: '',
      };
      map.set(route.netId, entry);
    }
    entry.wireIndices.push(idx);
    if (entry.potential === 'FLOATING' && wirePotentials?.[idx] && wirePotentials[idx] !== 'FLOATING') {
      entry.potential = wirePotentials[idx];
    }
    const addEp = (nodeId: string, pinId: string) => {
      if (entry!.endpoints.some((e) => e.nodeId === nodeId && e.pinId === pinId)) return;
      const node = nodeMap.get(nodeId);
      entry!.endpoints.push({
        nodeId,
        nodeTag: node?.tag || nodeId,
        pinId,
      });
    };
    addEp(w.fromNode, w.fromPin);
    addEp(w.toNode, w.toPin);
  });

  for (const entry of map.values()) {
    const formatted = entry.endpoints.map((ep) => `${ep.nodeTag}:${ep.pinId}`);
    if (formatted.length <= 4) {
      entry.summaryText = formatted.join(' ↔ ');
    } else {
      entry.summaryText = `${formatted.slice(0, 3).join(' · ')} (+${formatted.length - 3} bornes)`;
    }
  }

  return map;
}
