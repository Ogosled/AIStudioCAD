import React, { useRef, useState } from 'react';
import type { Netlist, MountedDoorComponent, SwitchgearBrand } from '@cad/shared-schemas';
import type { SimulationResult } from '@cad/simulation-engine';
import { getDevicePinBadges, FIXED_MM_TO_PX, TRAFO_SPECS, type PanelGeometry, type PlacedDevice } from '../panel/panelGeometry';
import type { RoutedWire } from '../panel/panelWireRouter';
import type { DuctFillStat } from '../panel/panelConductorScale';
import type { DuctConfig, AmmeterPhasePos, VoltmeterModePos } from '../panel/panelDoorMap';
import { PanelApparatusSvg } from './PanelApparatusSvg';
import { PanelDoorSvg } from './PanelDoorSvg';
import { PanelDoorWiring } from './PanelDoorWiring';

export interface PanelCanvasSvgProps {
  geo: PanelGeometry; wires: RoutedWire[]; ductStats?: DuctFillStat[];
  netlist: Netlist; simResult: SimulationResult; doorComponents?: MountedDoorComponent[];
  brand?: SwitchgearBrand;
  showWires: boolean; showThermal: boolean;
  onToggle: (id: string) => void; onMomentaryPress?: (id: string, pressed: boolean) => void;
  onNudge: (railId: number, id: string, delta: number) => void; onMoveRail?: (id: string, targetRailId: number) => void;
  onUpdateDuct?: (patch: Partial<DuctConfig>) => void;
}

