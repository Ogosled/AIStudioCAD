import type { Component, Wire } from '@cad/shared-schemas';
import { createDefaultPlcProgram } from '@cad/simulation-engine';

export interface MacroBlock {
  id: string;
  name: string;
  category: 'Arranque' | 'Mando' | 'PLC' | 'Medición' | 'Usuario';
  description: string;
  nodes: Component[];
  wires: Wire[];
}

const CUSTOM_MACROS_KEY = 'cad-ei:custom-macros:v1';

export const BUILTIN_MACROS: MacroBlock[] = [
  {
    id: 'macro-directo-3f',
    name: 'Arranque Directo 3F (Q1+KM+F+M)',
    category: 'Arranque',
    description: 'Columna completa de potencia trifásica con guardamotor, contactor, relé térmico y motor',
    nodes: [
      { id: 'qm', tag: 'Q1', category: 'motor_breaker_qm', symbolId: 'motor-breaker-qm', state: { closed: true, irAmps: 10 }, dinWidthMm: 45, powerLossW: 5, thermalZone: 'protection', mountType: 'din_rail', x: 0, y: 0 },
      { id: 'km', tag: 'KM1', category: 'contactor', symbolId: 'contactor-3p', state: { energized: false, mainContactsClosed: false }, dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching', mountType: 'din_rail', x: 0, y: 120 },
      { id: 'f', tag: 'F1', category: 'thermal_relay', symbolId: 'thermal-relay', state: { tripped: false, irAmps: 9 }, dinWidthMm: 45, powerLossW: 3.5, thermalZone: 'power_switching', mountType: 'coupled_to_parent', x: 0, y: 240 },
      { id: 'm', tag: 'M1', category: 'motor_3ph', symbolId: 'motor-3ph-3t', state: { running: false, nominalCurrentA: 9, powerKw: 4 }, ratedCurrentA: 9, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 0, y: 360 },
    ],
    wires: [
      { fromNode: 'qm', fromPin: '2', toNode: 'km', toPin: '1' },
      { fromNode: 'qm', fromPin: '4', toNode: 'km', toPin: '3' },
      { fromNode: 'qm', fromPin: '6', toNode: 'km', toPin: '5' },
      { fromNode: 'km', fromPin: '2', toNode: 'f', toPin: '1' },
      { fromNode: 'km', fromPin: '4', toNode: 'f', toPin: '3' },
      { fromNode: 'km', fromPin: '6', toNode: 'f', toPin: '5' },
      { fromNode: 'f', fromPin: '2', toNode: 'm', toPin: 'U1' },
      { fromNode: 'f', fromPin: '4', toNode: 'm', toPin: 'V1' },
      { fromNode: 'f', fromPin: '6', toNode: 'm', toPin: 'W1' },
    ],
  },
  {
    id: 'macro-mando-marcha-paro',
    name: 'Mando Marcha/Paro c/ Retención + H1',
    category: 'Mando',
    description: 'S0 NC + S1 NA + Aux 13-14 + Bobina KM + Piloto verde H1 vinculados',
    nodes: [
      { id: 's0', tag: 'S0', category: 'pushbutton_nc', symbolId: 'pushbutton-nc', state: { type: 'NC', closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 0, y: 0 },
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 0, y: 80 },
      { id: 'aux', tag: 'KM1', linkedTag: 'KM1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 90, y: 80 },
      { id: 'coil', tag: 'KM1', linkedTag: 'KM1', category: 'contactor', symbolId: 'coil-a1-a2', state: { energized: false }, dinWidthMm: 0, powerLossW: 2, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 0, y: 170 },
      { id: 'h', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 90, y: 170 },
    ],
    wires: [
      { fromNode: 's0', fromPin: '2', toNode: 's1', toPin: '3' },
      { fromNode: 's0', fromPin: '2', toNode: 'aux', toPin: '13' },
      { fromNode: 's1', fromPin: '4', toNode: 'coil', toPin: 'A1' },
      { fromNode: 'aux', fromPin: '14', toNode: 'coil', toPin: 'A1' },
      { fromNode: 'aux', fromPin: '14', toNode: 'h', toPin: 'X1' },
    ],
  },
  {
    id: 'macro-sensor-ton',
    name: 'Sensor Inductivo B + Temporizador TON',
    category: 'Mando',
    description: 'Sensor B conectado a relé temporizado KT + piloto señalización H',
    nodes: [
      { id: 'b', tag: 'B1', category: 'limit_switch', symbolId: 'sensor-inductive', state: { type: 'NO', actuated: false, closed: false }, dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 0, y: 0 },
      { id: 'kt', tag: 'KT1', category: 'timer_on_delay', symbolId: 'coil-timer-on', state: { delaySec: 3, elapsedSec: 0, done: false }, dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', mountType: 'din_rail', x: 0, y: 100 },
      { id: 'kt_no', tag: 'KT1', linkedTag: 'KT1', category: 'auxiliary_relay', symbolId: 'timer-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 90, y: 20 },
      { id: 'h', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'amber', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 90, y: 110 },
    ],
    wires: [
      { fromNode: 'b', fromPin: '14', toNode: 'kt', toPin: 'A1' },
      { fromNode: 'kt_no', fromPin: '68', toNode: 'h', toPin: 'X1' },
    ],
  },
  {
    id: 'macro-plc-estacion',
    name: 'Estación PLC Modular (PLC + S1 + H1)',
    category: 'PLC',
    description: 'Bloque PLC 8I/4Q con pulsador de entrada en I1 y piloto de salida en Q1',
    nodes: [
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 20, y: 0 },
      {
        id: 'plc', tag: 'PLC1', category: 'plc_module', symbolId: 'plc-mini-relay',
        state: { powered: true, inputs: {}, outputs: { Q1: false, Q2: false, Q3: false, Q4: false }, markers: {}, timers: {}, ladderRungs: createDefaultPlcProgram() },
        dinWidthMm: 72, powerLossW: 4, thermalZone: 'control_logic', mountType: 'din_rail', x: 0, y: 100,
      },
      { id: 'h', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 10, y: 230 },
    ],
    wires: [
      { fromNode: 's1', fromPin: '4', toNode: 'plc', toPin: 'I1' },
      { fromNode: 'plc', fromPin: 'Q1.2', toNode: 'h', toPin: 'X1' },
    ],
  },
  {
    id: 'macro-medicion-ti-pa',
    name: 'Amperímetro Analógico + TI + Selectora',
    category: 'Medición',
    description: 'Bloque de medición de corriente indirecta con TI /5A y llave selectora SA',
    nodes: [
      { id: 'ti', tag: 'TA1', category: 'panel_meter', symbolId: 'current-transformer-ti', state: { ratio: '100/5A' }, dinWidthMm: 45, powerLossW: 1.5, thermalZone: 'protection', mountType: 'din_rail', x: 0, y: 0 },
      { id: 'pa', tag: 'PA1', category: 'panel_meter', symbolId: 'meter-ammeter', state: {}, dinWidthMm: 0, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 10, y: 100 },
    ],
    wires: [{ fromNode: 'ti', fromPin: 'S1_1', toNode: 'pa', toPin: 'S1' }],
  },
];

export function loadCustomMacros(): MacroBlock[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CUSTOM_MACROS_KEY) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomMacro(macro: MacroBlock): MacroBlock[] {
  const cur = loadCustomMacros().filter((m) => m.id !== macro.id);
  const next = [...cur, macro];
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CUSTOM_MACROS_KEY, JSON.stringify(next));
  } catch { /* ignore storage quota */ }
  return next;
}

export function deleteCustomMacro(id: string): MacroBlock[] {
  const next = loadCustomMacros().filter((m) => m.id !== id);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CUSTOM_MACROS_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

/**
 * Instancia un bloque macro sobre el netlist actual con IDs únicos y renumeración
 * correlativa automática de Tags IEC preservando vínculos internos (linkedTag).
 */
export function instantiateMacro(
  macro: MacroBlock,
  existingNodes: Component[],
  sheetId: string,
  origin: { x: number; y: number }
): { nodes: Component[]; wires: Wire[] } {
  const usedTags = new Set(existingNodes.map((n) => n.tag));
  const tagRename = new Map<string, string>();
  const idRename = new Map<string, string>();
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const nextFreeTag = (baseTag: string): string => {
    if (tagRename.has(baseTag)) return tagRename.get(baseTag)!;
    const m = baseTag.match(/^([A-Za-z_]+?)(\d*)$/);
    const prefix = m ? m[1] : baseTag;
    let num = m && m[2] ? Number(m[2]) : 1;
    let cand = `${prefix}${num}`;
    while (usedTags.has(cand) || Array.from(tagRename.values()).includes(cand)) {
      num += 1;
      cand = `${prefix}${num}`;
    }
    usedTags.add(cand);
    tagRename.set(baseTag, cand);
    return cand;
  };

  // Primera pasada: asignar IDs únicos y renombrar familias padre primero
  for (const n of macro.nodes) {
    if (!n.linkedTag && !n.category.startsWith('power_source_')) {
      nextFreeTag(n.tag);
    }
  }
  for (const n of macro.nodes) {
    if (n.linkedTag) nextFreeTag(n.linkedTag);
    if (!tagRename.has(n.tag) && !n.category.startsWith('power_source_')) nextFreeTag(n.tag);
  }

  const minX = Math.min(...macro.nodes.map((n) => n.x ?? 0), 0);
  const minY = Math.min(...macro.nodes.map((n) => n.y ?? 0), 0);

  const nodes: Component[] = macro.nodes.map((n, idx) => {
    const newId = `mac_${stamp}_${idx}`;
    idRename.set(n.id, newId);
    const newTag = tagRename.get(n.tag) || n.tag;
    const newLinked = n.linkedTag ? tagRename.get(n.linkedTag) || newTag : undefined;
    return {
      ...structuredClone(n),
      id: newId,
      tag: newTag,
      linkedTag: newLinked,
      sheetId,
      x: Math.round((origin.x + ((n.x ?? 0) - minX)) / 10) * 10,
      y: Math.round((origin.y + ((n.y ?? 0) - minY)) / 10) * 10,
    };
  });

  const wires: Wire[] = macro.wires
    .filter((w) => idRename.has(w.fromNode) && idRename.has(w.toNode))
    .map((w) => ({
      fromNode: idRename.get(w.fromNode)!,
      fromPin: w.fromPin,
      toNode: idRename.get(w.toNode)!,
      toPin: w.toPin,
      sheetId,
    }));

  return { nodes, wires };
}
