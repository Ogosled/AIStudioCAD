export type RoomShape =
  | 'rect'
  | 'l_shape'
  | 'u_shape'
  | 't_shape'
  | 'trapezoid'
  | 'chamfer'
  | 'custom_poly';

export type PlacementMethod =
  | 'lumen_grid'
  | 'max_spacing'
  | 'staggered_hex'
  | 'perimeter_focus'
  | 'task_zone';

export type DaylightScenario =
  | 'night'
  | 'overcast'
  | 'clear_morning'
  | 'clear_noon'
  | 'clear_afternoon';

export type CardinalOrientation = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SO' | 'O' | 'NO';

export type CircuitZoneId = 'C1' | 'C2' | 'C3';

export type SurfaceTone = 'light' | 'medium' | 'dark';
export type SurfaceKind = 'ceiling' | 'wall' | 'floor';
export type EnvironmentCleanliness = 'clean' | 'normal' | 'dirty';

export interface SurfaceTonePreset {
  id: SurfaceTone;
  label: string;
  reflectance: number;
  swatchLight: string;
  swatchDark: string;
}

export interface CleanlinessPreset {
  id: EnvironmentCleanliness;
  label: string;
  maintenanceFactor: number;
}

export const SURFACE_TONE_PRESETS: Record<SurfaceKind, SurfaceTonePreset[]> = {
  ceiling: [
    { id: 'light', label: 'Claro', reflectance: 0.8, swatchLight: '#F8F9FB', swatchDark: '#E5E7EB' },
    { id: 'medium', label: 'Medio', reflectance: 0.6, swatchLight: '#CBD5E1', swatchDark: '#94A3B8' },
    { id: 'dark', label: 'Oscuro', reflectance: 0.3, swatchLight: '#475569', swatchDark: '#334155' },
  ],
  wall: [
    { id: 'light', label: 'Claro', reflectance: 0.7, swatchLight: '#F3F4F6', swatchDark: '#D1D5DB' },
    { id: 'medium', label: 'Medio', reflectance: 0.5, swatchLight: '#B8BFC9', swatchDark: '#6B7280' },
    { id: 'dark', label: 'Oscuro', reflectance: 0.25, swatchLight: '#4B5563', swatchDark: '#374151' },
  ],
  floor: [
    { id: 'light', label: 'Claro', reflectance: 0.35, swatchLight: '#E5E7EB', swatchDark: '#9CA3AF' },
    { id: 'medium', label: 'Medio', reflectance: 0.2, swatchLight: '#9CA3AF', swatchDark: '#52525B' },
    { id: 'dark', label: 'Oscuro', reflectance: 0.1, swatchLight: '#3F3F46', swatchDark: '#27272A' },
  ],
};

export const CLEANLINESS_PRESETS: CleanlinessPreset[] = [
  { id: 'clean', label: 'Limpio', maintenanceFactor: 0.85 },
  { id: 'normal', label: 'Normal', maintenanceFactor: 0.75 },
  { id: 'dirty', label: 'Sucio', maintenanceFactor: 0.62 },
];

export function getSurfaceToneFromReflectance(surface: SurfaceKind, value?: number): SurfaceTone {
  const presets = SURFACE_TONE_PRESETS[surface];
  const fallback = surface === 'ceiling' ? 0.8 : surface === 'wall' ? 0.5 : 0.2;
  const v = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  let best = presets[0];
  let bestDist = Infinity;
  for (const preset of presets) {
    const dist = Math.abs(v - preset.reflectance);
    if (dist < bestDist) {
      bestDist = dist;
      best = preset;
    }
  }
  return best.id;
}

export function getReflectanceForSurfaceTone(surface: SurfaceKind, tone: SurfaceTone): number {
  const match = SURFACE_TONE_PRESETS[surface].find((p) => p.id === tone);
  return match ? match.reflectance : SURFACE_TONE_PRESETS[surface][1].reflectance;
}

