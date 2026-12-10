import React from 'react';
import type { Component } from '@cad/shared-schemas';
import { IecUnifilarAndSensorsSvg, UNIFILAR_AND_SENSOR_IDS } from './IecUnifilarAndSensorsSvg';

export interface IecControlSvgProps {
  comp: Component;
  closed: boolean;
  energized: boolean;
  paperWhite?: boolean;
}

const PILOT_PALETTE: Record<string, { stroke: string; fill: string }> = {
  green: { stroke: '#15803d', fill: '#4ade80' },
  red: { stroke: '#b91c1c', fill: '#f87171' },
  amber: { stroke: '#b45309', fill: '#fbbf24' },
  blue: { stroke: '#1d4ed8', fill: '#60a5fa' },
  white: { stroke: '#334155', fill: '#f8fafc' },
};

export const IecControlSvg: React.FC<IecControlSvgProps> = ({ comp, closed, energized, paperWhite = true }) => {
  const cat = comp.category;
  const symId = comp.symbolId || '';
  const stroke = 'currentColor';
  const maskFill = paperWhite ? '#ffffff' : '#020617';

  if (UNIFILAR_AND_SENSOR_IDS.has(symId)) {
    return (
      <IecUnifilarAndSensorsSvg
        comp={comp} closed={closed} tripped={Boolean(comp.state['tripped'])}
        energized={energized} paperWhite={paperWhite}
      />
    );
  }

  // 0. PLC / Relé Programable Modular (8I/4Q - IEC 61131-3)
  if (cat === 'plc_module' || symId === 'plc-mini-relay') {
    const powered = Boolean(comp.state['powered'] || energized);
    const ins = (comp.state['inputs'] as Record<string, boolean>) || {};
    const outs = (comp.state['outputs'] as Record<string, boolean>) || {};
    const topPins = [
      { x: 10, k: 'L1' }, { x: 20, k: 'N' }, { x: 40, k: 'I1' }, { x: 60, k: 'I2' },
      { x: 80, k: 'I3' }, { x: 100, k: 'I4' }, { x: 120, k: 'I5' }, { x: 140, k: 'I6' },
      { x: 160, k: 'I7' }, { x: 170, k: 'I8' },
    ];
    const botPins = [
      { x: 20, k: 'Q1' }, { x: 40, k: 'Q1' }, { x: 60, k: 'Q2' }, { x: 80, k: 'Q2' },
      { x: 100, k: 'Q3' }, { x: 120, k: 'Q3' }, { x: 140, k: 'Q4' }, { x: 160, k: 'Q4' },
    ];
    return (
      <svg width={180} height={100} viewBox="0 0 180 100" className="overflow-visible" stroke={stroke} strokeWidth="1.2" fill="none">
        {topPins.map((p) => (
          <line key={`tp-${p.x}`} x1={p.x} y1={0} x2={p.x} y2={16} />
        ))}
        {botPins.map((p) => (
          <line key={`bp-${p.x}`} x1={p.x} y1={84} x2={p.x} y2={100} />
        ))}
        <rect x={4} y={16} width={172} height={68} rx={3} fill={paperWhite ? '#f8fafc' : '#0f172a'} strokeWidth="1.5" />
        {/* Pantalla LCD integrada */}
        <rect x={12} y={32} width={156} height={32} rx={2} fill={powered ? '#064e3b' : '#1e293b'} stroke="#334155" strokeWidth="1" />
        <text x={20} y={44} className="text-[7px] font-mono font-bold fill-amber-300" stroke="none">
          PLC {comp.tag} · {powered ? 'RUN LADDER' : '230V OFF'}
        </text>
        {/* LEDs de entradas I1..I8 */}
        {['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'].map((ik, idx) => (
          <g key={ik} transform={`translate(${18 + idx * 18}, 52)`}>
            <circle cx={4} cy={0} r={3} fill={ins[ik] ? '#4ade80' : '#334155'} stroke="none" />
            <text x={4} y={8} textAnchor="middle" className="text-[5.5px] font-mono fill-slate-200" stroke="none">{ik}</text>
          </g>
        ))}
        {/* Estados Q1..Q4 en pie de bloque */}
        {['Q1', 'Q2', 'Q3', 'Q4'].map((qk, idx) => {
          const active = Boolean(outs[qk]);
          const qx = 30 + idx * 40;
          return (
            <g key={qk}>
              <rect x={qx - 14} y={70} width={28} height={11} rx={1.5} fill={active ? '#16a34a' : '#334155'} stroke="none" />
              <text x={qx} y={78} textAnchor="middle" className="text-[6.5px] font-mono font-bold fill-white" stroke="none">
                {qk}:{active ? '1' : '0'}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 1. Bobinas Electromagnéticas (Contactor, Temporizador Conexión/Desconexión, Electrofreno — UNE-EN 60617-07)
  if (
    symId === 'coil-a1-a2' ||
    symId === 'coil-timer-on' ||
    symId === 'coil-timer-off' ||
    symId === 'coil-brake' ||
    comp.category === 'timer_on_delay' ||
    comp.category === 'timer_off_delay' ||
    (cat === 'contactor' && comp.pins?.some((p) => p.id === 'A1') && !comp.pins?.some((p) => p.id === '1'))
  ) {
    const delaySec = comp.state['delaySec'];
    const elapsedSec = comp.state['elapsedSec'];
    const isOffTimer = symId === 'coil-timer-off' || comp.category === 'timer_off_delay';
    const isOnTimer = (symId === 'coil-timer-on' || comp.category === 'timer_on_delay') && !isOffTimer;
    const isTiming = comp.state['timing'] === true;
    const isDone = comp.state['done'] === true;
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <line x1={30} y1={0} x2={30} y2={20} />
        <rect x={16} y={20} width={28} height={20} fill={energized || isDone ? '#d1fae5' : isTiming ? '#fef3c7' : maskFill} />
        {isOnTimer && (
          <g>
            <line x1={23} y1={20} x2={23} y2={40} />
            <line x1={16} y1={20} x2={23} y2={40} /><line x1={23} y1={20} x2={16} y2={40} />
          </g>
        )}
        {isOffTimer && <rect x={16} y={20} width={7} height={20} fill="currentColor" />}
        {symId === 'coil-brake' && (
          <g>
            <polygon points="21,24 39,24 35,36 25,36" />
            <line x1={21} y1={30} x2={39} y2={30} />
          </g>
        )}
        {delaySec !== undefined && (
          <text
            x={34}
            y={51}
            textAnchor="start"
            className={`text-[7px] font-mono font-bold ${isDone ? 'fill-emerald-700' : isTiming ? 'fill-amber-600' : 'fill-current'}`}
            stroke="none"
          >
            {Number(elapsedSec || 0).toFixed(1)}/{Number(delaySec)}s
          </text>
        )}
        <line x1={30} y1={40} x2={30} y2={60} />
      </svg>
    );
  }

  // 2. Bloque Temporizador Estrella-Triángulo KT (A1-A2 + 55-56 NC + 67-68 NA)
  if (cat.startsWith('timer') || symId === 'timer-on-delay') {
    const done = Boolean(comp.state['done']);
    const delay = Number(comp.state['delaySec'] || 5);
    const elapsed = Number(comp.state['elapsedSec'] || 0);
    return (
      <svg width={80} height={60} viewBox="0 0 80 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={42} y={18} width={34} height={24} fill={maskFill} stroke="none" />
        <line x1={20} y1={0} x2={20} y2={20} />
        <rect x={8} y={20} width={24} height={20} fill={energized ? '#e5e7eb' : maskFill} />
        <line x1={14} y1={20} x2={14} y2={40} /><line x1={8} y1={20} x2={14} y2={40} /><line x1={14} y1={20} x2={8} y2={40} />
        <line x1={20} y1={40} x2={20} y2={60} />
        <text x={20} y={53} textAnchor="middle" className="text-[7px] font-mono font-bold fill-current" stroke="none">
          {elapsed.toFixed(1)}/{delay}s
        </text>
        <line x1={50} y1={0} x2={50} y2={18} /><polyline points="50,18 59,18 59,22" strokeWidth="1.5" />
        <line x1={50} y1={42} x2={done ? 63 : 57.5} y2={done ? 20 : 13} strokeWidth="1.5" /><line x1={50} y1={42} x2={50} y2={60} />
        <line x1={70} y1={0} x2={70} y2={18} />
        <line x1={70} y1={42} x2={done ? 66 : 58} y2={18} strokeWidth="1.5" />
        {done && <line x1={66} y1={18} x2={70} y2={18} />}
        <line x1={70} y1={42} x2={70} y2={60} />
        <path d="M 38 25 A 6 6 0 0 0 38 37" />
        <line x1={32} y1={31} x2={64} y2={31} strokeDasharray="2 2" strokeWidth="1.1" />
      </svg>
    );
  }

  // 3. Piloto Luminoso y Zumbador (UNE-EN 60617-08)
  if (cat === 'pilot_light') {
    const isLit = comp.state['lit'] === true;
    const colorKey = String(comp.state['color'] || 'green');
    const pal = PILOT_PALETTE[colorKey] || PILOT_PALETTE.green;
    if (symId === 'acoustic-buzzer') {
      return (
        <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke='currentColor' strokeWidth="1.3" fill="none">
          <line x1={30} y1={0} x2={30} y2={20} />
          <path d="M 22 20 L 22 40 A 10 10 0 0 0 22 20 Z" fill={isLit ? '#fef3c7' : maskFill} />
          <line x1={30} y1={40} x2={30} y2={60} />
          {isLit && <path d="M 35 24 A 8 8 0 0 1 35 36 M 39 21 A 12 12 0 0 1 39 39" />}
        </svg>
      );
    }
    return (
      <svg
        width={60} height={60} viewBox="0 0 60 60"
        className={`overflow-visible ${isLit ? '' : ''}`}
        stroke='currentColor' strokeWidth="1.3" fill="none"
      >
        <line x1={30} y1={0} x2={30} y2={19} />
        <circle cx={30} cy={30} r={11} fill={isLit ? pal.fill : maskFill} />
        <line x1={22.2} y1={22.2} x2={37.8} y2={37.8} /><line x1={37.8} y1={22.2} x2={22.2} y2={37.8} />
        <line x1={30} y1={41} x2={30} y2={60} />
      </svg>
    );
  }

  // 4. Borne de Regleta (UNE-EN 60617-03)
  if (cat.includes('terminal') || symId === 'terminal-block') {
    return (
      <svg width={40} height={40} viewBox="0 0 40 40" className="overflow-visible" stroke="currentColor" strokeWidth="1.3" fill="none">
        <line x1={20} y1={0} x2={20} y2={15.5} /><circle cx={20} cy={20} r={4.5} fill={maskFill} /><line x1={20} y1={24.5} x2={20} y2={40} />
      </svg>
    );
  }

  // 5. Final de Carrera Doble (13-14 NA + 21-22 NC con rodillo mecánico UNE-EN 60617-07)
  if (cat === 'limit_switch') {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={8} y={18} width={44} height={24} fill={maskFill} stroke="none" />
        <line x1={20} y1={0} x2={20} y2={18} />
        <line x1={20} y1={42} x2={closed ? 16 : 8} y2={18} strokeWidth="1.5" />
        <circle cx={10} cy={26} r={3.5} fill={maskFill} />
        <line x1={20} y1={42} x2={20} y2={60} />
        <line x1={40} y1={0} x2={40} y2={18} /><polyline points="40,18 50,18 50,22" strokeWidth="1.5" />
        <line x1={40} y1={42} x2={closed ? 55 : 48.5} y2={closed ? 20 : 13} strokeWidth="1.5" />
        <line x1={40} y1={42} x2={40} y2={60} />
      </svg>
    );
  }

  // 6. Contactos Unipolares IEC 60617: NA (izquierda, abierto) y NC (derecha, puente horizontal + cuchilla cruzada)
  const isNC =
    cat === 'pushbutton_nc' || cat === 'emergency_stop' || symId === 'aux-contact-nc' ||
    symId === 'timer-contact-nc' || symId === 'thermal-contact-nc' || comp.state['type'] === 'NC';

  const isPushbutton = cat.startsWith('pushbutton');
  const isEmergency = cat === 'emergency_stop';
  const isSelector = cat === 'selector_switch' || symId === 'selector-switch';
  const isThermalContact = symId === 'thermal-contact-nc' || symId === 'thermal-contact-no' || cat === 'thermal_relay';
  const isTimerContact = symId === 'timer-contact-no' || symId === 'timer-contact-nc';

  const bladeTopX = isNC ? (closed ? 40 : 47) : closed ? 26 : 16;
  const bladeTopY = isNC ? (closed ? 13 : 20) : 18;
  const linkEndX = isNC ? (closed ? 35 : 38.5) : closed ? 28 : 23;

  return (
    <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke="currentColor" strokeWidth="1.3" fill="none">
      <rect x={12} y={18} width={38} height={24} fill={maskFill} stroke="none" />
      <line x1={30} y1={0} x2={30} y2={18} />
      {isNC ? (
        <polyline points="30,18 42,18 42,22.5" strokeWidth="1.5" />
      ) : (
        <circle cx={30} cy={18} r={1.3} fill="currentColor" />
      )}
      {!isNC && closed && <line x1={26} y1={18} x2={30} y2={18} />}
      <line x1={30} y1={42} x2={bladeTopX} y2={bladeTopY} strokeWidth="1.6" />
      <circle cx={30} cy={42} r={1.5} fill="currentColor" />
      <line x1={30} y1={42} x2={30} y2={60} />
      {isNC && (
        <text x={44} y={39} className={`text-[6.5px] font-mono font-bold ${paperWhite ? 'fill-red-700' : 'fill-red-400'}`} stroke="none">
          NC
        </text>
      )}

      {isPushbutton && <g><line x1={10} y1={30} x2={linkEndX} y2={30} strokeDasharray="2 2" strokeWidth="1.2" /><polyline points="14,22 10,22 10,38 14,38" /></g>}
      {isEmergency && <g><polyline points={`11,30 16,30 18,26 20,30 ${linkEndX},30`} strokeDasharray="2 1" strokeWidth="1.2" /><path d="M 11 21 A 9 9 0 0 0 11 39 Z" fill="#fca5a5" stroke="#b91c1c" /></g>}
      {isSelector && <g><polyline points={`10,30 16,30 18,26 20,30 ${linkEndX},30`} strokeDasharray="2 2" strokeWidth="1.2" /><line x1={10} y1={22} x2={10} y2={38} /><line x1={6} y1={22} x2={10} y2={22} /><line x1={10} y1={38} x2={14} y2={38} /></g>}
      {isThermalContact && <g><line x1={15} y1={30} x2={linkEndX} y2={30} strokeDasharray="2 2" strokeWidth="1.2" /><polyline points="8,23 8,27 15,27 15,33 8,33 8,37" /></g>}
      {isTimerContact && <g><line x1={13} y1={28.5} x2={linkEndX} y2={28.5} strokeDasharray="2 2" strokeWidth="1.1" /><line x1={13} y1={31.5} x2={linkEndX} y2={31.5} strokeDasharray="2 2" strokeWidth="1.1" /><path d="M 16 23 A 7 7 0 0 0 16 37" /></g>}
    </svg>
  );
};
