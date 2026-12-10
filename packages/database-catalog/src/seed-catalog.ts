import type { ComponentCategory, MountType, ThermalZone, RoutingGroup } from '@cad/shared-schemas';

export interface CommercialDeviceSpec {
  id: string;
  manufacturer: string;
  partNumber: string;
  description: string;
  category: ComponentCategory;
  ratedCurrentA: number;
  curveOrUtilization?: string;
  coilVoltage?: string;
  dinWidthMm: number;
  heightMm: number;
  depthMm: number;
  powerLossW: number;
  mountType: MountType;
  thermalZone: ThermalZone;
  routingGroup: RoutingGroup;
}

export interface CabinetEnclosureSpec {
  id: string;
  manufacturer: string;
  model: string;
  description: string;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  dinRailsCount: number;
  maxModulesPerRail: number;
  ipRating: string;
  maxPassiveHeatW: number;
}

const d = (
  id: string, manufacturer: string, partNumber: string, description: string,
  category: ComponentCategory, ratedCurrentA: number, dinWidthMm: number,
  heightMm: number, depthMm: number, powerLossW: number, mountType: MountType,
  thermalZone: ThermalZone, routingGroup: RoutingGroup,
  curveOrUtilization?: string, coilVoltage?: string
): CommercialDeviceSpec => ({
  id, manufacturer, partNumber, description, category, ratedCurrentA,
  dinWidthMm, heightMm, depthMm, powerLossW, mountType, thermalZone,
  routingGroup, curveOrUtilization, coilVoltage,
});

