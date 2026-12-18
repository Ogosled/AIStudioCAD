import { jsPDF } from 'jspdf';
import type { TrackerSummary } from './tracker';

export interface PdfReportParams {
  title: string;
  summary: TrackerSummary;
  fps: number;
  metersPerPx: number;
  axisAngleDeg: number;
  hasHomography: boolean;
  canvasDataUrl: string | null;
}

export function generateLabPdfReport({
  title,
  summary,
  fps,
  metersPerPx,
  axisAngleDeg,
  hasHomography,
  canvasDataUrl,
}: PdfReportParams): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const marginX = 16;
  let y = 18;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(29, 29, 31);
  doc.text('ArtPhysics (ArtemiStudio) — Reporte Experimental', marginX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 115);
  y += 6;
  const dateStr = new Date().toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.text(`${title || 'Experimento sin título'}  ·  ${dateStr}`, marginX, y);

  y += 4;
  doc.setDrawColor(229, 229, 234);
  doc.line(marginX, y, 210 - marginX, y);
  y += 6;

  // Embedded Annotated Canvas Snapshot
  if (canvasDataUrl) {
    try {
      const imgW = 178;
      const imgH = (imgW * 500) / 840;
      doc.addImage(canvasDataUrl, 'JPEG', marginX, y, imgW, imgH);
      y += imgH + 7;
    } catch {
      // Ignore image encoding errors if canvas is tainted
    }
  }

  // Calibration & Fitted Model Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(29, 29, 31);
  doc.text('Parámetros y Ajuste Analítico', marginX, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);

  const metaLines = [
    `Escala óptica: ${(1 / metersPerPx).toFixed(1)} px/m   |   Frecuencia: ${fps} Hz   |   Eje inclinado: ${axisAngleDeg.toFixed(1)}°   |   Homografía: ${hasHomography ? 'Activa' : 'Plana'}`,
    `Velocidad media: ${summary.avgSpeed.toFixed(2)} m/s   |   Velocidad máxima: ${summary.maxSpeed.toFixed(2)} m/s   |   Recorrido: ${summary.totalDistance.toFixed(2)} m`,
    `Modelo (${summary.fit.model}): ${summary.fit.equationPlain}   |   R² = ${summary.fit.valid ? summary.fit.rSquared.toFixed(4) : '—'}`,
    `${summary.fit.primaryMetricLabel}: ${
      summary.fit.valid
        ? `${summary.fit.primaryMetricValue.toFixed(2)} ± ${summary.fit.primaryMetricUncertainty.toFixed(2)} ${summary.fit.primaryMetricUnit}`
        : '—'
    }`,
  ];

  for (const line of metaLines) {
    doc.text(line, marginX, y);
    y += 5.2;
  }

  y += 4;

  // Measurement Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(29, 29, 31);
  doc.text('Tabla de Mediciones e Incertidumbres', marginX, y);
  y += 6;

  const cols = [marginX, marginX + 12, marginX + 34, marginX + 70, marginX + 106, marginX + 146];
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 115);
  doc.text('#', cols[0], y);
  doc.text('t (s)', cols[1], y);
  doc.text('x ± σx (m)', cols[2], y);
  doc.text('y ± σy (m)', cols[3], y);
  doc.text('|v| ± σv (m/s)', cols[4], y);
  doc.text('ay (m/s²)', cols[5], y);
  y += 2;
  doc.line(marginX, y, 210 - marginX, y);
  y += 4.5;

  doc.setFont('courier', 'normal');
  doc.setTextColor(29, 29, 31);
  const maxRows = Math.min(summary.points.length, 32);
  for (let i = 0; i < maxRows; i++) {
    if (y > 282) {
      doc.addPage();
      y = 20;
    }
    const p = summary.points[i];
    doc.text(String(i + 1), cols[0], y);
    doc.text(p.t.toFixed(3), cols[1], y);
    doc.text(`${p.x.toFixed(3)} ± ${p.sigmaX.toFixed(3)}`, cols[2], y);
    doc.text(`${p.y.toFixed(3)} ± ${p.sigmaY.toFixed(3)}`, cols[3], y);
    doc.text(
      p.speed !== null && p.sigmaSpeed !== null
        ? `${p.speed.toFixed(2)} ± ${p.sigmaSpeed.toFixed(2)}`
        : '—',
      cols[4],
      y
    );
    doc.text(p.ay !== null ? p.ay.toFixed(2) : '—', cols[5], y);
    y += 4.6;
  }

  const safeFile =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'artphysics_reporte';
  doc.save(`${safeFile}.pdf`);
}
