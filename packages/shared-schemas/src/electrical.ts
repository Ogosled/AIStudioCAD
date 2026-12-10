import { z } from 'zod';

export const ElectricalPotentialSchema = z.enum([
  'L1',
  'L2',
  'L3',
  'N',
  'PE',
  'DC_POS',
  'DC_NEG',
  'FLOATING',
  'SHORT_CIRCUIT',
]);
export type ElectricalPotential = z.infer<typeof ElectricalPotentialSchema>;

export const PinTypeSchema = z.enum(['power', 'control', 'neutral', 'pe']);
export type PinType = z.infer<typeof PinTypeSchema>;

export const PinSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    x: z.number(),
    y: z.number(),
    type: PinTypeSchema,
  })
  .refine(
    (pin) =>
      Number.isInteger(pin.x) &&
      Number.isInteger(pin.y) &&
      pin.x % 10 === 0 &&
      pin.y % 10 === 0,
    {
      message: 'Pin coordinates (x, y) must be exact multiples of 10',
    }
  );
export type Pin = z.infer<typeof PinSchema>;

export const ComponentCategorySchema = z.enum([
  // Legacy / Alias
  'motor_3ph',
  'motor_dc',
  'breaker',
  'pushbutton',
  'timer',
  // Motores
  'motor_3ph_ind',
  'motor_3ph_dahlander',
  'motor_1ph',
  'motor_dc_shunt',
  'motor_dc_series',
  // Maniobra
  'contactor',
  'reversing_contactor',
  'solid_state_relay',
  // Protección
  'mcb_1p',
  'mcb_2p',
  'mcb_3p',
  'mcb_4p',
  'rcd_2p',
  'rcd_4p',
  'motor_breaker_qm',
  'thermal_relay',
  'fuse_holder',
  'phase_failure_relay',
  // Comando y Lógica
  'pushbutton_no',
  'pushbutton_nc',
  'emergency_stop',
  'selector_switch',
  'limit_switch',
  'timer_on_delay',
  'timer_off_delay',
  'timer_star_delta',
  'auxiliary_relay',
  'plc_module',
  // Alimentación y Bornes
  'power_supply_dc',
  'control_transformer',
  'terminal_block_power',
  'terminal_block_control',
  'pe_terminal',
  'pilot_light',
  'panel_meter',
  'power_source_ac',
  'power_source_dc',
]);
export type ComponentCategory = z.infer<typeof ComponentCategorySchema>;

export const ThermalZoneSchema = z.enum([
  'top_incoming',
  'protection',
  'power_switching',
  'control_logic',
  'bottom_terminals',
]);
export type ThermalZone = z.infer<typeof ThermalZoneSchema>;

export const MountTypeSchema = z.enum([
  'din_rail',
  'panel_door',
  'direct_plate',
  'coupled_to_parent',
  'field_external',
]);
export type MountType = z.infer<typeof MountTypeSchema>;

export const RoutingGroupSchema = z.enum([
  'power_high',
  'control_low',
  'mixed',
  'earth',
]);
export type RoutingGroup = z.infer<typeof RoutingGroupSchema>;

export const ComponentSchema = z.object({
  id: z.string(),
  tag: z.string(),
  category: ComponentCategorySchema,
  state: z.record(z.string(), z.unknown()),
  linkedTag: z.string().optional(),
  dinWidthMm: z.number(),
  powerLossW: z.number(),
  thermalZone: ThermalZoneSchema,
  pins: z.array(PinSchema).optional(),
  // Propiedades eléctricas paramétricas
  ratedCurrentA: z.number().optional(),
  coilVoltage: z.string().optional(),
  contactConfiguration: z.string().optional(),
  // Propiedades físicas paramétricas
  mountType: MountTypeSchema.optional(),
  widthMm: z.number().optional(),
  heightMm: z.number().optional(),
  depthMm: z.number().optional(),
  clearanceTopMm: z.number().optional(),
  clearanceBottomMm: z.number().optional(),
  routingGroup: RoutingGroupSchema.optional(),
  // Posición en lienzo CAD
  x: z.number().optional(),
  y: z.number().optional(),
  rotation: z.number().optional(),
  sheetId: z.string().optional(),
  catalogId: z.string().optional(),
  symbolId: z.string().optional(),
});
export type Component = z.infer<typeof ComponentSchema>;

export const WayPointSchema = z.object({
  x: z.number(),
  y: z.number(),
});
export type WayPoint = z.infer<typeof WayPointSchema>;

export const WireSchema = z.object({
  id: z.string().optional(),
  fromNode: z.string(),
  fromPin: z.string(),
  toNode: z.string(),
  toPin: z.string(),
  gaugeMm2: z.number().optional(),
  wireNumber: z.string().optional(),
  sheetId: z.string().optional(),
  // Quiebre ortogonal manual (coordenada absoluta del tramo intermedio, grilla 10px)
  bendX: z.number().optional(),
  bendY: z.number().optional(),
  // Polilínea ortogonal libre para ajuste manual independiente horizontal y vertical
  waypoints: z.array(WayPointSchema).optional(),
  // Empalme directo conductor-a-conductor (origen y/o destino sobre otro cable)
  fromTapPoint: WayPointSchema.optional(),
  tapPoint: WayPointSchema.optional(),
});
export type Wire = z.infer<typeof WireSchema>;

export const SheetMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type SheetMeta = z.infer<typeof SheetMetaSchema>;

export const NetlistSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  sheets: z.array(SheetMetaSchema).optional(),
  nodes: z.array(ComponentSchema),
  wires: z.array(WireSchema),
});
export type Netlist = z.infer<typeof NetlistSchema>;

export const SymbolMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  iecStandard: z.string().optional(),
  category: ComponentCategorySchema,
  dinWidthMm: z.number(),
  powerLossW: z.number(),
  thermalZone: ThermalZoneSchema,
  mountType: MountTypeSchema.optional(),
  widthPx: z.number().optional(),
  heightPx: z.number().optional(),
  pins: z.array(PinSchema),
});
export type SymbolMeta = z.infer<typeof SymbolMetaSchema>;