export function getCleanlinessFromMaintenanceFactor(mf?: number): EnvironmentCleanliness {
  const v = typeof mf === 'number' && Number.isFinite(mf) ? mf : 0.8;
  let best = CLEANLINESS_PRESETS[0];
  let bestDist = Infinity;
  for (const preset of CLEANLINESS_PRESETS) {
    const dist = Math.abs(v - preset.maintenanceFactor);
    if (dist < bestDist) {
      bestDist = dist;
      best = preset;
    }
  }
  return best.id;
}

export function getMaintenanceFactorForCleanliness(cleanliness: EnvironmentCleanliness): number {
  const match = CLEANLINESS_PRESETS.find((p) => p.id === cleanliness);
  return match ? match.maintenanceFactor : 0.75;
}

export interface DaylightConfig {
  scenario: DaylightScenario;
  northAngleDeg: number; // rotación de ejes arquitectónicos respecto al Norte (0° = +Y apunta al Sur / -Y al Norte en pantalla)
  artificialLightsOn: boolean;
  autoDaylightControl?: boolean; // conmuta automáticamente circuitos cercanos a ventanas de día (Daylight Harvesting)
  circuitOverrides?: Record<string, boolean>; // override manual por `${roomId}:${circuitId}` -> ON/OFF
  emergencyMode?: boolean;
  emergencyMinLux?: number; // Mínimo Dec. 351/79: 1 lx vías escape / 5 lx salidas
}

export interface RoomWindow {
  id: string;
  name: string;
  wallIndex: number;   // arista del polígono donde se ubica (0..N-1)
  offsetFrac: number;  // posición central sobre el muro (0.1..0.9)
  widthM: number;      // ancho del vano (m)
  sillHeightM: number; // antepecho desde el suelo (m)
  heightM: number;     // alto del vano (m)
  transmittance: number; // factor transmisión lumínica (0.3..0.9)
}

export interface GlassPreset {
  id: string;
  name: string;
  transmittance: number;
}

export const GLASS_PRESETS: GlassPreset[] = [
  { id: 'clear', name: 'Vidrio Claro (τ=0.80)', transmittance: 0.8 },
  { id: 'dvh', name: 'DVH Estándar (τ=0.72)', transmittance: 0.72 },
  { id: 'solar', name: 'Control Solar (τ=0.50)', transmittance: 0.5 },
  { id: 'poly', name: 'Policarbonato (τ=0.65)', transmittance: 0.65 },
];

export interface DaylightScenarioMeta {
  id: DaylightScenario;
  name: string;
  shortName: string;
  description: string;
}

export const DAYLIGHT_SCENARIOS: DaylightScenarioMeta[] = [
  { id: 'night', name: 'Nocturno (Norma IRAM)', shortName: 'Nocturno', description: 'Cálculo reglamentario sin aporte de luz solar (0 lx exteriores)' },
  { id: 'overcast', name: 'Día Nublado (CIE)', shortName: 'Nublado', description: 'Cielo cubierto uniforme ~6500 lx difusos en todas las orientaciones' },
  { id: 'clear_morning', name: 'Soleado Mañana', shortName: 'Mañana', description: 'Aporte solar intenso desde fachadas Este / Noreste' },
  { id: 'clear_noon', name: 'Soleado Mediodía', shortName: 'Mediodía', description: 'Cielo despejado + radiación directa desde sector Norte (Hem. Sur)' },
  { id: 'clear_afternoon', name: 'Soleado Tarde', shortName: 'Tarde', description: 'Aporte solar intenso desde fachadas Oeste / Noroeste' },
];

export const ROOM_SHAPE_META: { id: RoomShape; name: string; shortName: string }[] = [
  { id: 'rect', name: 'Rectangular', shortName: 'Rect' },
  { id: 'l_shape', name: 'En L', shortName: 'En L' },
  { id: 'u_shape', name: 'En U', shortName: 'En U' },
  { id: 't_shape', name: 'En T', shortName: 'En T' },
  { id: 'trapezoid', name: 'Trapecio / Medianera', shortName: 'Trapecio' },
  { id: 'chamfer', name: 'Ochava / Chaflán', shortName: 'Ochava' },
  { id: 'custom_poly', name: 'Polígono Libre', shortName: 'Libre' },
];

