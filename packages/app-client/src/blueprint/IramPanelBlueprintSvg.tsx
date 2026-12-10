import React from 'react';
import type { Netlist, PanelLayout, SwitchgearBrand } from '@cad/shared-schemas';
import type { SimulationResult } from '@cad/simulation-engine';
import { TRAFO_SPECS, type PanelGeometry, type PlacedDevice } from '../panel/panelGeometry';
import type { RoutedWire } from '../panel/panelWireRouter';
import type { DuctFillStat } from '../panel/panelConductorScale';
import { PanelApparatusSvg } from '../components/PanelApparatusSvg';
import { PanelDoorSvg } from '../components/PanelDoorSvg';
import { PanelDoorWiring } from '../components/PanelDoorWiring';
import {
  buildIramMaterialsTable,
  buildIramTerminalAndWireSummary,
  type IramMaterialRow,
  type IramSheetMetadata,
} from './iramBlueprintData';
import { IramDimension, IramSheetFrameA3 } from './IramSheetFrameA3';

export interface IramPanelBlueprintSvgProps {
  geo: PanelGeometry;
  wires: RoutedWire[];
  ductStats: DuctFillStat[];
  panelLayout: PanelLayout;
  netlist: Netlist;
  simResult: SimulationResult;
  meta: IramSheetMetadata;
  brand?: SwitchgearBrand;
  showDimensions: boolean;
  showWires: boolean;
  showBomBalloons: boolean;
  svgRef?: React.RefObject<SVGSVGElement>;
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

export const IramPanelBlueprintSvg: React.FC<IramPanelBlueprintSvgProps> = ({
  geo, wires, ductStats, panelLayout, netlist, simResult,
  meta, brand = 'schneider', showDimensions, showWires, showBomBalloons, svgRef,
}) => {
  const materials = buildIramMaterialsTable(netlist, panelLayout, geo.duct, brand);
  const itemByTag = buildTagItemLookup(materials);
  const termSummary = buildIramTerminalAndWireSummary(netlist, simResult.wirePotentials);
  const { plate, door, doorMap } = geo;

  // Transformación Vista A (Placa Interior DIN): encuadrada en x=170..565, y=135..665
  const plateTargetW = 385;
  const plateTargetH = 515;
  const scaleP = Math.min(plateTargetW / plate.w, plateTargetH / plate.h);
  const drawPW = plate.w * scaleP;
  const drawPH = plate.h * scaleP;
  const plateX0 = 172 + (plateTargetW - drawPW) / 2;
  const plateY0 = 142 + (plateTargetH - drawPH) / 2;
  const pxX = (origX: number) => plateX0 + (origX - plate.x) * scaleP;
  const pxY = (origY: number) => plateY0 + (origY - plate.y) * scaleP;

  // Transformación Vista B (Puerta Frontal IP65): lee geo.door paramétrico sin valores fijos
  const doorTargetW = 232;
  const doorTargetH = 445;
  const scaleD = Math.min(doorTargetW / door.width, doorTargetH / door.height);
  const drawDW = door.width * scaleD;
  const drawDH = door.height * scaleD;
  const doorX0 = 656 + (doorTargetW - drawDW) / 2;
  const doorY0 = 142 + (doorTargetH - drawDH) / 2;
  const dxX = (origX: number) => doorX0 + (origX - door.x) * scaleD;
  const dxY = (origY: number) => doorY0 + (origY - door.y) * scaleD;

  // Cálculo físico real de longitudes/distancias para cotas IRAM 4513
  const railLengthMm = Math.round((geo.xInnerRight - geo.xInner) / geo.mmToPx);
  const railStepLabels: { y1: number; y2: number; mm: number }[] = [];
  const yPts = [plate.y, ...geo.rails.map((r) => r.y), plate.y + plate.h];
  for (let i = 0; i < yPts.length - 1; i++) {
    const mm = Math.round((yPts[i + 1] - yPts[i]) / geo.mmToPx);
    railStepLabels.push({ y1: pxY(yPts[i]), y2: pxY(yPts[i + 1]), mm });
  }

  // Ancho real catálogo/DIN por dispositivo montado
  const devWidthMmMap = new Map<string, number>();
  for (const r of panelLayout.dinRails) {
    for (const mc of r.mountedComponents) devWidthMmMap.set(mc.componentId, mc.widthMm || 45);
  }
  const nonTermDevices: PlacedDevice[] = geo.devices.filter((d) => !d.category.includes('terminal') && d.category !== 'thermal_relay');

  const rightAppendix = (
    <g>
      {/* Balance Térmico y Ocupación de Canaletas IEC 61439 (x=940..1640, y=690..948) */}
      <rect x={940} y={692} width={700} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1} />
      <text x={1290} y={705} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#0f172a">
        OCUPACIÓN DE CABLECANALES (IEC 60695) Y VERIFICACIÓN TÉRMICA (IEC 61439)
      </text>
      <rect x={940} y={712} width={410} height={150} fill="#ffffff" stroke="#0f172a" strokeWidth={0.9} />
      <rect x={1350} y={712} width={290} height={150} fill="#ffffff" stroke="#0f172a" strokeWidth={0.9} />

      <text x={950} y={726} fontSize={8} fontWeight="bold" fill="#0369a1">CANALETAS RANURADAS PVC (LÍMITE NORMATIVO &lt; 60%)</text>
      {ductStats.slice(0, 6).map((ds, i) => {
        const y = 742 + i * 19;
        return (
          <g key={ds.id}>
            <line x1={948} y1={y + 4} x2={1342} y2={y + 4} stroke="#e2e8f0" strokeWidth={0.6} />
            <text x={950} y={y} fontSize={7.8} fill="#0f172a">{ds.label} ({ds.widthMm}×60mm)</text>
            <text x={1195} y={y} fontSize={7.6} fill="#334155">{ds.wireCount} cond. ({ds.totalSectionMm2}mm²)</text>
            <text x={1340} y={y} textAnchor="end" fontSize={7.8} fontWeight="bold" fill={ds.status === 'over' ? '#dc2626' : '#15803d'}>
              {ds.fillPercent}% ({ds.status === 'ok' ? 'OK' : ds.status.toUpperCase()})
            </text>
          </g>
        );
      })}

      <text x={1360} y={726} fontSize={8} fontWeight="bold" fill="#b45309">VERIFICACIÓN TÉRMICA DEL ENVOLVENTE</text>
      {[
        `Envolvente: ${plate.cabWidthMm} × ${plate.cabHeightMm} × ${plate.cabDepthMm} mm`,
        `Disipación Aparamenta: ${panelLayout.totalHeatDissipationW} W`,
        `Temp. Ambiente Ref.: 35.0 °C (IEC 61439)`,
        `Temp. Interna Est.: ${panelLayout.estimatedInternalTempC} °C`,
        `Conductores Ruteados: ${wires.length} a escala real`,
        `Mando: ${geo.duct.controlSupply !== 'direct_230v' ? `Trafo ${TRAFO_SPECS[geo.duct.controlSupply].titleLabel}` : '230V~ Directo'}`,
      ].map((line, i) => (
        <text key={line} x={1360} y={743 + i * 19} fontSize={7.6} fill="#0f172a">{line}</text>
      ))}

      {/* Referencias de Colores IRAM / IEC 60228 / AEA 90364 */}
      <rect x={940} y={866} width={700} height={82} fill="#f8fafc" stroke="#0f172a" strokeWidth={0.9} />
      <text x={950} y={880} fontSize={8} fontWeight="bold" fill="#0f172a">CÓDIGO DE COLORES Y SECCIONES NORMALIZADAS (IRAM NM 247-3 / AEA 90364):</text>
      {[
        { c: '#7c2d12', l: 'L1 (R) Marrón — Fuerza' },
        { c: '#111827', l: 'L2 (S) Negro — Fuerza' },
        { c: '#475569', l: 'L3 (T) Gris — Fuerza' },
        { c: '#0284c7', l: 'N Neutro Celeste' },
        { c: '#16a34a', l: 'PE Tierra Verde-Amarillo' },
        { c: '#dc2626', l: 'Comando Rojo (1.5mm²)' },
      ].map((ref, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const rx = 950 + col * 228;
        const ry = 898 + row * 22;
        return (
          <g key={ref.l}>
            <line x1={rx} y1={ry} x2={rx + 24} y2={ry} stroke={ref.c} strokeWidth={3} strokeDasharray={ref.c === '#16a34a' ? '5 2' : undefined} />
            <text x={rx + 30} y={ry + 3} fontSize={7.6} fill="#0f172a">{ref.l}</text>
          </g>
        );
      })}
    </g>
  );

