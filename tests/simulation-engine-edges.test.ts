import { describe, it, expect } from 'vitest';
import type { Component, Netlist } from '@cad/shared-schemas';
import {
  CircuitSolver,
  PLC_INPUT_PINS,
  PLC_OUTPUT_PINS,
  PLC_PROGRAM_PRESETS,
  buildConnectivityGraph,
  createDefaultPlcProgram,
  evaluateAllMotors,
  evaluatePlcModule,
  extractPotentialSources,
  isComponentConducting,
  propagateGraphPotentials,
  simulateStep,
} from '../packages/simulation-engine/src/index';

function makeComp(
  id: string,
  tag: string,
  category: Component['category'],
  state: Record<string, unknown> = {},
  extra: Partial<Component> = {}
): Component {
  return {
    id,
    tag,
    category,
    state,
    dinWidthMm: 45,
    powerLossW: 2,
    thermalZone: 'control_logic',
    ...extra,
  };
}

describe('Motor de Simulación: Casos Límite, Grafo, Motores y PLC Ladder', () => {
  it('Netlist vacío y circuito desconectado: cero fallas, sin NaN ni excepciones', () => {
    const empty: Netlist = { name: 'Vacío', nodes: [], wires: [] };
    const res = simulateStep(empty, 100);
    expect(res.hasShortCircuit).toBe(false);
    expect(res.faults).toEqual([]);
    expect(res.activeNodes).toEqual([]);
    expect(res.motorStates).toEqual({});

    const solver = new CircuitSolver(empty);
    expect(solver.evaluate(50).hasShortCircuit).toBe(false);

    // Motor y bobina aislados sin fuente ni retorno Neutro
    const isolated: Netlist = {
      nodes: [
        makeComp('m1', 'M1', 'motor_3ph_ind', {}, { thermalZone: 'power_switching' }),
        makeComp('km1', 'KM1', 'contactor', { energized: false, mainContactsClosed: false }),
      ],
      wires: [],
    };
    const resIso = simulateStep(isolated, 100);
    expect(resIso.motorStates['m1'].rotation).toBe('STOPPED');
    expect(resIso.motorStates['m1'].currentA).toBe(0);
    expect(resIso.motorStates['m1'].rpm).toBe(0);
    expect(resIso.faults).toEqual([]);
  });

  it('isComponentConducting y grafo: estados de pulsadores, fin de carrera y fallo de fuente', () => {
    expect(isComponentConducting(makeComp('p1', 'S0', 'emergency_stop', { pressed: false }))).toBe(true);
    expect(isComponentConducting(makeComp('p1', 'S0', 'emergency_stop', { pressed: true }))).toBe(false);
    expect(isComponentConducting(makeComp('p2', 'S1', 'pushbutton_no', { pressed: true }))).toBe(true);
    expect(isComponentConducting(makeComp('b1', 'Q1', 'mcb_3p', { closed: true, tripped: true }))).toBe(false);
    expect(isComponentConducting(makeComp('fc1', 'FC1', 'limit_switch', { type: 'NC', actuated: false }))).toBe(true);
    expect(isComponentConducting(makeComp('fc1', 'FC1', 'limit_switch', { type: 'NC', actuated: true }))).toBe(false);

    const netlist: Netlist = {
      nodes: [
        makeComp('src', 'F1', 'power_source_ac', {}),
        makeComp('q1', 'Q1', 'mcb_3p', { closed: true }),
      ],
      wires: [
        { fromNode: 'src', fromPin: 'L1', toNode: 'q1', toPin: '1' },
        { fromNode: 'src', fromPin: 'L2', toNode: 'q1', toPin: '3' },
      ],
    };
    const adj = buildConnectivityGraph(netlist);
    const sources = extractPotentialSources(netlist.nodes);
    const pots = propagateGraphPotentials(adj, sources);
    expect(pots.get('q1:2')?.has('L1')).toBe(true);
    expect(pots.get('q1:4')?.has('L2')).toBe(true);
    expect(pots.get('q1:6')).toBeUndefined();
  });

  it('evaluateAllMotors: pérdida de fase y sobrecarga mecánica reportan falla e incrementan corriente', () => {
    const motor = makeComp('m1', 'M1', 'motor_3ph_ind', { nominalRpm: 1480 }, { ratedCurrentA: 10 });
    const faults: string[] = [];
    const active = new Set<string>();
    const pots = new Map<string, Set<'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'DC_POS' | 'DC_NEG' | 'FLOATING' | 'SHORT_CIRCUIT'>>([
      ['m1:U1', new Set(['L1'])],
      ['m1:V1', new Set(['L2'])],
      // Falta W1 (2 fases)
    ]);
    const resLoss = evaluateAllMotors([motor], pots, false, faults, active);
    expect(resLoss['m1'].phaseLoss).toBe(true);
    expect(resLoss['m1'].rotation).toBe('STOPPED');
    expect(resLoss['m1'].currentA).toBe(18);
    expect(faults.some((f) => f.includes('PHASE_LOSS'))).toBe(true);

    // 3 fases + sobrecarga mecánica
    pots.set('m1:W1', new Set(['L3']));
    motor.state['mechanicalOverload'] = true;
    const faults2: string[] = [];
    const resOverload = evaluateAllMotors([motor], pots, false, faults2, new Set());
    expect(resOverload['m1'].rotation).toBe('CW');
    expect(resOverload['m1'].currentA).toBe(18.5);
    expect(resOverload['m1'].rpm).toBeLessThan(1480);
  });

  it('evaluatePlcModule: modos NORMAL, SET, RESET, contacto NC, TON y pérdida de alimentación', () => {
    expect(PLC_INPUT_PINS).toHaveLength(8);
    expect(PLC_OUTPUT_PINS).toHaveLength(4);
    expect(createDefaultPlcProgram().length).toBe(4);
    expect(PLC_PROGRAM_PRESETS.length).toBeGreaterThanOrEqual(2);

    const plc = makeComp('u1', 'PLC1', 'plc_module', {
      ladderRungs: [
        { id: 'r1', comment: 'Latch Q1', branches: [[{ address: 'I1', type: 'NO' }]], output: 'Q1', coilMode: 'SET' },
        { id: 'r2', comment: 'Reset Q1', branches: [[{ address: 'I2', type: 'NO' }]], output: 'Q1', coilMode: 'RESET' },
        { id: 'r3', comment: 'TON T1', branches: [[{ address: 'Q1', type: 'NO' }, { address: 'I3', type: 'NC' }]], output: 'T1', coilMode: 'TON', timerPresetSec: 1.5 },
        { id: 'r4', comment: 'Out Q2', branches: [[{ address: 'T1', type: 'NO' }]], output: 'Q2', coilMode: 'NORMAL' },
      ],
    });

    const pots = new Map<string, Set<'L1' | 'N'>>([
      ['u1:L1', new Set(['L1'])],
      ['u1:N', new Set(['N'])],
      ['u1:I1', new Set(['L1'])],
    ]);

    // Tick 1: I1=ON -> SET Q1, T1 empieza a contar 0.8s (aún no termina)
    evaluatePlcModule(plc, pots, 800, true);
    expect((plc.state['outputs'] as Record<string, boolean>).Q1).toBe(true);
    expect((plc.state['outputs'] as Record<string, boolean>).Q2).toBe(false);

    // Tick 2: I1=OFF -> Q1 se mantiene memorizada por SET, T1 completa 1.6s >= 1.5s -> Q2=ON
    pots.delete('u1:I1');
    evaluatePlcModule(plc, pots, 800, true);
    expect((plc.state['outputs'] as Record<string, boolean>).Q1).toBe(true);
    expect((plc.state['timers'] as Record<string, { done: boolean }>).T1.done).toBe(true);
    expect((plc.state['outputs'] as Record<string, boolean>).Q2).toBe(true);

    // Tick 3: I3=ON rompe rama NC de T1 -> T1 reinicia y apaga Q2
    pots.set('u1:I3', new Set(['L1']));
    evaluatePlcModule(plc, pots, 100, true);
    expect((plc.state['timers'] as Record<string, { elapsedSec: number; done: boolean }>).T1.done).toBe(false);
    expect((plc.state['timers'] as Record<string, { elapsedSec: number; done: boolean }>).T1.elapsedSec).toBe(0);
    expect((plc.state['outputs'] as Record<string, boolean>).Q2).toBe(false);

    // Tick 4: I2=ON -> RESET Q1
    pots.delete('u1:I3');
    pots.set('u1:I2', new Set(['L1']));
    evaluatePlcModule(plc, pots, 100, true);
    expect((plc.state['outputs'] as Record<string, boolean>).Q1).toBe(false);

    // Sin alimentación L1 -> apaga PLC completamente
    pots.delete('u1:L1');
    evaluatePlcModule(plc, pots, 100, true);
    expect(plc.state['powered']).toBe(false);
    expect(plc.state['energized']).toBe(false);
  });
});
