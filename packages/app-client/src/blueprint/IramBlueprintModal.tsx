import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, FileDown, Printer, Layers, ZoomIn, ZoomOut, Ruler, Cable, Tag, FileCode2 } from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { buildPanelGeometry, computeAutoDuct } from '../panel/panelGeometry';
import { routePanelWiresWithStats } from '../panel/panelWireRouter';
import { computeSchematicWireRoutes } from '../schematic/schematicWireRouter';
import { computeCrossReferences } from '../schematic/crossReferences';
import type { IramSheetMetadata } from './iramBlueprintData';
import { IramPanelBlueprintSvg } from './IramPanelBlueprintSvg';
import { IramSchematicBlueprintSvg } from './IramSchematicBlueprintSvg';
import { showToast } from '../utils/toastBus';

export const IramBlueprintModal: React.FC = () => {
  const {
    blueprintMode,
    setBlueprintMode,
    netlist,
    activeSheetId,
    simResult,
    panelConfig,
    panelLayout,
    ductConfig,
    iramBlueprintMeta: meta,
    setIramBlueprintMeta: setMeta,
  } = useCadStore();

  const sheets = useMemo(
    () => (netlist.sheets && netlist.sheets.length > 0 ? netlist.sheets : [{ id: 'sheet-1', name: 'Hoja 1: Principal' }]),
    [netlist.sheets]
  );
  const [previewSheetId, setPreviewSheetId] = useState<string>(() => activeSheetId || sheets[0].id);
  useEffect(() => {
    setPreviewSheetId(sheets.some((s) => s.id === activeSheetId) ? activeSheetId : sheets[0].id);
  }, [activeSheetId, sheets]);

  const sheetBundles = useMemo(
    () =>
      sheets.map((sh, index) => {
        const sheetNodes = netlist.nodes.filter((n) => (n.sheetId || 'sheet-1') === sh.id);
        const idSet = new Set(sheetNodes.map((n) => n.id));
        return {
          sheet: sh,
          index,
          netlist: {
            ...netlist,
            nodes: sheetNodes,
            wires: netlist.wires.filter((w) => idSet.has(w.fromNode) && idSet.has(w.toNode)),
          },
        };
      }),
    [sheets, netlist]
  );

  const activeBundleIndex = Math.max(0, sheetBundles.findIndex((b) => b.sheet.id === previewSheetId));
  const sheetFilteredNetlist = sheetBundles[activeBundleIndex]?.netlist || netlist;
  const [showDimensions, setShowDimensions] = useState(true);
  const [showPanelWires, setShowPanelWires] = useState(true);
  const [showBomBalloons, setShowBomBalloons] = useState(true);
  const [showWireLabels, setShowWireLabels] = useState(true);
  const [previewZoom, setPreviewZoom] = useState(100);
  const [exporting, setExporting] = useState(false);

  const panelSvgRef = useRef<SVGSVGElement>(null);
  const schematicSvgRef = useRef<SVGSVGElement>(null);
  const sheetSvgRefs = useMemo(
    () => sheetBundles.map(() => React.createRef<SVGSVGElement>()),
    [sheetBundles]
  );

  useEffect(() => {
    const title = (netlist.name || 'TABLERO INDUSTRIAL').toUpperCase();
    setMeta((prev) => (prev.projectTitle === title ? prev : { ...prev, projectTitle: title }));
  }, [netlist.name, setMeta]);

  const ductEffective = useMemo(
    () => (ductConfig.mode === 'auto' && panelConfig.layoutMode === 'auto'
      ? computeAutoDuct(netlist, panelLayout.dinRails.length, ductConfig)
      : ductConfig),
    [ductConfig, panelConfig.layoutMode, netlist, panelLayout.dinRails.length]
  );
  const geo = useMemo(() => buildPanelGeometry(panelLayout, netlist, ductEffective), [panelLayout, netlist, ductEffective]);
  const { wires, ductStats } = useMemo(
    () => routePanelWiresWithStats(geo, netlist, simResult.wirePotentials),
    [geo, netlist, simResult.wirePotentials]
  );

  if (!blueprintMode) return null;

  const baseName = (netlist.name || 'plano-electrico').replace(/[^a-zA-Z0-9_-]/g, '_');
  const totalLegajoSheets = sheetBundles.length + 1;
  const schematicMeta: IramSheetMetadata = {
    ...meta,
    projectTitle: (meta.projectTitle || netlist.name || 'ESQUEMA ELÉCTRICO').toUpperCase(),
    subtitle: `HOJA ${activeBundleIndex + 1}: ${sheetBundles[activeBundleIndex]?.sheet.name?.toUpperCase() || 'ESQUEMA MULTIFILAR'} (IRAM 2010 / IEC 60617)`,
    drawingNumber: `${meta.drawingNumber}-E${activeBundleIndex + 1}`,
    scale: 'S/E',
    sheetLabel: blueprintMode === 'both' ? `${activeBundleIndex + 1} / ${totalLegajoSheets}` : `${activeBundleIndex + 1} / ${sheetBundles.length}`,
  };
  const panelMeta: IramSheetMetadata = {
    ...meta,
    projectTitle: (meta.projectTitle || netlist.name || 'TABLERO INDUSTRIAL').toUpperCase(),
    subtitle: `TABLERO ${panelLayout.cabinetWidthMm}×${panelLayout.cabinetHeightMm}mm — COTAS IRAM 4513 Y APARAMENTA`,
    drawingNumber: `${meta.drawingNumber}-T1`,
    scale: '1:5',
    sheetLabel: blueprintMode === 'both' ? `${totalLegajoSheets} / ${totalLegajoSheets}` : '1 / 1',
  };

  const getActiveRefs = (): SVGSVGElement[] => {
    const activeSch = sheetSvgRefs[activeBundleIndex]?.current || schematicSvgRef.current;
    if (blueprintMode === 'schematic') return activeSch ? [activeSch] : [];
    if (blueprintMode === 'panel') return panelSvgRef.current ? [panelSvgRef.current] : [];
    return [activeSch, panelSvgRef.current].filter((x): x is SVGSVGElement => Boolean(x));
  };

  const handleDownloadPdf = async (allSheets = false) => {
    const allSchRefs = sheetSvgRefs
      .map((r) => r.current)
      .filter((x): x is SVGSVGElement => Boolean(x));
    const refs = allSheets
      ? [...(allSchRefs.length > 0 ? allSchRefs : [schematicSvgRef.current]), panelSvgRef.current].filter((x): x is SVGSVGElement => Boolean(x))
      : getActiveRefs();
    if (refs.length === 0) return;
    setExporting(true);
    try {
      const { exportSvgSheetsToPdf } = await import('./pdfGenerator');
      const suffix = allSheets || blueprintMode === 'both' ? 'legajo-iram-a3' : blueprintMode === 'panel' ? 'tablero-iram-a3' : 'esquema-iram-a3';
      await exportSvgSheetsToPdf(refs, `${baseName}-${suffix}.pdf`, `${meta.projectTitle} - IRAM A3`);
      showToast(`Plano IRAM A3 exportado (${refs.length} lámina${refs.length > 1 ? 's' : ''})`, 'success');
    } catch (err) {
      showToast((err as Error).message || 'Error al exportar PDF IRAM', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    const refs = getActiveRefs();
    if (refs.length > 0) {
      const { printSvgSheetsVectorial } = await import('./pdfGenerator');
      printSvgSheetsVectorial(refs, `${meta.projectTitle} - Planos IRAM A3`);
    }
  };

  const handleDownloadDxf = async () => {
    const { generateSchematicDxf, generatePanelDxf, downloadDxfFile } = await import('./dxfExporter');
    if (blueprintMode === 'panel') {
      downloadDxfFile(generatePanelDxf(geo, wires, panelLayout, panelConfig.brand), `${baseName}-tablero.dxf`);
    } else {
      const sRoutes = computeSchematicWireRoutes(sheetFilteredNetlist.nodes, sheetFilteredNetlist.wires, simResult.wirePotentials);
      const refs = computeCrossReferences(netlist);
      downloadDxfFile(
        generateSchematicDxf(sheetFilteredNetlist, sRoutes, refs, simResult.wirePotentials, meta.projectTitle),
        `${baseName}-esquema-h${activeBundleIndex + 1}.dxf`
      );
    }
    showToast('Plano AutoCAD (.dxf) exportado', 'success');
  };

  const tabBtn = (mode: 'panel' | 'schematic' | 'both', label: string) => (
    <button
      onClick={() => setBlueprintMode(mode)}
      className={`px-2.5 py-1 rounded text-xs font-bold border transition ${
        blueprintMode === mode ? 'bg-sky-600 text-white border-sky-400 shadow' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  );

  const toggleBtn = (on: boolean, label: string, icon: React.ReactNode, onClick: () => void) => (
    <button
      onClick={onClick}
      className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 border ${
        on ? 'bg-emerald-700 text-white border-emerald-500' : 'bg-slate-800 text-slate-400 border-slate-700'
      }`}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex flex-col text-slate-100 select-none">
      {/* Barra superior del Visor y Exportador IRAM */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900 border-b border-slate-700">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
            <Layers className="w-4 h-4" /> PLANOS ELÉCTRICOS NORMATIVOS IRAM A3 (420×297 mm)
          </span>
          <div className="flex items-center gap-1 ml-2">
            {tabBtn('panel', '1. Plano Tablero 2D (c/ Cotas)')}
            {tabBtn('schematic', '2. Esquema Potencia y Comando')}
            {tabBtn('both', '3. Legajo Completo (2 Láminas)')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => handleDownloadPdf(false)}
            disabled={exporting}
            className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow"
          >
            <FileDown className="w-4 h-4" />
            {exporting ? 'Generando PDF...' : 'Descargar Plano PDF'}
          </button>
          <button
            onClick={() => handleDownloadPdf(true)}
            disabled={exporting}
            className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1 shadow"
            title="Exporta un único PDF A3 de 2 páginas con el Esquema y el Tablero acotado"
          >
            <FileDown className="w-3.5 h-3.5" /> Legajo PDF ({totalLegajoSheets} Hojas)
          </button>
          <button
            onClick={() => void handlePrint()}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-xs flex items-center gap-1"
            title="Imprimir en escala exacta o guardar como PDF vectorial del sistema"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir A3
          </button>
          <button
            onClick={() => void handleDownloadDxf()}
            className="px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 border border-emerald-500 text-white font-bold text-xs flex items-center gap-1"
            title="Exportar dibujo vectorial AutoCAD DXF (AC1009)"
          >
            <FileCode2 className="w-3.5 h-3.5" /> DXF AutoCAD
          </button>
          <button
            onClick={() => setBlueprintMode(null)}
            className="ml-1 p-1.5 rounded bg-slate-800 hover:bg-red-700 border border-slate-700 text-slate-200"
            title="Cerrar visor de planos"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-barra de Opciones de Rótulo IRAM 4508 y Capas */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">
            <span className="text-slate-400">Proyecto:</span>
            <input value={meta.projectTitle} onChange={(e) => setMeta({ ...meta, projectTitle: e.target.value })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white w-44 font-mono" />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-slate-400">Comitente:</span>
            <input value={meta.clientName} onChange={(e) => setMeta({ ...meta, clientName: e.target.value })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white w-36 font-mono" />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-slate-400">Plano Nº:</span>
            <input value={meta.drawingNumber} onChange={(e) => setMeta({ ...meta, drawingNumber: e.target.value })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white w-24 font-mono" />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-slate-400">Dibujó:</span>
            <input value={meta.drawnBy} onChange={(e) => setMeta({ ...meta, drawnBy: e.target.value })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white w-20 font-mono" />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-slate-400">Revisó:</span>
            <input value={meta.reviewedBy} onChange={(e) => setMeta({ ...meta, reviewedBy: e.target.value })} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white w-20 font-mono" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {toggleBtn(showDimensions, 'Cotas IRAM 4513', <Ruler className="w-3 h-3" />, () => setShowDimensions(!showDimensions))}
          {toggleBtn(showPanelWires, 'Cables en Tablero', <Cable className="w-3 h-3" />, () => setShowPanelWires(!showPanelWires))}
          {toggleBtn(showBomBalloons, 'Globos Ítem BOM', <Tag className="w-3 h-3" />, () => setShowBomBalloons(!showBomBalloons))}
          {blueprintMode !== 'panel' && toggleBtn(showWireLabels, 'Cód. Cables', <Cable className="w-3 h-3" />, () => setShowWireLabels(!showWireLabels))}
          <div className="flex items-center gap-1 ml-1 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
            <button onClick={() => setPreviewZoom((z) => Math.max(60, z - 20))} className="hover:text-white"><ZoomOut className="w-3.5 h-3.5" /></button>
            <span className="font-mono w-9 text-center">{previewZoom}%</span>
            <button onClick={() => setPreviewZoom((z) => Math.min(200, z + 20))} className="hover:text-white"><ZoomIn className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </div>

      {/* Área de Previsualización A3 */}
      <div className="flex-1 overflow-auto p-4 bg-slate-800/80 flex flex-col items-center gap-6">
        {(blueprintMode === 'schematic' || blueprintMode === 'both') && sheetBundles.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-700">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Hoja Esquema:</span>
            {sheetBundles.map((b, i) => (
              <button
                key={b.sheet.id}
                type="button"
                onClick={() => setPreviewSheetId(b.sheet.id)}
                className={`px-2 py-0.5 rounded text-xs font-bold border transition ${
                  previewSheetId === b.sheet.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {i + 1}. {b.sheet.name}
              </button>
            ))}
          </div>
        )}
        {(blueprintMode === 'schematic' || blueprintMode === 'both') && (
          <div style={{ width: `${previewZoom}%`, maxWidth: `${14 * previewZoom}px` }} className="shadow-2xl border border-slate-600 bg-white">
            <IramSchematicBlueprintSvg
              svgRef={sheetSvgRefs[activeBundleIndex] || schematicSvgRef}
              netlist={sheetFilteredNetlist} simResult={simResult} panelLayout={panelLayout}
              meta={schematicMeta} brand={panelConfig.brand} showWireLabels={showWireLabels}
              showBomBalloons={showBomBalloons} showDimensions={showDimensions}
            />
          </div>
        )}
        {(blueprintMode === 'panel' || blueprintMode === 'both') && (
          <div style={{ width: `${previewZoom}%`, maxWidth: `${14 * previewZoom}px` }} className="shadow-2xl border border-slate-600 bg-white">
            <IramPanelBlueprintSvg
              svgRef={panelSvgRef}
              geo={geo} wires={wires} ductStats={ductStats}
              panelLayout={panelLayout} netlist={netlist} simResult={simResult}
              meta={panelMeta} brand={panelConfig.brand} showDimensions={showDimensions}
              showWires={showPanelWires} showBomBalloons={showBomBalloons}
            />
          </div>
        )}
      </div>

      {/* Montaje fuera de pantalla de todas las láminas de esquema restantes + tablero para exportación multi-hoja */}
      <div style={{ position: 'fixed', left: '-12000px', top: 0, width: '1680px', opacity: 0, pointerEvents: 'none' }}>
        {sheetBundles.map((b, i) => {
          if (i === activeBundleIndex && blueprintMode !== 'panel') return null;
          const sMeta: IramSheetMetadata = {
            ...meta,
            projectTitle: (meta.projectTitle || netlist.name || 'ESQUEMA ELÉCTRICO').toUpperCase(),
            subtitle: `HOJA ${i + 1}: ${b.sheet.name.toUpperCase()} (IRAM 2010 / IEC 60617)`,
            drawingNumber: `${meta.drawingNumber}-E${i + 1}`,
            scale: 'S/E',
            sheetLabel: `${i + 1} / ${totalLegajoSheets}`,
          };
          return (
            <IramSchematicBlueprintSvg
              key={`off-${b.sheet.id}`}
              svgRef={sheetSvgRefs[i]}
              netlist={b.netlist} simResult={simResult} panelLayout={panelLayout}
              meta={sMeta} brand={panelConfig.brand} showWireLabels={showWireLabels}
              showBomBalloons={showBomBalloons} showDimensions={showDimensions}
            />
          );
        })}
        {blueprintMode === 'schematic' && (
          <IramPanelBlueprintSvg
            svgRef={panelSvgRef}
            geo={geo} wires={wires} ductStats={ductStats}
            panelLayout={panelLayout} netlist={netlist} simResult={simResult}
            meta={{ ...panelMeta, sheetLabel: `${totalLegajoSheets} / ${totalLegajoSheets}` }} brand={panelConfig.brand}
            showDimensions={showDimensions} showWires={showPanelWires} showBomBalloons={showBomBalloons}
          />
        )}
      </div>
    </div>
  );
};
