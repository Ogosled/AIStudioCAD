import type { Netlist, ElectricalPotential, Component, Wire } from '@cad/shared-schemas';
import {
  buildConnectivityGraph,
  extractPotentialSources,
  propagateGraphPotentials,
} from './graph-builder';
import { evaluateAllMotors, type MotorStatus } from './motor-physics';
import { evaluatePlcModule } from './plc-ladder';

export type { MotorStatus } from './motor-physics';

export interface SimulationResult {
  hasShortCircuit: boolean;
  faults: string[];
  activeNodes: string[];
  motorStates: Record<string, MotorStatus>;
  pinPotentials: Record<string, ElectricalPotential>;
  wirePotentials: Record<number, ElectricalPotential>;
  updatedNetlist: Netlist;
}

function syncSensorAndSwitchFamilies(
  nodes: Component[],
  wires: Wire[],
  potentials: Map<string, Set<ElectricalPotential>> | undefined,
  activeNodes: Set<string>
): void {
  const isSwitchParent = (n: Component) =>
    !n.linkedTag &&
    (n.category === 'limit_switch' ||
      n.category === 'selector_switch' ||
      n.category === 'phase_failure_relay' ||
      n.category === 'emergency_stop' ||
      n.category.startsWith('pushbutton'));

  for (const parent of nodes) {
    if (!isSwitchParent(parent)) continue;
    let parentActive = false;

    if (parent.category === 'limit_switch') {
      const isDual = parent.symbolId === 'limit-switch';
      const isNc = !isDual && parent.state['type'] === 'NC';
      parentActive =
        typeof parent.state['actuated'] === 'boolean'
          ? parent.state['actuated']
          : typeof parent.state['pressed'] === 'boolean'
            ? parent.state['pressed']
            : !isNc && parent.state['closed'] === true;
      parent.state['actuated'] = parentActive;
      parent.state['closed'] = isDual ? parentActive : isNc ? !parentActive : parentActive;
    } else if (parent.category === 'selector_switch') {
      parentActive = Boolean(
        parent.state['actuated'] === true ||
          parent.state['pressed'] === true ||
          parent.state['closed'] === true
      );
    } else if (parent.category === 'phase_failure_relay') {
      const hasPhaseWires = wires.some(
        (w) =>
          (w.fromNode === parent.id && ['L1', 'L2', 'L3'].includes(w.fromPin)) ||
          (w.toNode === parent.id && ['L1', 'L2', 'L3'].includes(w.toPin))
      );
      if (hasPhaseWires && potentials) {
        const ok1 = Boolean(potentials.get(`${parent.id}:L1`)?.size);
        const ok2 = Boolean(potentials.get(`${parent.id}:L2`)?.size);
        const ok3 = Boolean(potentials.get(`${parent.id}:L3`)?.size);
        parentActive = ok1 && ok2 && ok3 && parent.state['tripped'] !== true && parent.state['faulted'] !== true;
        parent.state['tripped'] = !parentActive;
      } else {
        parentActive = parent.state['tripped'] !== true && parent.state['faulted'] !== true;
      }
      parent.state['closed'] = parentActive;
    } else {
      parentActive = Boolean(
        parent.state['pressed'] === true ||
          parent.state['actuated'] === true ||
          (parent.category === 'pushbutton_no' && parent.state['closed'] === true)
      );
    }

    if (parentActive) activeNodes.add(parent.id);

    for (const fn of nodes) {
      if (fn.id === parent.id) continue;
      const isChild =
        fn.linkedTag === parent.tag ||
        (!fn.linkedTag &&
          fn.tag === parent.tag &&
          (fn.symbolId?.startsWith('aux-contact') || fn.category === 'auxiliary_relay'));
      if (!isChild) continue;
      const isNC =
        fn.state['type'] === 'NC' ||
        fn.symbolId === 'aux-contact-nc' ||
        fn.symbolId === 'timer-contact-nc';
      fn.state['energized'] = parentActive;
      fn.state['actuated'] = parentActive;
      fn.state['closed'] = isNC ? !parentActive : parentActive;
      if (parentActive) activeNodes.add(fn.id);
    }
  }
}

