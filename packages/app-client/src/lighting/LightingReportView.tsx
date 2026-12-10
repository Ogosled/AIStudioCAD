import React, { useMemo, useRef, useState } from 'react';
import {
  FileDown,
  FileText,
  FileCode2,
  RefreshCw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
  Eye,
  Compass,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  FileSpreadsheet,
} from 'lucide-react';
import type { NetlistCircuitAudit } from '../sizing/aea90364Engine';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { showToast } from '../utils/toastBus';
import { downloadCsvFile } from '../utils/csvExporter';
import {
  DAYLIGHT_SCENARIOS,
  type DaylightConfig,
  type LightingRoom,
  type PhotometricSummary,
  type PlacedLuminaire,
} from './lightingTypes';
import {
  buildLuminaireBom,
  type LightingReportDocument,
} from './lightingReportData';
import { IramLightingPlanSvg } from './IramLightingPlanSvg';

export interface LightingReportViewProps {
  rooms: LightingRoom[];
  luminaires: PlacedLuminaire[];
  summary: PhotometricSummary;
  daylight: DaylightConfig;
  audits: NetlistCircuitAudit[];
  doc: LightingReportDocument;
  onChangeDoc: (next: LightingReportDocument) => void;
  onRegenerateTexts: () => void;
  isDark: boolean;
}

