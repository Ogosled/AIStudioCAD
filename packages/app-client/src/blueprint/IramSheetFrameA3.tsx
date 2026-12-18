import React from 'react';
import type { IramMaterialRow, IramSheetMetadata } from './iramBlueprintData';
import { ArtemisIramSeal } from '../components/ArtemisLogo';

export interface IramDimensionProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number; // Desplazamiento perpendicular desde el borde del objeto (negativo = arriba/izquierda, positivo = abajo/derecha)
  label: string;
  orientation: 'horizontal' | 'vertical';
  subLabel?: string;
  color?: string;
}

/** Cota normativa según IRAM 4513: líneas auxiliares de extensión, flechas cerradas 3:1 y cifra sobre línea continua fina. */
export const IramDimension: React.FC<IramDimensionProps> = ({
  x1, y1, x2, y2, offset, label, orientation, subLabel, color = '#1e293b',
}) => {
  const arrowLen = 7.5;
  const arrowHalfW = 2.1;
  const extOvershoot = 5 * Math.sign(offset || 1);

  if (orientation === 'horizontal') {
    const lx1 = Math.min(x1, x2);
    const lx2 = Math.max(x1, x2);
    const ly = y1 + offset;
    const midX = (lx1 + lx2) / 2;
    const span = lx2 - lx1;
    const textW = Math.max(26, label.length * 5.6 + 8);
    const smallSpan = span < arrowLen * 2.8;

    return (
      <g className="iram-dim" pointerEvents="none">
        {/* Líneas auxiliares de cota (continuas finas IRAM 4502/4513) */}
        <line x1={x1} y1={y1} x2={x1} y2={ly + extOvershoot} stroke={color} strokeWidth={0.55} />
        <line x1={x2} y1={y2} x2={x2} y2={ly + extOvershoot} stroke={color} strokeWidth={0.55} />
        {/* Línea de cota */}
        <line x1={smallSpan ? lx1 - 14 : lx1} y1={ly} x2={smallSpan ? lx2 + 14 : lx2} y2={ly} stroke={color} strokeWidth={0.7} />
        {/* Flechas cerradas IRAM 4513 (relación 3:1) */}
        {smallSpan ? (
          <>
            <polygon points={`${lx1},${ly} ${lx1 - arrowLen},${ly - arrowHalfW} ${lx1 - arrowLen},${ly + arrowHalfW}`} fill={color} />
            <polygon points={`${lx2},${ly} ${lx2 + arrowLen},${ly - arrowHalfW} ${lx2 + arrowLen},${ly + arrowHalfW}`} fill={color} />
          </>
        ) : (
          <>
            <polygon points={`${lx1},${ly} ${lx1 + arrowLen},${ly - arrowHalfW} ${lx1 + arrowLen},${ly + arrowHalfW}`} fill={color} />
            <polygon points={`${lx2},${ly} ${lx2 - arrowLen},${ly - arrowHalfW} ${lx2 - arrowLen},${ly + arrowHalfW}`} fill={color} />
          </>
        )}
        {/* Fondo blanco para lectura limpia sobre trazo */}
        <rect x={midX - textW / 2} y={ly - 11.5} width={textW} height={10} fill="#ffffff" opacity={0.92} />
        <text x={midX} y={ly - 3} textAnchor="middle" fontSize={8.8} fontWeight="bold" fill={color} fontFamily="Consolas, ui-monospace, monospace">
          {label}
        </text>
        {subLabel && (
          <text x={midX} y={ly + 8.5} textAnchor="middle" fontSize={6.8} fill="#475569" fontFamily="Consolas, ui-monospace, monospace">
            {subLabel}
          </text>
        )}
      </g>
    );
  }

  const ly1 = Math.min(y1, y2);
  const ly2 = Math.max(y1, y2);
  const lx = x1 + offset;
  const midY = (ly1 + ly2) / 2;
  const span = ly2 - ly1;
  const textW = Math.max(24, label.length * 5.6 + 6);
  const smallSpan = span < arrowLen * 2.8;

  return (
    <g className="iram-dim" pointerEvents="none">
      <line x1={x1} y1={y1} x2={lx + extOvershoot} y2={y1} stroke={color} strokeWidth={0.55} />
      <line x1={x2} y1={y2} x2={lx + extOvershoot} y2={y2} stroke={color} strokeWidth={0.55} />
      <line x1={lx} y1={smallSpan ? ly1 - 14 : ly1} x2={lx} y2={smallSpan ? ly2 + 14 : ly2} stroke={color} strokeWidth={0.7} />
      {smallSpan ? (
        <>
          <polygon points={`${lx},${ly1} ${lx - arrowHalfW},${ly1 - arrowLen} ${lx + arrowHalfW},${ly1 - arrowLen}`} fill={color} />
          <polygon points={`${lx},${ly2} ${lx - arrowHalfW},${ly2 + arrowLen} ${lx + arrowHalfW},${ly2 + arrowLen}`} fill={color} />
        </>
      ) : (
        <>
          <polygon points={`${lx},${ly1} ${lx - arrowHalfW},${ly1 + arrowLen} ${lx + arrowHalfW},${ly1 + arrowLen}`} fill={color} />
          <polygon points={`${lx},${ly2} ${lx - arrowHalfW},${ly2 - arrowLen} ${lx + arrowHalfW},${ly2 - arrowLen}`} fill={color} />
        </>
      )}
      <g transform={`translate(${lx - 3}, ${midY}) rotate(-90)`}>
        <rect x={-textW / 2} y={-8.5} width={textW} height={9.5} fill="#ffffff" opacity={0.92} />
        <text x={0} y={-0.5} textAnchor="middle" fontSize={8.8} fontWeight="bold" fill={color} fontFamily="Consolas, ui-monospace, monospace">
          {label}
        </text>
      </g>
    </g>
  );
};