export type ObstacleKind = 'column' | 'shelf' | 'partition' | 'machine' | 'beam';

export interface RoomObstacle {
  id: string;
  name: string;
  kind: ObstacleKind;
  x: number; // esquina local X respecto a room.originX (m)
  y: number; // esquina local Y respecto a room.originY (m)
  lengthX: number; // dimensión X (m)
  widthY: number;  // dimensión Y (m)
  baseZ: number;   // altura desde suelo (m)
  heightZ: number; // alto del obstáculo (m)
  blocksLuminaire: boolean; // impide colocar luminarias en su huella
  castsShadow: boolean;     // ocluye rayos 3D hacia el plano de trabajo
  color?: string;
}

export interface ObstaclePresetMeta {
  kind: ObstacleKind;
  label: string;
  shortLabel: string;
  defaultName: string;
  lengthX: number;
  widthY: number;
  baseZ: number;
  heightZ: number;
  blocksLuminaire: boolean;
  castsShadow: boolean;
  color: string;
}

export const OBSTACLE_PRESETS: ObstaclePresetMeta[] = [
  {
    kind: 'column',
    label: 'Columna Estructural',
    shortLabel: 'Columna',
    defaultName: 'Columna',
    lengthX: 0.6,
    widthY: 0.6,
    baseZ: 0,
    heightZ: 4.5,
    blocksLuminaire: true,
    castsShadow: true,
    color: '#64748b',
  },
  {
    kind: 'shelf',
    label: 'Estantería / Rack',
    shortLabel: 'Rack',
    defaultName: 'Estantería',
    lengthX: 3.0,
    widthY: 0.9,
    baseZ: 0,
    heightZ: 2.6,
    blocksLuminaire: false,
    castsShadow: true,
    color: '#d97706',
  },
  {
    kind: 'partition',
    label: 'Tabique / Mampara',
    shortLabel: 'Tabique',
    defaultName: 'Tabique',
    lengthX: 2.4,
    widthY: 0.2,
    baseZ: 0,
    heightZ: 2.2,
    blocksLuminaire: false,
    castsShadow: true,
    color: '#475569',
  },
  {
    kind: 'machine',
    label: 'Maquinaria / Banco',
    shortLabel: 'Máquina',
    defaultName: 'Máquina',
    lengthX: 2.2,
    widthY: 1.4,
    baseZ: 0,
    heightZ: 1.9,
    blocksLuminaire: false,
    castsShadow: true,
    color: '#0284c7',
  },
  {
    kind: 'beam',
    label: 'Viga / Conducto Aéreo',
    shortLabel: 'Viga',
    defaultName: 'Viga Aérea',
    lengthX: 4.0,
    widthY: 0.55,
    baseZ: 3.1,
    heightZ: 0.65,
    blocksLuminaire: true,
    castsShadow: true,
    color: '#94a3b8',
  },
];

export type LuminaireCategory = 'industrial' | 'oficina' | 'comercial' | 'exterior' | 'emergencia';

export interface LuminaireSpec {
  id: string;
  code: string;
  brand: string;
  category: LuminaireCategory;
  name: string;
  shape: 'highbay' | 'panel' | 'batten' | 'downlight' | 'flood' | 'linear' | 'spot' | 'bulkhead';
  lumens: number;
  watts: number;
  kelvin: number;
  cri: number;
  ipRating: string;
  mounting: string;
  beamAngleDeg: number;
  maxShr: number;
  iesCandelaCurve?: { angleDeg: number; cd: number }[];
}

export interface RoomTaskZone {
  xFrac: number; // 0..1 inicio X relativo
  yFrac: number; // 0..1 inicio Y relativo
  wFrac: number; // 0.2..0.8 ancho relativo
  dFrac: number; // 0.2..0.8 profundidad relativa
}

