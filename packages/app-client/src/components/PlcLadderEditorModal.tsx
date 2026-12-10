import React, { useState } from 'react';
import { X, Plus, Trash2, Cpu, Play, Layers } from 'lucide-react';
import type { Component } from '@cad/shared-schemas';
import {
  PLC_PROGRAM_PRESETS,
  createDefaultPlcProgram,
  type PlcCoilMode,
  type PlcLadderContact,
  type PlcLadderRung,
} from '@cad/simulation-engine';

export interface PlcLadderEditorModalProps {
  plcNode: Component;
  simRunning: boolean;
  onSaveRungs: (rungs: PlcLadderRung[]) => void;
  onClose: () => void;
}

const ADDRESS_OPTIONS = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8', 'Q1', 'Q2', 'Q3', 'Q4', 'M1', 'M2', 'T1', 'T2'];
const OUTPUT_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4', 'M1', 'M2', 'T1', 'T2'];

export const PlcLadderEditorModal: React.FC<PlcLadderEditorModalProps> = ({
  plcNode,
  simRunning,
  onSaveRungs,
  onClose,
}) => {
  const initialRungs: PlcLadderRung[] =
    Array.isArray(plcNode.state['ladderRungs']) && (plcNode.state['ladderRungs'] as PlcLadderRung[]).length > 0
      ? structuredClone(plcNode.state['ladderRungs'] as PlcLadderRung[])
      : createDefaultPlcProgram();

  const [rungs, setRungs] = useState<PlcLadderRung[]>(initialRungs);

  const inputs = (plcNode.state['inputs'] as Record<string, boolean>) || {};
  const outputs = (plcNode.state['outputs'] as Record<string, boolean>) || {};
  const markers = (plcNode.state['markers'] as Record<string, boolean>) || {};
  const timers = (plcNode.state['timers'] as Record<string, { elapsedSec: number; done: boolean }>) || {};

  const isAddrActive = (addr: string): boolean => {
    if (addr.startsWith('I')) return Boolean(inputs[addr]);
    if (addr.startsWith('Q')) return Boolean(outputs[addr]);
    if (addr.startsWith('M')) return Boolean(markers[addr]);
    if (addr.startsWith('T')) return Boolean(timers[addr]?.done);
    return false;
  };

  const commit = (next: PlcLadderRung[]) => {
    setRungs(next);
    onSaveRungs(next);
  };

  const cycleContactAddr = (rIdx: number, bIdx: number, cIdx: number) => {
    const next = structuredClone(rungs);
    const c = next[rIdx].branches[bIdx][cIdx];
    const i = ADDRESS_OPTIONS.indexOf(c.address);
    c.address = ADDRESS_OPTIONS[(i + 1) % ADDRESS_OPTIONS.length];
    commit(next);
  };

  const toggleContactType = (rIdx: number, bIdx: number, cIdx: number) => {
    const next = structuredClone(rungs);
    const c = next[rIdx].branches[bIdx][cIdx];
    c.type = c.type === 'NO' ? 'NC' : 'NO';
    commit(next);
  };

  const addContact = (rIdx: number, bIdx: number) => {
    const next = structuredClone(rungs);
    next[rIdx].branches[bIdx].push({ address: 'I4', type: 'NO' });
    commit(next);
  };

  const removeContact = (rIdx: number, bIdx: number, cIdx: number) => {
    const next = structuredClone(rungs);
    if (next[rIdx].branches[bIdx].length <= 1) {
      if (next[rIdx].branches.length <= 1) return;
      next[rIdx].branches.splice(bIdx, 1);
    } else {
      next[rIdx].branches[bIdx].splice(cIdx, 1);
    }
    commit(next);
  };

  const addBranch = (rIdx: number) => {
    const next = structuredClone(rungs);
    next[rIdx].branches.push([{ address: 'Q1', type: 'NO' }]);
    commit(next);
  };

  const addRung = () => {
    const next = structuredClone(rungs);
    next.push({
      id: `rung_${Date.now()}`,
      comment: `Red ${next.length + 1}: Nueva lógica`,
      branches: [[{ address: 'I1', type: 'NO' }]],
      output: 'Q4',
      coilMode: 'NORMAL',
    });
    commit(next);
  };

  const deleteRung = (rIdx: number) => {
    if (rungs.length <= 1) return;
    commit(rungs.filter((_, i) => i !== rIdx));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none">
      <div className="w-full max-w-4xl max-h-[90dvh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col text-slate-100 overflow-hidden">
        {/* Cabecera */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-slate-800/90 border-b border-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                Editor Programa Ladder — {plcNode.tag} (IEC 61131-3)
                {simRunning && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600/20 border border-emerald-500 text-emerald-300 text-[10px] font-mono flex items-center gap-1">
                    <Play className="w-2.5 h-2.5 fill-current" /> EN VIVO
                  </span>
                )}
              </h2>
              <p className="text-[10.5px] text-slate-400">
                Haz clic en la dirección para rotar operando (I/Q/M/T) o en [NO]/[NC] para invertir lógica.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Cerrar editor Ladder"
            className="p-2 rounded-lg bg-slate-700 hover:bg-red-600 text-white transition touch-manipulation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Estado vivo E/S + Plantillas rápidas */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-950/60 border-b border-slate-800 text-[10.5px] font-mono">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-slate-400 mr-1">IN:</span>
            {['I1', 'I2', 'I3', 'I4', 'I5', 'I6'].map((iKey) => (
              <span key={iKey} className={`px-1.5 py-0.5 rounded font-bold ${inputs[iKey] ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                {iKey}
              </span>
            ))}
            <span className="text-slate-400 ml-2 mr-1">OUT:</span>
            {['Q1', 'Q2', 'Q3', 'Q4'].map((qKey) => (
              <span key={qKey} className={`px-1.5 py-0.5 rounded font-bold ${outputs[qKey] ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                {qKey}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <select
              aria-label="Cargar plantilla Ladder"
              defaultValue=""
              onChange={(e) => {
                const found = PLC_PROGRAM_PRESETS.find((p) => p.id === e.target.value);
                if (found) commit(structuredClone(found.rungs));
                e.target.value = '';
              }}
              className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-200 font-sans text-[11px]"
            >
              <option value="" disabled>Cargar Programa Base...</option>
              {PLC_PROGRAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Redes Ladder */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-950">
          {rungs.map((rung, rIdx) => {
            const outLit = isAddrActive(rung.output);
            return (
              <div key={rung.id} className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-400 font-mono font-bold">NW{rIdx + 1}</span>
                    <input
                      value={rung.comment}
                      onChange={(e) => {
                        const next = structuredClone(rungs);
                        next[rIdx].comment = e.target.value;
                        commit(next);
                      }}
                      className="bg-transparent border-b border-slate-800 focus:border-sky-500 outline-none text-slate-200 flex-1 min-w-[140px]"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => addBranch(rIdx)} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold text-[10px]">
                      + Rama OR
                    </button>
                    <button onClick={() => deleteRung(rIdx)} className="p-1 rounded bg-slate-800 hover:bg-red-700 text-rose-300" title="Eliminar red">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Diagrama gráfico de contactos y bobina */}
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs bg-slate-950/90 border border-slate-800 rounded-lg p-2">
                  <div className="flex-1 min-w-[200px] space-y-1.5">
                    {rung.branches.map((branch, bIdx) => (
                      <div key={bIdx} className="flex flex-wrap items-center gap-1.5 border-l-2 border-emerald-600/50 pl-2">
                        <span className="text-[10px] text-slate-500">{bIdx === 0 ? '├──' : 'OR ├'}</span>
                        {branch.map((c: PlcLadderContact, cIdx: number) => {
                          const rawVal = isAddrActive(c.address);
                          const conducting = c.type === 'NC' ? !rawVal : rawVal;
                          return (
                            <div
                              key={cIdx}
                              className={`flex items-center rounded border px-1.5 py-1 gap-1 ${
                                conducting && simRunning
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-200'
                              }`}
                            >
                              <button
                                onClick={() => cycleContactAddr(rIdx, bIdx, cIdx)}
                                className="font-bold hover:text-sky-300"
                                title="Clic para cambiar operando"
                              >
                                {c.address}
                              </button>
                              <button
                                onClick={() => toggleContactType(rIdx, bIdx, cIdx)}
                                className={`px-1 rounded text-[10px] font-bold ${c.type === 'NC' ? 'bg-rose-600 text-white' : 'bg-sky-700 text-white'}`}
                                title="Alternar Normal Abierto / Normal Cerrado"
                              >
                                {c.type === 'NC' ? '|/|' : '| |'}
                              </button>
                              <button
                                onClick={() => removeContact(rIdx, bIdx, cIdx)}
                                className="text-slate-500 hover:text-rose-400 text-[10px] ml-0.5"
                                title="Quitar contacto"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                        <button
                          onClick={() => addContact(rIdx, bIdx)}
                          className="px-1.5 py-0.5 rounded border border-dashed border-slate-700 hover:border-sky-500 text-slate-400 hover:text-sky-300 text-[10px]"
                        >
                          + Contacto
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Bobina de salida derecha */}
                  <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 ${outLit && simRunning ? 'border-amber-400 bg-amber-400/20 text-amber-300' : 'border-slate-700 bg-slate-900 text-slate-200'}`}>
                    <span className="text-slate-500">──</span>
                    <select
                      aria-label={`Modo bobina ${rIdx + 1}`}
                      value={rung.coilMode}
                      onChange={(e) => {
                        const next = structuredClone(rungs);
                        const m = e.target.value as PlcCoilMode;
                        next[rIdx].coilMode = m;
                        if (m === 'TON' && !next[rIdx].output.startsWith('T')) next[rIdx].output = 'T1';
                        commit(next);
                      }}
                      className="bg-slate-800 rounded px-1 py-0.5 text-[10px] border border-slate-700"
                    >
                      <option value="NORMAL">( ) Out</option>
                      <option value="SET">(S) Set</option>
                      <option value="RESET">(R) Reset</option>
                      <option value="TON">(TON)</option>
                    </select>
                    <select
                      aria-label={`Salida bobina ${rIdx + 1}`}
                      value={rung.output}
                      onChange={(e) => {
                        const next = structuredClone(rungs);
                        next[rIdx].output = e.target.value;
                        commit(next);
                      }}
                      className="bg-slate-800 rounded px-1.5 py-0.5 font-bold text-amber-300 border border-slate-700"
                    >
                      {OUTPUT_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                    {(rung.coilMode === 'TON' || rung.output.startsWith('T')) && (
                      <label className="flex items-center gap-1 text-[10px]">
                        <input
                          type="number"
                          min={0.5}
                          max={60}
                          step={0.5}
                          value={rung.timerPresetSec ?? 2}
                          onChange={(e) => {
                            const next = structuredClone(rungs);
                            next[rIdx].timerPresetSec = Math.max(0.2, Number(e.target.value) || 2);
                            commit(next);
                          }}
                          className="w-12 px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-center"
                        />
                        <span>s</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Monitor de señales en vivo */}
        <div className="px-4 py-1.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center gap-2 text-[10.5px] font-mono">
          <span className="text-slate-400 font-bold">Señales en vivo:</span>
          {['I1', 'I2', 'I3', 'I4', 'Q1', 'Q2', 'Q3', 'Q4', 'T1'].map((addr) => {
            const on = isAddrActive(addr);
            return (
              <span
                key={addr}
                className={`px-1.5 py-0.5 rounded font-bold ${
                  on ? (addr.startsWith('Q') ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white') : 'bg-slate-800 text-slate-500'
                }`}
              >
                {addr}:{on ? '1' : '0'}
              </span>
            );
          })}
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-t border-slate-800">
          <button onClick={addRung} className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Agregar Red Ladder
          </button>
          <button onClick={onClose} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs">
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
