import React from 'react';
import type { LightingPanelBoard } from './lightingPanelEngine';

export interface LightingPanelUnifilarSvgProps {
  board: LightingPanelBoard;
  isDark: boolean;
  onToggleModule?: (moduleId: string) => void;
  onTestRcd?: () => void;
}

const CAD_FONT = '"Arial Narrow", "Liberation Sans", -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif';

/**
 * Dibuja las rayas diagonales normalizadas IEC que indican cantidad de conductores en unifilar.
 */
function renderConductorSlashes(
  x: number,
  yCenter: number,
  poles: number,
  color: string,
  keyPrefix: string
) {
  const count = Math.max(2, Math.min(4, poles));
  const spacing = 4.6;
  const startY = yCenter - ((count - 1) * spacing) / 2;
  return (
    <g key={keyPrefix}>
      {Array.from({ length: count }, (_, idx) => {
        const cy = startY + idx * spacing;
        return (
          <line
            key={idx}
            x1={x - 7.5}
            y1={cy + 4.2}
            x2={x + 7.5}
            y2={cy - 4.2}
            stroke={color}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}

/**
 * Símbolo normalizado IEC 60617 de Interruptor Termomagnético (ITM):
 * cruz superior (×), cuchilla inclinada, acoplamiento discontinuo, disparador térmico (⊓) y magnético (⌒).
 */
function renderIecItmSymbol(
  x: number,
  yTop: number,
  isClosed: boolean,
  strokeColor: string
) {
  const yBot = yTop + 25;
  const tipX = isClosed ? x - 8.5 : x - 14;
  const tipY = isClosed ? yTop + 1.5 : yTop + 4;
  const midX = (x + tipX) / 2;
  const midY = (yBot + tipY) / 2;

  return (
    <g>
      {/* Cruz superior de interruptor automático (×) */}
      <line x1={x - 3.6} y1={yTop - 3.6} x2={x + 3.6} y2={yTop + 3.6} stroke={strokeColor} strokeWidth={1.25} />
      <line x1={x + 3.6} y1={yTop - 3.6} x2={x - 3.6} y2={yTop + 3.6} stroke={strokeColor} strokeWidth={1.25} />

      {/* Cuchilla principal */}
      <line
        x1={x}
        y1={yBot}
        x2={tipX}
        y2={tipY}
        stroke={strokeColor}
        strokeWidth={1.55}
        strokeLinecap="round"
      />

      {/* Acoplamiento mecánico punteado hacia unidad de disparo térmica + magnética */}
      <line
        x1={midX}
        y1={midY}
        x2={midX - 9.5}
        y2={midY + 3.5}
        stroke={strokeColor}
        strokeWidth={1}
        strokeDasharray="2.2 1.8"
      />

      {/* Unidad de disparo térmico (escalón rectangular) + magnético (semicírculo) inclinada paralela a la cuchilla */}
      <g transform={`translate(${midX - 11.5}, ${midY + 4}) rotate(-21)`}>
        <path
          d="M 0 -10 L 0 -6 L -5 -6 L -5 -1 L 0 -1 L 0 2 A 3.4 3.4 0 0 0 0 8.8 L 0 11"
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.2}
          strokeLinejoin="miter"
        />
      </g>
    </g>
  );
}

/**
 * Símbolo normalizado IEC 60617 de Interruptor Diferencial (ID):
 * cruz superior (×), cuchilla, relé [ΔI] a la derecha y toroide oval inferior enlazado.
 */
function renderIecRcdSymbol(
  x: number,
  yTop: number,
  isClosed: boolean,
  strokeColor: string,
  bgColor: string
) {
  const yBot = yTop + 25;
  const tipX = isClosed ? x - 8.5 : x - 14.5;
  const tipY = isClosed ? yTop + 1.5 : yTop + 4;
  const midX = (x + tipX) / 2;
  const midY = (yBot + tipY) / 2;
  const yToroid = yBot + 17;

  return (
    <g>
      {/* Cruz superior (×) */}
      <line x1={x - 3.6} y1={yTop - 3.6} x2={x + 3.6} y2={yTop + 3.6} stroke={strokeColor} strokeWidth={1.25} />
      <line x1={x + 3.6} y1={yTop - 3.6} x2={x - 3.6} y2={yTop + 3.6} stroke={strokeColor} strokeWidth={1.25} />

      {/* Cuchilla principal */}
      <line
        x1={x}
        y1={yBot}
        x2={tipX}
        y2={tipY}
        stroke={strokeColor}
        strokeWidth={1.55}
        strokeLinecap="round"
      />

      {/* Línea vertical entre cuchilla y toroide */}
      <line x1={x} y1={yBot} x2={x} y2={yToroid + 10} stroke={strokeColor} strokeWidth={1.35} />

      {/* Enlace horizontal al bloque ΔI */}
      <line x1={midX} y1={midY} x2={x + 21} y2={midY} stroke={strokeColor} strokeWidth={1.1} />

      {/* Bloque rectangular ΔI */}
      <rect
        x={x + 21}
        y={midY - 7.5}
        width={21}
        height={15}
        fill={bgColor}
        stroke={strokeColor}
        strokeWidth={1.2}
      />
      <text
        x={x + 31.5}
        y={midY + 3.5}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight="700"
        fill={strokeColor}
        fontFamily={CAD_FONT}
      >
        ΔI
      </text>

      {/* Toroide diferencial ovalado + retorno al bloque ΔI */}
      <ellipse
        cx={x}
        cy={yToroid}
        rx={16}
        ry={6.5}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.25}
      />
      <polyline
        points={`${x + 16},${yToroid} ${x + 31.5},${yToroid} ${x + 31.5},${midY + 7.5}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.1}
      />
    </g>
  );
}

/**
 * Triángulo abierto CAD apuntando hacia abajo (entrada de acometida / salida de circuito).
 */
function renderDownArrow(x: number, yTop: number, strokeColor: string, fillColor: string) {
  return (
    <polygon
      points={`${x - 4.8},${yTop} ${x + 4.8},${yTop} ${x},${yTop + 9.5}`}
      fill={fillColor}
      stroke={strokeColor}
      strokeWidth={1.25}
      strokeLinejoin="miter"
    />
  );
}

function formatCompactDestino(roomName: string, isEmergency: boolean): string {
  if (isEmergency) return 'IUE';
  const clean = roomName.trim();
  if (!clean) return 'IUG';
  const short = clean.length > 11 ? `${clean.slice(0, 10).trim()}…` : clean;
  return `IUG · ${short}`;
}

export const LightingPanelUnifilarSvg: React.FC<LightingPanelUnifilarSvgProps> = ({
  board,
  isDark,
  onToggleModule,
  onTestRcd,
}) => {
  const count = Math.max(1, board.branches.length);
  const padX = 16;
  const leftColW = 74;
  const colW = Math.max(92, Math.min(118, 480 / count));
  const tableW = leftColW + count * colW;
  const svgW = Math.max(500, tableW + padX * 2);

  const tableLeft = (svgW - tableW) / 2;
  const firstBranchX = tableLeft + leftColW + colW / 2;
  const lastBranchX = firstBranchX + (count - 1) * colW;
  const cx = count === 1 ? firstBranchX : (firstBranchX + lastBranchX) / 2;

  const busLeft = tableLeft + leftColW + 8;
  const busRight = tableLeft + tableW - 8;

  const bgColor = isDark ? '#111318' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : '#111827';
  const inkSoft = isDark ? '#A1A1AA' : '#4B5563';
  const deadInk = isDark ? '#52525B' : '#9CA3AF';
  const tripColor = isDark ? '#F87171' : '#DC2626';
  const warnColor = isDark ? '#FBBF24' : '#D97706';
  const peColor = isDark ? '#22C55E' : '#16A34A';
  const gridStroke = isDark ? 'rgba(255,255,255,0.22)' : '#1F2937';

  const q0Mod = board.modules.find((m) => m.id === 'q0');
  const id1Mod = board.modules.find((m) => m.id === 'id1');
  const is3F = board.phases === '3F';
  const mainPoles = is3F ? 4 : 2;
  const mainIcuKa = board.mainInA >= 32 ? '6 KA' : '4,5 KA';
  const hasSpd = board.config.includeSpd;

  // Coordenadas verticales CAD limpias
  const yTopArrow = 12;
  const yTopSlash = 36;
  const yQ0Top = 58;
  const yQ0Bot = yQ0Top + 25;
  const yIdTop = 108;
  const yIdToroid = yIdTop + 25 + 17;
  const yPreBusSlash = 178;
  const yBus = 198;
  const yBrTopSlash = 228;
  const yBrItmTop = 262;
  const yBrItmBot = yBrItmTop + 25;
  const yBrBotSlash = 318;
  const yPe = 342;
  const yBotArrow = 360;
  const yTable = 382;
  const rowH = 21;
  const tableRows = 4;
  const svgH = yTable + tableRows * rowH + 14;

  const q0Stroke = q0Mod?.isClosed === false ? deadInk : ink;
  const idStroke = id1Mod?.isTripped ? tripColor : board.busbarEnergized ? ink : deadInk;
  const busStroke = board.busbarEnergized ? ink : deadInk;
  const busHeaderText = `${is3F ? '3×380/220VCA' : '1×220VCA'} - ${board.rcdInA}A MAX`;

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      role="img"
      aria-label={`Esquema Unifilar Sincronizado ${board.config.name}`}
      className="w-full h-auto select-none"
      style={{ minWidth: count > 4 ? `${Math.round(svgW * 0.85)}px` : undefined }}
    >
      {/* Hoja CAD limpia */}
      <rect x={0} y={0} width={svgW} height={svgH} rx={10} fill={bgColor} />

      {/* Acometida superior */}
      {renderDownArrow(cx, yTopArrow, ink, bgColor)}
      <line x1={cx} y1={yTopArrow + 9.5} x2={cx} y2={yQ0Top} stroke={ink} strokeWidth={1.35} />
      {renderConductorSlashes(cx, yTopSlash, mainPoles, ink, 'feeder-slashes')}
      <text
        x={cx + 16}
        y={yTopSlash - 2}
        fontSize={9.5}
        fontWeight="600"
        fill={ink}
        fontFamily={CAD_FONT}
        letterSpacing="0.02em"
      >
        DE TABLERO PRINCIPAL
      </text>
      <text
        x={cx + 16}
        y={yTopSlash + 9}
        fontSize={8.5}
        fill={inkSoft}
        fontFamily={CAD_FONT}
      >
        {board.feederCableLabel}
      </text>

      {/* ITM DE CABECERA (Q0) clicable */}
      <g
        onClick={() => onToggleModule?.('q0')}
        className="cursor-pointer"
        role="button"
        aria-label="Alternar Interruptor General Q0 en unifilar"
      >
        <rect x={cx - 28} y={yQ0Top - 6} width={145} height={36} fill="transparent" />
        {renderIecItmSymbol(cx, yQ0Top, q0Mod?.isClosed !== false, q0Stroke)}
        <text x={cx + 10} y={yQ0Top + 9} fontSize={9.5} fontWeight="600" fill={q0Stroke} fontFamily={CAD_FONT}>
          {mainPoles} × {board.mainInA}A
        </text>
        <text x={cx + 10} y={yQ0Top + 20} fontSize={9} fill={inkSoft} fontFamily={CAD_FONT}>
          {mainIcuKa}
        </text>
        <text
          x={cx + 62}
          y={yQ0Top + 14}
          fontSize={9.5}
          fontWeight="700"
          fill={q0Stroke}
          fontFamily={CAD_FONT}
          letterSpacing="0.02em"
        >
          ITM DE CABECERA
        </text>
      </g>

      {/* Derivación compacta DPS Tipo 2 si está activa */}
      {hasSpd && (
        <g>
          <line
            x1={cx}
            y1={yQ0Bot + 11}
            x2={cx - 58}
            y2={yQ0Bot + 11}
            stroke={board.mainEnergized ? ink : deadInk}
            strokeWidth={1.1}
          />
          <rect
            x={cx - 98}
            y={yQ0Bot + 3}
            width={40}
            height={16}
            fill={bgColor}
            stroke={board.mainEnergized ? ink : deadInk}
            strokeWidth={1.15}
          />
          <text
            x={cx - 78}
            y={yQ0Bot + 14}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight="700"
            fill={board.mainEnergized ? ink : deadInk}
            fontFamily={CAD_FONT}
          >
            DPS T2
          </text>
          {/* Símbolo breve de tierra bajo DPS */}
          <line x1={cx - 78} y1={yQ0Bot + 19} x2={cx - 78} y2={yQ0Bot + 26} stroke={peColor} strokeWidth={1.1} />
          <line x1={cx - 84} y1={yQ0Bot + 26} x2={cx - 72} y2={yQ0Bot + 26} stroke={peColor} strokeWidth={1.1} />
          <line x1={cx - 81.5} y1={yQ0Bot + 29} x2={cx - 74.5} y2={yQ0Bot + 29} stroke={peColor} strokeWidth={1.1} />
        </g>
      )}

      {/* Enlace vertical Q0 -> ID */}
      <line
        x1={cx}
        y1={yQ0Bot}
        x2={cx}
        y2={yIdTop}
        stroke={board.mainEnergized ? ink : deadInk}
        strokeWidth={1.35}
      />

      {/* Interruptor Diferencial ID clicable */}
      <g
        onClick={() => (id1Mod?.isTripped ? onTestRcd?.() : onToggleModule?.('id1'))}
        className="cursor-pointer"
        role="button"
        aria-label="Alternar Interruptor Diferencial ID1 en unifilar"
      >
        <rect x={cx - 24} y={yIdTop - 6} width={145} height={58} fill="transparent" />
        {renderIecRcdSymbol(cx, yIdTop, id1Mod?.isClosed !== false && !id1Mod?.isTripped, idStroke, bgColor)}
        <text x={cx + 46} y={yIdTop + 26} fontSize={9.5} fontWeight="700" fill={idStroke} fontFamily={CAD_FONT}>
          ID
        </text>
        <text x={cx + 46} y={yIdTop + 37} fontSize={9} fontWeight="600" fill={idStroke} fontFamily={CAD_FONT}>
          {mainPoles} × {board.rcdInA}A
        </text>
        <text
          x={cx + 46}
          y={yIdTop + 48}
          fontSize={8.8}
          fontWeight={id1Mod?.isTripped ? '700' : '500'}
          fill={id1Mod?.isTripped ? tripColor : inkSoft}
          fontFamily={CAD_FONT}
        >
          {id1Mod?.isTripped ? 'DISPARADO' : '0,030 A'}
        </text>
      </g>

      {/* Bajada ID -> Barra Principal */}
      <line x1={cx} y1={yIdToroid + 6.5} x2={cx} y2={yBus} stroke={busStroke} strokeWidth={1.35} />
      {renderConductorSlashes(cx, yPreBusSlash, mainPoles, busStroke, 'bus-slashes')}

      {/* Barra Principal de Distribución (sólida gruesa estilo CAD) */}
      <text
        x={busLeft}
        y={yBus - 8}
        fontSize={9.5}
        fontWeight="700"
        fill={ink}
        fontFamily={CAD_FONT}
        letterSpacing="0.015em"
      >
        {busHeaderText}
      </text>
      <rect x={busLeft} y={yBus - 3} width={Math.max(40, busRight - busLeft)} height={6} fill={busStroke} />

      {/* Línea horizontal discontinua de Puesta a Tierra (PE) en verde */}
      <line
        x1={busLeft}
        y1={yPe}
        x2={busRight}
        y2={yPe}
        stroke={peColor}
        strokeWidth={1.15}
        strokeDasharray="5 3"
      />

      {/* Circuitos salientes alineados 1:1 con columnas de la tabla inferior */}
      {board.branches.map((br, i) => {
        const bx = firstBranchX + i * colW;
        const isSeparateEm = br.isEmergency && board.config.separateEmergency;
        const topLive = isSeparateEm ? board.mainEnergized : board.busbarEnergized;
        const lineStroke = !topLive
          ? deadInk
          : !br.isClosed
            ? deadInk
            : br.autoOpenedByDaylight
              ? warnColor
              : br.isEmergency
                ? tripColor
                : ink;
        const brIcuKa = br.inAmps >= 20 ? '4,5 KA' : '3 KA';

        return (
          <g key={br.id}>
            {/* Derivación superior desde barra (o aguas arriba del ID para Emergencia independiente) */}
            {isSeparateEm ? (
              <path
                d={`M ${cx} ${yIdTop - 10} L ${bx} ${yIdTop - 10} L ${bx} ${yBrItmTop}`}
                fill="none"
                stroke={topLive ? tripColor : deadInk}
                strokeWidth={1.25}
                strokeDasharray="4 2.5"
              />
            ) : (
              <line
                x1={bx}
                y1={yBus + 3}
                x2={bx}
                y2={yBrItmTop}
                stroke={topLive ? ink : deadInk}
                strokeWidth={1.25}
              />
            )}

            {/* Rayas diagonales aguas arriba del ITM */}
            {renderConductorSlashes(bx, yBrTopSlash, 2, topLive ? (isSeparateEm ? tripColor : ink) : deadInk, `br-top-${br.id}`)}

            {/* ITM Seccional clicable */}
            <g
              onClick={() => onToggleModule?.(br.moduleId)}
              className="cursor-pointer"
              role="button"
              aria-label={`Alternar circuito ${br.tag} en unifilar`}
            >
              <rect x={bx - 24} y={yBrItmTop - 6} width={colW - 6} height={36} fill="transparent" />
              {renderIecItmSymbol(bx, yBrItmTop, br.isClosed, lineStroke)}
              <text x={bx + 9} y={yBrItmTop + 7} fontSize={9} fontWeight="700" fill={lineStroke} fontFamily={CAD_FONT}>
                ITM
              </text>
              <text x={bx + 9} y={yBrItmTop + 17.5} fontSize={8.8} fontWeight="600" fill={lineStroke} fontFamily={CAD_FONT}>
                C2×{br.inAmps}A
              </text>
              <text x={bx + 9} y={yBrItmTop + 28} fontSize={8.5} fill={inkSoft} fontFamily={CAD_FONT}>
                {brIcuKa}
              </text>
            </g>

            {/* Línea saliente hacia la carga */}
            <line x1={bx} y1={yBrItmBot} x2={bx} y2={yBotArrow} stroke={lineStroke} strokeWidth={1.25} />

            {/* Indicador compacto RC1 solo si el circuito está controlado por crepuscular */}
            {br.isDaylightControlled && (
              <g>
                <rect
                  x={bx + 6}
                  y={yBrItmBot + 5}
                  width={26}
                  height={13}
                  rx={2}
                  fill={bgColor}
                  stroke={br.autoOpenedByDaylight ? warnColor : inkSoft}
                  strokeWidth={1}
                />
                <text
                  x={bx + 19}
                  y={yBrItmBot + 14}
                  textAnchor="middle"
                  fontSize={7.8}
                  fontWeight="700"
                  fill={br.autoOpenedByDaylight ? warnColor : inkSoft}
                  fontFamily={CAD_FONT}
                >
                  RC1
                </text>
              </g>
            )}

            {/* Rayas diagonales aguas abajo del ITM */}
            {renderConductorSlashes(bx, yBrBotSlash, 2, lineStroke, `br-bot-${br.id}`)}

            {/* Punto verde de empalme PE + etiqueta */}
            <circle cx={bx} cy={yPe} r={3.2} fill={peColor} />
            <text x={bx + 7} y={yPe - 4} fontSize={8.5} fontWeight="700" fill={peColor} fontFamily={CAD_FONT}>
              PE
            </text>

            {/* Flecha triangular abierta de salida */}
            {renderDownArrow(bx, yBotArrow, lineStroke, bgColor)}
          </g>
        );
      })}

      {/* Tabla técnica inferior alineada 1:1 con cada columna de circuito */}
      <g>
        {/* Borde exterior */}
        <rect
          x={tableLeft}
          y={yTable}
          width={tableW}
          height={tableRows * rowH}
          fill={bgColor}
          stroke={gridStroke}
          strokeWidth={1.15}
        />

        {/* Líneas horizontales */}
        {[1, 2, 3].map((rIdx) => (
          <line
            key={rIdx}
            x1={tableLeft}
            y1={yTable + rIdx * rowH}
            x2={tableLeft + tableW}
            y2={yTable + rIdx * rowH}
            stroke={gridStroke}
            strokeWidth={0.95}
          />
        ))}

        {/* Divisores verticales: cabecera izquierda + 1 columna por circuito */}
        <line
          x1={tableLeft + leftColW}
          y1={yTable}
          x2={tableLeft + leftColW}
          y2={yTable + tableRows * rowH}
          stroke={gridStroke}
          strokeWidth={1.05}
        />
        {board.branches.map((br, i) => {
          const colX = tableLeft + leftColW + i * colW;
          const colCenterX = colX + colW / 2;
          const phaseText = br.phaseAssign === 'RST' ? 'RST' : `${br.phaseAssign}N`;
          const sectionText = `2×${String(br.sectionMm2).replace('.', ',')}+PE`;
          const destinoText = formatCompactDestino(br.roomName, br.isEmergency);

          return (
            <g key={`tbl-${br.id}`}>
              {i > 0 && (
                <line
                  x1={colX}
                  y1={yTable}
                  x2={colX}
                  y2={yTable + tableRows * rowH}
                  stroke={gridStroke}
                  strokeWidth={0.95}
                />
              )}
              <text
                x={colCenterX}
                y={yTable + rowH * 0.68}
                textAnchor="middle"
                fontSize={9.2}
                fontWeight="700"
                fill={ink}
                fontFamily={CAD_FONT}
              >
                {br.tag}
              </text>
              <text
                x={colCenterX}
                y={yTable + rowH * 1.68}
                textAnchor="middle"
                fontSize={9}
                fontWeight="600"
                fill={ink}
                fontFamily={CAD_FONT}
              >
                {phaseText}
              </text>
              <text
                x={colCenterX}
                y={yTable + rowH * 2.68}
                textAnchor="middle"
                fontSize={8.6}
                fill={inkSoft}
                fontFamily={CAD_FONT}
              >
                {sectionText}
              </text>
              <text
                x={colCenterX}
                y={yTable + rowH * 3.68}
                textAnchor="middle"
                fontSize={8.5}
                fontWeight="600"
                fill={br.isEmergency ? tripColor : ink}
                fontFamily={CAD_FONT}
              >
                {destinoText}
              </text>
            </g>
          );
        })}

        {/* Rótulos fijos de columna izquierda */}
        {['CIRCUITO', 'FASE', 'SECCIÓN', 'DESTINO'].map((label, rIdx) => (
          <text
            key={label}
            x={tableLeft + leftColW / 2}
            y={yTable + rowH * (rIdx + 0.68)}
            textAnchor="middle"
            fontSize={8.8}
            fontWeight="700"
            fill={ink}
            fontFamily={CAD_FONT}
            letterSpacing="0.02em"
          >
            {label}
          </text>
        ))}
      </g>
    </svg>
  );
};
