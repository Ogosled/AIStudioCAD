import React, { useMemo, useRef, useState } from 'react';
import { BaseEdge, useReactFlow, useViewport, type EdgeProps } from '@xyflow/react';
import type { ElectricalPotential } from '@cad/shared-schemas';
import type { ToolMode } from '../store/useCadStore';
import {
  dragPolylineSegment,
  normalizeOrthogonalPolyline,
  pointsToSvgPath,
  pointsToSvgPathWithCrossings,
  projectPointOntoPolyline,
  type Point,
} from '../schematic/schematicWireRouter';

export interface OrthogonalEdgeData extends Record<string, unknown> {
  wireIndex: number;
  potential: ElectricalPotential;
  isPowerWire: boolean;
  paperWhite?: boolean;
  hasSourceJunction: boolean;
  hasTargetJunction: boolean;
  hasWireStart?: boolean;
  points?: Point[];
  junctionPoints?: Point[];
  crossingPoints?: Point[];
  netId?: string;
  netLabel?: string;
  labelPoint?: Point;
  showWireLabels?: boolean;
  showJumpOvers?: boolean;
  isHighlightedNet?: boolean;
  isDimmed?: boolean;
  isManual?: boolean;
  bendX?: number;
  bendY?: number;
  toolMode?: ToolMode;
  simRunning?: boolean;
  onHoverNet?: (netId: string | null) => void;
  onSelectNet?: (netId: string | null) => void;
  onUpdateWireBend?: (wireIndex: number, bendX: number, bendY: number) => void;
  onUpdateWireWaypoints?: (wireIndex: number, waypoints: Point[] | undefined, commitHistory?: boolean) => void;
  onShiftBend: (wireIndex: number) => void;
  onDeleteWire: (wireIndex: number) => void;
  onBranchWire?: (wireIndex: number, clickY: number) => void;
  onTapWire?: (wireIndex: number, tapPoint: Point) => void;
  onStartWireFromTap?: (wireIndex: number, tapPoint: Point) => void;
}

const NORMATIVE_COLORS: Record<string, string> = {
  L1: '#dc2626',
  L2: '#ca8a04',
  L3: '#7e22ce',
  N: '#0284c7',
  PE: '#16a34a',
  DC_POS: '#dc2626',
  DC_NEG: '#1d4ed8',
  SHORT_CIRCUIT: '#e11d48',
};

