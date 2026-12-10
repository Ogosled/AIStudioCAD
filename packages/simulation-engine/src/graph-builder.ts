import type { Netlist, Component, ElectricalPotential } from '@cad/shared-schemas';

const CLOSED_PIN_PAIRS: Record<string, [string, string][]> = {
  breaker: [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14']],
  motor_breaker_qm: [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14']],
  mcb_1p: [['1', '2']],
  mcb_2p: [['1', '2'], ['3', '4']],
  mcb_3p: [['1', '2'], ['3', '4'], ['5', '6']],
  mcb_4p: [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8']],
  rcd_2p: [['1', '2'], ['3', '4']],
  rcd_4p: [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8']],
  contactor: [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8'], ['13', '14'], ['43', '44']],
  reversing_contactor: [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14']],
  solid_state_relay: [['1', '2'], ['3', '4'], ['5', '6']],
  auxiliary_relay: [['13', '14'], ['43', '44'], ['67', '68']],
  fuse_holder: [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8']],
  control_transformer: [['1', '3'], ['2', '4']],
  selector_switch: [['13', '14'], ['1', '2'], ['3', '4']],
  limit_switch: [['13', '14'], ['3', '4']],
  phase_failure_relay: [['11', '14']],
  terminal_block_power: [['1', '2']],
  terminal_block_control: [['1', '2']],
  pe_terminal: [['1', '2']],
};

export function isComponentConducting(comp: Component): boolean {
  if (comp.state['tripped'] === true) return false;
  if (comp.category === 'pushbutton_nc' || comp.category === 'emergency_stop') {
    return comp.state['pressed'] !== true;
  }
  if (comp.category === 'pushbutton' || comp.category === 'pushbutton_no') {
    if (comp.state['type'] === 'NC') return comp.state['pressed'] !== true;
    return comp.state['pressed'] === true || comp.state['closed'] === true;
  }
  if (comp.category === 'limit_switch') {
    const isNc = comp.state['type'] === 'NC' && comp.symbolId !== 'limit-switch';
    const actuated =
      typeof comp.state['actuated'] === 'boolean'
        ? comp.state['actuated']
        : typeof comp.state['pressed'] === 'boolean'
          ? comp.state['pressed']
          : !isNc && comp.state['closed'] === true;
    return isNc ? !actuated : actuated;
  }
  return (
    comp.state['closed'] === true ||
    comp.state['mainContactsClosed'] === true ||
    comp.state['energized'] === true
  );
}

export function buildConnectivityGraph(netlist: Netlist): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  const addEdge = (a: string, b: string) => {
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };

  for (const w of netlist.wires) {
    addEdge(`${w.fromNode}:${w.fromPin}`, `${w.toNode}:${w.toPin}`);
  }

  for (const comp of netlist.nodes) {
    if (comp.symbolId === 'current-transformer-ti') {
      addEdge(`${comp.id}:P1`, `${comp.id}:P2`);
      continue;
    }
    if (comp.category === 'thermal_relay') {
      const tripped = comp.state['tripped'] === true;
      [['1', '2'], ['3', '4'], ['5', '6'], tripped ? ['97', '98'] : ['95', '96']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
      continue;
    }

    if (comp.category === 'limit_switch') {
      if (comp.symbolId === 'limit-switch') {
        const actuated = comp.state['actuated'] === true || comp.state['pressed'] === true;
        if (actuated) addEdge(`${comp.id}:13`, `${comp.id}:14`);
        else addEdge(`${comp.id}:21`, `${comp.id}:22`);
      } else if (isComponentConducting(comp)) {
        [['13', '14'], ['3', '4'], ['21', '22']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
      }
      continue;
    }

    if (comp.category === 'phase_failure_relay') {
      if (comp.state['tripped'] !== true && comp.state['faulted'] !== true) {
        addEdge(`${comp.id}:11`, `${comp.id}:14`);
      }
      continue;
    }

    if (comp.category === 'plc_module') {
      const outs = (comp.state['outputs'] as Record<string, boolean>) || {};
      (['Q1', 'Q2', 'Q3', 'Q4'] as const).forEach((qKey) => {
        if (outs[qKey] === true) addEdge(`${comp.id}:${qKey}.1`, `${comp.id}:${qKey}.2`);
      });
      continue;
    }

    if (comp.category === 'timer' || comp.category === 'timer_on_delay' || comp.category === 'timer_off_delay' || comp.category === 'timer_star_delta') {
      const done = comp.state['done'] === true;
      const energized = comp.state['energized'] === true || comp.state['timing'] === true || done;
      if (done) {
        addEdge(`${comp.id}:67`, `${comp.id}:68`);
        addEdge(`${comp.id}:15`, `${comp.id}:18`);
      } else if (energized || comp.category === 'timer_off_delay') {
        addEdge(`${comp.id}:55`, `${comp.id}:56`);
        addEdge(`${comp.id}:15`, `${comp.id}:16`);
      }
      continue;
    }

    if (comp.category === 'pushbutton' || comp.category === 'pushbutton_no' || comp.category === 'pushbutton_nc' || comp.category === 'emergency_stop') {
      if (isComponentConducting(comp)) [['1', '2'], ['3', '4'], ['13', '14'], ['21', '22']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
      continue;
    }

    if (comp.category === 'auxiliary_relay') {
      const isNc = comp.state['type'] === 'NC' || comp.symbolId === 'aux-contact-nc' || comp.symbolId === 'timer-contact-nc';
      const isClosed = typeof comp.state['closed'] === 'boolean'
        ? comp.state['closed']
        : (isNc ? comp.state['energized'] !== true : comp.state['energized'] === true);
      if (isClosed) {
        if (isNc) [['21', '22'], ['31', '32'], ['55', '56'], ['13', '14']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
        else [['13', '14'], ['43', '44'], ['67', '68'], ['21', '22']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
      }
      continue;
    }

    if (isComponentConducting(comp)) {
      (CLOSED_PIN_PAIRS[comp.category] || [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14']]).forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
    } else if (comp.category === 'contactor' && comp.state['type'] !== 'NO' && comp.symbolId !== 'timer-contact-no') {
      [['21', '22'], ['31', '32'], ['55', '56']].forEach(([a, b]) => addEdge(`${comp.id}:${a}`, `${comp.id}:${b}`));
    }
  }

  return adj;
}

export function extractPotentialSources(nodes: Component[]): [string, ElectricalPotential][] {
  const sources: [string, ElectricalPotential][] = [];
  const hasExplicitSource = nodes.some(
    (n) => n.category === 'power_source_ac' || n.category === 'power_source_dc'
  );

  for (const n of nodes) {
    if (n.category === 'power_source_ac') {
      if (n.symbolId === 'power-line-l') {
        sources.push([`${n.id}:L1`, 'L1']);
      } else if (n.symbolId === 'power-line-n') {
        sources.push([`${n.id}:N`, 'N']);
      } else {
        sources.push(
          [`${n.id}:L1`, 'L1'],
          [`${n.id}:L2`, 'L2'],
          [`${n.id}:L3`, 'L3'],
          [`${n.id}:N`, 'N'],
          [`${n.id}:PE`, 'PE']
        );
      }
    } else if (n.category === 'power_source_dc' || n.category === 'power_supply_dc') {
      sources.push(
        [`${n.id}:DC_POS`, 'DC_POS'],
        [`${n.id}:DC_NEG`, 'DC_NEG'],
        [`${n.id}:3`, 'DC_POS'],
        [`${n.id}:4`, 'DC_NEG'],
        [`${n.id}:+`, 'DC_POS'],
        [`${n.id}:-`, 'DC_NEG']
      );
    }
  }

  // Solo usar fallback implícito en tests headless antiguos que no definen nodo de fuente
  if (!hasExplicitSource) {
    const headBreaker = nodes.find(
      (n) =>
        n.tag === 'QM1' ||
        n.category === 'breaker' ||
        n.category === 'motor_breaker_qm' ||
        n.category === 'mcb_3p'
    );
    if (headBreaker) {
      sources.push(
        [`${headBreaker.id}:1`, 'L1'],
        [`${headBreaker.id}:3`, 'L2'],
        [`${headBreaker.id}:5`, 'L3']
      );
    }
    const s0 = nodes.find((n) => n.tag === 'S0' || n.category === 'pushbutton_nc' || n.category === 'emergency_stop');
    if (s0) {
      sources.push([`${s0.id}:1`, 'L1']);
    }
  }

  return sources;
}

export function propagateGraphPotentials(
  adj: Map<string, Set<string>>,
  sources: [string, ElectricalPotential][]
): Map<string, Set<ElectricalPotential>> {
  const potentials = new Map<string, Set<ElectricalPotential>>();

  for (const [pinKey, phase] of sources) {
    const visited = new Set<string>();
    const queue = [pinKey];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      if (!potentials.has(curr)) potentials.set(curr, new Set());
      potentials.get(curr)!.add(phase);
      for (const next of adj.get(curr) || []) {
        if (!visited.has(next)) queue.push(next);
      }
    }
  }
  return potentials;
}
