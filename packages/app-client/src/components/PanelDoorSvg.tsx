import React from 'react';
import type { Netlist, MountedDoorComponent } from '@cad/shared-schemas';
import type { MotorStatus } from '@cad/simulation-engine';
import type { DuctConfig, DoorWiringMap, AmmeterPhasePos, VoltmeterModePos } from '../panel/panelDoorMap';

export interface PanelDoorSvgProps {
  doorMap: DoorWiringMap;
  ductConfig: DuctConfig;
  doorComponents: MountedDoorComponent[];
  activeNodeIds: string[];
  pressedNodeIds: Record<string, boolean>;
  totalCurrentA: number;
  motorStatus?: MotorStatus;
  motorTag?: string;
  netlist?: Netlist;
  hideFieldBlock?: boolean;
  onMomentaryPress: (id: string, pressed: boolean) => void;
  onToggle: (id: string) => void;
  onCycleAmmeterPhase?: (next: AmmeterPhasePos) => void;
  onCycleVoltmeterMode?: (next: VoltmeterModePos) => void;
}

/** Medidor Analógico DIN 96×96 mm (A~, V~, Hz, cosφ) con aguja móvil y escala graduada. */
const AnalogMeterDial: React.FC<{
  cx: number; cy: number; size: number; tag: string; title: string;
  valueText: string; ratio: number; scaleMarks: string[]; accent?: string;
}> = ({ cx, cy, size, tag, title, valueText, ratio, scaleMarks, accent = '#dc2626' }) => {
  const half = size / 2;
  const clamped = Math.max(0, Math.min(1, ratio));
  const angDeg = -48 + clamped * 96; // Barrido -48° (izq) a +48° (der)
  const rad = ((angDeg - 90) * Math.PI) / 180;
  const pivotY = cy + half * 0.36;
  const rArc = half * 0.72;
  const tipX = cx + Math.cos(rad) * (rArc - 2);
  const tipY = pivotY + Math.sin(rad) * (rArc - 2);

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <rect x={-half} y={-half} width={size} height={size} rx={2.5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.2} />
      <rect x={-half + 3.5} y={-half + 3.5} width={size - 7} height={size - 7} rx={1.2} fill="#f8fafc" stroke="#64748b" strokeWidth={0.6} />
      <text x={-half + 6} y={-half + 10} fontSize={3.8} fontWeight="bold" fill="#0f172a">{tag}</text>
      <text x={half - 6} y={-half + 10} textAnchor="end" fontSize={3} fontWeight="bold" fill="#475569">{title}</text>
      {/* Arco graduado */}
      <path
        d={`M ${-Math.sin((48 * Math.PI) / 180) * rArc} ${half * 0.36 - Math.cos((48 * Math.PI) / 180) * rArc} A ${rArc} ${rArc} 0 0 1 ${Math.sin((48 * Math.PI) / 180) * rArc} ${half * 0.36 - Math.cos((48 * Math.PI) / 180) * rArc}`}
        fill="none" stroke="#334155" strokeWidth={0.8}
      />
      {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
        const a = ((-48 + t * 96 - 90) * Math.PI) / 180;
        const x1 = Math.cos(a) * (rArc - 2.5), y1 = half * 0.36 + Math.sin(a) * (rArc - 2.5);
        const x2 = Math.cos(a) * (rArc + 1.5), y2 = half * 0.36 + Math.sin(a) * (rArc + 1.5);
        const lx = Math.cos(a) * (rArc - 6.5), ly = half * 0.36 + Math.sin(a) * (rArc - 6.5);
        return (
          <g key={t}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth={0.7} />
            {scaleMarks[idx] && <text x={lx} y={ly + 1} textAnchor="middle" fontSize={3.1} fill="#334155" fontWeight="bold">{scaleMarks[idx]}</text>}
          </g>
        );
      })}
      {/* Aguja analógica */}
      <line x1={0} y1={half * 0.36} x2={tipX - cx} y2={tipY - cy} stroke={accent} strokeWidth={1.15} strokeLinecap="round" />
      <circle cx={0} cy={half * 0.36} r={2.4} fill="#0f172a" />
      <rect x={-half + 6} y={half - 13} width={size - 12} height={8.5} rx={1} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={0.4} />
      <text x={0} y={half - 7} textAnchor="middle" fontSize={4.2} fontWeight="bold" fill="#0f172a">{valueText}</text>
      <text x={-half + 7} y={half - 15.5} fontSize={2.8} fill="#64748b">~Cl.1.5</text>
    </g>
  );
};

