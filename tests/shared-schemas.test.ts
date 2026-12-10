import { describe, it, expect } from 'vitest';
import {
  CabinetPresetSchema,
  ComponentSchema,
  ElectricalPotentialSchema,
  NetlistSchema,
  PanelConfigSchema,
  PanelLayoutSchema,
  PinSchema,
  SwitchgearBrandSchema,
  SymbolMetaSchema,
  WireSchema,
} from '../packages/shared-schemas/src/index';

describe('Contratos Zod (@cad/shared-schemas)', () => {
  it('ElectricalPotentialSchema y PinSchema: valida potenciales y grilla estricta de 10px', () => {
    for (const p of ['L1', 'L2', 'L3', 'N', 'PE', 'DC_POS', 'DC_NEG', 'FLOATING', 'SHORT_CIRCUIT']) {
      expect(ElectricalPotentialSchema.safeParse(p).success).toBe(true);
    }
    expect(ElectricalPotentialSchema.safeParse('L4').success).toBe(false);

    expect(
      PinSchema.safeParse({ id: '1', label: '1', x: 20, y: 0, type: 'power' }).success
    ).toBe(true);

    // Coordenadas fuera de grilla de 10px o tipo inválido deben fallar
    expect(
      PinSchema.safeParse({ id: '1', label: '1', x: 15, y: 0, type: 'power' }).success
    ).toBe(false);
    expect(
      PinSchema.safeParse({ id: '1', label: '1', x: 20, y: 10.5, type: 'power' }).success
    ).toBe(false);
    expect(
      PinSchema.safeParse({ id: '1', label: '1', x: 20, y: 0, type: 'ground' }).success
    ).toBe(false);
  });

  it('ComponentSchema, WireSchema (waypoints y tapPoints) y NetlistSchema multi-hoja', () => {
    const validComp = {
      id: 'km1',
      tag: 'KM1',
      category: 'contactor',
      state: { energized: false },
      dinWidthMm: 45,
      powerLossW: 2.5,
      thermalZone: 'power_switching',
      mountType: 'din_rail',
      ratedCurrentA: 25,
      coilVoltage: '220V',
      sheetId: 'sheet-1',
    };
    expect(ComponentSchema.safeParse(validComp).success).toBe(true);
    expect(ComponentSchema.safeParse({ ...validComp, category: 'unknown_dev' }).success).toBe(false);
    expect(ComponentSchema.safeParse({ ...validComp, id: undefined }).success).toBe(false);

    const validWire = {
      id: 'w1',
      fromNode: 'km1',
      fromPin: '14',
      toNode: 'TAP_VIRTUAL',
      toPin: 'TAP',
      waypoints: [
        { x: 120, y: 200 },
        { x: 220, y: 200 },
      ],
      tapPoint: { x: 220, y: 240 },
    };
    expect(WireSchema.safeParse(validWire).success).toBe(true);
    expect(
      WireSchema.safeParse({ ...validWire, waypoints: [{ x: '120', y: 200 }] }).success
    ).toBe(false);

    const validNetlist = {
      name: 'Prueba Esquema',
      sheets: [
        { id: 'sheet-1', name: '1. Fuerza' },
        { id: 'sheet-2', name: '2. Comando' },
      ],
      nodes: [validComp],
      wires: [validWire],
    };
    expect(NetlistSchema.safeParse(validNetlist).success).toBe(true);
    expect(NetlistSchema.safeParse({ nodes: 'invalid', wires: [] }).success).toBe(false);
  });

  it('SymbolMetaSchema, PanelConfigSchema y PanelLayoutSchema: defaults y validación estricta', () => {
    const symValid = SymbolMetaSchema.safeParse({
      id: 'custom-q',
      name: 'Interruptor Test',
      category: 'mcb_3p',
      dinWidthMm: 54,
      powerLossW: 3.1,
      thermalZone: 'protection',
      pins: [
        { id: '1', label: '1', x: 20, y: 0, type: 'power' },
        { id: '2', label: '2', x: 20, y: 80, type: 'power' },
      ],
    });
    expect(symValid.success).toBe(true);

    const cfgDefaults = PanelConfigSchema.parse({});
    expect(cfgDefaults.cabinetPreset).toBe('auto');
    expect(cfgDefaults.brand).toBe('schneider');
    expect(cfgDefaults.reserveFactorPercent).toBe(25);

    expect(SwitchgearBrandSchema.safeParse('siemens').success).toBe(true);
    expect(SwitchgearBrandSchema.safeParse('unknown_brand').success).toBe(false);
    expect(CabinetPresetSchema.safeParse('compact_350x450').success).toBe(true);
    expect(CabinetPresetSchema.safeParse('tiny_10x10').success).toBe(false);
    expect(PanelConfigSchema.safeParse({ customWidthMm: 50 }).success).toBe(false);

    const validLayout = PanelLayoutSchema.safeParse({
      cabinetWidthMm: 600,
      cabinetHeightMm: 800,
      dinRails: [
        {
          railId: 1,
          yOffsetMm: 120,
          mountedComponents: [{ componentId: 'km1', xOffsetMm: 40 }],
          freeSpacePercent: 75,
        },
      ],
      totalHeatDissipationW: 12.4,
      safetyWarnings: [],
    });
    expect(validLayout.success).toBe(true);
    expect(
      PanelLayoutSchema.safeParse({ cabinetWidthMm: '600', dinRails: [], totalHeatDissipationW: 0, safetyWarnings: [] }).success
    ).toBe(false);
  });
});
