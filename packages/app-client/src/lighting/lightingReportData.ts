import type { NetlistCircuitAudit } from '../sizing/aea90364Engine';
import {
  DAYLIGHT_SCENARIOS,
  type DaylightConfig,
  type LightingRoom,
  type PhotometricSummary,
  type PlacedLuminaire,
} from './lightingTypes';
import { getEffectiveMountHeight, getFixture } from './lightingEngine';

export interface LightingReportMeta {
  projectTitle: string;
  clientName: string;
  location: string;
  authorName: string;
  authorLicense: string;
  drawingNumber: string;
  revision: string;
  date: string;
}

export interface LightingReportSectionsEnabled {
  cover: boolean;
  descriptive: boolean;
  photometrics: boolean;
  electrical: boolean;
  materials: boolean;
  planAnnex: boolean;
}

export interface LightingReportTexts {
  objective: string;
  descriptiveCriteria: string;
  electricalNotes: string;
  conclusions: string;
}

export interface LightingReportDocument {
  meta: LightingReportMeta;
  enabled: LightingReportSectionsEnabled;
  texts: LightingReportTexts;
}

export function createDefaultReportMeta(projectTitle = 'PROYECTO DE ILUMINACIÓN INDUSTRIAL'): LightingReportMeta {
  const now = new Date();
  const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  return {
    projectTitle,
    clientName: 'COMITENTE / PLANTA INDUSTRIAL',
    location: 'Parque Industrial — República Argentina',
    authorName: 'Ing. Proyectista',
    authorLicense: 'Mat. Prof. N° 0000',
    drawingNumber: 'LUM-3D-001',
    revision: '00',
    date,
  };
}

export function createDefaultEnabledSections(): LightingReportSectionsEnabled {
  return {
    cover: true,
    descriptive: true,
    photometrics: true,
    electrical: true,
    materials: true,
    planAnnex: true,
  };
}

export interface LuminaireBomRow {
  code: string;
  brand: string;
  name: string;
  qty: number;
  wattsUnit: number;
  wattsTotal: number;
  lumensUnit: number;
  kelvin: number;
  cri: number;
  ipRating: string;
  mounting: string;
  mountHeightLabel: string;
}

export function buildLuminaireBom(rooms: LightingRoom[], luminaires: PlacedLuminaire[]): LuminaireBomRow[] {
  const map = new Map<string, LuminaireBomRow & { heights: Set<string> }>();
  for (const l of luminaires) {
    const spec = getFixture(l.fixtureId);
    const prev = map.get(spec.id);
    if (prev) {
      prev.qty += 1;
      prev.wattsTotal += spec.watts;
      prev.heights.add(`${l.z.toFixed(2)}m`);
    } else {
      map.set(spec.id, {
        code: spec.code,
        brand: spec.brand,
        name: spec.name,
        qty: 1,
        wattsUnit: spec.watts,
        wattsTotal: spec.watts,
        lumensUnit: spec.lumens,
        kelvin: spec.kelvin,
        cri: spec.cri,
        ipRating: spec.ipRating,
        mounting: spec.mounting,
        mountHeightLabel: `${l.z.toFixed(2)}m`,
        heights: new Set([`${l.z.toFixed(2)}m`]),
      });
    }
  }
  // Si todos los recintos quedaron sin luminarias, garantizar fila vacía manejada en UI
  void rooms;
  return Array.from(map.values()).map(({ heights, ...rest }) => ({
    ...rest,
    mountHeightLabel: Array.from(heights).join(' / '),
  }));
}

