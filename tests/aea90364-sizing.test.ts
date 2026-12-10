import { describe, it, expect } from 'vitest';
import type { Netlist } from '@cad/shared-schemas';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import { createDefaultRooms } from '../packages/app-client/src/lighting/lightingTypes';
import { autoPlaceAllRooms } from '../packages/app-client/src/lighting/lightingEngine';
import {
  auditActiveNetlistAea,
  auditLightingRoomsAea,
  calculateCircuitAea,
  type AeaCalculationInput,
} from '../packages/app-client/src/sizing/aea90364Engine';

const BASE_INPUT: AeaCalculationInput = {
  phases: '3F',
  powerKw: 5.5,
  voltageV: 380,
  cosPhi: 0.85,
  efficiency: 0.9,
  lengthM: 25,
  material: 'Cu',
  insulation: 'PVC_70',
  method: 'B1',
  ambientTempC: 35,
  groupingCircuits: 1,
  trafoKva: 315,
  circuitKind: 'motor',
  breakerCurve: 'D',
};

describe('Cálculo Eléctrico AEA 90364 / IRAM NM 247-3', () => {
  it('Límites de caída de tensión (3% iluminación vs 5% motor/general) y selección automática de sección', () => {
    const lightingRes = calculateCircuitAea({
      ...BASE_INPUT,
      phases: '1F',
      voltageV: 220,
      powerKw: 1.8,
      circuitKind: 'lighting',
      breakerCurve: 'C',
      lengthM: 20,
    });
    expect(lightingRes.maxDeltaVPercent).toBe(3.0);
    expect(lightingRes.overallOk).toBe(true);
    expect(lightingRes.sectionMm2).toBeGreaterThanOrEqual(1.5);

    const motorShort = calculateCircuitAea(BASE_INPUT);
    const motorLong = calculateCircuitAea({ ...BASE_INPUT, lengthM: 180 });
    expect(motorShort.maxDeltaVPercent).toBe(5.0);
    expect(motorLong.deltaVPercent).toBeLessThanOrEqual(5.0);
    expect(motorLong.sectionMm2).toBeGreaterThan(motorShort.sectionMm2);
  });

  it('Factores físicos: Cobre vs Aluminio, PVC vs XLPE, temperatura ambiente, agrupamiento e Ik', () => {
    const cuPvc = calculateCircuitAea({ ...BASE_INPUT, forcedSectionMm2: 16 });
    const alPvc = calculateCircuitAea({ ...BASE_INPUT, material: 'Al', forcedSectionMm2: 16 });
    const cuXlpe = calculateCircuitAea({ ...BASE_INPUT, insulation: 'XLPE_90', forcedSectionMm2: 16 });
    const grouped = calculateCircuitAea({ ...BASE_INPUT, groupingCircuits: 5, ambientTempC: 45, forcedSectionMm2: 16 });

    expect(alPvc.izCorrectedA).toBeLessThan(cuPvc.izCorrectedA);
    expect(cuXlpe.izCorrectedA).toBeGreaterThan(cuPvc.izCorrectedA);
    expect(grouped.izCorrectedA).toBeLessThan(cuPvc.izCorrectedA);

    // Trafo grande con sección mínima forzada dispara verificación I²t o alerta ampacidad
    const underSized = calculateCircuitAea({
      ...BASE_INPUT,
      powerKw: 45,
      trafoKva: 1000,
      forcedSectionMm2: 1.5,
      breakerCurve: 'B',
    });
    expect(underSized.overallOk).toBe(false);
    expect(underSized.ampacityOk).toBe(false);
    expect(underSized.recommendations.some((r) => r.includes('inrush'))).toBe(true);
  });

  it('Entradas extremas / degeneradas (potencia 0, longitud 0, cosPhi extremo): sin NaN ni Infinity', () => {
    const degenerate = calculateCircuitAea({
      ...BASE_INPUT,
      powerKw: 0,
      lengthM: 0,
      cosPhi: 0.05,
      efficiency: 0,
      voltageV: 0,
    });
    expect(Number.isFinite(degenerate.ibAmps)).toBe(true);
    expect(Number.isFinite(degenerate.deltaVPercent)).toBe(true);
    expect(Number.isFinite(degenerate.ikMaxKa)).toBe(true);
    expect(Number.isFinite(degenerate.ikEndKa)).toBe(true);
  });

  it('Auditorías de Netlist Activo e Iluminación 3D (vacío, manual 0 luminarias y con carga)', () => {
    const emptyNet: Netlist = { nodes: [], wires: [] };
    expect(auditActiveNetlistAea(emptyNet)).toEqual([]);

    for (const tpl of BUILTIN_CIRCUITS) {
      const audits = auditActiveNetlistAea(tpl.netlist, 25);
      if (tpl.netlist.nodes.length === 0) {
        expect(audits).toEqual([]);
        continue;
      }
      expect(audits.length).toBeGreaterThan(0);
      for (const a of audits) {
        expect(Number.isFinite(a.deltaVPercent)).toBe(true);
        expect(a.sectionMm2).toBeGreaterThanOrEqual(1.5);
      }
    }

    expect(auditLightingRoomsAea([], [], 25)).toEqual([]);

    const rooms = createDefaultRooms();
    const emptyManualRoom = { ...rooms[0], placementMode: 'manual' as const, manualLuminaires: [] };
    const zeroLumAudit = auditLightingRoomsAea([emptyManualRoom], [], 25);
    expect(zeroLumAudit).toHaveLength(2); // C1 + ALIM
    expect(zeroLumAudit[0].description).toContain('0u · 0W');
    expect(Number.isFinite(zeroLumAudit[0].deltaVPercent)).toBe(true);

    const populatedLums = autoPlaceAllRooms(rooms);
    const fullAudit = auditLightingRoomsAea(rooms, populatedLums, 30);
    expect(fullAudit.some((a) => a.tag === 'ALIM')).toBe(true);
    expect(fullAudit.every((a) => a.sectionMm2 >= 1.5)).toBe(true);
  });
});
