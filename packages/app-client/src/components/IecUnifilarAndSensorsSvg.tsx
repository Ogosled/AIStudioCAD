import React from 'react';
import type { Component } from '@cad/shared-schemas';
import type { MotorStatus } from '@cad/simulation-engine';

export interface IecUnifilarAndSensorsSvgProps {
  comp: Component;
  closed: boolean;
  tripped: boolean;
  energized: boolean;
  motorStatus?: MotorStatus;
  paperWhite?: boolean;
}

export const UNIFILAR_AND_SENSOR_IDS = new Set([
  'unifilar-source-3ph', 'unifilar-breaker-1p', 'unifilar-breaker-3p',
  'unifilar-contactor-3p', 'unifilar-thermal-3p', 'unifilar-transformer', 'unifilar-motor-3ph',
  'solid-state-relay', 'surge-arrester', 'phase-failure-relay',
  'sensor-inductive', 'sensor-capacitive', 'sensor-photoelectric',
  'sensor-pressure', 'sensor-thermostat', 'sensor-level',
  'current-transformer-ti', 'selector-ammeter', 'selector-voltmeter',
  'meter-ammeter', 'meter-voltmeter', 'meter-freq', 'meter-cosphi',
]);

const ThreeSlashes: React.FC<{ x: number; y: number; count?: 1 | 3 }> = ({ x, y, count = 3 }) => (
  <g strokeWidth="1.4">
    {count === 1 ? (
      <line x1={x - 5} y1={y + 4} x2={x + 5} y2={y - 4} />
    ) : (
      <>
        <line x1={x - 5} y1={y} x2={x + 5} y2={y - 6} />
        <line x1={x - 5} y1={y + 4} x2={x + 5} y2={y - 2} />
        <line x1={x - 5} y1={y + 8} x2={x + 5} y2={y + 2} />
      </>
    )}
  </g>
);