export const PanelCanvasSvg: React.FC<PanelCanvasSvgProps> = ({
  geo, wires, ductStats = [], netlist, simResult, doorComponents = [], brand = 'schneider',
  showWires, showThermal, onToggle, onMomentaryPress, onNudge, onMoveRail, onUpdateDuct,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const dragDevRef = useRef<{ id: string; railId: number; lastX: number; startY: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const hoveredWire = wires.find((w) => w.id === hovered);
  const orderedWires = hoveredWire ? [...wires.filter((w) => w.id !== hovered), hoveredWire] : wires;
  const { plate, door, doorMap } = geo;
  const trafoTag = geo.duct.controlSupply === 'direct_230v' ? 'DIRECTO 230V~' : `TRAFO ${TRAFO_SPECS[geo.duct.controlSupply].titleLabel}`;

  // Escala visual INVARIANTE: viewBox mínimo 1400×920 (soporta hasta 1000×1200mm al mismo factor 0.62 px/mm!)
  const vbW = Math.max(1400, geo.totalWidth);
  const vbH = Math.max(920, geo.height);

  const deviceState = (dev: PlacedDevice) => {
    const fam = netlist.nodes.filter((n) => (n.linkedTag || n.tag) === dev.tag || n.id === dev.id);
    const mainOrCoil = fam.filter((n) => !n.linkedTag || n.symbolId === 'coil-a1-a2');
    return {
      energized: mainOrCoil.some((n) => simResult.activeNodes.includes(n.id) || n.state['energized'] === true),
      tripped: fam.some((n) => n.state['tripped'] === true),
      closed: mainOrCoil.some((n) => n.state['closed'] === true || n.state['mainContactsClosed'] === true || n.state['pressed'] === true),
    };
  };

  const pressedNodeIds = netlist.nodes.reduce<Record<string, boolean>>((acc, n) => {
    if (n.state['pressed']) acc[n.id] = true;
    return acc;
  }, {});
  const totalCurrentA = Object.values(simResult.motorStates).reduce((s, m) => s + m.currentA, 0);
  const motorNode = netlist.nodes.find((n) => n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm');
  const motorStatus = motorNode ? simResult.motorStates[motorNode.id] : undefined;
  const statMap = new Map(ductStats.map((s) => [s.id, s]));

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full select-none"
      style={{ fontFamily: 'monospace' }}
      onPointerMove={(e) => {
        const dr = dragDevRef.current;
        if (!dr) return;
        const dx = e.clientX - dr.lastX;
        const dy = e.clientY - dr.startY;
        if (Math.abs(dx) >= 10 || Math.abs(dy) >= 24) dr.moved = true;
        if (Math.abs(dx) >= 12) {
          const steps = Math.trunc(dx / 12);
          onNudge(dr.railId, dr.id, steps * 12);
          dr.lastX += steps * 12;
        }
        if (Math.abs(dy) >= 34 && onMoveRail && geo.rails.length > 1) {
          const dir = dy > 0 ? 1 : -1;
          const targetRail = dr.railId + dir;
          if (geo.rails.some((r) => r.railId === targetRail)) {
            onMoveRail(dr.id, targetRail);
            dr.railId = targetRail;
            dr.startY = e.clientY;
          }
        }
      }}
      onPointerUp={() => {
        if (dragDevRef.current?.moved) {
          suppressClickRef.current = true;
          window.setTimeout(() => { suppressClickRef.current = false; }, 60);
        }
        dragDevRef.current = null;
      }}
      onPointerLeave={() => { dragDevRef.current = null; }}
    >
      <text x={plate.x + plate.w / 2} y={20} textAnchor="middle" fontSize={5.8} fontWeight="bold" fill="#94a3b8">
        GABINETE {plate.cabWidthMm}×{plate.cabHeightMm}mm (Escala real 1:{(1 / FIXED_MM_TO_PX).toFixed(2)}) — {trafoTag}
      </text>
      <text x={door.x + door.width / 2} y={20} textAnchor="middle" fontSize={5.8} fontWeight="bold" fill="#94a3b8">
        PUERTA FRONTAL IP65 ({plate.cabWidthMm}×{plate.cabHeightMm}mm) — MEDICIÓN Y MANDO
      </text>

      {/* 1. PLACA DE MONTAJE GALVANIZADA A ESCALA FÍSICA INVARIANTE */}
      <rect x={plate.x} y={plate.y} width={plate.w} height={plate.h} rx={3} fill="#e2e8f0" stroke={geo.hasPhysicalOverflow ? '#dc2626' : '#475569'} strokeWidth={2.2} />
      {[[plate.x + 6, plate.y + 6], [plate.x + plate.w - 6, plate.y + 6], [plate.x + 6, plate.y + plate.h - 6], [plate.x + plate.w - 6, plate.y + plate.h - 6]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.4} fill="#94a3b8" stroke="#475569" strokeWidth={0.7} />
      ))}

      {/* REGLETA DE ACOMETIDA SUPERIOR */}
      <g>
        <rect x={geo.xInner} y={plate.y - 2} width={Math.min(plate.w - 20, 90)} height={9} rx={1.2} fill="#0f172a" stroke="#475569" strokeWidth={0.5} />
        {geo.supplyPins.map((sp) => (
          <g key={sp.id}>
            <circle cx={sp.x} cy={sp.y} r={1.5} fill={sp.label === 'N' ? '#38bdf8' : sp.label === 'PE' ? '#22c55e' : '#facc15'} stroke="#090d16" strokeWidth={0.3} />
            <text x={sp.x} y={sp.y - 2.1} textAnchor="middle" fontSize={3.2} fontWeight="bold" fill={sp.label === 'N' ? '#38bdf8' : sp.label === 'PE' ? '#4ade80' : '#fef08a'}>{sp.label}</text>
          </g>
        ))}
      </g>

      {/* CABLECANALES RANURADOS */}
      {geo.hDucts.filter((d) => d.enabled).map((d) => {
        const st = statMap.get(`H${d.row}`);
        const strokeCol = st?.status === 'over' ? '#ef4444' : st?.status === 'warn' ? '#f59e0b' : '#a1a1aa';
        return (
          <g key={`hd-${d.row}`}>
            <rect x={d.x1} y={d.y} width={d.x2 - d.x1} height={d.h} fill="#f4f4f5" stroke={strokeCol} strokeWidth={st?.status === 'over' ? 1 : 0.5} />
            {st && st.wireCount > 0 && plate.w > 220 && (
              <text x={d.x2 - 22} y={d.y + 4.5} textAnchor="end" fontSize={3.2} fontWeight="bold" fill={st.status === 'over' ? '#dc2626' : '#64748b'}>
                {d.widthMm}mm ({st.wireCount} cond | {st.fillPercent}%)
              </text>
            )}
          </g>
        );
      })}
      {geo.vDucts.filter((d) => d.enabled).map((d) => (
        <rect key={`vd-${d.side}`} x={d.x} y={d.y1} width={d.w} height={d.y2 - d.y1} fill="#f4f4f5" stroke="#a1a1aa" strokeWidth={0.5} />
      ))}

      {/* RIELES DIN 35mm */}
      {geo.rails.map((r) => {
        const usedPct = Math.max(0, 100 - r.freeSpacePercent);
        const lowReserve = r.freeSpacePercent < 20;
        return (
          <g key={`rail-${r.railId}`}>
            <rect x={geo.xInner - 3} y={r.y - 10.5} width={Math.max(40, geo.xInnerRight - geo.xInner + 6)} height={21} fill="#94a3b8" stroke="#64748b" strokeWidth={0.5} />
            <rect x={geo.xInner - 3} y={r.y - 2} width={Math.max(40, geo.xInnerRight - geo.xInner + 6)} height={4} fill="#cbd5e1" />
            <text x={geo.xInnerRight - 2} y={r.y - 13} textAnchor="end" fontSize={3.5} fill={r.freeSpacePercent < 0 ? '#dc2626' : lowReserve ? '#d97706' : '#334155'} fontWeight="bold">
              RIEL {r.railId} (Ocup: {usedPct}% · Libre: {r.freeSpacePercent}%{lowReserve ? ' <20%' : ''})
            </text>
          </g>
        );
      })}

      {/* BARRA DE TIERRA PE */}
      <rect x={geo.xInner} y={doorMap.rowY.peBarY - 5} width={Math.max(40, geo.xInnerRight - geo.xInner)} height={10} fill="#b45309" stroke="#78350f" strokeWidth={0.7} rx={1} />
      <text x={geo.xInner + 6} y={doorMap.rowY.peBarY + 1.5} fontSize={3.8} fill="#fef3c7" fontWeight="bold">BARRA PE (Cu)</text>

      {geo.devices.map((dev) => {
        const st = deviceState(dev);
        const canDrag = !dev.category.includes('terminal');
        return (
          <g
            key={dev.id}
            onPointerDown={
              canDrag
                ? (e) => {
                    if (e.button !== 0) return;
                    dragDevRef.current = { id: dev.id, railId: dev.railId, lastX: e.clientX, startY: e.clientY, moved: false };
                  }
                : undefined
            }
            onClickCapture={
              canDrag
                ? (e) => {
                    if (suppressClickRef.current) e.stopPropagation();
                  }
                : undefined
            }
          >
            <PanelApparatusSvg
              dev={dev} brand={brand} isEnergized={st.energized} isTripped={st.tripped} isClosed={st.closed}
              showThermal={showThermal} onToggle={onToggle} onNudge={onNudge} onMoveRail={onMoveRail}
            />
          </g>
        );
      })}

      {/* 2. PUERTA FRONTAL IP65 + BLOQUE MOTOR EXTERNO */}
      <PanelDoorSvg
        doorMap={doorMap} ductConfig={geo.duct}
        doorComponents={doorComponents} activeNodeIds={simResult.activeNodes}
        pressedNodeIds={pressedNodeIds} totalCurrentA={totalCurrentA}
        motorStatus={motorStatus} motorTag={motorNode?.tag || 'M1'}
        netlist={netlist} hideFieldBlock={!motorNode}
        onMomentaryPress={onMomentaryPress || (() => {})} onToggle={onToggle}
        onCycleAmmeterPhase={(next: AmmeterPhasePos) => onUpdateDuct?.({ ammeterPhase: next })}
        onCycleVoltmeterMode={(next: VoltmeterModePos) => onUpdateDuct?.({ voltmeterMode: next })}
      />

      {/* 3. CONDUCTORES A ESCALA REAL */}
      {showWires && orderedWires.map((w) => {
        const isHov = hovered === w.id;
        const sw = isHov ? Math.max(2.6, w.strokePx + 0.8) : w.strokePx;
        const op = hovered && !isHov ? 0.14 : w.energized || isHov ? 1 : 0.9;
        return (
          <g key={w.id} onMouseEnter={() => setHovered(w.id)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
            <path d={w.d} fill="none" stroke="transparent" strokeWidth={Math.max(5, sw + 3)} strokeLinejoin="round" strokeLinecap="round" />
            <path d={w.d} fill="none" stroke={isHov ? '#fef08a' : '#090d16'} strokeWidth={sw + 0.4} strokeLinejoin="round" strokeLinecap="round" opacity={op * 0.8} pointerEvents="none" />
            <path d={w.d} fill="none" stroke={w.color} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" opacity={op}><title>{w.label}</title></path>
            <circle cx={w.from.x} cy={w.from.y} r={isHov ? 2 : Math.max(0.8, sw * 0.5)} fill={w.color} stroke="#090d16" strokeWidth={0.35} pointerEvents="none" />
            <circle cx={w.to.x} cy={w.to.y} r={isHov ? 2 : Math.max(0.8, sw * 0.5)} fill={w.color} stroke="#090d16" strokeWidth={0.35} pointerEvents="none" />
          </g>
        );
      })}

      {/* 4. HERRAJES Y BORNES DE PUERTA + BADGES DIN */}
      <PanelDoorWiring doorMap={doorMap} showWires={showWires} dimmed={Boolean(hovered)} />

      <g id="panel-pin-badges-overlay" pointerEvents="none" opacity={hovered ? 0.55 : 1}>
        {geo.devices.filter((d) => !d.category.includes('terminal')).map((dev) =>
          getDevicePinBadges(dev).map((b, i) => {
            const by = b.side === 'top' ? b.y + 4.2 : b.y - 4.2, bw = Math.max(5.2, b.label.length * 2.2 + 1.5);
            const isNeu = b.label.includes('N') || b.label === 'A2' || b.label === 'X2' || b.label === 'S2';
            return (
              <g key={`${dev.id}-b-${i}`}>
                <rect x={b.x - bw / 2} y={by - 2} width={bw} height={3.8} rx={0.6} fill="#090d16" stroke={isNeu ? '#38bdf8' : '#facc15'} strokeWidth={0.28} opacity={0.94} />
                <text x={b.x} y={by + 0.9} textAnchor="middle" fontSize={2.5} fontWeight="bold" fill={isNeu ? '#7dd3fc' : '#fef08a'}>{b.label}</text>
              </g>
            );
          })
        )}
      </g>

      {hoveredWire && (() => {
        const bw = hoveredWire.label.length * 2.7 + 10, tx = Math.max(20, Math.min(hoveredWire.to.x + 6, vbW - bw - 10)), ty = Math.max(24, hoveredWire.to.y - 12);
        return (
          <g pointerEvents="none">
            <rect x={tx} y={ty} width={bw} height={9.5} rx={1.8} fill="#0f172a" stroke="#facc15" strokeWidth={0.55} opacity={0.96} />
            <text x={tx + 5} y={ty + 6.4} fontSize={4.2} fontWeight="bold" fill="#fef08a">{hoveredWire.label}</text>
          </g>
        );
      })()}
    </svg>
  );
};
