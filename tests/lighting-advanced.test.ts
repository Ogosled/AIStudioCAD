import { describe, it, expect } from 'vitest';
import {
  CLEANLINESS_PRESETS,
  LUMINAIRE_CATALOG,
  SURFACE_TONE_PRESETS,
  createDefaultDaylightConfig,
  createDefaultRooms,
  getCleanlinessFromMaintenanceFactor,
  getMaintenanceFactorForCleanliness,
  getReflectanceForSurfaceTone,
  getSurfaceToneFromReflectance,
  type LightingRoom,
} from '../packages/app-client/src/lighting/lightingTypes';
import {
  assignDaylightCircuits,
  autoPlaceAllRooms,
  autoPlaceLuminairesForRoom,
  buildLightingPanelNetlist,
  buildRoomPolygon,
  computeInterReflectionFactor,
  computePhotometricGrid,
  createManualLuminaire,
  getEffectiveMountHeight,
  getFixture,
  getLuminaireFootprintM,
  getRoomLuminaires,
  isPointBlockedByObstacle,
  optimizeRoomLuminaires,
  pointInPolygon,
  polygonArea,
} from '../packages/app-client/src/lighting/lightingEngine';
import { auditLightingRoomsAea } from '../packages/app-client/src/sizing/aea90364Engine';
import { buildAutoReportDraft } from '../packages/app-client/src/lighting/lightingReportData';
import { buildLightingDocxBytes } from '../packages/app-client/src/lighting/lightingReportExporter';
import { generateLightingPlanDxf } from '../packages/app-client/src/lighting/lightingDxfExporter';
import {
  buildLightingPanelBoard,
  buildLightingPanelBom,
  createDefaultLightingPanelConfig,
  createDefaultLightingPanelSimState,
  generateLightingPanelDxf,
} from '../packages/app-client/src/lighting/lightingPanelEngine';
import { buildPdfDocumentFromPages } from '../packages/app-client/src/blueprint/pdfGenerator';

