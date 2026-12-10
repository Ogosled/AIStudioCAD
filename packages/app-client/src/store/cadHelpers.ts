import type { Component, Netlist, Wire, SymbolMeta } from '@cad/shared-schemas';
import { createDefaultPlcProgram } from '@cad/simulation-engine';

export type ToolMode = 'select' | 'wire_single' | 'wire_bus3' | 'wire_neutral' | 'wire_pe' | 'eraser';

export function getNextCorrelativeTag(nodes: Component[], sym: SymbolMeta): { tag: string; linkedTag?: string } {
  const cat = sym.category;
  if (sym.id === 'coil-a1-a2') {
    const powerKms = nodes.filter((n) => n.symbolId?.includes('contactor') && !n.linkedTag);
    const existingCoils = new Set(nodes.filter((n) => n.symbolId === 'coil-a1-a2').map((n) => n.linkedTag || n.tag));
    const unpairedKm = powerKms.find((km) => !existingCoils.has(km.tag));
    if (unpairedKm) return { tag: unpairedKm.tag, linkedTag: unpairedKm.tag };
    let maxKm = 0;
    nodes.forEach((n) => { const m = n.tag.match(/^KM(\d+)$/i); if (m) maxKm = Math.max(maxKm, Number(m[1])); });
    const tag = `KM${maxKm + 1}`;
    return { tag, linkedTag: tag };
  }
  if (sym.id.includes('contactor')) {
    const freeCoil = nodes.find((n) => n.symbolId === 'coil-a1-a2' && !nodes.some((p) => p.symbolId?.includes('contactor') && p.tag === (n.linkedTag || n.tag)));
    if (freeCoil) return { tag: freeCoil.linkedTag || freeCoil.tag };
  }
  if (sym.id === 'thermal-relay') {
    const orphanContact = nodes.find((n) => n.symbolId?.startsWith('thermal-contact') && !nodes.some((t) => t.symbolId === 'thermal-relay' && t.tag === (n.linkedTag || n.tag)));
    if (orphanContact) return { tag: orphanContact.linkedTag || orphanContact.tag };
  }
  if (sym.id.startsWith('aux-contact')) {
    const parentNodes = nodes.filter(
      (n) =>
        !n.linkedTag &&
        (n.category.includes('contactor') ||
          n.category === 'auxiliary_relay' ||
          n.category === 'limit_switch' ||
          n.category.startsWith('timer') ||
          n.category === 'phase_failure_relay' ||
          n.tag.startsWith('KM'))
    );
    const parentTags = Array.from(new Set(parentNodes.map((n) => n.tag)));
    const freeTag = parentTags.find((t) => !nodes.some((n) => n.symbolId === sym.id && (n.linkedTag || n.tag) === t));
    const tag = freeTag || parentTags[parentTags.length - 1] || 'KM1';
    return { tag, linkedTag: tag };
  }
  if (sym.id.startsWith('thermal-contact')) {
    const parentF = nodes.find((n) => n.symbolId?.includes('thermal') || n.tag.startsWith('F'));
    const tag = parentF ? parentF.tag : 'F1';
    return { tag, linkedTag: tag };
  }
  if (sym.id.startsWith('timer-contact')) {
    const timers = nodes.filter((n) => !n.linkedTag && (n.category.startsWith('timer') || n.tag.startsWith('KT')));
    const parentKt = timers[timers.length - 1];
    const tag = parentKt ? parentKt.tag : 'KT1';
    return { tag, linkedTag: tag };
  }
  if (cat === 'emergency_stop' && !nodes.some((n) => n.tag === 'S_EMG')) return { tag: 'S_EMG' };
  if (cat === 'pushbutton_nc' && !nodes.some((n) => n.tag === 'S0')) return { tag: 'S0' };

  const prefix =
    sym.id === 'power-line-l' ? 'L' :
    sym.id === 'power-line-n' ? 'N' :
    cat === 'power_source_ac' ? 'RED' :
    cat === 'power_source_dc' || sym.id === 'rectifier-bridge' ? 'G' :
    cat === 'control_transformer' ? 'T' :
    sym.id === 'current-transformer-ti' ? 'TA' :
    sym.id === 'selector-ammeter' ? 'SA' :
    sym.id === 'selector-voltmeter' ? 'SV' :
    sym.id === 'meter-ammeter' ? 'PA' :
    sym.id === 'meter-voltmeter' ? 'PV' :
    sym.id === 'meter-freq' ? 'PF' :
    sym.id === 'meter-cosphi' ? 'PC' :
    cat === 'motor_breaker_qm' || cat.startsWith('mcb') || cat.startsWith('rcd') ? 'Q' :
    cat.startsWith('motor') ? 'M' :
    cat.includes('contactor') ? 'KM' :
    cat === 'solid_state_relay' ? 'KA' :
    cat === 'phase_failure_relay' ? 'KF' :
    sym.id === 'sensor-pressure' ? 'SP' :
    sym.id === 'sensor-thermostat' ? 'ST' :
    sym.id === 'sensor-level' ? 'SL' :
    sym.id === 'limit-switch' ? 'FC' :
    sym.id === 'sensor-inductive' || sym.id === 'sensor-capacitive' || sym.id === 'sensor-photoelectric' ? 'B' :
    cat === 'thermal_relay' || cat === 'fuse_holder' ? 'F' :
    cat.startsWith('pushbutton') || cat === 'emergency_stop' || cat === 'selector_switch' || cat === 'limit_switch' ? 'S' :
    cat === 'plc_module' ? 'PLC' :
    cat.startsWith('timer') ? 'KT' :
    cat === 'pilot_light' ? 'H' :
    cat.includes('terminal') ? 'X' : 'Q';

  let maxNum = 0;
  const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');
  for (const n of nodes) {
    const m = n.tag.match(regex);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return { tag: `${prefix}${maxNum + 1}` };
}

export function createComponentFromSymbol(
  nodes: Component[],
  sym: SymbolMeta,
  coords?: { x: number; y: number },
  rotation: number = 0
): Component {
  const idx = nodes.length + 1;
  const { tag, linkedTag } = getNextCorrelativeTag(nodes, sym);
  const isCtrl = sym.pins.some((p) => ['A1', '13', '21', '95', 'X1', '3'].includes(p.id));
  const pinOffset = sym.widthPx === 40 ? 10 : 0;
  const x = coords ? Math.round(coords.x / 10) * 10 : (isCtrl ? 540 + (idx % 3) * 90 : 160 + (idx % 3) * 110) + pinOffset;
  const y = coords ? Math.round(coords.y / 10) * 10 : 120 + (idx % 4) * 90;
  const isNc = sym.id.endsWith('-nc') || sym.category === 'pushbutton_nc' || sym.category === 'emergency_stop';
  const isNo = sym.id.endsWith('-no') || sym.category === 'pushbutton_no';
  const isTimer = sym.category.startsWith('timer');
  const isClosedInit = isNc || sym.category.includes('breaker') || sym.category.startsWith('mcb') || sym.category.startsWith('rcd') || sym.category === 'fuse_holder';
  const isSelectorA = sym.id === 'selector-ammeter';
  const isSelectorV = sym.id === 'selector-voltmeter';
  return {
    id: `node_${Date.now()}_${idx}`, tag, symbolId: sym.id, category: sym.category, linkedTag,
    state: {
      ...(isNc ? { type: 'NC' } : isNo ? { type: 'NO' } : {}),
      ...(isTimer ? { delaySec: 5, elapsedSec: 0, timing: false, done: false } : {}),
      ...(sym.category === 'plc_module' ? { powered: false, inputs: {}, outputs: { Q1: false, Q2: false, Q3: false, Q4: false }, markers: {}, timers: {}, ladderRungs: createDefaultPlcProgram() } : {}),
      ...(isSelectorA ? { ammeterPhase: 'L1' } : {}),
      ...(isSelectorV ? { voltmeterMode: 'L1-L2' } : {}),
      closed: isClosedInit, energized: false, pressed: false, tripped: false, lit: false,
    },
    dinWidthMm: sym.dinWidthMm, powerLossW: sym.powerLossW, thermalZone: sym.thermalZone,
    mountType: sym.mountType, pins: sym.pins, x, y, rotation,
  };
}

export function isMomentaryPushbutton(category: string): boolean {
  return category === 'pushbutton' || category === 'pushbutton_no' || category === 'pushbutton_nc';
}

export function setNodeMomentaryState(n: Component, pressed: boolean): Component {
  const isNc = n.category === 'pushbutton_nc' || n.state['type'] === 'NC';
  return {
    ...n,
    state: {
      ...n.state,
      pressed,
      actuated: pressed,
      closed: isNc ? !pressed : pressed,
    },
  };
}

export function toggleNodeActionState(n: Component): Component {
  if (isMomentaryPushbutton(n.category)) return n;
  const cat = n.category;
  const isContactorOrRelay = cat.includes('contactor') || cat === 'auxiliary_relay' || cat === 'solid_state_relay' || n.symbolId === 'coil-a1-a2';
  const isTimer = cat.startsWith('timer') || (n.symbolId || '').includes('timer');
  const isPassiveOrOutput = (cat.startsWith('motor') && cat !== 'motor_breaker_qm') || cat === 'pilot_light' || cat.includes('terminal') || cat.startsWith('power_') || cat === 'control_transformer';
  if (isContactorOrRelay || isTimer || isPassiveOrOutput) return n;

  const st = { ...n.state };
  if (n.symbolId === 'selector-ammeter') {
    const phases = ['0', 'L1', 'L2', 'L3'];
    const cur = phases.indexOf(String(st['ammeterPhase'] || 'L1'));
    st['ammeterPhase'] = phases[(cur + 1) % phases.length];
    st['closed'] = st['ammeterPhase'] !== '0';
  } else if (n.symbolId === 'selector-voltmeter') {
    const modes = ['0', 'L1-L2', 'L2-L3', 'L3-L1', 'L1-N', 'L2-N', 'L3-N'];
    const cur = modes.indexOf(String(st['voltmeterMode'] || 'L1-L2'));
    st['voltmeterMode'] = modes[(cur + 1) % modes.length];
    st['closed'] = st['voltmeterMode'] !== '0';
  } else if (cat === 'emergency_stop' || cat === 'limit_switch' || cat === 'selector_switch') {
    const nextActuated = !(st['actuated'] === true || st['pressed'] === true);
    st['pressed'] = nextActuated;
    st['actuated'] = nextActuated;
    const isNc = cat === 'emergency_stop' || (cat === 'limit_switch' && n.symbolId !== 'limit-switch' && st['type'] === 'NC');
    st['closed'] = isNc ? !nextActuated : nextActuated;
  } else if (cat === 'thermal_relay' || (n.symbolId || '').includes('thermal')) {
    st['tripped'] = !st['tripped'];
    st['overload'] = st['tripped'];
  } else if (cat.includes('breaker') || cat.startsWith('mcb') || cat.startsWith('rcd') || cat === 'fuse_holder' || cat === 'motor_breaker_qm') {
    st['closed'] = !st['closed'];
    st['tripped'] = false;
  }
  return { ...n, state: st };
}

export function toggleNodeInNetlist(nodes: Component[], id: string): Component[] {
  const target = nodes.find((n) => n.id === id || n.tag === id);
  if (target && (target.category === 'thermal_relay' || (target.symbolId || '').includes('thermal'))) {
    // Disparo/rearme del térmico: afecta a toda la familia (fuerza + contactos 95-96/97-98) y limpia el acumulador I²t
    const rootTag = target.linkedTag || target.tag;
    const trip = target.state['tripped'] !== true;
    return nodes.map((n) => ((n.linkedTag || n.tag) === rootTag
      ? { ...n, state: { ...n.state, tripped: trip, overload: trip, ...(trip ? {} : { thermalAccumulatorJ: 0 }) } }
      : n));
  }
  return nodes.map((n) => (n.id === id || n.tag === id ? toggleNodeActionState(n) : n));
}

export function buildBus3Wires(sourceComp: Component | undefined, targetComp: Component | undefined, fallback: Wire): Wire[] {
  if (!sourceComp || !targetComp) return [fallback];
  const sPins = (sourceComp.pins || []).map((p) => p.id);
  const tPins = (targetComp.pins || []).map((p) => p.id);
  const sTriplet = sPins.includes('L1') ? ['L1', 'L2', 'L3'] : sPins.includes('2') && sPins.includes('4') && sPins.includes('6') ? ['2', '4', '6'] : null;
  const tTriplet = tPins.includes('1') && tPins.includes('3') && tPins.includes('5') ? ['1', '3', '5'] : tPins.includes('U1') && tPins.includes('V1') && tPins.includes('W1') ? ['U1', 'V1', 'W1'] : null;
  if (sTriplet && tTriplet) {
    return [
      { fromNode: sourceComp.id, fromPin: sTriplet[0], toNode: targetComp.id, toPin: tTriplet[0] },
      { fromNode: sourceComp.id, fromPin: sTriplet[1], toNode: targetComp.id, toPin: tTriplet[1] },
      { fromNode: sourceComp.id, fromPin: sTriplet[2], toNode: targetComp.id, toPin: tTriplet[2] },
    ];
  }
  return [fallback];
}

export function resetNetlistSimulationState(netlist: Netlist): Netlist {
  const nodes = netlist.nodes.map((n) => {
    const cat = n.category;
    const isNc = n.state['type'] === 'NC' || cat === 'pushbutton_nc' || cat === 'emergency_stop';
    const isBreaker = cat === 'motor_breaker_qm' || cat.includes('breaker') || cat.startsWith('mcb') || cat.startsWith('rcd') || cat === 'fuse_holder';
    const nextState: Record<string, unknown> = { ...n.state };
    delete nextState['simClosed'];
    if (cat === 'plc_module') {
      nextState['powered'] = false;
      nextState['inputs'] = {};
      nextState['outputs'] = { Q1: false, Q2: false, Q3: false, Q4: false };
      nextState['markers'] = {};
      nextState['timers'] = { T1: { elapsedSec: 0, done: false }, T2: { elapsedSec: 0, done: false } };
    }
    return {
      ...n,
      state: {
        ...nextState, closed: isNc || isBreaker, energized: false, mainContactsClosed: false,
        tripped: false, overload: false, faulted: false, lit: false, pressed: false,
        actuated: false, timing: false, done: false, elapsedSec: 0, thermalAccumulatorJ: 0,
        running: false, rpm: 0, currentAmps: 0, torqueNm: 0,
      },
    };
  });
  return { ...netlist, nodes };
}
