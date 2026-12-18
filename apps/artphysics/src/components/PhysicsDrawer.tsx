import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRightLeft, Atom, Check, Copy, X } from 'lucide-react';
import {
  CONVERTER_GROUPS,
  convertUnitValue,
  PHYSICAL_CONSTANTS,
} from '../physics/constants';
import { MathTex } from './MathTex';

export const PhysicsDrawer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'constants' | 'converter'>('constants');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [groupId, setGroupId] = useState<string>(CONVERTER_GROUPS[0].id);
  const activeGroup = CONVERTER_GROUPS.find((g) => g.id === groupId) ?? CONVERTER_GROUPS[0];
  const [fromUnit, setFromUnit] = useState<string>(activeGroup.units[0]);
  const [toUnit, setToUnit] = useState<string>(activeGroup.units[1]);
  const [rawInput, setRawInput] = useState<string>('1');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleSelectGroup = (nextId: string) => {
    setGroupId(nextId);
    const grp = CONVERTER_GROUPS.find((g) => g.id === nextId) ?? CONVERTER_GROUPS[0];
    setFromUnit(grp.units[0]);
    setToUnit(grp.units[1] ?? grp.units[0]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-secure contexts
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const parsedNum = Number(rawInput.replace(',', '.'));
  const converted = Number.isFinite(parsedNum)
    ? convertUnitValue(parsedNum, fromUnit, toUnit)
    : null;

  const formattedConverted =
    converted === null
      ? '—'
      : Math.abs(converted) !== 0 && (Math.abs(converted) >= 1e6 || Math.abs(converted) < 1e-3)
        ? converted.toExponential(4)
        : Number(converted.toPrecision(6)).toString();

  return (
    <>
      {/* Subtle floating workspace trigger (never crowds TopNav) */}
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Abrir constantes y conversor (tecla K)"
        className="fixed bottom-[68px] md:bottom-5 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] shadow-md transition-colors cursor-pointer"
      >
        <Atom className="w-3.5 h-3.5 text-[var(--accent)]" />
        <span className="hidden sm:inline">Constantes</span>
        <kbd className="hidden md:inline-block ml-0.5 text-[10px] font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
          K
        </kbd>
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-black/25 dark:bg-black/55"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Constantes físicas y conversor"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-sm bg-white dark:bg-[#141416] border-l border-[#E5E5EA] dark:border-[#2C2C2E] shadow-2xl flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[#E5E5EA] dark:border-[#2C2C2E] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Atom className="w-4 h-4 text-[var(--accent)]" />
                  <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Referencia rápida
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar panel"
                  className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tab Switcher */}
              <div className="px-5 pt-3">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                  <button
                    type="button"
                    onClick={() => setTab('constants')}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      tab === 'constants'
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                        : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                    }`}
                  >
                    Constantes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('converter')}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      tab === 'converter'
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                        : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                    }`}
                  >
                    Conversor
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {tab === 'constants' ? (
                  <div className="space-y-2">
                    {PHYSICAL_CONSTANTS.map((c) => {
                      const isCopied = copiedId === c.symbol;
                      return (
                        <div
                          key={c.symbol}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA]/70 dark:border-[#2C2C2E]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-[var(--accent)]">
                                <MathTex tex={c.latex} />
                              </span>
                              <span className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                                {c.name}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                              {c.value} <span className="opacity-80">{c.unit}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy(c.symbol, c.copyValue)}
                            aria-label={`Copiar ${c.name}`}
                            className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[var(--accent)] hover:bg-white dark:hover:bg-[#2C2C2E] transition-colors shrink-0 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {CONVERTER_GROUPS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGroup(g.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            groupId === g.id
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="conv-input"
                          className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                        >
                          Valor
                        </label>
                        <input
                          id="conv-input"
                          type="text"
                          inputMode="decimal"
                          value={rawInput}
                          onChange={(e) => setRawInput(e.target.value)}
                          className="mt-1 w-full px-3.5 py-2 rounded-xl text-sm font-mono-tabular bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </div>

                      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                        <div>
                          <label
                            htmlFor="conv-from"
                            className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                          >
                            De
                          </label>
                          <select
                            id="conv-from"
                            value={fromUnit}
                            onChange={(e) => setFromUnit(e.target.value)}
                            className="mt-1 w-full px-2.5 py-2 rounded-xl text-xs bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
                          >
                            {activeGroup.units.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const prevFrom = fromUnit;
                            setFromUnit(toUnit);
                            setToUnit(prevFrom);
                          }}
                          aria-label="Invertir unidades"
                          className="p-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] hover:text-[var(--accent)] transition-colors cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>

                        <div>
                          <label
                            htmlFor="conv-to"
                            className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                          >
                            A
                          </label>
                          <select
                            id="conv-to"
                            value={toUnit}
                            onChange={(e) => setToUnit(e.target.value)}
                            className="mt-1 w-full px-2.5 py-2 rounded-xl text-xs bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
                          >
                            {activeGroup.units.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                            Resultado
                          </div>
                          <div className="mt-1 text-xl font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {formattedConverted}{' '}
                            <span className="text-xs font-normal text-[#6E6E73] dark:text-[#A1A1A6]">
                              {toUnit}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={converted === null}
                          onClick={() => void handleCopy('conv-res', formattedConverted)}
                          aria-label="Copiar resultado"
                          className="p-2 rounded-xl bg-white dark:bg-[#2C2C2E] text-[#6E6E73] hover:text-[var(--accent)] disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          {copiedId === 'conv-res' ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
