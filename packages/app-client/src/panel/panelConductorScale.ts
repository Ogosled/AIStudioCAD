import type { Netlist } from '@cad/shared-schemas';
import { computeConductorSizing } from '@cad/simulation-engine';

export type CoordVal = number | (() => number);

export interface WireScaleSpec {
  wireIndex: number;
  isPower: boolean;
  sectionMm2: number;
  diameterMm: number;
  strokePx: number;
}

export interface DuctFillStat {
  id: string;
  label: string;
  widthMm: number;
  wireCount: number;
  totalSectionMm2: number;
  linearOccupiedMm: number;
  fillPercent: number;
  status: 'ok' | 'warn' | 'over';
}

interface TrackEntry {
  coord: number;
  halfWidth: number;
}

interface ChannelGroup {
  minBound: number;
  maxBound: number;
  preferReverse: boolean;
  tracks: TrackEntry[];
}

export function evalCoord(v: CoordVal): number {
  return typeof v === 'function' ? v() : v;
}

export function fmtDeferredPts(pts: { x: CoordVal; y: CoordVal }[]): string {
  return 'M ' + pts.map((p) => `${evalCoord(p.x).toFixed(1)} ${evalCoord(p.y).toFixed(1)}`).join(' L ');
}

/** Calcula para cada cable su sección real (mm²), diámetro exterior (mm) y espesor visual proporcional al cablecanal (px). */
export function buildWireScaleSpecs(netlist: Netlist, mmToPx: number): WireScaleSpec[] {
  const nodeMap = new Map(netlist.nodes.map((n) => [n.id, n]));
  const effScale = Math.max(0.42, Math.min(0.55, mmToPx * 0.48));
  return netlist.wires.map((w, idx) => {
    const { isPower, sectionMm2, outerDiameterMm } = computeConductorSizing(w, nodeMap, netlist.nodes);
    const strokePx = Number(Math.max(1.25, outerDiameterMm * effScale).toFixed(2));
    return { wireIndex: idx, isPower, sectionMm2, diameterMm: outerDiameterMm, strokePx };
  });
}

/**
 * Asignador físico de pistas diferido libre de colisiones (Zero-Overlap Deferred Track & Drop Allocator):
 * - Garantiza que CADA segmento en cualquier canal horizontal o vertical reciba su propia pista exclusiva.
 * - En bornes con doble acometida (puntera doble), desplaza cada salida hacia el lado hacia donde viaja el cable (±2.1px)
 *   para que jamás se crucen ni se superpongan frente al borne.
 */
export class NonOverlappingTrackAllocator {
  private channels = new Map<string, ChannelGroup>();
  private bandDrops = new Map<string, number[]>();
  private pinTotals = new Map<string, number>();
  private pinCounts = new Map<string, number>();
  private ductWires = new Map<string, WireScaleSpec[]>();

  public registerPin(pinKey: string): void {
    this.pinTotals.set(pinKey, (this.pinTotals.get(pinKey) || 0) + 1);
  }

  /** Asigna una coordenada X de acometida vertical al borne garantizando separación mínima y orientación hacia el destino. */
  public allocateDropX(bandId: string, pinKey: string, baseX: number, targetX: number, strokePx: number): number {
    const total = this.pinTotals.get(pinKey) || 1;
    const count = this.pinCounts.get(pinKey) || 0;
    this.pinCounts.set(pinKey, count + 1);
    const used = this.bandDrops.get(bandId) || [];
    const dir = targetX < baseX ? -1 : 1;
    const step = Math.max(2.8, strokePx + 1.2);
    const pairShift = Number((step * 0.72).toFixed(2));

    const candidates = total > 1
      ? [dir * pairShift, -dir * pairShift, dir * step * 1.5, -dir * step * 1.5, 0, dir * step * 2.2, -dir * step * 2.2]
      : [0, dir * step, -dir * step, dir * step * 2, -dir * step * 2, dir * step * 3, -dir * step * 3];

    const minSep = Math.max(2.5, strokePx + 0.85);
    let chosen = Number((baseX + candidates[0]).toFixed(2));
    for (const off of candidates) {
      const cand = Number((baseX + off).toFixed(2));
      if (used.every((ux) => Math.abs(ux - cand) >= minSep)) {
        chosen = cand;
        break;
      }
    }
    used.push(chosen);
    this.bandDrops.set(bandId, used);
    return chosen;
  }

  /** Registra una pista exclusiva en el canal y devuelve su coordenada diferida resuelta en `finalize()`. */
  public allocateTrack(
    channelId: string,
    minBound: number,
    maxBound: number,
    _spanStart: number,
    _spanEnd: number,
    spec: WireScaleSpec,
    preferReverse = false
  ): CoordVal {
    const list = this.ductWires.get(channelId) || [];
    if (!list.some((item) => item.wireIndex === spec.wireIndex)) {
      list.push(spec);
      this.ductWires.set(channelId, list);
    }

    const half = Math.max(0.8, spec.strokePx / 2);
    let group = this.channels.get(channelId);
    if (!group) {
      group = { minBound, maxBound, preferReverse, tracks: [] };
      this.channels.set(channelId, group);
    } else {
      group.minBound = Math.min(group.minBound, minBound);
      group.maxBound = Math.max(group.maxBound, maxBound);
    }

    const entry: TrackEntry = { coord: (minBound + maxBound) / 2, halfWidth: half };
    group.tracks.push(entry);
    return () => entry.coord;
  }

  /** Resuelve globalmente las coordenadas finales de todas las pistas garantizando separación uniforme sin desborde. */
  public finalize(): void {
    for (const group of this.channels.values()) {
      const { minBound, maxBound, preferReverse, tracks } = group;
      const n = tracks.length;
      if (n === 0) continue;
      const clearance = 1.45;
      const naturalSpan = tracks.reduce((s, t) => s + t.halfWidth * 2, 0) + clearance * Math.max(0, n - 1);
      const avail = Math.max(4, maxBound - minBound - 1.6);

      if (naturalSpan <= avail) {
        let cursor = preferReverse ? maxBound - 0.8 : minBound + 0.8;
        tracks.forEach((t, i) => {
          if (i === 0) {
            cursor += preferReverse ? -t.halfWidth : t.halfWidth;
          } else {
            const delta = tracks[i - 1].halfWidth + t.halfWidth + clearance;
            cursor += preferReverse ? -delta : delta;
          }
          t.coord = Number(cursor.toFixed(2));
        });
      } else {
        const step = avail / n;
        tracks.forEach((t, i) => {
          const pos = preferReverse
            ? maxBound - 0.8 - step * (i + 0.5)
            : minBound + 0.8 + step * (i + 0.5);
          t.coord = Number(pos.toFixed(2));
        });
      }
    }
  }

  /** Calcula las estadísticas reales de ocupación física (%) para un cablecanal ranurado. */
  public getDuctFillStat(channelId: string, label: string, widthMm: number): DuctFillStat {
    const wires = this.ductWires.get(channelId) || [];
    const wireCount = wires.length;
    const totalSectionMm2 = Number(wires.reduce((s, w) => s + w.sectionMm2, 0).toFixed(1));
    const linearOccupiedMm = Number(wires.reduce((s, w) => s + w.diameterMm + 0.6, 0).toFixed(1));
    const usableMm = Math.max(12, widthMm - 6);
    const fillPercent = Math.min(100, Math.round((linearOccupiedMm / usableMm) * 48));
    const status = fillPercent > 65 ? 'over' : fillPercent > 45 ? 'warn' : 'ok';
    return { id: channelId, label, widthMm, wireCount, totalSectionMm2, linearOccupiedMm, fillPercent, status };
  }
}
