import type { Component, Netlist } from '@cad/shared-schemas';

export interface CrossRefEntry {
  nodeId: string;
  tag: string;
  sheetIndex: number;
  coord: string; // ej. "1/B4"
  role: '3P' | 'NA' | 'NC' | 'T-NA' | 'T-NC' | 'TERM-NC' | 'TERM-NA' | 'COIL';
  pinsLabel: string;
  summary: string;
}

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export function getSchematicGridCoord(x = 0, y = 0, sheetIndex = 1): string {
  const colIdx = Math.max(0, Math.min(7, Math.floor((x + 40) / 145)));
  const rowIdx = Math.max(1, Math.min(7, Math.floor((y + 40) / 95) + 1));
  return `${sheetIndex}/${COLS[colIdx]}${rowIdx}`;
}

function classifyRole(comp: Component): { role: CrossRefEntry['role']; pinsLabel: string } | null {
  const sym = comp.symbolId || '';
  if (sym === 'coil-a1-a2') return { role: 'COIL', pinsLabel: 'A1-A2' };
  if (sym === 'thermal-contact-nc') return { role: 'TERM-NC', pinsLabel: '95-96' };
  if (sym === 'thermal-contact-no') return { role: 'TERM-NA', pinsLabel: '97-98' };
  if (sym === 'timer-contact-no') return { role: 'T-NA', pinsLabel: '67-68' };
  if (sym === 'timer-contact-nc') return { role: 'T-NC', pinsLabel: '55-56' };
  if (sym === 'aux-contact-nc' || (comp.category === 'auxiliary_relay' && comp.state?.['type'] === 'NC')) {
    return { role: 'NC', pinsLabel: '21-22' };
  }
  if (sym === 'aux-contact-no' || comp.category === 'auxiliary_relay') {
    return { role: 'NA', pinsLabel: '13-14' };
  }
  if (!comp.linkedTag && (comp.category === 'contactor' || comp.category === 'reversing_contactor')) {
    return { role: '3P', pinsLabel: '1-6' };
  }
  return null;
}

/**
 * Calcula referencias cruzadas IEC normativas (Hoja/Columna+Fila) agrupadas por aparato maestro
 * (bobinas, temporizadores, sensores, relés térmicos) para mostrar todos sus contactos asociados.
 */
export function computeCrossReferences(netlist: Netlist): Map<string, CrossRefEntry[]> {
  const result = new Map<string, CrossRefEntry[]>();
  const sheetOrder = new Map<string, number>();
  (netlist.sheets && netlist.sheets.length > 0 ? netlist.sheets : [{ id: 'sheet-1', name: 'Hoja 1' }]).forEach((s, idx) => {
    sheetOrder.set(s.id, idx + 1);
  });

  const byFamily = new Map<string, Component[]>();
  for (const n of netlist.nodes) {
    if (n.category.startsWith('power_source_') || n.category.includes('terminal')) continue;
    const famKey = (n.linkedTag || n.tag || '').trim();
    if (!famKey) continue;
    if (!byFamily.has(famKey)) byFamily.set(famKey, []);
    byFamily.get(famKey)!.push(n);
  }

  for (const members of byFamily.values()) {
    if (members.length < 2) continue;
    for (const parent of members) {
      const isMaster =
        parent.symbolId === 'coil-a1-a2' ||
        parent.category.startsWith('timer') ||
        parent.category === 'limit_switch' ||
        parent.symbolId === 'thermal-relay' ||
        parent.category === 'phase_failure_relay' ||
        (!parent.linkedTag && parent.category === 'contactor');
      if (!isMaster) continue;

      const entries: CrossRefEntry[] = [];
      for (const other of members) {
        if (other.id === parent.id) continue;
        const info = classifyRole(other);
        if (!info) continue;
        const sheetIdx = sheetOrder.get(other.sheetId || 'sheet-1') || 1;
        const coord = getSchematicGridCoord(other.x ?? 0, other.y ?? 0, sheetIdx);
        entries.push({
          nodeId: other.id,
          tag: other.tag,
          sheetIndex: sheetIdx,
          coord,
          role: info.role,
          pinsLabel: info.pinsLabel,
          summary: `${info.pinsLabel}:${coord}`,
        });
      }
      if (entries.length > 0) {
        result.set(parent.id, entries);
      }
    }
  }

  return result;
}
