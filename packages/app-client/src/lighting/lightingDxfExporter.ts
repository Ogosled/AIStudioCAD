import type { NetlistCircuitAudit } from '../sizing/aea90364Engine';
import type { DaylightConfig, LightingRoom, PhotometricSummary, PlacedLuminaire } from './lightingTypes';
import {
  buildRoomPolygon,
  getFixture,
  getObstacleWorldBox,
  getRoomBounds,
  getWindowWorldGeometry,
} from './lightingEngine';
import type { LightingReportMeta } from './lightingReportData';

function cleanDxfText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/[\r\n]+/g, ' ');
}

function lineEnt(layer: string, x1: number, y1: number, x2: number, y2: number): string {
  return `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
}

function circleEnt(layer: string, cx: number, cy: number, r: number): string {
  return `0\nCIRCLE\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n`;
}

function textEnt(layer: string, x: number, y: number, h: number, txt: string): string {
  return `0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${h.toFixed(3)}\n1\n${cleanDxfText(txt)}\n`;
}

function rectEnt(layer: string, x1: number, y1: number, x2: number, y2: number): string {
  return lineEnt(layer, x1, y1, x2, y1) + lineEnt(layer, x2, y1, x2, y2) + lineEnt(layer, x2, y2, x1, y2) + lineEnt(layer, x1, y2, x1, y1);
}

/**
 * Genera un archivo AutoCAD DXF ASCII R12 (AC1009) en metros (Y invertida respecto a SVG para orientación arquitectónica CAD)
 * con capas separadas: MUROS, VENTANAS, OBSTACULOS, LUMINARIAS, COTAS, TEXTOS y ROTULO.
 */
export function generateLightingPlanDxf(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  meta: LightingReportMeta,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[]
): string {
  let maxY = 10;
  let maxX = 20;
  let minX = 0;
  let minY = 0;

  for (const r of rooms) {
    const b = getRoomBounds(r);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }
  const flipY = (y: number) => maxY - y + 2;

  const layers: { name: string; color: number }[] = [
    { name: 'MUROS', color: 7 },
    { name: 'VENTANAS', color: 4 },
    { name: 'OBSTACULOS', color: 3 },
    { name: 'LUMINARIAS', color: 2 },
    { name: 'COTAS', color: 1 },
    { name: 'TEXTOS', color: 5 },
    { name: 'ROTULO', color: 7 },
  ];

  let out = `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n`;
  out += `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${layers.length}\n`;
  for (const l of layers) {
    out += `0\nLAYER\n2\n${l.name}\n70\n0\n62\n${l.color}\n6\nCONTINUOUS\n`;
  }
  out += `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  // Muros, Ventanas, Obstáculos y Cotas por Recinto
  rooms.forEach((room, rIdx) => {
    const poly = buildRoomPolygon(room);
    const bounds = getRoomBounds(room);
    const wallThick = 0.18;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      out += lineEnt('MUROS', a.x, flipY(a.y), b.x, flipY(b.y));
      // Línea doble de espesor sutil
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1e-4, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      out += lineEnt(
        'MUROS',
        a.x + nx * wallThick * 0.5,
        flipY(a.y + ny * wallThick * 0.5),
        b.x + nx * wallThick * 0.5,
        flipY(b.y + ny * wallThick * 0.5)
      );
    }

    // Ventanas
    for (const win of room.windows || []) {
      const wg = getWindowWorldGeometry(room, win, daylight.northAngleDeg);
      if (!wg) continue;
      out += lineEnt('VENTANAS', wg.a.x, flipY(wg.a.y), wg.b.x, flipY(wg.b.y));
      out += circleEnt('VENTANAS', wg.cx, flipY(wg.cy), 0.14);
      out += textEnt('TEXTOS', wg.cx + 0.15, flipY(wg.cy), 0.22, `${win.name} (${wg.effWidth.toFixed(1)}m)`);
    }

    // Obstáculos
    for (const obs of room.obstacles || []) {
      const box = getObstacleWorldBox(room, obs);
      out += rectEnt('OBSTACULOS', box.minX, flipY(box.maxY), box.maxX, flipY(box.minY));
      out += lineEnt('OBSTACULOS', box.minX, flipY(box.minY), box.maxX, flipY(box.maxY));
      out += textEnt('TEXTOS', box.minX + 0.08, flipY((box.minY + box.maxY) / 2), 0.18, obs.name);
    }

    // Cotas exteriores generales IRAM (en metros)
    const dimTopY = flipY(bounds.minY) + 0.85;
    out += lineEnt('COTAS', bounds.minX, flipY(bounds.minY), bounds.minX, dimTopY + 0.15);
    out += lineEnt('COTAS', bounds.maxX, flipY(bounds.minY), bounds.maxX, dimTopY + 0.15);
    out += lineEnt('COTAS', bounds.minX, dimTopY, bounds.maxX, dimTopY);
    out += textEnt('COTAS', (bounds.minX + bounds.maxX) / 2 - 0.5, dimTopY + 0.12, 0.24, `${bounds.spanX.toFixed(2)} m`);

    const dimLeftX = bounds.minX - 0.85;
    out += lineEnt('COTAS', bounds.minX, flipY(bounds.minY), dimLeftX - 0.15, flipY(bounds.minY));
    out += lineEnt('COTAS', bounds.minX, flipY(bounds.maxY), dimLeftX - 0.15, flipY(bounds.maxY));
    out += lineEnt('COTAS', dimLeftX, flipY(bounds.minY), dimLeftX, flipY(bounds.maxY));
    out += textEnt('COTAS', dimLeftX - 0.8, (flipY(bounds.minY) + flipY(bounds.maxY)) / 2, 0.24, `${bounds.spanY.toFixed(2)} m`);

    // Etiqueta del Recinto y Circuito
    const rStat = summary.rooms.find((s) => s.roomId === room.id);
    out += textEnt(
      'TEXTOS',
      bounds.minX + 0.3,
      flipY(bounds.maxY) + 0.25,
      0.26,
      `${room.name} (${rStat?.areaM2 ?? 0} m2 | E=${rStat?.eAvg ?? 0} lx | C${rIdx + 1})`
    );
  });

  // Luminarias (Simbología Normalizada IRAM 2010 / AEA 90364)
  luminaires.forEach((lum) => {
    const rIdx = Math.max(0, rooms.findIndex((r) => r.id === lum.roomId));
    const spec = getFixture(lum.fixtureId);
    const cy = flipY(lum.y);
    const rotRad = ((lum.rotationDeg || 0) * Math.PI) / 180;
    const rotLine = (dx1: number, dy1: number, dx2: number, dy2: number) => {
      const c = Math.cos(rotRad);
      const s = Math.sin(rotRad);
      return lineEnt(
        'LUMINARIAS',
        lum.x + dx1 * c - dy1 * s,
        cy + dx1 * s + dy1 * c,
        lum.x + dx2 * c - dy2 * s,
        cy + dx2 * s + dy2 * c
      );
    };
    if (spec.category === 'emergencia') {
      out += rectEnt('LUMINARIAS', lum.x - 0.28, cy - 0.16, lum.x + 0.28, cy + 0.16);
      out += lineEnt('LUMINARIAS', lum.x - 0.28, cy + 0.06, lum.x + 0.28, cy + 0.06);
      out += textEnt('LUMINARIAS', lum.x - 0.06, cy - 0.11, 0.16, 'E');
    } else if (lum.shape === 'batten' || lum.shape === 'linear') {
      out += rotLine(-0.48, 0, 0.48, 0);
      out += rotLine(-0.48, -0.15, -0.48, 0.15);
      out += rotLine(0.48, -0.15, 0.48, 0.15);
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.09);
      if (lum.shape === 'batten') {
        out += rotLine(-0.42, -0.11, 0.42, -0.11);
        out += rotLine(0.42, -0.11, 0.42, 0.11);
        out += rotLine(0.42, 0.11, -0.42, 0.11);
        out += rotLine(-0.42, 0.11, -0.42, -0.11);
      }
    } else if (lum.shape === 'panel') {
      out += rectEnt('LUMINARIAS', lum.x - 0.3, cy - 0.3, lum.x + 0.3, cy + 0.3);
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.16);
      out += lineEnt('LUMINARIAS', lum.x - 0.24, cy, lum.x + 0.24, cy);
      out += lineEnt('LUMINARIAS', lum.x, cy - 0.24, lum.x, cy + 0.24);
    } else if (lum.shape === 'flood') {
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.18);
      out += lineEnt('LUMINARIAS', lum.x, cy - 0.18, lum.x, cy - 0.42);
      out += lineEnt('LUMINARIAS', lum.x - 0.12, cy - 0.14, lum.x - 0.28, cy - 0.38);
      out += lineEnt('LUMINARIAS', lum.x + 0.12, cy - 0.14, lum.x + 0.28, cy - 0.38);
    } else if (lum.shape === 'highbay') {
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.26);
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.14);
      out += lineEnt('LUMINARIAS', lum.x - 0.34, cy, lum.x + 0.34, cy);
      out += lineEnt('LUMINARIAS', lum.x, cy - 0.34, lum.x, cy + 0.34);
    } else {
      // Boca de techo / centro o aplique (cruz de ejes sobresaliendo)
      out += circleEnt('LUMINARIAS', lum.x, cy, 0.22);
      out += lineEnt('LUMINARIAS', lum.x - 0.32, cy, lum.x + 0.32, cy);
      out += lineEnt('LUMINARIAS', lum.x, cy - 0.32, lum.x, cy + 0.32);
    }
    const roomZones = Array.from(
      new Set(luminaires.filter((x) => x.roomId === lum.roomId).map((x) => x.circuitId || 'C1'))
    ).sort();
    const zIdx = roomZones.indexOf(lum.circuitId || 'C1');
    const ctoLabel =
      roomZones.length > 1 ? `C${rIdx + 1}${String.fromCharCode(97 + Math.max(0, zIdx))}` : `C${rIdx + 1}`;
    out += textEnt('TEXTOS', lum.x + 0.25, cy - 0.25, 0.16, `${spec.code}-${ctoLabel}`);
  });

  // Marco y Rótulo Técnico resumido en DXF
  const frameX0 = minX - 2.2;
  const frameY0 = flipY(maxY) - 2.0;
  const frameX1 = maxX + 10.5;
  const frameY1 = flipY(minY) + 2.4;
  out += rectEnt('ROTULO', frameX0, frameY0, frameX1, frameY1);
  out += rectEnt('ROTULO', frameX1 - 8.5, frameY0, frameX1, frameY0 + 3.2);
  out += textEnt('ROTULO', frameX1 - 8.2, frameY0 + 2.6, 0.28, meta.projectTitle);
  out += textEnt('ROTULO', frameX1 - 8.2, frameY0 + 2.0, 0.2, `COMITENTE: ${meta.clientName}`);
  out += textEnt('ROTULO', frameX1 - 8.2, frameY0 + 1.5, 0.18, `UBICACION: ${meta.location}`);
  out += textEnt('ROTULO', frameX1 - 8.2, frameY0 + 1.0, 0.18, `PROF.: ${meta.authorName} (${meta.authorLicense})`);
  out += textEnt('ROTULO', frameX1 - 8.2, frameY0 + 0.45, 0.18, `ARTELECTRICS · ARTEMISTUDIO | PLANO: ${meta.drawingNumber} | REV: ${meta.revision} | CIRCUITOS: ${audits.length}`);

  out += `0\nENDSEC\n0\nEOF\n`;
  return out;
}
