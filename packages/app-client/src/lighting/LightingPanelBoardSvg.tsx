import React from 'react';
import type { LightingDinModule, LightingPanelBoard } from './lightingPanelEngine';

export interface LightingPanelBoardSvgProps {
  board: LightingPanelBoard;
  isDark: boolean;
  selectedModuleId?: string | null;
  onToggleModule?: (moduleId: string) => void;
  onTestRcd?: () => void;
  onSelectModule?: (moduleId: string) => void;
  svgRef?: React.Ref<SVGSVGElement>;
}

const UI_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif';

export const LightingPanelBoardSvg: React.FC<LightingPanelBoardSvgProps> = ({
  board,
  isDark,
  selectedModuleId = null,
  onToggleModule,
  onTestRcd,
  onSelectModule,
  svgRef,
}) => {
  const modsPerRail = board.rails[0]?.capacityModules ?? 12;
  const railCount = board.rails.length;

  // Escala geométrica proporcional exacta 1:1 (1 módulo DIN = 17.5 mm)
  const modW = modsPerRail > 12 ? 32 : 42;
  const modH = 104;
  const railBandH = 148;
  const padX = 40;
  const padTop = 58;
  const padBottom = 56;

  const railInnerW = modsPerRail * modW;
  const svgW = railInnerW + padX * 2;
  const svgH = padTop + railCount * railBandH + padBottom;

  const frameFill = isDark ? '#1D1F25' : '#F8F9FB';
  const frameStroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
  const innerBg = isDark ? '#13151B' : '#FFFFFF';
  const railFill = isDark ? '#2A2E38' : '#E2E6EE';
  const railStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';
  const modBodyFill = isDark ? '#252831' : '#FBFBFD';
  const modBodyStroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.16)';
  const textMain = isDark ? '#F5F5F7' : '#1D1D1F';
  const textMuted = isDark ? '#98989D' : '#6E6E73';
  const nameplateFill = isDark ? '#1C1E26' : '#F3F5F9';

  const renderModule = (mod: LightingDinModule, railX: number, railY: number) => {
    const x = railX + mod.slotStart * modW + 1.5;
    const w = mod.widthModules * modW - 3;
    const y = railY;
    const isSel = selectedModuleId === mod.id;
    const isClickable =
      mod.kind === 'main_mcb' ||
      mod.kind === 'rcd' ||
      mod.kind === 'circuit_mcb' ||
      mod.kind === 'emergency_mcb';

    // Color superior de estado Apple-clean
    const topStripColor =
      mod.kind === 'spd'
        ? isDark
          ? '#64D2FF'
          : '#0284C7'
        : mod.kind === 'twilight_relay'
          ? mod.isEnergized
            ? isDark
              ? '#0A84FF'
              : '#0071E3'
            : isDark
              ? '#FF9F0A'
              : '#D97706'
          : mod.kind === 'silent_contactor'
            ? mod.isEnergized
              ? '#10B981'
              : '#6B7280'
            : mod.isTripped
              ? '#EF4444'
              : mod.autoOpenedByDaylight
                ? '#F59E0B'
                : mod.isEnergized
                  ? '#10B981'
                  : isDark
                    ? '#4B5563'
                    : '#CBD5E1';

    const screwCols = Math.min(mod.widthModules, 4);
    const screwStep = w / screwCols;

    return (
      <g
        key={mod.id}
        transform={`translate(${x}, ${y})`}
        onClick={() => {
          onSelectModule?.(mod.id);
          if (isClickable) onToggleModule?.(mod.id);
        }}
        className={isClickable ? 'cursor-pointer' : 'cursor-default'}
        role={isClickable ? 'button' : undefined}
        aria-label={`${mod.tag} ${mod.shortLabel} ${mod.isClosed ? 'encendido' : 'apagado'}`}
      >
        {/* Cuerpo físico del módulo DIN */}
        <rect
          x={0}
          y={0}
          width={w}
          height={modH}
          rx={5}
          fill={modBodyFill}
          stroke={isSel ? (isDark ? '#0A84FF' : '#0071E3') : modBodyStroke}
          strokeWidth={isSel ? 1.8 : 1}
        />

        {/* Franja superior indicadora de estado */}
        <rect x={3} y={3} width={w - 6} height={3.5} rx={1.75} fill={topStripColor} />

        {/* Tornillos bornes superiores e inferiores */}
        {Array.from({ length: screwCols }, (_, sIdx) => {
          const sx = screwStep * (sIdx + 0.5);
          return (
            <g key={sIdx}>
              <circle cx={sx} cy={14} r={3.5} fill={isDark ? '#181A20' : '#E8ECF2'} stroke={railStroke} strokeWidth={0.8} />
              <line x1={sx - 2} y1={14} x2={sx + 2} y2={14} stroke={textMuted} strokeWidth={0.7} />
              <circle cx={sx} cy={modH - 11} r={3.5} fill={isDark ? '#181A20' : '#E8ECF2'} stroke={railStroke} strokeWidth={0.8} />
              <line x1={sx - 2} y1={modH - 11} x2={sx + 2} y2={modH - 11} stroke={textMuted} strokeWidth={0.7} />
            </g>
          );
        })}

        {/* Identificación superior: Tag + Calibre */}
        <text x={6} y={31} fontSize={10.5} fontWeight="700" fill={textMain} fontFamily={UI_FONT}>
          {mod.tag}
        </text>
        <text x={w - 6} y={31} textAnchor="end" fontSize={8.5} fontWeight="600" fill={textMuted} fontFamily={UI_FONT}>
          {mod.polesLabel}
        </text>
        <text x={6} y={42} fontSize={8.5} fontWeight="600" fill={textMuted} fontFamily={UI_FONT}>
          {mod.ratingLabel}
        </text>

        {/* Área interactiva central según tipo de módulo DIN */}
        {mod.kind === 'twilight_relay' ? (
          <g>
            {/* Pantalla LCD minimalista del Relé Crepuscular / Horario */}
            <rect
              x={7}
              y={50}
              width={w - 14}
              height={24}
              rx={4}
              fill={isDark ? '#0D131D' : '#EBF3FA'}
              stroke={isDark ? 'rgba(10,132,255,0.35)' : 'rgba(0,113,227,0.22)'}
              strokeWidth={0.9}
            />
            <text
              x={w / 2}
              y={65.5}
              textAnchor="middle"
              fontSize={9}
              fontWeight="700"
              fill={mod.isEnergized ? (isDark ? '#47A3FF' : '#0066CC') : isDark ? '#FFB340' : '#B45309'}
              fontFamily={UI_FONT}
            >
              {board.simState.mode === 'day' ? '☀ DÍA' : '☾ NOCHE'}
            </text>
            <circle cx={w / 2 - 10} cy={82} r={2} fill={textMuted} opacity={0.55} />
            <circle cx={w / 2} cy={82} r={2} fill={textMuted} opacity={0.55} />
            <circle cx={w / 2 + 10} cy={82} r={2} fill={textMuted} opacity={0.55} />
          </g>
        ) : mod.kind === 'spd' ? (
          <g>
            {/* Ventana de estado verde OK del Descargador DPS */}
            <rect x={8} y={52} width={w - 16} height={22} rx={4} fill={isDark ? '#181B22' : '#F1F5F9'} stroke={railStroke} strokeWidth={0.8} />
            <rect
              x={w / 2 - 10}
              y={58}
              width={20}
              height={10}
              rx={3}
              fill={mod.isEnergized ? '#10B981' : '#94A3B8'}
            />
            <text x={w / 2} y={84} textAnchor="middle" fontSize={7.5} fontWeight="600" fill={textMuted} fontFamily={UI_FONT}>
              OK LED
            </text>
          </g>
        ) : mod.kind === 'silent_contactor' ? (
          <g>
            {/* Ventana mecánica de posición del Contactor Modular Silencioso */}
            <rect x={8} y={52} width={w - 16} height={22} rx={4} fill={isDark ? '#181B22' : '#F1F5F9'} stroke={railStroke} strokeWidth={0.8} />
            <rect
              x={w / 2 - 12}
              y={58}
              width={24}
              height={10}
              rx={2.5}
              fill={mod.isEnergized ? '#10B981' : isDark ? '#3A3E4A' : '#CBD5E1'}
            />
            <text x={w / 2} y={66} textAnchor="middle" fontSize={7} fontWeight="700" fill="#FFFFFF" fontFamily={UI_FONT}>
              {mod.isEnergized ? 'ON' : 'OFF'}
            </text>
            <text x={w / 2} y={84} textAnchor="middle" fontSize={7.5} fontWeight="500" fill={textMuted} fontFamily={UI_FONT}>
              AUTO
            </text>
          </g>
        ) : mod.kind === 'rcd' ? (
          <g>
            {/* Botón azul TEST clicable + palanca diferencial */}
            <g
              onClick={(e) => {
                e.stopPropagation();
                onTestRcd?.();
              }}
              className="cursor-pointer"
              role="button"
              aria-label="Pulsador Test Diferencial ID1"
            >
              <rect
                x={7}
                y={52}
                width={Math.max(18, (w - 18) * 0.44)}
                height={20}
                rx={4}
                fill={isDark ? '#0A84FF' : '#0071E3'}
              />
              <text
                x={7 + Math.max(18, (w - 18) * 0.44) / 2}
                y={65}
                textAnchor="middle"
                fontSize={8.5}
                fontWeight="700"
                fill="#FFFFFF"
                fontFamily={UI_FONT}
              >
                T
              </text>
            </g>

            {/* Palanca diferencial */}
            <rect
              x={w - Math.max(24, (w - 18) * 0.48) - 7}
              y={mod.isClosed ? 50 : 60}
              width={Math.max(24, (w - 18) * 0.48)}
              height={15}
              rx={3}
              fill={mod.isTripped ? '#EF4444' : mod.isClosed ? (isDark ? '#3A3E4C' : '#1E293B') : '#94A3B8'}
            />
            <text
              x={w - Math.max(24, (w - 18) * 0.48) / 2 - 7}
              y={mod.isClosed ? 60 : 70}
              textAnchor="middle"
              fontSize={7.2}
              fontWeight="700"
              fill="#FFFFFF"
              fontFamily={UI_FONT}
            >
              {mod.isTripped ? 'TRIP' : mod.isClosed ? 'ON' : 'OFF'}
            </text>
            <rect
              x={7}
              y={78}
              width={w - 14}
              height={5}
              rx={2.5}
              fill={mod.isTripped ? '#EF4444' : mod.isEnergized ? '#10B981' : '#94A3B8'}
            />
          </g>
        ) : (
          <g>
            {/* Palanca interactiva de llave termomagnética PIA */}
            <rect
              x={8}
              y={49}
              width={w - 16}
              height={26}
              rx={4}
              fill={isDark ? '#181B22' : '#ECEFF4'}
            />
            <rect
              x={10}
              y={mod.isClosed ? 51 : 60}
              width={w - 20}
              height={13}
              rx={3}
              fill={
                !mod.isClosed
                  ? isDark
                    ? '#4B5563'
                    : '#94A3B8'
                  : mod.kind === 'emergency_mcb'
                    ? '#DC2626'
                    : isDark
                      ? '#3B4252'
                      : '#1E293B'
              }
            />
            <text
              x={w / 2}
              y={mod.isClosed ? 60 : 69}
              textAnchor="middle"
              fontSize={7.2}
              fontWeight="700"
              fill="#FFFFFF"
              fontFamily={UI_FONT}
            >
              {mod.isClosed ? 'I · ON' : 'O · OFF'}
            </text>
            {/* Indicador LED inferior de energización real */}
            <rect
              x={12}
              y={79}
              width={w - 24}
              height={4.5}
              rx={2.25}
              fill={
                mod.autoOpenedByDaylight
                  ? '#F59E0B'
                  : mod.isEnergized
                    ? '#10B981'
                    : isDark
                      ? '#374151'
                      : '#CBD5E1'
              }
            />
          </g>
        )}

        {/* Carátula / etiqueta impresa AEA 90364 debajo de cada módulo */}
        <rect
          x={0}
          y={modH + 6}
          width={w}
          height={24}
          rx={4}
          fill={nameplateFill}
          stroke={railStroke}
          strokeWidth={0.75}
        />
        <text
          x={w / 2}
          y={modH + 17}
          textAnchor="middle"
          fontSize={8.2}
          fontWeight="600"
          fill={textMain}
          fontFamily={UI_FONT}
        >
          {mod.shortLabel.slice(0, mod.widthModules >= 4 ? 18 : 11)}
        </text>
        <text
          x={w / 2}
          y={modH + 26.5}
          textAnchor="middle"
          fontSize={7.2}
          fontWeight="500"
          fill={mod.autoOpenedByDaylight ? (isDark ? '#FFB340' : '#B45309') : textMuted}
          fontFamily={UI_FONT}
        >
          {mod.autoOpenedByDaylight
            ? 'Auto Día (OFF)'
            : mod.watts !== undefined
              ? `${mod.watts}W · ${String(mod.sectionMm2 ?? 1.5).replace('.', ',')}mm²`
              : mod.ratingLabel}
        </text>
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${svgW} ${svgH}`}
      role="img"
      aria-label={`Frente modular 1:1 del Tablero de Iluminación ${board.config.name}`}
      className="w-full h-auto select-none"
    >
      <defs>
        <pattern id="ts-ilum-reserve-hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
            strokeWidth="1.5"
          />
        </pattern>
      </defs>

      {/* Marco exterior del gabinete modular DIN */}
      <rect
        x={8}
        y={8}
        width={svgW - 16}
        height={svgH - 16}
        rx={16}
        fill={frameFill}
        stroke={frameStroke}
        strokeWidth={1.4}
      />
      {/* Chasis interno */}
      <rect
        x={20}
        y={20}
        width={svgW - 40}
        height={svgH - 40}
        rx={10}
        fill={innerBg}
        stroke={railStroke}
        strokeWidth={1}
      />

      {/* Barra superior de Neutro (Celeste IRAM / AEA) */}
      <g transform={`translate(${padX}, 28)`}>
        <rect
          x={0}
          y={0}
          width={railInnerW}
          height={15}
          rx={4}
          fill={isDark ? 'rgba(14,165,233,0.22)' : '#E0F2FE'}
          stroke={isDark ? 'rgba(56,189,248,0.45)' : '#7DD3FC'}
          strokeWidth={0.9}
        />
        {Array.from({ length: Math.min(14, modsPerRail) }, (_, i) => (
          <circle
            key={i}
            cx={16 + i * ((railInnerW - 96) / Math.max(1, Math.min(14, modsPerRail) - 1))}
            cy={7.5}
            r={2.8}
            fill={isDark ? '#38BDF8' : '#0284C7'}
            opacity={0.75}
          />
        ))}
        <text
          x={railInnerW - 8}
          y={10.5}
          textAnchor="end"
          fontSize={8.5}
          fontWeight="700"
          fill={isDark ? '#7DD3FC' : '#0369A1'}
          fontFamily={UI_FONT}
        >
          BARRA N
        </text>
      </g>

      {/* Rieles DIN y Módulos */}
      {board.rails.map((rail) => {
        const rx = padX;
        const ry = padTop + rail.index * railBandH;
        const freeSlots = Math.max(0, rail.capacityModules - rail.usedModules);

        return (
          <g key={rail.index}>
            {/* Riel DIN metálico 35 mm */}
            <rect
              x={rx - 8}
              y={ry + modH / 2 - 14}
              width={railInnerW + 16}
              height={28}
              rx={3}
              fill={railFill}
              stroke={railStroke}
              strokeWidth={0.9}
            />
            <line
              x1={rx - 8}
              y1={ry + modH / 2 - 7}
              x2={rx + railInnerW + 8}
              y2={ry + modH / 2 - 7}
              stroke={railStroke}
              strokeWidth={0.7}
            />
            <line
              x1={rx - 8}
              y1={ry + modH / 2 + 7}
              x2={rx + railInnerW + 8}
              y2={ry + modH / 2 + 7}
              stroke={railStroke}
              strokeWidth={0.7}
            />

            {/* Módulos instalados */}
            {rail.modules.map((mod) => renderModule(mod, rx, ry))}

            {/* Módulos de Reserva AEA 90364 */}
            {freeSlots > 0 && (
              <g transform={`translate(${rx + rail.usedModules * modW + 2}, ${ry})`}>
                <rect
                  x={0}
                  y={0}
                  width={freeSlots * modW - 4}
                  height={modH}
                  rx={5}
                  fill="url(#ts-ilum-reserve-hatch)"
                  stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}
                  strokeDasharray="4 3"
                  strokeWidth={1}
                />
                {freeSlots >= 2 && (
                  <text
                    x={(freeSlots * modW - 4) / 2}
                    y={modH / 2 + 3}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight="600"
                    fill={textMuted}
                    fontFamily={UI_FONT}
                  >
                    Reserva ({freeSlots} mód.)
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}

      {/* Barra inferior de Puesta a Tierra PE (Verde-Amarillo AEA) */}
      <g transform={`translate(${padX}, ${svgH - 42})`}>
        <rect
          x={0}
          y={0}
          width={railInnerW}
          height={15}
          rx={4}
          fill={isDark ? 'rgba(34,197,94,0.20)' : '#DCFCE7'}
          stroke={isDark ? 'rgba(74,222,128,0.45)' : '#86EFAC'}
          strokeWidth={0.9}
        />
        {Array.from({ length: Math.min(14, modsPerRail) }, (_, i) => (
          <circle
            key={i}
            cx={16 + i * ((railInnerW - 102) / Math.max(1, Math.min(14, modsPerRail) - 1))}
            cy={7.5}
            r={2.8}
            fill={isDark ? '#4ADE80' : '#16A34A'}
            opacity={0.8}
          />
        ))}
        <text
          x={railInnerW - 8}
          y={10.5}
          textAnchor="end"
          fontSize={8.5}
          fontWeight="700"
          fill={isDark ? '#86EFAC' : '#15803D'}
          fontFamily={UI_FONT}
        >
          BARRA PE
        </text>
      </g>
    </svg>
  );
};