export interface LightingRoom {
  id: string;
  name: string;
  shape: RoomShape;
  originX: number; // posición X en planta 3D (m)
  originY: number; // posición Y en planta 3D (m)
  lengthM: number; // X (m)
  widthM: number;  // Y (m)
  heightM: number; // Z (m)
  workPlaneM: number;
  mountHeightM?: number; // altura personalizada de montaje de luminarias (m)
  cutWidthFrac: number; // recorte para L / U / T / Trapecio (0.25..0.65)
  cutDepthFrac: number; // recorte para L / U / T / Chaflán (0.25..0.65)
  customVertices?: { x: number; y: number }[]; // vértices locales relativos a originX/originY
  targetLux: number;
  maintenanceFactor: number;
  reflectanceCeiling: number;
  reflectanceWall: number;
  reflectanceFloor?: number;
  luminaireId: string;
  method: PlacementMethod;
  placementMode?: 'manual' | 'auto';
  manualLuminaires?: PlacedLuminaire[];
  taskZone: RoomTaskZone;
  obstacles?: RoomObstacle[];
  windows?: RoomWindow[];
}

export interface PlacedLuminaire {
  id: string;
  roomId: string;
  fixtureId: string;
  x: number; // mundo metros
  y: number;
  z: number; // altura de montaje en metros
  watts: number;
  lumens: number;
  kelvin: number;
  beamAngleDeg: number;
  shape: LuminaireSpec['shape'];
  rotationDeg?: number;
  circuitId?: CircuitZoneId; // circuito asignado dentro del recinto (C1 Zona Ventana, C2 Interior, C3 Fondo)
  iesCandelaCurve?: { angleDeg: number; cd: number }[];
}

export interface RoomCircuitStatus {
  id: CircuitZoneId;
  label: string;
  count: number;
  watts: number;
  isOn: boolean;
  isManualOverride?: boolean;
  autoReason?: string;
}

export interface PhotometricCell {
  roomId: string;
  x: number;
  y: number;
  size: number;
  lux: number;
  daylightLux?: number;
}

export interface RoomPhotometricStats {
  roomId: string;
  roomName: string;
  areaM2: number;
  luminaireCount: number;
  activeLuminaireCount?: number;
  eAvg: number;
  eMin: number;
  eMax: number;
  uniformityU0: number;
  totalWatts: number;
  installedWatts?: number;
  daylightSavingsPct?: number;
  circuits?: RoomCircuitStatus[];
  targetLux: number;
  compliant: boolean;
  obstacleCount?: number;
  shadowedPercent?: number;
  eAvgDaylight?: number;
  daylightFactorPct?: number;
  windowCount?: number;
  windowAreaM2?: number;
  mountHeightM?: number;
  powerDensityWm2?: number;
  powerDensityPer100Lx?: number;
  estimatedUgr?: number;
  maxUgrLimit?: number;
  ugrCompliant?: boolean;
}

export interface PhotometricSummary {
  cells: PhotometricCell[];
  rooms: RoomPhotometricStats[];
  totalWatts: number;
  installedWatts?: number;
  daylightSavingsPct?: number;
  totalAmps220: number;
  totalLuminaires: number;
  globalMaxLux: number;
}