  return (
    <IramSheetFrameA3 meta={meta} materials={materials} svgRef={svgRef} rightAppendix={rightAppendix}>
      {/* TÍTULOS DE VISTAS CONSTRUCTIVAS */}
      <text x={plateX0 + drawPW / 2} y={64} textAnchor="middle" fontSize={10.5} fontWeight="bold" fill="#0f172a">
        VISTA A — DISPOSICIÓN DE APARAMENTA SOBRE PLACA Y RIELES DIN
      </text>
      <text x={plateX0 + drawPW / 2} y={78} textAnchor="middle" fontSize={8} fill="#475569">
        GABINETE {plate.cabWidthMm}×{plate.cabHeightMm}×{plate.cabDepthMm} mm · Rieles EN 60715 · Canaletas H:{geo.duct.hWidthMm}mm / V:{geo.duct.vWidthMm}mm
      </text>

      <text x={doorX0 + drawDW / 2} y={64} textAnchor="middle" fontSize={10.5} fontWeight="bold" fill="#0f172a">
        VISTA B — PUERTA FRONTAL IP65
      </text>
      <text x={doorX0 + drawDW / 2} y={78} textAnchor="middle" fontSize={8} fill="#475569">
        PLANO DE MECANIZADO Y CALADOS ({plate.cabWidthMm}×{plate.cabHeightMm} mm)
      </text>

      {/* ================================================================= */}
      {/* VISTA A: CONTORNO EXTERIOR GABINETE + EJES IRAM 4502              */}
      {/* ================================================================= */}
      <rect
        x={plateX0 - 7} y={plateY0 - 7} width={drawPW + 14} height={drawPH + 14}
        fill="#f8fafc" stroke="#0f172a" strokeWidth={1.3}
      />
      {/* Eje vertical central de simetría (trazo y punto fino IRAM 4502) */}
      <line
        x1={plateX0 + drawPW / 2} y1={plateY0 - 14} x2={plateX0 + drawPW / 2} y2={plateY0 + drawPH + 14}
        stroke="#64748b" strokeWidth={0.6} strokeDasharray="10 3 2 3"
      />

      <g transform={`translate(${plateX0 - plate.x * scaleP}, ${plateY0 - plate.y * scaleP}) scale(${scaleP})`}>
        {/* Placa galvanizada */}
        <rect x={plate.x} y={plate.y} width={plate.w} height={plate.h} fill="#f1f5f9" stroke="#334155" strokeWidth={1.8} />
        {[[plate.x + 8, plate.y + 8], [plate.x + plate.w - 8, plate.y + 8], [plate.x + 8, plate.y + plate.h - 8], [plate.x + plate.w - 8, plate.y + plate.h - 8]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3} fill="#ffffff" stroke="#0f172a" strokeWidth={0.9} />
        ))}

        {/* Regleta Acometida */}
        <rect x={geo.xInner + 2} y={plate.y - 2} width={118} height={11} rx={1} fill="#0f172a" />
        {geo.supplyPins.map((sp) => (
          <g key={sp.id}>
            <circle cx={sp.x} cy={sp.y} r={1.8} fill="#facc15" />
            <text x={sp.x} y={sp.y - 2.6} textAnchor="middle" fontSize={3.6} fontWeight="bold" fill="#0f172a">{sp.label}</text>
          </g>
        ))}

        {/* Cablecanales H y V */}
        {geo.hDucts.filter((d) => d.enabled).map((d) => (
          <rect key={`hd-${d.row}`} x={d.x1} y={d.y} width={d.x2 - d.x1} height={d.h} fill="#ffffff" stroke="#64748b" strokeWidth={0.7} strokeDasharray="4 2" />
        ))}
        {geo.vDucts.filter((d) => d.enabled).map((d) => (
          <rect key={`vd-${d.side}`} x={d.x} y={d.y1} width={d.w} height={d.y2 - d.y1} fill="#ffffff" stroke="#64748b" strokeWidth={0.7} strokeDasharray="4 2" />
        ))}

        {/* Rieles DIN */}
        {geo.rails.map((r) => (
          <g key={`r-${r.railId}`}>
            <rect x={geo.xInner - 4} y={r.y - 13} width={geo.xInnerRight - geo.xInner + 8} height={26} fill="#cbd5e1" stroke="#475569" strokeWidth={0.7} />
            <rect x={geo.xInner - 4} y={r.y - 2.5} width={geo.xInnerRight - geo.xInner + 8} height={5} fill="#e2e8f0" />
            <text x={geo.xInnerRight - 4} y={r.y - 16} textAnchor="end" fontSize={4.2} fontWeight="bold" fill="#1e293b">
              RD{r.railId}: {r.name} (Reserva: {r.freeSpacePercent}%)
            </text>
          </g>
        ))}

      {/* Barra de Tierra PE */}
      <rect x={geo.xInner} y={doorMap.rowY.peBarY - 5} width={geo.xInnerRight - geo.xInner} height={10} fill="#b45309" stroke="#0f172a" strokeWidth={0.8} />
      <text x={geo.xInner + 8} y={doorMap.rowY.peBarY + 2} fontSize={4.4} fontWeight="bold" fill="#ffffff">BARRA PE COBRE ELECTROLÍTICO</text>

        {/* Aparatos sin flechas UI */}
        {geo.devices.map((dev) => (
          <PanelApparatusSvg
            key={dev.id} dev={dev} brand={brand} isEnergized={false} isTripped={false} isClosed={false}
            showThermal={false} showControls={false} onToggle={() => {}} onNudge={() => {}}
          />
        ))}

        {/* Conductores a escala sobre la placa */}
        {showWires && wires.filter((w) => w.from.x <= plate.x + plate.w + 14 && w.to.x <= plate.x + plate.w + 14).map((w) => (
          <path key={w.id} d={w.d} fill="none" stroke={w.color} strokeWidth={Math.max(1.1, w.strokePx * 0.9)} strokeLinejoin="round" opacity={0.85} />
        ))}
      </g>

      {/* COTAS IRAM 4513 DE PLACA Y GABINETE */}
      {showDimensions && (
        <g id="iram-panel-dimensions">
          {/* Ancho total de gabinete */}
          <IramDimension x1={plateX0 - 7} y1={plateY0 - 7} x2={plateX0 + drawPW + 7} y2={plateY0 - 7} offset={-38} orientation="horizontal" label={`${plate.cabWidthMm} mm`} subLabel={`Prof: ${plate.cabDepthMm}mm`} />
          {/* Ancho útil de Riel DIN */}
          <IramDimension x1={pxX(geo.xInner)} y1={plateY0} x2={pxX(geo.xInnerRight)} y2={plateY0} offset={-17} orientation="horizontal" label={`DIN: ${railLengthMm} mm`} color="#0369a1" />
          {/* Altura total de gabinete */}
          <IramDimension x1={plateX0 - 7} y1={plateY0 - 7} x2={plateX0 - 7} y2={plateY0 + drawPH + 7} offset={-42} orientation="vertical" label={`${plate.cabHeightMm} mm`} />
          {/* Cadena de pasos entre rieles DIN */}
          {railStepLabels.map((seg, i) => (
            <IramDimension key={i} x1={plateX0} y1={seg.y1} x2={plateX0} y2={seg.y2} offset={-18} orientation="vertical" label={`${seg.mm}`} color="#475569" />
          ))}
          {/* Cotas de cablecanales H y V */}
          {geo.hDucts[0]?.enabled && (
            <IramDimension
              x1={plateX0 + drawPW} y1={pxY(geo.hDucts[0].y)}
              x2={plateX0 + drawPW} y2={pxY(geo.hDucts[0].y + geo.hDucts[0].h)}
              offset={18} orientation="vertical" label={`H:${geo.duct.hWidthMm}`} color="#b91c1c"
            />
          )}
          {geo.vDucts[0]?.enabled && (
            <IramDimension
              x1={pxX(geo.vDucts[0].x)} y1={plateY0 + drawPH}
              x2={pxX(geo.vDucts[0].x + geo.vDucts[0].w)} y2={plateY0 + drawPH}
              offset={20} orientation="horizontal" label={`V:${geo.duct.vWidthMm}`} color="#b91c1c"
            />
          )}
          {/* Cotas individuales de ancho modular y globos de referencia BOM */}
          {nonTermDevices.map((dev, idx) => {
            const x1 = pxX(dev.x);
            const x2 = pxX(dev.x + dev.w);
            const yBot = pxY(dev.y + dev.h);
            const modMm = devWidthMmMap.get(dev.id) || Math.round(dev.w / geo.mmToPx);
            const itemNo = itemByTag.get(dev.tag) || itemByTag.get(dev.tag.replace(/^T\d+/, 'T1'));
            return (
              <g key={`dim-${dev.id}`}>
                <line x1={x1} y1={yBot + 2} x2={x1} y2={yBot + 14} stroke="#475569" strokeWidth={0.5} />
                <line x1={x2} y1={yBot + 2} x2={x2} y2={yBot + 14} stroke="#475569" strokeWidth={0.5} />
                <line x1={x1} y1={yBot + 11} x2={x2} y2={yBot + 11} stroke="#475569" strokeWidth={0.6} />
                <text x={(x1 + x2) / 2} y={yBot + 20} textAnchor="middle" fontSize={6.8} fontWeight="bold" fill="#0369a1">
                  {modMm}
                </text>
                {showBomBalloons && itemNo && (
                  <g>
                    <circle cx={x1 + (idx % 2 === 0 ? 4 : -4)} cy={pxY(dev.y) - 10} r={6.5} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.9} />
                    <text x={x1 + (idx % 2 === 0 ? 4 : -4)} y={pxY(dev.y) - 7.5} textAnchor="middle" fontSize={7} fontWeight="bold" fill="#b91c1c">
                      {itemNo}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ================================================================= */}
      {/* VISTA B: PUERTA FRONTAL IP65 + EJES DE CALADO Y COTAS IRAM 4513   */}
      {/* ================================================================= */}
      <g transform={`translate(${doorX0 - door.x * scaleD}, ${doorY0 - door.y * scaleD}) scale(${scaleD})`}>
        <PanelDoorSvg
          doorMap={doorMap} ductConfig={geo.duct}
          doorComponents={panelLayout.doorComponents || []} activeNodeIds={[]} pressedNodeIds={{}}
          totalCurrentA={0} netlist={netlist} hideFieldBlock={true}
          onMomentaryPress={() => {}} onToggle={() => {}}
        />
        {showWires && <PanelDoorWiring doorMap={doorMap} showWires={true} dimmed={false} />}
      </g>

      {/* Ejes de simetría sobre puerta frontal (IRAM 4502 trazo y punto fino) */}
      <g stroke="#dc2626" strokeWidth={0.55} strokeDasharray="8 3 1.5 3" opacity={0.75}>
        <line x1={doorX0 + drawDW / 2} y1={doorY0 - 6} x2={doorX0 + drawDW / 2} y2={doorY0 + drawDH + 6} />
        <line x1={doorX0 - 6} y1={dxY(doorMap.rowY.pilot)} x2={doorX0 + drawDW + 6} y2={dxY(doorMap.rowY.pilot)} />
        <line x1={doorX0 - 6} y1={dxY(doorMap.rowY.button)} x2={doorX0 + drawDW + 6} y2={dxY(doorMap.rowY.button)} />
      </g>

      {showDimensions && (() => {
        const firstInst = doorMap.instruments[0];
        const meterY = firstInst ? dxY(firstInst.cy) : doorY0 + 55;
        const pilotY = dxY(doorMap.rowY.pilot);
        const btnY = dxY(doorMap.rowY.button);
        const mmBetween = (a: number, b: number) => `${Math.round(Math.abs(b - a) / (scaleD * geo.mmToPx))}`;
        return (
          <g id="iram-door-dimensions">
            <IramDimension x1={doorX0} y1={doorY0} x2={doorX0 + drawDW} y2={doorY0} offset={-26} orientation="horizontal" label={`${plate.cabWidthMm} mm`} />
            <IramDimension x1={doorX0 + drawDW} y1={doorY0} x2={doorX0 + drawDW} y2={doorY0 + drawDH} offset={24} orientation="vertical" label={`${plate.cabHeightMm} mm`} />
            <IramDimension x1={doorX0} y1={doorY0} x2={doorX0} y2={meterY} offset={-18} orientation="vertical" label={mmBetween(doorY0, meterY)} color="#0369a1" />
            <IramDimension x1={doorX0} y1={meterY} x2={doorX0} y2={pilotY} offset={-18} orientation="vertical" label={mmBetween(meterY, pilotY)} color="#0369a1" />
            <IramDimension x1={doorX0} y1={pilotY} x2={doorX0} y2={btnY} offset={-18} orientation="vertical" label={mmBetween(pilotY, btnY)} color="#0369a1" />

            {doorMap.instruments.map((inst, ii) => {
              const cx = dxX(inst.cx), cy = dxY(inst.cy);
              const itemNo = itemByTag.get(inst.tag);
              return (
                <g key={`di-${inst.id}`}>
                  {ii === 0 && (
                    <text x={doorX0 + drawDW / 2} y={cy - inst.size * scaleD * 0.62} textAnchor="middle" fontSize={6} fontWeight="bold" fill="#0f172a">
                      CALADOS INSTRUMENTACIÓN ({doorMap.instruments.length}×): 92×92 mm
                    </text>
                  )}
                  {showBomBalloons && itemNo && (
                    <g>
                      <circle cx={cx + inst.size * scaleD * 0.4} cy={cy - inst.size * scaleD * 0.38} r={5.2} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.8} />
                      <text x={cx + inst.size * scaleD * 0.4} y={cy - inst.size * scaleD * 0.38 + 2.2} textAnchor="middle" fontSize={6.2} fontWeight="bold" fill="#b91c1c">{itemNo}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {doorMap.selectors.map((sel) => {
              const cx = dxX(sel.cx), cy = dxY(sel.cy);
              const itemNo = itemByTag.get(sel.tag);
              return (
                <g key={`ds-${sel.id}`}>
                  <text x={cx} y={cy + sel.size * scaleD * 0.72} textAnchor="middle" fontSize={5.5} fontWeight="bold" fill="#0369a1">Ø22.5</text>
                  {showBomBalloons && itemNo && (
                    <g>
                      <circle cx={cx + 12} cy={cy - 10} r={5} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.8} />
                      <text x={cx + 12} y={cy - 7.8} textAnchor="middle" fontSize={6} fontWeight="bold" fill="#b91c1c">{itemNo}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {doorMap.pilotCoords.map((p) => {
              const cx = dxX(p.cx), cy = dxY(p.cy);
              const itemNo = itemByTag.get(p.tag);
              return (
                <g key={`dp-${p.componentId}`}>
                  <text x={cx} y={cy + 22} textAnchor="middle" fontSize={6.2} fontWeight="bold" fill="#0369a1">Ø22.5</text>
                  {showBomBalloons && itemNo && (
                    <g>
                      <circle cx={cx + 12} cy={cy - 12} r={5.2} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.8} />
                      <text x={cx + 12} y={cy - 9.8} textAnchor="middle" fontSize={6.2} fontWeight="bold" fill="#b91c1c">{itemNo}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {doorMap.buttonCoords.map((b) => {
              const cx = dxX(b.cx), cy = dxY(b.cy);
              const itemNo = itemByTag.get(b.tag);
              return (
                <g key={`db-${b.componentId}`}>
                  <text x={cx} y={cy + 23} textAnchor="middle" fontSize={6.2} fontWeight="bold" fill="#b91c1c">Ø22.5</text>
                  {showBomBalloons && itemNo && (
                    <g>
                      <circle cx={cx + 12} cy={cy - 13} r={5.2} fill="#ffffff" stroke="#b91c1c" strokeWidth={0.8} />
                      <text x={cx + 12} y={cy - 10.8} textAnchor="middle" fontSize={6.2} fontWeight="bold" fill="#b91c1c">{itemNo}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* ================================================================= */}
      {/* VISTA C: CONEXIONADO A CAMPO / PUESTA A TIERRA Y NOTAS IRAM       */}
      {/* ================================================================= */}
      <g id="iram-panel-notes-and-field">
        <rect x={115} y={735} width={400} height={395} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
        <rect x={115} y={735} width={400} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.1} />
        <text x={315} y={749} textAnchor="middle" fontSize={8.8} fontWeight="bold" fill="#0f172a">
          ESQUEMA DE BORNERAS DE CAMPO (X1 / X2) Y PUESTA A TIERRA
        </text>

        {/* Cabecera tabla X1 y X2 */}
        <text x={125} y={770} fontSize={8} fontWeight="bold" fill="#b91c1c">REGLETA X1 — SALIDA DE POTENCIA A MOTOR / CAMPO:</text>
        {termSummary.x1.slice(0, 8).map((row, idx) => {
          const y = 786 + idx * 16;
          return (
            <g key={`${row.num}-${idx}`}>
              <rect x={125} y={y - 10} width={380} height={15} fill={idx % 2 === 1 ? '#f8fafc' : '#ffffff'} stroke="#cbd5e1" strokeWidth={0.5} />
              <text x={130} y={y} fontSize={7.8} fontWeight="bold" fill="#0f172a">{row.num}</text>
              <text x={190} y={y} fontSize={7.8} fill="#334155">{row.source} → {row.target}</text>
              <text x={498} y={y} textAnchor="end" fontSize={7.8} fontWeight="bold" fill="#0369a1">{row.section}</text>
            </g>
          );
        })}

        <text x={125} y={928} fontSize={8} fontWeight="bold" fill="#0369a1">REGLETA X2 — ENLACE A PUERTA FRONTAL IP65:</text>
        {(termSummary.x2.length > 0 ? termSummary.x2 : [{ num: 'X2:1', source: 'F1:96', target: 'S0:1', section: '1.5 mm²' }]).slice(0, 7).map((row, idx) => {
          const y = 944 + idx * 16;
          return (
            <g key={`${row.num}-${idx}`}>
              <rect x={125} y={y - 10} width={380} height={15} fill={idx % 2 === 1 ? '#f8fafc' : '#ffffff'} stroke="#cbd5e1" strokeWidth={0.5} />
              <text x={130} y={y} fontSize={7.8} fontWeight="bold" fill="#0f172a">{row.num}</text>
              <text x={190} y={y} fontSize={7.8} fill="#334155">{row.source} → {row.target}</text>
              <text x={498} y={y} textAnchor="end" fontSize={7.8} fontWeight="bold" fill="#0369a1">{row.section}</text>
            </g>
          );
        })}

        {/* Nota Puesta a Tierra AEA */}
        <rect x={125} y={1070} width={380} height={50} fill="#f0fdf4" stroke="#16a34a" strokeWidth={0.9} />
        <text x={132} y={1084} fontSize={7.8} fontWeight="bold" fill="#15803d">EQUIPOTENCIALIDAD Y PUESTA A TIERRA (AEA 90364 / IRAM 2281):</text>
        <text x={132} y={1098} fontSize={7.3} fill="#0f172a">Conectar barra PE de cobre a jabalina de PAT, chasis metálico, puerta frontal</text>
        <text x={132} y={1110} fontSize={7.3} fill="#0f172a">mediante trenza Cu flexible ≥ 6mm² y borne PE de motores vía bornera X1.</text>

        {/* Caja de Notas Constructivas IRAM */}
        <rect x={528} y={735} width={396} height={395} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
        <rect x={528} y={735} width={396} height={20} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.1} />
        <text x={726} y={749} textAnchor="middle" fontSize={8.8} fontWeight="bold" fill="#0f172a">
          ESPECIFICACIONES CONSTRUCTIVAS DE TALLER Y MONTAJE (IRAM / IEC)
        </text>
        {[
          '1. FORMATO Y ACOTACIÓN: Lámina IRAM A3 (420×297 mm) s/ IRAM 4504.',
          '   Cotas lineales expresadas en milímetros (mm) s/ IRAM 4513.',
          '2. ENVOLVENTE: Gabinete chapa acero DD12 e=1.5 mm grado IP65/IP66,',
          '   pintura epoxi poliester gris RAL 7035 y placa galvanizada e=2.0 mm.',
          '3. RIELES DIN: Perfil simétrico 35×7.5 mm según EN 60715 / IRAM,',
          '   con reserva física libre para ampliación de aparamenta futura.',
          '4. MECANIZADO DE PUERTA: Perforaciones circulares Ø22.5 mm c/ muesca',
          '   antigiro según IEC 60947-5-1. Calado analizador PM1: 92×92 mm.',
          '5. CABLEADO INTERNO: Cable Cu electrolítico extraflexible IRAM NM 247-3',
          '   libre de halógenos; punteras terminales preaisladas y numeración.',
          '6. PROTECCIÓN Y ENSAYOS: Verificar rigidez dieléctrica, continuidad PE',
          '   y secuencia de mando antes de despacho según IEC 61439-1/2.',
          '7. ACOPLAMIENTO TÉRMICO: El relé térmico F1 se monta solidario bajo',
          '   los bornes 2-4-6 del contactor KM1 sin conductor intermedio.',
          `8. DATOS DE CÁLCULO: Disipación ${panelLayout.totalHeatDissipationW} W · Temp. est. ${panelLayout.estimatedInternalTempC} °C.`,
        ].map((line, i) => (
          <text
            key={i}
            x={538}
            y={774 + i * 21.5}
            fontSize={7.6}
            fontWeight={/^\d+\./.test(line) ? 'bold' : 'normal'}
            fill="#0f172a"
          >
            {line}
          </text>
        ))}
      </g>
    </IramSheetFrameA3>
  );
};
