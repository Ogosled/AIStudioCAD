import type { Netlist, PanelLayout, Component, ElectricalPotential, SwitchgearBrand } from '@cad/shared-schemas';
import { COMMERCIAL_CATALOG_SEED, CABINET_ENCLOSURES_SEED, type CommercialDeviceSpec } from '@cad/database-catalog';
import { computeConductorSizing, isControlEndpoint } from '@cad/simulation-engine';
import { TRAFO_SPECS, type ControlSupplyMode, type DuctConfig } from '../panel/panelDoorMap';
import { getBrandProfile, getBrandSeriesModel } from '../panel/brandCatalog';

export interface IramSheetMetadata {
  projectTitle: string;
  subtitle: string;
  clientName: string;
  drawingNumber: string;
  sheetLabel: string;
  drawnBy: string;
  reviewedBy: string;
  approvedBy: string;
  date: string;
  scale: string;
  revision: string;
}

export interface IramMaterialRow {
  item: number;
  tags: string;
  qty: number;
  designation: string;
  brandModel: string;
  spec: string;
  location: string;
}

export interface IramWireRow {
  code: string;
  from: string;
  to: string;
  sectionMm2: number;
  colorCode: string;
  potential: string;
  isPower: boolean;
}

export interface IramTerminalSummary {
  x1: { num: string; source: string; target: string; section: string }[];
  x2: { num: string; source: string; target: string; section: string }[];
  wires: IramWireRow[];
  totalPowerLengthLabel: string;
}

export function createDefaultIramMetadata(projectName: string, sheetLabel = '1 / 2'): IramSheetMetadata {
  const now = new Date();
  const d = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  return {
    projectTitle: (projectName || 'TABLERO ELÉCTRICO INDUSTRIAL').toUpperCase(),
    subtitle: 'INGENIERÍA DE DETALLE — FUERZA MOTRIZ Y COMANDO',
    clientName: 'PLANTA INDUSTRIAL / COMITENTE',
    drawingNumber: 'IE-400V-001',
    sheetLabel,
    drawnBy: 'ArtElectrics · ArtemiStudio',
    reviewedBy: 'A. Técnica',
    approvedBy: 'J. Obra',
    date: d,
    scale: '1:5',
    revision: '00',
  };
}

function matchCatalogDevice(comp: Component): CommercialDeviceSpec | undefined {
  const cat = comp.category;
  const ir = Number(comp.state?.['irAmps'] || comp.ratedCurrentA || 0);
  const candidates = COMMERCIAL_CATALOG_SEED.filter((d) => d.category === cat);
  if (candidates.length === 0) return undefined;
  if (ir > 0) {
    const exact = candidates.find((d) => d.ratedCurrentA >= ir);
    if (exact) return exact;
  }
  return candidates[0];
}

const CATEGORY_DESIGNATION: Record<string, string> = {
  motor_breaker_qm: 'Guardamotor Magnetotérmico 3P',
  mcb_1p: 'Interruptor Termomagnético Unipolar 1P',
  mcb_2p: 'Interruptor Termomagnético Bipolar 2P',
  mcb_3p: 'Interruptor Termomagnético Tripolar 3P',
  mcb_4p: 'Interruptor Termomagnético Tetrapolar 4P',
  rcd_2p: 'Interruptor Diferencial 2P 30mA',
  rcd_4p: 'Interruptor Diferencial 4P 30mA',
  fuse_holder: 'Seccionador Portafusibles c/ Cartucho',
  contactor: 'Contactor Tripolar de Potencia AC-3',
  thermal_relay: 'Relé Térmico de Sobrecarga Bimetálico',
  auxiliary_relay: 'Relé / Bloque Auxiliar de Maniobra',
  timer_on_delay: 'Relé Temporizador a la Conexión',
  timer_off_delay: 'Relé Temporizador a la Desconexión',
  timer_star_delta: 'Temporizador Estrella-Triángulo (Y-Δ)',
  control_transformer: 'Transformador de Comando Monofásico',
  power_source_dc: 'Fuente de Alimentación Regulada CC 24V',
  power_supply_dc: 'Puente Rectificador / Fuente CC',
  pushbutton_no: 'Pulsador Rasante Ø22.5mm Contacto NA',
  pushbutton_nc: 'Pulsador Rasante Ø22.5mm Contacto NC',
  emergency_stop: 'Pulsador Golpe de Puño Emergencia NC',
  selector_switch: 'Selector Rotativo 2 Posiciones Ø22.5mm',
  pilot_light: 'Piloto Luminoso LED Ø22.5mm Tablero',
  motor_3ph: 'Motor Eléctrico Trifásico Jaula Ardilla',
  motor_3ph_ind: 'Motor Trifásico 6 Bornes Arranque Y-Δ',
  motor_1ph: 'Motor Monofásico c/ Capacitor de Arranque',
  motor_dc: 'Motor de Corriente Continua Excit. Indep.',
  limit_switch: 'Interruptor Fin de Carrera / Sensor Campo',
  phase_failure_relay: 'Relé Supervisor de Falta y Asimetría Fases',
  solid_state_relay: 'Relé de Estado Sólido / Freno Magnético',
  panel_meter: 'Instrumento Analógico de Cuadrante / TI',
};

