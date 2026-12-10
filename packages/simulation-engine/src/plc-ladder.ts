import type { Component, ElectricalPotential } from '@cad/shared-schemas';

export type PlcContactType = 'NO' | 'NC';
export type PlcCoilMode = 'NORMAL' | 'SET' | 'RESET' | 'TON';

export interface PlcLadderContact {
  address: string; // I1..I8, Q1..Q4, M1..M4, T1..T2
  type: PlcContactType;
}

export interface PlcLadderRung {
  id: string;
  comment: string;
  /** Ramas en paralelo (OR); dentro de cada rama los contactos van en serie (AND) */
  branches: PlcLadderContact[][];
  output: string; // Q1..Q4, M1..M4, T1..T2
  coilMode: PlcCoilMode;
  timerPresetSec?: number;
}

export interface PlcProgramPreset {
  id: string;
  name: string;
  description: string;
  rungs: PlcLadderRung[];
}

export const PLC_INPUT_PINS = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'] as const;
export const PLC_OUTPUT_PINS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export function createDefaultPlcProgram(): PlcLadderRung[] {
  return [
    {
      id: 'rung-1',
      comment: 'Marcha (I1) + Paro hardware NC (S0 -> I2 NA) c/ Retención Q1 -> KM1',
      branches: [
        [{ address: 'I1', type: 'NO' }, { address: 'I2', type: 'NO' }],
        [{ address: 'Q1', type: 'NO' }, { address: 'I2', type: 'NO' }],
      ],
      output: 'Q1',
      coilMode: 'NORMAL',
    },
    {
      id: 'rung-2',
      comment: 'Temporizador TON T1 (2s cuando Q1 marcha)',
      branches: [[{ address: 'Q1', type: 'NO' }]],
      output: 'T1',
      coilMode: 'TON',
      timerPresetSec: 2,
    },
    {
      id: 'rung-3',
      comment: 'Salida Q2 tras temporizado T1 -> Piloto H1',
      branches: [[{ address: 'T1', type: 'NO' }]],
      output: 'Q2',
      coilMode: 'NORMAL',
    },
    {
      id: 'rung-4',
      comment: 'Sensor campo (I3) -> Salida directa Q3',
      branches: [[{ address: 'I3', type: 'NO' }]],
      output: 'Q3',
      coilMode: 'NORMAL',
    },
  ];
}

export const PLC_PROGRAM_PRESETS: PlcProgramPreset[] = [
  {
    id: 'marcha-paro-ton',
    name: 'Marcha/Paro + Temporizado T1 + Sensor I3',
    description: 'I1 Marcha, S0 NC en I2, auto-retención en Q1, T1 2s -> Q2 y Sensor I3 -> Q3',
    rungs: createDefaultPlcProgram(),
  },
  {
    id: 'arranque-secuencial',
    name: 'Arranque Secuencial Q1 -> T1(3s) -> Q2',
    description: 'Enciende Etapa 1 (Q1), cuenta 3s en T1 y habilita Etapa 2 (Q2) y Piloto Q3',
    rungs: [
      {
        id: 'rung-s1',
        comment: 'Habilitación Maestra (I1 // Q1) con Paro S0 NC en I2',
        branches: [
          [{ address: 'I1', type: 'NO' }, { address: 'I2', type: 'NO' }],
          [{ address: 'Q1', type: 'NO' }, { address: 'I2', type: 'NO' }],
        ],
        output: 'Q1',
        coilMode: 'NORMAL',
      },
      {
        id: 'rung-s2',
        comment: 'Temporizador Escalonado T1 (3.0 s)',
        branches: [[{ address: 'Q1', type: 'NO' }]],
        output: 'T1',
        coilMode: 'TON',
        timerPresetSec: 3,
      },
      {
        id: 'rung-s3',
        comment: 'Etapa 2 Q2 activada por T1',
        branches: [[{ address: 'T1', type: 'NO' }]],
        output: 'Q2',
        coilMode: 'NORMAL',
      },
      {
        id: 'rung-s4',
        comment: 'Alarma Paro / Reposición (Q1 NC)',
        branches: [[{ address: 'Q1', type: 'NC' }]],
        output: 'Q3',
        coilMode: 'NORMAL',
      },
    ],
  },
  {
    id: 'bomba-alternancia',
    name: 'Control Cisterna Automático (Boya I3 + Emerg I2)',
    description: 'Nivel bajo I3 activa Bomba Q1 y luz marcha Q2; sensor seguridad I4 detiene y señala Q4',
    rungs: [
      {
        id: 'rung-b1',
        comment: 'Nivel bajo I3 activa Bomba Q1 si no hay falla I4 NC',
        branches: [[{ address: 'I3', type: 'NO' }, { address: 'I2', type: 'NC' }, { address: 'I4', type: 'NC' }]],
        output: 'Q1',
        coilMode: 'NORMAL',
      },
      {
        id: 'rung-b2',
        comment: 'Piloto Marcha Bomba Q2',
        branches: [[{ address: 'Q1', type: 'NO' }]],
        output: 'Q2',
        coilMode: 'NORMAL',
      },
      {
        id: 'rung-b3',
        comment: 'Alarma Sobrepresión/Nivel I4 -> Q4',
        branches: [[{ address: 'I4', type: 'NO' }]],
        output: 'Q4',
        coilMode: 'NORMAL',
      },
    ],
  },
];

