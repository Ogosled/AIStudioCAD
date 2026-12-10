import type { SuiteModuleId } from '../store/useCadStore';

export interface SuiteModuleDef {
  id: Exclude<SuiteModuleId, 'home'>;
  name: string;
  shortName: string;
  description: string;
  available: boolean;
  badge?: string;
}

export const SUITE_MODULES: SuiteModuleDef[] = [
  {
    id: 'automation',
    name: 'Automatización y Tableros',
    shortName: 'Automatización',
    description: 'Esquemas IEC 60617 multi-hoja, PLC Ladder, Tablero 2D por marcas, BOM, DXF, Planos IRAM y Cálculo AEA',
    available: true,
    badge: 'CAD',
  },
  {
    id: 'lighting',
    name: 'Luminotecnia 3D',
    shortName: 'Luminotecnia 3D',
    description: 'Recintos 3D en planta L/U/Rect, obstáculos con sombras reales, 5 métodos automáticos, isolux y Cálculo AEA',
    available: true,
    badge: '3D',
  },
  {
    id: 'sizing',
    name: 'Cálculo Eléctrico AEA 90364',
    shortName: 'Cálculo AEA',
    description: 'Selección de conductores IRAM NM 247-3, caída de tensión ΔV%, cortocircuito Ik y protecciones PIA/QM',
    available: true,
    badge: 'AEA',
  },
];
