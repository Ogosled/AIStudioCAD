import type { Netlist } from '@cad/shared-schemas';

export interface CircuitTemplate {
  id: string;
  title: string;
  subtitle: string;
  netlist: Netlist;
}