export const IecUnifilarAndSensorsSvg: React.FC<IecUnifilarAndSensorsSvgProps> = ({
  comp, closed, tripped, energized, motorStatus, paperWhite = true,
}) => {
  const symId = comp.symbolId || '';
  const maskFill = paperWhite ? '#ffffff' : '#020617';
  const stroke = tripped ? '#dc2626' : 'currentColor';

  if (symId === 'unifilar-source-3ph') {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke="#b91c1c" strokeWidth="1.8" fill="none">
        <line x1={8} y1={12} x2={52} y2={12} strokeWidth="2.4" /><circle cx={30} cy={12} r={2.6} fill="#b91c1c" /><line x1={30} y1={12} x2={30} y2={60} />
        <ThreeSlashes x={30} y={32} count={3} />
        <text x={30} y={8} textAnchor="middle" className="text-[8px] font-mono font-bold fill-red-700" stroke="none">3/N/PE~400V</text>
      </svg>
    );
  }
  if (symId === 'unifilar-breaker-1p' || symId === 'unifilar-breaker-3p') {
    const is3P = symId === 'unifilar-breaker-3p';
    return (
      <svg width={60} height={80} viewBox="0 0 60 80" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={14} y={18} width={32} height={44} fill={maskFill} stroke="none" />
        <line x1={30} y1={0} x2={30} y2={22} /><ThreeSlashes x={30} y={9} count={is3P ? 3 : 1} />
        <line x1={27.5} y1={19.5} x2={32.5} y2={24.5} /><line x1={32.5} y1={19.5} x2={27.5} y2={24.5} />
        <line x1={30} y1={42} x2={closed ? 24 : 17} y2={22} strokeWidth="1.8" />
        {closed && <line x1={24} y1={22} x2={30} y2={22} />}
        <circle cx={30} cy={42} r={1.5} fill="currentColor" /><rect x={21} y={45} width={18} height={20} fill={maskFill} /><line x1={21} y1={55} x2={39} y2={55} strokeWidth="1" />
        <polyline points="30,45 30,48 26,48 26,52 30,52 30,55" strokeWidth="1.2" />
        <text x={30} y={63} textAnchor="middle" className="text-[6px] font-mono font-bold fill-current" stroke="none">I&gt;</text><line x1={30} y1={65} x2={30} y2={80} />
      </svg>
    );
  }
  if (symId === 'unifilar-contactor-3p') {
    return (
      <svg width={60} height={80} viewBox="0 0 60 80" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={14} y={22} width={32} height={32} fill={maskFill} stroke="none" />
        <line x1={30} y1={0} x2={30} y2={24} /><ThreeSlashes x={30} y={10} count={3} /><path d="M 27.5 24 A 2.5 2.5 0 0 1 32.5 24" />
        <line x1={30} y1={52} x2={closed ? 24 : 17} y2={24} strokeWidth="1.8" />
        {closed && <line x1={24} y1={24} x2={30} y2={24} />}
        <circle cx={30} cy={52} r={1.5} fill="currentColor" /><line x1={30} y1={52} x2={30} y2={80} />
      </svg>
    );
  }
  if (symId === 'unifilar-thermal-3p') {
    return (
      <svg width={60} height={80} viewBox="0 0 60 80" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={16} y={24} width={28} height={32} fill={maskFill} strokeWidth="1.3" />
        <line x1={30} y1={0} x2={30} y2={24} /><ThreeSlashes x={30} y={10} count={3} />
        <polyline points="30,24 30,32 23,32 23,46 30,46 30,80" />
      </svg>
    );
  }
  if (symId === 'unifilar-transformer') {
    return (
      <svg width={60} height={80} viewBox="0 0 60 80" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <line x1={30} y1={0} x2={30} y2={18} /><ThreeSlashes x={30} y={8} count={3} />
        <circle cx={30} cy={31} r={13} fill={maskFill} /><circle cx={30} cy={49} r={13} fill="none" />
        <line x1={30} y1={62} x2={30} y2={80} /><ThreeSlashes x={30} y={70} count={3} />
      </svg>
    );
  }
  if (symId === 'unifilar-motor-3ph') {
    const isRun = motorStatus && motorStatus.rotation !== 'STOPPED';
    return (
      <svg width={60} height={80} viewBox="0 0 60 80" className="overflow-visible" stroke='currentColor' strokeWidth="1.3" fill="none">
        <line x1={30} y1={0} x2={30} y2={28} /><ThreeSlashes x={30} y={12} count={3} />
        <circle cx={30} cy={49} r={21} fill={isRun ? '#e5e7eb' : maskFill} />
        <text x={30} y={47} textAnchor="middle" className="text-[11px] font-serif font-bold fill-current" stroke="none">M</text>
        <text x={30} y={59} textAnchor="middle" className="text-[9px] font-mono fill-current" stroke="none">3 ~</text>
        <polyline points="51,49 60,49 60,50" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (symId === 'solid-state-relay') {
    return (
      <svg width={80} height={80} viewBox="0 0 80 80" className="overflow-visible" stroke={stroke} strokeWidth="1.5" fill="none">
        <rect x={8} y={20} width={64} height={40} fill={maskFill} />
        {[20, 40, 60].map((x) => (
          <g key={x}><line x1={x} y1={0} x2={x} y2={80} /><polygon points={`${x - 5},34 ${x + 5},34 ${x},44`} fill="currentColor" /><line x1={x - 5} y1={45} x2={x + 5} y2={45} /></g>
        ))}
        <text x={40} y={30} textAnchor="middle" className="text-[7px] font-mono font-bold fill-current" stroke="none">SSR</text>
      </svg>
    );
  }
  if (symId === 'surge-arrester') {
    return (
      <svg width={80} height={70} viewBox="0 0 80 70" className="overflow-visible" stroke={stroke} strokeWidth="1.5" fill="none">
        <rect x={10} y={18} width={60} height={30} fill={maskFill} />
        {[20, 40, 60].map((x) => (
          <g key={x}>
            <line x1={x} y1={0} x2={x} y2={26} /><polygon points={`${x - 3},26 ${x + 3},26 ${x},33`} fill="currentColor" />
            <polygon points={`${x - 3},40 ${x + 3},40 ${x},34`} fill="currentColor" /><line x1={x} y1={40} x2={x} y2={56} />
          </g>
        ))}
        <line x1={20} y1={56} x2={60} y2={56} stroke="#16a34a" /><line x1={40} y1={56} x2={40} y2={70} stroke="#16a34a" />
      </svg>
    );
  }
  if (symId === 'phase-failure-relay') {
    return (
      <svg width={80} height={60} viewBox="0 0 80 60" className="overflow-visible" stroke={stroke} strokeWidth="1.5" fill="none">
        {[20, 40, 60].map((x) => <line key={x} x1={x} y1={0} x2={x} y2={16} />)}
        <rect x={10} y={16} width={60} height={28} fill={maskFill} />
        <text x={40} y={29} textAnchor="middle" className="text-[8px] font-mono font-bold fill-current" stroke="none">3~ L1-L2-L3</text>
        <text x={40} y={39} textAnchor="middle" className="text-[7px] font-mono fill-amber-600" stroke="none">&lt;U&gt; Asim.</text>
        <line x1={30} y1={44} x2={30} y2={60} /><line x1={50} y1={44} x2={50} y2={60} />
      </svg>
    );
  }
  if (symId === 'current-transformer-ti') {
    return (
      <svg width={80} height={60} viewBox="0 0 80 60" className="overflow-visible" stroke={stroke} strokeWidth="1.4" fill="none">
        <line x1={20} y1={0} x2={20} y2={60} strokeWidth="2.2" />
        <circle cx={26} cy={30} r={11} fill={maskFill} />
        <line x1={37} y1={20} x2={60} y2={20} />
        <line x1={37} y1={40} x2={60} y2={40} />
        <circle cx={20} cy={30} r={2} fill="currentColor" />
        <text x={49} y={16} textAnchor="middle" className="text-[7px] font-mono font-bold fill-current" stroke="none">TI /5A</text>
      </svg>
    );
  }
  if (symId === 'selector-ammeter' || symId === 'selector-voltmeter') {
    const isAmp = symId === 'selector-ammeter';
    const posLbl = isAmp ? String(comp.state['ammeterPhase'] || 'L1') : String(comp.state['voltmeterMode'] || 'L1-L2');
    return (
      <svg width={80} height={60} viewBox="0 0 80 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        {[10, 30, 50, 70].map((x) => <line key={x} x1={x} y1={0} x2={x} y2={16} />)}
        <rect x={6} y={16} width={68} height={28} rx={2} fill={maskFill} />
        <line x1={22} y1={30} x2={46} y2={30} strokeDasharray="2 2" />
        <circle cx={58} cy={30} r={7} />
        <line x1={58} y1={30} x2={63} y2={25} strokeWidth="1.5" />
        <text x={28} y={28} textAnchor="middle" className="text-[7px] font-mono font-bold fill-current" stroke="none">{isAmp ? 'SEL. A' : 'SEL. V'}</text>
        <text x={28} y={39} textAnchor="middle" className="text-[7px] font-mono fill-amber-600 font-bold" stroke="none">{posLbl}</text>
        <line x1={30} y1={44} x2={30} y2={60} /><line x1={50} y1={44} x2={50} y2={60} />
      </svg>
    );
  }
  if (symId === 'meter-ammeter' || symId === 'meter-voltmeter' || symId === 'meter-freq' || symId === 'meter-cosphi') {
    const unit = symId === 'meter-ammeter' ? 'A' : symId === 'meter-voltmeter' ? 'V' : symId === 'meter-freq' ? 'Hz' : 'cosφ';
    const isCos = symId === 'meter-cosphi';
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.4" fill="none">
        {isCos ? (
          <>
            <line x1={10} y1={0} x2={10} y2={18} /><line x1={30} y1={0} x2={30} y2={14} /><line x1={50} y1={0} x2={50} y2={18} />
            <line x1={50} y1={42} x2={50} y2={60} />
          </>
        ) : (
          <>
            <line x1={30} y1={0} x2={30} y2={14} /><line x1={30} y1={46} x2={30} y2={60} />
          </>
        )}
        <circle cx={30} cy={30} r={16} fill={maskFill} />
        <path d="M 19 31 A 11 11 0 0 1 41 31" strokeWidth="0.9" />
        <line x1={30} y1={35} x2={37} y2={23} stroke="#dc2626" strokeWidth="1.3" />
        <text x={30} y={40} textAnchor="middle" className="text-[9px] font-mono font-bold fill-current" stroke="none">{unit}</text>
      </svg>
    );
  }
  const isProximity = symId === 'sensor-inductive' || symId === 'sensor-capacitive' || symId === 'sensor-photoelectric';
  const sensorNc = comp.state['type'] === 'NC';
  const sensorOn = Boolean(comp.state['actuated'] === true || comp.state['pressed'] === true || (!sensorNc && closed));
  if (isProximity) {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke='currentColor' strokeWidth="1.3" fill="none">
        <rect x={10} y={16} width={40} height={28} fill={maskFill} stroke="none" />
        <line x1={30} y1={0} x2={30} y2={16} /><line x1={30} y1={44} x2={30} y2={60} />
        <polygon points="30,12 48,30 30,48 12,30" fill={sensorOn ? '#bbf7d0' : maskFill} />
        <line x1={25} y1={17} x2={35} y2={17} /><line x1={25} y1={20} x2={35} y2={20} />
        {symId === 'sensor-inductive' && <path d="M 19 32 A 3 3 0 0 1 25 32 A 3 3 0 0 1 31 32" />}
        {symId === 'sensor-capacitive' && <g><line x1={22} y1={27} x2={22} y2={35} /><line x1={26} y1={27} x2={26} y2={35} /></g>}
        {symId === 'sensor-photoelectric' && <g><line x1={18} y1={28} x2={26} y2={28} /><line x1={18} y1={33} x2={26} y2={33} /><polyline points="24,26 26,28 24,30" /></g>}
        <line x1={35} y1={24} x2={35} y2={28} /><line x1={35} y1={36} x2={closed ? 34 : 30} y2={28} /><line x1={35} y1={36} x2={35} y2={40} />
        {sensorNc && <text x={48} y={18} className="text-[6.5px] font-mono font-bold fill-red-600" stroke="none">NC</text>}
        <circle cx={14} cy={14} r={2.5} fill={sensorOn ? '#16a34a' : '#94a3b8'} stroke="none" />
      </svg>
    );
  }
  const badge = symId === 'sensor-pressure' ? 'P>' : symId === 'sensor-thermostat' ? 'θ>' : '≈';
  return (
    <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke='currentColor' strokeWidth="1.3" fill="none">
      <rect x={8} y={18} width={38} height={24} fill={maskFill} stroke="none" />
      <line x1={30} y1={0} x2={30} y2={18} /><circle cx={30} cy={18} r={1.3} fill="currentColor" />
      {closed && <line x1={25} y1={18} x2={30} y2={18} />}
      <line x1={30} y1={42} x2={closed ? 25 : 15} y2={18.5} strokeWidth="1.8" />
      <circle cx={30} cy={42} r={1.5} fill="currentColor" /><line x1={30} y1={42} x2={30} y2={60} />
      <line x1={16} y1={30} x2={23} y2={30} strokeDasharray="2 2" strokeWidth="1.2" />
      <rect x={3} y={22} width={13} height={16} fill={sensorOn ? '#bbf7d0' : maskFill} />
      <text x={9.5} y={33} textAnchor="middle" className="text-[7px] font-mono font-bold fill-current" stroke="none">{badge}</text>
      {sensorNc && <text x={45} y={34} className="text-[6.5px] font-mono font-bold fill-red-600" stroke="none">NC</text>}
    </svg>
  );
};
