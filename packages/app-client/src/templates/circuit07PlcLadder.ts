import type { CircuitTemplate } from './templateTypes';
import { createDefaultPlcProgram } from '@cad/simulation-engine';

export const circuit07PlcLadder: CircuitTemplate = {
  id: '07-plc-ladder-logo',
  title: '7) Automatismo con PLC / Relé Programable (LOGO! / Zelio)',
  subtitle: 'Fuerza 3F + PLC 8I/4Q con lógica Ladder editable (Marcha I1, Paro S0->I2, Sensor B1->I3, TON T1->Q2)',
  netlist: {
    name: '07-plc-ladder-logo',
    description: 'Esquema con PLC modular IEC 61131-3 cableado a pulsadores S1/S0, sensor B1 y contactor KM1',
    sheets: [{ id: 'sheet-1', name: 'Hoja 1: Fuerza + PLC Ladder' }],
    nodes: [
      { id: 'src', tag: 'RED_3F', category: 'power_source_ac', symbolId: 'power-source-3ph', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 140, y: 20 },
      { id: 'qm1', tag: 'Q1', category: 'motor_breaker_qm', symbolId: 'motor-breaker-qm', state: { closed: true, irAmps: 10 }, dinWidthMm: 45, powerLossW: 5.0, thermalZone: 'protection', x: 140, y: 120 },
      { id: 'km1', tag: 'KM1', category: 'contactor', symbolId: 'contactor-3p', state: { energized: false, mainContactsClosed: false }, dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching', x: 140, y: 240 },
      { id: 'f1', tag: 'F1', category: 'thermal_relay', symbolId: 'thermal-relay', state: { tripped: false, overload: false, irAmps: 9.0, tripThresholdJ: 10 }, dinWidthMm: 45, powerLossW: 3.5, thermalZone: 'power_switching', mountType: 'coupled_to_parent', x: 140, y: 360 },
      { id: 'm1', tag: 'M1', category: 'motor_3ph', symbolId: 'motor-3ph-3t', state: { running: false, nominalCurrentA: 9.0, powerKw: 4.0, voltageV: 380, nominalRpm: 1450 }, ratedCurrentA: 9.0, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 140, y: 480 },

      { id: 'l_ctrl', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 420, y: 20 },
      { id: 'q2', tag: 'Q2', category: 'mcb_1p', symbolId: 'mcb-1p', state: { closed: true, irAmps: 6 }, dinWidthMm: 18, powerLossW: 1.5, thermalZone: 'protection', x: 430, y: 80 },

      { id: 's_emg', tag: 'S_EMG', category: 'emergency_stop', symbolId: 'emergency-stop', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 450, y: 160 },
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 530, y: 160 },
      { id: 's0', tag: 'S0', category: 'pushbutton_nc', symbolId: 'pushbutton-nc', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 610, y: 160 },
      { id: 'b1', tag: 'B1', category: 'limit_switch', symbolId: 'sensor-inductive', state: { type: 'NO', actuated: false, closed: false }, dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 690, y: 160 },

      {
        id: 'plc1',
        tag: 'PLC1',
        category: 'plc_module',
        symbolId: 'plc-mini-relay',
        state: {
          powered: true,
          inputs: {},
          outputs: { Q1: false, Q2: false, Q3: false, Q4: false },
          markers: {},
          timers: { T1: { elapsedSec: 0, done: false }, T2: { elapsedSec: 0, done: false } },
          ladderRungs: createDefaultPlcProgram(),
        },
        dinWidthMm: 72,
        powerLossW: 4.0,
        thermalZone: 'control_logic',
        mountType: 'din_rail',
        x: 520,
        y: 280,
      },

      { id: 'km1_coil', tag: 'KM1', linkedTag: 'KM1', category: 'contactor', symbolId: 'coil-a1-a2', state: { energized: false, coilVoltage: '220V CA' }, dinWidthMm: 0, powerLossW: 2.0, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 520, y: 450 },
      { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 600, y: 450 },
      { id: 'h2', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'amber', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 680, y: 450 },
      { id: 'n_ctrl', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', x: 540, y: 540 },
    ],
    wires: [
      { fromNode: 'src', fromPin: 'L1', toNode: 'qm1', toPin: '1' },
      { fromNode: 'src', fromPin: 'L2', toNode: 'qm1', toPin: '3' },
      { fromNode: 'src', fromPin: 'L3', toNode: 'qm1', toPin: '5' },
      { fromNode: 'qm1', fromPin: '2', toNode: 'km1', toPin: '1' },
      { fromNode: 'qm1', fromPin: '4', toNode: 'km1', toPin: '3' },
      { fromNode: 'qm1', fromPin: '6', toNode: 'km1', toPin: '5' },
      { fromNode: 'km1', fromPin: '2', toNode: 'f1', toPin: '1' },
      { fromNode: 'km1', fromPin: '4', toNode: 'f1', toPin: '3' },
      { fromNode: 'km1', fromPin: '6', toNode: 'f1', toPin: '5' },
      { fromNode: 'f1', fromPin: '2', toNode: 'm1', toPin: 'U1' },
      { fromNode: 'f1', fromPin: '4', toNode: 'm1', toPin: 'V1' },
      { fromNode: 'f1', fromPin: '6', toNode: 'm1', toPin: 'W1' },
      { fromNode: 'src', fromPin: 'PE', toNode: 'm1', toPin: 'PE' },

      { fromNode: 'l_ctrl', fromPin: 'L1', toNode: 'q2', toPin: '1' },
      { fromNode: 'q2', fromPin: '2', toNode: 'plc1', toPin: 'L1' },
      { fromNode: 'q2', fromPin: '2', toNode: 's_emg', toPin: '1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 's1', toPin: '3' },
      { fromNode: 's_emg', fromPin: '2', toNode: 's0', toPin: '1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 'b1', toPin: '13' },

      { fromNode: 's1', fromPin: '4', toNode: 'plc1', toPin: 'I1' },
      { fromNode: 's0', fromPin: '2', toNode: 'plc1', toPin: 'I2' },
      { fromNode: 'b1', fromPin: '14', toNode: 'plc1', toPin: 'I3' },

      { fromNode: 's_emg', fromPin: '2', toNode: 'plc1', toPin: 'Q1.1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 'plc1', toPin: 'Q2.1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 'plc1', toPin: 'Q3.1' },

      { fromNode: 'plc1', fromPin: 'Q1.2', toNode: 'km1_coil', toPin: 'A1' },
      { fromNode: 'plc1', fromPin: 'Q2.2', toNode: 'h1', toPin: 'X1' },
      { fromNode: 'plc1', fromPin: 'Q3.2', toNode: 'h2', toPin: 'X1' },

      { fromNode: 'plc1', fromPin: 'N', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'km1_coil', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h1', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h2', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
    ],
  },
};
