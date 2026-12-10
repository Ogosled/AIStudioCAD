import React, { useState } from 'react';
import { Crosshair, CheckCircle, PlusCircle, PackageSearch, Trash2 } from 'lucide-react';
import { ALL_IEC_SYMBOLS, snapPinToGrid } from '@cad/symbol-assets';
import { defaultCatalog } from '@cad/database-catalog';
import type { ComponentCategory, Pin, SymbolMeta } from '@cad/shared-schemas';
import { useCadStore } from '../store/useCadStore';
import { showToast } from '../utils/toastBus';

export const SymbolManagerView: React.FC = () => {
  const { theme, addComponentFromSymbol, setActiveTab, customSymbols, addCustomSymbol, deleteCustomSymbol } = useCadStore();
  const [symName, setSymName] = useState('Contactor Especial IEC');
  const [symCat, setSymCat] = useState<ComponentCategory>('contactor');
  const [symDinMm, setSymDinMm] = useState(45);
  const [nextPinLabel, setNextPinLabel] = useState('13');
  const [pins, setPins] = useState<Pin[]>([
    { id: '1', label: '1/L1', x: 20, y: 0, type: 'power' },
    { id: '2', label: '2/T1', x: 20, y: 80, type: 'power' },
    { id: 'A1', label: 'A1', x: 80, y: 0, type: 'control' },
    { id: 'A2', label: 'A2', x: 80, y: 80, type: 'control' },
  ]);

  const isDark = theme === 'dark';
  const catalogDevices = defaultCatalog.getAllDevices();

  const handleGridClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 80;
    const snapped = snapPinToGrid({
      id: nextPinLabel,
      label: nextPinLabel,
      x: rawX,
      y: rawY,
      type: 'control',
    });
    setPins((prev) => [...prev.filter((p) => p.id !== snapped.id), snapped]);
    setNextPinLabel(String(Number(nextPinLabel) + 1 || '14'));
  };

  const handleInsertCustomSymbol = () => {
    const customSym: SymbolMeta = {
      id: `custom-${Date.now()}`,
      name: symName.trim() || 'Símbolo Personalizado IEC',
      category: symCat,
      dinWidthMm: symDinMm,
      powerLossW: 3.5,
      thermalZone: symCat === 'mcb_3p' || symCat === 'motor_breaker_qm' ? 'protection' : 'power_switching',
      pins,
    };
    addCustomSymbol(customSym);
    addComponentFromSymbol(customSym);
    showToast(`Símbolo guardado en catálogo e insertado: ${customSym.name}`, 'success');
    setActiveTab('schematic');
  };

  return (
    <div className={`flex-1 overflow-y-auto p-4 space-y-4 text-xs ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Editor Visual de Pines en Grilla Magnética de 10px */}
        <div className={`p-4 rounded-lg border space-y-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300'}`}>
          <div className="font-bold text-sm text-amber-400 flex items-center gap-1.5">
            <Crosshair className="w-4 h-4" /> Editor de Símbolos IEC 60617 (Snap-to-Grid 10px)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <label>
              <span className="text-slate-400">Nombre Símbolo:</span>
              <input value={symName} onChange={(e) => setSymName(e.target.value)} className="mt-1 w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white" />
            </label>
            <label>
              <span className="text-slate-400">Categoría IEC:</span>
              <select value={symCat} onChange={(e) => setSymCat(e.target.value as ComponentCategory)} className="mt-1 w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white">
                <option value="contactor">Contactor / Relé</option>
                <option value="mcb_3p">Termomagnética 3P</option>
                <option value="motor_breaker_qm">Guardamotor</option>
                <option value="auxiliary_relay">Relé Auxiliar</option>
                <option value="pilot_light">Piloto / Carga</option>
              </select>
            </label>
            <label>
              <span className="text-slate-400">Ancho DIN (mm):</span>
              <input type="number" value={symDinMm} onChange={(e) => setSymDinMm(Number(e.target.value))} className="mt-1 w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white" />
            </label>
            <label>
              <span className="text-slate-400">Próximo Borne:</span>
              <input value={nextPinLabel} onChange={(e) => setNextPinLabel(e.target.value)} className="mt-1 w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono" />
            </label>
          </div>

          <div className="text-[11px] text-slate-400">
            Haz clic en la grilla para clavar el borne <strong className="text-amber-300">{nextPinLabel}</strong> en coordenadas múltiplo exacto de 10px:
          </div>

          <div className="relative w-full h-56 rounded bg-slate-950 border-2 border-sky-500/50 p-4 sm:p-5">
            <div
              onClick={handleGridClick}
              className="relative w-full h-full border border-slate-700 rounded cursor-crosshair"
              style={{
                backgroundImage: 'radial-gradient(#334155 1.5px, transparent 1.5px)',
                backgroundSize: '10% 12.5%',
              }}
            >
              <div className="absolute inset-2 flex items-center justify-center text-center text-slate-500 font-mono text-[10px] sm:text-xs pointer-events-none px-2">
                CUERPO VECTORIAL IEC ({symName})
              </div>
              {pins.map((p) => (
                <div
                  key={p.id}
                  style={{ left: `${p.x}%`, top: `${(p.y / 80) * 100}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono font-bold text-[9.5px] sm:text-[10px] shadow whitespace-nowrap pointer-events-none"
                >
                  {p.label} ({p.x},{p.y})
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-emerald-400 font-mono">
              <CheckCircle className="w-4 h-4" /> PinSchema 10px OK ({pins.length} bornes)
            </span>
            <button
              onClick={handleInsertCustomSymbol}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold"
            >
              <PlusCircle className="w-4 h-4" /> Guardar e Insertar
            </button>
          </div>

          {customSymbols.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300">Símbolos Personalizados Guardados ({customSymbols.length})</div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {customSymbols.map((cs) => (
                  <div key={cs.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-800/70 border border-slate-700 text-[11px]">
                    <span className="truncate font-semibold">{cs.name} ({cs.pins.length} bornes · {cs.dinWidthMm}mm)</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          addComponentFromSymbol(cs);
                          showToast(`Insertado: ${cs.name}`, 'success');
                          setActiveTab('schematic');
                        }}
                        className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold"
                      >
                        Insertar
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar ${cs.name}`}
                        onClick={() => deleteCustomSymbol(cs.id)}
                        className="p-1 text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Catálogo Comercial Offline Pre-Cargado (47+ Aparatos Reales) */}
        <div className={`p-4 rounded-lg border space-y-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300'}`}>
          <div className="font-bold text-sm text-sky-400 flex items-center gap-1.5">
            <PackageSearch className="w-4 h-4" /> Catálogo Comercial Local-First ({catalogDevices.length} Aparatos + {ALL_IEC_SYMBOLS.length} Símbolos IEC)
          </div>
          <div className="max-h-80 overflow-y-auto space-y-1.5">
            {catalogDevices.map((dev) => (
              <div key={dev.id} className="flex items-center justify-between p-2 rounded bg-slate-800/60 border border-slate-800">
                <div>
                  <div className="font-bold text-amber-300">{dev.manufacturer} {dev.partNumber}</div>
                  <div className="text-[11px] text-slate-300">{dev.description}</div>
                </div>
                <div className="text-right font-mono text-[10px] text-slate-400">
                  <div>{dev.ratedCurrentA}A | {dev.dinWidthMm}mm</div>
                  <div>{dev.powerLossW}W | {dev.mountType}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
