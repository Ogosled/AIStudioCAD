import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  compareProjectileVacuumVsDrag,
  computeRectilinearKinematics,
  computeTerminalVelocityProfile,
} from '../../physics/chapter2Math';
import { MathTex } from '../MathTex';

/* ============================================================================
 * WIDGET 2.1: Conexión diferencial e integral entre x(t), v(t) y a(t)
 * ============================================================================ */
export const KinematicsCalculusLab: React.FC = () => {
  const [v0, setV0] = useState(14);
  const [accel, setAccel] = useState(-4.0);
  const [tCursor, setTCursor] = useState(2.2);
  const tMax = 6;

  const res = useMemo(
    () => computeRectilinearKinematics({ x0: 0, v0, a: accel, tMax, tCursor }),
    [v0, accel, tCursor]
  );

  const W = 320;
  const H = 104;
  const PAD_L = 32;
  const PAD_R = 12;
  const PAD_T = 12;
  const PAD_B = 18;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const mapX = (t: number) => PAD_L + (t / tMax) * plotW;

  // x(t) curve mapping
  const xSpan = Math.max(1, res.xMax - res.xMin);
  const mapPosY = (val: number) => PAD_T + plotH - ((val - res.xMin) / xSpan) * plotH;
  const posPath = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${mapX(s.t).toFixed(1)} ${mapPosY(s.x).toFixed(1)}`)
    .join(' ');

  // Tangent segment on x(t) at tCursor
  const dtTan = 0.85;
  const t1 = Math.max(0, tCursor - dtTan);
  const t2 = Math.min(tMax, tCursor + dtTan);
  const x1 = res.cursor.x + res.cursor.v * (t1 - tCursor);
  const x2 = res.cursor.x + res.cursor.v * (t2 - tCursor);

  // v(t) curve mapping + shaded integral area [0, tCursor]
  const vSpan = Math.max(1, res.vMax - res.vMin);
  const mapVelY = (val: number) => PAD_T + plotH - ((val - res.vMin) / vSpan) * plotH;
  const vZeroY = mapVelY(0);
  const velPath = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${mapX(s.t).toFixed(1)} ${mapVelY(s.v).toFixed(1)}`)
    .join(' ');

  const areaSamples = res.samples.filter((s) => s.t <= tCursor + 1e-6);
  const areaPolygon = [
    `${mapX(0).toFixed(1)},${vZeroY.toFixed(1)}`,
    ...areaSamples.map((s) => `${mapX(s.t).toFixed(1)},${mapVelY(s.v).toFixed(1)}`),
    `${mapX(tCursor).toFixed(1)},${mapVelY(res.cursor.v).toFixed(1)}`,
    `${mapX(tCursor).toFixed(1)},${vZeroY.toFixed(1)}`,
  ].join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de cálculo cinemático"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 2.1 · Pendiente y área bajo la curva
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Relación entre <MathTex tex="x(t)" />, <MathTex tex="v(t) = dx/dt" /> y{' '}
            <MathTex tex="\Delta x = \int_0^t v\,dt'" />
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setV0(14);
              setAccel(-4);
              setTCursor(2.2);
            }}
            className="px-2.5 py-1 rounded-lg text-xs bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] cursor-pointer"
          >
            Frenado e inversión
          </button>
          <button
            type="button"
            onClick={() => {
              setV0(2);
              setAccel(3.5);
              setTCursor(3.5);
            }}
            className="px-2.5 py-1 rounded-lg text-xs bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] cursor-pointer"
          >
            Aceleración positiva
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Synchronized x(t) and v(t) SVGs */}
        <div className="md:col-span-7 space-y-3">
          {/* x(t) */}
          <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
            <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] mb-1">
              <span>Posición x(t) — la recta tangente tiene pendiente v(t)</span>
              <span className="font-mono-tabular text-[var(--accent)]">
                x({tCursor.toFixed(1)}s) = {res.cursor.x.toFixed(1)} m
              </span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
              <line x1={PAD_L} y1={mapPosY(0)} x2={W - PAD_R} y2={mapPosY(0)} stroke="currentColor" className="text-[#E5E5EA] dark:text-[#2C2C2E]" strokeWidth="1" />
              <line x1={mapX(tCursor)} y1={PAD_T} x2={mapX(tCursor)} y2={H - PAD_B} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
              <path d={posPath} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
              <line
                x1={mapX(t1)}
                y1={mapPosY(x1)}
                x2={mapX(t2)}
                y2={mapPosY(x2)}
                stroke="#D97706"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx={mapX(tCursor)} cy={mapPosY(res.cursor.x)} r="4" fill="var(--accent)" />
              <text x={PAD_L - 4} y={PAD_T + 8} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {res.xMax.toFixed(0)}
              </text>
              <text x={PAD_L - 4} y={H - PAD_B} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {res.xMin.toFixed(0)}
              </text>
            </svg>
          </div>

          {/* v(t) */}
          <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
            <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] mb-1">
              <span>Velocidad v(t) — el área sombreada equivale a Δx</span>
              <span className="font-mono-tabular text-amber-600 dark:text-amber-400">
                v({tCursor.toFixed(1)}s) = {res.cursor.v.toFixed(1)} m/s
              </span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
              <line x1={PAD_L} y1={vZeroY} x2={W - PAD_R} y2={vZeroY} stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1" />
              <polygon points={areaPolygon} fill="var(--accent)" fillOpacity="0.18" />
              <line x1={mapX(tCursor)} y1={PAD_T} x2={mapX(tCursor)} y2={H - PAD_B} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
              <path d={velPath} fill="none" stroke="#D97706" strokeWidth="2.2" />
              <circle cx={mapX(tCursor)} cy={mapVelY(res.cursor.v)} r="4" fill="#D97706" />
              <text x={PAD_L - 4} y={PAD_T + 8} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {res.vMax.toFixed(0)}
              </text>
              <text x={PAD_L - 4} y={H - PAD_B} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {res.vMin.toFixed(0)}
              </text>
              <text x={W - PAD_R} y={H - 4} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
                t = {tMax} s
              </text>
            </svg>
          </div>
        </div>

        {/* Right: Sliders & live calculus readout */}
        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-4">
          <RangeRow
            id="kin-t"
            label="Instante t"
            valueText={`${tCursor.toFixed(1)} s`}
            min={0}
            max={tMax}
            step={0.1}
            value={tCursor}
            onChange={setTCursor}
          />
          <RangeRow
            id="kin-v0"
            label="Velocidad inicial v₀"
            valueText={`${v0.toFixed(1)} m/s`}
            min={-12}
            max={20}
            step={0.5}
            value={v0}
            onChange={setV0}
          />
          <RangeRow
            id="kin-a"
            label="Aceleración a"
            valueText={`${accel.toFixed(1)} m/s²`}
            min={-10}
            max={10}
            step={0.5}
            value={accel}
            onChange={setAccel}
          />

          <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Área ∫ v dt</span>
              <span className="font-semibold text-[var(--accent)]">
                {res.displacement.toFixed(2)} m
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Inversión (v = 0)</span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {res.turningTime !== null ? `t = ${res.turningTime.toFixed(2)} s` : 'Fuera del intervalo'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 2.2: Proyectil en vacío vs. arrastre cuadrático + ángulo óptimo
 * ============================================================================ */
export const ProjectileDragCompareLab: React.FC = () => {
  const [v0, setV0] = useState(32);
  const [angleDeg, setAngleDeg] = useState(45);
  const [dragK, setDragK] = useState(0.01);

  const cmp = useMemo(
    () => compareProjectileVacuumVsDrag({ v0, angleDeg, dragK }),
    [v0, angleDeg, dragK]
  );

  const W = 380;
  const H = 200;
  const PAD_L = 32;
  const PAD_R = 14;
  const PAD_T = 16;
  const PAD_B = 22;
  const maxX = Math.max(10, cmp.vacuumRange * 1.06);
  const maxY = Math.max(5, cmp.vacuumMaxH * 1.18);

  const sx = (x: number) => PAD_L + (x / maxX) * (W - PAD_L - PAD_R);
  const sy = (y: number) => H - PAD_B - (y / maxY) * (H - PAD_T - PAD_B);

  const vacPath = cmp.vacuumPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(' ');
  const dragPath = cmp.dragPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Comparador interactivo de tiro parabólico ideal y con arrastre"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 2.2 · Vacío (punteada) frente a aire (continua)
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Asimetría balística y desplazamiento del ángulo óptimo
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setAngleDeg(cmp.optimalAngleDeg)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ajustar a θ* = {cmp.optimalAngleDeg}°
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            {/* Ground & axes */}
            <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1.2" />
            <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="currentColor" className="text-[#E5E5EA] dark:text-[#2C2C2E]" strokeWidth="1" />

            {/* Ideal vacuum curve */}
            <path d={vacPath} fill="none" stroke="#94A3B8" strokeDasharray="5 4" strokeWidth="1.8" />
            {/* Real quadratic drag curve */}
            <path d={dragPath} fill="none" stroke="var(--accent)" strokeWidth="2.6" />

            {/* Impact markers */}
            <circle cx={sx(cmp.vacuumRange)} cy={H - PAD_B} r="3.5" fill="#94A3B8" />
            <circle cx={sx(cmp.dragRange)} cy={H - PAD_B} r="4.5" fill="var(--accent)" />

            <text x={W - PAD_R} y={H - 6} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              x máx = {maxX.toFixed(0)} m
            </text>
            <text x={PAD_L - 4} y={PAD_T + 8} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              {maxY.toFixed(0)} m
            </text>
          </svg>
        </div>

        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3.5">
          <RangeRow
            id="proj-v0"
            label="Rapidez inicial v₀"
            valueText={`${v0.toFixed(0)} m/s`}
            min={12}
            max={50}
            step={1}
            value={v0}
            onChange={setV0}
          />
          <RangeRow
            id="proj-th"
            label="Ángulo θ"
            valueText={`${angleDeg.toFixed(1)}°`}
            min={15}
            max={75}
            step={0.5}
            value={angleDeg}
            onChange={setAngleDeg}
          />
          <RangeRow
            id="proj-k"
            label="Arrastre k"
            valueText={`${dragK.toFixed(3)} m⁻¹`}
            min={0}
            max={0.03}
            step={0.002}
            value={dragK}
            onChange={setDragK}
          />

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Alcance vacío / aire</span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {cmp.vacuumRange.toFixed(1)} / <span className="text-[var(--accent)]">{cmp.dragRange.toFixed(1)} m</span>
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Pérdida de alcance</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                −{cmp.rangeLossPercent.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Posición del vértice</span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {(cmp.apexRatioX * 100).toFixed(0)}% del alcance
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 2.3: Caída con arrastre cuadrático y velocidad terminal v_T
 * ============================================================================ */
export const TerminalVelocityLab: React.FC = () => {
  const [massG, setMassG] = useState(58); // Tennis ball default
  const [radiusCm, setRadiusCm] = useState(3.35);
  const [dragCd, setDragCd] = useState(0.51);

  const prof = useMemo(
    () =>
      computeTerminalVelocityProfile({
        massKg: massG / 1000,
        radiusCm,
        dragCd,
      }),
    [massG, radiusCm, dragCd]
  );

  const W = 380;
  const H = 185;
  const PAD_L = 38;
  const PAD_R = 14;
  const PAD_T = 16;
  const PAD_B = 22;
  const tMax = prof.samples[prof.samples.length - 1]?.t ?? 10;
  const vTop = prof.terminalSpeed * 1.25;

  const sx = (t: number) => PAD_L + (t / Math.max(0.1, tMax)) * (W - PAD_L - PAD_R);
  const sy = (v: number) => H - PAD_B - (Math.min(v, vTop) / Math.max(0.1, vTop)) * (H - PAD_T - PAD_B);

  const dragPath = prof.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${sx(s.t).toFixed(1)} ${sy(s.vDrag).toFixed(1)}`)
    .join(' ');
  const vacPoints = prof.samples.filter((s) => s.vVacuum <= vTop * 1.05);
  const vacPath = vacPoints
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${sx(s.t).toFixed(1)} ${sy(s.vVacuum).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de velocidad terminal"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 2.3 · Solución exacta <MathTex tex="v(t) = v_T \tanh(t/\tau)" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Aproximación asintótica a la velocidad terminal
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Gota de lluvia', m: 0.065, r: 0.25, cd: 0.47 },
            { label: 'Pelota de tenis', m: 58, r: 3.35, cd: 0.51 },
            { label: 'Esfera de acero', m: 500, r: 2.5, cd: 0.47 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setMassG(preset.m);
                setRadiusCm(preset.r);
                setDragCd(preset.cd);
              }}
              className="px-2.5 py-1 rounded-lg text-xs bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMassG(58);
              setRadiusCm(3.35);
              setDragCd(0.51);
            }}
            aria-label="Restablecer valores"
            className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] hover:text-[var(--accent)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1.2" />
            <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="currentColor" className="text-[#E5E5EA] dark:text-[#2C2C2E]" strokeWidth="1" />

            {/* Terminal velocity asymptote */}
            <line
              x1={PAD_L}
              y1={sy(prof.terminalSpeed)}
              x2={W - PAD_R}
              y2={sy(prof.terminalSpeed)}
              stroke="#D97706"
              strokeDasharray="4 3"
              strokeWidth="1.4"
            />
            <text x={W - PAD_R - 4} y={sy(prof.terminalSpeed) - 5} textAnchor="end" fontSize="9.5" fontWeight="600" fill="#D97706">
              v<tspan dy="2" fontSize="7">T</tspan><tspan dy="-2"> = {prof.terminalSpeed.toFixed(1)} m/s</tspan>
            </text>

            {/* Ideal free fall v = g t */}
            <path d={vacPath} fill="none" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1.5" />
            {/* Exact drag curve */}
            <path d={dragPath} fill="none" stroke="var(--accent)" strokeWidth="2.5" />

            <text x={W - PAD_R} y={H - 6} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              t = {tMax.toFixed(1)} s
            </text>
            <text x={PAD_L - 4} y={PAD_T + 8} textAnchor="end" fontSize="9" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              {vTop.toFixed(0)}
            </text>
          </svg>
        </div>

        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3.5">
          <RangeRow
            id="tv-m"
            label="Masa m"
            valueText={massG < 1 ? `${(massG * 1000).toFixed(0)} mg` : `${massG.toFixed(1)} g`}
            min={5}
            max={600}
            step={5}
            value={Math.max(5, massG)}
            onChange={setMassG}
          />
          <RangeRow
            id="tv-r"
            label="Radio r"
            valueText={`${radiusCm.toFixed(2)} cm`}
            min={0.5}
            max={12}
            step={0.1}
            value={Math.max(0.5, radiusCm)}
            onChange={setRadiusCm}
          />
          <RangeRow
            id="tv-cd"
            label="Coeficiente Cd"
            valueText={dragCd.toFixed(2)}
            min={0.2}
            max={1.2}
            step={0.05}
            value={dragCd}
            onChange={setDragCd}
          />

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Velocidad terminal</span>
              <span className="font-semibold text-[var(--accent)]">
                {prof.terminalSpeed.toFixed(1)} m/s ({(prof.terminalSpeed * 3.6).toFixed(0)} km/h)
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Tiempo <MathTex tex="\tau = v_T/g" />
              </span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {prof.tauSeconds.toFixed(2)} s
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Alcanza 95% de <MathTex tex="v_T" /> en
              </span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {prof.timeTo95Percent.toFixed(2)} s
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RangeRowProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}

const RangeRow: React.FC<RangeRowProps> = ({
  id,
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between text-xs gap-2">
      <label htmlFor={id} className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium">
        {label}
      </label>
      <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
        {valueText}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 w-full"
    />
  </div>
);
