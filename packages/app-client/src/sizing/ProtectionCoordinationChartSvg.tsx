import React from 'react';
import type { AeaCalculationInput, AeaCalculationResult } from './aea90364Engine';

export interface ProtectionCoordinationChartSvgProps {
  input: AeaCalculationInput;
  result: AeaCalculationResult;
  isDark: boolean;
}

const W = 420;
const H = 220;
const PAD_L = 42;
const PAD_R = 16;
const PAD_T = 20;
const PAD_B = 30;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

const I_MIN = 1;
const I_MAX = 10000;
const T_MIN = 0.01;
const T_MAX = 1000;

function mapX(amps: number): number {
  const clamped = Math.max(I_MIN, Math.min(I_MAX, amps));
  const frac = (Math.log10(clamped) - Math.log10(I_MIN)) / (Math.log10(I_MAX) - Math.log10(I_MIN));
  return PAD_L + frac * PLOT_W;
}

function mapY(sec: number): number {
  const clamped = Math.max(T_MIN, Math.min(T_MAX, sec));
  const frac = (Math.log10(clamped) - Math.log10(T_MIN)) / (Math.log10(T_MAX) - Math.log10(T_MIN));
  return PAD_T + (1 - frac) * PLOT_H;
}

export const ProtectionCoordinationChartSvg: React.FC<ProtectionCoordinationChartSvgProps> = ({
  input,
  result,
  isDark,
}) => {
  const inA = Math.max(2, result.suggestedInA || 16);
  const magFactor = input.breakerCurve === 'B' ? 4 : input.breakerCurve === 'D' ? 12.5 : 7.5;
  const magAmps = inA * magFactor;

  // Curva térmica-magnética representativa IEC 60898 / 60947-2
  const curvePts: string[] = [];
  const startThermalI = inA * 1.15;
  for (let i = 0; i <= 18; i++) {
    const amps = startThermalI * Math.pow(magAmps / startThermalI, i / 18);
    const ratio = Math.max(1.04, amps / inA);
    const tripSec = Math.min(T_MAX, Math.max(0.06, 26 / (ratio * ratio - 1.05)));
    curvePts.push(`${mapX(amps).toFixed(1)},${mapY(tripSec).toFixed(1)}`);
  }
  curvePts.push(`${mapX(magAmps).toFixed(1)},${mapY(0.025).toFixed(1)}`);
  curvePts.push(`${mapX(I_MAX).toFixed(1)},${mapY(0.025).toFixed(1)}`);
  const breakerPath = `M ${curvePts.join(' L ')}`;

  // Recta adiabática límite térmico del conductor: t = (k * S / I)^2
  const k = input.material === 'Al' ? (input.insulation === 'XLPE_90' ? 94 : 76) : (input.insulation === 'XLPE_90' ? 143 : 115);
  const kS = k * Math.max(1, result.sectionMm2);
  const cableStartI = Math.max(result.izCorrectedA * 1.2, kS / Math.sqrt(T_MAX));
  const cablePts: string[] = [];
  for (let i = 0; i <= 16; i++) {
    const amps = cableStartI * Math.pow(I_MAX / cableStartI, i / 16);
    const tLim = (kS / amps) ** 2;
    if (tLim >= T_MIN && tLim <= T_MAX) {
      cablePts.push(`${mapX(amps).toFixed(1)},${mapY(tLim).toFixed(1)}`);
    }
  }
  const cablePath = cablePts.length >= 2 ? `M ${cablePts.join(' L ')}` : '';

  const ibX = mapX(Math.max(I_MIN, result.ibAmps));
  const izX = mapX(Math.max(I_MIN, result.izCorrectedA));
  const ikAmps = Math.max(10, (result.ikEndKa || 1) * 1000);
  const ikX = mapX(ikAmps);

  const axisStroke = isDark ? '#334155' : '#cbd5e1';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const labelFill = isDark ? '#94a3b8' : '#475569';

  return (
    <div className={`rounded-lg border p-2 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1 text-[10.5px]">
        <span className={`font-bold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>
          Curva Tiempo-Corriente t–I ({input.breakerCurve}{inA} vs {result.sectionMm2} mm² {input.material})
        </span>
        <span className="font-mono text-[10px] text-slate-400">
          Ib={result.ibAmps}A · Iz={result.izCorrectedA}A · Ik={result.ikEndKa}kA
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Gráfico de coordinación tiempo-corriente t-I"
        className="w-full h-auto max-h-[210px] select-none"
      >
        <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={PLOT_H} fill={isDark ? '#020617' : '#f8fafc'} stroke={axisStroke} strokeWidth={1} />

        {[1, 10, 100, 1000, 10000].map((v) => {
          const x = mapX(v);
          return (
            <g key={`x-${v}`}>
              <line x1={x} y1={PAD_T} x2={x} y2={PAD_T + PLOT_H} stroke={gridStroke} strokeWidth={0.8} />
              <text x={x} y={H - 12} textAnchor="middle" fontSize={8.5} fill={labelFill} fontFamily="monospace">
                {v >= 1000 ? `${v / 1000}k` : v}A
              </text>
            </g>
          );
        })}

        {[0.01, 0.1, 1, 10, 100, 1000].map((t) => {
          const y = mapY(t);
          return (
            <g key={`y-${t}`}>
              <line x1={PAD_L} y1={y} x2={PAD_L + PLOT_W} y2={y} stroke={gridStroke} strokeWidth={0.8} />
              <text x={PAD_L - 4} y={y + 3} textAnchor="end" fontSize={8.5} fill={labelFill} fontFamily="monospace">
                {t}s
              </text>
            </g>
          );
        })}

        {/* Ib */}
        <line x1={ibX} y1={PAD_T} x2={ibX} y2={PAD_T + PLOT_H} stroke="#10b981" strokeWidth={1.3} strokeDasharray="3 2" />
        <text x={Math.min(W - 35, ibX + 2)} y={PAD_T + 10} fontSize={8} fontWeight="bold" fill="#10b981" fontFamily="monospace">Ib</text>

        {/* Iz */}
        <line x1={izX} y1={PAD_T} x2={izX} y2={PAD_T + PLOT_H} stroke="#38bdf8" strokeWidth={1.3} strokeDasharray="4 2" />
        <text x={Math.min(W - 35, izX + 2)} y={PAD_T + 20} fontSize={8} fontWeight="bold" fill="#38bdf8" fontFamily="monospace">Iz</text>

        {/* Ik fin de línea */}
        <line x1={ikX} y1={PAD_T} x2={ikX} y2={PAD_T + PLOT_H} stroke="#f43f5e" strokeWidth={1.4} strokeDasharray="2 2" />
        <text x={Math.max(PAD_L + 4, ikX - 14)} y={PAD_T + 10} fontSize={8} fontWeight="bold" fill="#f43f5e" fontFamily="monospace">Ik</text>

        {/* Curva límite térmico cable I²t */}
        {cablePath && (
          <path d={cablePath} fill="none" stroke="#a855f7" strokeWidth={1.8} strokeDasharray="5 3" />
        )}

        {/* Curva de disparo del interruptor */}
        <path d={breakerPath} fill="none" stroke="#f59e0b" strokeWidth={2.3} strokeLinejoin="round" />

        {/* Leyenda compacta inferior */}
        <g fontSize={8} fontFamily="sans-serif" fill={labelFill}>
          <rect x={PAD_L + 6} y={PAD_T + PLOT_H - 18} width={8} height={2.5} fill="#f59e0b" />
          <text x={PAD_L + 17} y={PAD_T + PLOT_H - 14.5}>Curva {input.breakerCurve}{inA}</text>
          <rect x={PAD_L + 92} y={PAD_T + PLOT_H - 18} width={8} height={2.5} fill="#a855f7" />
          <text x={PAD_L + 103} y={PAD_T + PLOT_H - 14.5}>Límite I²t Cable</text>
          <rect x={PAD_L + 190} y={PAD_T + PLOT_H - 18} width={8} height={2.5} fill="#10b981" />
          <text x={PAD_L + 201} y={PAD_T + PLOT_H - 14.5}>Ib / Iz / Ik</text>
        </g>
      </svg>
    </div>
  );
};
