import { describe, it, expect } from 'vitest';
import type { Netlist } from '@cad/shared-schemas';
import { generatePanelLayout, simulateStep } from '../packages/simulation-engine/src/index';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import {
  BRAND_PROFILES,
  SWITCHGEAR_BRAND_LIST,
  getBrandProfile,
  getBrandSeriesModel,
} from '../packages/app-client/src/panel/brandCatalog';
import {
  FIXED_MM_TO_PX,
  buildPanelGeometry,
  computeAutoDuct,
  getDevicePinBadges,
  pairKey,
  pinPoint,
  pinSide,
} from '../packages/app-client/src/panel/panelGeometry';
import {
  NonOverlappingTrackAllocator,
  buildWireScaleSpecs,
  evalCoord,
  fmtDeferredPts,
} from '../packages/app-client/src/panel/panelConductorScale';
import { buildDoorWiringMap, sortDoorComponents } from '../packages/app-client/src/panel/panelDoorMap';
import { routePanelWiresWithStats } from '../packages/app-client/src/panel/panelWireRouter';

describe('Tablero 2D: Ingeniería Física, Marcas, Escala 1:1 y Ruteo Ortogonal', () => {
  it('Catálogo de marcas comerciales: perfiles, modelos por categoría y fallback', () => {
    expect(SWITCHGEAR_BRAND_LIST).toHaveLength(5);
    for (const b of ['schneider', 'abb', 'siemens', 'weg', 'chint'] as const) {
      expect(BRAND_PROFILES[b].id).toBe(b);
      expect(getBrandProfile(b).series.contactor.length).toBeGreaterThan(2);
      expect(getBrandSeriesModel(b, 'contactor')).toBe(BRAND_PROFILES[b].series.contactor);
      expect(getBrandSeriesModel(b, 'motor_breaker_qm', 25)).toContain('25');
      expect(getBrandSeriesModel(b, 'mcb_3p', 16)).toContain('16A');
    }
    expect(getBrandProfile(undefined).id).toBe('schneider');
    expect(getBrandSeriesModel('abb', 'unknown_cat')).toBe(BRAND_PROFILES.abb.shortName);
  });

  it('panelGeometry: pairKey, pinSide, escala 1:1 invariante y detección de desborde físico', () => {
    expect(pairKey('13', 'contactor')).toBe('a13');
    expect(pairKey('14', 'contactor', true)).toBe('s14');
    expect(pairKey('95', 'thermal_relay')).toBe('s95');
    expect(pairKey('Q1.1', 'plc_module')).toBe('p1');

    expect(pinSide('1', 'thermal_relay')).toBe('top');
    expect(pinSide('95', 'thermal_relay')).toBe('bottom');
    expect(pinSide('Q1.1', 'plc_module')).toBe('bottom');
    expect(pinSide('I1', 'plc_module')).toBe('top');

    // Estrella-Triángulo es voluminoso: en gabinete compacto 350x450 debe acusar desborde físico sin encoger aparatos
    const starDelta = BUILTIN_CIRCUITS.find((c) => c.id === 'star-delta')?.netlist || BUILTIN_CIRCUITS[2].netlist;
    const compactLayout = generatePanelLayout(starDelta.nodes, { cabinetPreset: 'compact_350x450' }, starDelta.wires);
    const largeLayout = generatePanelLayout(starDelta.nodes, { cabinetPreset: 'industrial_800x1000' }, starDelta.wires);

    const cfg = computeAutoDuct(starDelta, compactLayout.dinRails.length, { analogAmmeter: true, analogVoltmeter: true });
    const geoCompact = buildPanelGeometry(compactLayout, starDelta, cfg);
    const geoLarge = buildPanelGeometry(largeLayout, starDelta, computeAutoDuct(starDelta, largeLayout.dinRails.length));

    expect(geoCompact.mmToPx).toBe(FIXED_MM_TO_PX);
    expect(geoLarge.mmToPx).toBe(FIXED_MM_TO_PX);
    expect(geoCompact.hasPhysicalOverflow).toBe(true);
    expect(geoLarge.hasPhysicalOverflow).toBe(false);

    // Mismo contactor mantiene exactamente su ancho real (px) al cambiar el tamaño del tablero
    const kmCompact = geoCompact.devices.find((d) => d.tag.startsWith('KM'));
    const kmLarge = geoLarge.devices.find((d) => d.tag.startsWith('KM'));
    expect(kmCompact?.w).toBe(kmLarge?.w);
    expect(kmCompact?.widthMm).toBe(kmLarge?.widthMm);

    if (kmLarge) {
      expect(getDevicePinBadges(kmLarge).length).toBeGreaterThan(0);
    }
    expect(pinPoint(geoLarge, 'nonexistent', '1')).toBeNull();
  });

  it('panelConductorScale: NonOverlappingTrackAllocator separa pistas y calcula ocupación de canal', () => {
    expect(evalCoord(12)).toBe(12);
    expect(evalCoord(() => 24)).toBe(24);
    expect(fmtDeferredPts([{ x: 10, y: () => 20 }, { x: 30, y: 40 }])).toBe('M 10.0 20.0 L 30.0 40.0');

    const directNet = BUILTIN_CIRCUITS[1].netlist;
    const specs = buildWireScaleSpecs(directNet, FIXED_MM_TO_PX);
    expect(specs.length).toBe(directNet.wires.length);
    expect(specs.some((s) => s.isPower && s.sectionMm2 >= 2.5)).toBe(true);
    expect(specs.some((s) => !s.isPower && s.sectionMm2 <= 1.5)).toBe(true);

    const alloc = new NonOverlappingTrackAllocator();
    const y1 = alloc.allocateTrack('H0', 10, 40, 0, 100, { wireIndex: 0, isPower: true, sectionMm2: 4, diameterMm: 4.5, strokePx: 2.2 });
    const y2 = alloc.allocateTrack('H0', 10, 40, 0, 100, { wireIndex: 1, isPower: false, sectionMm2: 1.5, diameterMm: 3, strokePx: 1.4 });
    alloc.finalize();

    expect(evalCoord(y1)).not.toBe(evalCoord(y2));
    expect(Math.abs(evalCoord(y1) - evalCoord(y2))).toBeGreaterThanOrEqual(2);

    const stat = alloc.getDuctFillStat('H0', 'Superior', 40);
    expect(stat.wireCount).toBe(2);
    expect(stat.fillPercent).toBeGreaterThan(0);
  });

  it('panelDoorMap y panelWireRouter: rutas SVG válidas, instrumentación analógica y netlist vacío', () => {
    const directNet = BUILTIN_CIRCUITS[1].netlist;
    const layout = generatePanelLayout(directNet.nodes, { cabinetPreset: 'standard_600x800', brand: 'siemens' }, directNet.wires);
    const { pilots, buttons } = sortDoorComponents(layout.doorComponents);
    expect(pilots.length + buttons.length).toBe(
      (layout.doorComponents || []).filter((d) => d.category !== 'panel_meter').length
    );

    const cfg = computeAutoDuct(directNet, layout.dinRails.length, {
      analogAmmeter: true,
      analogVoltmeter: true,
      analogFreqmeter: true,
      analogCosPhi: true,
    });
    const doorMap = buildDoorWiringMap(directNet, layout.doorComponents || [], cfg);
    expect(doorMap.instruments.some((i) => i.kind === 'pa1')).toBe(true);
    expect(doorMap.instruments.some((i) => i.kind === 'pv1')).toBe(true);
    expect(doorMap.instruments.some((i) => i.kind === 'pf1')).toBe(true);
    expect(doorMap.instruments.some((i) => i.kind === 'pc1')).toBe(true);
    expect(doorMap.selectors.length).toBeGreaterThanOrEqual(2);

    const geo = buildPanelGeometry(layout, directNet, cfg);
    const sim = simulateStep(directNet, 100);
    const { wires, ductStats } = routePanelWiresWithStats(geo, directNet, sim.wirePotentials);
    expect(wires.length).toBeGreaterThan(0);
    expect(wires.every((w) => w.d.startsWith('M ') && w.d.includes(' L '))).toBe(true);
    expect(ductStats.every((s) => s.fillPercent >= 0)).toBe(true);

    // Netlist vacío no arroja errores al construir geometría ni al rutear
    const emptyNet: Netlist = { nodes: [], wires: [] };
    const emptyLayout = generatePanelLayout([], {}, []);
    const emptyGeo = buildPanelGeometry(emptyLayout, emptyNet, computeAutoDuct(emptyNet, 1));
    const emptyRouted = routePanelWiresWithStats(emptyGeo, emptyNet, {});
    expect(emptyRouted.wires).toEqual([]);
  });
});
