import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface MobileBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  isDark: boolean;
  /** Breakpoint a partir del cual se deja de renderizar como bottom sheet (ej. 'md' o 'lg'). */
  desktopHiddenClass?: 'md:hidden' | 'lg:hidden';
  /** Si se indica, en escritorio reutiliza el mismo contenido dentro de un panel lateral flotante. */
  desktopAsideClassName?: string;
  children: React.ReactNode;
}

/**
 * Hoja deslizable inferior estilo iOS/Apple para celulares.
 * Permite editar parámetros, símbolos o propiedades con el pulgar dejando el lienzo limpio al cerrarla.
 */
export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  isDark,
  desktopHiddenClass = 'md:hidden',
  desktopAsideClassName,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const surfaceCls = isDark
    ? 'bg-[#141416]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_-16px_48px_rgba(0,0,0,0.75)]'
    : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_-12px_40px_rgba(0,0,0,0.16)]';

  if (desktopAsideClassName) {
    return (
      <>
        <div
          className={`${desktopHiddenClass} fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px]`}
          aria-hidden="true"
          onClick={onClose}
        />
        <aside
          aria-label={title}
          className={`fixed inset-x-0 bottom-0 z-40 max-h-[82dvh] rounded-t-[26px] border-t backdrop-blur-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${surfaceCls} ${desktopAsideClassName}`}
        >
          {/* Indicador táctil superior (grab handle) solo en celular */}
          <div className={`${desktopHiddenClass} pt-2.5 pb-1 flex justify-center shrink-0`}>
            <span
              aria-hidden="true"
              className={`w-10 h-1 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/15'}`}
            />
          </div>

          {/* Cabecera fija móvil con botón de cierre de 44x44px */}
          <div
            className={`${desktopHiddenClass} px-4 pb-3 pt-1 flex items-center justify-between gap-3 border-b shrink-0 ${
              isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'
            }`}
          >
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold tracking-[-0.015em] truncate">{title}</h3>
              {subtitle && (
                <p className={`text-[11.5px] truncate ${isDark ? 'text-[#98989D]' : 'text-[#6E6E73]'}`}>
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Cerrar ${title}`}
              className={`min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center touch-manipulation transition-colors shrink-0 ${
                isDark
                  ? 'text-white/70 hover:text-white active:bg-white/[0.10]'
                  : 'text-[#1D1D1F]/65 hover:text-[#1D1D1F] active:bg-black/[0.06]'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {children}
        </aside>
      </>
    );
  }

  return (
    <div
      className={`${desktopHiddenClass} fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-[2px]`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full max-h-[82dvh] rounded-t-[26px] border-t flex flex-col overflow-hidden transition-transform pb-[env(safe-area-inset-bottom)] ${surfaceCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador táctil superior (grab handle) */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span
            aria-hidden="true"
            className={`w-10 h-1 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/15'}`}
          />
        </div>

        {/* Cabecera fija con botón de cierre de 44x44px */}
        <div
          className={`px-4 pb-3 pt-1 flex items-center justify-between gap-3 border-b shrink-0 ${
            isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'
          }`}
        >
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold tracking-[-0.015em] truncate">{title}</h3>
            {subtitle && (
              <p className={`text-[11.5px] truncate ${isDark ? 'text-[#98989D]' : 'text-[#6E6E73]'}`}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Cerrar ${title}`}
            className={`min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center touch-manipulation transition-colors shrink-0 ${
              isDark
                ? 'text-white/70 hover:text-white active:bg-white/[0.10]'
                : 'text-[#1D1D1F]/65 hover:text-[#1D1D1F] active:bg-black/[0.06]'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
};
