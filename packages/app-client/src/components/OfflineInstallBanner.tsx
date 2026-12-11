import React, { useState } from 'react';
import { Download, Share, Smartphone, Monitor, X, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ArtemisLogo } from './ArtemisLogo';
import { showToast } from '../utils/toastBus';

export interface OfflineInstallBannerProps {
  isDark: boolean;
}

/**
 * Recordatorio discreto estilo Apple en la portada para instalar Artemis Studio como
 * programa/app sin conexión (PWA). Se oculta automáticamente si ya corre instalada.
 */
export const OfflineInstallBanner: React.FC<OfflineInstallBannerProps> = ({ isDark }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, dismissed, install, dismiss } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  const handlePrimaryAction = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        showToast('Artemis Studio se instaló como aplicación sin conexión', 'success');
      }
      return;
    }
    setShowGuide(true);
  };

  const titleCls = isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]';

  return (
    <>
      <aside
        aria-label="Instalar aplicación sin conexión"
        className={`mt-8 sm:mt-10 rounded-[22px] border px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          isDark
            ? 'bg-[#141416] border-white/[0.08]'
            : 'bg-[#F5F5F7] border-black/[0.05]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <ArtemisLogo size={34} variant="badge" isDark={isDark} className="shrink-0" />
          <p className={`text-[14px] font-semibold tracking-[-0.015em] leading-snug ${titleCls}`}>
            Instalala como programa para usarla sin conexión
          </p>
        </div>

        <div className="flex items-center justify-end sm:justify-start gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handlePrimaryAction()}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors touch-manipulation ${
              isDark
                ? 'bg-[#0A84FF] hover:bg-[#2997FF] text-white'
                : 'bg-[#0071E3] hover:bg-[#0077ED] text-white'
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isInstallable ? 'Instalar app' : 'Cómo instalar'}</span>
          </button>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Ocultar aviso de instalación"
            title="Ocultar aviso"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
              isDark
                ? 'text-white/50 hover:text-white hover:bg-white/[0.08]'
                : 'text-[#1D1D1F]/45 hover:text-[#1D1D1F] hover:bg-black/[0.06]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {showGuide && (
        <InstallGuideModal
          isDark={isDark}
          isIOS={isIOS}
          isAndroid={isAndroid}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
};

export interface InstallGuideModalProps {
  isDark: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  isDark,
  isIOS,
  isAndroid,
  onClose,
}) => {
  const titleCls = isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]';
  const mutedCls = isDark ? 'text-[#98989D]' : 'text-[#6E6E73]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="artemis-install-guide-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-[26px] border p-6 space-y-5 transition-colors ${
          isDark
            ? 'bg-[#161618] border-white/[0.12] text-[#F5F5F7] shadow-[0_24px_64px_rgba(0,0,0,0.75)]'
            : 'bg-white border-black/[0.08] text-[#1D1D1F] shadow-[0_24px_64px_rgba(0,0,0,0.16)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <ArtemisLogo size={38} variant="badge" isDark={isDark} className="shrink-0" />
            <div>
              <h3 id="artemis-install-guide-title" className={`text-[17px] font-semibold tracking-[-0.02em] ${titleCls}`}>
                Instalar Artemis Studio
              </h3>
              <p className={`text-[12.5px] ${mutedCls}`}>
                Usala como programa sin conexión
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              isDark ? 'text-white/60 hover:bg-white/[0.08]' : 'text-black/50 hover:bg-black/[0.06]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-[13px] leading-relaxed">
          {isIOS ? (
            <div className={`rounded-2xl p-4 space-y-2 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F5F5F7]'}`}>
              <div className={`flex items-center gap-2 font-semibold ${titleCls}`}>
                <Share className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                <span>En iPhone / iPad (Safari)</span>
              </div>
              <ol className={`list-decimal pl-5 space-y-1 ${mutedCls}`}>
                <li>Tocá el botón <strong className={titleCls}>Compartir</strong> en la barra de Safari.</li>
                <li>Elegí <strong className={titleCls}>Agregar a pantalla de inicio</strong> y confirmá.</li>
              </ol>
            </div>
          ) : isAndroid ? (
            <div className={`rounded-2xl p-4 space-y-2 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F5F5F7]'}`}>
              <div className={`flex items-center gap-2 font-semibold ${titleCls}`}>
                <Smartphone className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                <span>En Android (Chrome / Edge)</span>
              </div>
              <ol className={`list-decimal pl-5 space-y-1 ${mutedCls}`}>
                <li>Tocá el menú <strong className={titleCls}>⋮</strong> arriba a la derecha del navegador.</li>
                <li>Seleccioná <strong className={titleCls}>Instalar aplicación</strong> o <strong className={titleCls}>Agregar a pantalla principal</strong>.</li>
              </ol>
            </div>
          ) : (
            <>
              <div className={`rounded-2xl p-4 space-y-1.5 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F5F5F7]'}`}>
                <div className={`flex items-center gap-2 font-semibold ${titleCls}`}>
                  <Monitor className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                  <span>En PC (Chrome / Edge)</span>
                </div>
                <p className={mutedCls}>
                  Hacé clic en el ícono <strong className={titleCls}>Instalar</strong> en la barra de direcciones (arriba a la derecha) o desde el menú del navegador elegí <strong className={titleCls}>Instalar Artemis Studio</strong>.
                </p>
              </div>
              <div className={`rounded-2xl p-4 space-y-1.5 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F5F5F7]'}`}>
                <div className={`flex items-center gap-2 font-semibold ${titleCls}`}>
                  <Smartphone className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                  <span>En celular (Android / iPhone)</span>
                </div>
                <p className={mutedCls}>
                  Desde el menú <strong className={titleCls}>⋮</strong> (Android) o <strong className={titleCls}>Compartir</strong> (iPhone), elegí <strong className={titleCls}>Instalar aplicación</strong> o <strong className={titleCls}>Agregar a inicio</strong>.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full min-h-[44px] rounded-full text-[13.5px] font-medium transition-colors ${
            isDark
              ? 'bg-white/[0.10] hover:bg-white/[0.15] text-white'
              : 'bg-[#1D1D1F] hover:bg-[#323236] text-white'
          }`}
        >
          Entendido
        </button>
      </div>
    </div>
  );
};

/** Aviso compacto que aparece únicamente cuando el dispositivo pierde conexión a internet. */
export const OfflineIndicator: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-medium shadow-lg backdrop-blur-md ${
        isDark
          ? 'bg-[#1C1C1E]/95 border-amber-400/30 text-amber-200'
          : 'bg-white/95 border-amber-500/30 text-amber-900'
      }`}
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
      <span>Modo sin conexión activo</span>
    </div>
  );
};
