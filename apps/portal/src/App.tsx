import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Atom, Moon, Sun, Zap } from 'lucide-react';
import artemisBadgeUrl from './assets/brand/artemis-badge.webp';
import artemisLockupLightUrl from './assets/brand/artemis-lockup-light.webp';
import artemisLockupDarkUrl from './assets/brand/artemis-lockup-dark.webp';
import artemisMarkUrl from './assets/brand/artemis-mark.webp';
import artemisMarkDarkUrl from './assets/brand/artemis-mark-dark.webp';
import cardArtElectricsDarkUrl from './assets/cards/card-artelectrics-dark.webp';
import cardArtElectricsLightUrl from './assets/cards/card-artelectrics-light.webp';
import cardArtPhysicsUrl from './assets/cards/card-artphysics.webp';

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'artemistudio:theme';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

interface StudioAppCard {
  id: 'artelectrics' | 'artphysics';
  index: string;
  eyebrow: string;
  name: string;
  href: string;
  cta: string;
  description: string;
  highlights: string[];
  imageSrc: string;
  imageSrcLight?: string;
  imageAlt: string;
  icon: React.ReactNode;
}

const STUDIO_APPS: StudioAppCard[] = [
  {
    id: 'artelectrics',
    index: '01',
    eyebrow: 'INGENIERÍA ELÉCTRICA · NORMATIVA IRAM / AEA',
    name: 'ArtElectrics',
    href: '/artelectrics/',
    cta: 'Abrir ArtElectrics',
    description:
      'Esquemas multifilares IEC 60617, tableros 2D a escala real 1:1, luminotecnia 3D IRAM 2010 con tablero de iluminación y cálculo eléctrico AEA 90364.',
    highlights: ['Automatismo & PLC', 'Luminotecnia 3D', 'Cálculo Eléctrico'],
    imageSrc: cardArtElectricsDarkUrl,
    imageSrcLight: cardArtElectricsLightUrl,
    imageAlt: 'Vista previa de ArtElectrics — módulo industrial DIN de automatización y tableros',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'artphysics',
    index: '02',
    eyebrow: 'FÍSICA 3D · TEORÍA Y LABORATORIO',
    name: 'ArtPhysics',
    href: '/artphysics/',
    cta: 'Abrir ArtPhysics',
    description:
      'Simuladores interactivos en Three.js, teoría universitaria completa, problemas parametrizados y laboratorio de trayectorias en video.',
    highlights: ['Simuladores 3D', 'Teoría & Problemas', 'Laboratorio Tracker'],
    imageSrc: cardArtPhysicsUrl,
    imageAlt: 'Vista previa de ArtPhysics — laboratorio y simuladores de física 3D',
    icon: <Atom className="w-4 h-4" />,
  },
];

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const isDark = theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors in private contexts
    }
  }, [isDark, theme]);

  return (
    <div
      className={`relative min-h-dvh flex flex-col overflow-x-hidden transition-colors duration-200 ${
        isDark ? 'bg-[#0B0C0E] text-[#F4EFEA]' : 'bg-[#FAF7F3] text-[#1C211E]'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 ${isDark ? 'studio-grid-dark' : 'studio-grid-light'}`}
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex-1 flex flex-col justify-between gap-7">
        {/* Cabecera minimalista ArtemiStudio */}
        <header
          className={`flex items-center justify-between gap-3 pb-4 border-b ${
            isDark ? 'border-zinc-800/90' : 'border-[#E5DDD5]'
          }`}
        >
          <a
            href="/"
            className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B68B80] rounded-lg"
          >
            <img
              src={artemisBadgeUrl}
              alt="Logo principal de Ártemis"
              className="w-9 h-9 rounded-lg object-contain shrink-0 shadow-sm"
            />
            <div className="leading-tight">
              <div className="font-bold text-sm sm:text-base tracking-tight">ArtemiStudio</div>
              <div
                className={`text-[10.5px] font-mono tracking-wider mt-0.5 ${
                  isDark ? 'text-zinc-400' : 'text-[#6B6660]'
                }`}
              >
                ARTELECTRICS · ARTPHYSICS
              </div>
            </div>
          </a>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#121316] border-zinc-800 text-zinc-200 hover:bg-zinc-800 hover:border-zinc-700'
                : 'bg-white border-[#DDD4CB] text-[#1C211E] hover:bg-[#F3EDE6]'
            }`}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Claro' : 'Oscuro'}</span>
          </button>
        </header>

        {/* Contenido principal */}
        <main className="my-auto space-y-7">
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div
                className={`text-[11px] font-mono uppercase tracking-[0.16em] ${
                  isDark ? 'text-[#CFA497]' : 'text-[#9C6F63]'
                }`}
              >
                Portal Principal · ArtemiStudio
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight leading-[1.14]">
                Entornos de ingeniería eléctrica y física experimental
              </h1>
              <p
                className={`text-sm leading-relaxed max-w-xl ${
                  isDark ? 'text-zinc-400' : 'text-[#5C5852]'
                }`}
              >
                Elegí la aplicación de la suite para comenzar. Cada entorno mantiene sus herramientas, cálculos y proyectos de forma independiente.
              </p>
            </div>

            <div className="shrink-0 flex items-center sm:justify-end">
              <img
                src={isDark ? artemisLockupDarkUrl : artemisLockupLightUrl}
                alt="Ártemis Studio"
                className="h-24 sm:h-28 w-auto object-contain select-none"
              />
            </div>
          </section>

          <section aria-label="Aplicaciones de ArtemiStudio" className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {STUDIO_APPS.map((app) => (
              <a
                key={app.id}
                href={app.href}
                className={`group flex flex-col rounded-xl border overflow-hidden transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B68B80] ${
                  isDark
                    ? 'bg-[#121316] border-zinc-800 hover:border-[#CFA497]/70 hover:-translate-y-0.5'
                    : 'bg-white border-[#E5DDD5] hover:border-[#9C6F63] hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 text-[10.5px] font-mono ${
                    isDark
                      ? 'bg-[#0E0F12] border-zinc-800 text-zinc-400'
                      : 'bg-[#FAF7F3] border-[#ECE4DC] text-[#6B6660]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className={isDark ? 'text-[#CFA497]' : 'text-[#9C6F63]'}>{app.icon}</span>
                    <span className={isDark ? 'text-zinc-200' : 'text-[#1C211E]'}>{app.index}</span>
                  </span>
                  <span className="truncate">{app.eyebrow}</span>
                </div>

                <div
                  className={`relative aspect-[16/9] w-full border-b overflow-hidden ${
                    isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-[#F2ECE5] border-[#ECE4DC]'
                  }`}
                >
                  <img
                    src={!isDark && app.imageSrcLight ? app.imageSrcLight : app.imageSrc}
                    alt={app.imageAlt}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-col flex-1 justify-between p-5 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={isDark ? artemisMarkDarkUrl : artemisMarkUrl}
                        alt=""
                        aria-hidden="true"
                        className="w-6 h-6 object-contain shrink-0"
                      />
                      <h2 className="text-xl font-bold tracking-tight">{app.name}</h2>
                    </div>
                    <p
                      className={`text-xs sm:text-[13px] leading-relaxed ${
                        isDark ? 'text-zinc-400' : 'text-[#5C5852]'
                      }`}
                    >
                      {app.description}
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {app.highlights.map((tag) => (
                        <span
                          key={tag}
                          className={`px-2.5 py-0.5 rounded text-[11px] font-mono border ${
                            isDark
                              ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                              : 'bg-[#FAF7F3] border-[#E5DDD5] text-[#494540]'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div
                      className={`pt-3 border-t flex items-center justify-between text-xs sm:text-sm font-semibold ${
                        isDark ? 'border-zinc-800 text-[#F4EFEA]' : 'border-[#ECE4DC] text-[#1C211E]'
                      }`}
                    >
                      <span>{app.cta}</span>
                      <ArrowUpRight
                        className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          isDark ? 'text-[#CFA497]' : 'text-[#9C6F63]'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </section>
        </main>

        {/* Pie minimalista */}
        <footer
          className={`flex flex-wrap items-center justify-between gap-3 pt-4 border-t text-[11px] font-mono ${
            isDark ? 'border-zinc-800/90 text-zinc-500' : 'border-[#E5DDD5] text-[#7A746E]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <img
              src={isDark ? artemisMarkDarkUrl : artemisMarkUrl}
              alt=""
              aria-hidden="true"
              className="w-4 h-4 object-contain opacity-90"
            />
            <span>ArtemiStudio · Suite Técnica y Científica</span>
          </span>
          <span>ArtElectrics (/artelectrics/) · ArtPhysics (/artphysics/)</span>
        </footer>
      </div>
    </div>
  );
};
