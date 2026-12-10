import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NetlistSchema, type Netlist } from '../packages/shared-schemas/src/index';
import { simulateStep, generatePanelLayout } from '../packages/simulation-engine/src/index';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadCircuit(filename: string): Netlist {
  const filePath = path.resolve(__dirname, 'golden-circuits', filename);
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  return NetlistSchema.parse(raw);
}

describe('Golden Circuits & Simulation Engine Integration', () => {
  it('01-arranque-directo: enclava KM1 y gira motor en CW', () => {
    const netlist = loadCircuit('01-arranque-directo.json');
    const result = simulateStep(netlist, 100);

    expect(result.hasShortCircuit).toBe(false);
    expect(result.activeNodes).toContain('km1');
    expect(result.motorStates['m1']?.rotation).toBe('CW');
    expect(result.motorStates['m1']?.connection).toBe('DIRECT');

    const auxContact = result.updatedNetlist.nodes.find((n) => n.id === 'km1_aux');
    expect(auxContact?.state['closed']).toBe(true);
  });

  it('02-inversion-giro-corto: detecta SHORT_CIRCUIT y dispara guardamotor', () => {
    const netlist = loadCircuit('02-inversion-giro-corto.json');
    const result = simulateStep(netlist, 100);

    expect(result.hasShortCircuit).toBe(true);
    expect(result.faults.some((f) => f.includes('SHORT_CIRCUIT'))).toBe(true);

    const qm1 = result.updatedNetlist.nodes.find((n) => n.id === 'qm1');
    expect(qm1?.state['tripped']).toBe(true);
    expect(qm1?.state['closed']).toBe(false);
  });

  it('03-estrella-triangulo: transiciona de estrella a triángulo tras temporizador KT1', () => {
    const netlist = loadCircuit('03-estrella-triangulo.json');

    // Paso 1: Con temporizador en curso (2s + 1s = 3s < 5s) -> Conexión Estrella
    const step1 = simulateStep(netlist, 1000);
    expect(step1.motorStates['m1']?.connection).toBe('STAR');

    // Paso 2: Finaliza temporizador (transcurren 4s adicionales -> 7s >= 5s) -> Conexión Triángulo
    const step2 = simulateStep(step1.updatedNetlist, 4000);
    expect(step2.motorStates['m1']?.connection).toBe('DELTA');
    expect(step2.updatedNetlist.nodes.find((n) => n.id === 'km2')?.state['energized']).toBe(true);
    expect(step2.updatedNetlist.nodes.find((n) => n.id === 'km3')?.state['energized']).toBe(false);
  });

  it('Armado de Tableros: ubica elementos con reserva mínima del 25% y zonificación térmica', () => {
    const netlist = loadCircuit('01-arranque-directo.json');
    const layout = generatePanelLayout(netlist.nodes);

    expect(layout.cabinetWidthMm).toBeGreaterThanOrEqual(400);
    expect(layout.cabinetHeightMm).toBeGreaterThanOrEqual(600);
    expect(layout.dinRails.length).toBe(4);

    for (const rail of layout.dinRails) {
      expect(rail.freeSpacePercent).toBeGreaterThanOrEqual(25);
    }

    const rail1 = layout.dinRails.find((r) => r.railId === 1);
    expect(rail1?.mountedComponents.some((m) => m.componentId === 'qm1')).toBe(true);

    const rail2 = layout.dinRails.find((r) => r.railId === 2);
    expect(rail2?.mountedComponents.some((m) => m.componentId === 'km1')).toBe(true);
  });
});
