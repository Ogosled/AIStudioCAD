import React from 'react';
import type { LightingRoom, PlacedLuminaire } from './lightingTypes';
import type { LightingPanelBoard, LightingPanelCircuitBranch } from './lightingPanelEngine';
import { buildRoomPolygon, getObstacleWorldBox, getRoomBounds, getWindowWorldGeometry } from './lightingEngine';

export interface LightingPanelMiniPlanSvgProps {
  rooms: LightingRoom[];
  luminaires: PlacedLuminaire[];
  board: LightingPanelBoard;
  isDark: boolean;
  onToggleModule?: (moduleId: string) => void;
}

const UI_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif';

export const LightingPanelMiniPlanSvg: React.FC<LightingPanelMiniPlanSvgProps> = ({
  rooms,
  luminaires,
  board,
  isDark,
  onToggleModule,
}) => {
  if (rooms.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of rooms) {
    const b = getRoomBounds(r);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }

  const spanX = Math.max(4, maxX - minX);
  const spanY = Math.max(4, maxY - minY);
  const padM = Math.max(spanX, spanY) * 0.14;
  const vbW = 460;
  const vbH = 310;
  const scale = Math.min((vbW - 44) / (spanX + padM * 2), (vbH - 44) / (spanY + padM * 2));
  const offX = (vbW - spanX * scale) / 2 - minX * scale;
  const offY = (vbH - spanY * scale) / 2 - minY * scale;

  const sx = (x: number) => offX + x * scale;
  const sy = (y: number) => offY + y * scale;

  const isDay = board.simState.mode === 'day';

  const findBranchForLuminaire = (lum: PlacedLuminaire): LightingPanelCircuitBranch | undefined => {
    if (lum.fixtureId.includes('emergency')) {
      return board.branches.find((b) => b.isEmergency);
    }
    const zone = lum.circuitId || 'C1';
    return (
      board.branches.find((b) => !b.isEmergency && b.roomId === lum.roomId && b.zoneId === zone) ??
      board.branches.find((b) => !b.isEmergency && b.roomId === lum.roomId)
    );
  };

  const roomBgOff = isDark ? '#181B22' : '#E9EDF4';
  const roomBgDay = isDark ? '#1E2534' : '#F2F5FA';
  const wallStroke = isDark ? 'rgba(255,255,255,0.28)' : '#475569';
  const textMain = isDark ? '#F5F5F7' : '#1D1D1F';
  const textMuted = isDark ? '#98989D' : '#6E6E73';

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      role="img"
      aria-label="Mini-planta simuladora sincronizada con el tablero de iluminación"
      className="w-full h-auto select-none"
    >
      <defs>
        <radialGradient id="ts-lum-glow-warm" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity={isDark ? 0.65 : 0.85} />
          <stop offset="55%" stopColor="#FCD34D" stopOpacity={isDark ? 0.22 : 0.34} />
          <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ts-lum-glow-emerg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FCA5A5" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Fondo arquitectónico limpio */}
      <rect
        x={0}
        y={0}
        width={vbW}
        height={vbH}
        rx={12}
        fill={isDark ? '#111318' : '#F8FAFC'}
      />

      {/* Polígonos de recintos, ventanas y obstáculos */}
      {rooms.map((room) => {
        const poly = buildRoomPolygon(room);
        const ptsStr = poly.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
        const b = getRoomBounds(room);
        const roomLums = luminaires.filter((l) => l.roomId === room.id);
        const hasAnyLit = roomLums.some((l) => findBranchForLuminaire(l)?.isEnergized);
        const hasWindows = (room.windows?.length ?? 0) > 0;
        const clipId = `mini-clip-${room.id}`;

        return (
          <g key={room.id}>
            <defs>
              <clipPath id={clipId}>
                <polygon points={ptsStr} />
              </clipPath>
            </defs>

            {/* Suelo del recinto */}
            <polygon
              points={ptsStr}
              fill={isDay && hasWindows ? roomBgDay : roomBgOff}
              stroke={wallStroke}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />

            {/* Resplandor suave por cada luminaria encendida, recortado al interior del recinto */}
            <g clipPath={`url(#${clipId})`}>
              {/* Aporte solar suave desde ventanas en modo Día */}
              {isDay &&
                (room.windows || []).map((w) => {
                  const wg = getWindowWorldGeometry(room, w, 0);
                  if (!wg) return null;
                  const rSun = Math.max(28, wg.effWidth * scale * 0.9);
                  return (
                    <circle
                      key={`sun-${w.id}`}
                      cx={sx(wg.cx + wg.inNx * 1.1)}
                      cy={sy(wg.cy + wg.inNy * 1.1)}
                      r={rSun}
                      fill={isDark ? 'rgba(147,197,253,0.16)' : 'rgba(253,224,71,0.22)'}
                    />
                  );
                })}

              {roomLums.map((lum) => {
                const br = findBranchForLuminaire(lum);
                if (!br?.isEnergized) return null;
                const glowR = Math.max(26, Math.min(68, scale * 2.2));
                return (
                  <circle
                    key={`glow-${lum.id}`}
                    cx={sx(lum.x)}
                    cy={sy(lum.y)}
                    r={glowR}
                    fill={br.isEmergency ? 'url(#ts-lum-glow-emerg)' : 'url(#ts-lum-glow-warm)'}
                  />
                );
              })}

              {/* Obstáculos físicos */}
              {(room.obstacles || []).map((obs) => {
                const box = getObstacleWorldBox(room, obs);
                return (
                  <rect
                    key={obs.id}
                    x={sx(box.minX)}
                    y={sy(box.minY)}
                    width={Math.max(4, (box.maxX - box.minX) * scale)}
                    height={Math.max(4, (box.maxY - box.minY) * scale)}
                    rx={2}
                    fill={isDark ? '#334155' : '#CBD5E1'}
                    stroke={isDark ? '#475569' : '#94A3B8'}
                    strokeWidth={0.8}
                  />
                );
              })}
            </g>

            {/* Ventanas sobre el muro */}
            {(room.windows || []).map((w) => {
              const wg = getWindowWorldGeometry(room, w, 0);
              if (!wg) return null;
              return (
                <line
                  key={w.id}
                  x1={sx(wg.a.x)}
                  y1={sy(wg.a.y)}
                  x2={sx(wg.b.x)}
                  y2={sy(wg.b.y)}
                  stroke={isDay ? '#38BDF8' : isDark ? '#60A5FA' : '#0284C7'}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Puntos de luminarias interactivos (clic alterna su circuito en el tablero) */}
            {roomLums.map((lum) => {
              const br = findBranchForLuminaire(lum);
              const lit = Boolean(br?.isEnergized);
              const autoOff = Boolean(br?.autoOpenedByDaylight);
              const fill = lit
                ? br?.isEmergency
                  ? '#EF4444'
                  : '#F59E0B'
                : autoOff
                  ? isDark
                    ? '#3B82F6'
                    : '#60A5FA'
                  : isDark
                    ? '#475569'
                    : '#94A3B8';

              return (
                <g
                  key={lum.id}
                  transform={`translate(${sx(lum.x)}, ${sy(lum.y)})`}
                  onClick={() => br && onToggleModule?.(br.moduleId)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={lit ? 5.2 : 4.2}
                    fill={fill}
                    stroke={isDark ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={1.4}
                  />
                  {br && (
                    <text
                      x={0}
                      y={-8}
                      textAnchor="middle"
                      fontSize={7.5}
                      fontWeight="700"
                      fill={lit ? textMain : textMuted}
                      fontFamily={UI_FONT}
                    >
                      {br.tag}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Nombre del recinto */}
            <text
              x={sx((b.minX + b.maxX) / 2)}
              y={sy(b.maxY) + 15}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight="600"
              fill={hasAnyLit ? textMain : textMuted}
              fontFamily={UI_FONT}
            >
              {room.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
