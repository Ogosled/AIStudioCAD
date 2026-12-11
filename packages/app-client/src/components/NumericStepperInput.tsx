import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface NumericStepperInputProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  label?: string;
  ariaLabel?: string;
  isDark: boolean;
  compact?: boolean;
}

function roundToStep(val: number, step: number): number {
  const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
  return Number(val.toFixed(decimals));
}

/**
 * Campo numérico con teclado decimal móvil (inputMode="decimal") y botones táctiles − / +
 * para ajustar medidas y parámetros en obra con una sola mano.
 */
export const NumericStepperInput: React.FC<NumericStepperInputProps> = ({
  value,
  onChange,
  min = 0,
  max = 10000,
  step = 1,
  unit,
  label,
  ariaLabel,
  isDark,
  compact = false,
}) => {
  const clamp = (n: number) => {
    const safe = Number.isFinite(n) ? n : min;
    return roundToStep(Math.min(max, Math.max(min, safe)), step);
  };

  const dec = () => onChange(clamp(value - step));
  const inc = () => onChange(clamp(value + step));

  const btnH = compact ? 'min-h-[38px] min-w-[36px]' : 'min-h-[42px] min-w-[40px]';
  const shellCls = isDark
    ? 'bg-[#1C1C1E] border-white/[0.10] text-[#F5F5F7]'
    : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]';
  const btnCls = isDark
    ? 'text-white/75 hover:text-white active:bg-white/[0.12]'
    : 'text-[#1D1D1F]/70 hover:text-[#1D1D1F] active:bg-black/[0.08]';

  return (
    <div className="space-y-1">
      {label && (
        <span className={`block text-[11.5px] font-medium ${isDark ? 'text-[#98989D]' : 'text-[#6E6E73]'}`}>
          {label}
        </span>
      )}
      <div className={`flex items-center rounded-xl border overflow-hidden ${shellCls}`}>
        <button
          type="button"
          onClick={dec}
          disabled={value <= min}
          aria-label={`Disminuir ${ariaLabel || label || 'valor'}`}
          className={`${btnH} flex items-center justify-center transition-colors touch-manipulation disabled:opacity-30 shrink-0 ${btnCls}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1">
          <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-label={ariaLabel || label}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) onChange(parsed);
            }}
            onBlur={() => onChange(clamp(value))}
            className="w-full min-w-0 bg-transparent text-center text-[13.5px] font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {unit && (
            <span className={`text-[11px] font-medium shrink-0 pr-1 ${isDark ? 'text-[#98989D]' : 'text-[#6E6E73]'}`}>
              {unit}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={inc}
          disabled={value >= max}
          aria-label={`Aumentar ${ariaLabel || label || 'valor'}`}
          className={`${btnH} flex items-center justify-center transition-colors touch-manipulation disabled:opacity-30 shrink-0 ${btnCls}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