interface SheetFrameProps {
  meta: IramSheetMetadata;
  materials: IramMaterialRow[];
  svgRef?: React.RefObject<SVGSVGElement>;
  rightAppendix?: React.ReactNode;
  children: React.ReactNode;
}

const RIGHT_X = 940;
const RIGHT_W = 700; // 175 mm reglamentario IRAM 4508
const TITLE_Y = 956; // Alto 192 px (48 mm) hasta y = 1148

/** Marco normativo A3 apaisado (IRAM 4504) con grilla alfanumérica, Tabla de Aparamenta y Rótulo (IRAM 4508). */
export const IramSheetFrameA3: React.FC<SheetFrameProps> = ({
  meta, materials, svgRef, rightAppendix, children,
}) => {
  const cols = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
  const maxRows = rightAppendix ? 22 : 34;
  const shownMaterials = materials.slice(0, maxRows);
  const rowH = shownMaterials.length > 16 ? 21 : 23;
  const tableBottomY = 40 + 40 + shownMaterials.length * rowH;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1680 1188"
      className="w-full h-auto bg-white select-none block"
      style={{ color: '#0f172a', fontFamily: 'Consolas, "Courier New", monospace', backgroundColor: '#ffffff' }}
    >
      <defs>
        <style>{`
          .overflow-visible { overflow: visible; }
          .font-mono { font-family: Consolas, ui-monospace, monospace; }
          .font-serif { font-family: Georgia, serif; }
          .font-bold { font-weight: 700; }
          .fill-current { fill: currentColor; }
          .fill-red-700 { fill: #b91c1c; }
          .fill-red-400 { fill: #f87171; }
          .fill-sky-700 { fill: #0369a1; }
          .fill-amber-600 { fill: #d97706; }
          .text-\\[6px\\] { font-size: 6px; }
          .text-\\[6\\.5px\\] { font-size: 6.5px; }
          .text-\\[7px\\] { font-size: 7px; }
          .text-\\[8px\\] { font-size: 8px; }
          .text-\\[9px\\] { font-size: 9px; }
          .text-\\[10px\\] { font-size: 10px; }
          .text-\\[11px\\] { font-size: 11px; }
        `}</style>
      </defs>

      {/* Fondo papel blanco IRAM */}
      <rect x={0} y={0} width={1680} height={1188} fill="#ffffff" />

      {/* Corte exterior A3 (420 x 297 mm) */}
      <rect x={2} y={2} width={1676} height={1184} fill="none" stroke="#94a3b8" strokeWidth={0.8} />

      {/* Zona de encarpetado izquierda (25 mm = 100 px) con marcas de perforación */}
      <circle cx={48} cy={594 - 160} r={8} fill="none" stroke="#64748b" strokeWidth={0.8} strokeDasharray="3 2" />
      <circle cx={48} cy={594 + 160} r={8} fill="none" stroke="#64748b" strokeWidth={0.8} strokeDasharray="3 2" />
      <text transform="translate(30, 594) rotate(-90)" textAnchor="middle" fontSize={7.5} fill="#64748b" letterSpacing={1.2}>
        MARGEN DE ENCARPETADO 25 mm — NORMA IRAM 4504 (FORMATO A3: 420 × 297 mm)
      </text>

      {/* Borde de grilla perimetral de referencia (16 px fuera del marco de dibujo) */}
      <rect x={84} y={24} width={1572} height={1140} fill="none" stroke="#0f172a" strokeWidth={0.9} />
      {/* Recuadro útil interior reglamentario (IRAM 4502 línea continua gruesa) */}
      <rect x={100} y={40} width={1540} height={1108} fill="none" stroke="#0f172a" strokeWidth={2.2} />
      {/* Separador vertical entre área de plano y columna técnica IRAM 4508 */}
      <line x1={RIGHT_X} y1={40} x2={RIGHT_X} y2={1148} stroke="#0f172a" strokeWidth={1.8} />

      {/* Grilla perimetral horizontal (1..8) y marcas de centrado IRAM 4504 */}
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
      {/* Grilla perimetral vertical (A..F) */}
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

      {/* Marcas de centrado en los 4 lados (IRAM 4504) */}
      <line x1={870} y1={24} x2={870} y2={48} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={870} y1={1140} x2={870} y2={1164} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={84} y1={594} x2={108} y2={594} stroke="#0f172a" strokeWidth={1.6} />
      <line x1={1632} y1={594} x2={1656} y2={594} stroke="#0f172a" strokeWidth={1.6} />

      {/* CONTENIDO PRINCIPAL DEL PLANO (ÁREA IZQUIERDA x=100..940, y=40..1148) */}
      {children}

      {/* ================================================================= */}
      {/* TABLA DE APARAMENTA Y MATERIALES — IRAM 4508 (x=940..1640, y=40)  */}
      {/* ================================================================= */}
      <g id="iram-materials-table">
        <rect x={RIGHT_X} y={40} width={RIGHT_W} height={22} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />
        <text x={RIGHT_X + RIGHT_W / 2} y={55} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#0f172a">
          LISTA DE MATERIALES Y APARAMENTA ELÉCTRICA (NORMA IRAM 4508)
        </text>
        <rect x={RIGHT_X} y={62} width={RIGHT_W} height={18} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.9} />
        {[
          { x: 940, w: 34, label: 'ÍTEM', align: 'middle' as const },
          { x: 974, w: 66, label: 'TAG IEC', align: 'middle' as const },
          { x: 1040, w: 34, label: 'CANT', align: 'middle' as const },
          { x: 1074, w: 214, label: 'DESIGNACIÓN / APARAMENTA', align: 'start' as const },
          { x: 1288, w: 132, label: 'MARCA / MODELO', align: 'start' as const },
          { x: 1420, w: 148, label: 'ESPECIF. TÉCNICA', align: 'start' as const },
          { x: 1568, w: 72, label: 'UBIC.', align: 'middle' as const },
        ].map((col, idx) => (
          <g key={col.label}>
            {idx > 0 && <line x1={col.x} y1={62} x2={col.x} y2={tableBottomY} stroke="#0f172a" strokeWidth={0.7} />}
            <text
              x={col.align === 'middle' ? col.x + col.w / 2 : col.x + 4}
              y={74}
              textAnchor={col.align}
              fontSize={7.8}
              fontWeight="bold"
              fill="#0f172a"
            >
              {col.label}
            </text>
          </g>
        ))}

        {shownMaterials.map((row, rIdx) => {
          const ry = 80 + rIdx * rowH;
          return (
            <g key={`${row.item}-${row.tags}`}>
              <rect x={RIGHT_X} y={ry} width={RIGHT_W} height={rowH} fill={rIdx % 2 === 1 ? '#f8fafc' : '#ffffff'} stroke="#64748b" strokeWidth={0.5} />
              <text x={957} y={ry + rowH * 0.66} textAnchor="middle" fontSize={8} fontWeight="bold" fill="#0f172a">{row.item}</text>
              <text x={1007} y={ry + rowH * 0.66} textAnchor="middle" fontSize={7.8} fontWeight="bold" fill="#b91c1c">
                {row.tags.length > 10 ? `${row.tags.slice(0, 9)}…` : row.tags}
              </text>
              <text x={1057} y={ry + rowH * 0.66} textAnchor="middle" fontSize={8} fontWeight="bold" fill="#0f172a">{row.qty}</text>
              <text x={1078} y={ry + rowH * 0.66} fontSize={7.6} fill="#0f172a">
                {row.designation.length > 35 ? `${row.designation.slice(0, 34)}…` : row.designation}
              </text>
              <text x={1292} y={ry + rowH * 0.66} fontSize={7.4} fill="#334155">
                {row.brandModel.length > 21 ? `${row.brandModel.slice(0, 20)}…` : row.brandModel}
              </text>
              <text x={1424} y={ry + rowH * 0.66} fontSize={7.3} fill="#0f172a">
                {row.spec.length > 24 ? `${row.spec.slice(0, 23)}…` : row.spec}
              </text>
              <text x={1604} y={ry + rowH * 0.66} textAnchor="middle" fontSize={7.3} fontWeight="bold" fill="#0369a1">{row.location}</text>
            </g>
          );
        })}
        <rect x={RIGHT_X} y={62} width={RIGHT_W} height={tableBottomY - 62} fill="none" stroke="#0f172a" strokeWidth={1.1} />
      </g>

      {/* APÉNDICE TÉCNICO DERECHO OPCIONAL (Borneras / Balance Térmico / Notas) */}
      {rightAppendix && (
        <g id="iram-right-appendix">
          {rightAppendix}
        </g>
      )}

      {/* ================================================================= */}
      {/* RÓTULO REGLAMENTARIO IRAM 4508 + SÍMBOLO ISO-E IRAM 4501          */}
      {/* ================================================================= */}
      <g id="iram-title-block">
        <rect x={RIGHT_X} y={TITLE_Y} width={RIGHT_W} height={192} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />

        {/* Fila 1: Responsables / Firmas (Izq. 260px) + Título y Cliente (Der. 440px) */}
        <line x1={RIGHT_X} y1={TITLE_Y + 78} x2={1640} y2={TITLE_Y + 78} stroke="#0f172a" strokeWidth={1.3} />
        <line x1={RIGHT_X + 250} y1={TITLE_Y} x2={RIGHT_X + 250} y2={TITLE_Y + 138} stroke="#0f172a" strokeWidth={1.1} />

        {/* Tabla de Firmas (Dibujó / Revisó / Aprobó) */}
        {[
          { lbl: '', col1: 'NOMBRE', col2: 'FECHA', bold: true },
          { lbl: 'Dibujó', col1: meta.drawnBy, col2: meta.date, bold: false },
          { lbl: 'Revisó', col1: meta.reviewedBy, col2: meta.date, bold: false },
          { lbl: 'Aprobó', col1: meta.approvedBy, col2: meta.date, bold: false },
        ].map((r, i) => {
          const ry = TITLE_Y + i * 19.5;
          return (
            <g key={i}>
              {i > 0 && <line x1={RIGHT_X} y1={ry} x2={RIGHT_X + 250} y2={ry} stroke="#64748b" strokeWidth={0.6} />}
              <text x={RIGHT_X + 6} y={ry + 13} fontSize={7.5} fontWeight="bold" fill="#0f172a">{r.lbl}</text>
              <text x={RIGHT_X + 66} y={ry + 13} fontSize={7.5} fontWeight={r.bold ? 'bold' : 'normal'} fill="#0f172a">{r.col1}</text>
              <text x={RIGHT_X + 166} y={ry + 13} fontSize={7.5} fontWeight={r.bold ? 'bold' : 'normal'} fill="#0f172a">{r.col2}</text>
            </g>
          );
        })}
        <line x1={RIGHT_X + 60} y1={TITLE_Y} x2={RIGHT_X + 60} y2={TITLE_Y + 78} stroke="#64748b" strokeWidth={0.6} />
        <line x1={RIGHT_X + 160} y1={TITLE_Y} x2={RIGHT_X + 160} y2={TITLE_Y + 78} stroke="#64748b" strokeWidth={0.6} />

        {/* Celda Título del Plano */}
        <text x={RIGHT_X + 260} y={TITLE_Y + 14} fontSize={7.5} fontWeight="bold" fill="#475569">
          DESIGNACIÓN / TÍTULO DEL PROYECTO:
        </text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 36} fontSize={12} fontWeight="bold" fill="#0f172a">
          {meta.projectTitle.length > 35 ? `${meta.projectTitle.slice(0, 34)}…` : meta.projectTitle}
        </text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 53} fontSize={8.5} fontWeight="bold" fill="#0369a1">
          {meta.subtitle}
        </text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 70} fontSize={7.8} fill="#334155">
          COMITENTE: {meta.clientName}
        </text>

        {/* Fila 2: Método ISO-E (IRAM 4501) + Normativa + Código de Plano y Rev */}
        <line x1={RIGHT_X} y1={TITLE_Y + 138} x2={1640} y2={TITLE_Y + 138} stroke="#0f172a" strokeWidth={1.3} />
        <line x1={RIGHT_X + 115} y1={TITLE_Y + 78} x2={RIGHT_X + 115} y2={TITLE_Y + 192} stroke="#0f172a" strokeWidth={1.1} />
        <line x1={1435} y1={TITLE_Y + 78} x2={1435} y2={TITLE_Y + 192} stroke="#0f172a" strokeWidth={1.1} />

        {/* Símbolo ISO-E (Método Europeo de Proyección - IRAM 4501) */}
        <text x={RIGHT_X + 57.5} y={TITLE_Y + 90} textAnchor="middle" fontSize={6.8} fontWeight="bold" fill="#475569">PROY. ISO (E)</text>
        <g transform={`translate(${RIGHT_X + 22}, ${TITLE_Y + 112})`} stroke="#0f172a" fill="none">
          {/* Cono truncado */}
          <polygon points="0,-7 28,-12 28,12 0,7" strokeWidth={1.1} />
          <line x1={-6} y1={0} x2={34} y2={0} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
          {/* Vista circular doble */}
          <g transform="translate(56, 0)">
            <circle cx={0} cy={0} r={12} strokeWidth={1.1} />
            <circle cx={0} cy={0} r={6.5} strokeWidth={1.1} />
            <line x1={-16} y1={0} x2={16} y2={0} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
            <line x1={0} y1={-16} x2={0} y2={16} strokeWidth={0.6} strokeDasharray="6 2 1.5 2" />
          </g>
        </g>

        {/* Tol. Generales y Escala */}
        <text x={RIGHT_X + 182} y={TITLE_Y + 92} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">ESCALA</text>
        <text x={RIGHT_X + 182} y={TITLE_Y + 116} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#0f172a">{meta.scale}</text>
        <text x={RIGHT_X + 182} y={TITLE_Y + 131} textAnchor="middle" fontSize={6.8} fill="#475569">COTAS EN mm</text>

        {/* Normas Aplicables */}
        <text x={RIGHT_X + 260} y={TITLE_Y + 93} fontSize={7.4} fontWeight="bold" fill="#475569">NORMAS TÉCNICAS APLICABLES:</text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 109} fontSize={8.2} fontWeight="bold" fill="#0f172a">
          IRAM 4501 · 4502 · 4504 · 4508 · 4513 · 2010
        </text>
        <text x={RIGHT_X + 260} y={TITLE_Y + 125} fontSize={7.8} fill="#334155">
          IEC 60617 · IEC 61439-1/2 · AEA 90364-7-770
        </text>

        {/* Código Plano y Revisión */}
        <text x={1445} y={TITLE_Y + 93} fontSize={7.4} fontWeight="bold" fill="#475569">PLANO Nº / CÓDIGO:</text>
        <text x={1445} y={TITLE_Y + 117} fontSize={12.5} fontWeight="bold" fill="#0f172a">{meta.drawingNumber}</text>
        <text x={1445} y={TITLE_Y + 132} fontSize={7.6} fill="#334155">REV.: {meta.revision} · TOL. ±0.5 mm</text>

        {/* Fila 3: Formato + Entidad + Hoja */}
        <text x={RIGHT_X + 57.5} y={TITLE_Y + 154} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">FORMATO</text>
        <text x={RIGHT_X + 57.5} y={TITLE_Y + 176} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#0f172a">IRAM A3</text>

        <ArtemisIramSeal x={RIGHT_X + 124} y={TITLE_Y + 148} size={30} color="#0f172a" />
        <text x={RIGHT_X + 162} y={TITLE_Y + 154} fontSize={7.2} fontWeight="bold" fill="#475569">DOCUMENTO GENERADO POR:</text>
        <text x={RIGHT_X + 162} y={TITLE_Y + 174} fontSize={9.5} fontWeight="bold" fill="#0f172a">ARTELECTRICS · ARTEMISTUDIO — INGENIERÍA ELÉCTRICA</text>
        <text x={RIGHT_X + 162} y={TITLE_Y + 186} fontSize={7} fill="#64748b">Unidades longitudinales en milímetros (mm) · Símbolos IEC 60617</text>

        <text x={1537} y={TITLE_Y + 154} textAnchor="middle" fontSize={7.2} fontWeight="bold" fill="#475569">LÁMINA / HOJA</text>
        <text x={1537} y={TITLE_Y + 178} textAnchor="middle" fontSize={13.5} fontWeight="bold" fill="#b91c1c">{meta.sheetLabel}</text>
      </g>
    </svg>
  );
};
