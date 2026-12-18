import React from 'react';

export interface ScopeSeries {
  label: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
}

export interface ScopeData {
  title: string;
  xLabel: string;
  yLabel: string;
  series: ScopeSeries[];
}

interface LiveOscilloscopeProps {
  data: ScopeData;
}

export const LiveOscilloscope: React.FC<LiveOscilloscopeProps> = ({ data }) => {
  const w = 264;
  const h = 136;
  const pad = { top: 14, right: 12, bottom: 22, left: 34 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const allPts = data.series.flatMap((s) => s.points);
  if (allPts.length < 2) {
    return (
      <div className="w-[264px] h-[136px] flex items-center justify-center rounded-xl bg-white/95 dark:bg-[#141416]/95 border border-[#E5E5EA] dark:border-[#2C2C2E] text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
        Recolectando señal...
      </div>
    );
  }

  let minX = Math.min(...allPts.map((p) => p.x));
  let maxX = Math.max(...allPts.map((p) => p.x));
  let minY = Math.min(...allPts.map((p) => p.y));
  let maxY = Math.max(...allPts.map((p) => p.y));

  if (Math.abs(maxX - minX) < 1e-4) {
    minX -= 0.5;
    maxX += 0.5;
  }
  if (Math.abs(maxY - minY) < 1e-4) {
    minY -= 0.5;
    maxY += 0.5;
  }
  const marginY = (maxY - minY) * 0.12;
  minY -= marginY;
  maxY += marginY;

  const sx = (v: number) => pad.left + ((v - minX) / (maxX - minX)) * innerW;
  const sy = (v: number) => pad.top + innerH - ((v - minY) / (maxY - minY)) * innerH;

  return (
    <div className="rounded-2xl bg-white/95 dark:bg-[#141416]/95 border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-md p-3 w-[288px]">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
          {data.title}
        </span>
        <div className="flex items-center gap-2 text-[10px]">
          {data.series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1 text-[#6E6E73] dark:text-[#A1A1A6]">
              <span className="w-2 h-0.5 inline-block" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`Osciloscopio en vivo: ${data.title}`}
        className="w-full h-[136px] rounded-lg bg-[#F5F5F7] dark:bg-[#0D0F14]"
      >
        {[0, 0.5, 1].map((f) => {
          const yPos = pad.top + innerH * f;
          const val = maxY - (maxY - minY) * f;
          return (
            <g key={f}>
              <line
                x1={pad.left}
                y1={yPos}
                x2={w - pad.right}
                y2={yPos}
                stroke="currentColor"
                className="text-[#E5E5EA] dark:text-[#232732]"
                strokeWidth="1"
              />
              <text
                x={pad.left - 4}
                y={yPos + 3}
                textAnchor="end"
                className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[8.5px] font-mono-tabular"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        <text
          x={pad.left + innerW / 2}
          y={h - 6}
          textAnchor="middle"
          className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[8.5px]"
        >
          {data.xLabel} · {data.yLabel}
        </text>

        {data.series.map((s) => {
          if (s.points.length < 2) return null;
          const pts = s.points.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
          const last = s.points[s.points.length - 1];
          return (
            <g key={s.label}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="1.7"
                strokeDasharray={s.dashed ? '4 3' : undefined}
                points={pts}
              />
              <circle cx={sx(last.x)} cy={sy(last.y)} r="2.6" fill={s.color} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