export function simulateStep(netlist: Netlist, dtMs: number): SimulationResult {
  const nodes = netlist.nodes.map((n) => ({ ...n, state: { ...n.state } }));
  const wires = [...netlist.wires];
  const faults: string[] = [];
  const activeNodes = new Set<string>();

  // 1. Sincronizar estado de disparo de Relés Térmicos (F1 Fuerza <-> F1 95-96/97-98 Mando)
  for (const tr of nodes.filter((n) => n.category === 'thermal_relay' && !n.linkedTag)) {
    const fam = nodes.filter((n) => n.tag === tr.tag || n.linkedTag === tr.tag);
    const anyTripped = fam.some((f) => f.state['tripped'] === true);
    for (const f of fam) {
      f.state['tripped'] = anyTripped;
      if (f.symbolId === 'thermal-contact-nc') f.state['closed'] = !anyTripped;
      else if (f.symbolId === 'thermal-contact-no') f.state['closed'] = anyTripped;
    }
  }

  syncSensorAndSwitchFamilies(nodes, wires, undefined, activeNodes);
  const sources = extractPotentialSources(nodes);
  let potentials = propagateGraphPotentials(buildConnectivityGraph({ nodes, wires }), sources);
  syncSensorAndSwitchFamilies(nodes, wires, potentials, activeNodes);

  // 2. Detección de Cortocircuitos entre fases o polaridades opuestas
  for (const [pinKey, phases] of potentials.entries()) {
    const acPhases = Array.from(phases).filter((p) => ['L1', 'L2', 'L3', 'N'].includes(p));
    const dcPhases = Array.from(phases).filter((p) => ['DC_POS', 'DC_NEG'].includes(p));
    if (acPhases.length > 1) faults.push(`SHORT_CIRCUIT: Fases [${acPhases.join(', ')}] unidas en ${pinKey}`);
    if (dcPhases.length > 1) faults.push(`SHORT_CIRCUIT: Polaridades CC en corto en ${pinKey}`);
  }

  const hasShortCircuit = faults.some((f) => f.startsWith('SHORT_CIRCUIT'));

  // 3. Disparo Instantáneo de Guardamotores / Termomagnéticas ante Cortocircuito
  if (hasShortCircuit) {
    for (const brk of nodes) {
      if (brk.category === 'breaker' || brk.category === 'motor_breaker_qm' || brk.category.startsWith('mcb_')) {
        brk.state['closed'] = false;
        brk.state['tripped'] = true;
      }
    }
  }

  // 4. Evaluación de Bobinas de Contactores, Relés y Temporizadores (Lazo A1-A2 con Neutro N)
  const hasExplicitSource = nodes.some(
    (n) => n.category === 'power_source_ac' || n.category === 'power_source_dc'
  );

  const passes = hasExplicitSource ? 3 : 2;
  for (let pass = 0; pass < passes; pass++) {
    syncSensorAndSwitchFamilies(nodes, wires, potentials, activeNodes);
    for (const plc of nodes.filter((n) => n.category === 'plc_module')) {
      evaluatePlcModule(plc, potentials, dtMs, pass === 0);
      if (plc.state['powered']) activeNodes.add(plc.id);
    }
    const evaluatedFamilies = new Set<string>();
    for (const comp of nodes) {
      const isRelayOrContactor =
        comp.category === 'contactor' || comp.category === 'reversing_contactor' ||
        comp.category === 'auxiliary_relay' || comp.category === 'solid_state_relay' || comp.category.startsWith('timer');
      const rootTag = comp.linkedTag || comp.tag;
      if (!isRelayOrContactor || evaluatedFamilies.has(rootTag)) continue;
      const familyNodes = nodes.filter((n) => (n.linkedTag || n.tag) === rootTag);
      const timerComp = familyNodes.find((n) => n.category.startsWith('timer'));
      const mainComp = timerComp || familyNodes.find((n) => !n.linkedTag && (n.category.includes('contactor') || n.category === 'auxiliary_relay')) || familyNodes.find((n) => n.symbolId?.startsWith('coil-')) || comp;
      // Si el padre real de esta familia es un sensor/selector/pulsador/relé de fases, ya lo sincronizó syncSensorAndSwitchFamilies
      const isExternalParent =
        mainComp.category === 'limit_switch' ||
        mainComp.category === 'selector_switch' ||
        mainComp.category === 'phase_failure_relay' ||
        mainComp.category === 'emergency_stop' ||
        mainComp.category.startsWith('pushbutton') ||
        familyNodes.some((fn) => !fn.linkedTag && fn.tag === rootTag && (fn.category === 'limit_switch' || fn.category === 'selector_switch' || fn.category === 'phase_failure_relay'));
      if (isExternalParent) continue;
      evaluatedFamilies.add(rootTag);
      const isTimer = Boolean(timerComp);

      const anyCoilClosedLoop = familyNodes.some((fn) => {
        const a1P = potentials.get(`${fn.id}:A1`), a2P = potentials.get(`${fn.id}:A2`);
        const hasPhaseA1 = Boolean(a1P && Array.from(a1P).some((p) => ['L1', 'L2', 'L3', 'DC_POS'].includes(p)));
        const hasReturnA2 = hasExplicitSource ? Boolean(a2P && Array.from(a2P).some((p) => ['N', 'DC_NEG'].includes(p))) : true;
        return hasPhaseA1 && hasReturnA2;
      });
      const hasCoilWire = wires.some((w) => familyNodes.some((fn) => (w.toNode === fn.id && w.toPin === 'A1') || (w.fromNode === fn.id && w.fromPin === 'A1')));
      const energized = !hasShortCircuit && (hasCoilWire ? anyCoilClosedLoop : Boolean(mainComp.state['energized']) || anyCoilClosedLoop);
      if (energized) activeNodes.add(mainComp.id);

      if (isTimer && timerComp) {
        const isOffDelay = timerComp.category === 'timer_off_delay' || timerComp.symbolId === 'coil-timer-off';
        const isStarDelta = timerComp.category === 'timer_star_delta' || timerComp.category === 'timer';
        const delaySec = Math.max(0.1, Number(timerComp.state['delaySec'] || 5));

        if (isOffDelay) {
          const prevDone = Boolean(timerComp.state['done']);
          const prevTiming = Boolean(timerComp.state['timing']);
          if (energized) {
            timerComp.state['timing'] = false;
            timerComp.state['done'] = true;
            timerComp.state['elapsedSec'] = 0;
          } else if (prevDone || prevTiming || (!hasExplicitSource && Boolean(timerComp.state['timing']))) {
            const elapsed = Number(timerComp.state['elapsedSec'] || 0) + (pass === 0 ? dtMs / 1000 : 0);
            if (elapsed >= delaySec) {
              timerComp.state['timing'] = false;
              timerComp.state['done'] = false;
              timerComp.state['elapsedSec'] = 0;
            } else {
              timerComp.state['timing'] = true;
              timerComp.state['done'] = true;
              timerComp.state['elapsedSec'] = Number(elapsed.toFixed(3));
            }
          } else {
            timerComp.state['timing'] = false;
            timerComp.state['done'] = false;
            timerComp.state['elapsedSec'] = 0;
          }
        } else {
          const timingActive = (!hasExplicitSource && Boolean(timerComp.state['timing'])) || energized;
          if (timingActive && !timerComp.state['done']) {
            timerComp.state['timing'] = true;
            const elapsed = Number(timerComp.state['elapsedSec'] || 0) + (pass === 0 ? dtMs / 1000 : 0);
            timerComp.state['elapsedSec'] = Number(elapsed.toFixed(3));
            if (elapsed >= delaySec) {
              timerComp.state['timing'] = false;
              timerComp.state['done'] = true;
              if (isStarDelta) {
                const star = nodes.find((c) => c.state['role'] === 'star');
                const delta = nodes.find((c) => c.state['role'] === 'delta');
                if (star && delta) { star.state['energized'] = false; delta.state['energized'] = true; }
                for (const m of nodes.filter((c) => c.category.startsWith('motor_3ph'))) m.state['startingMode'] = 'delta';
              }
            }
          } else if (!timingActive) {
            timerComp.state['timing'] = false;
            timerComp.state['done'] = false;
            timerComp.state['elapsedSec'] = 0;
          }
        }
        timerComp.state['energized'] = energized;
      }

      const timerDone = Boolean(timerComp?.state['done']);
      for (const fn of familyNodes) {
        if (fn.symbolId === 'timer-contact-nc') {
          fn.state['closed'] = !timerDone;
          fn.state['done'] = timerDone;
          fn.state['energized'] = timerDone;
        } else if (fn.symbolId === 'timer-contact-no') {
          fn.state['closed'] = timerDone;
          fn.state['done'] = timerDone;
          fn.state['energized'] = timerDone;
        } else if (fn.symbolId === 'aux-contact-nc' || fn.symbolId === 'aux-contact-no' || (fn.category === 'auxiliary_relay' && fn.id !== mainComp.id)) {
          const isNC = fn.state['type'] === 'NC' || fn.symbolId === 'aux-contact-nc';
          const sig = isTimer && fn.state['contactMode'] !== 'instantaneous' ? timerDone : energized;
          fn.state['energized'] = sig;
          fn.state['done'] = timerDone;
          fn.state['closed'] = isNC ? !sig : sig;
        } else if (fn.id !== timerComp?.id) {
          fn.state['energized'] = energized;
          fn.state['mainContactsClosed'] = energized;
        }
        if (fn.state['energized'] || (isTimer && timerDone && fn.id === timerComp?.id)) activeNodes.add(fn.id);
      }
    }
    potentials = propagateGraphPotentials(buildConnectivityGraph({ nodes, wires }), sources);
  }

  for (const comp of nodes.filter((n) => n.category === 'pilot_light')) {
    const x1P = potentials.get(`${comp.id}:X1`) || potentials.get(`${comp.id}:1`);
    const x2P = potentials.get(`${comp.id}:X2`) || potentials.get(`${comp.id}:2`);
    const hasPhaseX1 = Boolean(x1P && Array.from(x1P).some((p) => ['L1', 'L2', 'L3', 'DC_POS'].includes(p)));
    const hasReturnX2 = hasExplicitSource ? Boolean(x2P && Array.from(x2P).some((p) => ['N', 'DC_NEG'].includes(p))) : true;
    const lit = !hasShortCircuit && hasPhaseX1 && hasReturnX2;
    comp.state['lit'] = lit;
    if (lit) activeNodes.add(comp.id);
  }

  // 6. Evaluación Física de Motores (3F, 1F y CC)
  const motorStates = evaluateAllMotors(nodes, potentials, hasShortCircuit, faults, activeNodes, dtMs);

  // 7. Relé Térmico y Guardamotor: Integral de Joule (I^2 * t) por Sobrecarga Mecánica, I > Ir o Falta de Fase
  const anyPhaseLoss = Object.values(motorStates).some((m) => m.phaseLoss);
  const anyMechOverload = nodes.some((n) => n.category.startsWith('motor_') && n.state['running'] === true && n.state['mechanicalOverload'] === true);
  const maxMotorCurrentA = Object.values(motorStates).reduce(
    (mx, m) => Math.max(mx, m.rotation !== 'STOPPED' ? m.currentA : 0),
    0
  );
  for (const tr of nodes.filter((n) => (n.category === 'thermal_relay' || n.category === 'motor_breaker_qm') && !n.linkedTag)) {
    const irAmps = Number(tr.state['irAmps'] || tr.ratedCurrentA || 0);
    const overCurrent = irAmps > 0 && maxMotorCurrentA > irAmps * 1.05;
    const overload =
      tr.category === 'thermal_relay'
        ? Boolean(tr.state['overload']) || anyPhaseLoss || anyMechOverload || overCurrent
        : Boolean(tr.state['overload']) || anyPhaseLoss || anyMechOverload || overCurrent;
    const prevHeat = Number(tr.state['thermalAccumulatorJ'] || 0);
    const threshold = Number(tr.state['tripThresholdJ'] || 8);

    if (overload && !tr.state['tripped']) {
      const iRatio = anyPhaseLoss
        ? 2.2
        : overCurrent
          ? Math.max(1.25, Math.min(6, maxMotorCurrentA / irAmps))
          : Number(tr.state['overloadFactor'] || 1.8);
      const nextHeat = prevHeat + iRatio * iRatio * (dtMs / 1000);
      tr.state['thermalAccumulatorJ'] = Number(nextHeat.toFixed(2));
      tr.state['thermalLoadPct'] = Math.min(100, Math.round((nextHeat / threshold) * 100));
      if (nextHeat >= threshold) {
        for (const f of nodes.filter((n) => n.tag === tr.tag || n.linkedTag === tr.tag)) {
          f.state['tripped'] = true;
          if (f.category === 'motor_breaker_qm') f.state['closed'] = false;
        }
        faults.push(`THERMAL_TRIP: Protección térmica ${tr.tag} disparada por sobrecarga I²t`);
        for (const c of nodes.filter((n) => n.category === 'contactor')) {
          c.state['energized'] = false;
          c.state['mainContactsClosed'] = false;
        }
      }
    } else if (!overload && prevHeat > 0 && !tr.state['tripped']) {
      const cooled = Math.max(0, prevHeat - 0.5 * (dtMs / 1000));
      tr.state['thermalAccumulatorJ'] = Number(cooled.toFixed(2));
      tr.state['thermalLoadPct'] = Math.min(100, Math.round((cooled / threshold) * 100));
    }
  }

  // 8. Mapa de potenciales por Pin y por Cable
  const pinPotentials: Record<string, ElectricalPotential> = {};
  for (const [k, set] of potentials.entries()) {
    const arr = Array.from(set);
    pinPotentials[k] = arr.length > 1 ? 'SHORT_CIRCUIT' : arr[0] || 'FLOATING';
  }

  const wirePotentials: Record<number, ElectricalPotential> = {};
  wires.forEach((w, idx) => {
    const pFrom = pinPotentials[`${w.fromNode}:${w.fromPin}`];
    const pTo = pinPotentials[`${w.toNode}:${w.toPin}`];
    wirePotentials[idx] =
      hasShortCircuit && (pFrom === 'SHORT_CIRCUIT' || pTo === 'SHORT_CIRCUIT')
        ? 'SHORT_CIRCUIT'
        : pFrom || pTo || 'FLOATING';
  });

  return {
    hasShortCircuit, faults, activeNodes: Array.from(activeNodes),
    motorStates, pinPotentials, wirePotentials, updatedNetlist: { ...netlist, nodes, wires },
  };
}

export class CircuitSolver {
  constructor(private netlist: Netlist) {}
  public evaluate(dtMs: number = 100): SimulationResult { return simulateStep(this.netlist, dtMs); }
}
