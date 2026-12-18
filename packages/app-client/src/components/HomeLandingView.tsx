import React, { useRef } from 'react';
import { Sun, Moon, ChevronRight, ArrowLeft, FolderOpen } from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { showToast } from '../utils/toastBus';
import { ArtemisLogo } from './ArtemisLogo';
import { OfflineInstallBanner } from './OfflineInstallBanner';
import automationLightImg from '../assets/home/automation-light.jpg';
import lightingLightImg from '../assets/home/lighting-light.jpg';
import sizingLightImg from '../assets/home/sizing-light.jpg';
import automationDarkImg from '../assets/home/automation-dark.jpg';
import lightingDarkImg from '../assets/home/lighting-dark.jpg';
import sizingDarkImg from '../assets/home/sizing-dark.jpg';

export const HomeLandingView: React.FC = () => {
  const {
    theme,
    toggleTheme,
    setActiveModule,
    setActiveTab,
    setLightingTab,
    savedProjects,
    loadProjectFromLibrary,
    importProjectJson,
  } = useCadStore();

  const isDark = theme === 'dark';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAutomation = () => {
    setActiveModule('automation');
    setActiveTab('schematic');
  };

  const openLighting = () => {
    setActiveModule('lighting');
    setLightingTab('studio3d');
  };

  const openSizing = () => {
    setActiveModule('sizing');
  };

  const surfaceCls = isDark
    ? 'bg-[#141416] border border-white/[0.08] hover:border-white/[0.16]'
    : 'bg-[#F5F5F7] hover:bg-[#EFEFF2]';

  const titleCls = isDark ? 'text-[#F5F5F7]' : 'text-[#1D1D1F]';
  const linkCls = isDark ? 'text-[#2997FF]' : 'text-[#0066CC]';
  const focusRingCls = isDark
    ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2997FF] focus-visible:ring-offset-2 focus-visible:ring-offset-black'
    : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066CC] focus-visible:ring-offset-2 focus-visible:ring-offset-white';

  return (
    <div
      className={`relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden select-none antialiased transition-colors duration-300 ${
        isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'
      }`}
    >
      <div className="min-h-full flex flex-col">
        {/* Barra superior minimalista de una sola línea */}
        <header
          className={`sticky top-0 z-20 backdrop-blur-xl border-b transition-colors duration-300 ${
            isDark
              ? 'bg-black/80 border-white/[0.08]'
              : 'bg-white/85 border-black/[0.06]'
          }`}
        >
          <div className="max-w-[1160px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4 sm:gap-6">
            <div className="inline-flex items-center gap-2.5 min-w-0 shrink-0">
              <a
                href="/"
                title="Volver al portal ArtemiStudio"
                aria-label="Volver al portal ArtemiStudio"
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors shrink-0 ${focusRingCls} ${
                  isDark
                    ? 'bg-white/[0.06] border-white/[0.10] text-white/75 hover:text-white hover:bg-white/[0.12]'
                    : 'bg-black/[0.04] border-black/[0.06] text-[#1D1D1F]/70 hover:text-[#1D1D1F] hover:bg-black/[0.08]'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </a>
              <span
                className={`inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap shrink-0 ${titleCls}`}
              >
                <ArtemisLogo size={26} variant="badge" isDark={isDark} className="shrink-0" />
                <span>
                  ArtElectrics <span className="hidden sm:inline font-normal opacity-60 text-[13px]">· ArtemiStudio</span>
                </span>
              </span>
            </div>

            <nav
              aria-label="Módulos principales"
              className="hidden md:flex items-center gap-8"
            >
              <button
                type="button"
                onClick={openAutomation}
                className={`text-[13px] font-normal whitespace-nowrap shrink-0 transition-colors ${focusRingCls} rounded-sm ${
                  isDark
                    ? 'text-white/70 hover:text-white'
                    : 'text-[#1D1D1F]/70 hover:text-[#1D1D1F]'
                }`}
              >
                Automatismo
              </button>
              <button
                type="button"
                onClick={openLighting}
                className={`text-[13px] font-normal whitespace-nowrap shrink-0 transition-colors ${focusRingCls} rounded-sm ${
                  isDark
                    ? 'text-white/70 hover:text-white'
                    : 'text-[#1D1D1F]/70 hover:text-[#1D1D1F]'
                }`}
              >
                Luminotecnia
              </button>
              <button
                type="button"
                onClick={openSizing}
                className={`text-[13px] font-normal whitespace-nowrap shrink-0 transition-colors ${focusRingCls} rounded-sm ${
                  isDark
                    ? 'text-white/70 hover:text-white'
                    : 'text-[#1D1D1F]/70 hover:text-[#1D1D1F]'
                }`}
              >
                Cálculo Eléctrico
              </button>
            </nav>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".cadproj,.json"
                className="hidden"
                aria-label="Seleccionar archivo de proyecto"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    importProjectJson(await file.text(), { restoreModule: true });
                    showToast(`Proyecto cargado: ${file.name}`, 'success');
                  } catch {
                    showToast('Archivo .cadproj inválido', 'error');
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`text-[13px] font-normal whitespace-nowrap shrink-0 py-1.5 px-2 rounded-lg transition-colors ${focusRingCls} ${
                  isDark
                    ? 'text-white/80 hover:text-white'
                    : 'text-[#1D1D1F]/80 hover:text-[#1D1D1F]'
                }`}
              >
                Abrir proyecto
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className={`inline-flex items-center p-0.5 rounded-full border transition-colors shrink-0 ${focusRingCls} ${
                  isDark
                    ? 'bg-white/[0.08] border-white/[0.10]'
                    : 'bg-black/[0.05] border-black/[0.06]'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    !isDark
                      ? 'bg-white text-[#1D1D1F] shadow-sm'
                      : 'text-white/45'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    isDark
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'text-[#1D1D1F]/45'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Contenido central: Titular + Bento asimétrico */}
        <section className="flex-1 flex flex-col justify-center max-w-[1040px] w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 lg:py-16">
          <div className="text-center mb-10 sm:mb-14 lg:mb-16 animate-fade-up">
            <h1
              className={`text-[2rem] sm:text-[3rem] lg:text-[3.6rem] font-semibold tracking-[-0.035em] leading-[1.08] [text-wrap:balance] ${titleCls}`}
            >
              Ingeniería eléctrica. Sin fricción.
            </h1>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-12 md:grid-rows-2 gap-4 sm:gap-5 animate-fade-up"
            style={{ animationDelay: '70ms' }}
          >
            {/* Tarjeta Principal Izquierda: Automatismo */}
            <button
              type="button"
              onClick={openAutomation}
              aria-label="Abrir Automatismo"
              className={`group relative md:col-span-6 md:row-span-2 flex flex-col justify-between text-left rounded-[24px] sm:rounded-[28px] p-6 sm:p-8 min-h-[340px] sm:min-h-[410px] md:min-h-[468px] overflow-hidden transition-all duration-300 ${surfaceCls} ${focusRingCls}`}
            >
              <h2
                className={`relative z-10 text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] ${titleCls}`}
              >
                Automatismo
              </h2>

              <div className="relative flex-1 flex items-center justify-center my-3 sm:my-4 pointer-events-none">
                <img
                  src={isDark ? automationDarkImg : automationLightImg}
                  alt="Módulo industrial DIN de automatización y tableros"
                  referrerPolicy="no-referrer"
                  style={{
                    maskImage: 'radial-gradient(ellipse 64% 66% at 50% 50%, black 46%, transparent 92%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 64% 66% at 50% 50%, black 46%, transparent 92%)',
                  }}
                  className={`w-[88%] max-w-[360px] h-auto object-contain transition-transform duration-500 ease-out group-hover:scale-[1.035] ${
                    isDark ? '' : 'mix-blend-multiply'
                  }`}
                />
              </div>

              <span
                className={`relative z-10 inline-flex items-center gap-0.5 text-[15px] font-medium tracking-[-0.01em] ${linkCls}`}
              >
                <span>Abrir</span>
                <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>

            {/* Tarjeta Derecha Superior: Luminotecnia */}
            <button
              type="button"
              onClick={openLighting}
              aria-label="Abrir Luminotecnia"
              className={`group relative md:col-span-6 md:row-span-1 flex flex-col justify-between text-left rounded-[24px] sm:rounded-[28px] p-6 sm:p-8 min-h-[196px] sm:min-h-[224px] overflow-hidden transition-all duration-300 ${surfaceCls} ${focusRingCls}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-[56%] sm:w-[54%] overflow-hidden"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 26%, black 52%)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 26%, black 52%)',
                }}
              >
                <img
                  src={isDark ? lightingDarkImg : lightingLightImg}
                  alt="Escena arquitectónica minimalista de luminotecnia"
                  referrerPolicy="no-referrer"
                  className="w-[185%] max-w-none h-full object-cover object-right -ml-[85%] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>

              <h2
                className={`relative z-10 text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] max-w-[54%] ${titleCls}`}
              >
                Luminotecnia
              </h2>

              <span
                className={`relative z-10 inline-flex items-center gap-0.5 text-[15px] font-medium tracking-[-0.01em] ${linkCls}`}
              >
                <span>Abrir</span>
                <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>

            {/* Tarjeta Derecha Inferior: Cálculo Eléctrico */}
            <button
              type="button"
              onClick={openSizing}
              aria-label="Abrir Cálculo Eléctrico"
              className={`group relative md:col-span-6 md:row-span-1 flex flex-col justify-between text-left rounded-[24px] sm:rounded-[28px] p-6 sm:p-8 min-h-[196px] sm:min-h-[224px] overflow-hidden transition-all duration-300 ${surfaceCls} ${focusRingCls}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-[72%] sm:w-[66%] overflow-hidden"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.75) 28%, black 54%)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.75) 28%, black 54%)',
                }}
              >
                <img
                  src={isDark ? sizingDarkImg : sizingLightImg}
                  alt="Conductores de cobre trenzados para cálculo eléctrico"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover object-right-bottom transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                    isDark ? '' : 'mix-blend-multiply'
                  }`}
                />
              </div>

              <h2
                className={`relative z-10 text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] max-w-[58%] ${titleCls}`}
              >
                Cálculo Eléctrico
              </h2>

              <span
                className={`relative z-10 inline-flex items-center gap-0.5 text-[15px] font-medium tracking-[-0.01em] ${linkCls}`}
              >
                <span>Abrir</span>
                <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>

          {/* Proyectos guardados (solo se muestra cuando existen) */}
          {savedProjects.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px]">
              <span className={isDark ? 'text-white/45' : 'text-[#1D1D1F]/50'}>
                Recientes
              </span>
              {savedProjects.slice(0, 4).map((prj) => (
                <button
                  key={prj.id}
                  type="button"
                  onClick={() => {
                    loadProjectFromLibrary(prj.id);
                    showToast(`Proyecto cargado: ${prj.name}`, 'info');
                  }}
                  className={`inline-flex items-center gap-1.5 py-1 transition-colors ${focusRingCls} rounded-sm ${
                    isDark
                      ? 'text-white/75 hover:text-white'
                      : 'text-[#1D1D1F]/75 hover:text-[#1D1D1F]'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5 opacity-60" />
                  <span>{prj.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Recordatorio discreto para instalar la app y usarla sin conexión */}
          <OfflineInstallBanner isDark={isDark} />
        </section>
      </div>
    </div>
  );
};
