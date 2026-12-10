import { describe, it, expect } from 'vitest';
import {
  DAYLIGHT_SCENARIOS,
  OBSTACLE_PRESETS,
  PLACEMENT_METHOD_META,
  ROOM_SHAPE_META,
  createDefaultDaylightConfig,
  createDefaultRooms,
  type LightingRoom,
} from '../packages/app-client/src/lighting/lightingTypes';
import {
  autoPlaceAllRooms,
  autoPlaceLuminairesForRoom,
  buildRoomPolygon,
  computePhotometricGrid,
  createManualLuminaire,
  pointInPolygon,
  polygonArea,
} from '../packages/app-client/src/lighting/lightingEngine';
import {
  buildAutoReportDraft,
  buildLuminaireBom,
} from '../packages/app-client/src/lighting/lightingReportData';

describe('Luminotecnia 3D Completa: 7 Formas, 5 Métodos, Obstáculos, Luz Natural y Límites Vacíos', () => {
  it('Todas las 7 formas de recinto y 5 métodos de ubicación colocan luminarias dentro del polígono', () => {
    const base = createDefaultRooms()[0];
    expect(ROOM_SHAPE_META).toHaveLength(7);
    expect(PLACEMENT_METHOD_META).toHaveLength(5);

    for (const shapeMeta of ROOM_SHAPE_META) {
      const room: LightingRoom = {
        ...base,
        id: `shape-${shapeMeta.id}`,
        shape: shapeMeta.id,
        obstacles: [],
        windows: [],
        customVertices:
          shapeMeta.id === 'custom_poly'
            ? [
                { x: 0, y: 0 },
                { x: 7, y: 0 },
                { x: 9, y: 4 },
                { x: 6, y: 7 },
                { x: 0, y: 6 },
              ]
            : undefined,
      };
      const poly = buildRoomPolygon(room);
      expect(poly.length).toBeGreaterThanOrEqual(4);
      expect(polygonArea(poly)).toBeGreaterThan(10);

      for (const methodMeta of PLACEMENT_METHOD_META) {
        const lums = autoPlaceLuminairesForRoom({ ...room, method: methodMeta.id });
        expect(lums.length).toBeGreaterThanOrEqual(1);
        for (const l of lums) {
          expect(pointInPolygon({ x: l.x, y: l.y }, poly, 0.02)).toBe(true);
        }
      }
    }
  });

  it('Obstáculos 3D (blocksLuminaire y castsShadow): evitación física y caída de iluminancia por sombra', () => {
    const base: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-obs',
      lengthM: 10,
      widthM: 8,
      heightM: 4,
      mountHeightM: 3.6,
      obstacles: [],
      windows: [],
    };
    expect(OBSTACLE_PRESETS.map((p) => p.kind)).toEqual(['column', 'shelf', 'partition', 'machine', 'beam']);

    const roomWithBlocker: LightingRoom = {
      ...base,
      obstacles: [
        {
          id: 'obs-shelf',
          name: 'Rack Central',
          kind: 'shelf',
          x: 3.5,
          y: 2.5,
          lengthX: 3.0,
          widthY: 2.5,
          baseZ: 0,
          heightZ: 3.8,
          blocksLuminaire: true,
          castsShadow: true,
        },
      ],
    };

    const lumsClear = autoPlaceLuminairesForRoom(base);
    const lumsBlocked = autoPlaceLuminairesForRoom(roomWithBlocker);

    // Ninguna luminaria auto-colocada debe caer exactamente dentro del bloque protegido
    for (const l of lumsBlocked) {
      const insideBlock = l.x >= 3.5 && l.x <= 6.5 && l.y >= 2.5 && l.y <= 5.0;
      expect(insideBlock).toBe(false);
    }

    const gridClear = computePhotometricGrid([base], lumsClear);
    const gridBlocked = computePhotometricGrid([roomWithBlocker], lumsClear);
    expect(gridBlocked.rooms[0].eAvg).toBeLessThan(gridClear.rooms[0].eAvg);
  });

  it('Escenarios solares y rotación Norte: afecta aporte diurno sin luces artificiales', () => {
    expect(DAYLIGHT_SCENARIOS).toHaveLength(5);
    const roomNorthWin: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'day-win',
      obstacles: [],
      windows: [
        {
          id: 'w1',
          name: 'Ventana Fachada',
          wallIndex: 0,
          offsetFrac: 0.5,
          widthM: 4.5,
          sillHeightM: 0.9,
          heightM: 2.0,
          transmittance: 0.85,
        },
      ],
    };

    const gNight = computePhotometricGrid([roomNorthWin], [], {
      scenario: 'night',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    expect(gNight.rooms[0].eAvg).toBe(0);

    const gMorning0 = computePhotometricGrid([roomNorthWin], [], {
      scenario: 'clear_morning',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    const gOvercast = computePhotometricGrid([roomNorthWin], [], {
      scenario: 'overcast',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    const gNoon0 = computePhotometricGrid([roomNorthWin], [], {
      scenario: 'clear_noon',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    const gNoon180 = computePhotometricGrid([roomNorthWin], [], {
      scenario: 'clear_noon',
      northAngleDeg: 180,
      artificialLightsOn: false,
    });

    expect(gMorning0.rooms[0].eAvgDaylight).toBeGreaterThan(0);
    expect(gOvercast.rooms[0].eAvgDaylight).toBeGreaterThan(0);
    expect(gNoon0.rooms[0].eAvgDaylight).not.toBe(gNoon180.rooms[0].eAvgDaylight);
  });

  it('Estado vacío (0 recintos), recinto manual con 0 luminarias y agregación BOM mixta', () => {
    const dl = createDefaultDaylightConfig();
    const emptyGrid = computePhotometricGrid([], [], dl);
    expect(emptyGrid.rooms).toEqual([]);
    expect(emptyGrid.totalWatts).toBe(0);
    expect(emptyGrid.totalLuminaires).toBe(0);
    expect(buildLuminaireBom([], [])).toEqual([]);

    const emptyDraft = buildAutoReportDraft([], [], emptyGrid, dl, []);
    expect(emptyDraft.texts.objective).toContain('0 recinto(s)');
    expect(emptyDraft.texts.electricalNotes).not.toContain('NaN');

    const zeroManualRoom: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'empty-manual',
      placementMode: 'manual',
      manualLuminaires: [],
    };
    const zeroLums = autoPlaceAllRooms([zeroManualRoom]);
    expect(zeroLums).toEqual([]);
    // Modo nocturno (norma IRAM): sin luminarias => 0 lx; modo diurno (clear_noon): solo aporte solar de ventanas
    const zeroNightGrid = computePhotometricGrid([zeroManualRoom], zeroLums, {
      ...dl,
      scenario: 'night',
    });
    expect(zeroNightGrid.rooms[0].eAvg).toBe(0);
    expect(zeroNightGrid.rooms[0].compliant).toBe(false);
    const zeroDayGrid = computePhotometricGrid([zeroManualRoom], zeroLums, dl);
    expect(zeroDayGrid.rooms[0].eAvgDaylight).toBeGreaterThan(0);

    // Agregación BOM mixta con luminarias manuales de distintos modelos
    const l1 = createManualLuminaire(zeroManualRoom, 2, 2, 'panel-led-40');
    const l2 = createManualLuminaire(zeroManualRoom, 4, 2, 'panel-led-40');
    const l3 = createManualLuminaire(zeroManualRoom, 6, 4, 'emergency-6');
    const bom = buildLuminaireBom([zeroManualRoom], [l1, l2, l3]);
    expect(bom).toHaveLength(2);
    const panels = bom.find((r) => r.code === 'PL40');
    const emerg = bom.find((r) => r.code === 'EM06');
    expect(panels?.qty).toBe(2);
    expect(panels?.wattsTotal).toBe(80);
    expect(emerg?.qty).toBe(1);
  });
});