function isLivePhase(set?: Set<ElectricalPotential>): boolean {
  if (!set) return false;
  return set.has('L1') || set.has('L2') || set.has('L3') || set.has('DC_POS');
}

function isReturnZero(set?: Set<ElectricalPotential>): boolean {
  if (!set) return false;
  return set.has('N') || set.has('DC_NEG');
}

export function evaluatePlcModule(
  comp: Component,
  potentials: Map<string, Set<ElectricalPotential>>,
  dtMs: number,
  advanceTimers: boolean
): void {
  const powered =
    isLivePhase(potentials.get(`${comp.id}:L1`)) &&
    isReturnZero(potentials.get(`${comp.id}:N`));

  const inputs: Record<string, boolean> = {};
  for (const pin of PLC_INPUT_PINS) {
    inputs[pin] = powered && isLivePhase(potentials.get(`${comp.id}:${pin}`));
  }

  const prevOutputs = ((comp.state['outputs'] as Record<string, boolean>) || {});
  const prevMarkers = ((comp.state['markers'] as Record<string, boolean>) || {});
  const prevTimers = ((comp.state['timers'] as Record<string, { elapsedSec: number; done: boolean }>) || {});

  const rungs: PlcLadderRung[] =
    Array.isArray(comp.state['ladderRungs']) && (comp.state['ladderRungs'] as PlcLadderRung[]).length > 0
      ? (comp.state['ladderRungs'] as PlcLadderRung[])
      : createDefaultPlcProgram();

  if (!powered) {
    comp.state['powered'] = false;
    comp.state['inputs'] = inputs;
    comp.state['outputs'] = { Q1: false, Q2: false, Q3: false, Q4: false };
    comp.state['markers'] = { M1: false, M2: false, M3: false, M4: false };
    comp.state['timers'] = {
      T1: { elapsedSec: 0, done: false },
      T2: { elapsedSec: 0, done: false },
    };
    comp.state['ladderRungs'] = rungs;
    comp.state['energized'] = false;
    return;
  }

  const outputs: Record<string, boolean> = {
    Q1: Boolean(prevOutputs.Q1),
    Q2: Boolean(prevOutputs.Q2),
    Q3: Boolean(prevOutputs.Q3),
    Q4: Boolean(prevOutputs.Q4),
  };
  const markers: Record<string, boolean> = {
    M1: Boolean(prevMarkers.M1),
    M2: Boolean(prevMarkers.M2),
    M3: Boolean(prevMarkers.M3),
    M4: Boolean(prevMarkers.M4),
  };
  const timers: Record<string, { elapsedSec: number; done: boolean }> = {
    T1: { ...(prevTimers.T1 || { elapsedSec: 0, done: false }) },
    T2: { ...(prevTimers.T2 || { elapsedSec: 0, done: false }) },
  };

  const readAddr = (addr: string): boolean => {
    if (addr.startsWith('I')) return Boolean(inputs[addr]);
    if (addr.startsWith('Q')) return Boolean(outputs[addr]);
    if (addr.startsWith('M')) return Boolean(markers[addr]);
    if (addr.startsWith('T')) return Boolean(timers[addr]?.done);
    return false;
  };

  const writeAddr = (addr: string, val: boolean) => {
    if (addr.startsWith('Q')) outputs[addr] = val;
    else if (addr.startsWith('M')) markers[addr] = val;
  };

  for (const rung of rungs) {
    const rungEnergized =
      rung.branches.length > 0 &&
      rung.branches.some((branch) =>
        branch.length > 0 &&
        branch.every((c) => {
          const raw = readAddr(c.address);
          return c.type === 'NC' ? !raw : raw;
        })
      );

    if (rung.coilMode === 'TON' || rung.output.startsWith('T')) {
      const preset = Math.max(0.2, Number(rung.timerPresetSec ?? 2));
      const cur = timers[rung.output] || { elapsedSec: 0, done: false };
      if (!rungEnergized) {
        timers[rung.output] = { elapsedSec: 0, done: false };
      } else {
        const nextElapsed = advanceTimers ? cur.elapsedSec + dtMs / 1000 : cur.elapsedSec;
        const done = nextElapsed >= preset;
        timers[rung.output] = {
          elapsedSec: Number(Math.min(preset, nextElapsed).toFixed(2)),
          done,
        };
      }
    } else if (rung.coilMode === 'SET') {
      if (rungEnergized) writeAddr(rung.output, true);
    } else if (rung.coilMode === 'RESET') {
      if (rungEnergized) writeAddr(rung.output, false);
    } else {
      writeAddr(rung.output, rungEnergized);
    }
  }

  comp.state['powered'] = true;
  comp.state['energized'] = true;
  comp.state['inputs'] = inputs;
  comp.state['outputs'] = outputs;
  comp.state['markers'] = markers;
  comp.state['timers'] = timers;
  comp.state['ladderRungs'] = rungs;
}
