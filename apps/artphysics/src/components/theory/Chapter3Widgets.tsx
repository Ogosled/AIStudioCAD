import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  AtwoodMode,
  computeAtwoodSystem,
  computeBankedCurveDynamics,
  computeInclinedPlaneDynamics,
} from '../../physics/chapter3Math';
import { MathTex } from '../MathTex';

/* ============================================================================
 * WIDGET 3.1: Máquina de Atwood y sistemas acoplados (2.ª y 3.ª Ley)
 * ============================================================================ */
export const AtwoodMachineLab: React.FC = () => {
  const [mode, setMode] = useState<AtwoodMode>('vertical');
  const [m1, setM1] = useState(2.0);
  const [m2, setM2] = useState(3.5);
  const [muK, setMuK] = useState(0.2);

  const res = useMemo(
    () =>
      computeAtwoodSystem({
        mode,
        m1Kg: m1,
        m2Kg: m2,
        muS: Math.min(0.9, muK + 0.12),
        muK,
      }),
    [mode, m1, m2, muK]
  );

  // Scale arrow lengths visually (px)
  const maxForce = Math.max(res.weight1, res.weight2, res.tension, 10);
  const arrowLen = (f: number) => Math.max(12, Math.min(54, (f / maxForce) * 52));

  return (
    <div
      aria-label="Laboratorio interactivo de máquina de Atwood"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 3.1 · Aislamiento de cuerpos y tensión <MathTex tex="T" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Sistemas acoplados por cuerda ideal
          </h4>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Configuración de polea"
            className="inline-flex p-0.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            {(
              [
                { id: 'vertical' as const, label: 'Atwood vertical' },
                { id: 'table' as const, label: 'Mesa con roce' },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setM1(2.0);
              setM2(3.5);
              setMuK(0.2);
            }}
            aria-label="Restablecer masas"
            className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] hover:text-[var(--accent)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* SVG Free-Body Schematic */}
        <div className="md:col-span-7">
          <svg
            viewBox="0 0 360 215"
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            <defs>
              <marker id="ch3-arr-accent" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
              </marker>
              <marker id="ch3-arr-amber" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#D97706" />
              </marker>
              <marker id="ch3-arr-slate" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#64748B" />
              </marker>
            </defs>

            {mode === 'vertical' ? (
              <>
                {/* Ceiling mount + pulley */}
                <line x1="120" y1="16" x2="240" y2="16" stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="2" />
                <line x1="180" y1="16" x2="180" y2="48" stroke="currentColor" className="text-[#6E6E73]" strokeWidth="2.2" />
                <circle cx="180" cy="48" r="22" fill="none" stroke="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]" strokeWidth="2.2" />
                <circle cx="180" cy="48" r="4" fill="currentColor" className="text-[#6E6E73]" />

                {/* Cord */}
                <line x1="158" y1="48" x2="158" y2="112" stroke="currentColor" className="text-[#1D1D1F] dark:text-[#D4D4D8]" strokeWidth="1.5" />
                <line x1="202" y1="48" x2="202" y2="124" stroke="currentColor" className="text-[#1D1D1F] dark:text-[#D4D4D8]" strokeWidth="1.5" />

                {/* Mass 1 (left) */}
                <rect x="140" y="112" width="36" height="30" rx="5" fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="1.6" />
                <text x="158" y="131" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor" className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  m<tspan dy="2" fontSize="8">1</tspan>
                </text>
                {/* Force arrows on m1 */}
                <line
                  x1="128"
                  y1="127"
                  x2="128"
                  y2={127 - arrowLen(res.tension)}
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-accent)"
                />
                <text x="120" y={127 - arrowLen(res.tension) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--accent)">
                  T
                </text>
                <line
                  x1="128"
                  y1="127"
                  x2="128"
                  y2={127 + arrowLen(res.weight1)}
                  stroke="#D97706"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-amber)"
                />
                <text x="120" y={127 + arrowLen(res.weight1) - 1} textAnchor="end" fontSize="10" fontWeight="600" fill="#D97706">
                  m<tspan dy="2" fontSize="7.5">1</tspan><tspan dy="-2">g</tspan>
                </text>

                {/* Mass 2 (right) */}
                <rect x="184" y="124" width="36" height="32" rx="5" fill="#D97706" fillOpacity="0.16" stroke="#D97706" strokeWidth="1.6" />
                <text x="202" y="144" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor" className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  m<tspan dy="2" fontSize="8">2</tspan>
                </text>
                {/* Force arrows on m2 */}
                <line
                  x1="234"
                  y1="140"
                  x2="234"
                  y2={140 - arrowLen(res.tension)}
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-accent)"
                />
                <text x="242" y={140 - arrowLen(res.tension) + 4} textAnchor="start" fontSize="10" fontWeight="600" fill="var(--accent)">
                  T
                </text>
                <line
                  x1="234"
                  y1="140"
                  x2="234"
                  y2={140 + arrowLen(res.weight2)}
                  stroke="#D97706"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-amber)"
                />
                <text x="242" y={140 + arrowLen(res.weight2) - 1} textAnchor="start" fontSize="10" fontWeight="600" fill="#D97706">
                  m<tspan dy="2" fontSize="7.5">2</tspan><tspan dy="-2">g</tspan>
                </text>

                {/* Acceleration indicator */}
                {Math.abs(res.acceleration) > 0.02 && (
                  <g>
                    <line
                      x1="286"
                      y1={res.acceleration > 0 ? 96 : 144}
                      x2="286"
                      y2={res.acceleration > 0 ? 144 : 96}
                      stroke="#64748B"
                      strokeWidth="1.8"
                      strokeDasharray="3 2"
                      markerEnd="url(#ch3-arr-slate)"
                    />
                    <text x="294" y="124" fontSize="10" fontWeight="600" fill="#64748B">
                      a = {Math.abs(res.acceleration).toFixed(2)}
                    </text>
                  </g>
                )}
              </>
            ) : (
              <>
                {/* Horizontal table */}
                <rect x="24" y="94" width="212" height="14" rx="2" fill="currentColor" className="text-[#E5E5EA] dark:text-[#2C2C2E]" />
                <line x1="24" y1="94" x2="236" y2="94" stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1.5" />
                {/* Corner Pulley */}
                <circle cx="244" cy="94" r="14" fill="none" stroke="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]" strokeWidth="2" />
                <circle cx="244" cy="94" r="3" fill="currentColor" className="text-[#6E6E73]" />

                {/* Cord */}
                <line x1="146" y1="80" x2="244" y2="80" stroke="currentColor" className="text-[#1D1D1F] dark:text-[#D4D4D8]" strokeWidth="1.5" />
                <line x1="258" y1="94" x2="258" y2="140" stroke="currentColor" className="text-[#1D1D1F] dark:text-[#D4D4D8]" strokeWidth="1.5" />

                {/* Table block m1 */}
                <rect x="106" y="64" width="40" height="30" rx="5" fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="1.6" />
                <text x="126" y="83" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor" className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  m<tspan dy="2" fontSize="8">1</tspan>
                </text>
                {/* Friction left on m1 */}
                {res.frictionForce > 0.1 && (
                  <>
                    <line
                      x1="106"
                      y1="88"
                      x2={106 - arrowLen(res.frictionForce)}
                      y2="88"
                      stroke="#D97706"
                      strokeWidth="2.2"
                      markerEnd="url(#ch3-arr-amber)"
                    />
                    <text x={100 - arrowLen(res.frictionForce)} y="91" textAnchor="end" fontSize="10" fontWeight="600" fill="#D97706">
                      f
                    </text>
                  </>
                )}
                {/* Tension right on m1 */}
                <line
                  x1="146"
                  y1="72"
                  x2={146 + arrowLen(res.tension)}
                  y2="72"
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-accent)"
                />
                <text x={148 + arrowLen(res.tension)} y="68" textAnchor="start" fontSize="10" fontWeight="600" fill="var(--accent)">
                  T
                </text>

                {/* Hanging mass m2 */}
                <rect x="242" y="140" width="32" height="28" rx="5" fill="#D97706" fillOpacity="0.16" stroke="#D97706" strokeWidth="1.6" />
                <text x="258" y="158" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor" className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  m<tspan dy="2" fontSize="8">2</tspan>
                </text>
                <line
                  x1="286"
                  y1="154"
                  x2="286"
                  y2={154 - arrowLen(res.tension)}
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-accent)"
                />
                <text x="293" y={154 - arrowLen(res.tension) + 4} fontSize="10" fontWeight="600" fill="var(--accent)">
                  T
                </text>
                <line
                  x1="286"
                  y1="154"
                  x2="286"
                  y2={154 + arrowLen(res.weight2)}
                  stroke="#D97706"
                  strokeWidth="2.2"
                  markerEnd="url(#ch3-arr-amber)"
                />
                <text x="293" y={154 + arrowLen(res.weight2)} fontSize="10" fontWeight="600" fill="#D97706">
                  m<tspan dy="2" fontSize="7.5">2</tspan><tspan dy="-2">g</tspan>
                </text>
              </>
            )}
          </svg>
        </div>

        {/* Sliders & Live Readout */}
        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3.5">
          <RangeRow
            id="atw-m1"
            label={mode === 'vertical' ? 'Masa izquierda m₁' : 'Masa en mesa m₁'}
            valueText={`${m1.toFixed(1)} kg`}
            min={0.5}
            max={8.0}
            step={0.5}
            value={m1}
            onChange={setM1}
          />
          <RangeRow
            id="atw-m2"
            label={mode === 'vertical' ? 'Masa derecha m₂' : 'Masa colgante m₂'}
            valueText={`${m2.toFixed(1)} kg`}
            min={0.5}
            max={8.0}
            step={0.5}
            value={m2}
            onChange={setM2}
          />
          {mode === 'table' && (
            <RangeRow
              id="atw-muk"
              label="Roce cinético μₖ"
              valueText={muK.toFixed(2)}
              min={0}
              max={0.65}
              step={0.05}
              value={muK}
              onChange={setMuK}
            />
          )}

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Aceleración |a|</span>
              <span className="font-semibold text-[var(--accent)]">
                {Math.abs(res.acceleration).toFixed(2)} m/s²
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Tensión cuerda T</span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {res.tension.toFixed(1)} N
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Razón <MathTex tex="T / (m_2 g)" />
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {(res.tensionToWeight2Ratio * 100).toFixed(0)}%
              </span>
            </div>
            <div className="pt-1 text-[11px] font-sans text-[#6E6E73] dark:text-[#A1A1A6]">
              {res.isStatic
                ? 'Sistema en equilibrio estático (a = 0).'
                : res.acceleration > 0
                  ? 'm₂ desciende acelerando: T es menor que su peso m₂g.'
                  : 'm₁ desciende acelerando: T supera a m₂g pero es menor que m₁g.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 3.2: Plano inclinado — DCL interactivo y transición estática/cinética
 * ============================================================================ */
export const InclinedPlaneFbdLab: React.FC = () => {
  const [angleDeg, setAngleDeg] = useState(22);
  const [muS, setMuS] = useState(0.5);
  const [muK, setMuK] = useState(0.32);

  const handleMuSChange = (nextMuS: number) => {
    setMuS(nextMuS);
    if (muK > nextMuS) setMuK(Number(Math.max(0, nextMuS - 0.05).toFixed(2)));
  };

  const res = useMemo(
    () =>
      computeInclinedPlaneDynamics({
        massKg: 2.0,
        angleDeg,
        muS,
        muK,
      }),
    [angleDeg, muS, muK]
  );

  // Geometry in SVG (base at y = 185, hinge at x = 60)
  const rad = (angleDeg * Math.PI) / 180;
  const rampLen = 230;
  const x0 = 60;
  const y0 = 186;
  const xTop = x0 + rampLen * Math.cos(rad);
  const yTop = y0 - rampLen * Math.sin(rad);

  // Block center halfway up ramp, offset outward along normal
  const mid = 0.54;
  const bx = x0 + rampLen * mid * Math.cos(rad) - 16 * Math.sin(rad);
  const by = y0 - rampLen * mid * Math.sin(rad) - 16 * Math.cos(rad);

  // Unit vectors in SVG coordinates (y points DOWN!)
  // Down-slope: (-cos(rad), +sin(rad))
  // Up-slope:   (+cos(rad), -sin(rad))
  // Normal out: (-sin(rad), -cos(rad))
  const scale = 2.6;
  const mgLen = Math.min(62, res.weight * scale);
  const nLen = Math.min(62, res.normal * scale);
  const fLen = Math.min(58, res.activeFriction * scale);

  const nEndX = bx - nLen * Math.sin(rad);
  const nEndY = by - nLen * Math.cos(rad);
  const fEndX = bx + fLen * Math.cos(rad);
  const fEndY = by - fLen * Math.sin(rad);

  return (
    <div
      aria-label="Diagrama interactivo de plano inclinado y fricción"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 3.2 · Ángulo crítico{' '}
            <MathTex tex={`\\alpha_c = \\arctan(\\mu_s) = ${res.criticalAngleDeg.toFixed(1)}^\\circ`} />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Plano inclinado: transición de fricción estática a cinética
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAngleDeg(Math.min(55, Math.ceil(res.criticalAngleDeg + 2)))}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Superar ángulo crítico
          </button>
          <button
            type="button"
            onClick={() => {
              setAngleDeg(22);
              setMuS(0.5);
              setMuK(0.32);
            }}
            aria-label="Restablecer plano inclinado"
            className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] hover:text-[var(--accent)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7">
          <svg
            viewBox="0 0 360 212"
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            <defs>
              <marker id="inc-arr-n" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
              </marker>
              <marker id="inc-arr-mg" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#64748B" />
              </marker>
              <marker id="inc-arr-f" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#D97706" />
              </marker>
            </defs>

            {/* Ramp wedge */}
            <polygon
              points={`${x0},${y0} ${xTop.toFixed(1)},${y0} ${xTop.toFixed(1)},${yTop.toFixed(1)}`}
              fill="currentColor"
              className="text-[#F5F5F7] dark:text-[#1C1C1E]"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <line
              x1={x0}
              y1={y0}
              x2={xTop}
              y2={yTop}
              stroke="currentColor"
              className="text-[#6E6E73] dark:text-[#A1A1A6]"
              strokeWidth="2"
            />
            <line
              x1="36"
              y1={y0}
              x2="324"
              y2={y0}
              stroke="currentColor"
              className="text-[#A1A1A6] dark:text-[#52525B]"
              strokeWidth="1.2"
            />
            <text x={x0 + 30} y={y0 - 6} fontSize="10" fontWeight="600" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              α = {angleDeg}°
            </text>

            {/* Rotated block */}
            <g transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${-angleDeg})`}>
              <rect
                x="-22"
                y="-14"
                width="44"
                height="28"
                rx="4"
                fill="var(--accent)"
                fillOpacity="0.16"
                stroke="var(--accent)"
                strokeWidth="1.6"
              />
            </g>

            {/* Gravity vector mg (straight down) */}
            <line
              x1={bx}
              y1={by}
              x2={bx}
              y2={Math.min(204, by + mgLen)}
              stroke="#64748B"
              strokeWidth="2.2"
              markerEnd="url(#inc-arr-mg)"
            />
            <text x={bx + 6} y={Math.min(203, by + mgLen)} fontSize="10" fontWeight="600" fill="#64748B">
              mg
            </text>

            {/* Normal vector N */}
            <line
              x1={bx}
              y1={by}
              x2={nEndX}
              y2={nEndY}
              stroke="var(--accent)"
              strokeWidth="2.2"
              markerEnd="url(#inc-arr-n)"
            />
            <text x={nEndX - 8} y={nEndY + 2} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--accent)">
              N
            </text>

            {/* Friction vector f (up-slope) */}
            {fLen > 4 && (
              <>
                <line
                  x1={bx}
                  y1={by}
                  x2={fEndX}
                  y2={fEndY}
                  stroke="#D97706"
                  strokeWidth="2.2"
                  markerEnd="url(#inc-arr-f)"
                />
                <text x={fEndX + 6} y={fEndY - 2} fontSize="10" fontWeight="600" fill="#D97706">
                  {res.regime === 'sliding' ? 'f' : 'f'}
                  <tspan dy="2" fontSize="7.5">
                    {res.regime === 'sliding' ? 'k' : 's'}
                  </tspan>
                </text>
              </>
            )}

            {/* Center dot */}
            <circle cx={bx} cy={by} r="3" fill="currentColor" className="text-[#1D1D1F] dark:text-[#F5F5F7]" />

            {/* Top-left state label inside SVG */}
            <text
              x="14"
              y="22"
              fontSize="10.5"
              fontWeight="600"
              fill={res.regime === 'sliding' ? '#D97706' : 'var(--accent)'}
            >
              {res.regime === 'sliding'
                ? `Deslizando · a = ${res.acceleration.toFixed(2)} m/s²`
                : res.regime === 'imminent'
                  ? 'Deslizamiento inminente (f = μₛN)'
                  : 'Reposo estático (a = 0)'}
            </text>
          </svg>
        </div>

        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3.5">
          <RangeRow
            id="inc-angle"
            label="Ángulo α"
            valueText={`${angleDeg}°`}
            min={5}
            max={55}
            step={1}
            value={angleDeg}
            onChange={setAngleDeg}
          />
          <RangeRow
            id="inc-mus"
            label="Roce estático μₛ"
            valueText={muS.toFixed(2)}
            min={0.1}
            max={0.95}
            step={0.05}
            value={muS}
            onChange={handleMuSChange}
          />
          <RangeRow
            id="inc-muk"
            label="Roce cinético μₖ"
            valueText={muK.toFixed(2)}
            min={0.05}
            max={Math.max(0.05, muS)}
            step={0.02}
            value={muK}
            onChange={setMuK}
          />

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Componente <MathTex tex="mg\sin\alpha" />
              </span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {res.parallelGravity.toFixed(2)} N
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Fricción ({res.regime === 'sliding' ? 'cinética' : 'estática'})
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
                {res.activeFriction.toFixed(2)} N
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Límite <MathTex tex="f_{s,\max} = \mu_s N" />
              </span>
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {res.maxStaticFriction.toFixed(2)} N
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Aceleración a</span>
              <span className="font-semibold text-[var(--accent)]">
                {res.acceleration.toFixed(2)} m/s²
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 3.3: Curva peraltada con fricción estática
 * ============================================================================ */
export const BankedCurveLab: React.FC = () => {
  const [bankDeg, setBankDeg] = useState(15);
  const [muS, setMuS] = useState(0.5);
  const [speedMs, setSpeedMs] = useState(24);
  const radiusM = 100;

  const res = useMemo(
    () =>
      computeBankedCurveDynamics({
        radiusM,
        bankDeg,
        muS,
        speedMs,
      }),
    [bankDeg, muS, speedMs]
  );

  // Speed bar scaling (0..55 m/s)
  const vAxisMax = 55;
  const pct = (v: number) => Math.max(0, Math.min(100, (v / vAxisMax) * 100));

  // Cross-section SVG geometry
  const rad = (bankDeg * Math.PI) / 180;
  const cx = 180;
  const cy = 114;
  const roadHalf = 110;
  const xL = cx - roadHalf * Math.cos(rad);
  const yL = cy + roadHalf * Math.sin(rad);
  const xR = cx + roadHalf * Math.cos(rad);
  const yR = cy - roadHalf * Math.sin(rad);

  // Car center on banked road
  const carX = cx - 14 * Math.sin(rad);
  const carY = cy - 14 * Math.cos(rad);
  const nLen = 54;
  const nX = carX - nLen * Math.sin(rad);
  const nY = carY - nLen * Math.cos(rad);

  // Friction arrow direction: inward (left/down-slope) or outward (right/up-slope)
  const fMag = Math.min(46, Math.abs(res.requiredFrictionRatio) * 52);
  const fSign = res.frictionDirection === 'inward' ? -1 : 1;
  const fX = carX + fSign * fMag * Math.cos(rad);
  const fY = carY - fSign * fMag * Math.sin(rad);

  return (
    <div
      aria-label="Laboratorio interactivo de curva peraltada"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 3.3 · Radio <MathTex tex="r = 100\ \text{m}" /> · Velocidad ideal{' '}
            <MathTex tex={`v_{\\text{ideal}} = ${res.idealSpeedMs.toFixed(1)}\\ \\text{m/s}`} />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Curva peraltada e inversión de la fricción lateral
          </h4>
        </div>

        <button
          type="button"
          onClick={() => setSpeedMs(Number(res.idealSpeedMs.toFixed(2)))}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ir a velocidad ideal
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-7 space-y-3">
          <svg
            viewBox="0 0 360 190"
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]"
          >
            <defs>
              <marker id="bnk-n" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
              </marker>
              <marker id="bnk-f" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#D97706" />
              </marker>
              <marker id="bnk-g" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#64748B" />
              </marker>
            </defs>

            {/* Center of curvature hint on left */}
            <text x="14" y="22" fontSize="9.5" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">
              ← Centro de la curva
            </text>
            <text
              x="346"
              y="22"
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill={res.status === 'safe' ? 'var(--accent)' : '#DC2626'}
            >
              {res.status === 'safe'
                ? 'Trayectoria estable'
                : res.status === 'skid-out'
                  ? 'Derrapa hacia afuera'
                  : 'Desliza hacia adentro'}
            </text>

            {/* Horizontal reference & banked road */}
            <line x1="48" y1={yL} x2="312" y2={yL} stroke="currentColor" className="text-[#E5E5EA] dark:text-[#2C2C2E]" strokeDasharray="4 3" strokeWidth="1" />
            <line x1={xL} y1={yL} x2={xR} y2={yR} stroke="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]" strokeWidth="3.5" strokeLinecap="round" />

            {/* Car cross-section */}
            <g transform={`translate(${carX.toFixed(1)}, ${carY.toFixed(1)}) rotate(${-bankDeg})`}>
              <rect
                x="-20"
                y="-11"
                width="40"
                height="22"
                rx="5"
                fill={res.status === 'safe' ? 'var(--accent)' : '#DC2626'}
                fillOpacity="0.16"
                stroke={res.status === 'safe' ? 'var(--accent)' : '#DC2626'}
                strokeWidth="1.6"
              />
            </g>

            {/* Weight mg */}
            <line x1={carX} y1={carY} x2={carX} y2={carY + 48} stroke="#64748B" strokeWidth="2" markerEnd="url(#bnk-g)" />
            <text x={carX + 6} y={carY + 48} fontSize="10" fontWeight="600" fill="#64748B">
              mg
            </text>

            {/* Normal N */}
            <line x1={carX} y1={carY} x2={nX} y2={nY} stroke="var(--accent)" strokeWidth="2.2" markerEnd="url(#bnk-n)" />
            <text x={nX - 6} y={nY + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--accent)">
              N
            </text>

            {/* Friction f */}
            {res.frictionDirection !== 'zero' && fMag > 4 && (
              <>
                <line x1={carX} y1={carY} x2={fX} y2={fY} stroke="#D97706" strokeWidth="2.2" markerEnd="url(#bnk-f)" />
                <text
                  x={fX + (fSign < 0 ? -8 : 8)}
                  y={fY - 2}
                  textAnchor={fSign < 0 ? 'end' : 'start'}
                  fontSize="10"
                  fontWeight="600"
                  fill="#D97706"
                >
                  f<tspan dy="2" fontSize="7.5">s</tspan>
                </text>
              </>
            )}
          </svg>

          {/* Safe speed window bar */}
          <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] px-3.5 py-2.5">
            <div className="flex justify-between text-[11px] font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
              <span>
                v<sub className="text-[9px]">mín</sub> = {res.minSpeedMs.toFixed(1)} m/s
              </span>
              <span>
                v<sub className="text-[9px]">máx</sub> ={' '}
                {res.maxSpeedMs !== null ? `${res.maxSpeedMs.toFixed(1)} m/s` : '∞'}
              </span>
            </div>
            <div className="mt-1.5 relative h-2.5 rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-[var(--accent)]/30"
                style={{
                  left: `${pct(res.minSpeedMs)}%`,
                  width: `${Math.max(2, pct(res.maxSpeedMs ?? vAxisMax) - pct(res.minSpeedMs))}%`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[#6E6E73]"
                style={{ left: `${pct(res.idealSpeedMs)}%` }}
                title="Velocidad ideal sin fricción"
              />
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#141416] ${
                  res.status === 'safe' ? 'bg-[var(--accent)]' : 'bg-red-600'
                }`}
                style={{ left: `${pct(speedMs)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3.5">
          <RangeRow
            id="bnk-v"
            label="Rapidez v"
            valueText={`${speedMs.toFixed(1)} m/s (${(speedMs * 3.6).toFixed(0)} km/h)`}
            min={0}
            max={50}
            step={0.5}
            value={speedMs}
            onChange={setSpeedMs}
          />
          <RangeRow
            id="bnk-theta"
            label="Peralte θ"
            valueText={`${bankDeg}°`}
            min={0}
            max={35}
            step={1}
            value={bankDeg}
            onChange={setBankDeg}
          />
          <RangeRow
            id="bnk-mus"
            label="Roce neumático μₛ"
            valueText={muS.toFixed(2)}
            min={0.05}
            max={0.95}
            step={0.05}
            value={muS}
            onChange={setMuS}
          />

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 text-xs font-mono-tabular">
            <div className="flex justify-between gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Aceleración <MathTex tex="v^2/r" />
              </span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {res.centripetalAccel.toFixed(2)} m/s²
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Sentido de fricción</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
                {res.frictionDirection === 'zero'
                  ? 'Nula (ideal)'
                  : res.frictionDirection === 'inward'
                    ? 'Hacia el centro'
                    : 'Hacia afuera'}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-2">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Demanda <MathTex tex="|f_s|/N" />
              </span>
              <span
                className={`font-semibold whitespace-nowrap shrink-0 ${
                  res.status === 'safe'
                    ? 'text-[var(--accent)]'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {Math.abs(res.requiredFrictionRatio).toFixed(2)} / {muS.toFixed(2)}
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
