import type { Component, Netlist } from '@cad/shared-schemas';

export type ErcRuleCode =
  | 'DUPLICATE_TAG'
  | 'ORPHAN_LINKED_CONTACT'
  | 'MISSING_RETURN'
  | 'FLOATING_NODE'
  | 'MISSING_POWER_SOURCE';

export interface ErcIssue {
  id: string;
  code: ErcRuleCode;
  severity: 'error' | 'warning';
  message: string;
  nodeId?: string;
  sheetId?: string;
}

const MASTER_EXCLUDED_CATEGORIES = new Set([
  'power_source_ac',
  'power_source_dc',
  'power_supply_dc',
  'terminal_block_power',
  'terminal_block_control',
  'pe_terminal',
]);

function isCoilOrPilot(c: Component): boolean {
  return (
    c.symbolId === 'coil-a1-a2' ||
    c.symbolId === 'coil-brake' ||
    c.category === 'pilot_light' ||
    c.category.startsWith('timer')
  );
}

/** Analiza el esquema activo en busca de errores de diseño eléctrico antes de simular o exportar planos. */
export function runSchematicErc(netlist: Netlist): ErcIssue[] {
  const issues: ErcIssue[] = [];
  const nodes = netlist.nodes || [];
  const wires = netlist.wires || [];
  if (nodes.length === 0) return issues;

  // 1. Verificar presencia de alimentación eléctrica en el proyecto
  const hasPowerSource = nodes.some(
    (n) =>
      n.category === 'power_source_ac' ||
      n.category === 'power_source_dc' ||
      n.category === 'power_supply_dc'
  );
  if (!hasPowerSource) {
    issues.push({
      id: 'erc-no-source',
      code: 'MISSING_POWER_SOURCE',
      severity: 'error',
      message: 'El esquema no tiene fuente de alimentación (Red 3F+N+PE, Fase o +24V CC).',
    });
  }

  // 2. Tags duplicados entre elementos principales (sin linkedTag)
  const masterTags = new Map<string, Component[]>();
  const availableMasterTagSet = new Set<string>();
  for (const n of nodes) {
    if (MASTER_EXCLUDED_CATEGORIES.has(n.category)) continue;
    const t = (n.tag || '').trim();
    if (!t) continue;
    if (!n.linkedTag) {
      availableMasterTagSet.add(t);
      // En contactores es válido coexistir potencia 3P (contactor-3p) + bobina A1-A2 (coil-a1-a2) con el mismo tag
      const isCoilForContactor =
        n.symbolId === 'coil-a1-a2' &&
        nodes.some((o) => o.id !== n.id && o.tag === t && o.symbolId?.includes('contactor'));
      if (!isCoilForContactor) {
        if (!masterTags.has(t)) masterTags.set(t, []);
        masterTags.get(t)!.push(n);
      }
    }
  }

  for (const [tag, list] of masterTags.entries()) {
    if (list.length > 1) {
      issues.push({
        id: `erc-dup-${tag}`,
        code: 'DUPLICATE_TAG',
        severity: 'warning',
        message: `Tag "${tag}" asignado a ${list.length} componentes independientes.`,
        nodeId: list[1].id,
        sheetId: list[1].sheetId,
      });
    }
  }

  // 3. Contactos auxiliares/térmicos/temporizadores vinculados a un tag inexistente
  for (const n of nodes) {
    if (!n.linkedTag) continue;
    const parentExists = nodes.some(
      (p) => p.id !== n.id && !p.linkedTag && (p.tag || '').trim() === n.linkedTag
    );
    if (!parentExists && !availableMasterTagSet.has(n.linkedTag)) {
      issues.push({
        id: `erc-orphan-${n.id}`,
        code: 'ORPHAN_LINKED_CONTACT',
        severity: 'error',
        message: `Contacto ${n.tag} (${n.id}) referencia a "${n.linkedTag}", que no existe en el esquema.`,
        nodeId: n.id,
        sheetId: n.sheetId,
      });
    }
  }

  // Mapa de pines conectados por componente
  const pinsByNode = new Map<string, Set<string>>();
  for (const w of wires) {
    if (!pinsByNode.has(w.fromNode)) pinsByNode.set(w.fromNode, new Set());
    if (!pinsByNode.has(w.toNode)) pinsByNode.set(w.toNode, new Set());
    pinsByNode.get(w.fromNode)!.add(w.fromPin);
    pinsByNode.get(w.toNode)!.add(w.toPin);
  }

  for (const n of nodes) {
    const connPins = pinsByNode.get(n.id);
    if (!connPins || connPins.size === 0) {
      if (wires.length > 0 && !MASTER_EXCLUDED_CATEGORIES.has(n.category)) {
        issues.push({
          id: `erc-float-${n.id}`,
          code: 'FLOATING_NODE',
          severity: 'warning',
          message: `Componente ${n.tag} sin conductores conectados.`,
          nodeId: n.id,
          sheetId: n.sheetId,
        });
      }
      continue;
    }

    // 4. Bobinas y pilotos con entrada A1/X1 conectada pero sin retorno A2/X2
    if (isCoilOrPilot(n)) {
      const hasSupply = connPins.has('A1') || connPins.has('X1') || connPins.has('1');
      const hasReturn = connPins.has('A2') || connPins.has('X2') || connPins.has('2');
      if (hasSupply && !hasReturn) {
        issues.push({
          id: `erc-ret-${n.id}`,
          code: 'MISSING_RETURN',
          severity: 'error',
          message: `${n.tag} tiene alimentación pero le falta cablear el retorno (A2/X2).`,
          nodeId: n.id,
          sheetId: n.sheetId,
        });
      }
    }
  }

  return issues;
}
