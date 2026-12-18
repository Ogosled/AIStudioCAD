import React from 'react';
import type { CalibratedKinematicsPoint, CurveFitResult } from '../../physics/tracker';

export type LabChartMode = 'yx' | 'yt' | 'vt' | 'residuals';

interface TrackerChartsProps {
  points: CalibratedKinematicsPoint[];
  fit: CurveFitResult;
  mode: LabChartMode;
}

export const TrackerCharts: React.FC<TrackerChartsProps> = ({ points, fit, mode }) => {
  const w = 360;
  const h = 180;
  const pad = { top: 14, right: 16, bottom: 28, left: 44 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const series = React.useMemo(() => {
    if (mode === 'yx') {
      return {
        xLabel: 'x (m)',
        yLabel: 'y (m)',
        data: points.map((p) => ({ x: p.x, y: p.y, errY: p.sigmaY })),
      };
    }
    if (mode === 'yt') {
      return {
        xLabel: 't (s)',
        yLabel: 'y (m)',
        data: points.map((p) => ({ x: p.t, y: p.y, errY: p.sigmaY })),
      };
    }
    if (mode === 'vt') {
      return {
        xLabel: 't (s)',
        yLabel: '|v| (m/s)',
        data: points
          .filter((p) => p.speed !== null)
          .map((p) => ({ x: p.t, y: p.speed as number, errY: p.sigmaSpeed ?? 0 })),
      };
    }
    // residuals
    return {
      xLabel: 't (s)',
      yLabel: 'y − ŷ (m)',
      data: fit.valid
        ? fit.residuals.map((r) => ({ x: r.t, y: r.residual, errY: 0 }))
        : [],
    };
  }, [points, fit, mode]);

  if (series.data.length < 2) {
    return (
      <div className="h-[180px] flex items-center justify-center rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] text-xs text-[#6E6E73] dark:text-[#A1A1A6] px-4 text-center">
        {mode === 'residuals'
          ? 'Registra al menos 3 puntos para analizar residuales del modelo.'
          : `Marca al menos 2 posiciones para graficar ${series.yLabel} vs ${series.xLabel}`}
      </div>
    );
  }

  const xs = series.data.map((d) => d.x);
  const ysHigh = series.data.map((d) => d.y + d.errY);
  const ysLow = series.data.map((d) => d.y - d.errY);
  let minX = Math.min(...xs);
  let maxX = Math.max(...xs);
  let minY = Math.min(...ysLow);
  let maxY = Math.max(...ysHigh);

  if (mode === 'residuals') {
    const absMax = Math.max(0.01, Math.abs(minY), Math.abs(maxY));
    minY = -absMax * 1.25;
    maxY = absMax * 1.25;
  }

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

  const sx = (val: number) => pad.left + ((val - minX) / (maxX - minX)) * innerW;
  const sy = (val: number) => pad.top + innerH - ((val - minY) / (maxY - minY)) * innerH;

  const polyline = series.data.map((d) => `${sx(d.x).toFixed(1)},${sy(d.y).toFixed(1)}`).join(' ');

  // Multi-model dashed curve overlay on y(t)
  let fitPath = '';
  if (mode === 'yt' && fit.valid) {
    const steps = 40;
    const coords: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = minX + ((maxX - minX) * i) / steps;
      const yPred = fit.evaluate(t);
      const clampedY = Math.max(minY, Math.min(maxY, yPred));
      coords.push(`${sx(t).toFixed(1)},${sy(clampedY).toFixed(1)}`);
    }
    fitPath = coords.join(' ');
  }

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`Gráfica ${series.yLabel} contra ${series.xLabel}`}
      className="w-full h-[180px] rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]"
    >
      {/* Subtle horizontal grid */}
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
              className="text-[#E5E5EA] dark:text-[#2C2C2E]"
              strokeWidth="1"
            />
            <text
              x={pad.left - 6}
              y={yPos + 3}
              textAnchor="end"
              className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[9px] font-mono-tabular"
            >
              {mode === 'residuals' ? val.toFixed(3) : val.toFixed(2)}
            </text>
          </g>
        );
      })}

      {/* Zero reference line for residuals */}
      {mode === 'residuals' && (
        <line
          x1={pad.left}
          y1={sy(0)}
          x2={w - pad.right}
          y2={sy(0)}
          stroke="#10B981"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
      )}

      {/* X ticks */}
      <text
        x={pad.left}
        y={h - 10}
        textAnchor="start"
        className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[9px] font-mono-tabular"
      >
        {minX.toFixed(2)}
      </text>
      <text
        x={w - pad.right}
        y={h - 10}
        textAnchor="end"
        className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[9px] font-mono-tabular"
      >
        {maxX.toFixed(2)}
      </text>
      <text
        x={pad.left + innerW / 2}
        y={h - 8}
        textAnchor="middle"
        className="fill-[#6E6E73] dark:fill-[#A1A1A6] text-[9px]"
      >
        {series.xLabel}
      </text>

      {/* Multi-model regression dashed curve */}
      {fitPath && (
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="1.7"
          strokeDasharray="4 3"
          points={fitPath}
        />
      )}

      {/* Measured polyline (or stem lines for residuals) */}
      {mode !== 'residuals' ? (
        <polyline fill="none" stroke="var(--accent)" strokeWidth="1.8" points={polyline} />
      ) : (
        series.data.map((d, idx) => (
          <line
            key={`stem-${idx}`}
            x1={sx(d.x)}
            y1={sy(0)}
            x2={sx(d.x)}
            y2={sy(d.y)}
            stroke="var(--accent)"
            strokeWidth="1.3"
            opacity="0.7"
          />
        ))
      )}

      {/* Propagated Uncertainty Error Bars */}
      {mode !== 'residuals' &&
        series.data.map((d, idx) => {
          if (d.errY <= 1e-5) return null;
          const xPos = sx(d.x);
          const yTop = Math.max(pad.top, sy(d.y + d.errY));
          const yBot = Math.min(pad.top + innerH, sy(d.y - d.errY));
          if (yBot - yTop < 2) return null;
          return (
            <g key={`err-${idx}`} stroke="#64748B" strokeWidth="1" opacity="0.75">
              <line x1={xPos} y1={yTop} x2={xPos} y2={yBot} />
              <line x1={xPos - 2.5} y1={yTop} x2={xPos + 2.5} y2={yTop} />
              <line x1={xPos - 2.5} y1={yBot} x2={xPos + 2.5} y2={yBot} />
            </g>
          );
        })}

      {/* Data markers */}
      {series.data.map((d, idx) => (
        <circle
          key={idx}
          cx={sx(d.x)}
          cy={sy(d.y)}
          r="3.2"
          fill="var(--accent)"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
};
