import React, { useEffect, useMemo, useState } from 'react';
import { RotateCw, Trash2, Power, Tag, Link2, AlertOctagon, Copy, Flame, Radio, Timer, Check, X, Cpu } from 'lucide-react';
import { getSymbolById } from '@cad/symbol-assets';
import type { Component, Wire } from '@cad/shared-schemas';
import { MobileBottomSheet } from './MobileBottomSheet';

export interface InspectorPanelProps {
  selectedNode: Component;
  allNodes: Component[];
  wires: Wire[];
  onUpdate: (nodeId: string, patch: Partial<Component>) => void;
  onRenameTag?: (nodeId: string, newTag: string) => void;
  onToggleContactType?: (nodeId: string) => void;
  onToggleAction: (nodeId: string) => void;
  onRotate: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onDuplicate: () => void;
  onEditPlcLadder?: (nodeId: string) => void;
  onClose?: () => void;
  isDark?: boolean;
}

function describeParentRole(n: Component): string {
  const s = n.symbolId || '';
  if (n.category === 'limit_switch') return s === 'limit-switch' ? 'Fin Carrera' : 'Sensor';
  if (n.category === 'timer_off_delay' || s === 'coil-timer-off') return 'Temp. TOF';
  if (n.category.startsWith('timer')) return 'Temp. TON';
  if (n.category === 'thermal_relay') return 'Térmico';
  if (n.category === 'phase_failure_relay') return 'Vigil. Fases';
  if (n.category.includes('contactor')) return 'Contactor';
  if (n.category === 'selector_switch') return 'Selector';
  if (n.category === 'emergency_stop') return 'Emergencia';
  return 'Relé/Mando';
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedNode, allNodes, wires, onUpdate, onRenameTag, onToggleContactType, onToggleAction, onRotate, onDelete, onDuplicate, onEditPlcLadder, onClose,
  isDark = false,
}) => {
  const sym = getSymbolById(selectedNode.symbolId || selectedNode.category);
  const pins = sym?.pins && sym.pins.length > 0 ? sym.pins : selectedNode.pins || [];
  const cat = selectedNode.category;
  const symId = selectedNode.symbolId || '';

  const [tagDraft, setTagDraft] = useState(selectedNode.tag);
  const [linkDraft, setLinkDraft] = useState(selectedNode.linkedTag || '');
  useEffect(() => {
    setTagDraft(selectedNode.tag);
    setLinkDraft(selectedNode.linkedTag || '');
  }, [selectedNode.id, selectedNode.tag, selectedNode.linkedTag]);

  const commitTag = () => {
    const clean = tagDraft.trim();
    if (!clean || clean === selectedNode.tag) return;
    if (onRenameTag) onRenameTag(selectedNode.id, clean);
    else onUpdate(selectedNode.id, { tag: clean });
  };

  const applyParentLink = (val: string) => {
    const clean = val.trim();
    setLinkDraft(clean);
    if (clean) {
      onUpdate(selectedNode.id, { linkedTag: clean, tag: clean });
      setTagDraft(clean);
    } else {
      onUpdate(selectedNode.id, { linkedTag: undefined });
    }
  };

  const parentOptions = useMemo(() => {
    const byTag = new Map<string, string>();
    for (const n of allNodes) {
      if (n.id === selectedNode.id) continue;
      if (n.category === 'power_source_ac' || n.category === 'power_source_dc' || n.category.includes('terminal')) continue;
      const isSlave = n.symbolId?.startsWith('aux-contact') || n.symbolId?.startsWith('timer-contact') || n.symbolId?.startsWith('thermal-contact');
      if (isSlave) continue;
      if (n.tag && !byTag.has(n.tag)) byTag.set(n.tag, describeParentRole(n));
    }
    return Array.from(byTag.entries())
      .map(([tag, role]) => ({ tag, role }))
      .sort((a, b) => a.tag.localeCompare(b.tag));
  }, [allNodes, selectedNode.id]);

  const rootTag = selectedNode.linkedTag || selectedNode.tag;
  const relatedNodes = useMemo(
    () => allNodes.filter((n) => n.id !== selectedNode.id && (n.linkedTag === rootTag || n.tag === rootTag)),
    [allNodes, selectedNode.id, rootTag]
  );

  const parentDevice = useMemo(() => {
    if (!selectedNode.linkedTag && !(symId.startsWith('aux-contact') || symId.startsWith('timer-contact'))) return null;
    return allNodes.find(
      (n) =>
        n.id !== selectedNode.id &&
        n.tag === rootTag &&
        !(n.symbolId?.startsWith('aux-contact') || n.symbolId?.startsWith('timer-contact') || n.symbolId?.startsWith('thermal-contact'))
    ) || null;
  }, [allNodes, selectedNode.id, rootTag, selectedNode.linkedTag, symId]);

  const pinConnections = useMemo(() => {
    const nodeMap = new Map(allNodes.map((n) => [n.id, n.tag]));
    return pins.map((p: { id: string }) => ({
      pinId: p.id,
      targets: wires
        .filter((w) => (w.fromNode === selectedNode.id && w.fromPin === p.id) || (w.toNode === selectedNode.id && w.toPin === p.id))
        .map((w) => w.fromNode === selectedNode.id && w.fromPin === p.id ? `${nodeMap.get(w.toNode) || w.toNode}:${w.toPin}` : `${nodeMap.get(w.fromNode) || w.fromNode}:${w.fromPin}`),
    }));
  }, [pins, wires, selectedNode.id, allNodes]);

  const setStateField = (key: string, val: string | number | boolean) =>
    onUpdate(selectedNode.id, { state: { ...selectedNode.state, [key]: val } });

  const isMotor = cat.startsWith('motor_') && cat !== 'motor_breaker_qm';
  const isThermal = cat === 'thermal_relay' || symId.includes('thermal');
  const isBreaker = cat === 'motor_breaker_qm' || cat === 'breaker' || cat.startsWith('mcb_') || cat.startsWith('rcd_');
  const isContactorOrRelay = (cat.includes('contactor') || symId === 'coil-a1-a2') && !cat.startsWith('timer');
  const isTimer = cat.startsWith('timer') || symId === 'coil-timer-on' || symId === 'coil-timer-off' || symId === 'timer-on-delay';
  const isSensor = cat === 'limit_switch';
  const isContactBlock = symId.startsWith('aux-contact') || symId.startsWith('timer-contact');
  const isPilot = cat === 'pilot_light' || symId === 'pilot-light';
  const canManuallyToggle = isBreaker || isThermal || cat === 'emergency_stop' || cat === 'selector_switch' || isSensor;

  const isNcContact = symId === 'aux-contact-nc' || symId === 'timer-contact-nc' || selectedNode.state['type'] === 'NC';
  const sensorActuated = Boolean(selectedNode.state['actuated'] || selectedNode.state['pressed']);
  const delaySec = Math.max(0.1, Number(selectedNode.state['delaySec'] ?? 5));
  const elapsedSec = Number(selectedNode.state['elapsedSec'] || 0);
  const timerPct = Math.min(100, Math.round((elapsedSec / delaySec) * 100));

  const fieldCls = isDark
    ? 'w-full px-2.5 py-1.5 rounded-xl bg-[#1C1C1E] border border-white/[0.12] text-[#F5F5F7] text-[11.5px] outline-none focus:border-[#0A84FF]'
    : 'w-full px-2.5 py-1.5 rounded-xl bg-white border border-black/[0.10] text-[#1D1D1F] text-[11.5px] outline-none focus:border-[#0066CC]';

  const sectionCls = isDark
    ? 'bg-[#1C1C1E]/80 border border-white/[0.08] rounded-2xl p-3 space-y-2'
    : 'bg-[#F5F5F7] border border-black/[0.05] rounded-2xl p-3 space-y-2';

  const labelCls = isDark ? 'text-[10.5px] font-medium text-[#A1A1A6]' : 'text-[10.5px] font-medium text-[#6E6E73]';

  const iconActionCls = isDark
    ? 'p-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[#F5F5F7] transition-colors'
    : 'p-1.5 rounded-full bg-black/[0.05] hover:bg-black/[0.10] text-[#1D1D1F] transition-colors';

  const quickActionBar = (mobile: boolean) => (
    <div className={`flex items-center gap-1.5 ${mobile ? 'flex-wrap pb-1' : 'shrink-0'}`}>
      {canManuallyToggle && (
        <button
          type="button"
          onClick={() => onToggleAction(selectedNode.id)}
          title="Accionar"
          className={`${mobile ? 'min-h-[40px] px-3 gap-1.5 text-[12px] font-medium' : 'p-1.5'} rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white flex items-center justify-center transition-colors touch-manipulation`}
        >
          <Power className="w-3.5 h-3.5" />
          {mobile && <span>Accionar</span>}
        </button>
      )}
      <button
        type="button"
        onClick={onDuplicate}
        title="Duplicar (Ctrl+D)"
        className={`${iconActionCls} ${mobile ? 'min-h-[40px] px-3 gap-1.5 text-[12px] font-medium flex items-center' : ''} touch-manipulation`}
      >
        <Copy className="w-3.5 h-3.5" />
        {mobile && <span>Duplicar</span>}
      </button>
      <button
        type="button"
        onClick={() => onRotate(selectedNode.id)}
        title="Rotar 90° (R)"
        className={`${iconActionCls} ${mobile ? 'min-h-[40px] px-3 gap-1.5 text-[12px] font-medium flex items-center' : ''} touch-manipulation`}
      >
        <RotateCw className="w-3.5 h-3.5" />
        {mobile && <span>Rotar</span>}
      </button>
      <button
        type="button"
        onClick={() => onDelete(selectedNode.id)}
        aria-label="Eliminar componente"
        title="Eliminar (Supr)"
        className={`${mobile ? 'min-h-[40px] px-3 gap-1.5 text-[12px] font-medium flex items-center ml-auto' : 'p-1.5'} rounded-full transition-colors touch-manipulation ${
          isDark ? 'bg-[#FF453A]/15 text-[#FF453A] hover:bg-[#FF453A] hover:text-white' : 'bg-[#DC2626]/10 text-[#DC2626] hover:bg-[#DC2626] hover:text-white'
        }`}
      >
        <Trash2 className="w-3.5 h-3.5" />
        {mobile && <span>Eliminar</span>}
      </button>
      {!mobile && onClose && (
        <button type="button" onClick={onClose} aria-label="Cerrar inspector" title="Cerrar inspector" className={`${iconActionCls} touch-manipulation`}>
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  const inspectorBody = (
    <>

      {/* Identificación IEC */}
      <div className="space-y-2">
        <label className="block space-y-1">
          <span className={labelCls}>Tag</span>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onBlur={commitTag}
              onKeyDown={(e) => { if (e.key === 'Enter') commitTag(); }}
              className={`${fieldCls} font-mono font-semibold`}
            />
            {tagDraft.trim() !== selectedNode.tag && (
              <button
                onClick={commitTag}
                title="Aplicar etiqueta y actualizar vinculados"
                className="px-2.5 rounded-xl bg-[#0066CC] hover:bg-[#0055B3] text-white font-medium"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </label>
        <label className="block space-y-1">
          <span className={`${labelCls} flex items-center gap-1`}>
            <Link2 className="w-3 h-3 opacity-70" /> Vínculo
          </span>
          <div className="flex gap-1.5">
            <select
              value={selectedNode.linkedTag || ''}
              onChange={(e) => applyParentLink(e.target.value)}
              className={`${fieldCls} flex-1 min-w-0 font-mono text-[11px]`}
            >
              <option value="">Sin vínculo</option>
              {parentOptions.map((p) => (
                <option key={p.tag} value={p.tag}>{p.tag} ({p.role})</option>
              ))}
            </select>
            <input
              type="text"
              value={linkDraft}
              placeholder="B1/KT1"
              onChange={(e) => setLinkDraft(e.target.value)}
              onBlur={() => { if (linkDraft.trim() !== (selectedNode.linkedTag || '')) applyParentLink(linkDraft); }}
              onKeyDown={(e) => { if (e.key === 'Enter') applyParentLink(linkDraft); }}
              className={`${fieldCls} !w-16 font-mono text-[11px]`}
            />
          </div>
        </label>
      </div>

      {/* Parámetros Técnicos y Eléctricos */}
      <div className={sectionCls}>
        <div className={`text-[10px] font-semibold uppercase tracking-[0.06em] pb-1.5 border-b ${isDark ? 'text-[#A1A1A6] border-white/[0.06]' : 'text-[#6E6E73] border-black/[0.06]'}`}>
          Parámetros
        </div>

        {isSensor && (
          <div className="space-y-2">
            <button
              onClick={() => onToggleAction(selectedNode.id)}
              className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-medium text-[11.5px] text-white transition-colors ${
                sensorActuated
                  ? 'bg-[#16A34A] hover:bg-[#15803D]'
                  : isDark
                    ? 'bg-[#2C2C2E] hover:bg-[#3A3A3C]'
                    : 'bg-[#1D1D1F] hover:bg-[#3A3A3C]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {sensorActuated ? 'Sensor ACTIVO (Desactivar)' : 'Detectar / Activar Sensor'}
            </button>
            {symId !== 'limit-switch' && (
              <div className={`flex items-center justify-between text-[11px] rounded-xl px-2.5 py-1.5 border ${isDark ? 'bg-[#141416] border-white/[0.06]' : 'bg-white border-black/[0.06]'}`}>
                <span className={labelCls}>Lógica Sensor</span>
                <button
                  onClick={() => onToggleContactType?.(selectedNode.id)}
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold text-white ${isNcContact ? 'bg-[#DC2626]' : 'bg-[#0066CC]'}`}
                >
                  {isNcContact ? 'NC (Cerrado Reposo)' : 'NA (Abierto Reposo)'}
                </button>
              </div>
            )}
            <div className={`text-[10.5px] font-mono ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
              Vinculados a {selectedNode.tag}:{' '}
              <span className={`font-semibold ${isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}`}>{relatedNodes.length} contacto(s)</span>
            </div>
          </div>
        )}

        {isContactBlock && (
          <div className="space-y-2">
            <div className={`flex items-center justify-between text-[11px] rounded-xl px-2.5 py-1.5 border ${isDark ? 'bg-[#141416] border-white/[0.06]' : 'bg-white border-black/[0.06]'}`}>
              <span className={labelCls}>Contacto</span>
              <button
                onClick={() => onToggleContactType?.(selectedNode.id)}
                className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold text-white ${isNcContact ? 'bg-[#DC2626]' : 'bg-[#0066CC]'}`}
              >
                {isNcContact ? 'NC ↔ Cambiar a NA' : 'NA ↔ Cambiar a NC'}
              </button>
            </div>
            {parentDevice && parentDevice.category.startsWith('timer') && symId.startsWith('aux-contact') && (
              <label className="block space-y-1">
                <span className={labelCls}>Acción respecto al Temporizador ({parentDevice.tag})</span>
                <select
                  value={String(selectedNode.state['contactMode'] || 'timed')}
                  onChange={(e) => setStateField('contactMode', e.target.value)}
                  className={`${fieldCls} font-mono text-[11px]`}
                >
                  <option value="timed">Temporizado (Retardado KT)</option>
                  <option value="instantaneous">Instantáneo (Al energizar A1-A2)</option>
                </select>
              </label>
            )}
            <div className={`text-[10.5px] font-mono rounded-xl px-2.5 py-1.5 border flex justify-between ${isDark ? 'bg-[#141416] border-white/[0.06]' : 'bg-white border-black/[0.06]'}`}>
              <span className={labelCls}>Padre ({rootTag})</span>
              <span className={`font-semibold ${parentDevice ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                {parentDevice ? describeParentRole(parentDevice) : 'Sin padre en hoja'}
              </span>
            </div>
          </div>
        )}

        {isContactorOrRelay && (
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className={labelCls}>Tensión Bobina (A1-A2)</span>
              <select value={String(selectedNode.state['coilVoltage'] || '220V AC')} onChange={(e) => setStateField('coilVoltage', e.target.value)} className={`${fieldCls} font-mono`}>
                {['24V DC', '24V AC', '110V AC', '220V AC', '380V AC'].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className={labelCls}>Corriente Nominal AC-3</span>
              <select value={String(selectedNode.state['ac3Amps'] || '18A')} onChange={(e) => setStateField('ac3Amps', e.target.value)} className={`${fieldCls} font-mono`}>
                {['9A', '12A', '18A', '25A', '32A', '50A'].map((c) => <option key={c} value={c}>{c} (AC-3)</option>)}
              </select>
            </label>
          </div>
        )}

        {isBreaker && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className={labelCls}>Curva Disparo</span>
                <select value={String(selectedNode.state['tripCurve'] || 'C')} onChange={(e) => setStateField('tripCurve', e.target.value)} className={`${fieldCls} font-mono font-semibold`}>
                  {['B', 'C', 'D', 'MA'].map((c) => <option key={c} value={c}>Curva {c}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className={labelCls}>Calibre In (A)</span>
                <input type="number" inputMode="decimal" step="1" value={Number(selectedNode.state['irAmps'] ?? 16)} onChange={(e) => setStateField('irAmps', Number(e.target.value))} className={`${fieldCls} font-mono tabular-nums`} />
              </label>
            </div>
            {cat === 'motor_breaker_qm' && (Number(selectedNode.state['thermalLoadPct'] || 0) > 0 || Boolean(selectedNode.state['tripped'])) && (
              <div className={`flex items-center justify-between text-[10.5px] font-mono px-2.5 py-1.5 rounded-xl border ${
                isDark ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#FF9F0A]' : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}>
                <span>Térmico I²t: {Number(selectedNode.state['thermalLoadPct'] || 0)}%</span>
                {Boolean(selectedNode.state['tripped']) && (
                  <button
                    type="button"
                    onClick={() => onUpdate(selectedNode.id, { state: { ...selectedNode.state, tripped: false, thermalAccumulatorJ: 0, thermalLoadPct: 0 } })}
                    className="px-2 py-0.5 rounded-full bg-[#16A34A] text-white font-semibold"
                  >
                    Rearmar
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {isThermal && (
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className={labelCls}>Dial Regulación Térmica Ir (A)</span>
              <input type="number" inputMode="decimal" step="0.5" value={Number(selectedNode.state['irAmps'] ?? 9.0)} onChange={(e) => setStateField('irAmps', Number(e.target.value))} className={`${fieldCls} font-mono font-semibold tabular-nums`} />
            </label>
            <div className={`text-[10.5px] font-mono tabular-nums ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
              Acumulador I²t: <span className="font-semibold text-[#D97706]">{Number(selectedNode.state['thermalAccumulatorJ'] || 0).toFixed(1)} / {Number(selectedNode.state['tripThresholdJ'] || 8)} J</span>
            </div>
            <button onClick={() => onToggleAction(selectedNode.id)} className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-medium text-[11px] text-white ${selectedNode.state['tripped'] ? 'bg-[#16A34A] hover:bg-[#15803D]' : 'bg-[#DC2626] hover:bg-[#B91C1C]'}`}>
              <AlertOctagon className="w-3.5 h-3.5" />
              {selectedNode.state['tripped'] ? 'Rearmar Relé (Cerrar 95-96)' : 'Simular Disparo Test (95-96)'}
            </button>
          </div>
        )}

        {isMotor && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1"><span className={labelCls}>Potencia (kW)</span><input type="number" inputMode="decimal" step="0.5" value={Number(selectedNode.state['powerKw'] ?? 4.0)} onChange={(e) => setStateField('powerKw', Number(e.target.value))} className={`${fieldCls} font-mono tabular-nums`} /></label>
              <label className="block space-y-1"><span className={labelCls}>Tensión (V)</span><select value={Number(selectedNode.state['voltageV'] ?? 380)} onChange={(e) => setStateField('voltageV', Number(e.target.value))} className={`${fieldCls} font-mono`}>{[220, 380, 440].map((v) => <option key={v} value={v}>{v}V</option>)}</select></label>
              <label className="block space-y-1"><span className={labelCls}>Corriente In (A)</span><input type="number" inputMode="decimal" step="0.5" value={Number(selectedNode.ratedCurrentA ?? selectedNode.state['nominalCurrentA'] ?? 9.0)} onChange={(e) => onUpdate(selectedNode.id, { ratedCurrentA: Number(e.target.value), state: { ...selectedNode.state, nominalCurrentA: Number(e.target.value) } })} className={`${fieldCls} font-mono tabular-nums`} /></label>
              <label className="block space-y-1"><span className={labelCls}>Velocidad (RPM)</span><input type="number" inputMode="numeric" step="25" value={Number(selectedNode.state['nominalRpm'] ?? 1475)} onChange={(e) => setStateField('nominalRpm', Number(e.target.value))} className={`${fieldCls} font-mono tabular-nums`} /></label>
            </div>
            <button
              onClick={() => setStateField('mechanicalOverload', !selectedNode.state['mechanicalOverload'])}
              className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-medium text-[11px] transition-colors ${
                selectedNode.state['mechanicalOverload']
                  ? 'bg-[#D97706] text-white animate-pulse'
                  : isDark
                    ? 'bg-white/[0.08] hover:bg-white/[0.14] text-[#F5F5F7]'
                    : 'bg-white border border-black/[0.08] hover:bg-black/[0.04] text-[#1D1D1F]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              {selectedNode.state['mechanicalOverload'] ? 'Sobrecarga Activa (Disparando F1...)' : 'Aplicar Sobrecarga Mecánica en Vivo'}
            </button>
            <button
              onClick={() => setStateField('simulateInrush', !selectedNode.state['simulateInrush'])}
              className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-medium text-[11px] border transition-colors ${
                selectedNode.state['simulateInrush']
                  ? 'bg-[#0066CC] border-transparent text-white'
                  : isDark
                    ? 'bg-white/[0.06] border-white/[0.08] text-[#D1D1D6] hover:bg-white/[0.12]'
                    : 'bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.04]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {selectedNode.state['simulateInrush'] ? 'Pico Arranque Inrush ON (5.2×In)' : 'Simular Pico de Arranque (Inrush)'}
            </button>
          </div>
        )}

        {isTimer && (
          <div className="space-y-2">
            {cat !== 'timer_star_delta' && (
              <label className="block space-y-1">
                <span className={`${labelCls} flex items-center gap-1`}><Timer className="w-3 h-3" /> Modo Temporización</span>
                <select
                  value={cat === 'timer_off_delay' || symId === 'coil-timer-off' ? 'timer_off_delay' : 'timer_on_delay'}
                  onChange={(e) => {
                    const nextCat = e.target.value as 'timer_on_delay' | 'timer_off_delay';
                    const nextSym = nextCat === 'timer_off_delay' ? 'coil-timer-off' : 'coil-timer-on';
                    onUpdate(selectedNode.id, { category: nextCat, symbolId: nextSym });
                  }}
                  className={`${fieldCls} font-mono text-[11px]`}
                >
                  <option value="timer_on_delay">ON-Delay (Retardo Conexión TON)</option>
                  <option value="timer_off_delay">OFF-Delay (Retardo Desconexión TOF)</option>
                </select>
              </label>
            )}
            <label className="block space-y-1">
              <span className={labelCls}>Tiempo de Retardo KT (s)</span>
              <input type="number" inputMode="decimal" min="0.5" max="120" step="0.5" value={delaySec} onChange={(e) => setStateField('delaySec', Number(e.target.value))} className={`${fieldCls} font-mono font-semibold tabular-nums`} />
            </label>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono tabular-nums">
                <span>{selectedNode.state['timing'] ? 'Contando...' : selectedNode.state['done'] ? 'Salida activa' : 'En reposo'}</span>
                <span className="font-semibold">{elapsedSec.toFixed(1)}s / {delaySec}s</span>
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.10]' : 'bg-black/[0.08]'}`}>
                <div
                  className={`h-full transition-all ${selectedNode.state['done'] ? 'bg-[#16A34A]' : 'bg-[#0066CC]'}`}
                  style={{ width: `${selectedNode.state['done'] && !selectedNode.state['timing'] ? 100 : timerPct}%` }}
                />
              </div>
            </div>
            <div className={`text-[10.5px] font-mono ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
              Contactos vinculados: <span className={`font-semibold ${isDark ? 'text-[#2997FF]' : 'text-[#0066CC]'}`}>{relatedNodes.length}</span>
            </div>
          </div>
        )}

        {cat === 'plc_module' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10.5px] font-mono">
              <span className={labelCls}>Estado PLC</span>
              <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                selectedNode.state['powered']
                  ? 'bg-[#16A34A] text-white'
                  : isDark ? 'bg-white/[0.10] text-[#A1A1A6]' : 'bg-black/[0.08] text-[#6E6E73]'
              }`}>
                {selectedNode.state['powered'] ? 'RUN · 230V OK' : 'STOP / SIN 230V'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 font-mono text-[10px]">
              {['I1', 'I2', 'I3', 'I4'].map((k) => {
                const on = Boolean((selectedNode.state['inputs'] as Record<string, boolean>)?.[k]);
                return <div key={k} className={`text-center py-1 rounded-lg font-semibold ${on ? 'bg-[#16A34A] text-white' : isDark ? 'bg-white/[0.07] text-[#86868B]' : 'bg-black/[0.06] text-[#6E6E73]'}`}>{k}</div>;
              })}
              {['Q1', 'Q2', 'Q3', 'Q4'].map((k) => {
                const on = Boolean((selectedNode.state['outputs'] as Record<string, boolean>)?.[k]);
                return <div key={k} className={`text-center py-1 rounded-lg font-semibold ${on ? 'bg-[#D97706] text-white' : isDark ? 'bg-white/[0.07] text-[#86868B]' : 'bg-black/[0.06] text-[#6E6E73]'}`}>{k}</div>;
              })}
            </div>
            {onEditPlcLadder && (
              <button
                type="button"
                onClick={() => onEditPlcLadder(selectedNode.id)}
                className={`w-full py-2 px-3 rounded-xl text-white font-medium text-[11.5px] flex items-center justify-center gap-1.5 transition-colors ${
                  isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0066CC] hover:bg-[#0055B3]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" /> Editar Programa Ladder
              </button>
            )}
          </div>
        )}

        {isPilot && (
          <label className="block space-y-1">
            <span className={labelCls}>Color de Lente Óptico</span>
            <select value={String(selectedNode.state['color'] || 'green')} onChange={(e) => setStateField('color', e.target.value)} className={fieldCls}>
              <option value="green">Verde (Marcha)</option>
              <option value="red">Rojo (Parada/Alarma)</option>
              <option value="amber">Ámbar (Disparo F1)</option>
              <option value="blue">Azul (Reset)</option>
              <option value="white">Blanco (Fase)</option>
            </select>
          </label>
        )}
      </div>

      {/* Bornes Normativos */}
      <div className={sectionCls}>
        <div className={`text-[10px] font-semibold uppercase tracking-[0.06em] pb-1.5 border-b ${isDark ? 'text-[#A1A1A6] border-white/[0.06]' : 'text-[#6E6E73] border-black/[0.06]'}`}>
          Bornes ({pinConnections.length})
        </div>
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {pinConnections.map((p: { pinId: string; targets: string[] }) => (
            <div
              key={p.pinId}
              className={`flex items-center justify-between text-[10.5px] font-mono px-2.5 py-1.5 rounded-xl border ${
                isDark ? 'bg-[#141416] border-white/[0.06]' : 'bg-white border-black/[0.05]'
              }`}
            >
              <span className="font-semibold">Borne {p.pinId}</span>
              <span className={p.targets.length > 0 ? 'text-[#16A34A] font-medium truncate max-w-[125px]' : isDark ? 'text-[#636366] italic' : 'text-[#86868B] italic'}>
                {p.targets.length > 0 ? `→ ${p.targets.join(', ')}` : 'Libre'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Inspector flotante derecho en escritorio */}
      <aside
        className={`hidden md:flex md:flex-col md:absolute md:top-3 md:right-3 md:bottom-3 md:w-[276px] md:rounded-2xl md:border p-3.5 text-xs space-y-3 overflow-y-auto z-40 shrink-0 backdrop-blur-2xl ${
          isDark
            ? 'bg-[#141416]/95 border-white/[0.10] text-[#F5F5F7] shadow-[0_16px_42px_rgba(0,0,0,0.6)]'
            : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_12px_36px_rgba(0,0,0,0.10)]'
        }`}
      >
        <div className={`flex items-center justify-between gap-2 pb-2.5 border-b ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isDark ? 'bg-[#0A84FF]/20 text-[#2997FF]' : 'bg-[#0066CC]/10 text-[#0066CC]'}`}>
              <Tag className="w-3.5 h-3.5" />
            </span>
            <span className="font-semibold text-[13px] tracking-tight truncate">{selectedNode.tag}</span>
          </div>
          {quickActionBar(false)}
        </div>
        {inspectorBody}
      </aside>

      {/* Hoja deslizable inferior en celular */}
      <MobileBottomSheet
        open
        onClose={() => onClose?.()}
        title={selectedNode.tag}
        subtitle={sym?.name}
        isDark={isDark}
        desktopHiddenClass="md:hidden"
      >
        <div className="p-4 text-xs space-y-3.5">
          {quickActionBar(true)}
          {inspectorBody}
        </div>
      </MobileBottomSheet>
    </>
  );
};
