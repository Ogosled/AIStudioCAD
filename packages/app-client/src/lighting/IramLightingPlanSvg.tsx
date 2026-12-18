import React from 'react';
import { IramDimension } from '../blueprint/IramSheetFrameA3';
import { ArtemisIramSeal } from '../components/ArtemisLogo';
import type { NetlistCircuitAudit } from '../sizing/aea90364Engine';
import type {
  DaylightConfig,
  LightingRoom,
  LuminaireSpec,
  PhotometricSummary,
  PlacedLuminaire,
} from './lightingTypes';
import {
  buildRoomPolygon,
  getEffectiveMountHeight,
  getFixture,
  getObstacleWorldBox,
  getRoomBounds,
  getWindowWorldGeometry,
} from './lightingEngine';
import { buildLuminaireBom, type LightingReportMeta } from './lightingReportData';

export interface IramLightingPlanSvgProps {
  rooms: LightingRoom[];
  luminaires: PlacedLuminaire[];
  summary: PhotometricSummary;
  daylight: DaylightConfig;
  audits: NetlistCircuitAudit[];
  meta: LightingReportMeta;
  svgRef?: React.RefObject<SVGSVGElement>;
}

const RIGHT_X = 940;
const RIGHT_W = 700;
const TITLE_Y = 956;
const STANDARD_SCALES = [50, 75, 100, 125, 150, 200, 250];

function renderLuminaireSymbol(
  shape: LuminaireSpec['shape'],
  cx: number,
  cy: number,
  size = 1,
  category?: LuminaireSpec['category'],
  isWaterproof = false
): React.ReactNode {
  const s = size;

  // 7. Luminaria Autónoma de Emergencia (IRAM 2010 / AEA: rectángulo con banda negra superior + sigla E)
  if (category === 'emergencia') {
    const w = 16 * s;
    const h = 10 * s;
    return (
      <g>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} />
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h * 0.34} fill="#0f172a" />
        <text x={cx} y={cy + h * 0.34} textAnchor="middle" fontSize={7.2 * s} fontWeight="bold" fill="#0f172a">
          E
        </text>
      </g>
    );
  }

  // 3. Artefacto modular / Panel LED: rectángulo perimetral + boca de techo IRAM (círculo + cruz)
  if (shape === 'panel') {
    const r = 4.6 * s;
    const cr = 7.2 * s;
    return (
      <g>
        <rect x={cx - 8.5 * s} y={cy - 8.5 * s} width={17 * s} height={17 * s} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
        <line x1={cx - cr} y1={cy} x2={cx + cr} y2={cy} stroke="#0f172a" strokeWidth={0.95} />
        <line x1={cx} y1={cy - cr} x2={cx} y2={cy + cr} stroke="#0f172a" strokeWidth={0.95} />
      </g>
    );
  }

  // 4. Lineal / Tubo fluorescente / Listón: |---o---| con topes terminales y envolvente en estanco IP65
  if (shape === 'batten' || shape === 'linear') {
    const halfL = 13 * s;
    const tick = 4.4 * s;
    return (
      <g>
        {(shape === 'batten' || isWaterproof) && (
          <rect
            x={cx - halfL + 1.5 * s}
            y={cy - 3.6 * s}
            width={(halfL - 1.5 * s) * 2}
            height={7.2 * s}
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth={0.85}
          />
        )}
        <line x1={cx - halfL} y1={cy} x2={cx + halfL} y2={cy} stroke="#0f172a" strokeWidth={1.35} />
        <line x1={cx - halfL} y1={cy - tick} x2={cx - halfL} y2={cy + tick} stroke="#0f172a" strokeWidth={1.35} />
        <line x1={cx + halfL} y1={cy - tick} x2={cx + halfL} y2={cy + tick} stroke="#0f172a" strokeWidth={1.35} />
        <circle cx={cx} cy={cy} r={2.4 * s} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
      </g>
    );
  }

  // 5. Proyector / Reflector: boca circular + arco reflector posterior + 3 rayos divergentes
  if (shape === 'flood') {
    const r = 5.0 * s;
    return (
      <g>
        <path
          d={`M ${cx - 7.5 * s},${cy + 1.5 * s} A ${8.2 * s} ${8.2 * s} 0 0 1 ${cx + 7.5 * s},${cy + 1.5 * s}`}
          fill="none"
          stroke="#0f172a"
          strokeWidth={1.35}
        />
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
        <line x1={cx} y1={cy + r} x2={cx} y2={cy + 11 * s} stroke="#0f172a" strokeWidth={1.0} />
        <line x1={cx - 3.2 * s} y1={cy + r - 0.8 * s} x2={cx - 7.2 * s} y2={cy + 10.2 * s} stroke="#0f172a" strokeWidth={1.0} />
        <line x1={cx + 3.2 * s} y1={cy + r - 0.8 * s} x2={cx + 7.2 * s} y2={cy + 10.2 * s} stroke="#0f172a" strokeWidth={1.0} />
      </g>
    );
  }

  // 6. Aplique de pared / Tortuga: línea base de muro tangente + círculo con cruz
  if (shape === 'bulkhead') {
    const r = 5.2 * s;
    return (
      <g>
        <line x1={cx - 8.5 * s} y1={cy - r} x2={cx + 8.5 * s} y2={cy - r} stroke="#0f172a" strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
        <line x1={cx - 3.8 * s} y1={cy - 3.8 * s} x2={cx + 3.8 * s} y2={cy + 3.8 * s} stroke="#0f172a" strokeWidth={0.9} />
        <line x1={cx - 3.8 * s} y1={cy + 3.8 * s} x2={cx + 3.8 * s} y2={cy - 3.8 * s} stroke="#0f172a" strokeWidth={0.9} />
      </g>
    );
  }

  // 2. High-Bay Industrial: doble círculo concéntrico + cruz de ejes ortogonal sobresaliendo
  if (shape === 'highbay') {
    const cr = 10 * s;
    return (
      <g>
        <circle cx={cx} cy={cy} r={7.5 * s} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} />
        <circle cx={cx} cy={cy} r={4.2 * s} fill="none" stroke="#0f172a" strokeWidth={1.0} />
        <line x1={cx - cr} y1={cy} x2={cx + cr} y2={cy} stroke="#0f172a" strokeWidth={1.0} />
        <line x1={cx} y1={cy - cr} x2={cx} y2={cy + cr} stroke="#0f172a" strokeWidth={1.0} />
      </g>
    );
  }

  // 1. Boca de techo / Centro de luz (downlight, spot): círculo + cruz de ejes ortogonal sobresaliendo
  const cr = 9.5 * s;
  return (
    <g>
      <circle cx={cx} cy={cy} r={6.5 * s} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} />
      <line x1={cx - cr} y1={cy} x2={cx + cr} y2={cy} stroke="#0f172a" strokeWidth={1.0} />
      <line x1={cx} y1={cy - cr} x2={cx} y2={cy + cr} stroke="#0f172a" strokeWidth={1.0} />
    </g>
  );
}