export const PanelDoorSvg: React.FC<PanelDoorSvgProps> = ({
  doorMap, ductConfig, activeNodeIds, pressedNodeIds, totalCurrentA,
  motorStatus, motorTag = 'M1', netlist, hideFieldBlock = false,
  onMomentaryPress, onToggle, onCycleAmmeterPhase, onCycleVoltmeterMode,
}) => {
  const { door, instruments, selectors, pilotCoords, buttonCoords, motorBox, overflowsDoor } = doorMap;
  const { x, y, width, height } = door;
  const nodeMap = new Map((netlist?.nodes || []).map((n) => [n.id, n]));
  const nodeByTag = new Map((netlist?.nodes || []).map((n) => [n.tag, n]));

  const q1 = (netlist?.nodes || []).find((n) => n.tag === 'Q1' || n.category === 'motor_breaker_qm');
  const q0 = (netlist?.nodes || []).find((n) => n.tag === 'Q0' || n.category === 'mcb_2p');
  const has3PhMotor = (netlist?.nodes || []).some((n) => n.category.startsWith('motor_') && n.category !== 'motor_1ph' && !n.category.startsWith('motor_dc'));
  const headLive = q1 ? q1.state['closed'] !== false && !q1.state['tripped'] : q0 ? q0.state['closed'] !== false : true;
  const q2 = (netlist?.nodes || []).find((n) => n.tag === 'Q2' || n.category.startsWith('mcb_'));
  const ctrlLive = headLive && (q2 ? q2.state['closed'] !== false : true);
  const effectiveA = headLive ? (totalCurrentA > 0 ? totalCurrentA : motorStatus?.rotation && motorStatus.rotation !== 'STOPPED' ? motorStatus.currentA : 0) : 0;

  // Lecturas reales según posición de selectoras SA1 y SV1
  const saPos = ductConfig.ammeterPhase || 'L1';
  const ampVal = saPos === '0' ? 0 : effectiveA;
  const svPos = ductConfig.voltmeterMode || (has3PhMotor ? 'L1-L2' : 'L1-N');
  const voltVal = !headLive || svPos === '0' ? 0 : svPos.includes('-N') || !has3PhMotor ? 230 : 400;
  const freqVal = headLive ? 50.0 : 0.0;
  const cosVal = effectiveA > 0.2 ? 0.84 : ctrlLive ? 0.98 : 0.0;

  return (
    <g id="panel-door-assembly" className="select-none">
      {/* 1. MARCO METÁLICO IP65 CON BISAGRAS Y CERRADURAS */}
      <rect x={x} y={y} width={width} height={height} rx={3} fill="#e2e8f0" stroke={overflowsDoor ? '#dc2626' : '#475569'} strokeWidth={2} />
      <rect x={x + 4} y={y + 4} width={Math.max(10, width - 8)} height={Math.max(10, height - 8)} rx={1.5} fill="#cbd5e1" stroke="#94a3b8" strokeWidth={0.8} />
      <rect x={x + 1.5} y={y + Math.round(height * 0.12)} width={3.5} height={16} rx={0.8} fill="#334155" />
      <rect x={x + 1.5} y={y + Math.round(height * 0.82)} width={3.5} height={16} rx={0.8} fill="#334155" />
      {[y + Math.round(height * 0.14), y + Math.round(height * 0.84)].map((cy, idx) => (
        <g key={idx} transform={`translate(${x + width - 10}, ${cy})`}>
          <circle cx={0} cy={0} r={4.5} fill="#475569" stroke="#1e293b" strokeWidth={0.8} />
          <polygon points="0,-2.6 2.4,1.8 -2.4,1.8" fill="#f8fafc" />
        </g>
      ))}

      <text x={x + width / 2} y={y + 15} textAnchor="middle" fontSize={Math.min(5.5, width * 0.021)} fontWeight="bold" fill="#1e293b">
        PUERTA IP65 ({Math.round(width / 0.62)}×{Math.round(height / 0.62)} mm)
      </text>

      {overflowsDoor && (
        <g>
          <rect x={x + 8} y={y + height - 18} width={Math.max(40, width - 16)} height={12} rx={1.5} fill="#dc2626" />
          <text x={x + width / 2} y={y + height - 10} textAnchor="middle" fontSize={3.8} fontWeight="bold" fill="#ffffff">
            ⚠ PUERTA INSUFICIENTE — AMPLIAR GABINETE
          </text>
        </g>
      )}

      {/* 2. INSTRUMENTOS EN PUERTA (96×96 mm a escala real 60×60 px) */}
      {instruments.map((inst) => {
        if (inst.kind === 'pm1') {
          const half = inst.size / 2;
          return (
            <g key={inst.id} transform={`translate(${inst.cx - half}, ${inst.cy - half})`}>
              <rect x={0} y={0} width={inst.size} height={inst.size} rx={2.5} fill="#090d16" stroke="#1e293b" strokeWidth={1.4} />
              <rect x={3.5} y={3.5} width={inst.size - 7} height={inst.size - 20} rx={1.2} fill="#020617" stroke="#334155" strokeWidth={0.5} />
              <text x={6} y={10.5} fontSize={3.5} fill="#38bdf8" fontWeight="bold">PM1 MULTIMETER</text>
              <text x={6} y={20} fontSize={6.2} fill="#ef4444" fontWeight="bold">{headLive ? (has3PhMotor ? '400.0' : '230.0') : '0.0'} <tspan fontSize={3.8}>{has3PhMotor ? 'V 3~' : 'V 1~'}</tspan></text>
              <text x={6} y={29} fontSize={6.2} fill="#22c55e" fontWeight="bold">{effectiveA.toFixed(1)} <tspan fontSize={3.8}>A</tspan></text>
              <text x={6} y={37.5} fontSize={5.2} fill="#facc15" fontWeight="bold">{freqVal.toFixed(2)} <tspan fontSize={3.6}>Hz</tspan></text>
              {['V/A', 'P/Q', '▼', 'SET'].map((k, ki) => (
                <g key={k}>
                  <rect x={5 + ki * 13} y={inst.size - 13} width={10.5} height={9} rx={0.8} fill="#1e293b" stroke="#475569" strokeWidth={0.4} />
                  <text x={10.2 + ki * 13} y={inst.size - 7} textAnchor="middle" fontSize={3.1} fill="#e2e8f0" fontWeight="bold">{k}</text>
                </g>
              ))}
            </g>
          );
        }
        if (inst.kind === 'pa1') {
          return <AnalogMeterDial key={inst.id} cx={inst.cx} cy={inst.cy} size={inst.size} tag="PA1 (TI)" title={`A~ [${saPos}]`} valueText={`${ampVal.toFixed(1)} A`} ratio={ampVal / 25} scaleMarks={['0', '6', '12', '18', '25']} accent="#dc2626" />;
        }
        if (inst.kind === 'pv1') {
          return <AnalogMeterDial key={inst.id} cx={inst.cx} cy={inst.cy} size={inst.size} tag="PV1" title={`V~ [${svPos}]`} valueText={`${voltVal} V`} ratio={voltVal / 500} scaleMarks={['0', '125', '250', '375', '500']} accent="#1d4ed8" />;
        }
        if (inst.kind === 'pf1') {
          return <AnalogMeterDial key={inst.id} cx={inst.cx} cy={inst.cy} size={inst.size} tag="PF1" title="Hz" valueText={`${freqVal.toFixed(1)} Hz`} ratio={headLive ? (freqVal - 45) / 10 : 0} scaleMarks={['45', '47.5', '50', '52.5', '55']} accent="#7c3aed" />;
        }
        return <AnalogMeterDial key={inst.id} cx={inst.cx} cy={inst.cy} size={inst.size} tag="PC1" title="cos φ" valueText={effectiveA > 0.2 ? `${cosVal.toFixed(2)} i` : headLive ? '0.98' : '0.00'} ratio={effectiveA > 0.2 ? 0.34 : headLive ? 0.5 : 0} scaleMarks={['.5c', '.8', '1.0', '.8i', '.5i']} accent="#047857" />;
      })}

      {/* 3. LLAVES SELECTORAS ROTATIVAS INTERACTIVAS SA1 Y SV1 (48×48 mm = 30×30 px) */}
      {selectors.map((sel) => {
        const half = sel.size / 2;
        const curPos = sel.kind === 'sa1' ? saPos : svPos;
        const idx = Math.max(0, sel.positions.indexOf(curPos));
        const angle = -60 + (idx / Math.max(1, sel.positions.length - 1)) * 120;
        const onClickSel = () => {
          const nextIdx = (idx + 1) % sel.positions.length;
          if (sel.kind === 'sa1') onCycleAmmeterPhase?.(sel.positions[nextIdx] as AmmeterPhasePos);
          else onCycleVoltmeterMode?.(sel.positions[nextIdx] as VoltmeterModePos);
        };
        return (
          <g key={sel.id} transform={`translate(${sel.cx}, ${sel.cy})`} onClick={onClickSel} className="cursor-pointer">
            <title>{`${sel.tag} (${sel.label}): Posición actual ${curPos} — Clic para conmutar`}</title>
            <rect x={-half} y={-half} width={sel.size} height={sel.size} rx={2} fill="#0f172a" stroke="#475569" strokeWidth={0.9} />
            <text x={0} y={-half + 6} textAnchor="middle" fontSize={3.2} fontWeight="bold" fill="#fde047">{sel.tag}: {curPos}</text>
            <circle cx={0} cy={3} r={half * 0.45} fill="#cbd5e1" stroke="#334155" strokeWidth={0.7} />
            <g transform={`translate(0, 3) rotate(${angle})`}>
              <rect x={-1.8} y={-half * 0.42} width={3.6} height={half * 0.84} rx={0.8} fill="#1e293b" stroke="#facc15" strokeWidth={0.4} />
              <line x1={0} y1={0} x2={0} y2={-half * 0.4} stroke="#ef4444" strokeWidth={1.1} />
            </g>
          </g>
        );
      })}

      {/* 4. PILOTOS LUMINOSOS Ø22.5mm */}
      {pilotCoords.map((p) => {
        const n = nodeMap.get(p.componentId) || nodeByTag.get(p.tag);
        const isAct = activeNodeIds.includes(p.componentId) || activeNodeIds.includes(p.tag) || n?.state['lit'] === true;
        const col = n?.state['color'] || (p.tag.includes('3') || p.tag.includes('F') ? 'red' : p.tag.includes('2') && !p.tag.includes('S') ? 'amber' : 'green');
        const onColor = col === 'red' ? '#ef4444' : col === 'amber' ? '#eab308' : '#22c55e';
        const offColor = col === 'red' ? '#7f1d1d' : col === 'amber' ? '#713f12' : '#14532d';
        return (
          <g key={p.componentId} transform={`translate(${p.cx}, ${p.cy})`}>
            <text x={0} y={-15.5} textAnchor="middle" fontSize={3.8} fill="#1e293b" fontWeight="bold">{p.tag}</text>
            <circle cx={0} cy={0} r={10.5} fill="#334155" stroke="#1e293b" strokeWidth={1} />
            <circle cx={0} cy={0} r={9} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.5} />
            <circle cx={0} cy={0} r={7.2} fill={isAct ? onColor : offColor} stroke={isAct ? '#fff' : '#0f172a'} strokeWidth={0.8} />
            <text x={0} y={16} textAnchor="middle" fontSize={3.3} fill={isAct ? onColor : '#64748b'} fontWeight="bold">{isAct ? 'ON' : 'OFF'}</text>
          </g>
        );
      })}

      {/* 5. PULSADORES Ø22.5mm, SELECTORES ROTATIVOS Y SETA EMERGENCIA Ø40mm */}
      {buttonCoords.map((b) => {
        const bNode = nodeMap.get(b.componentId);
        const isSelSwitch = b.category === 'selector_switch';
        const isSelClosed = Boolean(bNode?.state['closed'] === true || bNode?.state['actuated'] === true);
        const isPressed = Boolean(pressedNodeIds[b.componentId] || pressedNodeIds[b.tag]);
        const isEmerg = b.category === 'emergency_stop' || b.tag.includes('EMERG') || b.tag === 'S_EMG';
        const isStop = b.category === 'pushbutton_nc' || b.tag === 'S0' || b.tag.includes('PARADA');
        return (
          <g key={b.componentId} transform={`translate(${b.cx}, ${b.cy})`}>
            <text x={0} y={-15} textAnchor="middle" fontSize={3.8} fill="#1e293b" fontWeight="bold">{b.tag}</text>
            {isEmerg ? (
              <g onClick={() => onToggle(b.componentId)} className="cursor-pointer">
                <circle cx={0} cy={0} r={13.5} fill="#facc15" stroke="#ca8a04" strokeWidth={1} />
                <circle cx={0} cy={0} r={9.8} fill={isPressed ? '#991b1b' : '#dc2626'} stroke="#450a0a" strokeWidth={1.1} />
                <text x={0} y={17.5} textAnchor="middle" fontSize={3.2} fill="#854d0e" fontWeight="bold">EMERG</text>
              </g>
            ) : isSelSwitch ? (
              <g onClick={(e) => { e.stopPropagation(); onToggle(b.componentId); }} className="cursor-pointer">
                <circle cx={0} cy={0} r={10.5} fill="#1e293b" stroke="#0f172a" strokeWidth={1} />
                <circle cx={0} cy={0} r={8} fill="#334155" stroke="#64748b" strokeWidth={0.5} />
                <g transform={`rotate(${isSelClosed ? 38 : -38})`}>
                  <rect x={-1.8} y={-7.2} width={3.6} height={14.4} rx={0.9} fill={isSelClosed ? '#38bdf8' : '#e2e8f0'} stroke="#0f172a" strokeWidth={0.5} />
                </g>
                <text x={0} y={16.5} textAnchor="middle" fontSize={3.2} fill={isSelClosed ? '#0284c7' : '#475569'} fontWeight="bold">
                  {isSelClosed ? 'I (ON)' : '0 (OFF)'}
                </text>
              </g>
            ) : (
              <g
                onPointerDown={(e) => { e.stopPropagation(); onMomentaryPress(b.componentId, true); }}
                onPointerUp={(e) => { e.stopPropagation(); onMomentaryPress(b.componentId, false); }}
                onPointerLeave={() => { if (isPressed) onMomentaryPress(b.componentId, false); }}
                className="cursor-pointer"
              >
                <circle cx={0} cy={0} r={10.5} fill="#334155" stroke="#1e293b" strokeWidth={1} />
                <circle cx={0} cy={0} r={8.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.5} />
                <circle cx={0} cy={isPressed ? 1 : 0} r={isPressed ? 6.2 : 7.2} fill={isStop ? '#dc2626' : '#16a34a'} stroke="#0f172a" strokeWidth={0.7} />
                <text x={0} y={isPressed ? 2.8 : 2} textAnchor="middle" fontSize={5} fill="#ffffff" fontWeight="bold">{isStop ? '0' : 'I'}</text>
                <text x={0} y={16.5} textAnchor="middle" fontSize={3.2} fill="#475569">Ø22.5</text>
              </g>
            )}
          </g>
        );
      })}

      {/* 6. BLOQUE EXTERNO DE CAMPO: MOTOR */}
      {!hideFieldBlock && (
        <g transform={`translate(${motorBox.x}, ${motorBox.y})`}>
          <rect x={0} y={0} width={motorBox.w} height={motorBox.h} rx={2.5} fill="#090d16" stroke="#334155" strokeWidth={1} />
          <text x={8} y={11} fontSize={4.2} fill="#38bdf8" fontWeight="bold">CAMPO VÍA BORNERAS X1 / X2</text>
          <g transform="translate(10, 22)">
            <rect x={0} y={8} width={52} height={38} rx={2} fill="#334155" stroke="#1e293b" strokeWidth={0.8} />
            <rect x={12} y={0} width={28} height={9} rx={1} fill="#475569" stroke="#1e293b" strokeWidth={0.7} />
            <text x={26} y={6} textAnchor="middle" fontSize={3.2} fill="#f8fafc" fontWeight="bold">U1 V1 W1 PE</text>
          </g>
          <g transform="translate(74, 24)">
            <text x={0} y={10} fontSize={5} fill="#fde047" fontWeight="bold">MOTOR {motorTag}</text>
            <text x={0} y={20} fontSize={4.2} fill={motorStatus?.rotation === 'CW' ? '#22c55e' : motorStatus?.rotation === 'CCW' ? '#38bdf8' : '#94a3b8'} fontWeight="bold">
              {motorStatus ? (motorStatus.rotation === 'CW' ? '↻ MARCHA (CW)' : motorStatus.rotation === 'CCW' ? '↺ MARCHA (CCW)' : '■ DETENIDO') : '■ STOP'}
            </text>
            <text x={0} y={30} fontSize={4.2} fill="#f8fafc">{motorStatus?.rpm || 0} RPM | {effectiveA.toFixed(1)} A</text>
          </g>
        </g>
      )}
    </g>
  );
};
