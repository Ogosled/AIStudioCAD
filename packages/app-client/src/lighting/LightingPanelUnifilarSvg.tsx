import React from 'react';
import type { LightingPanelBoard } from './lightingPanelEngine';

export interface LightingPanelUnifilarSvgProps {
  board: LightingPanelBoard;
  isDark: boolean;
  onToggleModule?: (moduleId: string) => void;
  onTestRcd?: () => void;
}

const UI_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif';

export const LightingPanelUnifilarSvg: React.FC<LightingPanelUnifilarSvgProps> = ({
  board,
  isDark,
  onToggleModule,
  onTestRcd,
}) => {
  const count = Math.max(1, board.branches.length);
  const colW = Math.max(92, Math.min(126, 460 / count));
  const svgW = Math.max(460, count * colW + 64);
  const svgH = 380;
  const cx = svgW / 2;

  const liveColor = isDark ? '#0A84FF' : '#0071E3';
  const branchLiveColor = isDark ? '#30D158' : '#10B981';
  const deadColor = isDark ? '#4B5563' : '#CBD5E1';
  const warnColor = isDark ? '#FF9F0A' : '#D97706';
  const tripColor = isDark ? '#FF453A' : '#DC2626';
  const textMain = isDark ? '#F5F5F7' : '#1D1D1F';
  const textMuted = isDark ? '#98989D' : '#6E6E73';
  const bgDot = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';

  const q0Mod = board.modules.find((m) => m.id === 'q0');
  const id1Mod = board.modules.find((m) => m.id === 'id1');
  const hasSpd = board.config.includeSpd;

  const yFeeder = 28;
  const yQ0 = 66;
  const yId1 = 126;
  const yBus = 186;
  const yMcb = 226;
  const yRelay = 276;
  const yLoad = 324;

  const firstBranchX = cx - ((count - 1) * colW) / 2;

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      role="img"
      aria-label={`Esquema Unifilar Sincronizado ${board.config.name}`}
      className="w-full h-auto select-none"
    >
      <defs>
        <pattern id="ts-unifilar-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill={bgDot} />
        </pattern>
      </defs>

      <rect x={0} y={0} width={svgW} height={svgH} rx={12} fill="url(#ts-unifilar-dots)" />

      {/* Acometida superior */}
      <text x={cx} y={18} textAnchor="middle" fontSize={11} fontWeight="600" fill={textMain} fontFamily={UI_FONT}>
        {board.voltageV}V CA ({board.phases}) · {board.feederCableLabel}
      </text>
      <line x1={cx} y1={yFeeder} x2={cx} y2={yQ0 - 12} stroke={liveColor} strokeWidth={2.4} strokeLinecap="round" />
      <polygon points={`${cx},${yQ0 - 11} ${cx - 4},${yQ0 - 19} ${cx + 4},${yQ0 - 19}`} fill={liveColor} />

      {/* Interruptor General Q0 (clicable) */}
      <g
        onClick={() => onToggleModule?.('q0')}
        className="cursor-pointer"
        role="button"
        aria-label="Alternar Interruptor General Q0 en unifilar"
      >
        <line
          x1={cx}
          y1={yQ0 + 12}
          x2={q0Mod?.isClosed ? cx : cx - 10}
          y2={yQ0 - 10}
          stroke={board.mainEnergized ? liveColor : deadColor}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={yQ0 - 12} r={2.8} fill={liveColor} />
        <circle cx={cx} cy={yQ0 + 12} r={2.8} fill={board.mainEnergized ? liveColor : deadColor} />
        <text x={cx - 18} y={yQ0 + 4} textAnchor="end" fontSize={11} fontWeight="700" fill={textMain} fontFamily={UI_FONT}>
          Q0
        </text>
        <text x={cx + 16} y={yQ0 + 4} textAnchor="start" fontSize={10.5} fontWeight="500" fill={textMuted} fontFamily={UI_FONT}>
          C{board.mainInA} ({board.phases === '3F' ? '4P' : '2P'})
        </text>
      </g>

      {/* Derivación DPS si está activo */}
      {hasSpd && (
        <g>
          <line
            x1={cx}
            y1={yQ0 + 24}
            x2={cx + 88}
            y2={yQ0 + 24}
            stroke={board.mainEnergized ? liveColor : deadColor}
            strokeWidth={1.6}
            strokeDasharray="3 2"
          />
          <rect
            x={cx + 88}
            y={yQ0 + 13}
            width={56}
            height={22}
            rx={6}
            fill={isDark ? '#1F2430' : '#FFFFFF'}
            stroke={board.mainEnergized ? liveColor : deadColor}
            strokeWidth={1.2}
          />
          <text
            x={cx + 116}
            y={yQ0 + 27.5}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight="700"
            fill={board.mainEnergized ? liveColor : textMuted}
            fontFamily={UI_FONT}
          >
            DPS T2
          </text>
        </g>
      )}

      {/* Línea Q0 -> ID1 */}
      <line
        x1={cx}
        y1={yQ0 + 12}
        x2={cx}
        y2={yId1 - 14}
        stroke={board.mainEnergized ? liveColor : deadColor}
        strokeWidth={2.4}
      />

      {/* Interruptor Diferencial ID1 (clicable) */}
      <g
        onClick={() => (id1Mod?.isTripped ? onTestRcd?.() : onToggleModule?.('id1'))}
        className="cursor-pointer"
        role="button"
        aria-label="Alternar Interruptor Diferencial ID1 en unifilar"
      >
        <ellipse
          cx={cx}
          cy={yId1}
          rx={10}
          ry={5}
          fill="none"
          stroke={id1Mod?.isTripped ? tripColor : board.busbarEnergized ? branchLiveColor : deadColor}
          strokeWidth={1.5}
        />
        <line
          x1={cx}
          y1={yId1 + 14}
          x2={id1Mod?.isClosed ? cx : cx - 10}
          y2={yId1 - 12}
          stroke={id1Mod?.isTripped ? tripColor : board.busbarEnergized ? branchLiveColor : deadColor}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={yId1 - 14} r={2.8} fill={board.mainEnergized ? liveColor : deadColor} />
        <circle cx={cx} cy={yId1 + 14} r={2.8} fill={board.busbarEnergized ? branchLiveColor : deadColor} />
        <text x={cx - 18} y={yId1 + 4} textAnchor="end" fontSize={11} fontWeight="700" fill={id1Mod?.isTripped ? tripColor : textMain} fontFamily={UI_FONT}>
          ID1
        </text>
        <text x={cx + 16} y={yId1 + 4} textAnchor="start" fontSize={10.5} fontWeight="500" fill={id1Mod?.isTripped ? tripColor : textMuted} fontFamily={UI_FONT}>
          {id1Mod?.isTripped ? 'DISPARADO (TEST)' : `${board.rcdInA}A / 30mA`}
        </text>
      </g>

      {/* Bajada a Barra de Distribución */}
      <line
        x1={cx}
        y1={yId1 + 14}
        x2={cx}
        y2={yBus}
        stroke={board.busbarEnergized ? branchLiveColor : deadColor}
        strokeWidth={2.4}
      />

      {/* Barra horizontal de distribución */}
      <line
        x1={firstBranchX}
        y1={yBus}
        x2={firstBranchX + (count - 1) * colW}
        y2={yBus}
        stroke={board.busbarEnergized ? branchLiveColor : deadColor}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Ramas seccionales sincronizadas */}
      {board.branches.map((br, i) => {
        const bx = firstBranchX + i * colW;
        const isSeparateEm = br.isEmergency && board.config.separateEmergency;
        const topLineLive = isSeparateEm ? board.mainEnergized : board.busbarEnergized;
        const brColor = br.isEnergized
          ? br.isEmergency
            ? isDark
              ? '#FF6961'
              : '#DC2626'
            : branchLiveColor
          : br.autoOpenedByDaylight
            ? warnColor
            : deadColor;

        return (
          <g key={br.id}>
            {/* Derivación desde barra (o desde cabecera Q0 si Emergencia Independiente) */}
            {isSeparateEm ? (
              <path
                d={`M ${cx} ${yQ0 + 28} L ${bx} ${yQ0 + 28} L ${bx} ${yMcb - 12}`}
                fill="none"
                stroke={topLineLive ? (isDark ? '#FF6961' : '#DC2626') : deadColor}
                strokeWidth={1.7}
                strokeDasharray="4 2"
              />
            ) : (
              <line
                x1={bx}
                y1={yBus}
                x2={bx}
                y2={yMcb - 12}
                stroke={topLineLive ? branchLiveColor : deadColor}
                strokeWidth={2}
              />
            )}

            {/* Interruptor PIA de rama (clicable) */}
            <g
              onClick={() => onToggleModule?.(br.moduleId)}
              className="cursor-pointer"
              role="button"
              aria-label={`Alternar circuito ${br.tag} en unifilar`}
            >
              <line
                x1={bx}
                y1={yMcb + 12}
                x2={br.isClosed ? bx : bx - 9}
                y2={yMcb - 10}
                stroke={brColor}
                strokeWidth={2.3}
                strokeLinecap="round"
              />
              <circle cx={bx} cy={yMcb - 12} r={2.5} fill={topLineLive ? branchLiveColor : deadColor} />
              <circle cx={bx} cy={yMcb + 12} r={2.5} fill={brColor} />
              <text x={bx - 12} y={yMcb + 4} textAnchor="end" fontSize={10.5} fontWeight="700" fill={textMain} fontFamily={UI_FONT}>
                {br.tag}
              </text>
              <text x={bx + 10} y={yMcb + 4} textAnchor="start" fontSize={9.5} fontWeight="500" fill={textMuted} fontFamily={UI_FONT}>
                C{br.inAmps}
              </text>
            </g>

            {/* Línea hacia Relé Crepuscular (si aplica) o carga */}
            <line x1={bx} y1={yMcb + 12} x2={bx} y2={yLoad} stroke={brColor} strokeWidth={2} />
            <polygon points={`${bx},${yLoad + 2} ${bx - 3.8},${yLoad - 6} ${bx + 3.8},${yLoad - 6}`} fill={brColor} />

            {/* Símbolo Relé Crepuscular RC1 inline en ramas controladas por luz natural */}
            {br.isDaylightControlled && (
              <g transform={`translate(${bx - 14}, ${yRelay - 12})`}>
                <rect
                  x={0}
                  y={0}
                  width={28}
                  height={24}
                  rx={6}
                  fill={isDark ? '#1D202A' : '#FFFFFF'}
                  stroke={br.autoOpenedByDaylight ? warnColor : liveColor}
                  strokeWidth={1.3}
                />
                <text
                  x={14}
                  y={15}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight="700"
                  fill={br.autoOpenedByDaylight ? warnColor : liveColor}
                  fontFamily={UI_FONT}
                >
                  {br.autoOpenedByDaylight ? '☀' : 'RC1'}
                </text>
              </g>
            )}

            {/* Etiqueta inferior de circuito, potencia y cable */}
            <text x={bx} y={yLoad + 17} textAnchor="middle" fontSize={10} fontWeight="600" fill={textMain} fontFamily={UI_FONT}>
              {br.label.slice(0, 14)}
            </text>
            <text x={bx} y={yLoad + 30} textAnchor="middle" fontSize={8.5} fontWeight="500" fill={textMuted} fontFamily={UI_FONT}>
              {br.watts} W · {String(br.ibAmps).replace('.', ',')} A
            </text>
            <text x={bx} y={yLoad + 41} textAnchor="middle" fontSize={8} fontWeight="500" fill={br.autoOpenedByDaylight ? warnColor : textMuted} fontFamily={UI_FONT}>
              {br.autoOpenedByDaylight ? 'Ahorro Día (OFF)' : `${br.cableLabel}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