/**
 * Lámina técnica IRAM A3 apaisada de Planta de Iluminación estilo AutoCAD (IRAM 4504/4505/4508/4513 · IRAM-AADL J 20-06).
 * Diseño limpio sin saturación visual: muros, aberturas, obstáculos, símbolos IEC, cotas de recinto + primeros ejes y rótulo IRAM.
 */
export const IramLightingPlanSvg: React.FC<IramLightingPlanSvgProps> = ({
  rooms,
  luminaires,
  summary,
  daylight,
  audits,
  meta,
  svgRef,
}) => {
  const cols = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];

  // Calcular bounding box del conjunto de recintos en metros
  let wMinX = Infinity, wMinY = Infinity, wMaxX = -Infinity, wMaxY = -Infinity;
  for (const r of rooms) {
    const b = getRoomBounds(r);
    if (b.minX < wMinX) wMinX = b.minX;
    if (b.minY < wMinY) wMinY = b.minY;
    if (b.maxX > wMaxX) wMaxX = b.maxX;
    if (b.maxY > wMaxY) wMaxY = b.maxY;
  }
  if (!Number.isFinite(wMinX)) {
    wMinX = 0; wMinY = 0; wMaxX = 12; wMaxY = 8;
  }
  const worldW = Math.max(2, wMaxX - wMinX);
  const worldH = Math.max(2, wMaxY - wMinY);

  // Área izquierda útil para dibujo (x: 100..940, y: 40..1148), con margen generoso para cotas externas
  const drawX0 = 178;
  const drawY0 = 148;
  const drawW = 685;
  const drawH = 875;

  // A3 real = 420 mm = 1680 px -> 4 px = 1 mm -> 1 m a escala 1:S = 4000 / S px
  let scaleDenom = STANDARD_SCALES[STANDARD_SCALES.length - 1];
  for (const s of STANDARD_SCALES) {
    const pxPerM = 4000 / s;
    if (worldW * pxPerM <= drawW && worldH * pxPerM <= drawH) {
      scaleDenom = s;
      break;
    }
  }
  const pxPerM = Math.min(4000 / scaleDenom, drawW / worldW, drawH / worldH);
  const planPxW = worldW * pxPerM;
  const planPxH = worldH * pxPerM;
  const originPxX = drawX0 + (drawW - planPxW) / 2;
  const originPxY = drawY0 + (drawH - planPxH) / 2;

  const toX = (mx: number) => originPxX + (mx - wMinX) * pxPerM;
  const toY = (my: number) => originPxY + (my - wMinY) * pxPerM;

  const bomRows = buildLuminaireBom(rooms, luminaires);
  const shownBom = bomRows.slice(0, 10);
  const bomRowH = 22;
  const bomBottomY = 82 + shownBom.length * bomRowH;

  const photoTableY = Math.max(295, bomBottomY + 22);
  const photoRowH = 22;
  const shownRooms = summary.rooms.slice(0, 8);
  const photoBottomY = photoTableY + 40 + shownRooms.length * photoRowH;

  const symRefY = Math.max(520, photoBottomY + 22);
  const symRefH = 92;
  const notesY = Math.max(630, symRefY + symRefH + 18);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1680 1188"
      className="w-full h-auto bg-white select-none block"
      style={{ color: '#0f172a', fontFamily: 'Consolas, "Courier New", monospace', backgroundColor: '#ffffff' }}
    >
      <defs>
        <pattern id="iram-ansi31" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={8} stroke="#94a3b8" strokeWidth={1.1} />
        </pattern>
        <pattern id="iram-wall-hatch" width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={5} stroke="#cbd5e1" strokeWidth={1.2} />
        </pattern>
      </defs>

      {/* Fondo blanco A3 */}
      <rect x={0} y={0} width={1680} height={1188} fill="#ffffff" />
      <rect x={2} y={2} width={1676} height={1184} fill="none" stroke="#94a3b8" strokeWidth={0.8} />

      {/* Margen de encarpetado 25mm */}
      <circle cx={48} cy={594 - 160} r={8} fill="none" stroke="#64748b" strokeWidth={0.8} strokeDasharray="3 2" />
      <circle cx={48} cy={594 + 160} r={8} fill="none" stroke="#64748b" strokeWidth={0.8} strokeDasharray="3 2" />
      <text transform="translate(30, 594) rotate(-90)" textAnchor="middle" fontSize={7.5} fill="#64748b" letterSpacing={1.2}>
        MARGEN DE ENCARPETADO 25 mm — NORMA IRAM 4504 (FORMATO A3: 420 × 297 mm)
      </text>

      {/* Marco grilla perimetral y recuadro útil IRAM 4502 */}
      <rect x={84} y={24} width={1572} height={1140} fill="none" stroke="#0f172a" strokeWidth={0.9} />
      <rect x={100} y={40} width={1540} height={1108} fill="none" stroke="#0f172a" strokeWidth={2.2} />
      <line x1={RIGHT_X} y1={40} x2={RIGHT_X} y2={1148} stroke="#0f172a" strokeWidth={1.8} />

      {cols.map((c, idx) => {
        const w = 1540 / cols.length;
        const x0 = 100 + idx * w;
        const midX = x0 + w / 2;
        return (
          <g key={c}>
            {idx > 0 && (
              <>
                <line x1={x0} y1={24} x2={x0} y2={40} stroke="#0f172a" strokeWidth={0.8} />
                <line x1={x0} y1={1148} x2={x0} y2={1164} stroke="#0f172a" strokeWidth={0.8} />
              </>
            )}
            <text x={midX} y={35} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">{c}</text>
            <text x={midX} y={1159} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">{c}</text>
          </g>
        );
      })}
      {rows.map((r, idx) => {
        const h = 1108 / rows.length;
        const y0 = 40 + idx * h;
        const midY = y0 + h / 2;
        return (
          <g key={r}>
            {idx > 0 && (
              <>
                <line x1={84} y1={y0} x2={100} y2={y0} stroke="#0f172a" strokeWidth={0.8} />
                <line x1={1640} y1={y0} x2={1656} y2={y0} stroke="#0f172a" strokeWidth={0.8} />
              </>
            )}
            <text x={92} y={midY + 3} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">{r}</text>
            <text x={1648} y={midY + 3} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">{r}</text>
          </g>
        );
      })}

      {/* Marcas de centrado IRAM 4504 */}
      <line x1={870} y1={24} x2={870} y2={48} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={870} y1={1140} x2={870} y2={1164} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={84} y1={594} x2={108} y2={594} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={1632} y1={594} x2={1656} y2={594} stroke="#0f172a" strokeWidth={1.6} />

      {/* ================================================================= */}
      {/* ÁREA DE PLANTA ESTILO AUTOCAD (x=100..940, y=40..1148)             */}
      {/* ================================================================= */}
      <g id="lighting-plan-header">
        <text x={122} y={66} fontSize={12} fontWeight="bold" fill="#0f172a">
          PLANTA GENERAL DE ILUMINACIÓN NORMALIZADA — REPLANTEO Y CIRCUITOS
        </text>
        <text x={122} y={82} fontSize={8.2} fill="#475569">
          Cotas en metros (m) · Escala real normalizada 1:{scaleDenom} · Normativa IRAM 4513 / IRAM-AADL J 20-06 / AEA 90364
        </text>
        <line x1={120} y1={90} x2={920} y2={90} stroke="#cbd5e1" strokeWidth={0.8} />
      </g>

      {/* Símbolo Norte Arquitectónico (esquina superior derecha del plano) */}
      <g transform={`translate(888, 128) rotate(${daylight.northAngleDeg || 0})`}>
        <circle cx={0} cy={0} r={19} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
        <polygon points="0,-16 5,6 0,2 -5,6" fill="#0f172a" />
        <polygon points="0,16 5,-6 0,-2 -5,-6" fill="none" stroke="#0f172a" strokeWidth={0.8} />
        <g transform={`rotate(${-(daylight.northAngleDeg || 0)})`}>
          <text x={0} y={-23} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">N</text>
        </g>
      </g>

      {/* Recintos, Muros, Ventanas, Obstáculos, Luminarias y Cotas */}
      {rooms.map((room, rIdx) => {
        const poly = buildRoomPolygon(room);
        const bounds = getRoomBounds(room);
        const polyPts = poly.map((p) => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`).join(' ');
        const rLums = luminaires.filter((l) => l.roomId === room.id);
        const spec = getFixture(room.luminaireId);
        const rStat = summary.rooms.find((s) => s.roomId === room.id);
        const mountH = getEffectiveMountHeight(room, spec);

        // Calcular primeros ejes X e Y limpios para cota de replanteo (sin saturación)
        const uniqueXs = Array.from(new Set(rLums.map((l) => Number(l.x.toFixed(2))))).sort((a, b) => a - b);
        const uniqueYs = Array.from(new Set(rLums.map((l) => Number(l.y.toFixed(2))))).sort((a, b) => a - b);

        return (
          <g key={room.id} id={`plan-room-${room.id}`}>
            {/* Muro perimetral estilo AutoCAD (trazo grueso exterior + relleno muro fino) */}
            <polygon points={polyPts} fill="url(#iram-wall-hatch)" stroke="#0f172a" strokeWidth={5.2} strokeLinejoin="miter" />
            <polygon points={polyPts} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} strokeLinejoin="miter" />

            {/* Obstáculos con hatch ANSI31 suave */}
            {(room.obstacles || []).map((obs) => {
              const box = getObstacleWorldBox(room, obs);
              const ox = toX(box.minX);
              const oy = toY(box.minY);
              const ow = Math.max(4, (box.maxX - box.minX) * pxPerM);
              const oh = Math.max(4, (box.maxY - box.minY) * pxPerM);
              return (
                <g key={obs.id}>
                  <rect x={ox} y={oy} width={ow} height={oh} fill="url(#iram-ansi31)" stroke="#334155" strokeWidth={1.1} />
                  {obs.kind === 'column' && (
                    <>
                      <line x1={ox} y1={oy} x2={ox + ow} y2={oy + oh} stroke="#334155" strokeWidth={0.7} />
                      <line x1={ox + ow} y1={oy} x2={ox} y2={oy + oh} stroke="#334155" strokeWidth={0.7} />
                    </>
                  )}
                  <text
                    x={ox + ow / 2}
                    y={oy + oh / 2 + 2.5}
                    textAnchor="middle"
                    fontSize={6.5}
                    fontWeight="bold"
                    fill="#0f172a"
                  >
                    {obs.name.length > 12 ? obs.name.slice(0, 11) : obs.name}
                  </text>
                </g>
              );
            })}

            {/* Ventanas arquitectónicas sobre los muros */}
            {(room.windows || []).map((win) => {
              const wg = getWindowWorldGeometry(room, win, daylight.northAngleDeg);
              if (!wg) return null;
              const x1 = toX(wg.a.x);
              const y1 = toY(wg.a.y);
              const x2 = toX(wg.b.x);
              const y2 = toY(wg.b.y);
              const len = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
              const nx = -(y2 - y1) / len;
              const ny = (x2 - x1) / len;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const outSign = (-wg.inNx * nx + -wg.inNy * ny) >= 0 ? 1 : -1;

              return (
                <g key={win.id}>
                  {/* Abertura blanca sobre espesor de muro */}
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth={6} />
                  {/* Doble línea vidrio normalizada */}
                  <line x1={x1 + nx * 2.2} y1={y1 + ny * 2.2} x2={x2 + nx * 2.2} y2={y2 + ny * 2.2} stroke="#0284c7" strokeWidth={1.1} />
                  <line x1={x1 - nx * 2.2} y1={y1 - ny * 2.2} x2={x2 - nx * 2.2} y2={y2 - ny * 2.2} stroke="#0284c7" strokeWidth={1.1} />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth={0.7} />
                  <text
                    x={mx + nx * 12 * outSign}
                    y={my + ny * 12 * outSign + 2.5}
                    textAnchor="middle"
                    fontSize={6.8}
                    fontWeight="bold"
                    fill="#0369a1"
                  >
                    {win.name.replace(/^Ventana\s+/i, '').replace(/^Ventanal\s+/i, '')}
                  </text>
                </g>
              );
            })}

            {/* Marcas cortas de replanteo y Luminarias Normalizadas IRAM 2010 */}
            {(() => {
              const uniqueZones = Array.from(new Set(rLums.map((l) => l.circuitId || 'C1'))).sort();
              const multiZone = uniqueZones.length > 1;
              return rLums.map((lum) => {
                const cx = toX(lum.x);
                const cy = toY(lum.y);
                const lumSpec = getFixture(lum.fixtureId);
                const rot = lum.rotationDeg || 0;
                const zIdx = uniqueZones.indexOf(lum.circuitId || 'C1');
                const circuitTag = multiZone
                  ? `C${rIdx + 1}${String.fromCharCode(97 + Math.max(0, zIdx))}`
                  : `C${rIdx + 1}`;
                return (
                  <g key={lum.id}>
                    <g transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}>
                      {renderLuminaireSymbol(
                        lumSpec.shape,
                        cx,
                        cy,
                        0.88,
                        lumSpec.category,
                        lumSpec.ipRating === 'IP65'
                      )}
                    </g>
                    <text x={cx + 12} y={cy + 2.5} fontSize={6.8} fontWeight="bold" fill="#0f172a">
                      {lumSpec.code}·{circuitTag}
                    </text>
                  </g>
                );
              });
            })()}

            {/* Rótulo limpio interior del local */}
            <g transform={`translate(${toX((bounds.minX + bounds.maxX) / 2)}, ${toY(bounds.maxY) - 16})`}>
              <rect x={-72} y={-10} width={144} height={18} rx={3} fill="#ffffff" opacity={0.9} stroke="#94a3b8" strokeWidth={0.6} />
              <text x={0} y={2} textAnchor="middle" fontSize={7.5} fontWeight="bold" fill="#0f172a">
                {room.name.toUpperCase()} · {rStat?.areaM2 ?? 0} m² · h={mountH.toFixed(1)}m
              </text>
            </g>

            {/* Cotas IRAM 4513: Largo total arriba y primer eje X */}
            <IramDimension
              x1={toX(bounds.minX)}
              y1={toY(bounds.minY)}
              x2={toX(bounds.maxX)}
              y2={toY(bounds.minY)}
              offset={rIdx % 2 === 0 ? -36 : -54}
              label={`${bounds.spanX.toFixed(2)} m`}
              orientation="horizontal"
            />
            {uniqueXs.length >= 1 && (
              <IramDimension
                x1={toX(bounds.minX)}
                y1={toY(bounds.minY)}
                x2={toX(uniqueXs[0])}
                y2={toY(bounds.minY)}
                offset={-16}
                label={`${(uniqueXs[0] - bounds.minX).toFixed(2)}`}
                orientation="horizontal"
                color="#475569"
              />
            )}
            {uniqueXs.length >= 2 && (
              <IramDimension
                x1={toX(uniqueXs[0])}
                y1={toY(bounds.minY)}
                x2={toX(uniqueXs[1])}
                y2={toY(bounds.minY)}
                offset={-16}
                label={`${(uniqueXs[1] - uniqueXs[0]).toFixed(2)}`}
                orientation="horizontal"
                color="#0369a1"
              />
            )}

            {/* Cota vertical de ancho total (izquierda en primer recinto, derecha en último/pares) */}
            {rIdx === 0 ? (
              <>
                <IramDimension
                  x1={toX(bounds.minX)}
                  y1={toY(bounds.minY)}
                  x2={toX(bounds.minX)}
                  y2={toY(bounds.maxY)}
                  offset={-36}
                  label={`${bounds.spanY.toFixed(2)} m`}
                  orientation="vertical"
                />
                {uniqueYs.length >= 1 && (
                  <IramDimension
                    x1={toX(bounds.minX)}
                    y1={toY(bounds.minY)}
                    x2={toX(bounds.minX)}
                    y2={toY(uniqueYs[0])}
                    offset={-16}
                    label={`${(uniqueYs[0] - bounds.minY).toFixed(2)}`}
                    orientation="vertical"
                    color="#475569"
                  />
                )}
              </>
            ) : (
              <IramDimension
                x1={toX(bounds.maxX)}
                y1={toY(bounds.minY)}
                x2={toX(bounds.maxX)}
                y2={toY(bounds.maxY)}
                offset={rIdx === rooms.length - 1 ? 26 : 16}
                label={`${bounds.spanY.toFixed(2)} m`}
                orientation="vertical"
              />
            )}
          </g>
        );
      })}

      {/* Escala Gráfica Métrica IRAM (esquina inferior izquierda) */}
      <g transform="translate(128, 1096)">
        <text x={0} y={-8} fontSize={7.5} fontWeight="bold" fill="#0f172a">
          ESCALA GRÁFICA 1:{scaleDenom} (METROS)
        </text>
        {[0, 1, 2, 3, 4].map((step) => {
          const sx = step * Math.min(34, pxPerM);
          const sw = Math.min(34, pxPerM);
          return (
            <g key={step}>
              <rect
                x={sx}
                y={0}
                width={sw}
                height={7}
                fill={step % 2 === 0 ? '#0f172a' : '#ffffff'}
                stroke="#0f172a"
                strokeWidth={0.9}
              />
              <text x={sx} y={17} textAnchor="middle" fontSize={7} fill="#0f172a">{step}</text>
            </g>
          );
        })}
        <text x={5 * Math.min(34, pxPerM)} y={17} textAnchor="middle" fontSize={7} fill="#0f172a">5 m</text>
      </g>

      {/* ================================================================= */}
      {/* COLUMNA TÉCNICA DERECHA (x=940..1640)                             */}
      {/* ================================================================= */}

      {/* 1. Cuadro de Referencias y Cómputo de Luminarias */}
      <g id="lighting-bom-table">
        <rect x={RIGHT_X} y={40} width={RIGHT_W} height={22} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />
        <text x={RIGHT_X + RIGHT_W / 2} y={55} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0f172a">
          REFERENCIAS Y CÓMPUTO DE LUMINARIAS (IRAM-AADL J 20-06)
        </text>
        <rect x={RIGHT_X} y={62} width={RIGHT_W} height={20} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.9} />
        {[
          { x: 940, w: 50, label: 'SÍMB.', align: 'middle' as const },
          { x: 990, w: 56, label: 'CÓD.', align: 'middle' as const },
          { x: 1046, w: 40, label: 'CANT', align: 'middle' as const },
          { x: 1086, w: 294, label: 'LUMINARIA / MARCA Y MODELO', align: 'start' as const },
          { x: 1380, w: 120, label: 'FLUJO / POT.', align: 'start' as const },
          { x: 1500, w: 140, label: 'MONTAJE / IP', align: 'start' as const },
        ].map((col, idx) => (
          <g key={col.label}>
            {idx > 0 && <line x1={col.x} y1={62} x2={col.x} y2={bomBottomY} stroke="#0f172a" strokeWidth={0.7} />}
            <text x={col.align === 'middle' ? col.x + col.w / 2 : col.x + 5} y={75} textAnchor={col.align} fontSize={7.6} fontWeight="bold" fill="#0f172a">
              {col.label}
            </text>
          </g>
        ))}
        {shownBom.map((row, idx) => {
          const ry = 82 + idx * bomRowH;
          const matchSpec = rooms.map((r) => getFixture(r.luminaireId)).find((s) => s.code === row.code);
          return (
            <g key={row.code}>
              <rect x={RIGHT_X} y={ry} width={RIGHT_W} height={bomRowH} fill={idx % 2 === 1 ? '#f8fafc' : '#ffffff'} stroke="#64748b" strokeWidth={0.5} />
              {matchSpec && renderLuminaireSymbol(matchSpec.shape, 965, ry + bomRowH * 0.5, 0.55, matchSpec.category, matchSpec.ipRating === 'IP65')}
              <text x={1018} y={ry + 14} textAnchor="middle" fontSize={7.8} fontWeight="bold" fill="#b91c1c">{row.code}</text>
              <text x={1066} y={ry + 14} textAnchor="middle" fontSize={8} fontWeight="bold" fill="#0f172a">{row.qty}</text>
              <text x={1091} y={ry + 14} fontSize={7.3} fill="#0f172a">
                {`${row.brand} · ${row.name}`.slice(0, 44)}
              </text>
              <text x={1385} y={ry + 14} fontSize={7.2} fill="#334155">
                {row.lumensUnit} lm / {row.wattsUnit}W
              </text>
              <text x={1505} y={ry + 14} fontSize={7.1} fill="#0369a1">
                h={row.mountHeightLabel} · {row.ipRating}
              </text>
            </g>
          );
        })}
        <rect x={RIGHT_X} y={62} width={RIGHT_W} height={bomBottomY - 62} fill="none" stroke="#0f172a" strokeWidth={1.1} />
      </g>

      {/* 2. Planilla Fotométrica y Eléctrica por Recinto */}
      <g id="lighting-photometric-table">
        <rect x={RIGHT_X} y={photoTableY} width={RIGHT_W} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.1} />
        <text x={RIGHT_X + RIGHT_W / 2} y={photoTableY + 13.5} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#0f172a">
          VERIFICACIÓN FOTOMÉTRICA Y CIRCUITOS ELÉCTRICOS (AEA 90364)
        </text>
        <rect x={RIGHT_X} y={photoTableY + 20} width={RIGHT_W} height={20} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.8} />
        {[
          { x: 940, w: 170, label: 'RECINTO / LOCAL', align: 'start' as const },
          { x: 1110, w: 58, label: 'SUP. m²', align: 'middle' as const },
          { x: 1168, w: 72, label: 'Emed (lx)', align: 'middle' as const },
          { x: 1240, w: 54, label: 'U0', align: 'middle' as const },
          { x: 1294, w: 58, label: 'CTO.', align: 'middle' as const },
          { x: 1352, w: 138, label: 'CONDUCTOR IRAM', align: 'start' as const },
          { x: 1490, w: 150, label: 'PROT. PIA / ΔV%', align: 'start' as const },
        ].map((col, idx) => (
          <g key={col.label}>
            {idx > 0 && <line x1={col.x} y1={photoTableY + 20} x2={col.x} y2={photoBottomY} stroke="#0f172a" strokeWidth={0.7} />}
            <text x={col.align === 'middle' ? col.x + col.w / 2 : col.x + 5} y={photoTableY + 33} textAnchor={col.align} fontSize={7.3} fontWeight="bold" fill="#0f172a">
              {col.label}
            </text>
          </g>
        ))}
        {shownRooms.map((rs, idx) => {
          const ry = photoTableY + 40 + idx * photoRowH;
          const aud = audits.find((a) => a.tag === `C${idx + 1}`);
          return (
            <g key={rs.roomId}>
              <rect x={RIGHT_X} y={ry} width={RIGHT_W} height={photoRowH} fill={idx % 2 === 1 ? '#f8fafc' : '#ffffff'} stroke="#64748b" strokeWidth={0.5} />
              <text x={945} y={ry + 14} fontSize={7.4} fontWeight="bold" fill="#0f172a">{rs.roomName.slice(0, 23)}</text>
              <text x={1139} y={ry + 14} textAnchor="middle" fontSize={7.4} fill="#0f172a">{rs.areaM2}</text>
              <text x={1204} y={ry + 14} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill={rs.compliant ? '#047857' : '#b45309'}>
                {rs.eAvg} lx ({rs.powerDensityWm2 ?? 0}W/m²)
              </text>
              <text x={1267} y={ry + 14} textAnchor="middle" fontSize={7.1} fill="#0f172a">
                {rs.uniformityU0} / UGR{rs.estimatedUgr ?? 10}
              </text>
              <text x={1323} y={ry + 14} textAnchor="middle" fontSize={7.4} fontWeight="bold" fill="#0369a1">C{idx + 1}</text>
              <text x={1357} y={ry + 14} fontSize={7.2} fill="#0f172a">2×{aud?.sectionMm2 ?? 1.5}+T mm² Cu</text>
              <text x={1495} y={ry + 14} fontSize={7.1} fill="#334155">
                {aud?.protectionTag || `Q${idx + 1}`} C{aud?.inBreakerA ?? 10} · {aud?.deltaVPercent ?? 0.5}%
              </text>
            </g>
          );
        })}
        <rect x={RIGHT_X} y={photoTableY + 20} width={RIGHT_W} height={photoBottomY - (photoTableY + 20)} fill="none" stroke="#0f172a" strokeWidth={1.1} />
      </g>

      {/* 2B. Cuadro Compacto de Referencias de Simbología IRAM 2010 / AEA 90364 */}
      <g id="lighting-iram2010-legend">
        <rect x={RIGHT_X} y={symRefY} width={RIGHT_W} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.1} />
        <text x={RIGHT_X + RIGHT_W / 2} y={symRefY + 13.5} textAnchor="middle" fontSize={8.5} fontWeight="bold" fill="#0f172a">
          SIMBOLOGÍA NORMALIZADA EN PLANTA (IRAM 2010 / AEA 90364)
        </text>
        <rect x={RIGHT_X} y={symRefY + 20} width={RIGHT_W} height={symRefH - 20} fill="#ffffff" stroke="#0f172a" strokeWidth={1.0} />
        {/* Fila 1: 4 símbolos principales */}
        <g transform={`translate(${RIGHT_X + 26}, ${symRefY + 38})`}>
          {renderLuminaireSymbol('downlight', 0, 0, 0.72, 'comercial')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Boca de Techo (Centro)</text>
        </g>
        <g transform={`translate(${RIGHT_X + 205}, ${symRefY + 38})`}>
          {renderLuminaireSymbol('panel', 0, 0, 0.7, 'oficina')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Artef. Modular (Panel)</text>
        </g>
        <g transform={`translate(${RIGHT_X + 385}, ${symRefY + 38})`}>
          {renderLuminaireSymbol('batten', 0, 0, 0.7, 'industrial', true)}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Lineal / Listón Estanco</text>
        </g>
        <g transform={`translate(${RIGHT_X + 558}, ${symRefY + 38})`}>
          {renderLuminaireSymbol('highbay', 0, 0, 0.72, 'industrial')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Campana High-Bay</text>
        </g>
        {/* Fila 2: Reflector, Aplique, Emergencia LAE, Ventana/Obstáculo */}
        <g transform={`translate(${RIGHT_X + 26}, ${symRefY + 69})`}>
          {renderLuminaireSymbol('flood', 0, -2, 0.72, 'exterior')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Proyector / Reflector</text>
        </g>
        <g transform={`translate(${RIGHT_X + 205}, ${symRefY + 69})`}>
          {renderLuminaireSymbol('bulkhead', 0, 0, 0.72, 'exterior')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Aplique de Pared</text>
        </g>
        <g transform={`translate(${RIGHT_X + 385}, ${symRefY + 69})`}>
          {renderLuminaireSymbol('bulkhead', 0, 0, 0.78, 'emergencia')}
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">LAE Emergencia (E)</text>
        </g>
        <g transform={`translate(${RIGHT_X + 558}, ${symRefY + 69})`}>
          <line x1={-10} y1={-2} x2={8} y2={-2} stroke="#0284c7" strokeWidth={1.3} />
          <line x1={-10} y1={2} x2={8} y2={2} stroke="#0284c7" strokeWidth={1.3} />
          <text x={18} y={3} fontSize={7.2} fill="#0f172a">Vano / Ventana</text>
        </g>
      </g>

      {/* 3. Notas Generales Normalizadas */}
      <g id="lighting-plan-notes">
        <rect x={RIGHT_X} y={notesY} width={RIGHT_W} height={Math.max(90, TITLE_Y - notesY - 12)} fill="#f8fafc" stroke="#64748b" strokeWidth={0.9} />
        <text x={RIGHT_X + 10} y={notesY + 16} fontSize={8.2} fontWeight="bold" fill="#0f172a">
          NOTAS TÉCNICAS GENERALES DE OBRA E INSTALACIÓN:
        </text>
        <text x={RIGHT_X + 10} y={notesY + 32} fontSize={7.4} fill="#334155">
          1. Plano de trabajo considerado a +0,85 m NPT. Potencia total instalada: {summary.totalWatts} W ({summary.totalAmps220} A).
        </text>
        <text x={RIGHT_X + 10} y={notesY + 47} fontSize={7.4} fill="#334155">
          2. Conductores IRAM NM 247-3 con puesta a tierra PE continua (verde-amarillo) en toda luminaria y bandeja.
        </text>
        <text x={RIGHT_X + 10} y={notesY + 62} fontSize={7.4} fill="#334155">
          3. Tablero Seccional con Interruptor General Q0, Diferencial 30 mA (ID1) y seccionales curva C (ΔV ≤ 3%).
        </text>
        <text x={RIGHT_X + 10} y={notesY + 77} fontSize={7.4} fill="#334155">
          4. Las cotas de ejes refieren a centros geométricos de artefactos. Verificar en obra interferencias con vigas/ductos.
        </text>
      </g>

      {/* 4. RÓTULO REGLAMENTARIO IRAM 4508 + SÍMBOLO ISO-E IRAM 4501 */}
      <g id="iram-title-block">
        <rect x={RIGHT_X} y={TITLE_Y} width={RIGHT_W} height={192} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
        <line x1={RIGHT_X} y1={TITLE_Y + 78} x2={1640} y2={TITLE_Y + 78} stroke="#0f172a" strokeWidth={1.3} />
        <line x1={RIGHT_X + 250} y1={TITLE_Y} x2={RIGHT_X + 250} y2={TITLE_Y + 138} stroke="#0f172a" strokeWidth={1.1} />

        {[
          { lbl: '', col1: 'PROFESIONAL', col2: 'FECHA', bold: true },
          { lbl: 'Proyectó', col1: meta.authorName, col2: meta.date, bold: false },
          { lbl: 'Matrícula', col1: meta.authorLicense, col2: meta.date, bold: false },
          { lbl: 'Aprobó', col1: 'Dir. Técnica', col2: meta.date, bold: false },
        ].map((r, i) => {
          const ry = TITLE_Y + i * 19.5;
          return (
            <g key={i}>
              {i > 0 && <line x1={RIGHT_X} y1={ry} x2={RIGHT_X + 250} y2={ry} stroke="#64748b" strokeWidth={0.6} />}
              <text x={RIGHT_X + 6} y={ry + 13} fontSize={7.2} fontWeight="bold" fill="#0f172a">{r.lbl}</text>
              <text x={RIGHT_X + 64} y={ry + 13} fontSize={7.2} fontWeight={r.bold ? 'bold' : 'normal'} fill="#0f172a">{r.col1.slice(0, 15)}</text>
              <text x={RIGHT_X + 168} y={ry + 13} fontSize={7.2} fontWeight={r.bold ? 'bold' : 'normal'} fill="#0f172a">{r.col2}</text>
            </g>
          );
        })}
        <line x1={RIGHT_X + 58} y1={TITLE_Y} x2={RIGHT_X + 58} y2={TITLE_Y + 78} stroke="#64748b" strokeWidth={0.6} />
        <line x1={RIGHT_X + 162} y1={TITLE_Y} x2={RIGHT_X + 162} y2={TITLE_Y + 78} stroke="#64748b" strokeWidth={0.6} />

        <text x={RIGHT_X + 260} y={TITLE_Y + 14} fontSize={7.4} fontWeight="bold" fill="#475569">TÍTULO DE OBRA / PROYECTO:</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 34} fontSize={11.5} fontWeight="bold" fill="#0f172a">{meta.projectTitle.slice(0, 36)}</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 51} fontSize={8} fontWeight="bold" fill="#0369a1">PLANO NORMALIZADO DE ILUMINACIÓN Y CIRCUITOS</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 67} fontSize={7.5} fill="#334155">COMITENTE: {meta.clientName.slice(0, 26)} · {meta.location.slice(0, 24)}</text>

        <line x1={RIGHT_X} y1={TITLE_Y + 138} x2={1640} y2={TITLE_Y + 138} stroke="#0f172a" strokeWidth={1.3} />
        <line x1={RIGHT_X + 115} y1={TITLE_Y + 78} x2={RIGHT_X + 115} y2={TITLE_Y + 192} stroke="#0f172a" strokeWidth={1.1} />
        <line x1={1435} y1={TITLE_Y + 78} x2={1435} y2={TITLE_Y + 192} stroke="#0f172a" strokeWidth={1.1} />

        {/* Símbolo ISO-E IRAM 4501 */}
        <text x={RIGHT_X + 57.5} y={TITLE_Y + 90} textAnchor="middle" fontSize={6.8} fontWeight="bold" fill="#475569">PROY. ISO (E)</text>
        <g transform={`translate(${RIGHT_X + 22}, ${TITLE_Y + 112})`} stroke="#0f172a" fill="none">
          <polygon points="0,-7 28,-12 28,12 0,7" strokeWidth={1.1} />
          <line x1={-6} y1={0} x2={34} y2={0} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
          <g transform="translate(56, 0)">
            <circle cx={0} cy={0} r={12} strokeWidth={1.1} />
            <circle cx={0} cy={0} r={6.5} strokeWidth={1.1} />
            <line x1={-16} y1={0} x2={16} y2={0} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
            <line x1={0} y1={-16} x2={0} y2={16} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
          </g>
        </g>

        <text x={RIGHT_X + 182} y={TITLE_Y + 92} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">ESCALA</text>
        <text x={RIGHT_X + 182} y={TITLE_Y + 116} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">1:{scaleDenom}</text>
        <text x={RIGHT_X + 182} y={TITLE_Y + 131} textAnchor="middle" fontSize={6.8} fill="#475569">COTAS EN m</text>

        <text x={RIGHT_X + 260} y={TITLE_Y + 93} fontSize={7.4} fontWeight="bold" fill="#475569">NORMAS TÉCNICAS APLICABLES:</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 109} fontSize={8} fontWeight="bold" fill="#0f172a">IRAM 4501 · 4504 · 4505 · 4508 · 4513</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 125} fontSize={7.8} fill="#334155">IRAM-AADL J 20-06 · Dec. 351/79 · AEA 90364</text>

        <text x={1445} y={TITLE_Y + 93} fontSize={7.4} fontWeight="bold" fill="#475569">PLANO Nº / CÓDIGO:</text>
        <text x={1445} y={TITLE_Y + 117} fontSize={12.5} fontWeight="bold" fill="#0f172a">{meta.drawingNumber}</text>
        <text x={1445} y={TITLE_Y + 132} fontSize={7.6} fill="#334155">REV.: {meta.revision}</text>

        <text x={RIGHT_X + 57.5} y={TITLE_Y + 154} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">FORMATO</text>
        <text x={RIGHT_X + 57.5} y={TITLE_Y + 176} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#0f172a">IRAM A3</text>

        <ArtemisIramSeal x={RIGHT_X + 124} y={TITLE_Y + 148} size={30} color="#0f172a" />
        <text x={RIGHT_X + 162} y={TITLE_Y + 154} fontSize={7.2} fontWeight="bold" fill="#475569">DOCUMENTO GENERADO POR:</text>
        <text x={RIGHT_X + 162} y={TITLE_Y + 174} fontSize={9.5} fontWeight="bold" fill="#0f172a">ARTELECTRICS · ARTEMISTUDIO — LUMINOTECNIA 3D</text>
        <text x={RIGHT_X + 162} y={TITLE_Y + 186} fontSize={7} fill="#64748b">Unidades en metros (m) · Símbolos IRAM 2010 / IEC 60617</text>

        <text x={1537} y={TITLE_Y + 154} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">LÁMINA</text>
        <text x={1537} y={TITLE_Y + 178} textAnchor="middle" fontSize={13.5} fontWeight="bold" fill="#b91c1c">1 / 1</text>
      </g>
    </svg>
  );
};
