import React from 'react';
import type { Component, Netlist, PanelLayout, SwitchgearBrand } from '@cad/shared-schemas';
import { getDefaultSymbolForCategory, getSymbolById } from '@cad/symbol-assets';
import type { SimulationResult } from '@cad/simulation-engine';
import { IecPowerSvg } from '../components/IecPowerSvg';
import { IecControlSvg } from '../components/IecControlSvg';
import { computeSchematicWireRoutes, pointsToSvgPath } from '../schematic/schematicWireRouter';
import { computeCrossReferences } from '../schematic/crossReferences';
import {
  buildIramMaterialsTable,
  buildIramTerminalAndWireSummary,
  isControlEndpoint,
  resolveWireColorStroke,
  type IramMaterialRow,
  type IramSheetMetadata,
} from './iramBlueprintData';
import { IramDimension, IramSheetFrameA3 } from './IramSheetFrameA3';

export interface IramSchematicBlueprintSvgProps {
  netlist: Netlist;
  simResult: SimulationResult;
  panelLayout: PanelLayout;
  meta: IramSheetMetadata;
  brand?: SwitchgearBrand;
  showWireLabels: boolean;
  showBomBalloons: boolean;
  showDimensions: boolean;
  svgRef?: React.RefObject<SVGSVGElement>;
}

const POWER_CATS = new Set([
  'power_source_ac', 'power_source_dc', 'power_supply_dc', 'control_transformer',
  'fuse_holder', 'motor_breaker_qm', 'breaker', 'mcb_1p', 'mcb_2p', 'mcb_3p', 'mcb_4p',
  'rcd_2p', 'rcd_4p', 'motor_3ph', 'motor_3ph_ind', 'motor_3ph_dahlander',
  'motor_1ph', 'motor_dc', 'motor_dc_shunt', 'motor_dc_series',
]);

function pinWorldPos(comp: Component, pinId: string): { x: number; y: number } {
  const sym = (comp.symbolId ? getSymbolById(comp.symbolId) : undefined) || getDefaultSymbolForCategory(comp.category);
  const w = sym.widthPx || 80;
  const h = sym.heightPx || 80;
  const pin = sym.pins.find((p) => p.id === pinId) || comp.pins?.find((p) => p.id === pinId);
  const lx = pin ? pin.x : w / 2;
  const ly = pin ? pin.y : h / 2;
  const cx = w / 2;
  const cy = h / 2;
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const rx = (lx - cx) * Math.cos(rad) - (ly - cy) * Math.sin(rad) + cx;
  const ry = (lx - cx) * Math.sin(rad) + (ly - cy) * Math.cos(rad) + cy;
  return { x: (comp.x || 0) + rx, y: (comp.y || 0) + ry };
}

function buildOrthogonalPath(sx: number, sy: number, tx: number, ty: number, bendX = 0, bendY = 0) {
  const baseMidX = Math.round(((sx + tx) / 2) / 10) * 10;
  const baseMidY = Math.round(((sy + ty) / 2) / 10) * 10;
  const midX = Math.round((baseMidX + bendX) / 10) * 10;
  const midY = Math.round((baseMidY + bendY) / 10) * 10;
  const alignedX = Math.abs(sx - tx) < 3;
  if (alignedX && bendX === 0 && bendY === 0) {
    return { d: `M ${sx} ${sy} L ${tx} ${ty}`, lx: sx, ly: (sy + ty) / 2 };
  }
  if (bendX === 0) {
    return { d: `M ${sx} ${sy} L ${sx} ${midY} L ${tx} ${midY} L ${tx} ${ty}`, lx: (sx + tx) / 2, ly: midY };
  }
  const yStub = Math.round((sy + (ty >= sy ? 10 : -10)) / 10) * 10;
  const yBot = alignedX && bendY === 0 ? Math.round((ty + (ty >= sy ? -10 : 10)) / 10) * 10 : midY;
  return { d: `M ${sx} ${sy} L ${sx} ${yStub} L ${midX} ${yStub} L ${midX} ${yBot} L ${tx} ${yBot} L ${tx} ${ty}`, lx: midX, ly: (yStub + yBot) / 2 };
}

function buildTagItemLookup(materials: IramMaterialRow[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of materials) {
    for (const part of row.tags.split(',')) {
      const t = part.trim();
      if (t) map.set(t, row.item);
    }
  }
  return map;
}