/** Genera la Tabla de Aparamenta y Materiales constructivos conforme a IRAM 4508. */
export function buildIramMaterialsTable(
  netlist: Netlist,
  panelLayout: PanelLayout,
  supplyOrDuct: ControlSupplyMode | Partial<DuctConfig> = 'direct_230v',
  brand?: SwitchgearBrand
): IramMaterialRow[] {
  const ductCfg: Partial<DuctConfig> = typeof supplyOrDuct === 'string' ? { controlSupply: supplyOrDuct } : supplyOrDuct;
  const controlSupply: ControlSupplyMode = ductCfg.controlSupply || 'direct_230v';
  const brandProf = brand ? getBrandProfile(brand) : null;
  const grouped = new Map<string, { tags: Set<string>; comp: Component }>();

  for (const n of netlist.nodes) {
    if (n.category === 'power_source_ac' || n.category.includes('terminal')) continue;
    const baseTag = n.linkedTag || n.tag;
    // Unifica bobina y contactos auxiliares del mismo Tag padre (ej. KM1) en un único aparato físico
    const isParentAux = Boolean(n.linkedTag) || n.symbolId === 'coil-a1-a2' || n.symbolId?.startsWith('aux-contact') || n.symbolId?.startsWith('thermal-contact') || n.symbolId?.startsWith('timer-contact');
    const existing = grouped.get(baseTag);
    if (!existing) {
      grouped.set(baseTag, { tags: new Set([baseTag]), comp: n });
    } else if (!isParentAux && existing.comp.linkedTag) {
      grouped.set(baseTag, { tags: new Set([baseTag]), comp: n });
    }
  }

  // Agrupar aparatos idénticos por (categoría + modelo + rating) o conservar correlatividad ordenada por zona
  const rawRows: Omit<IramMaterialRow, 'item'>[] = [];
  const merged = new Map<string, { tags: string[]; comp: Component; catSpec?: CommercialDeviceSpec }>();

  for (const { comp } of grouped.values()) {
    const spec = matchCatalogDevice(comp);
    const coil = String(comp.state?.['coilVoltage'] || (controlSupply === 'trafo_24v' ? '24V~' : controlSupply === 'trafo_110v' ? '110V~' : '230V~'));
    const ir = comp.state?.['irAmps'] || comp.ratedCurrentA || spec?.ratedCurrentA || '';
    const key = `${comp.category}::${comp.symbolId || ''}::${spec?.partNumber || ''}::${ir}::${coil}`;
    const prev = merged.get(key);
    if (prev) {
      prev.tags.push(comp.linkedTag || comp.tag);
    } else {
      merged.set(key, { tags: [comp.linkedTag || comp.tag], comp, catSpec: spec });
    }
  }

  for (const { tags, comp, catSpec } of merged.values()) {
    const uniqueTags = Array.from(new Set(tags)).sort();
    const cat = comp.category;
    const isField = comp.mountType === 'field_external' || (cat.startsWith('motor_') && cat !== 'motor_breaker_qm') || cat === 'limit_switch';
    const isDoor = comp.mountType === 'panel_door';
    const coilText = cat.includes('contactor') || cat.startsWith('timer') ? `Bob. ${String(comp.state?.['coilVoltage'] || (controlSupply === 'trafo_24v' ? '24V~' : controlSupply === 'trafo_110v' ? '110V~' : '230V~'))}` : '';
    const ampText = comp.state?.['irAmps'] ? `In=${comp.state['irAmps']}A` : comp.ratedCurrentA ? `In=${comp.ratedCurrentA}A` : catSpec?.ratedCurrentA ? `In=${catSpec.ratedCurrentA}A` : '';
    const powerText = comp.state?.['powerKw'] ? `${comp.state['powerKw']}kW 3~` : '';
    const dinText = comp.dinWidthMm > 0 ? `${comp.dinWidthMm}mm DIN` : isDoor ? 'Cal.Ø22.5' : '';
    const specParts = [powerText, ampText, coilText, dinText].filter(Boolean);

    const ampsNum = Number(comp.state?.['irAmps'] || comp.ratedCurrentA || catSpec?.ratedCurrentA || 0) || undefined;
    const seriesModel = brandProf ? getBrandSeriesModel(brandProf.id, cat, ampsNum) : '';
    const brandLabel = brandProf
      ? (cat.startsWith('motor_')
          ? `${brandProf.id === 'weg' ? 'WEG W22 IE3' : brandProf.id === 'siemens' ? 'Siemens 1LE1 IE3' : brandProf.id === 'abb' ? 'ABB M3BP IE3' : 'WEG / Siemens IE3'}`
          : seriesModel === brandProf.shortName ? `${brandProf.name} IEC` : `${brandProf.name} ${seriesModel}`)
      : catSpec ? `${catSpec.manufacturer} ${catSpec.partNumber}` : 'Normalizado IEC / IRAM';

    rawRows.push({
      tags: uniqueTags.join(', '),
      qty: uniqueTags.length,
      designation: CATEGORY_DESIGNATION[cat] || `Aparato Eléctrico (${cat})`,
      brandModel: brandLabel,
      spec: specParts.join(' · ') || 'IEC 60947',
      location: isField ? 'Campo Ext.' : isDoor ? 'Puerta IP65' : 'Placa DIN',
    });
  }

  // Agregar Transformador de mando y TI / Instrumentos analógicos seleccionados en Tablero
  if (controlSupply !== 'direct_230v' && !netlist.nodes.some((n) => n.category === 'control_transformer')) {
    const tSpec = TRAFO_SPECS[controlSupply];
    rawRows.push({
      tags: 'T1',
      qty: 1,
      designation: 'Transformador de Mando Monofásico',
      brandModel: `${brandProf?.name || 'Schneider'} ${tSpec.va}VA`,
      spec: `${tSpec.titleLabel} · ${tSpec.widthMm}×${tSpec.heightMm}mm`,
      location: 'Placa DIN',
    });
  }
  if (ductCfg.analogAmmeter || ductCfg.analogCosPhi) {
    rawRows.push({
      tags: 'TA1..3',
      qty: 3,
      designation: 'Transformador de Intensidad Toroidal TI',
      brandModel: `${brandProf?.shortName || 'ABB'} ${brandProf?.series.ti || '25/5A'}`,
      spec: 'Cl. 1.0 · Sec. 5A (S1-S2)',
      location: 'Placa DIN',
    });
  }
  if (ductCfg.analogAmmeter) {
    rawRows.push(
      { tags: 'PA1', qty: 1, designation: 'Amperímetro Analógico Hierro Móvil', brandModel: 'Circutor CE96 / 0-25A', spec: '96×96mm · S/TI 5A', location: 'Puerta IP65' },
      { tags: 'SA1', qty: 1, designation: 'Llave Selectora Amperimétrica 4 Pos.', brandModel: 'Kraus & Naimer CA10', spec: '0-L1-L2-L3 · 48×48mm', location: 'Puerta IP65' }
    );
  }
  if (ductCfg.analogVoltmeter) {
    rawRows.push(
      { tags: 'PV1', qty: 1, designation: 'Voltímetro Analógico Cuadrante 96×96', brandModel: 'Circutor CE96 / 0-500V', spec: '96×96mm · Cl. 1.5', location: 'Puerta IP65' },
      { tags: 'SV1', qty: 1, designation: 'Llave Selectora Voltimétrica 7 Pos.', brandModel: 'Kraus & Naimer CA10', spec: '0/L-L/L-N · 48×48mm', location: 'Puerta IP65' }
    );
  }
  if (ductCfg.analogFreqmeter) {
    rawRows.push({ tags: 'PF1', qty: 1, designation: 'Frecuencímetro Analógico de Aguja/Leng.', brandModel: 'Circutor CE96 / 45-55Hz', spec: '96×96mm · 230/400V~', location: 'Puerta IP65' });
  }
  if (ductCfg.analogCosPhi) {
    rawRows.push({ tags: 'PC1', qty: 1, designation: 'Cofímetro Analógico Factor Potencia', brandModel: 'Circutor CE96 / cos φ', spec: '96×96mm · 0.5c-1-0.5i', location: 'Puerta IP65' });
  }

  // Ítems Constructivos de Tablero: Gabinete, Rieles DIN, Borneras X1/X2, Multímetro PM1
  const wMm = panelLayout.cabinetWidthMm || 450;
  const hMm = panelLayout.cabinetHeightMm || 600;
  const dMm = panelLayout.cabinetDepthMm || 200;
  const cabSpec = CABINET_ENCLOSURES_SEED.find((c) => c.widthMm >= wMm && c.heightMm >= hMm) || CABINET_ENCLOSURES_SEED[4];
  const railsCount = Math.max(1, panelLayout.dinRails.length);
  const railLenMm = Math.max(200, wMm - 90);
  const termSummary = buildIramTerminalAndWireSummary(netlist);
  const termCount = Math.max(4, termSummary.x1.length + termSummary.x2.length + (ductCfg.analogAmmeter ? 4 : 0) + (ductCfg.analogVoltmeter ? 4 : 0));

  if (ductCfg.digitalMultimeter !== false) {
    const pmModel =
      brandProf?.id === 'abb' ? 'ABB M2M / equiv.' :
      brandProf?.id === 'siemens' ? 'Siemens PAC3120 / equiv.' :
      brandProf?.id === 'weg' ? 'WEG MMW03 / equiv.' :
      brandProf?.id === 'chint' ? 'CHINT PD194Z / equiv.' : 'Schneider PM2120 / equiv.';
    rawRows.push({
      tags: 'PM1',
      qty: 1,
      designation: 'Analizador / Multímetro Digital Tablero',
      brandModel: pmModel,
      spec: '3F+N 400V~ · Cal. 92×92mm',
      location: 'Puerta IP65',
    });
  }
  const termModel =
    brandProf?.id === 'abb' ? 'ABB SNK / Entrelec' :
    brandProf?.id === 'siemens' ? 'Siemens 8WH1000' :
    brandProf?.id === 'weg' ? 'WEG BTWP 2.5/4' :
    brandProf?.id === 'chint' ? 'CHINT JXB-4/35' : 'Schneider NSYTRV42/22';
  rawRows.push(
    {
      tags: 'X1, X2',
      qty: termCount,
      designation: 'Borneras Modulares de Paso + PE (DIN)',
      brandModel: termModel,
      spec: '2.5/4mm² · Riel 35mm',
      location: 'Placa DIN',
    },
    {
      tags: 'RD1..' + railsCount,
      qty: railsCount,
      designation: 'Riel DIN Simétrico Perforado 35×7.5mm',
      brandModel: 'IRAM / EN 60715 Acero',
      spec: `L=${railLenMm}mm · Ancho 35mm`,
      location: 'Placa Mont.',
    },
    {
      tags: 'CC1',
      qty: 1,
      designation: 'Cablecanal Ranurado PVC Autoextinguible',
      brandModel: 'Zoloda / HellermannTyton',
      spec: `Perim. e Interm. IEC 60695`,
      location: 'Placa Mont.',
    },
    {
      tags: 'GAB1',
      qty: 1,
      designation: 'Gabinete Metálico Estanco c/ Placa Mont.',
      brandModel: `${cabSpec.manufacturer} ${cabSpec.model}`,
      spec: `${wMm}×${hMm}×${dMm}mm · ${cabSpec.ipRating}`,
      location: 'Envolvente',
    }
  );

  return rawRows.map((row, idx) => ({ item: idx + 1, ...row }));
}