export const COMMERCIAL_CATALOG_SEED: CommercialDeviceSpec[] = [
  // Guardamotores (QM) 0.5A a 63A
  d('qm-gv2me04', 'Schneider', 'GV2ME04', 'Guardamotor 0.4-0.63A', 'motor_breaker_qm', 0.63, 45, 89, 78, 2.5, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me06', 'Schneider', 'GV2ME06', 'Guardamotor 1-1.6A', 'motor_breaker_qm', 1.6, 45, 89, 78, 3.2, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me08', 'Schneider', 'GV2ME08', 'Guardamotor 2.5-4A', 'motor_breaker_qm', 4.0, 45, 89, 78, 4.0, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me14', 'Schneider', 'GV2ME14', 'Guardamotor 6-10A', 'motor_breaker_qm', 10.0, 45, 89, 78, 5.0, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me20', 'Schneider', 'GV2ME20', 'Guardamotor 13-18A', 'motor_breaker_qm', 18.0, 45, 89, 78, 6.0, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me22', 'Schneider', 'GV2ME22', 'Guardamotor 20-25A', 'motor_breaker_qm', 25.0, 45, 89, 78, 7.0, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv2me32', 'Schneider', 'GV2ME32', 'Guardamotor 24-32A', 'motor_breaker_qm', 32.0, 45, 89, 78, 8.2, 'din_rail', 'protection', 'power_high', 'AC-3'),
  d('qm-gv3p65', 'Schneider', 'GV3P65', 'Guardamotor 48-65A', 'motor_breaker_qm', 65.0, 55, 132, 136, 12.0, 'din_rail', 'protection', 'power_high', 'AC-3'),

  // Termomagnéticas (MCB) Curvas B, C y D desde 2A hasta 100A
  d('mcb-1p-2a-b', 'ABB', 'S201-B2', 'MCB 1P 2A Curva B Mando', 'mcb_1p', 2, 18, 88, 69, 1.4, 'din_rail', 'protection', 'control_low', 'Curva B'),
  d('mcb-1p-6a-c', 'ABB', 'S201-C6', 'MCB 1P 6A Curva C Mando', 'mcb_1p', 6, 18, 88, 69, 1.8, 'din_rail', 'protection', 'control_low', 'Curva C'),
  d('mcb-2p-10a-c', 'ABB', 'S202-C10', 'MCB 2P 10A Curva C', 'mcb_2p', 10, 36, 88, 69, 3.6, 'din_rail', 'protection', 'mixed', 'Curva C'),
  d('mcb-2p-16a-c', 'ABB', 'S202-C16', 'MCB 2P 16A Curva C', 'mcb_2p', 16, 36, 88, 69, 4.4, 'din_rail', 'protection', 'power_high', 'Curva C'),
  d('mcb-3p-16a-c', 'ABB', 'S203-C16', 'MCB 3P 16A Curva C', 'mcb_3p', 16, 54, 88, 69, 6.6, 'din_rail', 'protection', 'power_high', 'Curva C'),
  d('mcb-3p-25a-c', 'ABB', 'S203-C25', 'MCB 3P 25A Curva C', 'mcb_3p', 25, 54, 88, 69, 9.0, 'din_rail', 'protection', 'power_high', 'Curva C'),
  d('mcb-3p-32a-d', 'ABB', 'S203-D32', 'MCB 3P 32A Curva D Motores', 'mcb_3p', 32, 54, 88, 69, 10.5, 'din_rail', 'protection', 'power_high', 'Curva D'),
  d('mcb-3p-63a-d', 'ABB', 'S203-D63', 'MCB 3P 63A Curva D Fuerza', 'mcb_3p', 63, 54, 88, 69, 15.6, 'din_rail', 'protection', 'power_high', 'Curva D'),
  d('mcb-4p-40a-c', 'Siemens', '5SY4440-7', 'MCB 4P 40A Curva C Cabecera', 'mcb_4p', 40, 72, 90, 76, 13.2, 'din_rail', 'top_incoming', 'power_high', 'Curva C'),
  d('mcb-4p-100a-c', 'Siemens', '5SP4491-7', 'MCB 4P 100A Curva C General', 'mcb_4p', 100, 108, 90, 76, 26.0, 'din_rail', 'top_incoming', 'power_high', 'Curva C'),

  // Diferenciales (RCD)
  d('rcd-2p-25a', 'Siemens', '5SV3312-6', 'Diferencial 2P 25A 30mA AC', 'rcd_2p', 25, 36, 90, 70, 2.2, 'din_rail', 'top_incoming', 'power_high', '30mA'),
  d('rcd-4p-40a', 'Siemens', '5SV3344-6', 'Diferencial 4P 40A 30mA AC', 'rcd_4p', 40, 72, 90, 70, 5.8, 'din_rail', 'top_incoming', 'power_high', '30mA'),
  d('rcd-4p-63a', 'Siemens', '5SV3646-6', 'Diferencial 4P 63A 300mA Selectivo', 'rcd_4p', 63, 72, 90, 70, 8.4, 'din_rail', 'top_incoming', 'power_high', '300mA'),

  // Contactores AC-3 (9A a 95A)
  d('km-lc1d09-24v', 'Schneider', 'LC1D09BD', 'Contactor 9A AC-3 Bobina 24VDC', 'contactor', 9, 45, 77, 86, 3.0, 'din_rail', 'power_switching', 'power_high', 'AC-3', '24VDC'),
  d('km-lc1d09-220v', 'Schneider', 'LC1D09M7', 'Contactor 9A AC-3 Bobina 220VAC', 'contactor', 9, 45, 77, 86, 3.5, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d12-220v', 'Schneider', 'LC1D12M7', 'Contactor 12A AC-3 Bobina 220VAC', 'contactor', 12, 45, 77, 86, 4.0, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d18-220v', 'Schneider', 'LC1D18M7', 'Contactor 18A AC-3 Bobina 220VAC', 'contactor', 18, 45, 77, 86, 4.5, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d25-220v', 'Schneider', 'LC1D25M7', 'Contactor 25A AC-3 Bobina 220VAC', 'contactor', 25, 45, 85, 92, 5.5, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d32-220v', 'Schneider', 'LC1D32M7', 'Contactor 32A AC-3 Bobina 220VAC', 'contactor', 32, 45, 85, 92, 6.8, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d50a', 'Schneider', 'LC1D50AM7', 'Contactor 50A AC-3 Bobina 220VAC', 'contactor', 50, 55, 122, 120, 9.5, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),
  d('km-lc1d80', 'Schneider', 'LC1D80M7', 'Contactor 80A AC-3 Bobina 220VAC', 'contactor', 80, 85, 127, 130, 14.5, 'din_rail', 'power_switching', 'power_high', 'AC-3', '220VAC'),

  // Relés Térmicos (F)
  d('fr-lrd08', 'Schneider', 'LRD08', 'Relé Térmico 2.5-4A Clase 10A', 'thermal_relay', 4, 45, 70, 70, 3.0, 'coupled_to_parent', 'power_switching', 'power_high', 'Clase 10A'),
  d('fr-lrd14', 'Schneider', 'LRD14', 'Relé Térmico 7-10A Clase 10A', 'thermal_relay', 10, 45, 70, 70, 4.2, 'coupled_to_parent', 'power_switching', 'power_high', 'Clase 10A'),
  d('fr-lrd21', 'Schneider', 'LRD21', 'Relé Térmico 12-18A Clase 10A', 'thermal_relay', 18, 45, 70, 70, 5.0, 'coupled_to_parent', 'power_switching', 'power_high', 'Clase 10A'),
  d('fr-lrd32', 'Schneider', 'LRD32', 'Relé Térmico 23-32A Clase 10A', 'thermal_relay', 32, 45, 70, 70, 6.0, 'coupled_to_parent', 'power_switching', 'power_high', 'Clase 10A'),

  // Temporizadores, Fuentes 24VDC, PLC y Relés Auxiliares
  d('kt-re17rmmu', 'Schneider', 'RE17RMMU', 'Temporizador Multifunción 17.5mm', 'timer_on_delay', 8, 18, 90, 72, 1.5, 'din_rail', 'control_logic', 'control_low', '0.1s-100h', '24-240VAC/DC'),
  d('kt-re17rlju', 'Schneider', 'RE17RLJU', 'Temporizador Estrella-Triángulo', 'timer_star_delta', 8, 18, 90, 72, 1.5, 'din_rail', 'control_logic', 'control_low', 'Y-D', '220VAC'),
  d('psu-abl8rem24030', 'Schneider', 'ABL8REM24030', 'Fuente Switching 24VDC 3A 72W', 'power_supply_dc', 3, 54, 120, 120, 8.5, 'din_rail', 'control_logic', 'mixed', '24VDC'),
  d('psu-sitop-24v-5a', 'Siemens', '6EP1333-2BA20', 'Fuente SITOP PSU100S 24VDC 5A 120W', 'power_supply_dc', 5, 45, 125, 120, 12.0, 'din_rail', 'control_logic', 'mixed', '24VDC'),
  d('plc-s7-1200', 'Siemens', 'CPU 1212C', 'PLC Compacto 8DI/6DO 24VDC', 'plc_module', 2, 90, 100, 75, 9.0, 'din_rail', 'control_logic', 'control_low', '24VDC'),
  d('ka-cad32', 'Schneider', 'CAD32M7', 'Relé Auxiliar 3NA+2NC 220VAC', 'auxiliary_relay', 10, 45, 77, 84, 3.0, 'din_rail', 'control_logic', 'control_low', 'AC-15', '220VAC'),
  d('pfr-rm22tr33', 'Schneider', 'RM22TR33', 'Relé Falta y Secuencia de Fase 3F', 'phase_failure_relay', 5, 22.5, 90, 73, 1.8, 'din_rail', 'protection', 'control_low', '380-480VAC'),

  // Puerta Frontal (Pulsadores, Parada Emergencia, Pilotos) y Borneras
  d('pb-xb4ba31', 'Schneider', 'XB4BA31', 'Pulsador Marcha Verde Ø22mm NA', 'pushbutton_no', 6, 30, 47, 43, 0.1, 'panel_door', 'control_logic', 'control_low'),
  d('pb-xb4ba42', 'Schneider', 'XB4BA42', 'Pulsador Parada Rojo Ø22mm NC', 'pushbutton_nc', 6, 30, 47, 43, 0.1, 'panel_door', 'control_logic', 'control_low'),
  d('es-xb4bs8442', 'Schneider', 'XB4BS8442', 'Golpe de Puño Emergencia Ø40mm NC', 'emergency_stop', 6, 40, 47, 70, 0.1, 'panel_door', 'control_logic', 'control_low'),
  d('pl-xb4bv63', 'Schneider', 'XB4BV63', 'Piloto LED Verde Ø22mm 220V', 'pilot_light', 0.02, 30, 47, 54, 0.5, 'panel_door', 'control_logic', 'control_low'),
  d('pl-xb4bv64', 'Schneider', 'XB4BV64', 'Piloto LED Rojo Fallo Ø22mm 220V', 'pilot_light', 0.02, 30, 47, 54, 0.5, 'panel_door', 'control_logic', 'control_low'),
  d('tb-nsytrv42', 'Schneider', 'NSYTRV42', 'Bornera de Paso Potencia 4mm2 32A', 'terminal_block_power', 32, 6.2, 47, 47, 0.4, 'din_rail', 'bottom_terminals', 'power_high'),
  d('tb-nsytrv22', 'Schneider', 'NSYTRV22', 'Bornera de Paso Control 2.5mm2 24A', 'terminal_block_control', 24, 5.2, 47, 47, 0.2, 'din_rail', 'bottom_terminals', 'control_low'),
  d('tb-nsytrv42pe', 'Schneider', 'NSYTRV42PE', 'Bornera Tierra PE Verde-Amarillo 4mm2', 'pe_terminal', 32, 6.2, 47, 47, 0.1, 'din_rail', 'bottom_terminals', 'earth'),
];

export const CABINET_ENCLOSURES_SEED: CabinetEnclosureSpec[] = [
  { id: 'box-4mod', manufacturer: 'Genérico', model: 'MINI-4M', description: 'Caja Plástica Superficie 1 Riel 4 Módulos', widthMm: 130, heightMm: 180, depthMm: 85, dinRailsCount: 1, maxModulesPerRail: 4, ipRating: 'IP40', maxPassiveHeatW: 12 },
  { id: 'box-12mod', manufacturer: 'Schneider', model: 'Kaedra 12M', description: 'Caja Estanca 1 Riel 12 Módulos DIN', widthMm: 340, heightMm: 280, depthMm: 160, dinRailsCount: 1, maxModulesPerRail: 12, ipRating: 'IP65', maxPassiveHeatW: 26 },
  { id: 'box-24mod', manufacturer: 'Schneider', model: 'Kaedra 24M', description: 'Gabinete Plástico 2 Rieles 24 Módulos', widthMm: 340, heightMm: 460, depthMm: 160, dinRailsCount: 2, maxModulesPerRail: 12, ipRating: 'IP65', maxPassiveHeatW: 42 },
  { id: 'cab-400x500', manufacturer: 'Rittal', model: 'AX 400x500x210', description: 'Gabinete Metálico Estanco 3 Rieles', widthMm: 400, heightMm: 500, depthMm: 210, dinRailsCount: 3, maxModulesPerRail: 16, ipRating: 'IP66', maxPassiveHeatW: 65 },
  { id: 'cab-600x800', manufacturer: 'Schneider', model: 'Spacial CRN 600x800x250', description: 'Gabinete Industrial 4 Rieles con Placa y Puerta', widthMm: 600, heightMm: 800, depthMm: 250, dinRailsCount: 4, maxModulesPerRail: 24, ipRating: 'IP66', maxPassiveHeatW: 125 },
  { id: 'cab-800x1000', manufacturer: 'Rittal', model: 'VX25 800x1000x300', description: 'Gabinete Industrial Gran Potencia 5 Rieles', widthMm: 800, heightMm: 1000, depthMm: 300, dinRailsCount: 5, maxModulesPerRail: 34, ipRating: 'IP55', maxPassiveHeatW: 210 },
];
