import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  computeCarnotEngine,
  computeCollision1D,
  computeDampedOscillator,
  computeDopplerShift,
  computeEnergyTrack,
  computeIdealGasProcess,
  computeKeplerOrbit,
  computeStandingWaveMode,
  GasProcessType,
} from '../../physics/chaptersMath';
import { MathTex } from '../MathTex';

/* ============================================================================
 * WIDGET 4.1: Pista de energía mecánica y disipación térmica (Cap. 04)
 * ============================================================================ */
export const EnergyRollerLab: React.FC = () => {
  const [mass, setMass] = useState(2.0);
  const [v0, setV0] = useState(3.5);
  const [muK, setMuK] = useState(0.08);
  const [probeIdx, setProbeIdx] = useState(54);

  const res = useMemo(() => computeEnergyTrack(mass, v0, muK, 80), [mass, v0, muK]);
  const pt = res.points[Math.min(probeIdx, res.points.length - 1)];

  const W = 480;
  const H = 200;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const mapX = (x: number) => padL + (x / 12) * (W - padL - padR);
  const mapY = (h: number) => H - padB - (h / 7.5) * (H - padT - padB);

  const trackPath = res.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.h).toFixed(1)}`)
    .join(' ');
  const fillPath = `${trackPath} L ${mapX(12)} ${H - padB} L ${mapX(0)} ${H - padB} Z`;

  const maxE = Math.max(res.initialEnergy, 1);
  const pctU = (pt.U / maxE) * 100;
  const pctK = (pt.K / maxE) * 100;
  const pctEth = (pt.Eth / maxE) * 100;

  return (
    <div
      aria-label="Laboratorio interactivo de conservación de energía y fricción"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 4.1 · Balance <MathTex tex="K + U + E_{\text{th}} = E_0" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Pista de potencial gravitatorio con disipación térmica
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMuK(0)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] transition-colors"
          >
            Sin roce (<MathTex tex="\mu_k = 0" />)
          </button>
          <button
            type="button"
            onClick={() => {
              setMass(2.0);
              setV0(3.5);
              setMuK(0.08);
              setProbeIdx(54);
            }}
            aria-label="Restablecer valores"
            className="p-1.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="currentColor" strokeOpacity="0.2" />
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="currentColor" strokeOpacity="0.2" />
            <path d={fillPath} fill="var(--accent)" fillOpacity="0.09" />
            <path d={trackPath} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            {res.stopX !== null && (
              <line
                x1={mapX(res.stopX)}
                y1={padT}
                x2={mapX(res.stopX)}
                y2={H - padB}
                stroke="#EF4444"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            )}
            <circle
              cx={mapX(pt.x)}
              cy={mapY(pt.h)}
              r="6"
              fill="var(--accent)"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text x={W - padR - 4} y={H - 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              x (m)
            </text>
            <text x={padL - 8} y={padT + 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              h (m)
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Posición sobre la pista</span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {pt.x.toFixed(2)} m
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              value={probeIdx}
              onChange={(e) => setProbeIdx(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Rapidez inicial <MathTex tex="v_0" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {v0.toFixed(1)} m/s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={9}
              step={0.5}
              value={v0}
              onChange={(e) => setV0(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Fricción cinética <MathTex tex="\mu_k" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {muK.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.01}
              value={muK}
              onChange={(e) => setMuK(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="pt-1 space-y-1.5">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#E5E5EA] dark:bg-[#2C2C2E]">
              <div style={{ width: `${pctK}%` }} className="bg-[var(--accent)] transition-all" />
              <div style={{ width: `${pctU}%` }} className="bg-[#3B82F6] transition-all" />
              <div style={{ width: `${pctEth}%` }} className="bg-[#F59E0B] transition-all" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
                <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  <MathTex tex="K" />
                </div>
                <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                  {pt.K.toFixed(1)} J
                </div>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
                <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  <MathTex tex="U" />
                </div>
                <div className="font-mono-tabular font-semibold text-[#3B82F6] whitespace-nowrap shrink-0">
                  {pt.U.toFixed(1)} J
                </div>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
                <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  <MathTex tex="E_{\text{th}}" />
                </div>
                <div className="font-mono-tabular font-semibold text-[#D97706] whitespace-nowrap shrink-0">
                  {pt.Eth.toFixed(1)} J
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
        <span>
          Rapidez en <MathTex tex={`x = ${pt.x.toFixed(1)}\\ \\text{m}`} />:{' '}
          <strong className="font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]">
            {pt.v.toFixed(2)} m/s
          </strong>
        </span>
        <span className="font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]">
          {res.reachesEnd
            ? `Cruza toda la pista (v final = ${res.finalSpeed.toFixed(2)} m/s)`
            : `Se detiene por fricción en x ≈ ${res.stopX?.toFixed(2)} m`}
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 5.1: Banco de colisiones 1D con restitución e (Cap. 05)
 * ============================================================================ */
export const Collision1DLab: React.FC = () => {
  const [m1, setM1] = useState(2.0);
  const [m2, setM2] = useState(4.0);
  const [v1, setV1] = useState(6.0);
  const [v2, setV2] = useState(-1.0);
  const [e, setE] = useState(1.0);

  const res = useMemo(() => computeCollision1D(m1, m2, v1, v2, e), [m1, m2, v1, v2, e]);

  const vecLen = (v: number) => Math.max(-75, Math.min(75, v * 11));

  return (
    <div
      aria-label="Laboratorio interactivo de colisiones unidimensionales"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 5.1 · Conservación de <MathTex tex="\vec{p}" /> y coeficiente{' '}
            <MathTex tex="e" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Colisión frontal en riel de aire sin fricción
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setE(1.0)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
              e >= 0.995
                ? 'bg-[var(--accent)] text-white border-transparent'
                : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
            }`}
          >
            Elástica (<MathTex tex="e=1" />)
          </button>
          <button
            type="button"
            onClick={() => setE(0.0)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
              e <= 0.005
                ? 'bg-[var(--accent)] text-white border-transparent'
                : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
            }`}
          >
            Plástica (<MathTex tex="e=0" />)
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
          <svg viewBox="0 0 460 156" className="w-full h-auto block">
            {/* Before */}
            <text x="12" y="18" fontSize="10" fontWeight="600" fill="currentColor" fillOpacity="0.6">
              Antes del choque
            </text>
            <line x1="16" y1="62" x2="444" y2="62" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
            <rect x="120" y="34" width="44" height="28" rx="6" fill="var(--accent)" fillOpacity="0.2" stroke="var(--accent)" strokeWidth="2" />
            <text x="142" y="52" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
              m<tspan dy="2" fontSize="8">1</tspan>
            </text>
            <line x1="164" y1="48" x2={164 + vecLen(v1)} y2="48" stroke="var(--accent)" strokeWidth="2.5" />
            <rect x="286" y="30" width="52" height="32" rx="6" fill="#3B82F6" fillOpacity="0.18" stroke="#3B82F6" strokeWidth="2" />
            <text x="312" y="50" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
              m<tspan dy="2" fontSize="8">2</tspan>
            </text>
            <line x1="286" y1="46" x2={286 + vecLen(v2)} y2="46" stroke="#3B82F6" strokeWidth="2.5" />

            {/* After */}
            <text x="12" y="96" fontSize="10" fontWeight="600" fill="currentColor" fillOpacity="0.6">
              Después ({res.regime})
            </text>
            <line x1="16" y1="140" x2="444" y2="140" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
            <rect x="135" y="112" width="44" height="28" rx="6" fill="var(--accent)" fillOpacity="0.2" stroke="var(--accent)" strokeWidth="2" />
            <text x="157" y="130" textAnchor="middle" fontSize="10" fontWeight="600" fill="currentColor">
              {res.v1Final.toFixed(2)}
            </text>
            <line x1="157" y1="106" x2={157 + vecLen(res.v1Final)} y2="106" stroke="var(--accent)" strokeWidth="2.5" />
            <rect x="265" y="108" width="52" height="32" rx="6" fill="#3B82F6" fillOpacity="0.18" stroke="#3B82F6" strokeWidth="2" />
            <text x="291" y="128" textAnchor="middle" fontSize="10" fontWeight="600" fill="currentColor">
              {res.v2Final.toFixed(2)}
            </text>
            <line x1="291" y1="102" x2={291 + vecLen(res.v2Final)} y2="102" stroke="#3B82F6" strokeWidth="2.5" />
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-2.5">
          {[
            { label: 'm_1', val: m1, set: setM1, min: 0.5, max: 8, step: 0.5, unit: 'kg' },
            { label: 'm_2', val: m2, set: setM2, min: 0.5, max: 8, step: 0.5, unit: 'kg' },
            { label: 'v_1', val: v1, set: setV1, min: 0, max: 10, step: 0.5, unit: 'm/s' },
            { label: 'v_2', val: v2, set: setV2, min: -6, max: 4, step: 0.5, unit: 'm/s' },
            { label: 'e', val: e, set: setE, min: 0, max: 1, step: 0.05, unit: '' },
          ].map((ctl) => (
            <div key={ctl.label}>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  <MathTex tex={ctl.label} />
                </span>
                <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                  {ctl.val.toFixed(ctl.step < 0.1 ? 2 : 1)} {ctl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctl.min}
                max={ctl.max}
                step={ctl.step}
                value={ctl.val}
                onChange={(ev) => ctl.set(Number(ev.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
            Momento <MathTex tex="p_i = p_f" />
          </div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.pFinal.toFixed(2)} kg·m/s
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
            Velocidad <MathTex tex="v_1'" />
          </div>
          <div className="mt-0.5 font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            {res.v1Final.toFixed(2)} m/s
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
            Velocidad <MathTex tex="v_2'" />
          </div>
          <div className="mt-0.5 font-mono-tabular font-semibold text-[#3B82F6] whitespace-nowrap shrink-0">
            {res.v2Final.toFixed(2)} m/s
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Pérdida de <MathTex tex="K" /></div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.energyLossPercent.toFixed(1)} %
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 6.1: Clasificador de secciones cónicas de Kepler (Cap. 06)
 * ============================================================================ */
export const KeplerOrbitLab: React.FC = () => {
  const [beta, setBeta] = useState(1.18);
  const res = useMemo(() => computeKeplerOrbit(beta, 1.0), [beta]);

  const W = 380;
  const H = 220;
  const cx = 190;
  const cy = 110;
  const scale = 42;
  const pathD = res.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(cx + p.x * scale).toFixed(1)} ${(cy - p.y * scale).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de órbitas de Kepler y velocidad de escape"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 6.1 · Parámetro <MathTex tex="\beta = v_0 / v_c" /> y secciones cónicas
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            De órbita circular al escape hiperbólico
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Circular (1.00)', val: 1.0 },
            { label: 'Elipse (1.20)', val: 1.2 },
            { label: 'Escape (√2)', val: Number(Math.SQRT2.toFixed(3)) },
            { label: 'Hipérbola (1.55)', val: 1.55 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setBeta(preset.val)}
              className="px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            <circle cx={cx} cy={cy} r={scale} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" />
            <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r="9" fill="#F59E0B" />
            <circle cx={cx + scale} cy={cy} r="4.5" fill="var(--accent)" stroke="#FFF" strokeWidth="1.5" />
            <text x={cx + scale + 8} y={cy + 4} fontSize="10" fill="currentColor" fillOpacity="0.7">
              r<tspan dy="2" fontSize="7.5">0</tspan>
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Razón de lanzamiento <MathTex tex="v_0 / v_c" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {beta.toFixed(3)}
              </span>
            </div>
            <input
              type="range"
              min={0.65}
              max={1.65}
              step={0.01}
              value={beta}
              onChange={(e) => setBeta(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Trayectoria</div>
              <div className="mt-0.5 font-semibold capitalize text-[var(--accent)]">
                {res.type}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Excentricidad <MathTex tex="e" />
              </div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.eccentricity.toFixed(3)}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Energía <MathTex tex="\varepsilon / (\mu/r_0)" />
              </div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.specificEnergy.toFixed(3)}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Periodo <MathTex tex="T / T_c" />
              </div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.period !== null ? (res.period / (2 * Math.PI)).toFixed(2) : 'Abierta'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 7.1: Oscilador amortiguado y retrato de fases (Cap. 07)
 * ============================================================================ */
export const ShmPhaseLab: React.FC = () => {
  const [omega0, setOmega0] = useState(3.2);
  const [zeta, setZeta] = useState(0.18);

  const res = useMemo(() => computeDampedOscillator(omega0, zeta, 8.0, 160), [omega0, zeta]);

  const timePath = res.samples
    .map((s, i) => {
      const px = 22 + (s.t / 8) * 206;
      const py = 75 - s.x * 52;
      return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(' ');

  const phasePath = res.samples
    .map((s, i) => {
      const px = 345 + s.x * 62;
      const py = 75 - (s.v / Math.max(omega0, 1)) * 56;
      return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de oscilaciones amortiguadas y espacio de fases"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 7.1 · Razón de amortiguamiento <MathTex tex="\zeta" /> y retrato de fases
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Respuesta temporal <MathTex tex="x(t)" /> y espiral en el plano <MathTex tex="(x, v)" />
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { label: 'Armónico', z: 0.0 },
            { label: 'Subamort.', z: 0.18 },
            { label: 'Crítico', z: 1.0 },
            { label: 'Sobreamort.', z: 1.6 },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setZeta(p.z)}
              className="px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox="0 0 460 150" className="w-full h-auto block">
          {/* Left: x(t) */}
          <line x1="22" y1="75" x2="228" y2="75" stroke="currentColor" strokeOpacity="0.2" />
          <line x1="22" y1="16" x2="22" y2="134" stroke="currentColor" strokeOpacity="0.2" />
          <path d={timePath} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
          <text x="125" y="146" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.65">
            Tiempo t (s)
          </text>
          <text x="26" y="24" fontSize="10" fill="currentColor" fillOpacity="0.65">
            x(t)
          </text>

          {/* Divider */}
          <line x1="252" y1="16" x2="252" y2="136" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />

          {/* Right: Phase space */}
          <line x1="275" y1="75" x2="420" y2="75" stroke="currentColor" strokeOpacity="0.2" />
          <line x1="345" y1="16" x2="345" y2="134" stroke="currentColor" strokeOpacity="0.2" />
          <path d={phasePath} fill="none" stroke="#3B82F6" strokeWidth="2" />
          <circle cx={345 + 62} cy={75} r="3.5" fill="var(--accent)" />
          <text x="345" y="146" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.65">
            Espacio de fases (x, v)
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Frecuencia natural <MathTex tex="\omega_0" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {omega0.toFixed(1)} rad/s
            </span>
          </div>
          <input
            type="range"
            min={1.0}
            max={6.0}
            step={0.2}
            value={omega0}
            onChange={(e) => setOmega0(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Amortiguamiento <MathTex tex="\zeta = b / (2\omega_0)" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {zeta.toFixed(2)} ({res.regime})
            </span>
          </div>
          <input
            type="range"
            min={0.0}
            max={2.0}
            step={0.02}
            value={zeta}
            onChange={(e) => setZeta(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 8.1: Armónicos y ondas estacionarias en cuerda (Cap. 08)
 * ============================================================================ */
export const StandingWaveLab: React.FC = () => {
  const [harmonic, setHarmonic] = useState(3);
  const [tension, setTension] = useState(90);
  const [length, setLength] = useState(1.2);

  const res = useMemo(() => computeStandingWaveMode(length, tension, 0.01, harmonic), [
    length,
    tension,
    harmonic,
  ]);

  const W = 460;
  const H = 136;
  const x0 = 26;
  const x1 = W - 26;
  const midY = H / 2;
  const amp = 44;

  const upperPath = res.profile
    .map((p, i) => {
      const x = x0 + (p.x / length) * (x1 - x0);
      const y = midY - p.y * amp;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const lowerPath = res.profile
    .map((p, i) => {
      const x = x0 + (p.x / length) * (x1 - x0);
      const y = midY + p.y * amp;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de ondas estacionarias en una cuerda"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 8.1 · Modos normales <MathTex tex="f_n = n v / (2L)" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Nodos y antinodos en una cuerda con extremos fijos
          </h4>
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setHarmonic(n)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-medium border transition-colors ${
                harmonic === n
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
              }`}
            >
              n={n}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
          <line x1={x0} y1={midY} x2={x1} y2={midY} stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 3" />
          <path d={lowerPath} fill="none" stroke="var(--accent)" strokeWidth="2" strokeOpacity="0.35" strokeDasharray="5 3" />
          <path d={upperPath} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
          {res.nodes.map((nx, idx) => (
            <circle
              key={idx}
              cx={x0 + (nx / length) * (x1 - x0)}
              cy={midY}
              r="4.5"
              fill="#1D1D1F"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Tensión <MathTex tex="T" /> (<MathTex tex="\mu = 0.01\ \text{kg/m}" />)
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {tension} N
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={200}
            step={5}
            value={tension}
            onChange={(e) => setTension(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Longitud <MathTex tex="L" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {length.toFixed(2)} m
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.4}
            step={0.1}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Rapidez <MathTex tex="v" /></div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.waveSpeed.toFixed(1)} m/s
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Longitud <MathTex tex="\lambda_n" /></div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.wavelength.toFixed(2)} m
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Frecuencia <MathTex tex="f_n" /></div>
          <div className="mt-0.5 font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            {res.frequency.toFixed(1)} Hz
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 9.1: Frentes de onda Doppler y cono de Mach (Cap. 09)
 * ============================================================================ */
export const DopplerAcousticLab: React.FC = () => {
  const [f0, setF0] = useState(500);
  const [vS, setVS] = useState(120);
  const soundSpeed = 343;

  const res = useMemo(() => computeDopplerShift(f0, vS, soundSpeed), [f0, vS]);

  const srcX = 290;
  const srcY = 85;
  const rings = [1, 2, 3, 4, 5];

  return (
    <div
      aria-label="Laboratorio interactivo de efecto Doppler y cono de Mach"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 9.1 · Compresión de frentes y número de Mach <MathTex tex="M = v_S / v" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Efecto Doppler subsónico y onda de choque supersónica
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setVS(Math.round(soundSpeed * 1.4))}
          className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
        >
          Mach 1.4
        </button>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox="0 0 460 170" className="w-full h-auto block">
          {rings.map((k) => {
            const r = k * 24;
            const cx = srcX - k * 24 * Math.min(1.75, res.mach);
            return (
              <circle
                key={k}
                cx={cx}
                cy={srcY}
                r={r}
                fill="none"
                stroke="var(--accent)"
                strokeOpacity={0.85 - k * 0.12}
                strokeWidth="1.6"
              />
            );
          })}
          {res.isSupersonic && res.machHalfAngleDeg !== null && (
            <>
              <line
                x1={srcX}
                y1={srcY}
                x2={srcX - 180}
                y2={srcY - 180 * Math.tan((res.machHalfAngleDeg * Math.PI) / 180)}
                stroke="#EF4444"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <line
                x1={srcX}
                y1={srcY}
                x2={srcX - 180}
                y2={srcY + 180 * Math.tan((res.machHalfAngleDeg * Math.PI) / 180)}
                stroke="#EF4444"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </>
          )}
          <circle cx={srcX} cy={srcY} r="5.5" fill="#1D1D1F" stroke="#FFF" strokeWidth="1.5" />
          <text x={srcX + 10} y={srcY + 4} fontSize="10" fill="currentColor" fillOpacity="0.7">
            Fuente →
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Rapidez de la fuente <MathTex tex="v_S" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {vS} m/s (M = {res.mach.toFixed(2)})
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={580}
            step={5}
            value={vS}
            onChange={(e) => setVS(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Frecuencia emitida <MathTex tex="f_0" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {f0} Hz
            </span>
          </div>
          <input
            type="range"
            min={200}
            max={1000}
            step={20}
            value={f0}
            onChange={(e) => setF0(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Al frente</div>
          <div className="mt-0.5 font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            {res.fApproaching !== null ? `${res.fApproaching.toFixed(1)} Hz` : 'Onda de choque'}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Detrás</div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.fReceding.toFixed(1)} Hz
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Cono de Mach</div>
          <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.machHalfAngleDeg !== null ? `${res.machHalfAngleDeg.toFixed(1)}°` : 'Subsónico'}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 10.1: Diagrama P-V y Primera Ley de la Termodinámica (Cap. 10)
 * ============================================================================ */
export const PvProcessLab: React.FC = () => {
  const [process, setProcess] = useState<GasProcessType>('isotérmico');
  const [ratio, setRatio] = useState(2.0);
  const [T1, setT1] = useState(300);

  const res = useMemo(
    () => computeIdealGasProcess(process, 1.0, T1, 10, ratio, 5 / 3),
    [process, T1, ratio]
  );

  const W = 420;
  const H = 190;
  const padL = 46;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const maxV = 32;
  const maxP = Math.max(600, res.P1kPa, res.P2kPa) * 1.15;

  const mapV = (v: number) => padL + (v / maxV) * (W - padL - padR);
  const mapP = (p: number) => H - padB - (p / maxP) * (H - padT - padB);

  const curveD = res.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapV(pt.V).toFixed(1)} ${mapP(pt.P).toFixed(1)}`)
    .join(' ');
  const areaD =
    process === 'isocórico'
      ? ''
      : `${curveD} L ${mapV(res.V2L).toFixed(1)} ${H - padB} L ${mapV(res.V1L).toFixed(1)} ${H - padB} Z`;

  return (
    <div
      aria-label="Laboratorio interactivo de procesos P-V y Primera Ley"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 10.1 · Primera Ley <MathTex tex="Q = \Delta U + W" /> (1 mol monoatómico)
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Trayectorias cuasiestáticas en el plano <MathTex tex="P\text{-}V" />
          </h4>
        </div>
        <div className="flex flex-wrap gap-1">
          {(['isobárico', 'isocórico', 'isotérmico', 'adiabático'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProcess(p)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize border transition-colors ${
                process === p
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="currentColor" strokeOpacity="0.25" />
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="currentColor" strokeOpacity="0.25" />
            {areaD && <path d={areaD} fill="var(--accent)" fillOpacity="0.14" />}
            <path d={curveD} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
            <circle cx={mapV(res.V1L)} cy={mapP(res.P1kPa)} r="4.5" fill="#1D1D1F" stroke="#FFF" strokeWidth="1.5" />
            <circle cx={mapV(res.V2L)} cy={mapP(res.P2kPa)} r="4.5" fill="var(--accent)" stroke="#FFF" strokeWidth="1.5" />
            <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              V (L)
            </text>
            <text x={padL - 8} y={padT + 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              P (kPa)
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                {process === 'isocórico' ? 'Razón de temperatura T₂/T₁' : 'Razón de volumen V₂/V₁'}
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {ratio.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.8}
              step={0.05}
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Temperatura inicial <MathTex tex="T_1" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {T1} K
              </span>
            </div>
            <input
              type="range"
              min={220}
              max={500}
              step={10}
              value={T1}
              onChange={(e) => setT1(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex="W" /></div>
              <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                {res.workJ.toFixed(0)} J
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex="\Delta U" /></div>
              <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.deltaUJ.toFixed(0)} J
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex="Q" /></div>
              <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.heatQJ.toFixed(0)} J
              </div>
            </div>
          </div>
          <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] font-mono-tabular">
            Estado final: T₂ = {res.T2K.toFixed(1)} K · P₂ = {res.P2kPa.toFixed(1)} kPa
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 11.1: Máquina térmica, límite de Carnot y entropía (Cap. 11)
 * ============================================================================ */
export const CarnotEntropyLab: React.FC = () => {
  const [TH, setTH] = useState(650);
  const [TC, setTC] = useState(300);
  const [alpha, setAlpha] = useState(0.75);
  const qHot = 100;

  const res = useMemo(() => computeCarnotEngine(TH, TC, qHot, alpha), [TH, TC, alpha]);

  return (
    <div
      aria-label="Laboratorio interactivo de ciclo de Carnot y producción de entropía"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 11.1 · Teorema de Carnot y <MathTex tex="\Delta S_{\text{univ}} \ge 0" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Flujo térmico y entropía generada por ciclo (<MathTex tex="Q_H = 100\ \text{kJ}" />)
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setAlpha(1.0)}
          className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
        >
          Límite reversible
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-6 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
          <svg viewBox="0 0 320 175" className="w-full h-auto block">
            {/* Hot reservoir */}
            <rect x="65" y="10" width="130" height="32" rx="8" fill="#EF4444" fillOpacity="0.16" stroke="#EF4444" strokeWidth="1.6" />
            <text x="130" y="30" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
              Foco caliente {TH} K
            </text>
            {/* Engine */}
            <circle cx="130" cy="88" r="24" fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="2" />
            <text x="130" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
              η={(res.etaActual * 100).toFixed(1)}%
            </text>
            {/* Cold reservoir */}
            <rect x="65" y="134" width="130" height="32" rx="8" fill="#3B82F6" fillOpacity="0.16" stroke="#3B82F6" strokeWidth="1.6" />
            <text x="130" y="154" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
              Foco frío {TC} K
            </text>
            {/* Flows */}
            <line x1="130" y1="42" x2="130" y2="62" stroke="#EF4444" strokeWidth="3" />
            <line x1="130" y1="112" x2="130" y2="132" stroke="#3B82F6" strokeWidth="2.5" />
            <line x1="154" y1="88" x2="215" y2="88" stroke="var(--accent)" strokeWidth="3" />
            <text x="222" y="84" fontSize="11" fontWeight="600" fill="var(--accent)">
              W = {res.workKj.toFixed(1)} kJ
            </text>
            <text x="222" y="100" fontSize="10" fill="currentColor" fillOpacity="0.65">
              Q<tspan dy="2" fontSize="7.5">C</tspan><tspan dy="-2"> = {res.qColdKj.toFixed(1)} kJ</tspan>
            </text>
          </svg>
        </div>

        <div className="lg:col-span-6 space-y-2.5">
          <div>
            <div className="flex justify-between text-xs mb-0.5">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Temperatura caliente <MathTex tex="T_H" /></span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">{TH} K</span>
            </div>
            <input
              type="range"
              min={Math.max(400, TC + 50)}
              max={1200}
              step={10}
              value={TH}
              onChange={(e) => setTH(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-0.5">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Temperatura fría <MathTex tex="T_C" /></span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">{TC} K</span>
            </div>
            <input
              type="range"
              min={200}
              max={Math.min(550, TH - 50)}
              step={10}
              value={TC}
              onChange={(e) => setTC(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-0.5">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Fracción del límite de Carnot</span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {(alpha * 100).toFixed(0)} %
              </span>
            </div>
            <input
              type="range"
              min={0.25}
              max={1.0}
              step={0.05}
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Límite <MathTex tex="\eta_C" /></div>
              <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                {(res.etaCarnot * 100).toFixed(1)} %
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">
                <MathTex tex="\Delta S_{\text{univ}}" />
              </div>
              <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                +{res.deltaSUniverse_JK.toFixed(1)} J/K
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
