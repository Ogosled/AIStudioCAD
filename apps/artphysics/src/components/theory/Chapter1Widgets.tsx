import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  computePendulumGravityUncertainty,
  computeVectorBench2D,
  DIMENSION_CHALLENGES,
  DimensionChallengeId,
  evaluateDimensionalFormula,
} from '../../physics/chapter1Math';
import { MathTex } from '../MathTex';

/* ============================================================================
 * WIDGET 1: Propagación de incertidumbre en cuadratura (g = 4π²L / T²)
 * ============================================================================ */
export const UncertaintyBudgetLab: React.FC = () => {
  const [lengthM, setLengthM] = useState(1.0);
  const [sigmaLengthMm, setSigmaLengthMm] = useState(2.0);
  const [periodS, setPeriodS] = useState(2.006);
  const [sigmaPeriodMs, setSigmaPeriodMs] = useState(18.0);

  const res = useMemo(
    () =>
      computePendulumGravityUncertainty({
        lengthM,
        sigmaLengthM: sigmaLengthMm / 1000,
        periodS,
        sigmaPeriodS: sigmaPeriodMs / 1000,
      }),
    [lengthM, sigmaLengthMm, periodS, sigmaPeriodMs]
  );

  const handleReset = () => {
    setLengthM(1.0);
    setSigmaLengthMm(2.0);
    setPeriodS(2.006);
    setSigmaPeriodMs(18.0);
  };

  return (
    <div
      aria-label="Laboratorio interactivo de propagación de incertidumbre"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 1.1 · Propagación en cuadratura
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Presupuesto de incertidumbre en <MathTex tex="g = \frac{4\pi^2 L}{T^2}" />
          </h4>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Valores base
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Controls */}
        <div className="md:col-span-6 space-y-4">
          <SliderField
            id="unc-L"
            label="Longitud L"
            valueText={`${lengthM.toFixed(2)} m`}
            min={0.3}
            max={2.5}
            step={0.05}
            value={lengthM}
            onChange={setLengthM}
          />
          <SliderField
            id="unc-dL"
            label="Incertidumbre δL"
            valueText={`${sigmaLengthMm.toFixed(1)} mm`}
            min={0.5}
            max={15}
            step={0.5}
            value={sigmaLengthMm}
            onChange={setSigmaLengthMm}
          />
          <SliderField
            id="unc-T"
            label="Periodo medido T"
            valueText={`${periodS.toFixed(3)} s`}
            min={1.0}
            max={3.5}
            step={0.005}
            value={periodS}
            onChange={setPeriodS}
          />
          <SliderField
            id="unc-dT"
            label="Incertidumbre δT"
            valueText={`${sigmaPeriodMs.toFixed(0)} ms`}
            min={2}
            max={80}
            step={2}
            value={sigmaPeriodMs}
            onChange={setSigmaPeriodMs}
          />
        </div>

        {/* Right: Live Uncertainty Budget Readout */}
        <div className="md:col-span-6 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">Resultado informado</span>
            <span className="text-xs font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
              Error rel.: {res.relativePercent.toFixed(2)}%
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {res.g.toFixed(2)} ± {res.sigmaG.toFixed(2)}{' '}
            <span className="text-sm font-normal text-[#6E6E73] dark:text-[#A1A1A6]">m/s²</span>
          </div>

          {/* Contribution bars */}
          <div className="space-y-3 pt-2 border-t border-[#E5E5EA] dark:border-[#2C2C2E]">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Aporte de longitud (<MathTex tex="\delta L / L" />)
                </span>
                <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                  {(res.relLengthTerm * 100).toFixed(2)}% · {res.varianceShareLengthPct.toFixed(0)}% varianza
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
                  style={{ width: `${Math.max(2, res.varianceShareLengthPct)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Aporte de periodo (<MathTex tex="2\,\delta T / T" />)
                </span>
                <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                  {(res.relPeriodTerm * 100).toFixed(2)}% · {res.varianceSharePeriodPct.toFixed(0)}% varianza
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${Math.max(2, res.varianceSharePeriodPct)}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
            {res.dominantSource === 'T'
              ? 'El término del periodo domina la incertidumbre final por el exponente cuadrático de T. Medir 10 oscilaciones seguidas reduce δT diez veces y mejora g mucho más que cambiar de regla.'
              : res.dominantSource === 'L'
                ? 'En este ajuste la incertidumbre en la longitud domina el resultado. Conviene medir desde el punto de suspensión hasta el centro de masa de la esfera con calibrador.'
                : 'Ambas fuentes contribuyen de forma equilibrada a la varianza total de g.'}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 2: Verificador de homogeneidad dimensional en [L, M, T]
 * ============================================================================ */
export const DimensionalCheckerLab: React.FC = () => {
  const [challengeId, setChallengeId] = useState<DimensionChallengeId>('pendulum');
  const [exponents, setExponents] = useState<[number, number, number]>(
    DIMENSION_CHALLENGES[0].initialExponents
  );

  const evalResult = useMemo(
    () => evaluateDimensionalFormula(challengeId, exponents),
    [challengeId, exponents]
  );

  const handleSelectChallenge = (nextId: DimensionChallengeId) => {
    setChallengeId(nextId);
    const nextSpec = DIMENSION_CHALLENGES.find((c) => c.id === nextId) ?? DIMENSION_CHALLENGES[0];
    setExponents([...nextSpec.initialExponents]);
  };

  const handleStepExp = (idx: 0 | 1 | 2, delta: number) => {
    setExponents((prev) => {
      const next: [number, number, number] = [...prev];
      const v = evalResult.spec.variables[idx];
      const clamped = Math.max(v.minExp, Math.min(v.maxExp, Math.round((next[idx] + delta) * 10) / 10));
      next[idx] = clamped;
      return next;
    });
  };

  const formatExpShort = (e: number) => {
    if (Math.abs(e - 0.5) < 1e-6) return '1/2';
    if (Math.abs(e + 0.5) < 1e-6) return '-1/2';
    return String(e);
  };

  return (
    <div
      aria-label="Verificador interactivo de análisis dimensional"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 1.2 · Homogeneidad dimensional
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Deduce los exponentes hasta igualar la dimensión objetivo
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]">
          {DIMENSION_CHALLENGES.map((c) => {
            const active = c.id === challengeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectChallenge(c.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {c.title.split(' ')[0]} {c.id === 'waveSpeed' ? 'en cuerda' : c.id === 'centripetal' ? 'centrípeta' : 'simple'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exponent steppers */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {evalResult.spec.variables.map((v, i) => {
          const idx = i as 0 | 1 | 2;
          const val = exponents[idx];
          const dimParts = [
            v.dims.M !== 0 ? (v.dims.M === 1 ? 'M' : `M^{${v.dims.M}}`) : '',
            v.dims.L !== 0 ? (v.dims.L === 1 ? 'L' : `L^{${v.dims.L}}`) : '',
            v.dims.T !== 0 ? (v.dims.T === 1 ? 'T' : `T^{${v.dims.T}}`) : '',
          ].filter(Boolean);
          const dimLatex = `[${dimParts.join('\\,')}]`;
          return (
            <div
              key={v.symbol}
              className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                  <MathTex tex={v.symbol} /> · {v.name}
                </span>
                <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] shrink-0">
                  <MathTex tex={dimLatex} />
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleStepExp(idx, -v.step)}
                  aria-label={`Disminuir exponente de ${v.name}`}
                  className="w-8 h-8 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  −
                </button>
                <span className="text-base font-mono-tabular font-semibold text-[var(--accent)]">
                  {formatExpShort(val)}
                </span>
                <button
                  type="button"
                  onClick={() => handleStepExp(idx, v.step)}
                  aria-label={`Aumentar exponente de ${v.name}`}
                  className="w-8 h-8 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live dimensional balance status */}
      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
            Dimensión resultante frente a objetivo ({evalResult.spec.targetName})
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
            <MathTex tex={evalResult.resultDimsLatex} />
            <span className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              {evalResult.isHomogeneous ? '=' : '≠'}
            </span>
            <MathTex tex={evalResult.targetDimsLatex} />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {evalResult.isHomogeneous ? (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Homogénea · </span>
              <MathTex tex={evalResult.spec.exactConstantLatex} />
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Desajuste: ΔL={evalResult.deltaDims.L}, ΔM={evalResult.deltaDims.M}, ΔT=
                {evalResult.deltaDims.T}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 3: Mesa Vectorial Interactiva (Arrastrable: Suma, Escalar y Vectorial)
 * ============================================================================ */
type VectorMode = 'sum' | 'dot' | 'cross';

export const VectorBenchLab: React.FC<{ initialMode?: VectorMode }> = ({
  initialMode = 'sum',
}) => {
  const [mode, setMode] = useState<VectorMode>(initialMode);
  const [vecA, setVecA] = useState({ x: 3.5, y: 1.5 });
  const [vecB, setVecB] = useState({ x: 1.0, y: 3.5 });
  const [dragging, setDragging] = useState<'A' | 'B' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const m = useMemo(
    () => computeVectorBench2D(vecA.x, vecA.y, vecB.x, vecB.y),
    [vecA.x, vecA.y, vecB.x, vecB.y]
  );

  // Coordinate mapping: SVG 360x280, origin at (180, 145), 26 px per unit
  const W = 360;
  const H = 280;
  const OX = 180;
  const OY = 145;
  const SCALE = 25;

  const toSvg = (x: number, y: number) => ({ sx: OX + x * SCALE, sy: OY - y * SCALE });

  const updateFromClient = (clientX: number, clientY: number, which: 'A' | 'B') => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const py = ((clientY - rect.top) / rect.height) * H;
    const ux = Math.max(-6, Math.min(6, Math.round(((px - OX) / SCALE) * 2) / 2));
    const uy = Math.max(-5, Math.min(5, Math.round(((OY - py) / SCALE) * 2) / 2));
    if (which === 'A') setVecA({ x: ux, y: uy });
    else setVecB({ x: ux, y: uy });
  };

  const pA = toSvg(m.ax, m.ay);
  const pB = toSvg(m.bx, m.by);
  const pSum = toSvg(m.sumX, m.sumY);
  const pProj = toSvg(m.projAX, m.projAY);

  return (
    <div
      aria-label="Mesa vectorial interactiva"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 1.3 · Arrastra las puntas A o B en el plano
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Mesa vectorial cartesiana
          </h4>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]">
          {(
            [
              { id: 'sum', label: 'Suma A + B' },
              { id: 'dot', label: 'Escalar A · B' },
              { id: 'cross', label: 'Vectorial A × B' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === tab.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Interactive SVG Canvas */}
        <div className="md:col-span-7">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            onPointerMove={(e) => {
              if (dragging) updateFromClient(e.clientX, e.clientY, dragging);
            }}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
            className="w-full h-auto rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] touch-none select-none"
          >
            <defs>
              <marker id="arrowA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
              </marker>
              <marker id="arrowB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
              </marker>
              <marker id="arrowSum" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366F1" />
              </marker>
            </defs>

            {/* Grid lines */}
            {[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((gx) => (
              <line
                key={`vx-${gx}`}
                x1={OX + gx * SCALE}
                y1={12}
                x2={OX + gx * SCALE}
                y2={H - 12}
                stroke="currentColor"
                className="text-[#E5E5EA] dark:text-[#262629]"
                strokeWidth="1"
              />
            ))}
            {[-4, -3, -2, -1, 1, 2, 3, 4, 5].map((gy) => (
              <line
                key={`hy-${gy}`}
                x1={12}
                y1={OY - gy * SCALE}
                x2={W - 12}
                y2={OY - gy * SCALE}
                stroke="currentColor"
                className="text-[#E5E5EA] dark:text-[#262629]"
                strokeWidth="1"
              />
            ))}

            {/* Axes */}
            <line x1={12} y1={OY} x2={W - 12} y2={OY} stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1.2" />
            <line x1={OX} y1={12} x2={OX} y2={H - 12} stroke="currentColor" className="text-[#A1A1A6] dark:text-[#52525B]" strokeWidth="1.2" />
            <text x={W - 20} y={OY - 6} fontSize="10" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">x</text>
            <text x={OX + 6} y={22} fontSize="10" fill="currentColor" className="text-[#6E6E73] dark:text-[#A1A1A6]">y</text>

            {/* Cross product parallelogram */}
            {mode === 'cross' && (
              <polygon
                points={`${OX},${OY} ${pA.sx},${pA.sy} ${pSum.sx},${pSum.sy} ${pB.sx},${pB.sy}`}
                fill={m.crossZ >= 0 ? 'rgba(13, 122, 111, 0.16)' : 'rgba(220, 38, 38, 0.16)'}
                stroke={m.crossZ >= 0 ? 'var(--accent)' : '#DC2626'}
                strokeDasharray="4 3"
                strokeWidth="1.2"
              />
            )}

            {/* Sum parallelogram & resultant */}
            {mode === 'sum' && (
              <>
                <line x1={pA.sx} y1={pA.sy} x2={pSum.sx} y2={pSum.sy} stroke="#D97706" strokeDasharray="3 3" strokeOpacity="0.45" strokeWidth="1.2" />
                <line x1={pB.sx} y1={pB.sy} x2={pSum.sx} y2={pSum.sy} stroke="var(--accent)" strokeDasharray="3 3" strokeOpacity="0.45" strokeWidth="1.2" />
                <line x1={OX} y1={OY} x2={pSum.sx} y2={pSum.sy} stroke="#6366F1" strokeWidth="2.2" markerEnd="url(#arrowSum)" />
                <text x={pSum.sx + 6} y={pSum.sy - 6} fontSize="11" fontWeight="600" fill="#6366F1">A+B</text>
              </>
            )}

            {/* Dot product orthogonal projection */}
            {mode === 'dot' && (
              <>
                <line x1={pA.sx} y1={pA.sy} x2={pProj.sx} y2={pProj.sy} stroke="#6E6E73" strokeDasharray="3 3" strokeWidth="1.2" />
                <line x1={OX} y1={OY} x2={pProj.sx} y2={pProj.sy} stroke="var(--accent)" strokeWidth="4" strokeOpacity="0.35" strokeLinecap="round" />
                <circle cx={pProj.sx} cy={pProj.sy} r="3.5" fill="var(--accent)" />
              </>
            )}

            {/* Vector A */}
            <line x1={OX} y1={OY} x2={pA.sx} y2={pA.sy} stroke="var(--accent)" strokeWidth="2.4" markerEnd="url(#arrowA)" />
            <circle
              cx={pA.sx}
              cy={pA.sy}
              r={dragging === 'A' ? 9 : 7}
              fill="var(--accent)"
              fillOpacity="0.22"
              stroke="var(--accent)"
              strokeWidth="2"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('A');
              }}
            />
            <text x={pA.sx + 9} y={pA.sy - 6} fontSize="11" fontWeight="700" fill="var(--accent)">A</text>

            {/* Vector B */}
            <line x1={OX} y1={OY} x2={pB.sx} y2={pB.sy} stroke="#D97706" strokeWidth="2.4" markerEnd="url(#arrowB)" />
            <circle
              cx={pB.sx}
              cy={pB.sy}
              r={dragging === 'B' ? 9 : 7}
              fill="#D97706"
              fillOpacity="0.22"
              stroke="#D97706"
              strokeWidth="2"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('B');
              }}
            />
            <text x={pB.sx + 9} y={pB.sy - 6} fontSize="11" fontWeight="700" fill="#D97706">B</text>
          </svg>
        </div>

        {/* Numeric Readout + Quick Presets */}
        <div className="md:col-span-5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-3 text-xs">
          <div className="space-y-1.5 font-mono-tabular">
            <div className="flex items-baseline justify-between gap-2">
              <span className="whitespace-nowrap">
                <span className="text-[var(--accent)] font-semibold">A</span> = ({m.ax.toFixed(1)}, {m.ay.toFixed(1)})
              </span>
              <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
                |A| = {m.magA.toFixed(2)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="whitespace-nowrap">
                <span className="text-amber-600 dark:text-amber-400 font-semibold">B</span> = ({m.bx.toFixed(1)}, {m.by.toFixed(1)})
              </span>
              <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
                |B| = {m.magB.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-2 font-mono-tabular">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Ángulo φ</span>
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-right whitespace-nowrap">
                {m.interiorAngleDeg.toFixed(1)}°
              </span>
            </div>

            {mode === 'sum' && (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">A + B</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400 text-right whitespace-nowrap">
                    ({m.sumX.toFixed(1)}, {m.sumY.toFixed(1)})
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">|A + B|</span>
                  <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-right whitespace-nowrap">
                    {m.sumMag.toFixed(2)}
                  </span>
                </div>
              </>
            )}

            {mode === 'dot' && (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">A · B</span>
                  <span className="font-semibold text-[var(--accent)] text-right whitespace-nowrap">
                    {m.dot.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Proy. A sobre B</span>
                  <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-right whitespace-nowrap">
                    {m.projAScalarOnB.toFixed(2)}
                  </span>
                </div>
              </>
            )}

            {mode === 'cross' && (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">(A × B)z</span>
                  <span className="font-semibold text-[var(--accent)] text-right whitespace-nowrap">
                    {m.crossZ >= 0 ? '+' : ''}
                    {m.crossZ.toFixed(2)} k̂
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6] shrink-0">Sentido</span>
                  <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-right">
                    {m.crossDirection === 'out'
                      ? '⊙ Sale (+z)'
                      : m.crossDirection === 'in'
                        ? '⊗ Entra (−z)'
                        : 'Colineales (0)'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Preset buttons for instant insight */}
          <div className="pt-2.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setVecA({ x: 4, y: 0 });
                setVecB({ x: 0, y: 3 });
              }}
              className="px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] cursor-pointer"
            >
              Ortogonales (90°)
            </button>
            <button
              type="button"
              onClick={() => {
                setVecA({ x: 3.5, y: 1.5 });
                setVecB({ x: -3.5, y: -1.5 });
              }}
              className="px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] cursor-pointer"
            >
              Antiparalelos (180°)
            </button>
            <button
              type="button"
              onClick={() => {
                setVecA({ x: 1.0, y: 3.5 });
                setVecB({ x: 3.5, y: 1.5 });
              }}
              className="px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] cursor-pointer"
            >
              Invertir A ↔ B
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SliderFieldProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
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
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium">
        {label}
      </label>
      <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">{valueText}</span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1.5 w-full"
    />
  </div>
);