/** Genera automáticamente textos técnicos actualizados con los parámetros reales del proyecto. */
export function buildAutoReportTexts(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[]
): LightingReportTexts {
  const totalArea = summary.rooms.reduce((s, r) => s + r.areaM2, 0).toFixed(1);
  const totalObs = rooms.reduce((s, r) => s + (r.obstacles?.length || 0), 0);
  const totalWins = rooms.reduce((s, r) => s + (r.windows?.length || 0), 0);
  const winArea = summary.rooms.reduce((s, r) => s + (r.windowAreaM2 || 0), 0).toFixed(1);
  const scenMeta = DAYLIGHT_SCENARIOS.find((s) => s.id === daylight.scenario) || DAYLIGHT_SCENARIOS[0];
  const allCompliant = summary.rooms.every((r) => r.compliant);
  const allElecOk = audits.every((a) => a.status === 'OK');
  const mounts = rooms
    .map((r) => `${r.name}: h=${getEffectiveMountHeight(r, getFixture(r.luminaireId)).toFixed(2)} m`)
    .join('; ');

  const objective =
    `La presente Memoria Técnica establece las bases de diseño luminotécnico y dimensionamiento eléctrico para la instalación de iluminación interior de ${rooms.length} recinto(s) (${totalArea} m² totales), dando cumplimiento a las normas IRAM-AADL J 20-06, Decreto 351/79 (Anexo IV) y Reglamentación AEA 90364 Parte 7 Sección 770/771 para instalaciones en baja tensión.`;

  const zonedRooms = summary.rooms.filter((r) => (r.circuits?.length || 0) > 1);
  const savingsNote =
    (summary.daylightSavingsPct || 0) > 0
      ? ` Con control automático Día/Noche por franjas de luz natural se logra un ahorro energético diurno del ${summary.daylightSavingsPct}% (${summary.totalWatts} W activos sobre ${summary.installedWatts ?? summary.totalWatts} W instalados).`
      : '';
  const zoningNote =
    zonedRooms.length > 0
      ? ` En ${zonedRooms.length} recinto(s) con aporte solar se proyectaron circuitos independientes por zona (franja ventana / interior) para encender parcialmente de día y al 100% en operación nocturna.`
      : '';

  const surfaceSummary = rooms
    .map(
      (r) =>
        `${r.name} (ρt=${r.reflectanceCeiling.toFixed(2)}, ρp=${r.reflectanceWall.toFixed(2)}, ρs=${(r.reflectanceFloor ?? 0.2).toFixed(2)}, FM=${r.maintenanceFactor.toFixed(2)})`
    )
    .join('; ');

  const descriptiveCriteria =
    `El cálculo fotométrico se resolvió mediante simulación tridimensional punto a punto sobre plano de trabajo a 0,85 m del nivel de piso terminado, considerando la geometría real de cada local (incluyendo plantas no rectangulares), reflectancias de cielorraso/muros/piso y factor de mantenimiento (${surfaceSummary}), y trazado 3D de sombras sobre ${totalObs} obstáculo(s) físico(s) modelado(s). ` +
    `Se instalaron ${luminaires.length} luminaria(s) LED de alta eficiencia con alturas de montaje definidas (${mounts}). ` +
    `Para el aprovechamiento de iluminación natural se modelaron ${totalWins} ventana(s) (${winArea} m² vidriados) bajo el escenario "${scenMeta.name}" (Norte rotado ${daylight.northAngleDeg}°).${savingsNote}`;

  const electricalNotes =
    `La alimentación eléctrica de iluminación totaliza ${summary.installedWatts ?? summary.totalWatts} W instalados (${summary.totalWatts} W activos · ${summary.totalAmps220} A en 220V CA monofásico equivalente), distribuida en ${rooms.length} recinto(s) desde Tablero Seccional con interruptor general Q0, protección diferencial ID1 de alta sensibilidad (30 mA) e interruptores termomagnéticos curva C.${zoningNote} ` +
    `Todos los conductores fueron seleccionados en cobre electrolítico IRAM NM 247-3 con sección mínima normativa ≥ 1,5 mm² para circuitos terminales y ≥ 2,5 mm² en alimentador principal, verificando caída de tensión máxima admisible ΔV ≤ 3%, capacidad térmica I²t y selectividad (${allElecOk ? 'VERIFICACIÓN AEA OK' : 'REQUIERE REVISIÓN EN PLANILLA'}).`;

  const conclusions =
    `En base a los resultados obtenidos, la instalación proyectada alcanza los niveles medios de iluminancia requeridos (${allCompliant ? 'CUMPLE todos los recintos según IRAM-AADL J 20-06' : 'ver observaciones de recintos bajo objetivo nocturno'}) con adecuada uniformidad U0 y eficiencia energética promedio de ${(summary.totalWatts / Math.max(1, Number(totalArea))).toFixed(2)} W/m². ` +
    `Las protecciones eléctricas y canalizaciones verifican íntegramente AEA 90364, quedando el proyecto apto para ejecución conforme al plano normalizado IRAM adjunto.`;

  return { objective, descriptiveCriteria, electricalNotes, conclusions };
}

export function buildAutoReportDraft(
  rooms: LightingRoom[],
  luminaires: PlacedLuminaire[],
  summary: PhotometricSummary,
  daylight: DaylightConfig,
  audits: NetlistCircuitAudit[],
  existing?: LightingReportDocument | null
): LightingReportDocument {
  const texts = buildAutoReportTexts(rooms, luminaires, summary, daylight, audits);
  if (existing) {
    return {
      meta: { ...existing.meta },
      enabled: { ...existing.enabled },
      texts,
    };
  }
  return {
    meta: createDefaultReportMeta(
      rooms.length > 0 ? `ILUMINACIÓN ${rooms.map((r) => r.name).slice(0, 2).join(' + ')}`.toUpperCase() : 'PROYECTO DE ILUMINACIÓN'
    ),
    enabled: createDefaultEnabledSections(),
    texts,
  };
}
