import React, { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!canInstall && !isIOS) return null;

  return (
    <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-2">
      {canInstall ? (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          Instalar aplicación
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowIOSGuide((v) => !v)}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <Share className="w-3.5 h-3.5 text-[var(--accent)]" />
          Instalar en iPhone / iPad
        </button>
      )}

      {showIOSGuide && (
        <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] leading-snug">
          Pulsa Compartir en Safari y selecciona &quot;Agregar a pantalla de inicio&quot;.
        </p>
      )}
    </div>
  );
};
