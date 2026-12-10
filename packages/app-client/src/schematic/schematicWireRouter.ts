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
  junctionPoints: Point[];
}

interface ObstacleBox {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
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

function scorePolyline(
  pts: Point[],
  netId: string,
  fromNode: string,
  toNode: string,
  boxes: Map<string, ObstacleBox>,
  placed: PlacedSeg[],
  preferredBusY?: number,
  prevHubY?: number
): number {
  let score = 0;
  let totalLen = 0;
  let hitsPreferredBus = false;
  let hitsPrevHub = false;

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
    }

    for (const [id, box] of boxes.entries()) {
      const skipEndpoint = id === fromNode || id === toNode;
      if (isH) {
        if (!skipEndpoint && horizHitsBox(a.y, a.x, b.x, box)) score += 1200;
      } else {
        if (vertHitsBox(a.x, a.y, b.y, box)) {
          score += skipEndpoint ? 320 : 1200;
        }
      }
    }

    for (const seg of placed) {
      if (seg.netId === netId) continue;
      if (isH && seg.axis === 'h' && Math.abs(seg.coord - a.y) < 4) {
        if (Math.max(min, seg.min) <= Math.min(max, seg.max)) score += 900;
      } else if (!isH && seg.axis === 'v' && Math.abs(seg.coord - a.x) < 4) {
        if (Math.max(min, seg.min) <= Math.min(max, seg.max)) score += 900;
      } else if (isH && seg.axis === 'v') {
        if (seg.coord > min && seg.coord < max && a.y > seg.min && a.y < seg.max) score += 18;
      } else if (!isH && seg.axis === 'h') {
        if (a.x > seg.min && a.x < seg.max && seg.coord > min && seg.coord < max) score += 18;
      }
    }
  }

  score += Math.round(totalLen) * 0.01;
  score += Math.max(0, pts.length - 4) * 8;
  if (hitsPreferredBus) score -= 25;
  if (hitsPrevHub) score -= 10;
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

export function computeSchematicWireRoutes(
  nodes: Component[],
  wires: Wire[],
  wirePotentials?: Record<number, ElectricalPotential>,
  dragPositions?: Record<string, Point>
): RoutedSchematicWire[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const netIds = computeNetIds(wires);
  const boxes = buildObstacleBoxes(nodes, dragPositions);
  const endpoints = wires.map((w) => {
    const fn = nodeMap.get(w.fromNode);
    const tn = nodeMap.get(w.toNode);
    const s = fn ? getNodePinWorldPos(fn, w.fromPin, dragPositions) : { pos: { x: 0, y: 0 }, normal: { x: 0, y: 1 } };
    const t = tn ? getNodePinWorldPos(tn, w.toPin, dragPositions) : { pos: { x: 0, y: 0 }, normal: { x: 0, y: -1 } };
    return { s, t, fn, tn };
  });

  // Agrupar retornos comunes (Neutro N, Tierra PE, 0V DC_NEG) para optimizar espacio compartiendo barra común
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
      results[idx] = { wireIndex: idx, points: pts, isManual: true, netId: netIds[idx], junctionPoints: jps };
      recordSegments(idx, netIds[idx], pts, placed);
    } else if (w.bendX || w.bendY) {
      const pts = legacyBendToPolyline(mSrc, mTgt, w.bendX || 0, w.bendY || 0);
      const jps: Point[] = [];
      if (w.fromTapPoint) jps.push(mSrc);
      if (w.tapPoint) jps.push(mTgt);
      results[idx] = { wireIndex: idx, points: pts, isManual: true, netId: netIds[idx], junctionPoints: jps };
      recordSegments(idx, netIds[idx], pts, placed);
    }
  });

  // Ordenar cables automáticos: primero cables anfitriones sin tap (barras compartidas -> cortos -> largos), luego derivaciones tapPoint
  const autoIndices = wires
    .map((_, i) => i)
    .filter((i) => !results[i])
    .sort((ia, ib) => {
      const aTap = wires[ia].tapPoint || wires[ia].fromTapPoint ? 1 : 0;
      const bTap = wires[ib].tapPoint || wires[ib].fromTapPoint ? 1 : 0;
      if (aTap !== bTap) return aTap - bTap;
      const aBus = busMembers.get(`bus:${netIds[ia]}`)?.length || 0;
      const bBus = busMembers.get(`bus:${netIds[ib]}`)?.length || 0;
      if (aBus >= 2 && bBus < 2) return -1;
      if (bBus >= 2 && aBus < 2) return 1;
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
    const preferredBusY = (useFromTap || useToTap) ? undefined : sharedBusY.get(busKey);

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
      // Alternativa evitando un componente debajo de src si hay obstrucción vertical directa
      for (const dx of [-30, 30, -40, 40]) {
        const sidex = round10(src.x + dx);
        const exitY = round10(src.y + (s.normal.y !== 0 ? 10 * s.normal.y : 10));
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

    const baseMidY = round10((src.y + tgt.y) / 2);
    const prevHubY = netHubMidY.get(`${netId}:${w.fromNode}:${w.fromPin}`) ?? netHubMidY.get(`${netId}:${w.toNode}:${w.toPin}`);
    const midYOffsets = [0, 10, -10, 20, -20, 30, -30, 40, -40, 50, -50, 60, -60];
    if (prevHubY !== undefined) {
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: prevHubY }, { x: tgt.x, y: prevHubY }, tgt]));
    }
    for (const off of midYOffsets) {
      const y = baseMidY + off;
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y }, { x: tgt.x, y }, tgt]));
    }

    // Desvíos laterales por canal vertical si la línea directa choca con un aparato intermedio
    const minX = Math.min(src.x, tgt.x);
    const maxX = Math.max(src.x, tgt.x);
    const exitSy = round10(src.y + (s.normal.y !== 0 ? 10 * s.normal.y : 10));
    const enterTy = round10(tgt.y + (t.normal.y !== 0 ? 10 * t.normal.y : -10));
    for (const dx of [-30, 30, -50, 50, -70, 70, -90, 90]) {
      const vx1 = round10(minX + dx);
      const vx2 = round10(maxX + dx);
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: exitSy }, { x: vx1, y: exitSy }, { x: vx1, y: enterTy }, { x: tgt.x, y: enterTy }, tgt]));
      candidates.push(cleanupOrthogonalPolyline([src, { x: src.x, y: exitSy }, { x: vx2, y: exitSy }, { x: vx2, y: enterTy }, { x: tgt.x, y: enterTy }, tgt]));
    }

    let bestPts = candidates[0] || [src, tgt];
    let bestScore = Infinity;
    for (const cand of candidates) {
      const sc = scorePolyline(cand, netId, w.fromNode, w.toNode, boxes, placed, preferredBusY, prevHubY);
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

    results[idx] = { wireIndex: idx, points: bestPts, isManual: false, netId, junctionPoints: [] };
    recordSegments(idx, netId, bestPts, placed);
  }

  // Detectar puntos de empalme (T-junctions) entre cables del mismo net sobre barras compartidas y tapPoints explícitos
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

  return results;
}