export const LUMINAIRE_CATALOG: LuminaireSpec[] = [
  {
    id: 'panel-led-40',
    code: 'PL40',
    brand: 'Philips',
    category: 'oficina',
    name: 'Panel LED 60×60 40W (4800 lm · 4000K)',
    shape: 'panel',
    lumens: 4800,
    watts: 40,
    kelvin: 4000,
    cri: 82,
    ipRating: 'IP40',
    mounting: 'Empotrado 60×60',
    beamAngleDeg: 110,
    maxShr: 1.35,
  },
  {
    id: 'highbay-150',
    code: 'HB150',
    brand: 'Osram',
    category: 'industrial',
    name: 'Campana High-Bay UFO 150W (21000 lm · 5000K)',
    shape: 'highbay',
    lumens: 21000,
    watts: 150,
    kelvin: 5000,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Suspendida Cadena',
    beamAngleDeg: 90,
    maxShr: 1.2,
  },
  {
    id: 'batten-ip65-45',
    code: 'BT45',
    brand: 'Tungsram',
    category: 'industrial',
    name: 'Listón Estanco IP65 2×LED 45W (5400 lm · 4500K)',
    shape: 'batten',
    lumens: 5400,
    watts: 45,
    kelvin: 4500,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Techo / Bandeja',
    beamAngleDeg: 120,
    maxShr: 1.45,
  },
  {
    id: 'downlight-24',
    code: 'DL24',
    brand: 'Macroled',
    category: 'comercial',
    name: 'Downlight Empotrable 24W (2600 lm · 3000K)',
    shape: 'downlight',
    lumens: 2600,
    watts: 24,
    kelvin: 3000,
    cri: 85,
    ipRating: 'IP44',
    mounting: 'Empotrado Ø220',
    beamAngleDeg: 100,
    maxShr: 1.25,
  },
  {
    id: 'flood-100',
    code: 'PR100',
    brand: 'Philips',
    category: 'exterior',
    name: 'Proyector Área Industrial 100W (13500 lm · 5000K)',
    shape: 'flood',
    lumens: 13500,
    watts: 100,
    kelvin: 5000,
    cri: 75,
    ipRating: 'IP66',
    mounting: 'Brazo / Ménsula',
    beamAngleDeg: 75,
    maxShr: 1.05,
  },
  {
    id: 'panel-led-60x120-54',
    code: 'PL54',
    brand: 'Philips',
    category: 'oficina',
    name: 'Panel LED 60×120 54W (6500 lm · 4000K)',
    shape: 'panel',
    lumens: 6500,
    watts: 54,
    kelvin: 4000,
    cri: 82,
    ipRating: 'IP40',
    mounting: 'Empotrado 60×120',
    beamAngleDeg: 115,
    maxShr: 1.4,
  },
  {
    id: 'linear-susp-36',
    code: 'LS36',
    brand: 'Ledvance',
    category: 'oficina',
    name: 'Perfil Lineal Suspendido 36W (4300 lm · 4000K)',
    shape: 'linear',
    lumens: 4300,
    watts: 36,
    kelvin: 4000,
    cri: 85,
    ipRating: 'IP20',
    mounting: 'Suspendida Cable',
    beamAngleDeg: 110,
    maxShr: 1.35,
  },
  {
    id: 'downlight-12',
    code: 'DL12',
    brand: 'Macroled',
    category: 'comercial',
    name: 'Downlight Compacto 12W (1250 lm · 3000K)',
    shape: 'downlight',
    lumens: 1250,
    watts: 12,
    kelvin: 3000,
    cri: 85,
    ipRating: 'IP44',
    mounting: 'Empotrado Ø145',
    beamAngleDeg: 95,
    maxShr: 1.2,
  },
  {
    id: 'track-spot-30',
    code: 'SP30',
    brand: 'Osram',
    category: 'comercial',
    name: 'Proyector Riel CRI90 30W (3100 lm · 3500K)',
    shape: 'spot',
    lumens: 3100,
    watts: 30,
    kelvin: 3500,
    cri: 90,
    ipRating: 'IP20',
    mounting: 'Riel Electrificado',
    beamAngleDeg: 65,
    maxShr: 1.0,
  },
  {
    id: 'plafon-24',
    code: 'PF24',
    brand: 'Candela',
    category: 'comercial',
    name: 'Plafón Superficie LED 24W (2400 lm · 4000K)',
    shape: 'panel',
    lumens: 2400,
    watts: 24,
    kelvin: 4000,
    cri: 80,
    ipRating: 'IP44',
    mounting: 'Adosado Techo',
    beamAngleDeg: 120,
    maxShr: 1.4,
  },
  {
    id: 'highbay-200',
    code: 'HB200',
    brand: 'Philips',
    category: 'industrial',
    name: 'Campana High-Bay UFO 200W (29000 lm · 5000K)',
    shape: 'highbay',
    lumens: 29000,
    watts: 200,
    kelvin: 5000,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Suspendida Gancho',
    beamAngleDeg: 90,
    maxShr: 1.2,
  },
  {
    id: 'highbay-linear-120',
    code: 'HL120',
    brand: 'Ledvance',
    category: 'industrial',
    name: 'High-Bay Lineal Pasillo 120W (17400 lm · 5000K)',
    shape: 'linear',
    lumens: 17400,
    watts: 120,
    kelvin: 5000,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Suspendida Pasillo',
    beamAngleDeg: 85,
    maxShr: 1.3,
  },
  {
    id: 'batten-ip65-60',
    code: 'BT60',
    brand: 'Philips',
    category: 'industrial',
    name: 'Listón Estanco Alto Flujo 60W (7800 lm · 4000K)',
    shape: 'batten',
    lumens: 7800,
    watts: 60,
    kelvin: 4000,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Techo / Grampas',
    beamAngleDeg: 120,
    maxShr: 1.45,
  },
  {
    id: 'bulkhead-ip66-18',
    code: 'TP18',
    brand: 'Baw',
    category: 'exterior',
    name: 'Tortuga Estanca IP66 18W (1950 lm · 4000K)',
    shape: 'bulkhead',
    lumens: 1950,
    watts: 18,
    kelvin: 4000,
    cri: 80,
    ipRating: 'IP66',
    mounting: 'Aplique Muro',
    beamAngleDeg: 130,
    maxShr: 1.4,
  },
  {
    id: 'flood-200',
    code: 'PR200',
    brand: 'Ledvance',
    category: 'exterior',
    name: 'Proyector Exterior Alta Potencia 200W (27000 lm · 5000K)',
    shape: 'flood',
    lumens: 27000,
    watts: 200,
    kelvin: 5000,
    cri: 75,
    ipRating: 'IP66',
    mounting: 'Columna / Ménsula',
    beamAngleDeg: 80,
    maxShr: 1.1,
  },
  {
    id: 'emergency-6',
    code: 'EM06',
    brand: 'Atomlux',
    category: 'emergencia',
    name: 'Luminaria Autón. Emergencia 6W (650 lm · 6500K)',
    shape: 'bulkhead',
    lumens: 650,
    watts: 6,
    kelvin: 6500,
    cri: 70,
    ipRating: 'IP42',
    mounting: 'Pared / Salida',
    beamAngleDeg: 120,
    maxShr: 1.4,
  },
];