export const LightingReportView: React.FC<LightingReportViewProps> = ({
  rooms,
  luminaires,
  summary,
  daylight,
  audits,
  doc,
  onChangeDoc,
  onRegenerateTexts,
  isDark,
}) => {
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState<boolean>(false);
  const moreRef = useRef<HTMLDivElement>(null);
  useDismissiblePopover('lighting-report-more', moreOpen, () => setMoreOpen(false), moreRef);
  const [previewMode, setPreviewMode] = useState<'plan' | 'report'>('plan');
  const [previewZoom, setPreviewZoom] = useState(100);
  const [exporting, setExporting] = useState<'pdf' | 'docx' | 'plan' | null>(null);
  const planSvgRef = useRef<SVGSVGElement>(null);

  const bom = useMemo(() => buildLuminaireBom(rooms, luminaires), [rooms, luminaires]);
  const scenMeta = useMemo(
    () => DAYLIGHT_SCENARIOS.find((s) => s.id === daylight.scenario) || DAYLIGHT_SCENARIOS[0],
    [daylight.scenario]
  );

  const baseName = (doc.meta.drawingNumber || doc.meta.projectTitle || 'iluminacion-iram')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase();

  const updateMeta = (patch: Partial<LightingReportDocument['meta']>) => {
    onChangeDoc({ ...doc, meta: { ...doc.meta, ...patch } });
  };
  const toggleSection = (key: keyof LightingReportDocument['enabled']) => {
    onChangeDoc({
      ...doc,
      enabled: { ...doc.enabled, [key]: !doc.enabled[key] },
    });
  };
  const updateText = (key: keyof LightingReportDocument['texts'], val: string) => {
    onChangeDoc({
      ...doc,
      texts: { ...doc.texts, [key]: val },
    });
  };

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    try {
      const { downloadLightingReportPdf } = await import('./lightingReportExporter');
      await downloadLightingReportPdf(
        doc,
        rooms,
        luminaires,
        summary,
        daylight,
        audits,
        planSvgRef.current,
        `${baseName}-memoria-tecnica.pdf`
      );
      showToast('Memoria técnica PDF generada', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al generar la Memoria PDF', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadDocx = async () => {
    setExporting('docx');
    try {
      const { downloadLightingDocx } = await import('./lightingReportExporter');
      await downloadLightingDocx(
        doc,
        rooms,
        luminaires,
        summary,
        daylight,
        audits,
        planSvgRef.current,
        `${baseName}-memoria-tecnica.docx`
      );
      showToast('Memoria técnica Word (.docx) exportada', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar Word (.docx)', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPlanOnlyPdf = async () => {
    if (!planSvgRef.current) return;
    setExporting('plan');
    try {
      const { downloadSingleLightingPlanPdf } = await import('./lightingReportExporter');
      await downloadSingleLightingPlanPdf(
        planSvgRef.current,
        `${baseName}-plano-iram-a3.pdf`,
        `${doc.meta.projectTitle} - Plano IRAM`
      );
      showToast('Plano IRAM A3 (.pdf) generado', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar plano PDF', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadDxf = async () => {
    try {
      const [{ generateLightingPlanDxf }, { downloadDxfFile }] = await Promise.all([
        import('./lightingDxfExporter'),
        import('../blueprint/dxfExporter'),
      ]);
      const dxf = generateLightingPlanDxf(rooms, luminaires, summary, doc.meta, daylight, audits);
      downloadDxfFile(dxf, `${baseName}-planta-iluminacion.dxf`);
      showToast('Plano AutoCAD (.dxf) exportado', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar DXF', 'error');
    }
  };

  const handleDownloadBomCsv = () => {
    try {
      const headers = [
        'Código',
        'Marca',
        'Modelo / Descripción',
        'Cantidad',
        'Potencia Unit. (W)',
        'Potencia Total (W)',
        'Flujo Unit. (lm)',
        'CCT (K)',
        'IP',
        'Montaje',
        'Altura Montaje',
      ];
      const rows = bom.map((b) => [
        b.code,
        b.brand,
        b.name,
        b.qty,
        b.wattsUnit,
        b.wattsTotal,
        b.lumensUnit,
        b.kelvin,
        b.ipRating,
        b.mounting,
        b.mountHeightLabel,
      ]);
      downloadCsvFile(`${baseName}-computo-luminarias.csv`, headers, rows);
      showToast(`Cómputo CSV exportado (${bom.length} ítems)`, 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar CSV', 'error');
    }
  };

  const inputCls = `mt-1 w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none transition-colors ${
    isDark
      ? 'bg-[#1C1C1E] border-white/[0.12] text-[#F5F5F7] focus:border-[#0A84FF]'
      : 'bg-white border-black/[0.10] text-[#1D1D1F] focus:border-[#0066CC]'
  }`;

  const subtleBtn = isDark
    ? 'bg-white/[0.06] border-white/[0.08] text-[#E5E5EA] hover:bg-white/[0.12]'
    : 'bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.04]';

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 overflow-hidden animate-view-enter ${isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'}`}>
      {/* Barra Superior de Acciones y Exportación */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b shrink-0 backdrop-blur-xl ${
        isDark ? 'bg-[#141416]/90 border-white/[0.08]' : 'bg-[#F5F5F7]/90 border-black/[0.06]'
      }`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditorOpen((v) => !v)}
            className={`h-8 px-3 rounded-full border text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
              editorOpen
                ? isDark ? 'bg-[#0A84FF] border-transparent text-white' : 'bg-[#0066CC] border-transparent text-white'
                : subtleBtn
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {editorOpen ? 'Ocultar Editor' : 'Editar Rótulo / Textos'}
          </button>

          <div className={`flex items-center rounded-full border p-0.5 text-[11.5px] font-medium ${
            isDark ? 'bg-white/[0.06] border-white/[0.08]' : 'bg-black/[0.05] border-transparent'
          }`}>
            <button
              type="button"
              onClick={() => setPreviewMode('plan')}
              className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                previewMode === 'plan'
                  ? isDark ? 'bg-[#2C2C2E] text-white shadow-sm' : 'bg-white text-[#1D1D1F] shadow-sm'
                  : isDark ? 'text-[#A1A1A6] hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Plano IRAM A3
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('report')}
              className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                previewMode === 'report'
                  ? isDark ? 'bg-[#2C2C2E] text-white shadow-sm' : 'bg-white text-[#1D1D1F] shadow-sm'
                  : isDark ? 'text-[#A1A1A6] hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Documento Memoria
            </button>
          </div>

          <div className={`hidden sm:flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-mono tabular-nums ${subtleBtn}`}>
            <button type="button" aria-label="Reducir zoom vista previa" onClick={() => setPreviewZoom((z) => Math.max(55, z - 15))}>
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center font-medium">{previewZoom}%</span>
            <button type="button" aria-label="Aumentar zoom vista previa" onClick={() => setPreviewZoom((z) => Math.min(180, z + 15))}>
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleDownloadPdf}
            className={`h-8 px-3.5 rounded-full disabled:opacity-60 text-white text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
              isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0066CC] hover:bg-[#0055B3]'
            }`}
          >
            <FileDown className="w-3.5 h-3.5" />
            {exporting === 'pdf' ? 'Generando...' : 'Descargar PDF'}
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleDownloadDocx}
            className={`h-8 px-3 rounded-full border disabled:opacity-60 text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${subtleBtn}`}
          >
            <FileText className="w-3.5 h-3.5" />
            {exporting === 'docx' ? 'Generando...' : 'Descargar Word (.docx)'}
          </button>

          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`h-8 px-3 rounded-full border text-[11.5px] font-medium flex items-center gap-1 transition-colors ${subtleBtn}`}
            >
              Más <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>
            {moreOpen && (
              <div className={`absolute right-0 top-full mt-1.5 w-52 rounded-2xl border backdrop-blur-xl p-1.5 space-y-0.5 z-40 text-xs ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_12px_36px_rgba(0,0,0,0.12)]'
              }`}>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => { setMoreOpen(false); void handleDownloadPlanOnlyPdf(); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left font-medium ${
                    isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                  }`}
                >
                  <FileDown className="w-3.5 h-3.5 opacity-70" /> Solo Plano (.pdf)
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); void handleDownloadDxf(); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left font-medium ${
                    isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 opacity-70" /> AutoCAD (.dxf)
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); handleDownloadBomCsv(); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left font-medium ${
                    isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 opacity-70" /> Cómputo CSV
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cuerpo Principal: Panel Editor + Vista Previa Documental / Plano */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden p-3 gap-3">
        {editorOpen && (
          <aside className={`w-full lg:w-80 xl:w-96 rounded-2xl border p-4 space-y-3 overflow-y-auto shrink-0 ${
            isDark ? 'bg-[#141416] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
          }`}>
            <div className="space-y-2">
              <div className={`text-[10.5px] font-semibold uppercase tracking-[0.06em] ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
                1. Carátula y Rótulo IRAM 4508
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="col-span-2">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Título de Proyecto / Obra:</span>
                  <input value={doc.meta.projectTitle} onChange={(e) => updateMeta({ projectTitle: e.target.value })} className={inputCls} />
                </label>
                <label className="col-span-2">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Comitente:</span>
                  <input value={doc.meta.clientName} onChange={(e) => updateMeta({ clientName: e.target.value })} className={inputCls} />
                </label>
                <label className="col-span-2">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ubicación:</span>
                  <input value={doc.meta.location} onChange={(e) => updateMeta({ location: e.target.value })} className={inputCls} />
                </label>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Profesional:</span>
                  <input value={doc.meta.authorName} onChange={(e) => updateMeta({ authorName: e.target.value })} className={inputCls} />
                </label>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Matrícula:</span>
                  <input value={doc.meta.authorLicense} onChange={(e) => updateMeta({ authorLicense: e.target.value })} className={inputCls} />
                </label>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Plano / Cód.:</span>
                  <input value={doc.meta.drawingNumber} onChange={(e) => updateMeta({ drawingNumber: e.target.value })} className={inputCls} />
                </label>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Rev.:</span>
                  <input value={doc.meta.revision} onChange={(e) => updateMeta({ revision: e.target.value })} className={inputCls} />
                </label>
              </div>
            </div>

            <div className={`space-y-1.5 border-t pt-2.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className={`text-[11px] font-bold uppercase ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                2. Secciones Incluidas
              </div>
              <div className="grid grid-cols-1 gap-1 text-[11px]">
                {(
                  [
                    ['cover', 'Carátula y Objeto del Proyecto'],
                    ['descriptive', 'Memoria Descriptiva (Ventanas/Obst.)'],
                    ['photometrics', 'Planilla Fotométrica por Recinto'],
                    ['electrical', 'Instalación Eléctrica AEA 90364'],
                    ['materials', 'Cómputo y Ficha de Luminarias'],
                    ['planAnnex', 'Anexo Plano Normalizado IRAM A3'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={doc.enabled[key]}
                      onChange={() => toggleSection(key)}
                      className="rounded accent-sky-500"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className={`space-y-2 border-t pt-2.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between gap-1">
                <span className={`text-[11px] font-bold uppercase ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                  3. Textos Editables
                </span>
                <button
                  type="button"
                  onClick={onRegenerateTexts}
                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> Regenerar
                </button>
              </div>
              <label className="block text-xs">
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Objeto y Alcance:</span>
                <textarea rows={3} value={doc.texts.objective} onChange={(e) => updateText('objective', e.target.value)} className={inputCls} />
              </label>
              <label className="block text-xs">
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Memoria Descriptiva:</span>
                <textarea rows={4} value={doc.texts.descriptiveCriteria} onChange={(e) => updateText('descriptiveCriteria', e.target.value)} className={inputCls} />
              </label>
              <label className="block text-xs">
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Instalación Eléctrica AEA 90364:</span>
                <textarea rows={4} value={doc.texts.electricalNotes} onChange={(e) => updateText('electricalNotes', e.target.value)} className={inputCls} />
              </label>
              <label className="block text-xs">
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Conclusiones Técnicas:</span>
                <textarea rows={3} value={doc.texts.conclusions} onChange={(e) => updateText('conclusions', e.target.value)} className={inputCls} />
              </label>
            </div>
          </aside>
        )}

        {/* Área de Vista Previa */}
        <div className={`flex-1 min-h-0 overflow-auto rounded-xl border p-3 sm:p-5 ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-200/70 border-slate-300'}`}>
          {previewMode === 'plan' ? (
            <div className="mx-auto shadow-2xl rounded overflow-hidden bg-white" style={{ width: `${previewZoom}%`, minWidth: '580px' }}>
              <IramLightingPlanSvg
                svgRef={planSvgRef}
                rooms={rooms}
                luminaires={luminaires}
                summary={summary}
                daylight={daylight}
                audits={audits}
                meta={doc.meta}
              />
            </div>
          ) : (
            <div className="mx-auto space-y-5" style={{ maxWidth: `${Math.round(820 * (previewZoom / 100))}px` }}>
              {/* Hoja Papel Memoria Técnica */}
              <article className="bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-300 p-5 sm:p-8 space-y-5 text-xs sm:text-[13px] leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 border-slate-200 text-[11px] font-mono text-slate-500">
                  <span className="font-bold text-sky-700">MEMORIA TÉCNICA — {doc.meta.drawingNumber} (REV. {doc.meta.revision})</span>
                  <span>{doc.meta.date}</span>
                </div>

                {doc.enabled.cover && (
                  <section className="space-y-3">
                    <div className="rounded-lg bg-slate-900 text-white p-4 space-y-1">
                      <div className="text-[11px] font-bold tracking-wider text-sky-400">
                        MEMORIA TÉCNICA LUMINOTÉCNICA Y ELÉCTRICA
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold">{doc.meta.projectTitle}</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <div><strong>Comitente:</strong> {doc.meta.clientName}</div>
                      <div><strong>Ubicación:</strong> {doc.meta.location}</div>
                      <div><strong>Profesional:</strong> {doc.meta.authorName} · {doc.meta.authorLicense}</div>
                      <div><strong>Escenario Luz Natural:</strong> {scenMeta.name} (N {daylight.northAngleDeg}°)</div>
                      <div className="sm:col-span-2"><strong>Normas:</strong> IRAM-AADL J 20-06 · Dec. 351/79 · AEA 90364 · IRAM 4504/4508/4513</div>
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1 mb-2">1. Objeto y Alcance</h3>
                      <p className="text-slate-700 whitespace-pre-line">{doc.texts.objective}</p>
                    </div>
                  </section>
                )}

                {doc.enabled.descriptive && (
                  <section>
                    <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1 mb-2">2. Memoria Descriptiva y Criterios de Diseño</h3>
                    <p className="text-slate-700 whitespace-pre-line">{doc.texts.descriptiveCriteria}</p>
                  </section>
                )}

                {doc.enabled.photometrics && (
                  <section className="space-y-2">
                    <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1">3. Resultados Fotométricos por Recinto</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px] font-mono">
                        <thead>
                          <tr className="bg-slate-900 text-white">
                            <th className="p-1.5">Recinto</th>
                            <th className="p-1.5">Sup.</th>
                            <th className="p-1.5">Lum.</th>
                            <th className="p-1.5">Hm</th>
                            <th className="p-1.5">Emed</th>
                            <th className="p-1.5">E.Nat</th>
                            <th className="p-1.5">Emin</th>
                            <th className="p-1.5">U0</th>
                            <th className="p-1.5">W/m²</th>
                            <th className="p-1.5">Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.rooms.map((rs, idx) => (
                            <tr key={rs.roomId} className={idx % 2 === 1 ? 'bg-slate-50 border-b border-slate-200' : 'border-b border-slate-200'}>
                              <td className="p-1.5 font-bold">{rs.roomName}</td>
                              <td className="p-1.5">{rs.areaM2} m²</td>
                              <td className="p-1.5">{rs.luminaireCount} u</td>
                              <td className="p-1.5">{(rs.mountHeightM ?? 3).toFixed(2)} m</td>
                              <td className="p-1.5 font-bold">{rs.eAvg} lx</td>
                              <td className="p-1.5">{rs.eAvgDaylight ?? 0} lx</td>
                              <td className="p-1.5">{rs.eMin} lx</td>
                              <td className="p-1.5">{rs.uniformityU0}</td>
                              <td className="p-1.5">{rs.powerDensityWm2 ?? 0}</td>
                              <td className="p-1.5">
                                {rs.compliant ? (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold"><CheckCircle2 className="w-3 h-3" /> CUMPLE</span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold"><AlertTriangle className="w-3 h-3" /> REVISAR</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {doc.enabled.electrical && (
                  <section className="space-y-2">
                    <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1">4. Instalación Eléctrica de Iluminación (AEA 90364)</h3>
                    <p className="text-slate-700 whitespace-pre-line">{doc.texts.electricalNotes}</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px] font-mono">
                        <thead>
                          <tr className="bg-slate-900 text-white">
                            <th className="p-1.5">Cto</th>
                            <th className="p-1.5">Descripción</th>
                            <th className="p-1.5">Ib</th>
                            <th className="p-1.5">Prot. / In</th>
                            <th className="p-1.5">Conductor</th>
                            <th className="p-1.5">Iz</th>
                            <th className="p-1.5">ΔV%</th>
                            <th className="p-1.5">Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {audits.map((a, idx) => (
                            <tr key={a.tag} className={idx % 2 === 1 ? 'bg-slate-50 border-b border-slate-200' : 'border-b border-slate-200'}>
                              <td className="p-1.5 font-bold text-sky-700">{a.tag}</td>
                              <td className="p-1.5">{a.description}</td>
                              <td className="p-1.5">{a.ibAmps} A</td>
                              <td className="p-1.5">{a.protectionTag} C{a.inBreakerA}</td>
                              <td className="p-1.5 font-bold">{a.sectionMm2} mm² Cu</td>
                              <td className="p-1.5">{a.izCorrectedA} A</td>
                              <td className="p-1.5">{a.deltaVPercent}%</td>
                              <td className={`p-1.5 font-bold ${a.status === 'OK' ? 'text-emerald-700' : 'text-amber-700'}`}>{a.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {doc.enabled.materials && (
                  <section className="space-y-2">
                    <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1">5. Cómputo de Materiales y Ficha de Luminarias</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px] font-mono">
                        <thead>
                          <tr className="bg-slate-900 text-white">
                            <th className="p-1.5">Cód.</th>
                            <th className="p-1.5">Marca y Modelo</th>
                            <th className="p-1.5">Cant.</th>
                            <th className="p-1.5">Flujo</th>
                            <th className="p-1.5">Pot. Total</th>
                            <th className="p-1.5">CCT / CRI</th>
                            <th className="p-1.5">IP</th>
                            <th className="p-1.5">Montaje</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bom.map((b, idx) => (
                            <tr key={b.code} className={idx % 2 === 1 ? 'bg-slate-50 border-b border-slate-200' : 'border-b border-slate-200'}>
                              <td className="p-1.5 font-bold text-rose-700">{b.code}</td>
                              <td className="p-1.5">{b.brand} · {b.name}</td>
                              <td className="p-1.5 font-bold">{b.qty}</td>
                              <td className="p-1.5">{b.lumensUnit} lm</td>
                              <td className="p-1.5">{b.wattsTotal} W</td>
                              <td className="p-1.5">{b.kelvin}K / {b.cri}</td>
                              <td className="p-1.5">{b.ipRating}</td>
                              <td className="p-1.5">{b.mounting} ({b.mountHeightLabel})</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                <section>
                  <h3 className="font-bold text-sm text-slate-900 border-b border-sky-500 pb-1 mb-2">Conclusiones</h3>
                  <p className="text-slate-700 whitespace-pre-line">{doc.texts.conclusions}</p>
                </section>
              </article>

              {/* Mantener SVG IRAM A3 montado off-screen para exportaciones PDF/DOCX sin importar vista activa */}
              <div className="fixed -left-[9999px] top-0 w-[1680px] opacity-0 pointer-events-none" aria-hidden="true">
                <IramLightingPlanSvg
                  svgRef={planSvgRef}
                  rooms={rooms}
                  luminaires={luminaires}
                  summary={summary}
                  daylight={daylight}
                  audits={audits}
                  meta={doc.meta}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
