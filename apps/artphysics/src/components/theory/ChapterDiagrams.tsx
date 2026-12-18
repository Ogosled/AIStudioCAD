import React from 'react';

export type ChapterDiagramId =
  | 'diag-ch2-curvilinear'
  | 'diag-ch3-noninertial'
  | 'diag-ch4-potential-well'
  | 'diag-ch5-cm-rolling'
  | 'diag-ch6-hohmann-kepler'
  | 'diag-ch7-resonance-curve'
  | 'diag-ch8-wave-packet'
  | 'diag-ch9-pipe-harmonics'
  | 'diag-ch10-maxwell-boltzmann'
  | 'diag-ch11-carnot-ts'
  | 'diag-ch12-dipole-field'
  | 'diag-ch13-helix-ampere'
  | 'diag-ch14-em-wave'
  | 'diag-ch15-ray-tracing'
  | 'diag-ch16-thin-film'
  | 'diag-ch17-minkowski-cone'
  | 'diag-ch18-homography';

const Frame: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => (
  <svg
    viewBox="0 0 640 360"
    role="img"
    aria-label={label}
    className="w-full h-full block bg-white dark:bg-[#141416] text-[#1D1D1F] dark:text-[#F5F5F7]"
  >
    <defs>
      <marker id="arr-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
      </marker>
      <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#3B82F6" />
      </marker>
      <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
      </marker>
      <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#EF4444" />
      </marker>
      <marker id="arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" fillOpacity="0.55" />
      </marker>
    </defs>
    {children}
  </svg>
);

