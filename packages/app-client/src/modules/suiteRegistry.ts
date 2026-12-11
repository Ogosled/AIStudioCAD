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
    name: 'Automatismo',
    shortName: 'Automatismo',
    description: 'Esquemas IEC 60617 multi-hoja, PLC Ladder, Tablero 2D por marcas, BOM, DXF, Planos IRAM y Cálculo Eléctrico',
    available: true,
    badge: 'CAD',
  },
  {
    id: 'lighting',
    name: 'Luminotecnia',
    shortName: 'Luminotecnia',
    description: 'Recintos 3D en planta L/U/Rect, obstáculos con sombras reales, 5 métodos automáticos, isolux y Cálculo Eléctrico',
    available: true,
    badge: '3D',
  },
  {
    id: 'sizing',
    name: 'Cálculo Eléctrico',
    shortName: 'Cálculo Eléctrico',
    description: 'Selección de conductores IRAM NM 247-3, caída de tensión ΔV%, cortocircuito Ik y protecciones PIA/QM',
    available: true,
    badge: 'AEA',
  },
];