const POT_COLOR: Record<string, string> = {
  L1: 'Marrón (L1)',
  L2: 'Negro (L2)',
  L3: 'Gris (L3)',
  N: 'Celeste (N)',
  PE: 'Verde-Amar.',
  DC_POS: 'Rojo (+24V)',
  DC_NEG: 'Azul (0V)',
};

/** Genera el listado de borneras X1/X2 y la tabla de conductores para planos IRAM. */
export function buildIramTerminalAndWireSummary(
  netlist: Netlist,
  wirePotentials: Record<number, ElectricalPotential> = {}
): IramTerminalSummary {
  const nodeMap = new Map(netlist.nodes.map((n) => [n.id, n]));
  const x1: IramTerminalSummary['x1'] = [];
  const x2: IramTerminalSummary['x2'] = [];
  const wires: IramWireRow[] = [];
  let idx1 = 1;
  let idx2 = 1;

  netlist.wires.forEach((w, idx) => {
    const nFrom = nodeMap.get(w.fromNode);
    const nTo = nodeMap.get(w.toNode);
    const { isPower, sectionMm2 } = computeConductorSizing(w, nodeMap, netlist.nodes);
    const fromLbl = `${nFrom?.tag || w.fromNode}:${w.fromPin}`;
    const toLbl = `${nTo?.tag || w.toNode}:${w.toPin}`;
    const pot = wirePotentials[idx] || (w.fromPin === 'PE' || w.toPin === 'PE' ? 'PE' : w.fromPin === 'N' || w.toPin === 'N' || w.toPin === 'A2' || w.toPin === 'X2' ? 'N' : isPower ? w.fromPin : 'MANDO');
    const colorCode = POT_COLOR[String(pot)] || (isPower ? 'Negro/Marr.' : 'Rojo 230V');

    wires.push({
      code: `${isPower ? 'W-P' : 'W-C'}${String(idx + 1).padStart(2, '0')}`,
      from: fromLbl,
      to: toLbl,
      sectionMm2,
      colorCode,
      potential: String(pot),
      isPower,
    });

    const isMotorEnd = (c?: Component) => Boolean(c?.category.startsWith('motor_') && c.category !== 'motor_breaker_qm');
    if (isPower && (isMotorEnd(nFrom) || isMotorEnd(nTo))) {
      x1.push({ num: `X1:${idx1++}`, source: fromLbl, target: toLbl, section: `${sectionMm2} mm²` });
    } else if (!isPower && ((nFrom?.mountType === 'panel_door') !== (nTo?.mountType === 'panel_door'))) {
      x2.push({ num: `X2:${idx2++}`, source: fromLbl, target: toLbl, section: `${sectionMm2} mm²` });
    }
  });

  if (x1.length === 0) {
    x1.push(
      { num: 'X1:1', source: 'F1:2', target: 'M1:U1', section: '2.5 mm²' },
      { num: 'X1:2', source: 'F1:4', target: 'M1:V1', section: '2.5 mm²' },
      { num: 'X1:3', source: 'F1:6', target: 'M1:W1', section: '2.5 mm²' },
      { num: 'X1:PE', source: 'PE:Barra', target: 'M1:PE', section: '2.5 mm²' }
    );
  }

  return {
    x1,
    x2,
    wires,
    totalPowerLengthLabel: `Cu Electrolítico IRAM NM 247-3 (IEC 60228) — ${wires.filter((w) => w.isPower).length} cond. Fuerza / ${wires.filter((w) => !w.isPower).length} cond. Mando`,
  };
}

export function resolveWireColorStroke(wire: { fromPin: string; toPin: string }, potential?: ElectricalPotential, isCtrl = false): string {
  if (potential === 'PE' || wire.fromPin === 'PE' || wire.toPin === 'PE') return '#15803d';
  if (potential === 'N' || wire.fromPin === 'N' || wire.toPin === 'N' || wire.toPin === 'A2' || wire.toPin === 'X2') return '#0369a1';
  if (potential === 'L1' || wire.fromPin === 'L1' || wire.fromPin === '1' || wire.fromPin === '2') return isCtrl ? '#b91c1c' : '#7c2d12';
  if (potential === 'L2' || wire.fromPin === 'L2' || wire.fromPin === '3' || wire.fromPin === '4') return '#1e293b';
  if (potential === 'L3' || wire.fromPin === 'L3' || wire.fromPin === '5' || wire.fromPin === '6') return '#475569';
  return isCtrl ? '#b91c1c' : '#111827';
}

export { isControlEndpoint };