export const AMBIENT_PRESETS = [
  { id: 'taller', name: 'Nave / Taller Mecánico', lux: 300 },
  { id: 'oficina', name: 'Oficina Técnica / Control', lux: 500 },
  { id: 'laboratorio', name: 'Laboratorio / Precisión', lux: 600 },
  { id: 'deposito', name: 'Depósito / Logística', lux: 150 },
  { id: 'aula', name: 'Sala de Tableros / Capacit.', lux: 450 },
  { id: 'comercio', name: 'Local Comercial / Showroom', lux: 500 },
  { id: 'pasillo', name: 'Circulación / Pasillos', lux: 100 },
];

export const PLACEMENT_METHOD_META: { id: PlacementMethod; name: string; shortDesc: string }[] = [
  { id: 'lumen_grid', name: '1. Grilla Método Lúmenes (IRAM-AADL)', shortDesc: 'Grilla uniforme calculada por índice K, CU y flujo total requerido' },
  { id: 'max_spacing', name: '2. Relación Máxima S/Hm (Uniformidad)', shortDesc: 'Paso estrictamente acotado por SHR máximo fotométrico de la luminaria' },
  { id: 'staggered_hex', name: '3. Disposición al Tresbolillo (Alternada)', shortDesc: 'Filas desplazadas ½ paso para eliminar zonas oscuras en esquinas' },
  { id: 'perimeter_focus', name: '4. Refuerzo Perimetral + Centro', shortDesc: 'Anillo continuo siguiendo paredes L/U/T/Libre sobre mesadas + relleno' },
  { id: 'task_zone', name: '5. Zona de Trabajo Prioritaria + Ambiente', shortDesc: 'Alta iluminancia focalizada en puesto operativo y general en pasillos' },
];

