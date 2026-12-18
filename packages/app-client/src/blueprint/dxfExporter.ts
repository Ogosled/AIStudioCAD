import type { Netlist, PanelLayout, SwitchgearBrand } from '@cad/shared-schemas';
import { getDefaultSymbolForCategory, getSymbolById } from '@cad/symbol-assets';
import type { RoutedSchematicWire } from '../schematic/schematicWireRouter';
import type { CrossRefEntry } from '../schematic/crossReferences';
import type { PanelGeometry } from '../panel/panelGeometry';
import type { RoutedWire } from '../panel/panelWireRouter';
import { getBrandProfile } from '../panel/brandCatalog';

function dxfHeader(layers: { name: string; color: number }[]): string {
  const layerEntries = layers
    .map(
      (l) =>
        `0\r\nLAYER\r\n2\r\n${l.name}\r\n70\r\n0\r\n62\r\n${l.color}\r\n6\r\nCONTINUOUS`
    )
    .join('\r\n');

  return [
    '0\r\nSECTION\r\n2\r\nHEADER\r\n9\r\n$ACADVER\r\n1\r\nAC1009\r\n9\r\n$INSUNITS\r\n70\r\n4\r\n0\r\nENDSEC',
    `0\r\nSECTION\r\n2\r\nTABLES\r\n0\r\nTABLE\r\n2\r\nLAYER\r\n70\r\n${layers.length}\r\n${layerEntries}\r\n0\r\nENDTAB\r\n0\r\nENDSEC`,
    '0\r\nSECTION\r\n2\r\nENTITIES',
  ].join('\r\n');
}

const dxfFooter = (): string => '0\r\nENDSEC\r\n0\r\nEOF\r\n';

const dxfLine = (layer: string, x1: number, y1: number, x2: number, y2: number): string =>
  `0\r\nLINE\r\n8\r\n${layer}\r\n10\r\n${x1.toFixed(2)}\r\n20\r\n${y1.toFixed(2)}\r\n30\r\n0.0\r\n11\r\n${x2.toFixed(2)}\r\n21\r\n${y2.toFixed(2)}\r\n31\r\n0.0`;

const dxfRect = (layer: string, x: number, y: number, w: number, h: number): string =>
  [
    dxfLine(layer, x, y, x + w, y),
    dxfLine(layer, x + w, y, x + w, y - h),
    dxfLine(layer, x + w, y - h, x, y - h),
    dxfLine(layer, x, y - h, x, y),
  ].join('\r\n');

const dxfCircle = (layer: string, cx: number, cy: number, r: number): string =>
  `0\r\nCIRCLE\r\n8\r\n${layer}\r\n10\r\n${cx.toFixed(2)}\r\n20\r\n${cy.toFixed(2)}\r\n30\r\n0.0\r\n40\r\n${r.toFixed(2)}`;

const dxfText = (layer: string, x: number, y: number, height: number, value: string): string => {
  const safe = value.replace(/[\r\n]/g, ' ').slice(0, 120);
  return `0\r\nTEXT\r\n8\r\n${layer}\r\n10\r\n${x.toFixed(2)}\r\n20\r\n${y.toFixed(2)}\r\n30\r\n0.0\r\n40\r\n${height.toFixed(2)}\r\n1\r\n${safe}`;
};

function layerForWire(index: number, wirePotentials?: Record<number, string>): string {
  const p = wirePotentials?.[index];
  if (p === 'L1') return 'L1';
  if (p === 'L2') return 'L2';
  if (p === 'L3') return 'L3';
  if (p === 'N' || p === 'DC_NEG') return 'N';
  if (p === 'PE') return 'PE';
  return 'MANDO';
}

/** Genera un plano AutoCAD DXF (AC1009 R12) con capas normativas para el Esquema Multifilar. */
export function generateSchematicDxf(
  netlist: Netlist,
  routes: RoutedSchematicWire[],
  crossRefs: Map<string, CrossRefEntry[]>,
  wirePotentials?: Record<number, string>,
  title = 'ESQUEMA ELÉCTRICO INDUSTRIAL'
): string {
  const layers = [
    { name: 'MARCO_IRAM', color: 7 },
    { name: 'SIMBOLOS', color: 7 },
    { name: 'L1', color: 1 },
    { name: 'L2', color: 8 },
    { name: 'L3', color: 6 },
    { name: 'N', color: 5 },
    { name: 'PE', color: 3 },
    { name: 'MANDO', color: 2 },
    { name: 'TEXTOS', color: 4 },
  ];

  const ents: string[] = [];
  const flipY = (y: number) => 700 - y;

  // Rótulo A3 esquemático
  ents.push(dxfRect('MARCO_IRAM', -20, 740, 1180, 780));
  ents.push(dxfText('TEXTOS', 0, 720, 10, `${title} — IEC 60617 / IRAM 2010 — ARTELECTRICS (ARTEMISTUDIO)`));

  // Conductores y empalmes
  routes.forEach((route, idx) => {
    const layer = layerForWire(idx, wirePotentials);
    for (let i = 0; i < route.points.length - 1; i++) {
      const a = route.points[i];
      const b = route.points[i + 1];
      ents.push(dxfLine(layer, a.x, flipY(a.y), b.x, flipY(b.y)));
    }
    for (const jp of route.junctionPoints) {
      ents.push(dxfCircle(layer, jp.x, flipY(jp.y), 2.5));
    }
  });

  // Aparamenta, bornes y referencias cruzadas
  for (const n of netlist.nodes) {
    const sym = (n.symbolId ? getSymbolById(n.symbolId) : undefined) || getDefaultSymbolForCategory(n.category);
    const w = sym.widthPx || 80;
    const h = sym.heightPx || 80;
    const x = n.x ?? 120;
    const y = n.y ?? 100;
    ents.push(dxfRect('SIMBOLOS', x + 10, flipY(y + 12), Math.max(20, w - 20), Math.max(20, h - 24)));
    ents.push(dxfText('TEXTOS', x - 26, flipY(y + h / 2), 6.5, n.tag));
    const refs = crossRefs.get(n.id);
    if (refs && refs.length > 0) {
      ents.push(dxfText('TEXTOS', x - 34, flipY(y + h / 2 + 12), 4.2, refs.map((r) => r.summary).join(' | ')));
    }
    const pins = sym.pins || n.pins || [];
    for (const p of pins) {
      const px = x + p.x;
      const py = y + p.y;
      ents.push(dxfCircle('SIMBOLOS', px, flipY(py), 2.2));
      ents.push(dxfText('TEXTOS', px + 3, flipY(py), 3.8, p.label));
    }
  }

  return `${dxfHeader(layers)}\r\n${ents.join('\r\n')}\r\n${dxfFooter()}`;
}

