import React, { useEffect, useMemo, useState } from 'react';
import { RotateCw, Trash2, Power, Tag, Link2, AlertOctagon, Copy, Flame, Radio, Timer, Check, X, Cpu } from 'lucide-react';
import { getSymbolById } from '@cad/symbol-assets';
import type { Component, Wire } from '@cad/shared-schemas';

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

  return (
    <aside className="flex flex-col fixed bottom-[52px] inset-x-0 max-h-[55dvh] rounded-t-2xl border-t md:rounded-none md:border-t-0 md:static md:max-h-none md:w-64 md:border-l border-slate-300 bg-slate-100 text-slate-900 p-2.5 text-xs space-y-2 overflow-y-auto z-40 shrink-0 shadow-2xl md:shadow-none">
      <div className="font-bold uppercase text-emerald-800 flex items-center justify-between border-b border-slate-300 pb-1.5">
        <span className="flex items-center gap-1 truncate"><Tag className="w-3.5 h-3.5 shrink-0" /> {selectedNode.tag}</span>
        <div className="flex gap-1 shrink-0">
          {canManuallyToggle && (
            <button onClick={() => onToggleAction(selectedNode.id)} title="Accionar" className="p-1.5 md:p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"><Power className="w-3.5 h-3.5 md:w-3 md:h-3" /></button>
          )}
          <button onClick={onDuplicate} title="Duplicar (Ctrl+D)" className="p-1.5 md:p-1 rounded bg-sky-600 hover:bg-sky-500 text-white"><Copy className="w-3.5 h-3.5 md:w-3 md:h-3" /></button>
          <button onClick={() => onRotate(selectedNode.id)} title="Rotar 90° (R)" className="p-1.5 md:p-1 rounded bg-slate-700 hover:bg-slate-600 text-white"><RotateCw className="w-3.5 h-3.5 md:w-3 md:h-3" /></button>
          <button onClick={() => onDelete(selectedNode.id)} aria-label="Eliminar componente" title="Eliminar (Supr)" className="p-2 md:p-1 rounded bg-red-600 hover:bg-red-500 text-white touch-manipulation"><Trash2 className="w-4 h-4 md:w-3 md:h-3" /></button>
          {onClose && (
            <button onClick={onClose} aria-label="Cerrar inspector" title="Cerrar inspector" className="p-2 md:p-1 rounded bg-slate-300 hover:bg-slate-400 text-slate-800 touch-manipulation"><X className="w-4 h-4 md:w-3 md:h-3" /></button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block">
          <span className="text-slate-600 text-[10px] font-bold uppercase">Identificador (Tag IEC):</span>
          <div className="flex gap-1 mt-0.5">
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onBlur={commitTag}
              onKeyDown={(e) => { if (e.key === 'Enter') commitTag(); }}
              className="flex-1 px-2 py-1 rounded bg-white border border-slate-400 text-slate-900 font-mono font-bold"
            />
            {tagDraft.trim() !== selectedNode.tag && (
              <button onClick={commitTag} title="Aplicar etiqueta y actualizar vinculados" className="px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
                <Check className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </label>
        <label className="block">
          <span className="text-slate-600 text-[10px] font-bold uppercase flex items-center gap-1"><Link2 className="w-3 h-3 text-sky-700" /> Vincular a Tag Padre:</span>
          <div className="flex gap-1 mt-0.5">
            <select
              value={selectedNode.linkedTag || ''}
              onChange={(e) => applyParentLink(e.target.value)}
              className="flex-1 px-1.5 py-1 rounded bg-white border border-slate-400 text-slate-900 font-mono text-[11px] min-w-0"
            >
              <option value="">-- Sin vínculo --</option>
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
              className="w-16 px-1.5 py-1 rounded bg-white border border-slate-400 text-slate-900 font-mono text-[11px]"
            />
          </div>
        </label>
      </div>

      {/* Sección Obligatoria: PARÁMETROS TÉCNICOS Y ELÉCTRICOS */}
      <div className="bg-white border border-slate-300 rounded p-2 space-y-1.5">
        <div className="text-[10px] font-bold uppercase text-sky-900 border-b border-slate-200 pb-0.5">
          PARÁMETROS TÉCNICOS Y ELÉCTRICOS
        </div>

        {isSensor && (
          <div className="space-y-1.5">
            <button
              onClick={() => onToggleAction(selectedNode.id)}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded font-bold text-[11px] text-white transition ${
                sensorActuated ? 'bg-emerald-600 hover:bg-emerald-500 shadow' : 'bg-slate-700 hover:bg-slate-600'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {sensorActuated ? 'Sensor ACTIVO (Desactivar)' : 'Detectar / Activar Sensor'}
            </button>
            {symId !== 'limit-switch' && (
              <div className="flex items-center justify-between text-[10px] bg-slate-50 border border-slate-200 rounded px-2 py-1">
                <span className="font-semibold text-slate-600">Lógica Sensor:</span>
                <button
                  onClick={() => onToggleContactType?.(selectedNode.id)}
                  className={`px-2 py-0.5 rounded font-mono font-bold text-white ${isNcContact ? 'bg-rose-600' : 'bg-sky-700'}`}
                >
                  {isNcContact ? 'NC (Cerrado Reposo)' : 'NA (Abierto Reposo)'}
                </button>
              </div>
            )}
            <div className="text-[10px] text-slate-600 font-mono">
              Vinculados a {selectedNode.tag}:{' '}
              <span className="font-bold text-sky-800">{relatedNodes.length} contacto(s)</span>
            </div>
          </div>
        )}

        {isContactBlock && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] bg-slate-50 border border-slate-200 rounded px-2 py-1">
              <span className="font-semibold text-slate-600">Contacto:</span>
              <button
                onClick={() => onToggleContactType?.(selectedNode.id)}
                className={`px-2 py-0.5 rounded font-mono font-bold text-white ${isNcContact ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-700 hover:bg-sky-600'}`}
              >
                {isNcContact ? 'NC ↔ Cambiar a NA' : 'NA ↔ Cambiar a NC'}
              </button>
            </div>
            {parentDevice && parentDevice.category.startsWith('timer') && symId.startsWith('aux-contact') && (
              <label className="block">
                <span className="text-[10px] text-slate-600">Acción respecto al Temporizador ({parentDevice.tag}):</span>
                <select
                  value={String(selectedNode.state['contactMode'] || 'timed')}
                  onChange={(e) => setStateField('contactMode', e.target.value)}
                  className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono text-[10.5px]"
                >
                  <option value="timed">Temporizado (Retardado KT)</option>
                  <option value="instantaneous">Instantáneo (Al energizar A1-A2)</option>
                </select>
              </label>
            )}
            <div className="text-[10px] font-mono bg-slate-50 border border-slate-200 rounded px-2 py-1 flex justify-between">
              <span className="text-slate-600">Padre ({rootTag}):</span>
              <span className={`font-bold ${parentDevice ? 'text-emerald-700' : 'text-amber-700'}`}>
                {parentDevice ? describeParentRole(parentDevice) : 'Sin padre en hoja'}
              </span>
            </div>
          </div>
        )}

        {isContactorOrRelay && (
          <div className="space-y-1.5">
            <label className="block">
              <span className="text-[10px] text-slate-600">Tensión Bobina (A1-A2):</span>
              <select value={String(selectedNode.state['coilVoltage'] || '220V AC')} onChange={(e) => setStateField('coilVoltage', e.target.value)} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono">
                {['24V DC', '24V AC', '110V AC', '220V AC', '380V AC'].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-slate-600">Corriente Nominal AC-3:</span>
              <select value={String(selectedNode.state['ac3Amps'] || '18A')} onChange={(e) => setStateField('ac3Amps', e.target.value)} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono">
                {['9A', '12A', '18A', '25A', '32A', '50A'].map((c) => <option key={c} value={c}>{c} (AC-3)</option>)}
              </select>
            </label>
          </div>
        )}

        {isBreaker && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block">
                <span className="text-[10px] text-slate-600">Curva Disparo:</span>
                <select value={String(selectedNode.state['tripCurve'] || 'C')} onChange={(e) => setStateField('tripCurve', e.target.value)} className="w-full px-1 py-0.5 border border-slate-300 rounded font-mono font-bold">
                  {['B', 'C', 'D', 'MA'].map((c) => <option key={c} value={c}>Curva {c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[10px] text-slate-600">Calibre In (A):</span>
                <input type="number" step="1" value={Number(selectedNode.state['irAmps'] ?? 16)} onChange={(e) => setStateField('irAmps', Number(e.target.value))} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono" />
              </label>
            </div>
            {cat === 'motor_breaker_qm' && (Number(selectedNode.state['thermalLoadPct'] || 0) > 0 || Boolean(selectedNode.state['tripped'])) && (
              <div className="flex items-center justify-between text-[10px] font-mono bg-amber-50 px-1.5 py-1 rounded border border-amber-300 text-amber-900">
                <span>Térmico I²t: {Number(selectedNode.state['thermalLoadPct'] || 0)}%</span>
                {Boolean(selectedNode.state['tripped']) && (
                  <button
                    type="button"
                    onClick={() => onUpdate(selectedNode.id, { state: { ...selectedNode.state, tripped: false, thermalAccumulatorJ: 0, thermalLoadPct: 0 } })}
                    className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold"
                  >
                    Rearmar
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {isThermal && (
          <div className="space-y-1.5">
            <label className="block">
              <span className="text-[10px] text-slate-600">Dial Regulación Térmica Ir (A):</span>
              <input type="number" step="0.5" value={Number(selectedNode.state['irAmps'] ?? 9.0)} onChange={(e) => setStateField('irAmps', Number(e.target.value))} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono font-bold" />
            </label>
            <div className="text-[10px] font-mono text-slate-600">
              Acumulador I²t: <span className="font-bold text-amber-700">{Number(selectedNode.state['thermalAccumulatorJ'] || 0).toFixed(1)} / {Number(selectedNode.state['tripThresholdJ'] || 8)} J</span>
            </div>
            <button onClick={() => onToggleAction(selectedNode.id)} className={`w-full flex items-center justify-center gap-1 py-1 px-2 rounded font-bold text-[11px] text-white ${selectedNode.state['tripped'] ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'}`}>
              <AlertOctagon className="w-3.5 h-3.5" />
              {selectedNode.state['tripped'] ? 'Rearmar Relé (Cerrar 95-96)' : 'Simular Disparo Test (95-96)'}
            </button>
          </div>
        )}

        {isMotor && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block"><span className="text-[10px] text-slate-600">Potencia (kW/HP):</span><input type="number" step="0.5" value={Number(selectedNode.state['powerKw'] ?? 4.0)} onChange={(e) => setStateField('powerKw', Number(e.target.value))} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono" /></label>
              <label className="block"><span className="text-[10px] text-slate-600">Tensión (V):</span><select value={Number(selectedNode.state['voltageV'] ?? 380)} onChange={(e) => setStateField('voltageV', Number(e.target.value))} className="w-full px-1 py-0.5 border border-slate-300 rounded font-mono">{[220, 380, 440].map((v) => <option key={v} value={v}>{v}V</option>)}</select></label>
              <label className="block"><span className="text-[10px] text-slate-600">Corriente In (A):</span><input type="number" step="0.5" value={Number(selectedNode.ratedCurrentA ?? selectedNode.state['nominalCurrentA'] ?? 9.0)} onChange={(e) => onUpdate(selectedNode.id, { ratedCurrentA: Number(e.target.value), state: { ...selectedNode.state, nominalCurrentA: Number(e.target.value) } })} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono" /></label>
              <label className="block"><span className="text-[10px] text-slate-600">Velocidad (RPM):</span><input type="number" step="25" value={Number(selectedNode.state['nominalRpm'] ?? 1475)} onChange={(e) => setStateField('nominalRpm', Number(e.target.value))} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono" /></label>
            </div>
            <button onClick={() => setStateField('mechanicalOverload', !selectedNode.state['mechanicalOverload'])} className={`w-full flex items-center justify-center gap-1 py-1 px-2 rounded font-bold text-[10px] text-white transition ${selectedNode.state['mechanicalOverload'] ? 'bg-amber-600 animate-pulse' : 'bg-slate-800 hover:bg-amber-700'}`}>
              <Flame className="w-3.5 h-3.5" />
              {selectedNode.state['mechanicalOverload'] ? 'Sobrecarga Activa (Disparando F1...)' : 'Aplicar Sobrecarga Mecánica en Vivo'}
            </button>
            <button onClick={() => setStateField('simulateInrush', !selectedNode.state['simulateInrush'])} className={`w-full flex items-center justify-center gap-1 py-1 px-2 rounded font-bold text-[10px] border transition ${selectedNode.state['simulateInrush'] ? 'bg-sky-700 border-sky-500 text-white' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'}`}>
              <Radio className="w-3.5 h-3.5" />
              {selectedNode.state['simulateInrush'] ? 'Pico Arranque Inrush ON (5.2×In)' : 'Simular Pico de Arranque (Inrush)'}
            </button>
          </div>
        )}

        {isTimer && (
          <div className="space-y-1.5">
            {cat !== 'timer_star_delta' && (
              <label className="block">
                <span className="text-[10px] text-slate-600 flex items-center gap-1"><Timer className="w-3 h-3 text-sky-700" /> Modo Temporización:</span>
                <select
                  value={cat === 'timer_off_delay' || symId === 'coil-timer-off' ? 'timer_off_delay' : 'timer_on_delay'}
                  onChange={(e) => {
                    const nextCat = e.target.value as 'timer_on_delay' | 'timer_off_delay';
                    const nextSym = nextCat === 'timer_off_delay' ? 'coil-timer-off' : 'coil-timer-on';
                    onUpdate(selectedNode.id, { category: nextCat, symbolId: nextSym });
                  }}
                  className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono text-[10.5px]"
                >
                  <option value="timer_on_delay">ON-Delay (Retardo Conexión TON)</option>
                  <option value="timer_off_delay">OFF-Delay (Retardo Desconexión TOF)</option>
                </select>
              </label>
            )}
            <label className="block">
              <span className="text-[10px] text-slate-600">Tiempo de Retardo KT (s):</span>
              <input type="number" min="0.5" max="120" step="0.5" value={delaySec} onChange={(e) => setStateField('delaySec', Number(e.target.value))} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-mono font-bold" />
            </label>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[9.5px] font-mono">
                <span>{selectedNode.state['timing'] ? '⏳ CONTANDO' : selectedNode.state['done'] ? '✔ SALIDA ACTIVA' : 'En reposo'}</span>
                <span className="font-bold">{elapsedSec.toFixed(1)}s / {delaySec}s</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded overflow-hidden">
                <div
                  className={`h-full transition-all ${selectedNode.state['done'] ? 'bg-emerald-600' : 'bg-amber-500'}`}
                  style={{ width: `${selectedNode.state['done'] && !selectedNode.state['timing'] ? 100 : timerPct}%` }}
                />
              </div>
            </div>
            <div className="text-[10px] font-mono text-slate-600">
              Contactos vinculados: <span className="font-bold text-sky-800">{relatedNodes.length}</span>
            </div>
          </div>
        )}

        {cat === 'plc_module' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="font-bold text-slate-700">Estado PLC:</span>
              <span className={`px-1.5 py-0.5 rounded font-bold ${selectedNode.state['powered'] ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'}`}>
                {selectedNode.state['powered'] ? 'RUN · 230V OK' : 'STOP / SIN 230V'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 font-mono text-[9.5px]">
              {['I1', 'I2', 'I3', 'I4'].map((k) => {
                const on = Boolean((selectedNode.state['inputs'] as Record<string, boolean>)?.[k]);
                return <div key={k} className={`text-center py-0.5 rounded font-bold ${on ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>{k}</div>;
              })}
              {['Q1', 'Q2', 'Q3', 'Q4'].map((k) => {
                const on = Boolean((selectedNode.state['outputs'] as Record<string, boolean>)?.[k]);
                return <div key={k} className={`text-center py-0.5 rounded font-bold ${on ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-600'}`}>{k}</div>;
              })}
            </div>
            {onEditPlcLadder && (
              <button
                type="button"
                onClick={() => onEditPlcLadder(selectedNode.id)}
                className="w-full py-1.5 px-2 rounded bg-sky-700 hover:bg-sky-600 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow"
              >
                <Cpu className="w-3.5 h-3.5" /> Editar Programa Ladder
              </button>
            )}
          </div>
        )}

        {isPilot && (
          <label className="block"><span className="text-[10px] text-slate-600">Color de Lente Óptico:</span><select value={String(selectedNode.state['color'] || 'green')} onChange={(e) => setStateField('color', e.target.value)} className="w-full px-1.5 py-0.5 border border-slate-300 rounded font-semibold"><option value="green">Verde (Marcha)</option><option value="red">Rojo (Parada/Alarma)</option><option value="amber">Ámbar (Disparo F1)</option><option value="blue">Azul (Reset)</option><option value="white">Blanco (Fase)</option></select></label>
        )}
      </div>

      <div className="bg-white border border-slate-300 rounded p-2 space-y-1">
        <div className="text-[10px] font-bold uppercase text-slate-700 border-b border-slate-200 pb-0.5">Bornes Normativos ({pinConnections.length})</div>
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {pinConnections.map((p: { pinId: string; targets: string[] }) => (
            <div key={p.pinId} className="flex items-center justify-between text-[10px] font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
              <span className="font-bold text-slate-900">Borne {p.pinId}</span>
              <span className={p.targets.length > 0 ? 'text-emerald-700 font-semibold truncate max-w-[125px]' : 'text-slate-400 italic'}>{p.targets.length > 0 ? `→ ${p.targets.join(', ')}` : 'Libre'}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
