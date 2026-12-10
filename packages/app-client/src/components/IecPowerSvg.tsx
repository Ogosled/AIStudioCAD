import React from 'react';
import type { Component } from '@cad/shared-schemas';
import type { MotorStatus } from '@cad/simulation-engine';
import { IecUnifilarAndSensorsSvg, UNIFILAR_AND_SENSOR_IDS } from './IecUnifilarAndSensorsSvg';

export interface IecPowerSvgProps {
  comp: Component;
  closed: boolean;
  tripped: boolean;
  motorStatus?: MotorStatus;
  paperWhite?: boolean;
}

export const IecPowerSvg: React.FC<IecPowerSvgProps> = ({ comp, closed, tripped, motorStatus, paperWhite = true }) => {
  const cat = comp.category;
  const symId = comp.symbolId || '';
  const stroke = tripped ? '#dc2626' : 'currentColor';
  const maskFill = paperWhite ? '#ffffff' : '#020617';

  if (UNIFILAR_AND_SENSOR_IDS.has(symId)) {
    return <IecUnifilarAndSensorsSvg comp={comp} closed={closed} tripped={tripped} energized={Boolean(comp.state['energized'])} motorStatus={motorStatus} paperWhite={paperWhite} />;
  }
  if (symId === 'power-line-l') {
    return (
      <svg width={60} height={40} viewBox="0 0 60 40" className="overflow-visible" stroke="#b91c1c" strokeWidth="1.5" fill="none">
        <line x1={10} y1={10} x2={50} y2={10} /><circle cx={30} cy={10} r={2.5} fill="#b91c1c" /><line x1={30} y1={10} x2={30} y2={40} />
        <text x={30} y={6} textAnchor="middle" className="text-[9px] font-mono font-bold fill-red-700" stroke="none">L1 (230V~)</text>
      </svg>
    );
  }
  if (symId === 'power-line-n') {
    return (
      <svg width={60} height={40} viewBox="0 0 60 40" className="overflow-visible" stroke="#0284c7" strokeWidth="1.5" fill="none">
        <line x1={30} y1={0} x2={30} y2={26} /><circle cx={30} cy={26} r={2.5} fill="#0284c7" /><line x1={10} y1={26} x2={50} y2={26} />
        <text x={30} y={37} textAnchor="middle" className="text-[9px] font-mono font-bold fill-sky-700" stroke="none">N (Neutro)</text>
      </svg>
    );
  }
  if (cat === 'power_source_ac' || symId === 'power-source-3ph') {
    const cols = ['#b91c1c', '#ca8a04', '#7e22ce', '#0284c7', '#16a34a'];
    const names = ['L1', 'L2', 'L3', 'N', 'PE'];
    return (
      <svg width={100} height={60} viewBox="0 0 100 60" className="overflow-visible">
        {[20, 40, 60, 80, 100].map((x, i) => (
          <g key={x} stroke={cols[i]} strokeWidth="1.3" fill="none">
            <circle cx={x} cy={4} r="2.4" fill={maskFill} />
            <line x1={x} y1={6.4} x2={x} y2={60} strokeDasharray={i === 4 ? '3 2' : undefined} />
            <text x={x} y={-4} textAnchor="middle" className="text-[9px] font-mono font-bold" fill={cols[i]} stroke="none">{names[i]}</text>
          </g>
        ))}
      </svg>
    );
  }
  if (cat === 'control_transformer' || symId === 'transformer-1ph') {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={14} y={16} width={32} height={28} fill={maskFill} stroke="none" />
        <line x1={20} y1={0} x2={20} y2={20} /><line x1={40} y1={0} x2={40} y2={20} />
        <path d="M 20 20 A 5 5 0 0 0 30 20 A 5 5 0 0 0 40 20" />
        <line x1={16} y1={28} x2={44} y2={28} strokeWidth="2.2" /><line x1={16} y1={32} x2={44} y2={32} strokeWidth="2.2" />
        <path d="M 20 40 A 5 5 0 0 1 30 40 A 5 5 0 0 1 40 40" />
        <line x1={20} y1={40} x2={20} y2={60} /><line x1={40} y1={40} x2={40} y2={60} />
      </svg>
    );
  }
  if (symId === 'rectifier-bridge') {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <line x1={20} y1={0} x2={20} y2={22} /><line x1={40} y1={0} x2={40} y2={22} />
        <polygon points="30,12 48,30 30,48 12,30" fill={maskFill} />
        <polygon points="26,25 34,25 30,33" fill="currentColor" /><line x1={25} y1={34} x2={35} y2={34} />
        <line x1={20} y1={38} x2={20} y2={60} /><line x1={40} y1={38} x2={40} y2={60} />
        <text x={14} y={54} className="text-[8px] font-mono fill-current" stroke="none">+</text>
        <text x={43} y={54} className="text-[8px] font-mono fill-current" stroke="none">-</text>
      </svg>
    );
  }
  if (cat === 'power_source_dc' || cat === 'power_supply_dc') {
    return (
      <svg width={60} height={60} viewBox="0 0 60 60" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <line x1={20} y1={0} x2={20} y2={14} /><line x1={40} y1={0} x2={40} y2={14} />
        <rect x={12} y={14} width={36} height={32} fill={maskFill} /><line x1={12} y1={46} x2={48} y2={14} />
        <text x={17} y={27} className="text-[10px] font-mono fill-current" stroke="none">~</text>
        <text x={35} y={42} className="text-[10px] font-mono fill-current" stroke="none">=</text>
        <line x1={20} y1={46} x2={20} y2={60} stroke="#dc2626" /><line x1={40} y1={46} x2={40} y2={60} stroke="#2563eb" />
      </svg>
    );
  }
  if (cat === 'fuse_holder' || symId.startsWith('fuse-')) {
    const poles = symId === 'fuse-1p' ? [20] : symId === 'fuse-2p' ? [20, 40] : symId === 'fuse-4p' ? [20, 40, 60, 80] : [20, 40, 60];
    const h = symId === 'fuse-1p' ? 60 : 80;
    const w = poles.length * 20 + 20;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        {poles.map((x) => <g key={x}><rect x={x - 5} y={h / 2 - 14} width={10} height={28} fill={maskFill} /><line x1={x} y1={0} x2={x} y2={h} /></g>)}
        {poles.length > 1 && <line x1={15} y1={h / 2} x2={poles[poles.length - 1] + 5} y2={h / 2} strokeDasharray="2 2" strokeWidth="1.1" />}
      </svg>
    );
  }
  if (cat === 'motor_breaker_qm' || cat === 'breaker' || cat.startsWith('mcb_') || cat.startsWith('rcd_')) {
    const poles = cat === 'mcb_1p' ? [20] : cat === 'mcb_2p' || cat === 'rcd_2p' ? [20, 40] : cat === 'mcb_4p' || cat === 'rcd_4p' ? [20, 40, 60, 80] : [20, 40, 60];
    const w = poles.length * 20 + 20;
    return (
      <svg width={w} height={80} viewBox={`0 0 ${w} 80`} className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={6} y={15} width={w - 12} height={24} fill={maskFill} stroke="none" />
        {poles.map((x) => (
          <g key={x}>
            <line x1={x} y1={0} x2={x} y2={16} /><line x1={x - 2.5} y1={13.5} x2={x + 2.5} y2={18.5} /><line x1={x + 2.5} y1={13.5} x2={x - 2.5} y2={18.5} />
            <line x1={x} y1={38} x2={closed ? x - 6 : x - 12} y2={17} strokeWidth="1.5" />
            {closed && <line x1={x - 6} y1={17} x2={x} y2={16} />}
            <circle cx={x} cy={38} r={1.4} fill="currentColor" /><line x1={x} y1={38} x2={x} y2={42} />
            <rect x={x - 9} y={42} width={18} height={22} fill={maskFill} /><line x1={x - 9} y1={53} x2={x + 9} y2={53} strokeWidth="1" />
            <polyline points={`${x},42 ${x},45 ${x - 4},45 ${x - 4},50 ${x},50 ${x},53`} strokeWidth="1.2" />
            <text x={x} y={62} textAnchor="middle" className="text-[6px] font-mono font-bold fill-current" stroke="none">{cat.startsWith('rcd_') ? 'IΔ' : 'I>'}</text>
            <line x1={x} y1={64} x2={x} y2={80} />
          </g>
        ))}
        <line x1={4} y1={27} x2={poles[poles.length - 1] - 4} y2={27} strokeDasharray="2 2" strokeWidth="1.1" />
        <polyline points="2,22 2,32 5,27" /><rect x={5} y={23} width={6} height={8} fill={maskFill} />
      </svg>
    );
  }
  if (cat === 'thermal_relay' && symId !== 'thermal-contact-nc' && symId !== 'thermal-contact-no') {
    return (
      <svg width={80} height={80} viewBox="0 0 80 80" className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={10} y={24} width={60} height={30} fill={maskFill} strokeWidth="1.3" />
        {[20, 40, 60].map((x) => <polyline key={x} points={`${x},0 ${x},31 ${x - 6},31 ${x - 6},45 ${x},45 ${x},80`} />)}
        <line x1={3} y1={39} x2={10} y2={39} strokeDasharray="2 2" /><line x1={3} y1={33} x2={3} y2={45} />
      </svg>
    );
  }
  if (cat.includes('contactor')) {
    const poles = symId === 'contactor-1p' ? [20] : symId === 'contactor-2p' ? [20, 40] : symId === 'contactor-4p' ? [20, 40, 60, 80] : [20, 40, 60];
    const w = poles.length * 20 + 20;
    return (
      <svg width={w} height={80} viewBox={`0 0 ${w} 80`} className="overflow-visible" stroke={stroke} strokeWidth="1.3" fill="none">
        <rect x={6} y={20} width={w - 14} height={32} fill={maskFill} stroke="none" />
        {poles.map((x) => (
          <g key={x}>
            <line x1={x} y1={0} x2={x} y2={22} /><path d={`M ${x - 2.5} 22 A 2.5 2.5 0 0 1 ${x + 2.5} 22`} />
            <line x1={x} y1={52} x2={closed ? x - 6 : x - 13} y2={23} strokeWidth="1.5" />
            {closed && <line x1={x - 6} y1={23} x2={x} y2={22} />}
            <circle cx={x} cy={52} r={1.4} fill="currentColor" /><line x1={x} y1={52} x2={x} y2={80} />
          </g>
        ))}
        {poles.length > 1 && <line x1={12} y1={37} x2={poles[poles.length - 1] - 6} y2={37} strokeDasharray="2 2" strokeWidth="1.1" />}
      </svg>
    );
  }
  const isRunning = motorStatus && motorStatus.rotation !== 'STOPPED';
  const mStroke = 'currentColor';
  const mFill = isRunning ? '#e5e7eb' : maskFill;
  if (cat === 'motor_1ph') {
    return (
      <svg width={100} height={80} viewBox="0 0 100 80" className="overflow-visible" stroke={mStroke} strokeWidth="1.3" fill="none">
        <line x1={20} y1={0} x2={20} y2={30} /><line x1={40} y1={0} x2={40} y2={30} /><circle cx={30} cy={48} r={20} fill={mFill} />
        <text x={30} y={46} textAnchor="middle" className="text-[11px] font-serif font-bold fill-current" stroke="none">M</text><text x={30} y={58} textAnchor="middle" className="text-[9px] font-mono fill-current" stroke="none">1~</text>
        <line x1={60} y1={0} x2={60} y2={24} /><line x1={53} y1={24} x2={67} y2={24} strokeWidth="2" /><line x1={53} y1={30} x2={67} y2={30} strokeWidth="2" /><line x1={60} y1={30} x2={60} y2={48} /><line x1={50} y1={48} x2={60} y2={48} />
        <line x1={80} y1={0} x2={80} y2={80} strokeDasharray="3 2" stroke="#16a34a" />
      </svg>
    );
  }
  if (cat.startsWith('motor_dc')) {
    return (
      <svg width={100} height={80} viewBox="0 0 100 80" className="overflow-visible" stroke={mStroke} strokeWidth="1.3" fill="none">
        <line x1={20} y1={0} x2={20} y2={26} /><line x1={40} y1={0} x2={40} y2={26} /><rect x={26} y={22} width={8} height={5} fill="currentColor" /><circle cx={30} cy={46} r={19} fill={mFill} /><rect x={26} y={65} width={8} height={5} fill="currentColor" />
        <text x={30} y={44} textAnchor="middle" className="text-[11px] font-serif font-bold fill-current" stroke="none">M</text><text x={30} y={55} textAnchor="middle" className="text-[10px] font-mono fill-current" stroke="none">=</text>
        <path d="M 60 0 L 60 35 A 5 5 0 0 1 70 35 A 5 5 0 0 1 80 35 L 80 0" />
      </svg>
    );
  }
  const has6Pins = symId === 'motor-3ph-6t' || (comp.pins && comp.pins.some((p) => p.id === 'U2'));
  return (
    <svg width={80} height={80} viewBox="0 0 80 80" className="overflow-visible" stroke={mStroke} strokeWidth="1.3" fill="none">
      <line x1={20} y1={0} x2={20} y2={26} /><line x1={40} y1={0} x2={40} y2={22} /><line x1={60} y1={0} x2={60} y2={26} /><circle cx={40} cy={43} r={21} fill={mFill} />
      <text x={40} y={41} textAnchor="middle" className="text-[11px] font-serif font-bold fill-current" stroke="none">M</text><text x={40} y={53} textAnchor="middle" className="text-[9px] font-mono fill-current" stroke="none">3 ~</text>
      <polyline points="61,43 72,43 72,40 80,40" strokeDasharray="2 2" /><line x1={70} y1={48} x2={78} y2={48} /><line x1={72} y1={51} x2={76} y2={51} />
      {has6Pins && <g><line x1={20} y1={60} x2={20} y2={80} /><line x1={40} y1={64} x2={40} y2={80} /><line x1={60} y1={60} x2={60} y2={80} /></g>}
    </svg>
  );
};
