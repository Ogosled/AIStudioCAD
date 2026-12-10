import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ALL_IEC_SYMBOLS,
  getDefaultSymbolForCategory,
  getSymbolById,
  snapPinToGrid,
  validateSymbolMetadata,
} from '../packages/symbol-assets/src/index';
import { SymbolMetaSchema } from '../packages/shared-schemas/src/index';
import {
  CatalogStore,
  defaultCatalog,
  projectStorage,
} from '../packages/database-catalog/src/index';

describe('Biblioteca de Símbolos IEC 60617 y Catálogo/Persistencia', () => {
  it('ALL_IEC_SYMBOLS: IDs únicos, pines válidos múltiplos de 10 y consistencia con Zod', () => {
    expect(ALL_IEC_SYMBOLS.length).toBeGreaterThanOrEqual(45);
    const seenIds = new Set<string>();

    for (const sym of ALL_IEC_SYMBOLS) {
      expect(seenIds.has(sym.id)).toBe(false);
      seenIds.add(sym.id);

      expect(SymbolMetaSchema.safeParse(sym).success).toBe(true);
      expect(validateSymbolMetadata(sym)).toBe(true);
      expect(sym.pins.length).toBeGreaterThan(0);

      const pinIds = new Set<string>();
      for (const pin of sym.pins) {
        expect(pinIds.has(pin.id)).toBe(false);
        pinIds.add(pin.id);
      }
    }

    const svgPath = join(__dirname, '..', 'packages', 'symbol-assets', 'svg', 'contactor-3p.svg');
    const metaPath = join(__dirname, '..', 'packages', 'symbol-assets', 'meta', 'contactor-3p.meta.json');
    expect(existsSync(svgPath)).toBe(true);
    expect(existsSync(metaPath)).toBe(true);
    const metaRaw = JSON.parse(readFileSync(metaPath, 'utf-8'));
    expect(metaRaw.id).toBe('contactor-3p');
  });

  it('snapPinToGrid, getSymbolById y getDefaultSymbolForCategory: resolución y fallbacks', () => {
    const snapped = snapPinToGrid({ id: 'A1', label: 'A1', x: 14.2, y: 26.8, type: 'control' });
    expect(snapped.x).toBe(10);
    expect(snapped.y).toBe(30);

    expect(getSymbolById('contactor-3p')?.category).toBe('contactor');
    expect(getSymbolById('nonexistent-symbol')).toBeUndefined();

    expect(getDefaultSymbolForCategory('motor_breaker_qm').id).toBe('motor-breaker-qm');
    expect(getDefaultSymbolForCategory('pushbutton').id).toBe('pushbutton-no');
    expect(getDefaultSymbolForCategory('motor_3ph').id).toBe('motor-3ph-3t');
    expect(getDefaultSymbolForCategory('timer').category).toBeDefined();
  });

  it('CatalogStore: semilla comercial, selección por corriente y mejor gabinete', () => {
    expect(defaultCatalog.getAllDevices().length).toBeGreaterThanOrEqual(40);
    expect(defaultCatalog.getAllEnclosures().length).toBeGreaterThanOrEqual(3);

    const store = new CatalogStore(true);
    const smallContactor = store.findSuitableDevice('contactor', 9);
    const largeContactor = store.findSuitableDevice('contactor', 32);
    expect(smallContactor).toBeDefined();
    expect(largeContactor).toBeDefined();
    expect(largeContactor!.ratedCurrentA).toBeGreaterThanOrEqual(32);

    const enc = store.findBestEnclosure(2, 350, 25);
    expect(enc.dinRailsCount).toBeGreaterThanOrEqual(2);
    expect(enc.widthMm).toBeGreaterThanOrEqual(350);

    store.registerCustomDevice({
      id: 'custom-test-dev',
      manufacturer: 'TestBrand',
      partNumber: 'TB-100',
      description: 'Aparato personalizado de prueba',
      category: 'mcb_3p',
      ratedCurrentA: 63,
      dinWidthMm: 54,
      heightMm: 85,
      depthMm: 70,
      powerLossW: 5.5,
      mountType: 'din_rail',
      thermalZone: 'protection',
      routingGroup: 'power_high',
    });
    expect(store.getDeviceById('custom-test-dev')?.partNumber).toBe('TB-100');
  });

  it('ProjectStorageManager: serialización, deserialización y rechazo ante JSON corrupto', () => {
    const snap = projectStorage.createProjectSnapshot(
      'Proyecto Tablero Prueba',
      { name: 'Test', nodes: [], wires: [] },
      { brand: 'abb', cabinetPreset: 'standard_600x800' }
    );
    const json = projectStorage.serializeProject(snap);
    const restored = projectStorage.deserializeProject(json);

    expect(restored.projectName).toBe('Proyecto Tablero Prueba');
    expect(restored.panelConfig.brand).toBe('abb');
    expect(restored.panelConfig.cabinetPreset).toBe('standard_600x800');

    projectStorage.saveToMemory('key-1', restored);
    expect(projectStorage.loadFromMemory('key-1')?.projectName).toBe('Proyecto Tablero Prueba');

    expect(() => projectStorage.deserializeProject('{corrupt')).toThrow();
    expect(() => projectStorage.deserializeProject(JSON.stringify({ projectName: 'Bad' }))).toThrow();
  });
});
