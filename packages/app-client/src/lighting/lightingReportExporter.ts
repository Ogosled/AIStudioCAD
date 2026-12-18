import type { NetlistCircuitAudit } from '../sizing/aea90364Engine';
import {
  buildPdfDocumentFromPages,
  exportSvgSheetsToPdf,
  svgElementToJpegBytesCustom,
  type PdfPageInput,
} from '../blueprint/pdfGenerator';
import {
  DAYLIGHT_SCENARIOS,
  type DaylightConfig,
  type LightingRoom,
  type PhotometricSummary,
  type PlacedLuminaire,
} from './lightingTypes';
import { buildLuminaireBom, type LightingReportDocument } from './lightingReportData';

const A4_W_PT = 595.28;
const A4_H_PT = 841.89;
const A4_RASTER_W = 1588;
const A4_RASTER_H = 2246;
const A3_W_PT = 1190.55;
const A3_H_PT = 841.89;
const A3_RASTER_W = 2976;
const A3_RASTER_H = 2104;

function escapeXml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const paragraphs = (text || '').split(/\r?\n/);
  const result: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      result.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const w = words[i];
      if ((line + ' ' + w).length <= maxChars) {
        line += ' ' + w;
      } else {
        result.push(line);
        line = w;
      }
    }
    result.push(line);
  }
  return result;
}

// ============================= ZIP STORE & CRC32 =============================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(entries: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true);         // Version needed
    lv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
    lv.setUint16(8, 0, true);          // Method: STORE (0)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, data);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    centralParts.push(ch);
    offset += lh.length + data.length;
  }

  let cdSize = 0;
  for (const ch of centralParts) cdSize += ch.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let ptr = 0;
  for (const p of localParts) { out.set(p, ptr); ptr += p.length; }
  for (const p of centralParts) { out.set(p, ptr); ptr += p.length; }
  out.set(eocd, ptr);
  return out;
}

