import React, { useMemo } from 'react';
import { Cable, ClipboardList, Cpu, Download, RefreshCw } from 'lucide-react';
import { getSymbolById } from '@cad/symbol-assets';
import { computeConductorSizing } from '@cad/simulation-engine';
import { useCadStore } from '../store/useCadStore';
import { getBrandProfile, getBrandSeriesModel } from '../panel/brandCatalog';
import { downloadCsvFile } from '../utils/csvExporter';
import { showToast } from '../utils/toastBus';

const WIRE_COLOR_NAME: Record<string, { label: string; badge: string }> = {
  L1: { label: 'Marrón / Rojo (L1)', badge: 'bg-red-600 text-white' },
  L2: { label: 'Negro / Ámbar (L2)', badge: 'bg-amber-600 text-white' },
  L3: { label: 'Gris / Violeta (L3)', badge: 'bg-purple-600 text-white' },
  N: { label: 'Azul Claro (N)', badge: 'bg-sky-600 text-white' },
  PE: { label: 'Verde-Amarillo (PE)', badge: 'bg-emerald-600 text-white' },
  FLOATING: { label: 'Azul Oscuro / Marrón', badge: 'bg-slate-600 text-white' },
};

export const TerminalsAndBomView: React.FC = () => {
  const { netlist, simResult, panelConfig, panelLayout, recalculatePanelLayout } = useCadStore();
  const brandProf = getBrandProfile(panelConfig.brand);
  const nodeMap = useMemo(() => new Map(netlist.nodes.map((n) => [n.id, n])), [netlist.nodes]);

  const terminalPlan = useMemo(() => {
    const x1: { num: string; source: string; target: string; section: string }[] = [];
    const x2: { num: string; source: string; target: string; section: string }[] = [];
    let idx1 = 1;
    let idx2 = 1;
    netlist.wires.forEach((w) => {
      const nFrom = nodeMap.get(w.fromNode);
      const nTo = nodeMap.get(w.toNode);
      const { isPower, sectionMm2 } = computeConductorSizing(w, nodeMap, netlist.nodes);
      const fromLabel = `${nFrom?.tag || w.fromNode}:${w.fromPin}`;
      const toLabel = `${nTo?.tag || w.toNode}:${w.toPin}`;
      const isMotorEnd = (c?: typeof nFrom) => Boolean(c?.category.startsWith('motor_') && c.category !== 'motor_breaker_qm');
      if (isPower && (isMotorEnd(nTo) || isMotorEnd(nFrom))) {
        x1.push({ num: `X1:${idx1++}`, source: fromLabel, target: toLabel, section: `${sectionMm2} mm²` });
      } else if (!isPower && ((nTo?.mountType === 'panel_door') !== (nFrom?.mountType === 'panel_door'))) {
        x2.push({ num: `X2:${idx2++}`, source: fromLabel, target: toLabel, section: `${sectionMm2} mm²` });
      }
    });
    if (x1.length === 0) {
      x1.push(
        { num: 'X1:1 (U1)', source: 'F1:2', target: 'M1:U1', section: '2.5 mm²' },
        { num: 'X1:2 (V1)', source: 'F1:4', target: 'M1:V1', section: '2.5 mm²' },
        { num: 'X1:3 (W1)', source: 'F1:6', target: 'M1:W1', section: '2.5 mm²' },
        { num: 'X1:PE', source: 'PE:Barra', target: 'M1:PE', section: '2.5 mm²' }
      );
    }
    return { x1, x2 };
  }, [netlist.wires, nodeMap, netlist.nodes]);

  const wireRows = useMemo(() => netlist.wires.map((w, idx) => {
    const nFrom = nodeMap.get(w.fromNode);
    const nTo = nodeMap.get(w.toNode);
    const { isPower, sectionMm2 } = computeConductorSizing(w, nodeMap, netlist.nodes);
    const pot = simResult.wirePotentials[idx] || 'FLOATING';
    const colorInfo = WIRE_COLOR_NAME[pot] || WIRE_COLOR_NAME.FLOATING;
    return {
      wireCode: isPower ? `W-P${String(idx + 1).padStart(2, '0')}` : `W-C${String(idx + 1).padStart(2, '0')}`,
      origin: `${nFrom?.tag || w.fromNode}:${w.fromPin}`,
      dest: `${nTo?.tag || w.toNode}:${w.toPin}`,
      potential: pot,
      colorLabel: colorInfo.label,
      colorBadge: colorInfo.badge,
      sectionMm2,
    };
  }), [netlist.wires, nodeMap, netlist.nodes, simResult.wirePotentials]);

  const bomRows = useMemo(() => {
    const grouped = new Map<string, { tag: string; name: string; model: string; mounting: string; widthMm: number; powerW: number; count: number }>();
    for (const n of netlist.nodes) {
      if (n.category.startsWith('power_source_')) continue;
      const physTag = n.linkedTag || n.tag;
      const sym = getSymbolById(n.symbolId || n.category);
      const rawSeries = getBrandSeriesModel(brandProf.id, n.category, n.ratedCurrentA);
      const model = n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm'
        ? (brandProf.id === 'weg' ? 'WEG W22 IE3' : brandProf.id === 'siemens' ? 'Siemens 1LE1 IE3' : 'Motor Trif. IE3')
        : rawSeries === brandProf.shortName ? `${brandProf.shortName} IEC` : `${brandProf.shortName} ${rawSeries}`;
      const mType =
        n.mountType || sym?.mountType ||
        (n.category.startsWith('motor_') && n.category !== 'motor_breaker_qm' || n.category === 'limit_switch'
          ? 'field_external'
          : n.category === 'pilot_light' || n.category.startsWith('pushbutton') || n.category === 'emergency_stop' || n.category === 'selector_switch' || n.category === 'panel_meter'
            ? 'panel_door'
            : 'din_rail');
      const existing = grouped.get(physTag);
      if (existing) existing.count += 1;
      else grouped.set(physTag, {
        tag: physTag, name: sym?.name || n.category, model,
        mounting: mType === 'din_rail' ? 'Riel DIN 35mm' : mType === 'coupled_to_parent' ? 'Acoplado Contactor / DIN' : mType === 'panel_door' ? 'Frente Puerta' : 'Campo / Externo',
        widthMm: n.dinWidthMm || 45, powerW: n.powerLossW || 2, count: 1,
      });
    }
    return Array.from(grouped.values());
  }, [netlist.nodes, brandProf]);

  const handleExportCsv = () => {
    const lines = ['Cable,Origen,Destino,Potencial,Seccion_mm2', ...wireRows.map((r) => `${r.wireCode},${r.origin},${r.dest},${r.potential},${r.sectionMm2}`)];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${(netlist.name || 'proyecto').replace(/\s+/g, '_')}_cableado_bom.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col flex-1 h-full overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4 bg-slate-950 text-slate-100 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-base font-bold text-amber-400 flex items-center gap-2">
            <Cable className="w-5 h-5" /> Plan de Borneras (X1 / X2), Tabla de Cableado e Ingeniería BOM
          </h2>
          <p className="text-xs text-slate-400">
            Generación automática desde esquema ({netlist.nodes.length} símbolos, {netlist.wires.length} conductores, {(panelLayout.totalHeatDissipationW || 0).toFixed(1)} W disipación)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={recalculatePanelLayout} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow">
            <RefreshCw className="w-3.5 h-3.5" /> Auto-Distribuir Tablero Ahora
          </button>
          <button onClick={handleExportCsv} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">
            <Download className="w-3.5 h-3.5" /> Exportar Planilla (.CSV)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          { title: 'Regleta Borneras X1 (Potencia a Motor / Campo)', list: terminalPlan.x1, color: 'amber' },
          { title: 'Regleta Borneras X2 (Comando / Frente Tablero)', list: terminalPlan.x2, color: 'sky' },
        ].map((strip) => (
          <div key={strip.title} className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="text-xs font-bold uppercase text-amber-300 flex items-center justify-between">
              <span>{strip.title}</span>
              <span className="text-[10px] font-mono bg-slate-800 px-2 py-0.5 rounded">{strip.list.length} Bornes DIN</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {strip.list.map((b) => (
                <div key={b.num} className="w-28 bg-slate-800 border-2 border-slate-600 rounded p-1.5 text-center font-mono text-[10px] shadow">
                  <div className="text-slate-400 truncate">↑ {b.source}</div>
                  <div className={`my-1 py-0.5 ${strip.color === 'amber' ? 'bg-amber-500' : 'bg-sky-400'} text-slate-950 font-black rounded`}>{b.num}</div>
                  <div className="text-emerald-400 truncate">↓ {b.target}</div>
                  <div className="text-[9px] text-slate-400 mt-0.5">{b.section}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase text-emerald-400 flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4" /> Tabla de Conductores Punto a Punto ({wireRows.length} Cables)
          </h3>
          <button
            type="button"
            onClick={() => {
              downloadCsvFile(
                'conductores-tablero.csv',
                ['Código', 'Origen', 'Destino', 'Potencial', 'Color Normativo IEC', 'Sección (mm²)'],
                wireRows.map((r) => [r.wireCode, r.origin, r.dest, r.potential, r.colorLabel, r.sectionMm2])
              );
              showToast(`Conductores CSV exportado (${wireRows.length} filas)`, 'success');
            }}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-[11px] font-bold flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> Exportar CSV
          </button>
        </div>
        {/* Vista móvil sin scroll horizontal */}
        <div className="sm:hidden space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
          {wireRows.map((r) => (
            <div key={r.wireCode} className="p-2 rounded bg-slate-800/70 border border-slate-700/80 font-mono text-[11px] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-amber-300">{r.wireCode}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${r.colorBadge}`}>{r.potential}</span>
                </div>
                <div className="text-slate-200 truncate">{r.origin} → {r.dest}</div>
              </div>
              <div className="text-right shrink-0 text-[10px]">
                <div className="text-emerald-400 font-bold">{r.sectionMm2} mm²</div>
                <div className="text-slate-400 truncate max-w-[90px]">{r.colorLabel}</div>
              </div>
            </div>
          ))}
        </div>
        {/* Vista tabla desktop */}
        <div className="hidden sm:block overflow-x-auto max-h-56">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-[10px] uppercase">
                <th className="py-1 px-2">Código</th><th className="py-1 px-2">Origen (Tag:Borne)</th><th className="py-1 px-2">Destino (Tag:Borne)</th><th className="py-1 px-2">Potencial</th><th className="py-1 px-2">Color Normativo IEC</th><th className="py-1 px-2">Sección</th>
              </tr>
            </thead>
            <tbody>
              {wireRows.map((r) => (
                <tr key={r.wireCode} className="border-b border-slate-800/80 hover:bg-slate-800/50">
                  <td className="py-1 px-2 font-bold text-amber-300">{r.wireCode}</td>
                  <td className="py-1 px-2 text-slate-200">{r.origin}</td>
                  <td className="py-1 px-2 text-slate-200">{r.dest}</td>
                  <td className="py-1 px-2"><span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${r.colorBadge}`}>{r.potential}</span></td>
                  <td className="py-1 px-2 text-slate-300">{r.colorLabel}</td>
                  <td className="py-1 px-2 text-emerald-400">{r.sectionMm2} mm²</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase text-sky-400 flex items-center gap-1.5">
            <Cpu className="w-4 h-4" /> Lista de Materiales del Tablero (BOM Industrial - {bomRows.length} Ítems)
          </h3>
          <button
            type="button"
            onClick={() => {
              downloadCsvFile(
                'bom-tablero.csv',
                ['Tag IEC', 'Denominación Técnica', 'Marca / Serie', 'Montaje', 'Ancho (mm)', 'Disipación (W)'],
                bomRows.map((b) => [b.tag, b.name, b.model, b.mounting, b.widthMm, b.powerW])
              );
              showToast(`BOM CSV exportado (${bomRows.length} ítems)`, 'success');
            }}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-[11px] font-bold flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> Exportar CSV
          </button>
        </div>
        {/* Vista móvil en tarjetas limpias */}
        <div className="sm:hidden space-y-1.5">
          {bomRows.map((b) => (
            <div key={b.tag} className="p-2 rounded bg-slate-800/70 border border-slate-700/80 text-[11px] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-emerald-400">{b.tag}</span>
                  <span className="text-sky-300 font-mono truncate">{b.model}</span>
                </div>
                <div className="text-slate-200 truncate">{b.name}</div>
              </div>
              <div className="text-right font-mono text-[10px] shrink-0">
                <div className="text-slate-300">{b.mounting}</div>
                <div className="text-amber-300">{b.widthMm}mm · {b.powerW}W</div>
              </div>
            </div>
          ))}
        </div>
        {/* Vista tabla desktop */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-[10px] uppercase">
                <th className="py-1 px-2">Tag IEC</th><th className="py-1 px-2">Denominación Técnica</th><th className="py-1 px-2">Marca / Serie</th><th className="py-1 px-2">Montaje</th><th className="py-1 px-2">Ancho</th><th className="py-1 px-2">Disipación</th>
              </tr>
            </thead>
            <tbody>
              {bomRows.map((b) => (
                <tr key={b.tag} className="border-b border-slate-800/80 hover:bg-slate-800/50">
                  <td className="py-1 px-2 font-bold text-emerald-400">{b.tag}</td>
                  <td className="py-1 px-2 font-sans text-slate-200">{b.name}</td>
                  <td className="py-1 px-2 text-sky-300">{b.model}</td>
                  <td className="py-1 px-2 text-slate-300">{b.mounting}</td>
                  <td className="py-1 px-2 text-slate-300">{b.widthMm} mm</td>
                  <td className="py-1 px-2 text-amber-300">{b.powerW} W</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