export function createDefaultDaylightConfig(): DaylightConfig {
  return {
    scenario: 'clear_noon',
    northAngleDeg: 0,
    artificialLightsOn: true,
    autoDaylightControl: true,
  };
}

export function createDefaultRooms(): LightingRoom[] {
  return [
    {
      id: 'room-1',
      name: 'Nave Taller',
      shape: 'rect',
      originX: 0,
      originY: 0,
      lengthM: 12,
      widthM: 8,
      heightM: 4.5,
      workPlaneM: 0.85,
      mountHeightM: 4.1,
      cutWidthFrac: 0.45,
      cutDepthFrac: 0.45,
      targetLux: 300,
      maintenanceFactor: 0.75,
      reflectanceCeiling: 0.8,
      reflectanceWall: 0.5,
      reflectanceFloor: 0.2,
      luminaireId: 'batten-ip65-45',
      method: 'lumen_grid',
      taskZone: { xFrac: 0.2, yFrac: 0.25, wFrac: 0.45, dFrac: 0.5 },
      obstacles: [
        {
          id: 'obs-c1',
          name: 'Columna C1',
          kind: 'column',
          x: 5.7,
          y: 3.7,
          lengthX: 0.6,
          widthY: 0.6,
          baseZ: 0,
          heightZ: 4.5,
          blocksLuminaire: true,
          castsShadow: true,
          color: '#64748b',
        },
        {
          id: 'obs-r1',
          name: 'Estantería R1',
          kind: 'shelf',
          x: 1.5,
          y: 1.2,
          lengthX: 3.2,
          widthY: 0.9,
          baseZ: 0,
          heightZ: 2.6,
          blocksLuminaire: false,
          castsShadow: true,
          color: '#d97706',
        },
      ],
      windows: [
        {
          id: 'win-1',
          name: 'Ventana V1',
          wallIndex: 0,
          offsetFrac: 0.35,
          widthM: 3.2,
          sillHeightM: 1.1,
          heightM: 1.6,
          transmittance: 0.8,
        },
        {
          id: 'win-2',
          name: 'Ventana V2',
          wallIndex: 2,
          offsetFrac: 0.65,
          widthM: 2.8,
          sillHeightM: 1.1,
          heightM: 1.6,
          transmittance: 0.72,
        },
      ],
    },
    {
      id: 'room-2',
      name: 'Oficina Control',
      shape: 'l_shape',
      originX: 12.6,
      originY: 0,
      lengthM: 7,
      widthM: 8,
      heightM: 3.1,
      workPlaneM: 0.85,
      mountHeightM: 3.0,
      cutWidthFrac: 0.42,
      cutDepthFrac: 0.45,
      targetLux: 500,
      maintenanceFactor: 0.85,
      reflectanceCeiling: 0.8,
      reflectanceWall: 0.7,
      reflectanceFloor: 0.2,
      luminaireId: 'panel-led-40',
      method: 'perimeter_focus',
      taskZone: { xFrac: 0.15, yFrac: 0.15, wFrac: 0.5, dFrac: 0.45 },
      obstacles: [
        {
          id: 'obs-t1',
          name: 'Tabique T1',
          kind: 'partition',
          x: 1.2,
          y: 4.5,
          lengthX: 2.2,
          widthY: 0.18,
          baseZ: 0,
          heightZ: 2.1,
          blocksLuminaire: false,
          castsShadow: true,
          color: '#475569',
        },
      ],
      windows: [
        {
          id: 'win-3',
          name: 'Ventanal V1',
          wallIndex: 0,
          offsetFrac: 0.5,
          widthM: 2.4,
          sillHeightM: 0.9,
          heightM: 1.5,
          transmittance: 0.72,
        },
      ],
    },
  ];
}
