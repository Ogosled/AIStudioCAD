import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Wand2 } from 'lucide-react';
import type { LightingRoom } from './lightingTypes';
import { getRoomLocalPolygon } from './lightingEngine';

export interface RoomPolygonEditor2DProps {
  room: LightingRoom;
  isDark: boolean;
  onUpdateVertices: (vertices: { x: number; y: number }[], convertToCustom?: boolean) => void;
}

const SVG_SIZE = 240;
const PAD = 24;

export const RoomPolygonEditor2D: React.FC<RoomPolygonEditor2DProps> = ({
  room,
  isDark,
  onUpdateVertices,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const localPts = useMemo(() => getRoomLocalPolygon(room), [room]);

  const metrics = useMemo(() => {
    let minX = 0, minY = 0, maxX = Math.max(4, room.lengthM), maxY = Math.max(4, room.widthM);
    for (const p of localPts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const span = Math.max(4, maxX - minX + 1.5, maxY - minY + 1.5);
    const scale = (SVG_SIZE - PAD * 2) / span;
    const offX = PAD + ((SVG_SIZE - PAD * 2) - (maxX - minX) * scale) / 2 - minX * scale;
    const offY = PAD + ((SVG_SIZE - PAD * 2) - (maxY - minY) * scale) / 2 - minY * scale;
    return { scale, offX, offY };
  }, [localPts, room.lengthM, room.widthM]);

  const toSvg = (p: { x: number; y: number }) => ({
    sx: metrics.offX + p.x * metrics.scale,
    sy: metrics.offY + p.y * metrics.scale,
  });

  const toWorldLocal = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const sx = ((clientX - r.left) / Math.max(1, r.width)) * SVG_SIZE;
    const sy = ((clientY - r.top) / Math.max(1, r.height)) * SVG_SIZE;
    const x = Math.round(((sx - metrics.offX) / metrics.scale) * 4) / 4; // snap 0.25m
    const y = Math.round(((sy - metrics.offY) / metrics.scale) * 4) / 4;
    return {
      x: Math.max(-5, Math.min(45, Number(x.toFixed(2)))),
      y: Math.max(-5, Math.min(45, Number(y.toFixed(2)))),
    };
  };

  const insertMidVertex = (edgeIdx: number) => {
    const a = localPts[edgeIdx];
    const b = localPts[(edgeIdx + 1) % localPts.length];
    const mid = {
      x: Number((((a.x + b.x) / 2)).toFixed(2)),
      y: Number((((a.y + b.y) / 2)).toFixed(2)),
    };
    const next = [...localPts];
    next.splice(edgeIdx + 1, 0, mid);
    onUpdateVertices(next, true);
  };

  const updateVertex = (idx: number, patch: Partial<{ x: number; y: number }>) => {
    const next = localPts.map((v, i) => (i === idx ? { ...v, ...patch } : v));
    onUpdateVertices(next, true);
  };

  const removeVertex = (idx: number) => {
    if (localPts.length <= 3) return;
    onUpdateVertices(localPts.filter((_, i) => i !== idx), true);
  };

  const windowWalls = new Set((room.windows || []).map((w) => ((w.wallIndex % localPts.length) + localPts.length) % localPts.length));
  const svgPts = localPts.map(toSvg);
  const polyPointsStr = svgPts.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ');

  return (
    <div className={`rounded-lg border p-2 space-y-2 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[10.5px] font-bold uppercase ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>
          Editor de Planta / Vértices (m)
        </span>
        {room.shape !== 'custom_poly' && (
          <button
            type="button"
            onClick={() => onUpdateVertices(localPts, true)}
            className="px-1.5 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[9.5px] font-bold flex items-center gap-1"
            title="Convierte la plantilla actual en un polígono libre totalmente editable"
          >
            <Wand2 className="w-2.5 h-2.5" /> Polígono Libre
          </button>
        )}
      </div>

      {/* Lienzo 2D interactivo (arrastrar vértices + clic en "+" para subdividir muro) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
        className={`w-full h-auto max-h-52 rounded-md border touch-none select-none ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300'
        }`}
        onPointerMove={(e) => {
          if (dragIdx === null) return;
          const pt = toWorldLocal(e.clientX, e.clientY);
          if (pt) updateVertex(dragIdx, pt);
        }}
        onPointerUp={() => setDragIdx(null)}
        onPointerLeave={() => setDragIdx(null)}
      >
        {/* Grilla 1m */}
        {Array.from({ length: 16 }).map((_, g) => {
          const pX = metrics.offX + g * metrics.scale;
          const pY = metrics.offY + g * metrics.scale;
          return (
            <g key={g} opacity={0.22}>
              <line x1={pX} y1={0} x2={pX} y2={SVG_SIZE} stroke="#64748b" strokeWidth={0.6} />
              <line x1={0} y1={pY} x2={SVG_SIZE} y2={pY} stroke="#64748b" strokeWidth={0.6} />
            </g>
          );
        })}

        <polygon
          points={polyPointsStr}
          fill={isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)'}
          stroke={isDark ? '#38bdf8' : '#0284c7'}
          strokeWidth={1.8}
        />

        {/* Etiquetas de muro M1..Mn y botones + para agregar vértice */}
        {localPts.map((a, idx) => {
          const b = localPts[(idx + 1) % localPts.length];
          const sa = svgPts[idx];
          const sb = svgPts[(idx + 1) % svgPts.length];
          const mx = (sa.sx + sb.sx) / 2;
          const my = (sa.sy + sb.sy) / 2;
          const lenM = Math.hypot(b.x - a.x, b.y - a.y);
          const hasWin = windowWalls.has(idx);
          return (
            <g key={`edge-${idx}`}>
              {hasWin && (
                <line
                  x1={sa.sx * 0.7 + sb.sx * 0.3}
                  y1={sa.sy * 0.7 + sb.sy * 0.3}
                  x2={sa.sx * 0.3 + sb.sx * 0.7}
                  y2={sa.sy * 0.3 + sb.sy * 0.7}
                  stroke="#facc15"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
              )}
              <text
                x={mx}
                y={my - 7}
                textAnchor="middle"
                fontSize={7.5}
                fontWeight="bold"
                fill={hasWin ? '#facc15' : isDark ? '#94a3b8' : '#475569'}
              >
                M{idx + 1}·{lenM.toFixed(1)}m
              </text>
              <g
                onClick={() => insertMidVertex(idx)}
                className="cursor-pointer"
                role="button"
                aria-label={`Insertar vértice en muro M${idx + 1}`}
              >
                <circle cx={mx} cy={my + 4} r={5.5} fill={isDark ? '#0f172a' : '#ffffff'} stroke="#22c55e" strokeWidth={1.1} />
                <text x={mx} y={my + 6.5} textAnchor="middle" fontSize={8} fontWeight="bold" fill="#22c55e">+</text>
              </g>
            </g>
          );
        })}

        {/* Vértices arrastrables */}
        {svgPts.map((sp, idx) => (
          <g
            key={`v-${idx}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.target as Element).setPointerCapture?.(e.pointerId);
              setDragIdx(idx);
            }}
            className="cursor-move"
          >
            <circle
              cx={sp.sx}
              cy={sp.sy}
              r={dragIdx === idx ? 7 : 5.5}
              fill={dragIdx === idx ? '#facc15' : '#0ea5e9'}
              stroke="#ffffff"
              strokeWidth={1.4}
            />
            <text x={sp.sx} y={sp.sy - 8} textAnchor="middle" fontSize={7.5} fontWeight="bold" fill={isDark ? '#e2e8f0' : '#0f172a'}>
              V{idx + 1}
            </text>
          </g>
        ))}
      </svg>

      {/* Lista editable exacta de vértices */}
      <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5 text-[10.5px] font-mono">
        {localPts.map((v, idx) => (
          <div key={idx} className="grid grid-cols-[24px_1fr_1fr_20px] items-center gap-1">
            <span className="font-bold text-sky-400">V{idx + 1}</span>
            <input
              type="number"
              step="0.25"
              value={v.x}
              aria-label={`Vértice ${idx + 1} X`}
              onChange={(e) => updateVertex(idx, { x: Number(e.target.value) || 0 })}
              className={`px-1.5 py-0.5 rounded border ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
            />
            <input
              type="number"
              step="0.25"
              value={v.y}
              aria-label={`Vértice ${idx + 1} Y`}
              onChange={(e) => updateVertex(idx, { y: Number(e.target.value) || 0 })}
              className={`px-1.5 py-0.5 rounded border ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
            />
            <button
              type="button"
              disabled={localPts.length <= 3}
              onClick={() => removeVertex(idx)}
              aria-label={`Eliminar vértice ${idx + 1}`}
              className="text-slate-400 hover:text-rose-400 disabled:opacity-25 flex justify-center"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => insertMidVertex(localPts.length - 1)}
        className={`w-full py-1 rounded border text-[10.5px] font-bold flex items-center justify-center gap-1 ${
          isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-emerald-400' : 'bg-white border-slate-300 hover:bg-slate-100 text-emerald-700'
        }`}
      >
        <Plus className="w-3 h-3" /> Agregar Vértice
      </button>
    </div>
  );
};