export const IramSchematicBlueprintSvg: React.FC<IramSchematicBlueprintSvgProps> = ({
  netlist, simResult, panelLayout, meta, brand, showWireLabels, showBomBalloons, showDimensions, svgRef,
}) => {
  const materials = buildIramMaterialsTable(netlist, panelLayout, 'direct_230v', brand);
  const summary = buildIramTerminalAndWireSummary(netlist, simResult.wirePotentials);
  const itemByTag = buildTagItemLookup(materials);
  const nodeMap = new Map(netlist.nodes.map((n) => [n.id, n]));

  // Calcular bounding box del esquema completo para escalarlo dentro del área A3 útil (x=125..915, y=105..945)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of netlist.nodes) {
    const sym = (n.symbolId ? getSymbolById(n.symbolId) : undefined) || getDefaultSymbolForCategory(n.category);
    const nx = n.x ?? 120;
    const ny = n.y ?? 80;
    const nw = sym.widthPx || 80;
    const nh = sym.heightPx || 80;
    minX = Math.min(minX, nx - 45);
    minY = Math.min(minY, ny - 18);
    maxX = Math.max(maxX, nx + nw + 40);
    maxY = Math.max(maxY, ny + nh + 24);
  }
  if (!Number.isFinite(minX)) {
    minX = 0; minY = 0; maxX = 800; maxY = 560;
  }

  const areaX = 124, areaY = 112, areaW = 796, areaH = 824;
  const contentW = Math.max(240, maxX - minX);
  const contentH = Math.max(200, maxY - minY);
  const scale = Math.min(areaW / contentW, areaH / contentH, 1.38);
  const drawW = contentW * scale;
  const drawH = contentH * scale;
  const originX = areaX + (areaW - drawW) / 2 - minX * scale;
  const originY = areaY + Math.min(48, (areaH - drawH) / 2) - minY * scale;

  // Divisor funcional Potencia vs Comando
  const powerNodes = netlist.nodes.filter((n) => (n.x || 0) < (minX + maxX) / 2 && (POWER_CATS.has(n.category) || n.category === 'contactor' || n.category === 'thermal_relay'));
  const maxPowerX = powerNodes.length > 0 ? Math.max(...powerNodes.map((n) => (n.x || 0) + 95)) : (minX + maxX) * 0.42;
  const splitSheetX = Math.max(areaX + 180, Math.min(areaX + areaW - 220, originX + maxPowerX * scale));

  // Conteo de grados por borne para puntos de derivación (empalmes T) y Referencias Cruzadas
  const routedWires = computeSchematicWireRoutes(netlist.nodes, netlist.wires, simResult.wirePotentials);
  const crossRefMap = computeCrossReferences(netlist);
  const pinDegree = new Map<string, number>();
  for (const w of netlist.wires) {
    pinDegree.set(`${w.fromNode}:${w.fromPin}`, (pinDegree.get(`${w.fromNode}:${w.fromPin}`) || 0) + 1);
    pinDegree.set(`${w.toNode}:${w.toPin}`, (pinDegree.get(`${w.toNode}:${w.toPin}`) || 0) + 1);
  }

  const rightAppendix = (
    <g>
      {/* Tablas de Conductores y Borneras (x=940..1640, y=680..948) */}
      <rect x={940} y={678} width={410} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1} />
      <text x={1145} y={691} textAnchor="middle" fontSize={8.5} fontWeight="bold" fill="#0f172a">
        LISTA DE CONDUCTORES NORMALIZADOS ({summary.wires.length})
      </text>
      <rect x={940} y={698} width={410} height={250} fill="#ffffff" stroke="#0f172a" strokeWidth={0.9} />
      <rect x={940} y={698} width={410} height={15} fill="#f1f5f9" stroke="#64748b" strokeWidth={0.6} />
      <text x={946} y={709} fontSize={7} fontWeight="bold" fill="#0f172a">CÓD.</text>
      <text x={990} y={709} fontSize={7} fontWeight="bold" fill="#0f172a">DESDE</text>
      <text x={1082} y={709} fontSize={7} fontWeight="bold" fill="#0f172a">HASTA</text>
      <text x={1188} y={709} fontSize={7} fontWeight="bold" fill="#0f172a">SECC.</text>
      <text x={1235} y={709} fontSize={7} fontWeight="bold" fill="#0f172a">COLOR / POTENCIAL</text>
      {summary.wires.slice(0, 15).map((wr, i) => {
        const y = 724 + i * 14.8;
        return (
          <g key={`${wr.code}-${i}`}>
            <line x1={940} y1={y + 3.5} x2={1350} y2={y + 3.5} stroke="#e2e8f0" strokeWidth={0.5} />
            <text x={946} y={y} fontSize={6.9} fontWeight="bold" fill={wr.isPower ? '#7c2d12' : '#b91c1c'}>{wr.code}</text>
            <text x={990} y={y} fontSize={6.9} fill="#0f172a">{wr.from}</text>
            <text x={1082} y={y} fontSize={6.9} fill="#0f172a">{wr.to}</text>
            <text x={1188} y={y} fontSize={6.9} fontWeight="bold" fill="#0369a1">{wr.sectionMm2}mm²</text>
            <text x={1235} y={y} fontSize={6.8} fill="#334155">{wr.colorCode}</text>
          </g>
        );
      })}

      {/* Planilla de Borneras X1 y X2 */}
      <rect x={1350} y={678} width={290} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1} />
      <text x={1495} y={691} textAnchor="middle" fontSize={8.5} fontWeight="bold" fill="#0f172a">
        BORNERAS X1 (FUERZA) / X2 (PUERTA)
      </text>
      <rect x={1350} y={698} width={290} height={250} fill="#ffffff" stroke="#0f172a" strokeWidth={0.9} />
      {[...summary.x1, ...summary.x2].slice(0, 16).map((t, i) => {
        const y = 714 + i * 14.5;
        return (
          <g key={`${t.num}-${i}`}>
            <line x1={1350} y1={y + 3.5} x2={1640} y2={y + 3.5} stroke="#e2e8f0" strokeWidth={0.5} />
            <text x={1356} y={y} fontSize={7} fontWeight="bold" fill={t.num.startsWith('X1') ? '#b91c1c' : '#0369a1'}>{t.num}</text>
            <text x={1398} y={y} fontSize={6.9} fill="#0f172a">{t.source} → {t.target}</text>
            <text x={1634} y={y} textAnchor="end" fontSize={6.9} fontWeight="bold" fill="#475569">{t.section}</text>
          </g>
        );
      })}
    </g>
  );

  return (
    <IramSheetFrameA3 meta={meta} materials={materials} svgRef={svgRef} rightAppendix={rightAppendix}>
      {/* BANDAS SUPERIORES FUNCIONALES (IRAM 2010 / IEC 60617) */}
      <rect x={108} y={48} width={splitSheetX - 114} height={24} fill="#fef2f2" stroke="#b91c1c" strokeWidth={0.9} />
      <text x={(108 + splitSheetX - 6) / 2} y={63} textAnchor="middle" fontSize={8.4} fontWeight="bold" fill="#991b1b">
        {splitSheetX - 114 < 245 ? 'POTENCIA (3~ 400V)' : 'CIRCUITO DE POTENCIA (3~ 380/220V)'}
      </text>

      <rect x={splitSheetX + 4} y={48} width={926 - splitSheetX} height={24} fill="#eff6ff" stroke="#0369a1" strokeWidth={0.9} />
      <text x={(splitSheetX + 930) / 2} y={63} textAnchor="middle" fontSize={8.6} fontWeight="bold" fill="#075985">
        {926 - splitSheetX < 310 ? 'CIRCUITO DE COMANDO' : 'CIRCUITO DE COMANDO, PROTECCIÓN Y SEÑALIZACIÓN'}
      </text>

      {/* Divisor vertical de trazo y punto entre Potencia y Mando (IRAM 4502) */}
      <line x1={splitSheetX} y1={48} x2={splitSheetX} y2={955} stroke="#64748b" strokeWidth={0.8} strokeDasharray="12 4 2 4" />

      {/* Numeración de columnas de referencia cruzada C1..C8 */}
      {[1, 2, 3, 4, 5, 6, 7, 8].map((col, idx) => {
        const cw = 820 / 8;
        const cx = 110 + idx * cw + cw / 2;
        return (
          <g key={col}>
            <rect x={110 + idx * cw} y={76} width={cw} height={16} fill="#f8fafc" stroke="#94a3b8" strokeWidth={0.6} />
            <text x={cx} y={87} textAnchor="middle" fontSize={7.8} fontWeight="bold" fill="#475569">COL. C{col}</text>
          </g>
        );
      })}

      {/* COTAS DE ENCUADRE DEL ESQUEMA (opc. IRAM 4513) */}
      {showDimensions && (
        <g>
          <IramDimension x1={112} y1={942} x2={splitSheetX} y2={942} offset={12} orientation="horizontal" label="ZONA FUERZA" color="#991b1b" />
          <IramDimension x1={splitSheetX} y1={942} x2={928} y2={942} offset={12} orientation="horizontal" label="ZONA COMANDO" color="#075985" />
        </g>
      )}

      {/* ================================================================= */}
      {/* ESQUEMA VECTORIAL COMPLETO (NODOS IEC 60617 + CONDUCTORES)        */}
      {/* ================================================================= */}
      <g transform={`translate(${originX}, ${originY}) scale(${scale})`} style={{ color: '#0f172a' }}>
        {/* Conductores Ortogonales (Ruteo Inteligente) */}
        {netlist.wires.map((w, idx) => {
          const fromN = nodeMap.get(w.fromNode);
          const toN = nodeMap.get(w.toNode);
          if (!fromN || !toN) return null;
          const p1 = pinWorldPos(fromN, w.fromPin);
          const p2 = pinWorldPos(toN, w.toPin);
          const isCtrl = isControlEndpoint(fromN, w.fromPin) || isControlEndpoint(toN, w.toPin);
          const pot = simResult.wirePotentials[idx];
          const strokeCol = resolveWireColorStroke(w, pot, isCtrl);
          const isPe = pot === 'PE' || w.fromPin === 'PE' || w.toPin === 'PE';
          const r = routedWires[idx];
          const d = r && r.points.length >= 2 ? pointsToSvgPath(r.points) : buildOrthogonalPath(p1.x, p1.y, p2.x, p2.y, w.bendX || 0, w.bendY || 0).d;
          const midPt = r && r.points.length >= 2 ? r.points[Math.floor(r.points.length / 2)] : { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
          const prevPt = r && r.points.length >= 2 ? r.points[Math.max(0, Math.floor(r.points.length / 2) - 1)] : p1;
          const lx = Math.round((midPt.x + prevPt.x) / 2);
          const ly = Math.round((midPt.y + prevPt.y) / 2);
          const wRow = summary.wires[idx];

          return (
            <g key={`wire-${idx}`}>
              <path
                d={d}
                fill="none"
                stroke={strokeCol}
                strokeWidth={isCtrl ? 1.15 : 1.75}
                strokeDasharray={isPe ? '6 3 1.5 3' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {(r?.junctionPoints || []).map((jp, ji) => (
                <circle key={`jp-${ji}`} cx={jp.x} cy={jp.y} r={2.6} fill="#0f172a" />
              ))}
              {(pinDegree.get(`${w.fromNode}:${w.fromPin}`) || 0) >= 2 && (
                <circle cx={p1.x} cy={p1.y} r={2.6} fill="#0f172a" />
              )}
              {(pinDegree.get(`${w.toNode}:${w.toPin}`) || 0) >= 2 && (
                <circle cx={p2.x} cy={p2.y} r={2.6} fill="#0f172a" />
              )}
              {showWireLabels && wRow && idx % 2 === 0 && (
                <g transform={`translate(${lx}, ${ly})`}>
                  <rect x={-16} y={-5} width={32} height={9} rx={1.5} fill="#ffffff" stroke="#cbd5e1" strokeWidth={0.4} opacity={0.9} />
                  <text x={0} y={1.8} textAnchor="middle" fontSize={5.5} fontWeight="bold" fill={strokeCol}>{wRow.code}</text>
                </g>
              )}
            </g>
          );
        })}

        {/* Símbolos Normativos IEC 60617 + Tags + Referencias Cruzadas + Globos BOM */}
        {netlist.nodes.map((comp) => {
          const sym = (comp.symbolId ? getSymbolById(comp.symbolId) : undefined) || getDefaultSymbolForCategory(comp.category);
          const w = sym.widthPx || 80;
          const h = sym.heightPx || 80;
          const x = comp.x || 0;
          const y = comp.y || 0;
          const isPowerSymbol =
            POWER_CATS.has(comp.category) ||
            (comp.category === 'thermal_relay' && comp.symbolId !== 'thermal-contact-nc' && comp.symbolId !== 'thermal-contact-no') ||
            (comp.category === 'contactor' && comp.symbolId !== 'coil-a1-a2' && comp.dinWidthMm > 0 && !comp.linkedTag);
          const isNc =
            comp.category === 'pushbutton_nc' || comp.category === 'emergency_stop' ||
            comp.symbolId === 'aux-contact-nc' || comp.symbolId === 'timer-contact-nc' ||
            comp.symbolId === 'thermal-contact-nc' || comp.state['type'] === 'NC';
          const isSupply = comp.category === 'power_source_ac';
          const crossRefs = (crossRefMap.get(comp.id) || []).map((e) => e.summary);
          const itemNo = itemByTag.get(comp.linkedTag || comp.tag);

          return (
            <g key={comp.id} transform={`translate(${x}, ${y})`}>
              <g transform={comp.rotation ? `rotate(${comp.rotation} ${w / 2} ${h / 2})` : undefined}>
                {isPowerSymbol ? (
                  <IecPowerSvg comp={comp} closed={isNc} tripped={false} paperWhite={true} />
                ) : (
                  <IecControlSvg comp={comp} closed={isNc} energized={false} paperWhite={true} />
                )}
              </g>

              {/* Numeración normativa y punto negro de conexión en cada borne */}
              {!isSupply && (sym.pins || []).map((pin) => (
                <g key={pin.id}>
                  <circle cx={pin.x} cy={pin.y} r={2.0} fill="#0f172a" />
                  <text
                    x={pin.x + 3.5}
                    y={pin.y <= 10 ? pin.y + 8 : pin.y >= h - 10 ? pin.y - 3 : pin.y + 2}
                    fontSize={7}
                    fontWeight="bold"
                    fill="#334155"
                  >
                    {pin.id}
                  </text>
                </g>
              ))}

              {/* Tag IEC y Referencias Cruzadas */}
              {!isSupply && (
                <g transform={`translate(-4, ${h / 2})`}>
                  <text x={0} y={-2} textAnchor="end" fontSize={9.5} fontWeight="bold" fill="#0f172a">{comp.tag}</text>
                  {crossRefs.length > 0 && (
                    <text x={0} y={9} textAnchor="end" fontSize={6.5} fill="#475569">{crossRefs.join(' | ')}</text>
                  )}
                  {showBomBalloons && itemNo && (
                    <g transform="translate(-32, -8)">
                      <circle cx={0} cy={0} r={6} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.8} />
                      <text x={0} y={2.2} textAnchor="middle" fontSize={6.5} fontWeight="bold" fill="#b91c1c">{itemNo}</text>
                    </g>
                  )}
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* BLOQUE INFERIOR DE NOTAS TÉCNICAS DE ESQUEMA (x=112..928, y=972..1136) */}
      <g id="iram-schematic-notes">
        <rect x={112} y={972} width={816} height={164} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.1} />
        <rect x={112} y={972} width={816} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.1} />
        <text x={520} y={986} textAnchor="middle" fontSize={8.8} fontWeight="bold" fill="#0f172a">
          NOTAS TÉCNICAS DEL ESQUEMA MULTIFILAR — IRAM 2010 / IEC 60617 / AEA 90364
        </text>
        {[
          '1. REPRESENTACIÓN NORMATIVA: Esquema funcional desarrollado en estado desenergizado y reposo mecánico según IRAM 2010 e IEC 60617.',
          '2. REFERENCIAS CRUZADAS: Bajo cada bobina (A1-A2) se listan sus contactos de fuerza y auxiliares con coordenada de columna C1..C8.',
          '3. PROTECCIONES: Coordinación Tipo 1/2 entre guardamotor/interruptor cabecera y relé térmico bimetálico (95-96 en serie al mando).',
          `4. DIMENSIONAMIENTO DE CONDUCTORES: ${summary.totalPowerLengthLabel}.`,
          '5. SECCIÓN MÍNIMA NORMATIVA: Potencia Cu ≥ 2.5 mm² (tensión de caída ΔU < 3%); Comando Cu 1.5 mm²; Señalización Cu 1.0 mm².',
          '6. GLOBOS DE APARAMENTA: Los círculos rojos numerados (1..N) vinculan cada aparato del plano con su Ítem en la Tabla IRAM 4508.',
        ].map((line, i) => (
          <text key={line} x={122} y={1008 + i * 20} fontSize={7.8} fill="#0f172a">{line}</text>
        ))}
      </g>
    </IramSheetFrameA3>
  );
};
