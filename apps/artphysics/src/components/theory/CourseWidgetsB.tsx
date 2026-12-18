import React, { useMemo, useState } from 'react';
import {
  computeDoubleSlitPattern,
  computeFaradayCoil,
  computeGaussSphere,
  computeLinearVsQuadFit,
  computeLorentzCyclotron,
  computePhotoelectric,
  computeRelativity,
  computeSnellRefraction,
  GaussGeometry,
} from '../../physics/chaptersMath';
import { MathTex } from '../MathTex';

/* ============================================================================
 * WIDGET 12.1: Superficie gaussiana esférica (Cap. 12)
 * ============================================================================ */
export const GaussSphereLab: React.FC = () => {
  const [geometry, setGeometry] = useState<GaussGeometry>('cascarón');
  const [probeR, setProbeR] = useState(1.4);
  const R = 1.0;
  const Q = 4.0; // microC

  const res = useMemo(() => computeGaussSphere(geometry, R, Q, probeR), [geometry, probeR]);

  const W = 420;
  const H = 175;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const maxR = 3.0;
  const maxE = Math.max(res.fieldSurfaceKVm * 1.15, 10);

  const mapX = (r: number) => padL + (r / maxR) * (W - padL - padR);
  const mapE = (E: number) => H - padB - (E / maxE) * (H - padT - padB);

  const curveD = res.profile
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.r).toFixed(1)} ${mapE(pt.E).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de Ley de Gauss en simetría esférica"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 12.1 · Ley de Gauss (<MathTex tex="R = 1.0\ \text{m},\ Q = 4.0\ \mu\text{C}" />)
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Campo eléctrico radial <MathTex tex="E(r)" /> y carga encerrada
          </h4>
        </div>
        <div className="flex items-center gap-1">
          {(['cascarón', 'sólida'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGeometry(g)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize border transition-colors ${
                geometry === g
                  ? 'bg-[var(--accent)] text-white border-transparent'
                  : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
              }`}
            >
              Esfera {g === 'cascarón' ? 'conductora' : 'aislante'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="currentColor" strokeOpacity="0.25" />
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="currentColor" strokeOpacity="0.25" />
            <line
              x1={mapX(R)}
              y1={padT}
              x2={mapX(R)}
              y2={H - padB}
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeDasharray="4 3"
            />
            <path d={curveD} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            <circle cx={mapX(probeR)} cy={mapE(res.fieldKVm)} r="5" fill="var(--accent)" stroke="#FFF" strokeWidth="1.5" />
            <text x={mapX(R) + 4} y={padT + 10} fontSize="10" fill="currentColor" fillOpacity="0.65">
              r = R
            </text>
            <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              Radio r (m)
            </text>
            <text x={padL - 8} y={padT + 8} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.65">
              E
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Radio gaussiano <MathTex tex="r" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {probeR.toFixed(2)} m
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={2.8}
              step={0.05}
              value={probeR}
              onChange={(e) => setProbeR(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5 flex justify-between">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Carga encerrada <MathTex tex="Q_{\text{enc}}" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.qEncMicroC.toFixed(2)} µC
              </span>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5 flex justify-between">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Campo eléctrico <MathTex tex="E(r)" />
              </span>
              <span className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                {res.fieldKVm.toFixed(2)} kV/m
              </span>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5 flex justify-between">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Potencial <MathTex tex="V(r)" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.potentialKV.toFixed(2)} kV
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 13.1: Ciclotrón y selector de velocidades de Wien (Cap. 13)
 * ============================================================================ */
export const LorentzCyclotronLab: React.FC = () => {
  const [vPerp, setVPerp] = useState(6.0);
  const [B, setB] = useState(1.5);
  const [E, setE] = useState(3.0);

  const res = useMemo(() => computeLorentzCyclotron(1.5, vPerp, B, E), [vPerp, B, E]);

  const xs = res.trajectory.map((p) => p.x);
  const ys = res.trajectory.map((p) => p.y);
  const minX = Math.min(...xs, -1);
  const maxX = Math.max(...xs, 4);
  const minY = Math.min(...ys, -3);
  const maxY = Math.max(...ys, 2);
  const spanX = Math.max(maxX - minX, 2);
  const spanY = Math.max(maxY - minY, 2);

  const pathD = res.trajectory
    .map((p, i) => {
      const sx = 24 + ((p.x - minX) / spanX) * 372;
      const sy = 148 - ((p.y - minY) / spanY) * 124;
      return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de fuerza de Lorentz y selector de Wien"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 13.1 · Campos cruzados <MathTex tex="\vec{E} \perp \vec{B}" /> y deriva
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Órbita de Larmor y condición del filtro de Wien (<MathTex tex="v = E/B" />)
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setE(Number((vPerp * B).toFixed(1)))}
          className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
        >
          Equilibrar filtro de Wien
        </button>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox="0 0 420 170" className="w-full h-auto block">
          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.4" />
          <text x="14" y="18" fontSize="10" fill="currentColor" fillOpacity="0.65">
            {res.isWienBalanced ? 'Trayectoria rectilínea (qE = qvB)' : 'Trayectoria cicloide / deriva E×B'}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'v_0', val: vPerp, set: setVPerp, min: 1, max: 12, step: 0.5, unit: 'm/s' },
          { label: 'B', val: B, set: setB, min: 0.5, max: 3.0, step: 0.1, unit: 'T' },
          { label: 'E', val: E, set: setE, min: 0, max: 20, step: 0.5, unit: 'V/m' },
        ].map((c) => (
          <div key={c.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex={c.label} /></span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {c.val.toFixed(1)} {c.unit}
              </span>
            </div>
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={c.val}
              onChange={(e) => c.set(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Radio <MathTex tex="r_L" /></div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.larmorRadius.toFixed(2)} m
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Deriva <MathTex tex="E/B" /></div>
          <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            {res.driftSpeed.toFixed(2)} m/s
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Periodo <MathTex tex="T_c" /></div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.periodS.toFixed(2)} s
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 14.1: Ley de Faraday-Lenz en alternador de bobina (Cap. 14)
 * ============================================================================ */
export const FaradayInductionLab: React.FC = () => {
  const [turns, setTurns] = useState(80);
  const [B, setB] = useState(0.4);
  const [omega, setOmega] = useState(25);

  const res = useMemo(() => computeFaradayCoil(turns, B, 150, omega), [turns, B, omega]);

  const W = 440;
  const H = 150;
  const midY = 75;
  const fluxD = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${(24 + (s.angleDeg / 360) * 392).toFixed(1)} ${(midY - s.fluxNorm * 48).toFixed(1)}`)
    .join(' ');
  const emfD = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${(24 + (s.angleDeg / 360) * 392).toFixed(1)} ${(midY - (s.emfV / Math.max(res.peakEmfV, 1)) * 48).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de inducción electromagnética de Faraday"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
          Diagrama interactivo 14.1 · Cuadratura entre flujo <MathTex tex="\Phi_B(t)" /> y fem{' '}
          <MathTex tex="\mathcal{E}(t) = -N\,d\Phi_B/dt" />
        </div>
        <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          Generador de bobina rotatoria (<MathTex tex="A = 150\ \text{cm}^2" />)
        </h4>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
          <line x1="24" y1={midY} x2="416" y2={midY} stroke="currentColor" strokeOpacity="0.2" />
          <path d={fluxD} fill="none" stroke="#3B82F6" strokeWidth="2" strokeDasharray="5 3" />
          <path d={emfD} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
          <text x="30" y="20" fontSize="10" fill="#3B82F6">
            Flujo Φ<tspan dy="2" fontSize="7.5">B</tspan><tspan dy="-2"> (cos ωt)</tspan>
          </text>
          <text x="155" y="20" fontSize="10" fill="var(--accent)">
            Fem inducida ε (sen ωt)
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'N', val: turns, set: setTurns, min: 10, max: 200, step: 10, unit: 'espiras' },
          { label: 'B', val: B, set: setB, min: 0.1, max: 1.2, step: 0.05, unit: 'T' },
          { label: '\\omega', val: omega, set: setOmega, min: 5, max: 80, step: 5, unit: 'rad/s' },
        ].map((c) => (
          <div key={c.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex={c.label} /></span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {c.val} {c.unit}
              </span>
            </div>
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={c.val}
              onChange={(e) => c.set(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Fem pico <MathTex tex="\mathcal{E}_{\max}" /></div>
          <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            {res.peakEmfV.toFixed(2)} V
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Fem eficaz <MathTex tex="\mathcal{E}_{\text{rms}}" /></div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.rmsEmfV.toFixed(2)} V
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Frecuencia <MathTex tex="f" /></div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.frequencyHz.toFixed(2)} Hz
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 15.1: Ley de Snell y Reflexión Interna Total (Cap. 15)
 * ============================================================================ */
export const SnellRefractionLab: React.FC = () => {
  const [n1, setN1] = useState(1.52);
  const [n2, setN2] = useState(1.0);
  const [theta1, setTheta1] = useState(32);

  const res = useMemo(() => computeSnellRefraction(n1, n2, theta1), [n1, n2, theta1]);

  const cx = 210;
  const cy = 95;
  const L = 86;
  const r1 = (theta1 * Math.PI) / 180;
  const incX = cx - L * Math.sin(r1);
  const incY = cy - L * Math.cos(r1);
  const refX = cx + L * Math.sin(r1);
  const refY = cy - L * Math.cos(r1);

  const r2 = res.theta2Deg !== null ? (res.theta2Deg * Math.PI) / 180 : null;
  const trX = r2 !== null ? cx + L * Math.sin(r2) : cx;
  const trY = r2 !== null ? cy + L * Math.cos(r2) : cy;

  return (
    <div
      aria-label="Laboratorio interactivo de Ley de Snell y reflexión interna total"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 15.1 · Ley de Snell <MathTex tex="n_1\sin\theta_1 = n_2\sin\theta_2" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Interfaz dieléctrica, ángulo crítico y reflexión interna total
          </h4>
        </div>
        {res.criticalAngleDeg !== null && (
          <button
            type="button"
            onClick={() => setTheta1(Math.ceil(res.criticalAngleDeg!))}
            className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
          >
            Ir a <MathTex tex="\theta_c" /> ({res.criticalAngleDeg.toFixed(1)}°)
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2">
          <svg viewBox="0 0 420 190" className="w-full h-auto block">
            <rect x="0" y="0" width="420" height={cy} fill="#3B82F6" fillOpacity={0.04 + (n1 - 1) * 0.12} />
            <rect x="0" y={cy} width="420" height={190 - cy} fill="#3B82F6" fillOpacity={0.04 + (n2 - 1) * 0.12} />
            <line x1="0" y1={cy} x2="420" y2={cy} stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
            <line x1={cx} y1="10" x2={cx} y2="180" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="4 3" />

            {/* Incident ray */}
            <line x1={incX} y1={incY} x2={cx} y2={cy} stroke="var(--accent)" strokeWidth="2.8" />
            {/* Reflected ray */}
            <line
              x1={cx}
              y1={cy}
              x2={refX}
              y2={refY}
              stroke="var(--accent)"
              strokeWidth={res.isTotalInternalReflection ? '2.8' : '1.6'}
              strokeOpacity={res.isTotalInternalReflection ? '1' : '0.45'}
            />
            {/* Refracted ray */}
            {!res.isTotalInternalReflection && (
              <line x1={cx} y1={cy} x2={trX} y2={trY} stroke="#EF4444" strokeWidth="2.6" />
            )}
            <text x="12" y="20" fontSize="10" fill="currentColor" fillOpacity="0.7">
              Medio 1 (n<tspan dy="2" fontSize="7.5">1</tspan><tspan dy="-2"> = {n1.toFixed(2)})</tspan>
            </text>
            <text x="12" y="176" fontSize="10" fill="currentColor" fillOpacity="0.7">
              Medio 2 (n<tspan dy="2" fontSize="7.5">2</tspan><tspan dy="-2"> = {n2.toFixed(2)})</tspan>
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-2.5">
          {[
            { label: '\\theta_1', val: theta1, set: setTheta1, min: 0, max: 85, step: 1, unit: '°' },
            { label: 'n_1', val: n1, set: setN1, min: 1.0, max: 2.0, step: 0.02, unit: '' },
            { label: 'n_2', val: n2, set: setN2, min: 1.0, max: 2.0, step: 0.02, unit: '' },
          ].map((c) => (
            <div key={c.label}>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex={c.label} /></span>
                <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                  {c.step < 1 ? c.val.toFixed(2) : c.val}
                  {c.unit}
                </span>
              </div>
              <input
                type="range"
                min={c.min}
                max={c.max}
                step={c.step}
                value={c.val}
                onChange={(e) => c.set(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          ))}

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5 min-w-0">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Refractado <MathTex tex="\theta_2" /></div>
              <div className="font-mono-tabular font-semibold text-[var(--accent)] text-[11px] sm:text-xs leading-snug">
                {res.theta2Deg !== null ? `${res.theta2Deg.toFixed(1)}°` : 'Reflexión total'}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5 min-w-0">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Brewster <MathTex tex="\theta_B" /></div>
              <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {res.brewsterAngleDeg.toFixed(1)}°
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 16.1: Doble rendija de Young con difracción (Cap. 16)
 * ============================================================================ */
export const YoungDiffractionLab: React.FC = () => {
  const [wavelength, setWavelength] = useState(532);
  const [d, setD] = useState(20);
  const [a, setA] = useState(5);

  const res = useMemo(() => computeDoubleSlitPattern(wavelength, d, a), [wavelength, d, a]);
  const maxAng = res.samples[res.samples.length - 1].angleDeg;

  const W = 440;
  const H = 155;
  const mapX = (ang: number) => 22 + ((ang + maxAng) / (2 * maxAng)) * 396;
  const mapY = (val: number) => 132 - val * 108;

  const envD = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${mapX(s.angleDeg).toFixed(1)} ${mapY(s.envelope).toFixed(1)}`)
    .join(' ');
  const intD = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${mapX(s.angleDeg).toFixed(1)} ${mapY(s.intensity).toFixed(1)}`)
    .join(' ');

  return (
    <div
      aria-label="Laboratorio interactivo de doble rendija de Young y difracción"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
          Diagrama interactivo 16.1 · Perfil <MathTex tex="I(\theta) = I_0\cos^2\beta\,(\sin\alpha/\alpha)^2" />
        </div>
        <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          Franjas de interferencia moduladas por la envolvente de difracción
        </h4>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
          <line x1="22" y1="132" x2="418" y2="132" stroke="currentColor" strokeOpacity="0.2" />
          <path d={envD} fill="none" stroke="#9CA3AF" strokeWidth="1.6" strokeDasharray="4 3" />
          <path d={intD} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
          <text x="220" y="148" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.65">
            Ángulo θ (−{maxAng.toFixed(1)}° a +{maxAng.toFixed(1)}°)
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: '\\lambda', val: wavelength, set: setWavelength, min: 400, max: 700, step: 10, unit: 'nm' },
          { label: 'd', val: d, set: setD, min: Math.max(a + 2, 8), max: 40, step: 1, unit: 'µm' },
          { label: 'a', val: a, set: setA, min: 2, max: Math.min(d - 2, 12), step: 1, unit: 'µm' },
        ].map((c) => (
          <div key={c.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex={c.label} /></span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {c.val} {c.unit}
              </span>
            </div>
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={c.val}
              onChange={(e) => c.set(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">1.er máximo Young</div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.firstInterferenceDeg.toFixed(2)}°
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">1.er mínimo difr.</div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.firstDiffractionMinDeg.toFixed(2)}°
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Orden ausente <MathTex tex="d/a" /></div>
          <div className="font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
            m = {res.missingOrder.toFixed(1)}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIDGET 17.1: Relatividad especial y efecto fotoeléctrico (Cap. 17)
 * ============================================================================ */
export const RelativityPhotoLab: React.FC = () => {
  const [tab, setTab] = useState<'relativity' | 'photo'>('relativity');
  const [beta, setBeta] = useState(0.8);
  const [wavelength, setWavelength] = useState(380);
  const [phi, setPhi] = useState(2.28); // Sodium

  const rel = useMemo(() => computeRelativity(beta, 1.0, 100), [beta]);
  const photo = useMemo(() => computePhotoelectric(wavelength, phi), [wavelength, phi]);

  return (
    <div
      aria-label="Laboratorio interactivo de relatividad especial y efecto fotoeléctrico"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 17.1 · Factor <MathTex tex="\gamma" /> y umbral fotoeléctrico
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {tab === 'relativity'
              ? 'Dilatación temporal y contracción de Lorentz'
              : 'Emisión fotoeléctrica y potencial de frenado'}
          </h4>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('relativity')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              tab === 'relativity'
                ? 'bg-[var(--accent)] text-white border-transparent'
                : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
            }`}
          >
            Relatividad
          </button>
          <button
            type="button"
            onClick={() => setTab('photo')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              tab === 'photo'
                ? 'bg-[var(--accent)] text-white border-transparent'
                : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-[#2C2C2E]'
            }`}
          >
            Fotoeléctrico
          </button>
        </div>
      </div>

      {tab === 'relativity' ? (
        <div className="mt-4 space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Rapidez relativa <MathTex tex="\beta = v / c" />
              </span>
              <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {beta.toFixed(3)} c
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.99}
              step={0.01}
              value={beta}
              onChange={(e) => setBeta(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Factor <MathTex tex="\gamma" /></div>
              <div className="mt-0.5 font-mono-tabular font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
                {rel.gamma.toFixed(3)}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">1 año propio</div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {rel.dilatedTimeYears.toFixed(2)} años
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Nave de 100 m</div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {rel.contractedLengthM.toFixed(1)} m
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex="K / (m c^2)" /></div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {rel.kineticOverRestEnergy.toFixed(3)}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  Longitud de onda <MathTex tex="\lambda" />
                </span>
                <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                  {wavelength} nm
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={750}
                step={10}
                value={wavelength}
                onChange={(e) => setWavelength(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                  Función de trabajo <MathTex tex="\phi_0" />
                </span>
                <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                  {phi.toFixed(2)} eV
                </span>
              </div>
              <input
                type="range"
                min={1.8}
                max={5.1}
                step={0.1}
                value={phi}
                onChange={(e) => setPhi(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Fotón <MathTex tex="h f" /></div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {photo.photonEnergyEv.toFixed(2)} eV
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Umbral <MathTex tex="\lambda_0" /></div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {photo.thresholdWavelengthNm.toFixed(0)} nm
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Emisión</div>
              <div className={`mt-0.5 font-semibold ${photo.emitted ? 'text-[var(--accent)]' : 'text-[#EF4444]'}`}>
                {photo.emitted ? 'Activa' : 'Bloqueada'}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
              <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Frenado <MathTex tex="V_0" /></div>
              <div className="mt-0.5 font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {photo.stoppingVoltageV.toFixed(2)} V
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * WIDGET 18.1: Diagnóstico de residuales en mínimos cuadrados (Cap. 18)
 * ============================================================================ */
export const ResidualsFitLab: React.FC = () => {
  const [curvature, setCurvature] = useState(0.28);
  const [noise, setNoise] = useState(0.45);

  const res = useMemo(() => computeLinearVsQuadFit(curvature, noise), [curvature, noise]);

  const maxRes = Math.max(1.5, ...res.points.map((p) => Math.abs(p.residual)));

  return (
    <div
      aria-label="Laboratorio interactivo de ajuste por mínimos cuadrados y diagnóstico de residuales"
      className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Diagrama interactivo 18.1 · Residuales <MathTex tex="r_i = y_i - \hat{y}_i" /> frente a{' '}
            <MathTex tex="R^2" />
          </div>
          <h4 className="mt-0.5 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Por qué un <MathTex tex="R^2" /> alto no basta sin inspeccionar residuales
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setCurvature(0)}
          className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]"
        >
          Modelo lineal exacto
        </button>
      </div>

      <div className="mt-4 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-3">
        <svg viewBox="0 0 440 135" className="w-full h-auto block">
          <line x1="28" y1="68" x2="420" y2="68" stroke="currentColor" strokeOpacity="0.28" strokeDasharray="4 3" />
          {res.points.map((p, idx) => {
            const sx = 40 + (idx / (res.points.length - 1)) * 365;
            const sy = 68 - (p.residual / maxRes) * 50;
            return (
              <g key={idx}>
                <line x1={sx} y1="68" x2={sx} y2={sy} stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1.5" />
                <circle cx={sx} cy={sy} r="4" fill={res.systematicBiasDetected ? '#EF4444' : 'var(--accent)'} />
              </g>
            );
          })}
          <text x="32" y="18" fontSize="10" fill="currentColor" fillOpacity="0.65">
            Residuales r<tspan dy="2" fontSize="7.5">i</tspan>
          </text>
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Curvatura cuadrática oculta <MathTex tex="c_2" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {curvature.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.6}
            step={0.02}
            value={curvature}
            onChange={(e) => setCurvature(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
              Ruido aleatorio <MathTex tex="\sigma" />
            </span>
            <span className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
              {noise.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1.2}
            step={0.05}
            value={noise}
            onChange={(e) => setNoise(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]"><MathTex tex="R^2" /> lineal</div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.rSquared.toFixed(4)}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">RMSE</div>
          <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            {res.rmse.toFixed(3)}
          </div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-2.5">
          <div className="text-[#6E6E73] dark:text-[#A1A1A6]">Diagnóstico</div>
          <div className={`font-semibold ${res.systematicBiasDetected ? 'text-[#EF4444]' : 'text-[var(--accent)]'}`}>
            {res.systematicBiasDetected ? 'Sesgo sistemático' : 'Ruido aleatorio'}
          </div>
        </div>
      </div>
    </div>
  );
};