/** Genera un plano AutoCAD DXF (AC1009 R12) en milímetros reales del Tablero 2D y Puerta IP65. */
export function generatePanelDxf(
  geo: PanelGeometry,
  wires: RoutedWire[],
  layout: PanelLayout,
  brand?: SwitchgearBrand
): string {
  const layers = [
    { name: 'MARCO_IRAM', color: 7 },
    { name: 'GABINETE', color: 8 },
    { name: 'RIELES_DIN', color: 4 },
    { name: 'APARAMENTA', color: 2 },
    { name: 'PUERTA_IP65', color: 5 },
    { name: 'CABLES_POTENCIA', color: 1 },
    { name: 'CABLES_MANDO', color: 6 },
    { name: 'COTAS', color: 3 },
  ];

  const invScale = 1 / geo.mmToPx; // convertir px canvas a milímetros reales
  const toMmX = (px: number) => px * invScale;
  const toMmY = (px: number) => (geo.height - px) * invScale;

  const ents: string[] = [];
  const prof = getBrandProfile(brand);

  ents.push(
    dxfText(
      'COTAS',
      toMmX(geo.plate.x),
      toMmY(8),
      14,
      `TABLERO ${layout.cabinetWidthMm}x${layout.cabinetHeightMm}x${layout.cabinetDepthMm}mm — MARCA ${prof.name.toUpperCase()} (mm REALES 1:1) — ARTELECTRICS (ARTEMISTUDIO)`
    )
  );

  // Gabinete y Puerta
  ents.push(dxfRect('GABINETE', toMmX(geo.plate.x), toMmY(geo.plate.y), layout.cabinetWidthMm, layout.cabinetHeightMm));
  ents.push(
    dxfRect(
      'PUERTA_IP65',
      toMmX(geo.door.x),
      toMmY(geo.door.y),
      geo.door.width * invScale,
      geo.door.height * invScale
    )
  );

  // Rieles DIN
  for (const r of geo.rails) {
    ents.push(
      dxfRect(
        'RIELES_DIN',
        toMmX(geo.xInner - 3),
        toMmY(r.y - 10.5),
        (geo.xInnerRight - geo.xInner + 6) * invScale,
        21 * invScale
      )
    );
  }

  // Aparamenta DIN en mm reales
  for (const dev of geo.devices) {
    ents.push(dxfRect('APARAMENTA', toMmX(dev.x), toMmY(dev.y), dev.w * invScale, dev.h * invScale));
    ents.push(dxfText('COTAS', toMmX(dev.x + 2), toMmY(dev.y + dev.h * 0.45), 7.5, dev.tag));
  }

  // Pilotos, Pulsadores e Instrumentos en Puerta
  for (const p of geo.doorMap.pilotCoords) {
    ents.push(dxfCircle('PUERTA_IP65', toMmX(p.cx), toMmY(p.cy), 11.25));
    ents.push(dxfText('COTAS', toMmX(p.cx - 8), toMmY(p.cy - 14), 7, p.tag));
  }
  for (const b of geo.doorMap.buttonCoords) {
    ents.push(dxfCircle('PUERTA_IP65', toMmX(b.cx), toMmY(b.cy), 11.25));
    ents.push(dxfText('COTAS', toMmX(b.cx - 8), toMmY(b.cy - 15), 7, b.tag));
  }
  for (const inst of geo.doorMap.instruments) {
    ents.push(dxfRect('PUERTA_IP65', toMmX(inst.cx - inst.size / 2), toMmY(inst.cy - inst.size / 2), 96, 96));
    ents.push(dxfText('COTAS', toMmX(inst.cx - 12), toMmY(inst.cy), 8, inst.kind.toUpperCase()));
  }

  // Trazado simplificado de conductores de tablero
  for (const w of wires) {
    const layer = w.isPower ? 'CABLES_POTENCIA' : 'CABLES_MANDO';
    ents.push(dxfLine(layer, toMmX(w.from.x), toMmY(w.from.y), toMmX(w.to.x), toMmY(w.to.y)));
  }

  return `${dxfHeader(layers)}\r\n${ents.join('\r\n')}\r\n${dxfFooter()}`;
}

export function downloadDxfFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/dxf;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.dxf') ? filename : `${filename}.dxf`;
  a.click();
  URL.revokeObjectURL(url);
}
