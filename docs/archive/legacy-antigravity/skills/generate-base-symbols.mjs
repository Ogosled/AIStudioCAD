import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SVG_DIR = path.resolve(__dirname, '../../packages/symbol-assets/svg');
const META_DIR = path.resolve(__dirname, '../../packages/symbol-assets/meta');

const p = (id, label, x, y, type = 'control') => ({ id, label, x, y, type });

const SYMBOLS = [
  {
    id: 'power-source-3ph', name: 'Alimentación Trifásica L1-L2-L3-N-PE', category: 'power_source_ac',
    dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming',
    pins: [p('L1', 'L1', 10, 40, 'power'), p('L2', 'L2', 30, 40, 'power'), p('L3', 'L3', 50, 40, 'power'), p('N', 'N', 70, 40, 'neutral'), p('PE', 'PE', 90, 40, 'pe')],
  },
  {
    id: 'power-source-dc', name: 'Fuente Alimentación CC +24V / 0V', category: 'power_source_dc',
    dinWidthMm: 54, powerLossW: 8.5, thermalZone: 'control_logic',
    pins: [p('L1', 'L1', 10, 0, 'power'), p('N', 'N', 50, 0, 'neutral'), p('DC_POS', '+24V', 10, 60), p('DC_NEG', '0V', 50, 60)],
  },
  {
    id: 'motor-breaker-qm', name: 'Guardamotor Magnetotérmico QM', category: 'motor_breaker_qm',
    dinWidthMm: 45, powerLossW: 6.0, thermalZone: 'protection',
    pins: [
      p('1', '1/L1', 10, 0, 'power'), p('2', '2/T1', 10, 80, 'power'),
      p('3', '3/L2', 30, 0, 'power'), p('4', '4/T2', 30, 80, 'power'),
      p('5', '5/L3', 50, 0, 'power'), p('6', '6/T3', 50, 80, 'power'),
      p('13', '13', 70, 0), p('14', '14', 70, 80), p('21', '21', 90, 0), p('22', '22', 90, 80),
    ],
  },
  {
    id: 'contactor-3p', name: 'Contactor de Fuerza Tripolar + Aux + Bobina', category: 'contactor',
    dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching',
    pins: [
      p('1', '1/L1', 10, 0, 'power'), p('2', '2/T1', 10, 80, 'power'),
      p('3', '3/L2', 30, 0, 'power'), p('4', '4/T2', 30, 80, 'power'),
      p('5', '5/L3', 50, 0, 'power'), p('6', '6/T3', 50, 80, 'power'),
      p('13', '13', 70, 0), p('14', '14', 70, 80), p('A1', 'A1', 90, 0), p('A2', 'A2', 90, 80),
    ],
  },
  {
    id: 'thermal-relay', name: 'Relé Térmico de Sobrecarga (Fuerza + 95/96 + 97/98)', category: 'thermal_relay',
    dinWidthMm: 45, powerLossW: 5.5, thermalZone: 'power_switching',
    pins: [
      p('1', '1/L1', 10, 0, 'power'), p('2', '2/T1', 10, 80, 'power'),
      p('3', '3/L2', 30, 0, 'power'), p('4', '4/T2', 30, 80, 'power'),
      p('5', '5/L3', 50, 0, 'power'), p('6', '6/T3', 50, 80, 'power'),
      p('95', '95(NC)', 70, 0), p('96', '96(NC)', 70, 80), p('97', '97(NA)', 90, 0), p('98', '98(NA)', 90, 80),
    ],
  },
  {
    id: 'coil-a1-a2', name: 'Bobina de Contactor / Relé (A1-A2)', category: 'contactor',
    dinWidthMm: 0, powerLossW: 2.5, thermalZone: 'control_logic',
    pins: [p('A1', 'A1', 20, 0), p('A2', 'A2', 20, 60)],
  },
  {
    id: 'aux-contact-no', name: 'Contacto Auxiliar NA (13-14)', category: 'auxiliary_relay',
    dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic',
    pins: [p('13', '13', 20, 0), p('14', '14', 20, 60)],
  },
  {
    id: 'aux-contact-nc', name: 'Contacto Auxiliar NC (21-22)', category: 'auxiliary_relay',
    dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic',
    pins: [p('21', '21', 20, 0), p('22', '22', 20, 60)],
  },
  {
    id: 'timer-on-delay', name: 'Temporizador KT (A1-A2, 55-56 NC, 67-68 NA)', category: 'timer',
    dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic',
    pins: [p('A1', 'A1', 10, 0), p('A2', 'A2', 10, 60), p('55', '55', 40, 0), p('56', '56', 40, 60), p('67', '67', 70, 0), p('68', '68', 70, 60)],
  },
  {
    id: 'pushbutton-no', name: 'Pulsador de Marcha NA (13-14)', category: 'pushbutton_no',
    dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic',
    pins: [p('13', '3/13', 20, 0), p('14', '4/14', 20, 60)],
  },
  {
    id: 'pushbutton-nc', name: 'Pulsador de Parada NC (1-2)', category: 'pushbutton_nc',
    dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic',
    pins: [p('1', '1/21', 20, 0), p('2', '2/22', 20, 60)],
  },
  {
    id: 'emergency-stop', name: 'Parada de Emergencia NC (1-2)', category: 'emergency_stop',
    dinWidthMm: 40, powerLossW: 0.1, thermalZone: 'control_logic',
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 60)],
  },
  {
    id: 'limit-switch', name: 'Final de Carrera (13-14 NA / 21-22 NC)', category: 'limit_switch',
    dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals',
    pins: [p('13', '13', 10, 0), p('14', '14', 10, 60), p('21', '21', 50, 0), p('22', '22', 50, 60)],
  },
  {
    id: 'pilot-light', name: 'Piloto Luminoso LED (X1-X2)', category: 'pilot_light',
    dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic',
    pins: [p('X1', 'X1', 20, 0), p('X2', 'X2', 20, 60)],
  },
  {
    id: 'motor-3ph-3t', name: 'Motor Trifásico 3 Bornes (U1-V1-W1-PE)', category: 'motor_3ph',
    dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals',
    pins: [p('U1', 'U1', 10, 0, 'power'), p('V1', 'V1', 30, 0, 'power'), p('W1', 'W1', 50, 0, 'power'), p('PE', 'PE', 70, 0, 'pe')],
  },
  {
    id: 'motor-3ph-6t', name: 'Motor Trifásico 6 Bornes (U1..W2)', category: 'motor_3ph_ind',
    dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals',
    pins: [
      p('U1', 'U1', 10, 0, 'power'), p('V1', 'V1', 30, 0, 'power'), p('W1', 'W1', 50, 0, 'power'), p('PE', 'PE', 70, 0, 'pe'),
      p('U2', 'U2', 10, 80, 'power'), p('V2', 'V2', 30, 80, 'power'), p('W2', 'W2', 50, 80, 'power'),
    ],
  },
  {
    id: 'motor-1ph', name: 'Motor Monofásico (U1-U2-Z1-Z2-PE)', category: 'motor_1ph',
    dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals',
    pins: [p('U1', 'U1', 10, 0, 'power'), p('U2', 'U2', 30, 0, 'neutral'), p('Z1', 'Z1', 50, 0, 'power'), p('Z2', 'Z2', 70, 0, 'neutral'), p('PE', 'PE', 40, 80, 'pe')],
  },
  {
    id: 'motor-dc', name: 'Motor CC (A1-A2, E1-E2)', category: 'motor_dc',
    dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals',
    pins: [p('A1', 'A1', 10, 0, 'power'), p('A2', 'A2', 30, 0, 'power'), p('E1', 'E1', 50, 0), p('E2', 'E2', 70, 0)],
  },
];

fs.mkdirSync(SVG_DIR, { recursive: true });
fs.mkdirSync(META_DIR, { recursive: true });

for (const sym of SYMBOLS) {
  fs.writeFileSync(path.join(META_DIR, `${sym.id}.meta.json`), JSON.stringify(sym, null, 2), 'utf-8');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" stroke="currentColor" fill="none" stroke-width="2"><rect x="4" y="10" width="92" height="60" rx="4"/><text x="50" y="45" text-anchor="middle" font-size="10" stroke="none" fill="currentColor">${sym.id}</text></svg>`;
  fs.writeFileSync(path.join(SVG_DIR, `${sym.id}.svg`), svg, 'utf-8');
}
console.log(`✅ Generated ${SYMBOLS.length} IEC 60617 symbols.`);