export const ChapterSchematicDiagram: React.FC<{ id: ChapterDiagramId; alt: string }> = ({ id, alt }) => {
  switch (id) {
    case 'diag-ch2-curvilinear':
      return (
        <Frame label={alt}>
          {/* Trajectory curve + osculating circle */}
          <path d="M 70 290 C 160 110, 360 75, 560 190" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.5" strokeDasharray="6 5" />
          <circle cx="320" cy="235" r="110" fill="var(--accent)" fillOpacity="0.05" stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="320" y1="235" x2="290" y2="129" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
          <text x="312" y="196" fontSize="13" fill="currentColor" fillOpacity="0.75">ρ (radio de curvatura)</text>
          <circle cx="320" cy="235" r="4" fill="currentColor" fillOpacity="0.5" />
          <text x="330" y="242" fontSize="12" fill="currentColor" fillOpacity="0.65">Centro osculador C</text>
          {/* Particle P */}
          <circle cx="290" cy="129" r="6.5" fill="var(--accent)" stroke="#FFF" strokeWidth="2" />
          {/* Tangent acceleration a_t */}
          <line x1="290" y1="129" x2="415" y2="95" stroke="var(--accent)" strokeWidth="3" markerEnd="url(#arr-accent)" />
          <text x="424" y="94" fontSize="14" fontWeight="600" fill="var(--accent)">
            a<tspan dy="3" fontSize="10">t</tspan><tspan dy="-3"> = dv/dt (tangencial)</tspan>
          </text>
          {/* Normal acceleration a_n */}
          <line x1="290" y1="129" x2="314" y2="213" stroke="#3B82F6" strokeWidth="3" markerEnd="url(#arr-blue)" />
          <text x="150" y="192" fontSize="14" fontWeight="600" fill="#3B82F6">
            a<tspan dy="3" fontSize="10">n</tspan><tspan dy="-3"> = v²/ρ (centrípeta)</tspan>
          </text>
          {/* Total acceleration */}
          <line x1="290" y1="129" x2="439" y2="179" stroke="#EF4444" strokeWidth="2.8" markerEnd="url(#arr-red)" />
          <line x1="415" y1="95" x2="439" y2="179" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
          <line x1="314" y1="213" x2="439" y2="179" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
          <text x="450" y="184" fontSize="14" fontWeight="700" fill="#EF4444">a total</text>
          <text x="40" y="34" fontSize="13" fontWeight="600" fill="currentColor" fillOpacity="0.7">Descomposición intrínseca de Frenet-Serret en trayectoria curva</text>
        </Frame>
      );

    case 'diag-ch3-noninertial':
      return (
        <Frame label={alt}>
          {/* Rotating disk */}
          <circle cx="230" cy="190" r="126" fill="var(--accent)" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2" />
          <circle cx="230" cy="190" r="5" fill="currentColor" />
          {/* Rotation arrow */}
          <path d="M 118 110 A 136 136 0 0 1 200 58" fill="none" stroke="var(--accent)" strokeWidth="2.5" markerEnd="url(#arr-accent)" />
          <text x="95" y="84" fontSize="13" fontWeight="600" fill="var(--accent)">ω (antihorario)</text>
          {/* Inertial straight path */}
          <line x1="230" y1="190" x2="340" y2="132" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#arr-ink)" />
          <text x="348" y="130" fontSize="12" fill="currentColor" fillOpacity="0.7">Trayectoria inercial (recta)</text>
          {/* Apparent curved path in rotating frame */}
          <path d="M 230 190 Q 290 185 326 245" fill="none" stroke="#EF4444" strokeWidth="3" markerEnd="url(#arr-red)" />
          <text x="340" y="252" fontSize="13" fontWeight="600" fill="#EF4444">Trayectoria aparente (marco rotante)</text>
          {/* Forces at midpoint */}
          <circle cx="288" cy="198" r="5.5" fill="#EF4444" />
          <line x1="288" y1="198" x2="352" y2="205" stroke="#3B82F6" strokeWidth="2.5" markerEnd="url(#arr-blue)" />
          <text x="362" y="209" fontSize="12" fontWeight="600" fill="#3B82F6">F centrífuga = m ω² r</text>
          <line x1="288" y1="198" x2="275" y2="262" stroke="#D97706" strokeWidth="2.5" markerEnd="url(#arr-amber)" />
          <text x="158" y="284" fontSize="12" fontWeight="600" fill="#D97706">F Coriolis = −2 m (ω × v&apos;)</text>
          <text x="36" y="32" fontSize="13" fontWeight="600" fill="currentColor" fillOpacity="0.7">Fuerzas ficticias sobre un disco rotante (vista cenital)</text>
        </Frame>
      );

    case 'diag-ch4-potential-well': {
      const pts: string[] = [];
      for (let i = 0; i <= 140; i++) {
        const u = -2.2 + (i / 140) * 5.2;
        const U = 0.25 * u * u * u * u - 0.55 * u * u * u - 0.7 * u * u + 1.2 * u + 1.4;
        const x = 60 + (i / 140) * 530;
        const y = 290 - Math.min(4.2, Math.max(0.1, U)) * 56;
        pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      return (
        <Frame label={alt}>
          <line x1="56" y1="305" x2="600" y2="305" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <line x1="56" y1="305" x2="56" y2="36" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          {/* Forbidden region tint */}
          <rect x="58" y="185" width="535" height="118" fill="var(--accent)" fillOpacity="0.04" />
          {/* Energy level E */}
          <line x1="56" y1="185" x2="585" y2="185" stroke="#EF4444" strokeWidth="2" strokeDasharray="6 4" />
          <text x="588" y="189" textAnchor="end" fontSize="12" fontWeight="600" fill="#EF4444">Energía mecánica E</text>
          {/* Potential curve U(x) */}
          <path d={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" />
          {/* Equilibria markers */}
          <circle cx="195" cy="257" r="5" fill="var(--accent)" />
          <text x="195" y="280" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">Mínimo estable</text>
          <circle cx="348" cy="175" r="5" fill="#D97706" />
          <text x="348" y="156" textAnchor="middle" fontSize="11" fontWeight="600" fill="#D97706">Equilibrio inestable</text>
          <circle cx="480" cy="240" r="5" fill="var(--accent)" />
          <text x="480" y="264" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">Pozo estable</text>
          {/* K(x) bracket */}
          <line x1="195" y1="185" x2="195" y2="253" stroke="#3B82F6" strokeWidth="2.2" markerStart="url(#arr-blue)" markerEnd="url(#arr-blue)" />
          <text x="206" y="224" fontSize="12" fontWeight="600" fill="#3B82F6">K = E − U(x)</text>
          <text x="68" y="50" fontSize="13" fontWeight="600" fill="currentColor" fillOpacity="0.75">U(x)</text>
          <text x="595" y="328" textAnchor="end" fontSize="13" fill="currentColor" fillOpacity="0.7">Posición x</text>
          <text x="348" y="344" textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity="0.6">Puntos de retorno donde E = U(x) y barreras clásicamente prohibidas (E &lt; U)</text>
        </Frame>
      );
    }

    case 'diag-ch5-cm-rolling':
      return (
        <Frame label={alt}>
          {/* 3 wheels: Translation + Rotation = Rolling */}
          {[
            { cx: 110, title: 'Traslación pura', top: 'v', mid: 'v', bot: 'v', topL: 42, midL: 42, botL: 42 },
            { cx: 310, title: 'Rotación pura', top: '+ωR', mid: '0', bot: '−ωR', topL: 42, midL: 0, botL: -42 },
            { cx: 515, title: 'Rodadura sin desliz.', top: '2 v', mid: 'v', bot: '0', topL: 72, midL: 42, botL: 0 },
          ].map((w, i) => (
            <g key={w.title}>
              <circle cx={w.cx} cy="190" r="66" fill="var(--accent)" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.2" />
              <circle cx={w.cx} cy="190" r="4" fill="currentColor" />
              <line x1={w.cx - 82} y1="256" x2={w.cx + 82} y2="256" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
              {/* Top vector */}
              <line x1={w.cx} y1="124" x2={w.cx + w.topL} y2="124" stroke="var(--accent)" strokeWidth="2.8" markerEnd="url(#arr-accent)" />
              <text x={w.cx + w.topL + 8} y="128" fontSize="12" fontWeight="600" fill="var(--accent)">{w.top}</text>
              {/* Mid vector */}
              {w.midL > 0 && (
                <line x1={w.cx} y1="190" x2={w.cx + w.midL} y2="190" stroke="#3B82F6" strokeWidth="2.8" markerEnd="url(#arr-blue)" />
              )}
              <text x={w.cx + w.midL + 8} y="194" fontSize="12" fontWeight="600" fill="#3B82F6">{w.mid}</text>
              {/* Bottom vector */}
              {w.botL !== 0 ? (
                <line x1={w.cx} y1="256" x2={w.cx + w.botL} y2="256" stroke="#EF4444" strokeWidth="2.8" markerEnd="url(#arr-red)" />
              ) : (
                <circle cx={w.cx} cy="256" r="5" fill="#EF4444" />
              )}
              <text x={w.cx + (w.botL < 0 ? w.botL - 36 : 12)} y="278" fontSize="12" fontWeight="600" fill="#EF4444">
                v<tspan dy="2" fontSize="9">contacto</tspan><tspan dy="-2"> = {w.bot}</tspan>
              </text>
              <text x={w.cx} y="74" textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor">{w.title}</text>
              {i === 0 && <text x="210" y="196" textAnchor="middle" fontSize="24" fontWeight="700" fill="currentColor" fillOpacity="0.5">+</text>}
              {i === 1 && <text x="412" y="196" textAnchor="middle" fontSize="24" fontWeight="700" fill="currentColor" fillOpacity="0.5">=</text>}
            </g>
          ))}
          <text x="320" y="330" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.65">
            Condición cinemática de rodadura pura: v<tspan dy="2" fontSize="9">cm</tspan><tspan dy="-2"> = ω R → el punto de contacto está instantáneamente en reposo</tspan>
          </text>
        </Frame>
      );

    case 'diag-ch6-hohmann-kepler':
      return (
        <Frame label={alt}>
          {/* Inner orbit r1 */}
          <circle cx="265" cy="185" r="58" fill="none" stroke="#3B82F6" strokeWidth="2" />
          {/* Outer orbit r2 */}
          <circle cx="265" cy="185" r="142" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
          {/* Hohmann transfer semi-ellipse from (265-58,185) to (265+142,185): center x = (207+407)/2 = 307, a=100, b=90 */}
          <path d="M 207 185 A 100 90 0 0 1 407 185" fill="none" stroke="var(--accent)" strokeWidth="3.2" />
          <path d="M 207 185 A 100 90 0 0 0 407 185" fill="none" stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="1.8" strokeDasharray="5 4" />
          {/* Central star/planet */}
          <circle cx="265" cy="185" r="13" fill="#F59E0B" />
          {/* Impulses */}
          <circle cx="207" cy="185" r="5.5" fill="var(--accent)" />
          <line x1="207" y1="185" x2="207" y2="128" stroke="#EF4444" strokeWidth="2.6" markerEnd="url(#arr-red)" />
          <text x="108" y="132" fontSize="12" fontWeight="600" fill="#EF4444">Impulso 1 (Δv<tspan dy="2" fontSize="9">1</tspan><tspan dy="-2">)</tspan></text>
          <circle cx="407" cy="185" r="5.5" fill="var(--accent)" />
          <line x1="407" y1="185" x2="407" y2="242" stroke="#EF4444" strokeWidth="2.6" markerEnd="url(#arr-red)" />
          <text x="418" y="242" fontSize="12" fontWeight="600" fill="#EF4444">Impulso 2 (Δv<tspan dy="2" fontSize="9">2</tspan><tspan dy="-2">)</tspan></text>
          {/* Labels */}
          <text x="435" y="100" fontSize="13" fontWeight="600" fill="var(--accent)">Elipse de Hohmann</text>
          <text x="435" y="120" fontSize="12" fill="currentColor" fillOpacity="0.7">a<tspan dy="2" fontSize="9">t</tspan><tspan dy="-2"> = (r</tspan><tspan dy="2" fontSize="9">1</tspan><tspan dy="-2"> + r</tspan><tspan dy="2" fontSize="9">2</tspan><tspan dy="-2">) / 2</tspan></text>
          <text x="265" y="144" textAnchor="middle" fontSize="11" fill="#3B82F6">r<tspan dy="2" fontSize="8">1</tspan></text>
          <text x="265" y="344" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.65">
            Transferencia orbital bitangente de mínimo consumo energético entre órbitas circulares coplanares
          </text>
        </Frame>
      );

    case 'diag-ch7-resonance-curve': {
      const makeCurve = (zeta: number) => {
        const p: string[] = [];
        for (let i = 0; i <= 140; i++) {
          const r = (i / 140) * 2.4;
          const amp = 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
          const x = 66 + (r / 2.4) * 510;
          const y = 292 - Math.min(4.6, amp) * 52;
          p.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        return p.join(' ');
      };
      return (
        <Frame label={alt}>
          <line x1="66" y1="292" x2="590" y2="292" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <line x1="66" y1="292" x2="66" y2="38" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          {/* Resonance vertical line omega/omega0 = 1 */}
          <line x1={66 + (1 / 2.4) * 510} y1="45" x2={66 + (1 / 2.4) * 510} y2="292" stroke="currentColor" strokeOpacity="0.22" strokeDasharray="4 4" />
          <path d={makeCurve(0.12)} fill="none" stroke="var(--accent)" strokeWidth="3" />
          <path d={makeCurve(0.28)} fill="none" stroke="#3B82F6" strokeWidth="2.4" />
          <path d={makeCurve(0.6)} fill="none" stroke="#D97706" strokeWidth="2.2" />
          <text x="320" y="72" fontSize="12" fontWeight="600" fill="var(--accent)">ζ = 0.12 (pico agudo, Q alto)</text>
          <text x="355" y="168" fontSize="12" fontWeight="600" fill="#3B82F6">ζ = 0.28</text>
          <text x="380" y="232" fontSize="12" fontWeight="600" fill="#D97706">ζ = 0.60</text>
          <text x={66 + (1 / 2.4) * 510} y="314" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">ω = ω<tspan dy="2" fontSize="9">0</tspan></text>
          <text x="588" y="314" textAnchor="end" fontSize="12" fill="currentColor" fillOpacity="0.7">Razón ω / ω<tspan dy="2" fontSize="9">0</tspan></text>
          <text x="76" y="48" fontSize="12" fontWeight="600" fill="currentColor" fillOpacity="0.75">A(ω) / A<tspan dy="2" fontSize="9">est</tspan></text>
        </Frame>
      );
    }

    case 'diag-ch8-wave-packet': {
      const carrier: string[] = [];
      const envUp: string[] = [];
      const envDn: string[] = [];
      for (let i = 0; i <= 220; i++) {
        const u = -3.5 + (i / 220) * 7.0;
        const env = Math.exp(-0.55 * u * u);
        const yVal = env * Math.cos(10 * u);
        const x = 50 + (i / 220) * 540;
        carrier.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(190 - yVal * 105).toFixed(1)}`);
        envUp.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(190 - env * 105).toFixed(1)}`);
        envDn.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(190 + env * 105).toFixed(1)}`);
      }
      return (
        <Frame label={alt}>
          <line x1="40" y1="190" x2="600" y2="190" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d={envUp.join(' ')} fill="none" stroke="#3B82F6" strokeWidth="2" strokeDasharray="6 4" />
          <path d={envDn.join(' ')} fill="none" stroke="#3B82F6" strokeWidth="2" strokeDasharray="6 4" />
          <path d={carrier.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
          {/* Velocity arrows */}
          <line x1="340" y1="68" x2="455" y2="68" stroke="#3B82F6" strokeWidth="2.8" markerEnd="url(#arr-blue)" />
          <text x="464" y="72" fontSize="12" fontWeight="600" fill="#3B82F6">v<tspan dy="2" fontSize="9">g</tspan><tspan dy="-2"> = dω/dk (envolvente)</tspan></text>
          <line x1="320" y1="125" x2="485" y2="125" stroke="var(--accent)" strokeWidth="2.5" markerEnd="url(#arr-accent)" />
          <text x="492" y="129" fontSize="12" fontWeight="600" fill="var(--accent)">v<tspan dy="2" fontSize="9">p</tspan><tspan dy="-2"> = ω/k (crestas)</tspan></text>
          <text x="320" y="335" textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity="0.65">
            Paquete de ondas en medio dispersivo: energía e información viajan a velocidad de grupo v<tspan dy="2" fontSize="9">g</tspan>
          </text>
        </Frame>
      );
    }

    case 'diag-ch9-pipe-harmonics':
      return (
        <Frame label={alt}>
          {/* Left column: Open-open pipe n=1,2,3 */}
          <text x="170" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Tubo abierto-abierto (n = 1, 2, 3)</text>
          {[1, 2, 3].map((n, idx) => {
            const y0 = 90 + idx * 86;
            const p1: string[] = [];
            const p2: string[] = [];
            for (let i = 0; i <= 80; i++) {
              const u = i / 80;
              const val = Math.cos(n * Math.PI * u) * 24;
              const x = 50 + u * 240;
              p1.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(y0 - val).toFixed(1)}`);
              p2.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(y0 + val).toFixed(1)}`);
            }
            return (
              <g key={n}>
                <line x1="50" y1={y0 - 28} x2="290" y2={y0 - 28} stroke="currentColor" strokeWidth="2" />
                <line x1="50" y1={y0 + 28} x2="290" y2={y0 + 28} stroke="currentColor" strokeWidth="2" />
                <path d={p1.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.4" />
                <path d={p2.join(' ')} fill="none" stroke="var(--accent)" strokeOpacity="0.4" strokeWidth="1.8" strokeDasharray="4 3" />
                <text x="34" y={y0 + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--accent)">n={n}</text>
              </g>
            );
          })}
          {/* Right column: Closed-open pipe n=1,3,5 */}
          <text x="480" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Tubo cerrado-abierto (n = 1, 3, 5)</text>
          {[1, 3, 5].map((n, idx) => {
            const y0 = 90 + idx * 86;
            const p1: string[] = [];
            const p2: string[] = [];
            for (let i = 0; i <= 80; i++) {
              const u = i / 80;
              const val = Math.sin((n * Math.PI * u) / 2) * 24;
              const x = 360 + u * 240;
              p1.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(y0 - val).toFixed(1)}`);
              p2.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(y0 + val).toFixed(1)}`);
            }
            return (
              <g key={n}>
                <line x1="360" y1={y0 - 28} x2="600" y2={y0 - 28} stroke="currentColor" strokeWidth="2" />
                <line x1="360" y1={y0 + 28} x2="600" y2={y0 + 28} stroke="currentColor" strokeWidth="2" />
                <line x1="360" y1={y0 - 28} x2="360" y2={y0 + 28} stroke="currentColor" strokeWidth="3.5" />
                <path d={p1.join(' ')} fill="none" stroke="#3B82F6" strokeWidth="2.4" />
                <path d={p2.join(' ')} fill="none" stroke="#3B82F6" strokeOpacity="0.4" strokeWidth="1.8" strokeDasharray="4 3" />
                <text x="348" y={y0 + 4} textAnchor="end" fontSize="11" fontWeight="600" fill="#3B82F6">n={n}</text>
              </g>
            );
          })}
          <text x="320" y="338" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Envolventes de desplazamiento s(x): antinodos en extremos abiertos y nodos en extremos rígidos cerrados
          </text>
        </Frame>
      );

    case 'diag-ch10-maxwell-boltzmann': {
      const makeMB = (T: number) => {
        const pts: string[] = [];
        const a = 0.00338 / (T / 300); // scale for N2-like gas
        for (let i = 0; i <= 140; i++) {
          const v = (i / 140) * 1400;
          const x = 60 + (v / 1400) * 530;
          const fv = Math.pow(a, 1.5) * v * v * Math.exp(-a * (v / 35) * (v / 35) * 420);
          // normalized directly for clean textbook shape:
          const u = v / Math.sqrt(T * 820);
          const density = (4 / Math.sqrt(Math.PI)) * u * u * Math.exp(-u * u) / Math.sqrt(T / 300);
          const y = 296 - density * 230;
          void fv;
          pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        return pts.join(' ');
      };
      return (
        <Frame label={alt}>
          <line x1="60" y1="296" x2="595" y2="296" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <line x1="60" y1="296" x2="60" y2="38" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <path d={makeMB(200)} fill="none" stroke="#3B82F6" strokeWidth="2.8" />
          <path d={makeMB(450)} fill="none" stroke="var(--accent)" strokeWidth="2.8" />
          <path d={makeMB(900)} fill="none" stroke="#EF4444" strokeWidth="2.6" />
          <text x="195" y="74" fontSize="12" fontWeight="600" fill="#3B82F6">T = 200 K</text>
          <text x="305" y="138" fontSize="12" fontWeight="600" fill="var(--accent)">T = 450 K</text>
          <text x="455" y="198" fontSize="12" fontWeight="600" fill="#EF4444">T = 900 K</text>
          <text x="72" y="50" fontSize="12" fontWeight="600" fill="currentColor" fillOpacity="0.75">f(v)</text>
          <text x="590" y="320" textAnchor="end" fontSize="12" fill="currentColor" fillOpacity="0.7">Rapidez molecular v (m/s)</text>
          <text x="320" y="342" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            El área bajo cada curva es 1; al subir T la distribución se ensancha y el pico v<tspan dy="2" fontSize="8.5">p</tspan><tspan dy="-2"> se corre hacia velocidades mayores</tspan>
          </text>
        </Frame>
      );
    }

    case 'diag-ch11-carnot-ts':
      return (
        <Frame label={alt}>
          {/* Left: P-V Carnot */}
          <text x="165" y="34" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Diagrama P-V</text>
          <line x1="50" y1="286" x2="290" y2="286" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <line x1="50" y1="286" x2="50" y2="56" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <path d="M 96 98 Q 145 128 195 144 Q 218 195 250 236 Q 190 226 142 204 Q 114 152 96 98 Z" fill="var(--accent)" fillOpacity="0.14" />
          <path d="M 96 98 Q 145 128 195 144" fill="none" stroke="#EF4444" strokeWidth="3" />
          <path d="M 195 144 Q 218 195 250 236" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="M 250 236 Q 190 226 142 204" fill="none" stroke="#3B82F6" strokeWidth="3" />
          <path d="M 142 204 Q 114 152 96 98" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <text x="155" y="114" fontSize="11" fontWeight="600" fill="#EF4444">Isoterma T<tspan dy="2" fontSize="8">H</tspan><tspan dy="-2"> (Q</tspan><tspan dy="2" fontSize="8">H</tspan><tspan dy="-2">)</tspan></text>
          <text x="168" y="254" fontSize="11" fontWeight="600" fill="#3B82F6">Isoterma T<tspan dy="2" fontSize="8">C</tspan><tspan dy="-2"> (Q</tspan><tspan dy="2" fontSize="8">C</tspan><tspan dy="-2">)</tspan></text>
          <text x="170" y="184" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)">W neto</text>
          <text x="285" y="305" textAnchor="end" fontSize="12" fill="currentColor" fillOpacity="0.7">V</text>
          <text x="60" y="68" fontSize="12" fill="currentColor" fillOpacity="0.7">P</text>

          {/* Right: T-S Carnot (rectangle!) */}
          <text x="480" y="34" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Diagrama T-S</text>
          <line x1="360" y1="286" x2="600" y2="286" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <line x1="360" y1="286" x2="360" y2="56" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" markerEnd="url(#arr-ink)" />
          <rect x="415" y="102" width="136" height="106" fill="var(--accent)" fillOpacity="0.16" stroke="currentColor" strokeWidth="2.2" />
          <line x1="415" y1="102" x2="551" y2="102" stroke="#EF4444" strokeWidth="3.5" />
          <line x1="415" y1="208" x2="551" y2="208" stroke="#3B82F6" strokeWidth="3.5" />
          <text x="405" y="106" textAnchor="end" fontSize="12" fontWeight="600" fill="#EF4444">T<tspan dy="2" fontSize="8.5">H</tspan></text>
          <text x="405" y="212" textAnchor="end" fontSize="12" fontWeight="600" fill="#3B82F6">T<tspan dy="2" fontSize="8.5">C</tspan></text>
          <text x="483" y="160" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)">W = (T<tspan dy="2" fontSize="8.5">H</tspan><tspan dy="-2">−T</tspan><tspan dy="2" fontSize="8.5">C</tspan><tspan dy="-2">)ΔS</tspan></text>
          <text x="595" y="305" textAnchor="end" fontSize="12" fill="currentColor" fillOpacity="0.7">Entropía S</text>
          <text x="370" y="68" fontSize="12" fill="currentColor" fillOpacity="0.7">T</text>
          <text x="320" y="338" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            En coordenadas T-S el ciclo de Carnot es un rectángulo exacto cuya fracción útil es η<tspan dy="2" fontSize="8.5">C</tspan><tspan dy="-2"> = 1 − T</tspan><tspan dy="2" fontSize="8.5">C</tspan><tspan dy="-2">/T</tspan><tspan dy="2" fontSize="8.5">H</tspan>
          </text>
        </Frame>
      );

    case 'diag-ch12-dipole-field':
      return (
        <Frame label={alt}>
          {/* Field lines between +q (220,180) and -q (420,180) */}
          <line x1="234" y1="180" x2="404" y2="180" stroke="var(--accent)" strokeWidth="2.4" markerEnd="url(#arr-accent)" />
          {[55, 110, 165].map((h) => (
            <React.Fragment key={h}>
              <path d={`M 220 180 C 260 ${180 - h}, 380 ${180 - h}, 420 180`} fill="none" stroke="var(--accent)" strokeWidth="2" />
              <path d={`M 220 180 C 260 ${180 + h}, 380 ${180 + h}, 420 180`} fill="none" stroke="var(--accent)" strokeWidth="2" />
            </React.Fragment>
          ))}
          {/* Equipotential dashed curves */}
          <line x1="320" y1="28" x2="320" y2="332" stroke="#3B82F6" strokeWidth="1.8" strokeDasharray="5 4" />
          {[36, 66].map((r) => (
            <React.Fragment key={r}>
              <circle cx={220 - r * 0.18} cy="180" r={r} fill="none" stroke="#3B82F6" strokeOpacity="0.65" strokeWidth="1.6" strokeDasharray="4 4" />
              <circle cx={420 + r * 0.18} cy="180" r={r} fill="none" stroke="#3B82F6" strokeOpacity="0.65" strokeWidth="1.6" strokeDasharray="4 4" />
            </React.Fragment>
          ))}
          <circle cx="220" cy="180" r="14" fill="#EF4444" />
          <text x="220" y="185" textAnchor="middle" fontSize="14" fontWeight="700" fill="#FFF">+q</text>
          <circle cx="420" cy="180" r="14" fill="#3B82F6" />
          <text x="420" y="185" textAnchor="middle" fontSize="14" fontWeight="700" fill="#FFF">−q</text>
          <text x="330" y="46" fontSize="12" fontWeight="600" fill="#3B82F6">Plano equipotencial V = 0</text>
          <text x="320" y="344" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Las líneas de campo eléctrico E = −∇V (continuas) cortan ortogonalmente a las equipotenciales (punteadas)
          </text>
        </Frame>
      );

    case 'diag-ch13-helix-ampere': {
      const helix: string[] = [];
      for (let i = 0; i <= 220; i++) {
        const t = (i / 220) * 6 * Math.PI;
        const x = 90 + t * 24 + Math.cos(t) * 18;
        const y = 185 + Math.sin(t) * 64;
        helix.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      return (
        <Frame label={alt}>
          {/* Uniform B field arrows */}
          {[95, 185, 275].map((y) => (
            <line key={y} x1="55" y1={y} x2="585" y2={y} stroke="#3B82F6" strokeOpacity="0.28" strokeWidth="2" markerEnd="url(#arr-blue)" />
          ))}
          <text x="585" y="84" textAnchor="end" fontSize="13" fontWeight="700" fill="#3B82F6">Campo magnético uniforme B</text>
          <path d={helix.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" />
          {/* Pitch annotation */}
          <line x1="230" y1="278" x2="380" y2="278" stroke="currentColor" strokeWidth="1.6" markerStart="url(#arr-ink)" markerEnd="url(#arr-ink)" />
          <text x="305" y="298" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">Paso helicoidal p = v<tspan dy="2" fontSize="9">∥</tspan><tspan dy="-2"> T</tspan><tspan dy="2" fontSize="9">c</tspan></text>
          {/* Radius annotation */}
          <line x1="258" y1="185" x2="258" y2="122" stroke="#EF4444" strokeWidth="2.2" markerEnd="url(#arr-red)" />
          <text x="268" y="156" fontSize="12" fontWeight="600" fill="#EF4444">r<tspan dy="2" fontSize="9">L</tspan><tspan dy="-2"> = m v</tspan><tspan dy="2" fontSize="9">⊥</tspan><tspan dy="-2"> / (|q| B)</tspan></text>
          <text x="320" y="340" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Movimiento helicoidal: v<tspan dy="2" fontSize="8.5">∥</tspan><tspan dy="-2"> permanece constante mientras v</tspan><tspan dy="2" fontSize="8.5">⊥</tspan><tspan dy="-2"> gira a frecuencia ciclotrónica ω</tspan><tspan dy="2" fontSize="8.5">c</tspan>
          </text>
        </Frame>
      );
    }

    case 'diag-ch14-em-wave': {
      const eWave: string[] = [];
      const bWave: string[] = [];
      const bars: React.ReactNode[] = [];
      for (let i = 0; i <= 140; i++) {
        const u = (i / 140) * 4 * Math.PI;
        const x = 70 + (i / 140) * 490;
        const s = Math.sin(u);
        const ey = 185 - s * 88;
        const bx = x - s * 36;
        const by = 185 + s * 42;
        eWave.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${ey.toFixed(1)}`);
        bWave.push(`${i === 0 ? 'M' : 'L'} ${bx.toFixed(1)} ${by.toFixed(1)}`);
        if (i % 10 === 0 && Math.abs(s) > 0.15) {
          bars.push(
            <line key={`e${i}`} x1={x} y1="185" x2={x} y2={ey} stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1.5" />,
            <line key={`b${i}`} x1={x} y1="185" x2={bx} y2={by} stroke="#3B82F6" strokeOpacity="0.45" strokeWidth="1.5" />
          );
        }
      }
      return (
        <Frame label={alt}>
          <line x1="56" y1="185" x2="590" y2="185" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" markerEnd="url(#arr-ink)" />
          {bars}
          <path d={eWave.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" />
          <path d={bWave.join(' ')} fill="none" stroke="#3B82F6" strokeWidth="2.8" />
          <text x="148" y="82" fontSize="13" fontWeight="700" fill="var(--accent)">E(x, t) (plano vertical)</text>
          <text x="140" y="266" fontSize="13" fontWeight="700" fill="#3B82F6">B(x, t) (plano horizontal)</text>
          <text x="588" y="172" textAnchor="end" fontSize="13" fontWeight="700" fill="#EF4444">Propagación S = (E × B)/μ<tspan dy="2" fontSize="9">0</tspan> →</text>
          <text x="320" y="338" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Onda electromagnética plana en el vacío: E y B oscilan en fase, perpendiculares entre sí y a la dirección c
          </text>
        </Frame>
      );
    }

    case 'diag-ch15-ray-tracing':
      return (
        <Frame label={alt}>
          {/* Optical axis */}
          <line x1="36" y1="190" x2="604" y2="190" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          {/* Converging lens at x=310 */}
          <path d="M 310 62 Q 332 190 310 318 Q 288 190 310 62 Z" fill="#3B82F6" fillOpacity="0.14" stroke="#3B82F6" strokeWidth="2.2" />
          {/* Foci at x=210 and x=410 (f=100) */}
          <circle cx="210" cy="190" r="4" fill="currentColor" />
          <text x="210" y="212" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">F</text>
          <circle cx="410" cy="190" r="4" fill="currentColor" />
          <text x="410" y="212" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">F&apos;</text>
          {/* Object at x=120 (s=190 -> s'=190*100/90=211 -> x_img = 521, m=-1.11 -> y_img=190+90=280) */}
          <line x1="120" y1="190" x2="120" y2="110" stroke="currentColor" strokeWidth="3.2" markerEnd="url(#arr-ink)" />
          <text x="120" y="96" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">Objeto (s)</text>
          {/* Ray 1: parallel -> through F' */}
          <polyline points="120,110 310,110 521,279" fill="none" stroke="var(--accent)" strokeWidth="2.3" />
          {/* Ray 2: through center */}
          <line x1="120" y1="110" x2="521" y2="279" stroke="#D97706" strokeWidth="2.1" />
          {/* Ray 3: through F -> parallel */}
          <polyline points="120,110 310,279 521,279" fill="none" stroke="#EF4444" strokeWidth="2.1" />
          {/* Real inverted image */}
          <line x1="521" y1="190" x2="521" y2="279" stroke="#EF4444" strokeWidth="3.2" markerEnd="url(#arr-red)" />
          <text x="521" y="302" textAnchor="middle" fontSize="12" fontWeight="600" fill="#EF4444">Imagen real (s&apos;)</text>
          <text x="320" y="344" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Trazado de los tres rayos principales en una lente convergente delgada (s &gt; f → imagen real invertida)
          </text>
        </Frame>
      );

    case 'diag-ch16-thin-film':
      return (
        <Frame label={alt}>
          {/* Air / Film / Glass layers */}
          <rect x="40" y="135" width="560" height="90" fill="#3B82F6" fillOpacity="0.14" />
          <rect x="40" y="225" width="560" height="75" fill="currentColor" fillOpacity="0.06" />
          <line x1="40" y1="135" x2="600" y2="135" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" />
          <line x1="40" y1="225" x2="600" y2="225" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" />
          {/* Incident ray */}
          <line x1="110" y1="42" x2="220" y2="135" stroke="var(--accent)" strokeWidth="2.8" markerEnd="url(#arr-accent)" />
          {/* Ray 1 reflected at top */}
          <line x1="220" y1="135" x2="330" y2="42" stroke="var(--accent)" strokeWidth="2.6" markerEnd="url(#arr-accent)" />
          <text x="336" y="54" fontSize="12" fontWeight="600" fill="var(--accent)">Rayo 1 (salto π)</text>
          {/* Refracted -> reflected bottom -> exits */}
          <polyline points="220,135 280,225 340,135" fill="none" stroke="#EF4444" strokeWidth="2.4" />
          <line x1="340" y1="135" x2="450" y2="42" stroke="#EF4444" strokeWidth="2.6" markerEnd="url(#arr-red)" />
          <text x="456" y="54" fontSize="12" fontWeight="600" fill="#EF4444">Rayo 2 (salto π + 2 n t)</text>
          {/* Thickness t */}
          <line x1="540" y1="138" x2="540" y2="222" stroke="currentColor" strokeWidth="1.6" markerStart="url(#arr-ink)" markerEnd="url(#arr-ink)" />
          <text x="554" y="185" fontSize="13" fontWeight="600" fill="currentColor">t</text>
          <text x="54" y="106" fontSize="12" fill="currentColor" fillOpacity="0.7">Aire (n<tspan dy="2" fontSize="8.5">1</tspan><tspan dy="-2"> = 1.00)</tspan></text>
          <text x="54" y="185" fontSize="12" fontWeight="600" fill="#3B82F6">Película (n<tspan dy="2" fontSize="8.5">2</tspan><tspan dy="-2"> = 1.38)</tspan></text>
          <text x="54" y="266" fontSize="12" fill="currentColor" fillOpacity="0.7">Vidrio (n<tspan dy="2" fontSize="8.5">3</tspan><tspan dy="-2"> = 1.52)</tspan></text>
          <text x="320" y="338" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Recubrimiento antirreflejo: interferencia destructiva entre Rayo 1 y Rayo 2 cuando 2 n<tspan dy="2" fontSize="8.5">2</tspan><tspan dy="-2"> t = λ</tspan><tspan dy="2" fontSize="8.5">0</tspan><tspan dy="-2">/2</tspan>
          </text>
        </Frame>
      );

    case 'diag-ch17-minkowski-cone':
      return (
        <Frame label={alt}>
          {/* Light cone fill */}
          <polygon points="320,255 130,65 510,65" fill="#F59E0B" fillOpacity="0.10" />
          {/* Axes x, ct */}
          <line x1="90" y1="255" x2="555" y2="255" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" markerEnd="url(#arr-ink)" />
          <line x1="320" y1="315" x2="320" y2="38" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" markerEnd="url(#arr-ink)" />
          {/* Light cone rays x = +- ct */}
          <line x1="320" y1="255" x2="510" y2="65" stroke="#D97706" strokeWidth="2.4" strokeDasharray="6 4" />
          <line x1="320" y1="255" x2="130" y2="65" stroke="#D97706" strokeWidth="2.4" strokeDasharray="6 4" />
          {/* Boosted axes x', ct' for beta = 0.5 */}
          <line x1="320" y1="255" x2="415" y2="65" stroke="var(--accent)" strokeWidth="2.8" markerEnd="url(#arr-accent)" />
          <line x1="320" y1="255" x2="510" y2="160" stroke="var(--accent)" strokeWidth="2.8" markerEnd="url(#arr-accent)" />
          <text x="330" y="48" fontSize="13" fontWeight="700" fill="currentColor">ct</text>
          <text x="556" y="274" textAnchor="end" fontSize="13" fontWeight="700" fill="currentColor">x</text>
          <text x="424" y="72" fontSize="13" fontWeight="700" fill="var(--accent)">ct&apos; (línea de universo)</text>
          <text x="518" y="156" fontSize="13" fontWeight="700" fill="var(--accent)">x&apos; (simultaneidad)</text>
          <text x="200" y="114" fontSize="12" fontWeight="600" fill="#D97706">Cono de luz (x = ±ct)</text>
          <text x="320" y="340" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Diagrama de Minkowski: la invariancia de c inclina simétricamente los ejes (x&apos;, ct&apos;) hacia el cono de luz
          </text>
        </Frame>
      );

    case 'diag-ch18-homography':
      return (
        <Frame label={alt}>
          {/* Left: Perspective trapezoid in pixel coordinates (u, v) */}
          <text x="155" y="44" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Plano imagen de cámara (u, v)</text>
          <polygon points="88,118 228,88 265,268 56,252" fill="#3B82F6" fillOpacity="0.12" stroke="#3B82F6" strokeWidth="2.6" />
          {[
            [88, 118, 'P1'],
            [228, 88, 'P2'],
            [265, 268, 'P3'],
            [56, 252, 'P4'],
          ].map(([x, y, lbl]) => (
            <g key={String(lbl)}>
              <circle cx={Number(x)} cy={Number(y)} r="5" fill="#EF4444" />
              <text x={Number(x) + 8} y={Number(y) - 6} fontSize="11" fontWeight="600" fill="#EF4444">{lbl}</text>
            </g>
          ))}
          {/* Center H transformation arrow */}
          <line x1="286" y1="182" x2="368" y2="182" stroke="var(--accent)" strokeWidth="3.2" markerEnd="url(#arr-accent)" />
          <text x="327" y="166" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--accent)">H (3×3)</text>
          <text x="327" y="204" textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity="0.65">DLT 4 puntos</text>
          {/* Right: Orthogonal metric plane (X, Y) */}
          <text x="490" y="44" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Plano métrico real (X, Y)</text>
          <rect x="405" y="96" width="170" height="170" fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" strokeWidth="2.6" />
          {[138, 181, 224].map((y) => (
            <line key={y} x1="405" y1={y} x2="575" y2={y} stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="1" />
          ))}
          {[448, 490, 532].map((x) => (
            <line key={x} x1={x} y1="96" x2={x} y2="266" stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="1" />
          ))}
          {[
            [405, 96, "P1'"],
            [575, 96, "P2'"],
            [575, 266, "P3'"],
            [405, 266, "P4'"],
          ].map(([x, y, lbl]) => (
            <g key={String(lbl)}>
              <circle cx={Number(x)} cy={Number(y)} r="5" fill="var(--accent)" />
              <text x={Number(x) + 7} y={Number(y) - 6} fontSize="11" fontWeight="600" fill="var(--accent)">{lbl}</text>
            </g>
          ))}
          <text x="320" y="336" textAnchor="middle" fontSize="11.5" fill="currentColor" fillOpacity="0.65">
            Rectificación proyectiva: 4 vértices coplanares eliminan la distorsión de perspectiva en grabaciones oblicuas
          </text>
        </Frame>
      );
  }
};
