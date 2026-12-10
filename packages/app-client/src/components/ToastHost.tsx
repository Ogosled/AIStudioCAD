import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { subscribeToasts, type ToastItem } from '../utils/toastBus';

export const ToastHost: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const timers: number[] = [];
    const unsub = subscribeToasts((item) => {
      setItems((prev) => [...prev.slice(-2), item]);
      const id = window.setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
      }, 3200);
      timers.push(id);
    });
    return () => {
      unsub();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 right-3 z-50 flex flex-col gap-2 max-w-[calc(100vw-1.5rem)] sm:max-w-sm pointer-events-none"
    >
      {items.map((t) => {
        const cls =
          t.kind === 'error'
            ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
            : t.kind === 'info'
              ? 'bg-slate-900/95 border-sky-500/60 text-slate-100'
              : 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100';
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-xl border shadow-2xl text-xs font-semibold backdrop-blur-md ${cls}`}
          >
            {t.kind === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : t.kind === 'info' ? (
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              aria-label="Cerrar notificación"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
              className="opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