// ============================= EXPORTACIÓN WORD (.DOCX) =============================
function wPara(text: string, opts?: { bold?: boolean; sizeHalfPt?: number; color?: string; spaceAfter?: number; heading?: string }): string {
  const sz = opts?.sizeHalfPt ?? 21;
  const col = opts?.color ? `<w:color w:val="${opts.color}"/>` : '';
  const b = opts?.bold ? '<w:b/>' : '';
  const pStyle = opts?.heading ? `<w:pStyle w:val="${opts.heading}"/>` : '';
  const spacing = `<w:spacing w:after="${opts?.spaceAfter ?? 120}" w:line="276" w:lineRule="auto"/>`;
  return `<w:p><w:pPr>${pStyle}${spacing}</w:pPr><w:r><w:rPr>${b}${col}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function wHeading(title: string): string {
  return `<w:p><w:pPr><w:spacing w:before="220" w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="0284C7"/></w:pBdr></w:pPr><w:r><w:rPr><w:b/><w:color w:val="0F172A"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr><w:t xml:space="preserve">${escapeXml(title)}</w:t></w:r></w:p>`;
}

function wTable(headers: string[], rows: string[][], colWidthsTwips: number[]): string {
  const borders = '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/><w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/></w:tblBorders>';
  const grid = `<w:tblGrid>${colWidthsTwips.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;

  const makeRow = (cells: string[], isHeader: boolean, rowIdx: number) => {
    const shd = isHeader ? '0F172A' : rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const txtColor = isHeader ? 'FFFFFF' : '0F172A';
    return `<w:tr>${cells
      .map(
        (c, i) =>
          `<w:tc><w:tcPr><w:tcW w:w="${colWidthsTwips[i] || 1500}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${shd}"/><w:tcMar><w:top w:w="75" w:type="dxa"/><w:bottom w:w="75" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tcMar></w:tcPr>` +
          `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr>${isHeader ? '<w:b/>' : ''}<w:color w:val="${txtColor}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">${escapeXml(c)}</w:t></w:r></w:p></w:tc>`
      )
      .join('')}</w:tr>`;
  };

  return `<w:tbl><w:tblPr><w:tblW w:w="9500" w:type="dxa"/>${borders}</w:tblPr>${grid}${makeRow(headers, true, 0)}${rows.map((r, idx) => makeRow(r, false, idx + 1)).join('')}</w:tbl>`;
}

/** Construye los bytes completos de un documento Word (.docx) OpenXML válido con memoria y plano IRAM opcional incrustado. */
export function buildLightingDocxBytes(
  doc: LightingReportDocument,
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[],
  planPngBytes?: Uint8Array | null
): Uint8Array {
  const bom = buildLuminaireBom(rooms, luminaires);
  const scenMeta = DAYLIGHT_SCENARIOS.find((s) => s.id === daylight.scenario) || DAYLIGHT_SCENARIOS[0];
  const hasImage = Boolean(doc.enabled.planAnnex && planPngBytes && planPngBytes.length > 0);

  let bodyXml = '';

  if (doc.enabled.cover) {
    bodyXml += wPara('MEMORIA TÉCNICA LUMINOTÉCNICA Y ELÉCTRICA', { bold: true, sizeHalfPt: 34, color: '0369A1', spaceAfter: 60 });
    bodyXml += wPara(doc.meta.projectTitle, { bold: true, sizeHalfPt: 28, color: '0F172A', spaceAfter: 180 });
    bodyXml += wTable(
      ['CAMPO DE OBRA / DOCUMENTACIÓN', 'DATOS DEL PROYECTO'],
      [
        ['Comitente', doc.meta.clientName],
        ['Ubicación / Emplazamiento', doc.meta.location],
        ['Profesional Proyectista', `${doc.meta.authorName} · ${doc.meta.authorLicense}`],
        ['Documento / Plano Nº', `${doc.meta.drawingNumber} · Rev. ${doc.meta.revision} · Fecha ${doc.meta.date}`],
        ['Marco Normativo Aplicable', 'IRAM-AADL J 20-06 · Dec. 351/79 Anexo IV · AEA 90364 · IRAM 4504/4508/4513'],
        ['Escenario Fotométrico Simulado', `${scenMeta.name} (Norte ${daylight.northAngleDeg}° · Luces Art. ${daylight.artificialLightsOn ? 'ON' : 'OFF'})`],
      ],
      [3400, 6100]
    );
    bodyXml += wHeading('1. Objeto y Alcance');
    bodyXml += wPara(doc.texts.objective);
  }

  if (doc.enabled.descriptive) {
    bodyXml += wHeading('2. Memoria Descriptiva y Criterios de Diseño');
    bodyXml += wPara(doc.texts.descriptiveCriteria);
  }

  if (doc.enabled.photometrics) {
    bodyXml += wHeading('3. Resultados Fotométricos por Recinto (Plano de Trabajo +0,85 m)');
    bodyXml += wTable(
      ['Recinto', 'Sup (m²)', 'Lum.', 'H mont.', 'Emed (lx)', 'Luz Nat.', 'Emin (lx)', 'U0', 'W/m²·UGR', 'Estado'],
      summary.rooms.map((rs) => [
        rs.roomName,
        String(rs.areaM2),
        String(rs.luminaireCount),
        `${(rs.mountHeightM ?? 3).toFixed(2)}m`,
        `${rs.eAvg}`,
        `${rs.eAvgDaylight ?? 0}`,
        `${rs.eMin}`,
        `${rs.uniformityU0}`,
        `${rs.powerDensityWm2 ?? 0}/${rs.estimatedUgr ?? 10}`,
        rs.compliant ? 'CUMPLE' : 'REVISAR',
      ]),
      [1800, 780, 600, 820, 900, 880, 900, 620, 700, 1500]
    );
  }

  if (doc.enabled.electrical) {
    bodyXml += wHeading('4. Instalación Eléctrica de Iluminación (AEA 90364)');
    bodyXml += wPara(doc.texts.electricalNotes);
    bodyXml += wTable(
      ['Circuito', 'Descripción / Sector', 'Ib (A)', 'Prot. / Cal.', 'Sección Cu', 'Iz (A)', 'ΔV %', 'Estado'],
      audits.map((a) => [
        a.tag,
        a.description,
        String(a.ibAmps),
        `${a.protectionTag} C${a.inBreakerA}`,
        `${a.sectionMm2} mm²`,
        `${a.izCorrectedA} A`,
        `${a.deltaVPercent}%`,
        a.status,
      ]),
      [850, 2650, 750, 1300, 1100, 950, 800, 1100]
    );
  }

  if (doc.enabled.materials) {
    bodyXml += wHeading('5. Cómputo de Materiales y Ficha de Luminarias');
    bodyXml += wTable(
      ['Cód.', 'Marca y Modelo', 'Cant.', 'Flujo', 'Pot. U/Tot', 'CCT / CRI', 'IP', 'Montaje'],
      bom.map((b) => [
        b.code,
        `${b.brand} · ${b.name}`,
        `${b.qty}`,
        `${b.lumensUnit} lm`,
        `${b.wattsUnit}W / ${b.wattsTotal}W`,
        `${b.kelvin}K / ${b.cri}`,
        b.ipRating,
        `${b.mounting} (${b.mountHeightLabel})`,
      ]),
      [750, 2750, 650, 900, 1150, 1050, 650, 1600]
    );
  }

  bodyXml += wHeading('Conclusiones');
  bodyXml += wPara(doc.texts.conclusions);
  bodyXml += wPara('Documento técnico generado con ArtElectrics (ArtemiStudio) — Luminotecnia 3D · IRAM / AEA 90364.', { sizeHalfPt: 17, color: '64748B', spaceAfter: 80 });

  if (hasImage) {
    // Salto de página + Imagen del Plano IRAM A3 ajustada al ancho imprimible Word
    const cxEmu = 6200000; // ~17.2 cm ancho
    const cyEmu = Math.round((cxEmu * 1188) / 1680);
    bodyXml += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
    bodyXml += wHeading('6. Anexo — Plano Normalizado IRAM de Iluminación');
    bodyXml += wPara(`Plano ${doc.meta.drawingNumber} Rev. ${doc.meta.revision} — Formato original A3 (IRAM 4504 / 4508 / 4513).`, { sizeHalfPt: 18, color: '475569' });
    bodyXml += `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cxEmu}" cy="${cyEmu}"/><wp:docPr id="1" name="PlanoIRAM"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="plano_iram.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPlan"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cxEmu}" cy="${cyEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<w:body>${bodyXml}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    (hasImage ? `<Default Extension="png" ContentType="image/png"/>` : '') +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const docRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    (hasImage
      ? `<Relationship Id="rIdPlan" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/plano_iram.png"/>`
      : '') +
    `</Relationships>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="21"/></w:rPr></w:style>` +
    `</w:styles>`;

  const enc = new TextEncoder();
  const entries: { name: string; data: Uint8Array }[] = [
    { name: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
    { name: '_rels/.rels', data: enc.encode(rootRelsXml) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(docRelsXml) },
    { name: 'word/styles.xml', data: enc.encode(stylesXml) },
    { name: 'word/document.xml', data: enc.encode(documentXml) },
  ];
  if (hasImage && planPngBytes) {
    entries.push({ name: 'word/media/plano_iram.png', data: planPngBytes });
  }
  return buildZipStore(entries);
}

async function svgElementToPngBytes(svgEl: SVGSVGElement, widthPx = 1680, heightPx = 1188): Promise<Uint8Array> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(widthPx));
  clone.setAttribute('height', String(heightPx));
  clone.style.backgroundColor = '#ffffff';
  const xml = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Error al rasterizar SVG a PNG'));
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexto 2D no disponible');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);
    ctx.drawImage(img, 0, 0, widthPx, heightPx);
    const dataUrl = canvas.toDataURL('image/png');
    const bin = atob(dataUrl.split(',')[1] || '');
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function triggerBlobDownload(bytes: Uint8Array, mime: string, filename: string): void {
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadLightingDocx(
  doc: LightingReportDocument,
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[],
  planSvgEl: SVGSVGElement | null,
  filename: string
): Promise<void> {
  const pngBytes = doc.enabled.planAnnex && planSvgEl ? await svgElementToPngBytes(planSvgEl, 1680, 1188) : null;
  const docxBytes = buildLightingDocxBytes(doc, rooms, luminaires, summary, daylight, audits, pngBytes);
  triggerBlobDownload(
    docxBytes,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    filename.endsWith('.docx') ? filename : `${filename}.docx`
  );
}

// ============================= EXPORTACIÓN PDF A4 + A3 =============================
function createA4ReportSvgPages(
  doc: LightingReportDocument,
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[]
): SVGSVGElement[] {
  const ns = 'http://www.w3.org/2000/svg';
  const bom = buildLuminaireBom(rooms, luminaires);
  const scenMeta = DAYLIGHT_SCENARIOS.find((s) => s.id === daylight.scenario) || DAYLIGHT_SCENARIOS[0];
  const pages: string[] = [];

  let curBody = '';
  let y = 95;
  const MAX_Y = 1042;

  const flushPage = () => {
    pages.push(curBody);
    curBody = '';
    y = 95;
  };
  const ensureSpace = (needed: number) => {
    if (y + needed > MAX_Y) flushPage();
  };
  const pushHeading = (title: string) => {
    ensureSpace(46);
    curBody += `<text x="52" y="${y}" font-size="13.5" font-weight="bold" fill="#0f172a" font-family="Arial, sans-serif">${escapeXml(title)}</text>`;
    curBody += `<line x1="52" y1="${y + 6}" x2="742" y2="${y + 6}" stroke="#0284c7" stroke-width="1.6"/>`;
    y += 26;
  };
  const pushParagraph = (txt: string) => {
    const lines = wrapTextLines(txt, 92);
    for (const ln of lines) {
      ensureSpace(16);
      curBody += `<text x="52" y="${y}" font-size="10.2" fill="#334155" font-family="Arial, sans-serif">${escapeXml(ln)}</text>`;
      y += 14.5;
    }
    y += 8;
  };
  const pushTable = (cols: { label: string; x: number }[], rows: string[][]) => {
    ensureSpace(44);
    curBody += `<rect x="52" y="${y}" width="690" height="22" fill="#0f172a"/>`;
    for (const c of cols) {
      curBody += `<text x="${c.x}" y="${y + 14.5}" font-size="8.6" font-weight="bold" fill="#ffffff" font-family="Consolas, monospace">${escapeXml(c.label)}</text>`;
    }
    y += 22;
    rows.forEach((row, rIdx) => {
      ensureSpace(22);
      curBody += `<rect x="52" y="${y}" width="690" height="20" fill="${rIdx % 2 === 1 ? '#f8fafc' : '#ffffff'}" stroke="#cbd5e1" stroke-width="0.5"/>`;
      cols.forEach((c, cIdx) => {
        const val = (row[cIdx] ?? '').slice(0, 34);
        curBody += `<text x="${c.x}" y="${y + 13.5}" font-size="8.4" fill="#0f172a" font-family="Consolas, monospace">${escapeXml(val)}</text>`;
      });
      y += 20;
    });
    y += 12;
  };

  if (doc.enabled.cover) {
    curBody += `<rect x="52" y="${y}" width="690" height="62" rx="6" fill="#0f172a"/>`;
    curBody += `<text x="68" y="${y + 24}" font-size="10.5" font-weight="bold" fill="#38bdf8" font-family="Arial, sans-serif">MEMORIA TÉCNICA DE ILUMINACIÓN Y PROYECTO ELÉCTRICO</text>`;
    curBody += `<text x="68" y="${y + 46}" font-size="16" font-weight="bold" fill="#ffffff" font-family="Arial, sans-serif">${escapeXml(doc.meta.projectTitle.slice(0, 52))}</text>`;
    y += 74;
    pushTable(
      [{ label: 'CAMPO', x: 58 }, { label: 'INFORMACIÓN DE OBRA', x: 250 }],
      [
        ['Comitente', doc.meta.clientName],
        ['Ubicación', doc.meta.location],
        ['Profesional / Matrícula', `${doc.meta.authorName} (${doc.meta.authorLicense})`],
        ['Plano Nº / Rev. / Fecha', `${doc.meta.drawingNumber} · Rev. ${doc.meta.revision} · ${doc.meta.date}`],
        ['Normativa', 'IRAM-AADL J 20-06 · Dec. 351/79 · AEA 90364'],
        ['Escenario Luz Natural', `${scenMeta.name} (Norte ${daylight.northAngleDeg}°)`],
      ]
    );
    pushHeading('1. Objeto y Alcance');
    pushParagraph(doc.texts.objective);
  }

  if (doc.enabled.descriptive) {
    pushHeading('2. Memoria Descriptiva y Criterios Luminotécnicos');
    pushParagraph(doc.texts.descriptiveCriteria);
  }

  if (doc.enabled.photometrics) {
    pushHeading('3. Resultados Fotométricos por Recinto (+0,85 m NPT)');
    pushTable(
      [
        { label: 'RECINTO', x: 58 },
        { label: 'SUP.', x: 230 },
        { label: 'LUM', x: 285 },
        { label: 'Hm', x: 330 },
        { label: 'Emed', x: 382 },
        { label: 'E.Nat', x: 445 },
        { label: 'Emin', x: 505 },
        { label: 'U0', x: 560 },
        { label: 'W/m²·UGR', x: 604 },
        { label: 'ESTADO', x: 668 },
      ],
      summary.rooms.map((rs) => [
        rs.roomName.slice(0, 22),
        `${rs.areaM2}m²`,
        `${rs.luminaireCount}u`,
        `${(rs.mountHeightM ?? 3).toFixed(1)}m`,
        `${rs.eAvg}lx`,
        `${rs.eAvgDaylight ?? 0}lx`,
        `${rs.eMin}lx`,
        `${rs.uniformityU0}`,
        `${rs.powerDensityWm2 ?? 0}/${rs.estimatedUgr ?? 10}`,
        rs.compliant ? 'CUMPLE' : 'REVISAR',
      ])
    );
  }

  if (doc.enabled.electrical) {
    pushHeading('4. Instalación Eléctrica y Protecciones (AEA 90364)');
    pushParagraph(doc.texts.electricalNotes);
    pushTable(
      [
        { label: 'CTO', x: 58 },
        { label: 'SECTOR / CARGA', x: 108 },
        { label: 'Ib', x: 335 },
        { label: 'PROT.', x: 390 },
        { label: 'SECCIÓN Cu', x: 482 },
        { label: 'Iz', x: 575 },
        { label: 'ΔV%', x: 632 },
        { label: 'OK', x: 688 },
      ],
      audits.map((a) => [
        a.tag,
        a.description.slice(0, 28),
        `${a.ibAmps}A`,
        `${a.protectionTag} C${a.inBreakerA}`,
        `${a.sectionMm2} mm²`,
        `${a.izCorrectedA}A`,
        `${a.deltaVPercent}%`,
        a.status,
      ])
    );
  }

  if (doc.enabled.materials) {
    pushHeading('5. Cómputo de Luminarias y Materiales');
    pushTable(
      [
        { label: 'CÓD', x: 58 },
        { label: 'MARCA / MODELO', x: 112 },
        { label: 'CANT', x: 382 },
        { label: 'FLUJO', x: 432 },
        { label: 'POT.', x: 502 },
        { label: 'CCT/IP', x: 565 },
        { label: 'MONTAJE', x: 642 },
      ],
      bom.map((b) => [
        b.code,
        `${b.brand} · ${b.name}`.slice(0, 32),
        `${b.qty}`,
        `${b.lumensUnit}lm`,
        `${b.wattsTotal}W`,
        `${b.kelvin}K ${b.ipRating}`,
        b.mountHeightLabel,
      ])
    );
  }

  pushHeading('Conclusiones');
  pushParagraph(doc.texts.conclusions);

  if (curBody.trim().length > 0 || pages.length === 0) {
    pages.push(curBody);
  }

  const totalPages = pages.length + (doc.enabled.planAnnex ? 1 : 0);
  return pages.map((pageBody, idx) => {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 794 1123');
    svg.innerHTML =
      `<rect x="0" y="0" width="794" height="1123" fill="#ffffff"/>` +
      `<line x1="52" y1="62" x2="742" y2="62" stroke="#cbd5e1" stroke-width="1"/>` +
      `<text x="52" y="50" font-size="9" font-weight="bold" fill="#0369a1" font-family="Consolas, monospace">MEMORIA TÉCNICA LUMINOTÉCNICA — ${escapeXml(doc.meta.drawingNumber)} (REV. ${escapeXml(doc.meta.revision)})</text>` +
      `<text x="742" y="50" text-anchor="end" font-size="9" fill="#64748b" font-family="Consolas, monospace">${escapeXml(doc.meta.date)}</text>` +
      pageBody +
      `<line x1="52" y1="1072" x2="742" y2="1072" stroke="#cbd5e1" stroke-width="1"/>` +
      `<text x="52" y="1090" font-size="8.5" fill="#64748b" font-family="Consolas, monospace">${escapeXml(doc.meta.authorName)} · ${escapeXml(doc.meta.authorLicense)} · ArtElectrics (ArtemiStudio)</text>` +
      `<text x="742" y="1090" text-anchor="end" font-size="8.5" font-weight="bold" fill="#0f172a" font-family="Consolas, monospace">Página ${idx + 1} / ${totalPages}</text>`;
    return svg;
  });
}

export async function downloadLightingReportPdf(
  doc: LightingReportDocument,
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[],
  planSvgEl: SVGSVGElement | null,
  filename: string
): Promise<void> {
  const a4Svgs = createA4ReportSvgPages(doc, rooms, luminaires, summary, daylight, audits);
  const pdfPages: PdfPageInput[] = [];

  for (const svg of a4Svgs) {
    const jpeg = await svgElementToJpegBytesCustom(svg, A4_RASTER_W, A4_RASTER_H);
    pdfPages.push({
      jpeg,
      widthPx: A4_RASTER_W,
      heightPx: A4_RASTER_H,
      pageWidthPt: A4_W_PT,
      pageHeightPt: A4_H_PT,
    });
  }

  if (doc.enabled.planAnnex && planSvgEl) {
    const jpeg = await svgElementToJpegBytesCustom(planSvgEl, A3_RASTER_W, A3_RASTER_H);
    pdfPages.push({
      jpeg,
      widthPx: A3_RASTER_W,
      heightPx: A3_RASTER_H,
      pageWidthPt: A3_W_PT,
      pageHeightPt: A3_H_PT,
    });
  }

  const pdfBytes = buildPdfDocumentFromPages(pdfPages, `${doc.meta.projectTitle} - Memoria Tecnica IRAM`);
  triggerBlobDownload(pdfBytes, 'application/pdf', filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function downloadSingleLightingPlanPdf(
  planSvgEl: SVGSVGElement,
  filename: string,
  title: string
): Promise<void> {
  await exportSvgSheetsToPdf([planSvgEl], filename, title);
}
