import { describe, it, expect } from 'vitest';
import {
  LUMINAIRE_CATALOG,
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
  getEffectiveMountHeight,
  getFixture,
  getRoomLuminaires,
  pointInPolygon,
  polygonArea,
} from '../packages/app-client/src/lighting/lightingEngine';
import { auditLightingRoomsAea } from '../packages/app-client/src/sizing/aea90364Engine';
import { buildAutoReportDraft } from '../packages/app-client/src/lighting/lightingReportData';
import { buildLightingDocxBytes } from '../packages/app-client/src/lighting/lightingReportExporter';
import { generateLightingPlanDxf } from '../packages/app-client/src/lighting/lightingDxfExporter';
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
    const lowGrid = computePhotometricGrid([lowRoom], lowLums);

    expect(lowGrid.rooms[0].eAvg).toBeGreaterThan(highGrid.rooms[0].eAvg);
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
});
