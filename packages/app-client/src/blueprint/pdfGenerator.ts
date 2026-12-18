// Generador nativo de PDF multipágina A3 apaisado (%PDF-1.4) e impresión vectorial sin dependencias externas

const A3_W_PT = 1190.55; // 420 mm a 72 pt/inch
const A3_H_PT = 841.89;  // 297 mm a 72 pt/inch
const RASTER_W = 2976;   // ~180 DPI efectivo sobre A3 apaisado
const RASTER_H = 2104;

export interface PdfPageInput {
  jpeg: Uint8Array;
  widthPx: number;
  heightPx: number;
  pageWidthPt: number;
  pageHeightPt: number;
}

function toAscii(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, ' ');
}

export async function svgElementToJpegBytesCustom(
  svgEl: SVGSVGElement,
  widthPx: number,
  heightPx: number
): Promise<Uint8Array> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(widthPx));
  clone.setAttribute('height', String(heightPx));
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', '0 0 1680 1188');
  clone.style.backgroundColor = '#ffffff';
  clone.style.color = '#0f172a';

  const xml = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('No se pudo rasterizar la lámina SVG para PDF.'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexto 2D no disponible.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);
    ctx.drawImage(img, 0, 0, widthPx, heightPx);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function svgElementToJpegBytes(svgEl: SVGSVGElement): Promise<Uint8Array> {
  return svgElementToJpegBytesCustom(svgEl, RASTER_W, RASTER_H);
}

/** Construye un PDF %PDF-1.4 con dimensiones de página independientes por hoja (ej. A4 vertical + A3 apaisada). */
export function buildPdfDocumentFromPages(
  pages: PdfPageInput[],
  title = 'Documento Técnico IRAM'
): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let bytePos = 0;
  const offsets: number[] = [0]; // Objeto 0 reservado

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };
  const pushText = (s: string) => pushBytes(enc.encode(s));

  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  const n = pages.length;
  const pageIds = Array.from({ length: n }, (_, i) => 3 + i * 3);
  const infoId = 3 + n * 3;

  offsets.push(bytePos);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(bytePos);
  pushText(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${n} >>\nendobj\n`);

  for (let i = 0; i < n; i++) {
    const pId = 3 + i * 3;
    const cId = 4 + i * 3;
    const imId = 5 + i * 3;
    const pg = pages[i];
    const streamCmd = `q\n${pg.pageWidthPt.toFixed(2)} 0 0 ${pg.pageHeightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    const streamBytes = enc.encode(streamCmd);

    offsets.push(bytePos);
    pushText(
      `${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pg.pageWidthPt.toFixed(2)} ${pg.pageHeightPt.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imId} 0 R >> >> /Contents ${cId} 0 R >>\nendobj\n`
    );

    offsets.push(bytePos);
    pushText(`${cId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushText('\nendstream\nendobj\n');

    offsets.push(bytePos);
    pushText(
      `${imId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.widthPx} /Height ${pg.heightPx} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>\nstream\n`
    );
    pushBytes(pg.jpeg);
    pushText('\nendstream\nendobj\n');
  }

  offsets.push(bytePos);
  pushText(`${infoId} 0 obj\n<< /Title (${toAscii(title)}) /Creator (ArtElectrics - ArtemiStudio) /Producer (ArtemiStudio PDF Engine) >>\nendobj\n`);

  const xrefPos = bytePos;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \r\n');
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \r\n`);
  }
  pushText(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const merged = new Uint8Array(bytePos);
  let cursor = 0;
  for (const ch of chunks) {
    merged.set(ch, cursor);
    cursor += ch.length;
  }
  return merged;
}

export function buildPdfDocumentFromJpegs(
  pages: Uint8Array[],
  widthPx = RASTER_W,
  heightPx = RASTER_H,
  title = 'Plano Electrico IRAM'
): Uint8Array {
  return buildPdfDocumentFromPages(
    pages.map((jpeg) => ({
      jpeg,
      widthPx,
      heightPx,
      pageWidthPt: A3_W_PT,
      pageHeightPt: A3_H_PT,
    })),
    title
  );
}

export async function exportSvgSheetsToPdf(svgElements: SVGSVGElement[], filename: string, title = 'Plano Electrico IRAM'): Promise<void> {
  if (svgElements.length === 0) throw new Error('No hay láminas para exportar.');
  const jpegs: Uint8Array[] = [];
  for (const el of svgElements) {
    jpegs.push(await svgElementToJpegBytes(el));
  }
  const pdfBytes = buildPdfDocumentFromJpegs(jpegs, RASTER_W, RASTER_H, title);
  const blob = new Blob([pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength) as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function printSvgSheetsVectorial(svgElements: SVGSVGElement[], title: string): void {
  if (svgElements.length === 0) return;
  const serialized = svgElements.map((svg) => {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('width');
    clone.removeAttribute('height');
    clone.setAttribute('style', 'width:420mm;height:297mm;display:block;color:#0f172a;background:#ffffff;');
    return new XMLSerializer().serializeToString(clone);
  });

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${title}</title>
<style>
  @page { size: A3 landscape; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .sheet { page-break-after: always; width: 420mm; height: 297mm; overflow: hidden; }
  .sheet:last-child { page-break-after: auto; }
</style></head><body>${serialized.map((s) => `<div class="sheet">${s}</div>`).join('')}</body></html>`);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 3000);
  }, 250);
}
