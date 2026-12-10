import type { CircuitTemplate } from './templateTypes';
import { circuit01Direct } from './circuit01Direct';
import { circuit02Reversing } from './circuit02Reversing';
import { circuit03StarDelta } from './circuit03StarDelta';
import { circuit04SinglePhase } from './circuit04SinglePhase';
import { circuit05DcMotor } from './circuit05DcMotor';
import { circuit06SensorsTimers } from './circuit06SensorsTimers';
import { circuit07PlcLadder } from './circuit07PlcLadder';

export type { CircuitTemplate } from './templateTypes';

export const BUILTIN_CIRCUITS: CircuitTemplate[] = [
  {
    id: '00-lienzo-blanco',
    title: '0) Lienzo Nuevo en Blanco (Crear desde Cero)',
    subtitle: 'Hoja técnica IEC 60617 vacía lista para insertar símbolos con Drag & Drop, Bus 3F y Cableado libre',
    netlist: {
      name: 'Nuevo Proyecto CAD Industrial',
      description: 'Lienzo en blanco para diseño libre de esquemas de fuerza y comando',
      nodes: [],
      wires: [],
    },
  },
  circuit01Direct,
  circuit02Reversing,
  circuit03StarDelta,
  circuit04SinglePhase,
  circuit05DcMotor,
  circuit06SensorsTimers,
  circuit07PlcLadder,
];