describe('Luminotecnia 3D Avanzada: Catálogo, Altura, Polígonos, Ventanas/Luz Natural, Memoria DOCX/PDF y Plano IRAM', () => {
  it('Catálogo ampliado (>=15 luminarias) y Altura de Montaje editable impacta Z e iluminancia media', () => {
    expect(LUMINAIRE_CATALOG.length).toBeGreaterThanOrEqual(15);
    const categories = new Set(LUMINAIRE_CATALOG.map((f) => f.category));
    expect(categories.has('industrial')).toBe(true);
    expect(categories.has('oficina')).toBe(true);
    expect(categories.has('comercial')).toBe(true);
    expect(categories.has('exterior')).toBe(true);

    const baseRoom: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-height-test',
      heightM: 5.5,
      mountHeightM: 5.2,
      obstacles: [],
      windows: [],
    };
    const highLums = autoPlaceLuminairesForRoom(baseRoom);
    expect(highLums[0].z).toBe(5.2);
    const highGrid = computePhotometricGrid([baseRoom], highLums);

    const lowRoom: LightingRoom = { ...baseRoom, mountHeightM: 3.0 };
    const lowLums = autoPlaceLuminairesForRoom(lowRoom);
    expect(getEffectiveMountHeight(lowRoom, getFixture(lowRoom.luminaireId))).toBe(3.0);
    expect(lowLums[0].z).toBe(3.0);

    // Con la misma cantidad de luminarias, bajar la altura de montaje aumenta la iluminancia media (ley inversa²)
    const sameLumsLowered = highLums.map((l) => ({ ...l, z: 3.0 }));
    const loweredGrid = computePhotometricGrid([lowRoom], sameLumsLowered);
    expect(loweredGrid.rooms[0].eAvg).toBeGreaterThan(highGrid.rooms[0].eAvg);

    // Con optimización en lazo cerrado, a menor altura cumple el mismo objetivo (300 lx) sin sobreiluminar y con ≤ luminarias
    const lowGrid = computePhotometricGrid([lowRoom], lowLums);
    expect(lowGrid.rooms[0].compliant).toBe(true);
    expect(lowLums.length).toBeLessThanOrEqual(highLums.length);
  });

  it('Espacios no rectangulares (T, Trapecio, Ochava y Polígono Libre 5+ vértices): área exacta y luminarias dentro del polígono', () => {
    const template = createDefaultRooms()[0];
    const shapes: LightingRoom[] = [
      { ...template, id: 's-t', shape: 't_shape', obstacles: [] },
      { ...template, id: 's-trap', shape: 'trapezoid', obstacles: [] },
      { ...template, id: 's-cham', shape: 'chamfer', obstacles: [] },
      {
        ...template,
        id: 's-custom',
        shape: 'custom_poly',
        customVertices: [
          { x: 0, y: 0 },
          { x: 8, y: 0 },
          { x: 10, y: 3.5 },
          { x: 7, y: 7 },
          { x: 1, y: 6 },
        ],
        obstacles: [],
      },
    ];

    for (const room of shapes) {
      const poly = buildRoomPolygon(room);
      const area = polygonArea(poly);
      expect(area).toBeGreaterThan(15);
      const lums = autoPlaceLuminairesForRoom(room);
      expect(lums.length).toBeGreaterThanOrEqual(2);
      for (const l of lums) {
        expect(pointInPolygon({ x: l.x, y: l.y }, poly, 0.05)).toBe(true);
      }
    }
  });

  it('Ventanas e iluminación natural: aporte solar sin luces artificiales y oclusión realista por obstáculos', () => {
    const clearRoom: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-day',
      obstacles: [],
      windows: [
        {
          id: 'w-north',
          name: 'Ventana Norte',
          wallIndex: 0,
          offsetFrac: 0.5,
          widthM: 4.0,
          sillHeightM: 1.0,
          heightM: 1.8,
          transmittance: 0.8,
        },
      ],
    };

    const nightOnly = computePhotometricGrid([clearRoom], [], {
      scenario: 'night',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    expect(nightOnly.rooms[0].eAvg).toBe(0);

    const sunOnly = computePhotometricGrid([clearRoom], [], {
      scenario: 'clear_noon',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    expect(sunOnly.rooms[0].eAvgDaylight).toBeGreaterThan(120);
    expect(sunOnly.rooms[0].windowAreaM2).toBeGreaterThan(6);

    // Colocar tabique alto justo frente a la ventana debe reducir la iluminancia natural media
    const shadedRoom: LightingRoom = {
      ...clearRoom,
      obstacles: [
        {
          id: 'obs-screen',
          name: 'Pantalla Opaca',
          kind: 'partition',
          x: 3.5,
          y: 1.1,
          lengthX: 5.0,
          widthY: 0.3,
          baseZ: 0,
          heightZ: 3.5,
          blocksLuminaire: false,
          castsShadow: true,
        },
      ],
    };
    const sunShaded = computePhotometricGrid([shadedRoom], [], {
      scenario: 'clear_noon',
      northAngleDeg: 0,
      artificialLightsOn: false,
    });
    expect(sunShaded.rooms[0].eAvgDaylight!).toBeLessThan(sunOnly.rooms[0].eAvgDaylight!);
  });

  it('Memoria Técnica Editable (DOCX + PDF mixto A4/A3) y Plano IRAM / AutoCAD DXF', () => {
    const rooms = createDefaultRooms();
    const daylight = createDefaultDaylightConfig();
    const lums = autoPlaceAllRooms(rooms);
    const summary = computePhotometricGrid(rooms, lums, daylight);
    const audits = auditLightingRoomsAea(rooms, lums, 25);

    const draft = buildAutoReportDraft(rooms, lums, summary, daylight, audits);
    draft.meta.clientName = 'Planta Sur & Norte <S.A.>';
    expect(draft.texts.objective).toContain('IRAM-AADL');

    // Word .docx válido (ZIP STORE PK\x03\x04 + document.xml + imagen PNG de plano incrustada)
    const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const docxBytes = buildLightingDocxBytes(draft, rooms, lums, summary, daylight, audits, fakePng);
    expect(docxBytes[0]).toBe(0x50); // P
    expect(docxBytes[1]).toBe(0x4b); // K
    expect(docxBytes[2]).toBe(0x03);
    expect(docxBytes[3]).toBe(0x04);
    const docxText = new TextDecoder().decode(docxBytes);
    expect(docxText).toContain('word/document.xml');
    expect(docxText).toContain('word/media/plano_iram.png');
    expect(docxText).toContain('Planta Sur &amp; Norte &lt;S.A.&gt;');

    // PDF multi-formato A4 + A3 válido (%PDF-1.4 ... %%EOF)
    const dummyJpg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdfBytes = buildPdfDocumentFromPages(
      [
        { jpeg: dummyJpg, widthPx: 1588, heightPx: 2246, pageWidthPt: 595.28, pageHeightPt: 841.89 },
        { jpeg: dummyJpg, widthPx: 2976, heightPx: 2104, pageWidthPt: 1190.55, pageHeightPt: 841.89 },
      ],
      'Memoria Iluminacion'
    );
    const pdfAscii = new TextDecoder().decode(pdfBytes);
    expect(pdfAscii.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfAscii).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(pdfAscii).toContain('/MediaBox [0 0 1190.55 841.89]');
    expect(pdfAscii.trim().endsWith('%%EOF')).toBe(true);

    // DXF AutoCAD normalizado con capas de iluminación
    const dxf = generateLightingPlanDxf(rooms, lums, summary, draft.meta, daylight, audits);
    expect(dxf).toContain('AC1009');
    expect(dxf).toContain('MUROS');
    expect(dxf).toContain('VENTANAS');
    expect(dxf).toContain('OBSTACULOS');
    expect(dxf).toContain('LUMINARIAS');
    expect(dxf).toContain('COTAS');
    expect(dxf).toContain('ROTULO');
    expect(dxf.trim().endsWith('EOF')).toBe(true);
  });

  it('Inicio en limpio con colocación manual (0 luminarias iniciales) y Optimizar Colocación posterior', () => {
    const template = createDefaultRooms()[0];
    const cleanRoom: LightingRoom = {
      ...template,
      id: 'room-clean',
      lengthM: 8,
      widthM: 6,
      heightM: 3.4,
      mountHeightM: 3.2,
      targetLux: 300,
      luminaireId: 'panel-led-40',
      placementMode: 'manual',
      manualLuminaires: [],
      obstacles: [],
      windows: [],
    };

    expect(getRoomLuminaires(cleanRoom)).toEqual([]);
    expect(autoPlaceAllRooms([cleanRoom])).toEqual([]);

    const manual1 = createManualLuminaire(cleanRoom, 2.5, 2.0, 'panel-led-40');
    const manual2 = createManualLuminaire(cleanRoom, 5.5, 4.0, 'emergency-6');
    const withManual: LightingRoom = {
      ...cleanRoom,
      manualLuminaires: [manual1, manual2],
    };

    const placed = autoPlaceAllRooms([withManual]);
    expect(placed).toHaveLength(2);
    expect(placed[0].x).toBe(2.5);
    expect(placed[0].y).toBe(2.0);
    expect(placed[0].fixtureId).toBe('panel-led-40');
    expect(placed[1].x).toBe(5.5);
    expect(placed[1].y).toBe(4.0);
    expect(placed[1].fixtureId).toBe('emergency-6');

    const optimized = autoPlaceLuminairesForRoom({ ...withManual, placementMode: 'auto' });
    expect(optimized.length).toBeGreaterThanOrEqual(2);
    const poly = buildRoomPolygon(withManual);
    for (const l of optimized) {
      expect(pointInPolygon({ x: l.x, y: l.y }, poly, 0.05)).toBe(true);
    }
    const optGrid = computePhotometricGrid([withManual], optimized);
    expect(optGrid.rooms[0].eAvg).toBeGreaterThan(0);
  });

  it('Simbología normalizada IRAM 2010 en capa LUMINARIAS del exportador DXF (emergencia, reflector, listón, campana)', () => {
    const template = createDefaultRooms()[0];
    const room: LightingRoom = {
      ...template,
      id: 'room-iram',
      lengthM: 10,
      widthM: 8,
      placementMode: 'manual',
      obstacles: [],
      windows: [],
    };
    const lums = [
      createManualLuminaire(room, 2, 2, 'emergency-6'),
      createManualLuminaire(room, 5, 2, 'flood-100'),
      createManualLuminaire(room, 2, 5, 'batten-ip65-45'),
      createManualLuminaire(room, 7, 5, 'highbay-150'),
    ];
    room.manualLuminaires = lums;

    const daylight = createDefaultDaylightConfig();
    const summary = computePhotometricGrid([room], lums, daylight);
    const audits = auditLightingRoomsAea([room], lums, 25);
    const draft = buildAutoReportDraft([room], lums, summary, daylight, audits);
    const dxf = generateLightingPlanDxf([room], lums, summary, draft.meta, daylight, audits);

    expect(dxf).toContain('LUMINARIAS');
    expect(dxf).toContain('EM06-C1');
    expect(dxf).toContain('PR100-C1');
    expect(dxf).toContain('BT45-C1');
    expect(dxf).toContain('HB150-C1');
    expect(dxf).toContain('\nE\n');
  });

  it('Optimización en lazo cerrado evita sobreiluminación excesiva (500 lx no supera banda objetivo en métodos de colocación)', () => {
    const baseOffice: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-closed-loop',
      name: 'Oficina 500 lx',
      shape: 'rect',
      originX: 0,
      originY: 0,
      lengthM: 10,
      widthM: 8,
      heightM: 3.2,
      workPlaneM: 0.85,
      mountHeightM: 3.0,
      targetLux: 500,
      luminaireId: 'panel-led-40',
      placementMode: 'auto',
      obstacles: [],
      windows: [],
    };

    const nightCfg = { scenario: 'night' as const, northAngleDeg: 0, artificialLightsOn: true };
    for (const method of ['lumen_grid', 'staggered_hex', 'perimeter_focus', 'task_zone'] as const) {
      const r: LightingRoom = { ...baseOffice, method };
      const lums = autoPlaceLuminairesForRoom(r, nightCfg);
      const grid = computePhotometricGrid([r], lums, nightCfg);
      const st = grid.rooms[0];
      expect(st.eAvg).toBeGreaterThanOrEqual(455);
      expect(st.eAvg).toBeLessThanOrEqual(660); // Jamás >1000 lx como ocurría en lazo abierto
      expect(st.compliant).toBe(true);
    }

    // Caso límite: luminaria sobredimensionada (High-Bay 29.000 lm en oficina chica 5×4 m) genera advertencia y sugerencia
    const tinyOverLit: LightingRoom = {
      ...baseOffice,
      id: 'room-oversized',
      lengthM: 5,
      widthM: 4,
      targetLux: 300,
      luminaireId: 'highbay-200',
    };
    const optRes = optimizeRoomLuminaires(tinyOverLit, nightCfg);
    expect(optRes.oversizedWarning).toBeTruthy();
    expect(optRes.suggestedFixture).toBeDefined();
    expect(optRes.suggestedFixture!.lumens).toBeLessThan(getFixture('highbay-200').lumens);
  });

  it('Zonificación automática de circuitos por luz natural (Día/Noche): apaga zona ventana de día, ahorra potencia y prende todo de noche', () => {
    const daylightOffice: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-day-zoning',
      name: 'Aula Técnica',
      shape: 'rect',
      originX: 0,
      originY: 0,
      lengthM: 10,
      widthM: 8,
      heightM: 3.4,
      workPlaneM: 0.85,
      mountHeightM: 3.1,
      targetLux: 500,
      luminaireId: 'panel-led-40',
      method: 'lumen_grid',
      placementMode: 'auto',
      obstacles: [],
      windows: [
        {
          id: 'win-norte',
          name: 'Ventanal Norte',
          wallIndex: 0,
          offsetFrac: 0.5,
          widthM: 7.5,
          sillHeightM: 0.9,
          heightM: 2.0,
          transmittance: 0.8,
        },
      ],
    };

    const dayCfg = {
      scenario: 'clear_noon' as const,
      northAngleDeg: 0,
      artificialLightsOn: true,
      autoDaylightControl: true,
    };
    const nightCfg = {
      scenario: 'night' as const,
      northAngleDeg: 0,
      artificialLightsOn: true,
      autoDaylightControl: true,
    };

    const opt = optimizeRoomLuminaires(daylightOffice, dayCfg);
    const lums = opt.luminaires;
    const circuitSet = new Set(lums.map((l) => l.circuitId));
    expect(circuitSet.has('C1')).toBe(true);
    expect(circuitSet.has('C2')).toBe(true);

    // Operación nocturna: todos los circuitos encendidos y cumplimiento IRAM
    const nightGrid = computePhotometricGrid([daylightOffice], lums, nightCfg);
    const nightStats = nightGrid.rooms[0];
    expect(nightStats.compliant).toBe(true);
    expect(nightStats.circuits?.every((c) => c.isOn)).toBe(true);
    expect(nightStats.totalWatts).toBe(nightStats.installedWatts);

    // Operación diurna con control automático: apaga zona ventana para no sobreiluminar y ahorra energía
    const dayAutoGrid = computePhotometricGrid([daylightOffice], lums, dayCfg);
    const dayManualAllOnGrid = computePhotometricGrid([daylightOffice], lums, {
      ...dayCfg,
      autoDaylightControl: false,
    });
    const dayAutoStats = dayAutoGrid.rooms[0];
    expect(dayAutoStats.totalWatts).toBeLessThan(nightStats.installedWatts!);
    expect(dayAutoStats.daylightSavingsPct).toBeGreaterThan(0);
    expect(dayAutoStats.eAvg).toBeLessThan(dayManualAllOnGrid.rooms[0].eAvg);

    // Override manual de circuito respeta decisión del usuario
    const forcedOffGrid = computePhotometricGrid([daylightOffice], lums, {
      ...nightCfg,
      circuitOverrides: {
        [`${daylightOffice.id}:C1`]: false,
      },
    });
    expect(forcedOffGrid.rooms[0].circuits?.find((c) => c.id === 'C1')?.isOn).toBe(false);
    expect(forcedOffGrid.rooms[0].circuits?.find((c) => c.id === 'C2')?.isOn).toBe(true);

    // Tablero 2D refleja circuitos independientes Q1A / Q1B
    const panelNetlist = buildLightingPanelNetlist([daylightOffice], lums);
    expect(panelNetlist.nodes.some((n) => n.tag === 'Q1A')).toBe(true);
    expect(panelNetlist.nodes.some((n) => n.tag === 'Q1B')).toBe(true);
    expect(panelNetlist.nodes.some((n) => n.tag === 'SA1A')).toBe(true);
    expect(panelNetlist.nodes.some((n) => n.tag === 'SA1B')).toBe(true);
  });

  it('Evasión física real de obstáculos 3D (OBB con largo de listón 1,36 m): cero colisiones con columnas ni vigas', () => {
    const roomWithObstacles: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-obb-avoid',
      name: 'Nave con Columnas',
      shape: 'rect',
      originX: 0,
      originY: 0,
      lengthM: 10,
      widthM: 8,
      heightM: 4.0,
      workPlaneM: 0.85,
      mountHeightM: 3.6,
      targetLux: 350,
      luminaireId: 'batten-ip65-45', // Listón largo 1,36 m
      method: 'lumen_grid',
      placementMode: 'auto',
      windows: [],
      obstacles: [
        {
          id: 'col-center',
          name: 'Columna Central Grande',
          kind: 'column',
          x: 4.3,
          y: 3.3,
          lengthX: 1.4,
          widthY: 1.4,
          baseZ: 0,
          heightZ: 4.0,
          blocksLuminaire: true,
          castsShadow: true,
        },
        {
          id: 'beam-overhead',
          name: 'Viga Aérea',
          kind: 'beam',
          x: 1.5,
          y: 1.5,
          lengthX: 5.0,
          widthY: 0.6,
          baseZ: 3.2,
          heightZ: 0.8,
          blocksLuminaire: true,
          castsShadow: true,
        },
      ],
    };

    const lums = autoPlaceLuminairesForRoom(roomWithObstacles);
    expect(lums.length).toBeGreaterThanOrEqual(2);
    const poly = buildRoomPolygon(roomWithObstacles);
    const fpDims = getLuminaireFootprintM('batten', 'batten-ip65-45');
    expect(fpDims.halfL).toBeGreaterThan(0.5);

    for (const l of lums) {
      expect(pointInPolygon({ x: l.x, y: l.y }, poly, 0.2)).toBe(true);
      expect(
        isPointBlockedByObstacle(
          { x: l.x, y: l.y },
          l.z,
          roomWithObstacles,
          0.35,
          { shape: l.shape, fixtureId: l.fixtureId, rotationDeg: l.rotationDeg ?? 0 }
        )
      ).toBe(false);
    }

    // Verificar también que assignDaylightCircuits devuelve C1 limpio cuando no hay ventanas
    const assigned = assignDaylightCircuits(roomWithObstacles, lums, 0);
    expect(assigned.every((l) => l.circuitId === 'C1')).toBe(true);
  });

  it('Superficies (Techo/Paredes/Piso Claro-Medio-Oscuro) y Limpieza (Limpio/Normal/Sucio) impactan fotometría real', () => {
    // Verificar mapeo exacto y casos límite (undefined / NaN)
    expect(SURFACE_TONE_PRESETS.ceiling).toHaveLength(3);
    expect(SURFACE_TONE_PRESETS.wall).toHaveLength(3);
    expect(SURFACE_TONE_PRESETS.floor).toHaveLength(3);
    expect(CLEANLINESS_PRESETS).toHaveLength(3);

    expect(getSurfaceToneFromReflectance('ceiling', undefined)).toBe('light');
    expect(getSurfaceToneFromReflectance('wall', NaN)).toBe('medium');
    expect(getSurfaceToneFromReflectance('floor', 0.1)).toBe('dark');
    expect(getReflectanceForSurfaceTone('ceiling', 'dark')).toBe(0.3);
    expect(getReflectanceForSurfaceTone('floor', 'light')).toBe(0.35);

    expect(getCleanlinessFromMaintenanceFactor(0.85)).toBe('clean');
    expect(getCleanlinessFromMaintenanceFactor(0.75)).toBe('normal');
    expect(getCleanlinessFromMaintenanceFactor(0.62)).toBe('dirty');
    expect(getMaintenanceFactorForCleanliness('dirty')).toBe(0.62);

    const baseRoom: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-surfaces',
      name: 'Aula Superficies',
      shape: 'rect',
      lengthM: 8,
      widthM: 6,
      heightM: 3.2,
      mountHeightM: 3.0,
      targetLux: 400,
      luminaireId: 'panel-led-40',
      obstacles: [],
      windows: [],
    };
    const fixedLums = [
      createManualLuminaire(baseRoom, 2.0, 2.0, 'panel-led-40'),
      createManualLuminaire(baseRoom, 6.0, 2.0, 'panel-led-40'),
      createManualLuminaire(baseRoom, 2.0, 4.0, 'panel-led-40'),
      createManualLuminaire(baseRoom, 6.0, 4.0, 'panel-led-40'),
    ];
    const night = { scenario: 'night' as const, northAngleDeg: 0, artificialLightsOn: true };

    const brightCleanRoom: LightingRoom = {
      ...baseRoom,
      reflectanceCeiling: getReflectanceForSurfaceTone('ceiling', 'light'),
      reflectanceWall: getReflectanceForSurfaceTone('wall', 'light'),
      reflectanceFloor: getReflectanceForSurfaceTone('floor', 'light'),
      maintenanceFactor: getMaintenanceFactorForCleanliness('clean'),
    };
    const darkCleanRoom: LightingRoom = {
      ...baseRoom,
      reflectanceCeiling: getReflectanceForSurfaceTone('ceiling', 'dark'),
      reflectanceWall: getReflectanceForSurfaceTone('wall', 'dark'),
      reflectanceFloor: getReflectanceForSurfaceTone('floor', 'dark'),
      maintenanceFactor: getMaintenanceFactorForCleanliness('clean'),
    };
    const brightDirtyRoom: LightingRoom = {
      ...brightCleanRoom,
      maintenanceFactor: getMaintenanceFactorForCleanliness('dirty'),
    };

    expect(computeInterReflectionFactor(brightCleanRoom)).toBeGreaterThan(
      computeInterReflectionFactor(darkCleanRoom) * 2
    );

    const brightStats = computePhotometricGrid([brightCleanRoom], fixedLums, night).rooms[0];
    const darkStats = computePhotometricGrid([darkCleanRoom], fixedLums, night).rooms[0];
    const dirtyStats = computePhotometricGrid([brightDirtyRoom], fixedLums, night).rooms[0];

    expect(brightStats.eAvg).toBeGreaterThan(darkStats.eAvg);
    expect(brightStats.eAvg).toBeGreaterThan(dirtyStats.eAvg);
    // Relación de FM (0.62 / 0.85 ≈ 0.729) reflejada con precisión física
    const ratio = dirtyStats.eAvg / brightStats.eAvg;
    expect(ratio).toBeGreaterThan(0.68);
    expect(ratio).toBeLessThan(0.78);
  });

  it('Tablero Seccional de Iluminación (TS-ILUM): dimensionamiento DIN 1:1, reserva AEA >= 20%, simulación Día/Noche, Test ID, emergencia independiente y exportación DXF/BOM', () => {
    const roomWithWindow: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-ts-ilum',
      name: 'Oficina Principal',
      shape: 'rect',
      originX: 0,
      originY: 0,
      lengthM: 10,
      widthM: 8,
      heightM: 3.2,
      mountHeightM: 3.0,
      workPlaneM: 0.85,
      targetLux: 500,
      luminaireId: 'panel-led-40',
      placementMode: 'auto',
      obstacles: [],
      windows: [
        {
          id: 'win-ts-1',
          name: 'Ventanal Norte',
          wallIndex: 0,
          offsetFrac: 0.5,
          widthM: 6,
          sillHeightM: 0.9,
          heightM: 1.8,
          transmittance: 0.8,
        },
      ],
    };

    const nightCfg = { scenario: 'night' as const, northAngleDeg: 0, artificialLightsOn: true, autoDaylightControl: true };
    const opt = optimizeRoomLuminaires(roomWithWindow, { ...nightCfg, scenario: 'clear_noon' });
    const lums = opt.luminaires;
    const summary = computePhotometricGrid([roomWithWindow], lums, nightCfg);

    const cfg = createDefaultLightingPanelConfig([roomWithWindow], lums);
    expect(cfg.includeTwilightRelay).toBe(true);
    expect(cfg.separateEmergency).toBe(true);

    // 1. Modo Noche: todos los circuitos energizados, reserva AEA >= 20% en modo auto
    const boardNight = buildLightingPanelBoard(
      [roomWithWindow],
      lums,
      summary,
      cfg,
      createDefaultLightingPanelSimState('night')
    );
    expect(boardNight.reserveOk).toBe(true);
    expect(boardNight.reservePct).toBeGreaterThanOrEqual(20);
    expect(boardNight.overallOk).toBe(true);
    expect(boardNight.usedModules).toBeLessThan(boardNight.capacityModules);
    expect(boardNight.branches.every((b) => b.isEnergized)).toBe(true);
    expect(boardNight.activeWatts).toBe(boardNight.totalInstalledWatts);

    // 2. Modo Día con Relé Crepuscular RC1: abre automáticamente circuito ventana (C1) y genera ahorro solar > 0%
    const boardDay = buildLightingPanelBoard(
      [roomWithWindow],
      lums,
      summary,
      cfg,
      createDefaultLightingPanelSimState('day')
    );
    const windowBranch = boardDay.branches.find((b) => !b.isEmergency && b.isDaylightControlled);
    const interiorBranch = boardDay.branches.find((b) => !b.isEmergency && !b.isDaylightControlled);
    expect(windowBranch).toBeDefined();
    expect(windowBranch!.autoOpenedByDaylight).toBe(true);
    expect(windowBranch!.isEnergized).toBe(false);
    expect(interiorBranch?.isEnergized).toBe(true);
    expect(boardDay.daylightSavingsPct).toBeGreaterThan(0);
    expect(boardDay.activeWatts).toBeLessThan(boardNight.activeWatts);

    // 3. Test ID (30 mA): dispara diferencial, corta iluminación general pero mantiene Emergencia EM activa (aguas arriba)
    const boardTripped = buildLightingPanelBoard(
      [roomWithWindow],
      lums,
      summary,
      cfg,
      { mode: 'night', breakerStates: { id1: false }, rcdTripped: true }
    );
    const generalBranches = boardTripped.branches.filter((b) => !b.isEmergency);
    const emBranch = boardTripped.branches.find((b) => b.isEmergency);
    expect(generalBranches.every((b) => !b.isEnergized)).toBe(true);
    expect(emBranch?.isEnergized).toBe(true);

    // 4. Corte general Q0: desenergiza absolutamente todo el tablero incluida emergencia
    const boardQ0Off = buildLightingPanelBoard(
      [roomWithWindow],
      lums,
      summary,
      cfg,
      { mode: 'night', breakerStates: { q0: false }, rcdTripped: false }
    );
    expect(boardQ0Off.mainEnergized).toBe(false);
    expect(boardQ0Off.branches.every((b) => !b.isEnergized)).toBe(true);
    expect(boardQ0Off.activeWatts).toBe(0);

    // 5. Caso límite: capacidad forzada insuficiente (12 mód.) reporta advertencia y reserveOk = false
    const boardTight = buildLightingPanelBoard(
      [roomWithWindow],
      lums,
      summary,
      { ...cfg, capacityModules: 12 },
      createDefaultLightingPanelSimState('night')
    );
    expect(boardTight.reserveOk).toBe(false);
    expect(boardTight.warnings.length).toBeGreaterThan(0);

    // 6. Caso límite: sin recintos (0 recintos) no arroja NaN ni excepciones
    const emptySummary = computePhotometricGrid([], [], nightCfg);
    const boardEmpty = buildLightingPanelBoard([], [], emptySummary, cfg, createDefaultLightingPanelSimState('night'));
    expect(boardEmpty.usedModules).toBeGreaterThan(0);
    expect(Number.isFinite(boardEmpty.reservePct)).toBe(true);

    // 7. Lista de materiales DIN y plano AutoCAD DXF válidos
    const bom = buildLightingPanelBom(boardNight);
    expect(bom.length).toBeGreaterThanOrEqual(5);
    expect(bom.some((it) => it.code.startsWith('GAB-'))).toBe(true);
    expect(bom.some((it) => it.code.startsWith('PIA-'))).toBe(true);
    expect(bom.some((it) => it.code.startsWith('ID-'))).toBe(true);
    expect(bom.some((it) => it.code === 'RC-ASTRO-DIN')).toBe(true);

    const dxf = generateLightingPanelDxf(boardNight);
    expect(dxf).toContain('AC1009');
    expect(dxf).toContain('TS-ILUM');
    expect(dxf).toContain('ESQUEMA UNIFILAR');
    expect(dxf).toContain('EOF');
  });
});