export const OrthogonalWireEdge: React.FC<EdgeProps> = ({
  id, sourceX, sourceY, targetX, targetY, data, selected,
}) => {
  const { zoom } = useViewport();
  const { screenToFlowPosition } = useReactFlow();
  const [hoveredSeg, setHoveredSeg] = useState<number | null>(null);
  const [tapPreview, setTapPreview] = useState<Point | null>(null);
  const [dragPts, setDragPts] = useState<Point[] | null>(null);
  const dragPtsRef = useRef<Point[] | null>(null);
  const edgeData = (data || {}) as unknown as OrthogonalEdgeData;
  const pot = edgeData.potential || 'FLOATING';
  const paperWhite = edgeData.paperWhite !== false;

  const defaultColor = paperWhite ? '#1f2937' : '#94a3b8';
  const stroke = NORMATIVE_COLORS[pot] || defaultColor;
  const junctionDotColor = paperWhite ? '#0f172a' : '#f8fafc';
  const canTapWire = !edgeData.simRunning && (Boolean(edgeData.hasWireStart) || Boolean(edgeData.toolMode?.startsWith('wire_')));
  const isHighlightedNet = Boolean(edgeData.isHighlightedNet);
  const isDimmed = Boolean(edgeData.isDimmed) && !isHighlightedNet;
  const isHot = selected || hoveredSeg !== null || dragPts !== null || tapPreview !== null || isHighlightedNet;
  const strokeWidth =
    pot === 'SHORT_CIRCUIT'
      ? 2.6
      : isHighlightedNet
      ? 2.5
      : isHot
      ? 2.2
      : edgeData.isPowerWire
      ? 1.5
      : 1.2;

  const basePts = useMemo(() => {
    const raw = edgeData.points && edgeData.points.length >= 2
      ? edgeData.points
      : [{ x: sourceX, y: sourceY }, { x: targetX, y: targetY }];
    const startPt = edgeData.points && edgeData.points.length >= 2 ? edgeData.points[0] : { x: sourceX, y: sourceY };
    const endPt = edgeData.points && edgeData.points.length >= 2 ? edgeData.points[edgeData.points.length - 1] : { x: targetX, y: targetY };
    return normalizeOrthogonalPolyline(raw, startPt, endPt);
  }, [edgeData.points, sourceX, sourceY, targetX, targetY]);

  const pts = dragPts || basePts;
  const edgePath = useMemo(() => {
    if (!dragPts && edgeData.showJumpOvers !== false && edgeData.crossingPoints && edgeData.crossingPoints.length > 0) {
      return pointsToSvgPathWithCrossings(pts, edgeData.crossingPoints, 4.5);
    }
    return pointsToSvgPath(pts);
  }, [pts, dragPts, edgeData.showJumpOvers, edgeData.crossingPoints]);

  const midSegIdx = Math.max(0, Math.floor((pts.length - 2) / 2));
  const gripSegA = pts[midSegIdx] || pts[0] || { x: sourceX, y: sourceY };
  const gripSegB = pts[midSegIdx + 1] || pts[pts.length - 1] || { x: targetX, y: targetY };
  const handleX = Math.round((gripSegA.x + gripSegB.x) / 2);
  const handleY = Math.round((gripSegA.y + gripSegB.y) / 2);

  const computeTap = (clientX: number, clientY: number): Point | null => {
    const flowPt = screenToFlowPosition({ x: clientX, y: clientY });
    const proj = projectPointOntoPolyline(pts, flowPt);
    return proj ? proj.point : null;
  };

  const handleSegmentMouseMove = (e: React.MouseEvent) => {
    if (!canTapWire) return;
    const pt = computeTap(e.clientX, e.clientY);
    if (pt) setTapPreview(pt);
  };

  const startDrag = (e: React.MouseEvent, segIndex: number, forceAxis?: 'xy') => {
    if (edgeData.simRunning) {
      if (edgeData.netId) {
        e.stopPropagation();
        edgeData.onSelectNet?.(edgeData.netId);
      }
      return;
    }
    if (edgeData.toolMode === 'eraser' || e.shiftKey || e.altKey) {
      e.stopPropagation();
      edgeData.onDeleteWire?.(edgeData.wireIndex);
      return;
    }
    if (canTapWire) {
      e.stopPropagation();
      e.preventDefault();
      const pt = computeTap(e.clientX, e.clientY) || { x: handleX, y: handleY };
      setTapPreview(null);
      if (edgeData.hasWireStart) {
        edgeData.onTapWire?.(edgeData.wireIndex, pt);
      } else {
        edgeData.onStartWireFromTap?.(edgeData.wireIndex, pt);
      }
      return;
    }
    e.stopPropagation();
    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const activeZoom = zoom > 0.05 ? zoom : 1;
    const initPts = basePts.map((p) => ({ ...p }));
    const a = initPts[segIndex] || initPts[0];
    const b = initPts[segIndex + 1] || initPts[initPts.length - 1];
    const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
    let moved = false;

    dragPtsRef.current = initPts;
    setDragPts(initPts);

    const onMove = (ev: MouseEvent) => {
      const rawDx = Math.abs(ev.clientX - startClientX);
      const rawDy = Math.abs(ev.clientY - startClientY);
      if (rawDx > 3 || rawDy > 3) moved = true;
      const dx = Math.round(((ev.clientX - startClientX) / activeZoom) / 10) * 10;
      const dy = Math.round(((ev.clientY - startClientY) / activeZoom) / 10) * 10;
      let next = initPts;
      if (forceAxis === 'xy') {
        next = dragPolylineSegment(initPts, segIndex, dx, dy);
        if (dx !== 0 && dy !== 0 && next.length >= 4) {
          const otherSeg = isHoriz ? Math.min(next.length - 2, segIndex + 1) : Math.max(0, segIndex - 1);
          next = dragPolylineSegment(next, otherSeg, dx, dy);
        }
      } else {
        next = dragPolylineSegment(initPts, segIndex, isHoriz ? 0 : dx, isHoriz ? dy : 0);
      }
      dragPtsRef.current = next;
      setDragPts(next);
    };

    const onUp = () => {
      const finalPts = dragPtsRef.current;
      dragPtsRef.current = null;
      setDragPts(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      if (!moved) {
        // Clic limpio sin arrastrar: fijar / inspeccionar red eléctrica completa (modo Rayos X)
        if (edgeData.netId) edgeData.onSelectNet?.(edgeData.netId);
        return;
      }
      if (finalPts && finalPts.length >= 2) {
        edgeData.onUpdateWireWaypoints?.(edgeData.wireIndex, finalPts, true);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const resetAutoRoute = (e: React.MouseEvent) => {
    if (edgeData.simRunning || canTapWire) return;
    e.stopPropagation();
    edgeData.onUpdateWireWaypoints?.(edgeData.wireIndex, undefined, true);
  };

  const showLabel = Boolean((edgeData.showWireLabels || isHighlightedNet) && edgeData.netLabel && edgeData.labelPoint && !dragPts);
  const labelText = edgeData.netLabel || '';
  const labelW = Math.max(15, labelText.length * 5.8 + 7);
  const highlightHaloColor = pot === 'FLOATING' ? (paperWhite ? '#0071E3' : '#0A84FF') : stroke;

  return (
    <g
      className="nopan"
      style={{ opacity: isDimmed ? 0.2 : 1, transition: 'opacity 140ms ease' }}
      onMouseLeave={() => {
        setHoveredSeg(null);
        setTapPreview(null);
        if (edgeData.netId) edgeData.onHoverNet?.(null);
      }}
    >
      {/* Halo de resaltado de red completa (modo Rayos X / trazabilidad) */}
      {isHighlightedNet && (
        <path
          d={edgePath}
          fill="none"
          stroke={highlightHaloColor}
          strokeWidth={6.5}
          strokeOpacity={paperWhite ? 0.22 : 0.34}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: isHighlightedNet && pot === 'FLOATING' ? (paperWhite ? '#0071E3' : '#38bdf8') : stroke,
          strokeWidth,
          strokeDasharray: pot === 'PE' ? '5 3' : undefined,
        }}
      />

      {/* Resaltado visual del tramo activo para arrastrar o empalmar */}
      {!edgeData.simRunning && hoveredSeg !== null && pts[hoveredSeg] && pts[hoveredSeg + 1] && (
        <line
          x1={pts[hoveredSeg].x}
          y1={pts[hoveredSeg].y}
          x2={pts[hoveredSeg + 1].x}
          y2={pts[hoveredSeg + 1].y}
          stroke="#06b6d4"
          strokeWidth={4.5}
          strokeOpacity={0.35}
          strokeLinecap="round"
          className="pointer-events-none"
        />
      )}

      {/* Tramos interactivos para inspeccionar red, modificar H/V o empalmar conductor-a-conductor */}
      {pts.slice(0, -1).map((a, segIdx) => {
        const b = pts[segIdx + 1];
        const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
        return (
          <line
            key={`seg-${segIdx}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="transparent"
            strokeWidth={16}
            className={`nopan nodrag ${
              edgeData.simRunning
                ? 'cursor-pointer'
                : canTapWire
                ? 'cursor-crosshair'
                : isHoriz
                ? 'cursor-ns-resize'
                : 'cursor-ew-resize'
            }`}
            onMouseEnter={() => {
              setHoveredSeg(segIdx);
              if (edgeData.netId) edgeData.onHoverNet?.(edgeData.netId);
            }}
            onMouseMove={handleSegmentMouseMove}
            onMouseDown={(e) => startDrag(e, segIdx)}
            onDoubleClick={resetAutoRoute}
          />
        );
      })}

      {/* Vista previa de punto negro de empalme al pasar sobre otro conductor */}
      {tapPreview && canTapWire && (
        <g className="pointer-events-none">
          <circle cx={tapPreview.x} cy={tapPreview.y} r={6} fill="none" stroke="#06b6d4" strokeWidth={1.6} />
          <circle cx={tapPreview.x} cy={tapPreview.y} r={3.4} fill={junctionDotColor} />
        </g>
      )}

      {/* Etiqueta equipotencial normativa IEC del conductor (L1, N, 1, 2, 3...) */}
      {showLabel && edgeData.labelPoint && (
        <g className="pointer-events-none">
          <rect
            x={edgeData.labelPoint.x - labelW / 2}
            y={edgeData.labelPoint.y - 6.5}
            width={labelW}
            height={13}
            rx={3.5}
            fill={isHighlightedNet ? (paperWhite ? '#0071E3' : '#0A84FF') : paperWhite ? '#ffffff' : '#141418'}
            stroke={isHighlightedNet ? 'transparent' : stroke}
            strokeOpacity={isHighlightedNet ? 1 : 0.45}
            strokeWidth={0.85}
          />
          <text
            x={edgeData.labelPoint.x}
            y={edgeData.labelPoint.y + 3}
            textAnchor="middle"
            fontSize={8}
            fontWeight={700}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={isHighlightedNet ? '#ffffff' : stroke}
          >
            {labelText}
          </text>
        </g>
      )}

      {/* Grip central interactivo (H+V o doble clic para restaurar ruteo automático) */}
      {!edgeData.simRunning && !canTapWire && isHot && (
        <g
          className="nopan nodrag cursor-move"
          onMouseDown={(e) => startDrag(e, midSegIdx, 'xy')}
          onDoubleClick={resetAutoRoute}
        >
          <title>
            {edgeData.isManual
              ? 'Arrastrar tramo H/V — Doble clic para volver a ruteo automático'
              : 'Arrastrar cualquier tramo H o V para ajustar el trazado'}
          </title>
          <rect
            x={handleX - 6.5}
            y={handleY - 6.5}
            width={13}
            height={13}
            rx={3}
            fill={paperWhite ? '#ffffff' : '#0f172a'}
            stroke={edgeData.isManual ? '#0284c7' : stroke}
            strokeWidth={1.6}
          />
          <line x1={handleX - 3.5} y1={handleY} x2={handleX + 3.5} y2={handleY} stroke={stroke} strokeWidth={1.3} />
          <line x1={handleX} y1={handleY - 3.5} x2={handleX} y2={handleY + 3.5} stroke={stroke} strokeWidth={1.3} />
        </g>
      )}

      {/* Nodos de empalme sólidos (Punto Negro normativo IEC en derivaciones T y barras compartidas) */}
      {(edgeData.junctionPoints || []).map((jp, ji) => (
        <circle
          key={`jp-${ji}`}
          cx={jp.x}
          cy={jp.y}
          r={isHighlightedNet ? 3.8 : 3.2}
          fill={isHighlightedNet ? highlightHaloColor : junctionDotColor}
          className="pointer-events-none"
        />
      ))}
      {edgeData.hasSourceJunction && pts[0] && (
        <circle
          cx={pts[0].x}
          cy={pts[0].y}
          r={isHighlightedNet ? 3.8 : 3.2}
          fill={isHighlightedNet ? highlightHaloColor : junctionDotColor}
          className="pointer-events-none"
        />
      )}
      {edgeData.hasTargetJunction && pts[pts.length - 1] && (
        <circle
          cx={pts[pts.length - 1].x}
          cy={pts[pts.length - 1].y}
          r={isHighlightedNet ? 3.8 : 3.2}
          fill={isHighlightedNet ? highlightHaloColor : junctionDotColor}
          className="pointer-events-none"
        />
      )}
    </g>
  );
};
