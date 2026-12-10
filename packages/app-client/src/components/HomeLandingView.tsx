import React, { useRef } from 'react';
import {
  Zap,
  Sun,
  Moon,
  ArrowRight,
  CircuitBoard,
  Lightbulb,
  Calculator,
  ShieldCheck,
  Sparkles,
  Smartphone,
  FolderOpen,
} from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { showToast } from '../utils/toastBus';
import cardAutomationImg from '../assets/cards/card-automation.webp';
import cardLightingImg from '../assets/cards/card-lighting.webp';
import cardSizingImg from '../assets/cards/card-sizing.webp';

interface ToolCardSpec {
  id: 'automation' | 'lighting' | 'sizing';
  title: string;
  badge: string;
  cta: string;
  description: string;
  image: string;
  imageAlt: string;
  chips: string[];
  icon: React.ReactNode;
  accentBorder: string;
  badgeCls: string;
  ctaCls: string;
  delayMs: number;
  onOpen: () => void;
}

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

  const cards: ToolCardSpec[] = [
    {
      id: 'automation',
      title: 'Automatización y Tableros',
      badge: 'CAD + PLC',
      cta: 'Abrir Automatización',
      description:
        'Esquemas IEC 60617 multi-hoja, simulación PLC Ladder y Tablero 2D por marcas con planos IRAM.',
      image: cardAutomationImg,
      imageAlt: 'Ilustración 3D de tablero eléctrico industrial y trazos de automatización',
      chips: ['Esquema IEC', 'PLC Ladder', 'Tablero 2D'],
      icon: <CircuitBoard className="w-4 h-4" />,
      accentBorder: isDark
        ? 'hover:border-sky-400/70 hover:shadow-[0_20px_50px_-15px_rgba(56,189,248,0.28)]'
        : 'hover:border-sky-500/70 hover:shadow-[0_20px_45px_-15px_rgba(2,132,199,0.22)]',
      badgeCls: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
      ctaCls: isDark ? 'text-sky-400' : 'text-sky-600',
      delayMs: 90,
      onOpen: () => {
        setActiveModule('automation');
        setActiveTab('schematic');
      },
    },
    {
      id: 'lighting',
      title: 'Luminotecnia 3D',
      badge: 'FOTOMETRÍA 3D',
      cta: 'Abrir Luminotecnia',
      description:
        'Recintos 3D en planta libre con obstáculos, luz natural, ubicación manual u optimizada y planos IRAM 2010.',
      image: cardLightingImg,
      imageAlt: 'Maqueta 3D arquitectónica con luminarias LED, obstáculos y mapa isolux',
      chips: ['Recintos 3D', 'Plano IRAM 2010', 'Cálculo AEA'],
      icon: <Lightbulb className="w-4 h-4" />,
      accentBorder: isDark
        ? 'hover:border-amber-400/70 hover:shadow-[0_20px_50px_-15px_rgba(251,191,36,0.26)]'
        : 'hover:border-amber-500/70 hover:shadow-[0_20px_45px_-15px_rgba(217,119,6,0.2)]',
      badgeCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      ctaCls: isDark ? 'text-amber-400' : 'text-amber-600',
      delayMs: 180,
      onOpen: () => {
        setActiveModule('lighting');
        setLightingTab('studio3d');
      },
    },
    {
      id: 'sizing',
      title: 'Cálculo Eléctrico AEA',
      badge: 'IRAM / AEA 90364',
      cta: 'Abrir Calculadora',
      description:
        'Selección normativa de conductores IRAM NM 247-3, caída de tensión ΔV%, cortocircuito Ik, soportabilidad I²t y protecciones.',
      image: cardSizingImg,
      imageAlt: 'Render 3D de conductores de cobre trenzados, interruptor DIN y curvas eléctricas',
      chips: ['IRAM NM 247-3', 'ΔV% e Ik', 'Protecciones PIA/QM'],
      icon: <Calculator className="w-4 h-4" />,
      accentBorder: isDark
        ? 'hover:border-emerald-400/70 hover:shadow-[0_20px_50px_-15px_rgba(52,211,153,0.26)]'
        : 'hover:border-emerald-500/70 hover:shadow-[0_20px_45px_-15px_rgba(5,150,105,0.2)]',
      badgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
      ctaCls: isDark ? 'text-emerald-400' : 'text-emerald-600',
      delayMs: 270,
      onOpen: () => {
        setActiveModule('sizing');
      },
    },
  ];

  return (
    <div
      className={`relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden select-none ${
        isDark ? 'bg-[#070b14] text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Fondo técnico minimalista y resplandores ambientales animados */}
      <div className="pointer-events-none fixed inset-0 home-grid-bg opacity-60" aria-hidden="true" />
      <div
        className={`pointer-events-none fixed -top-32 left-1/4 w-96 h-96 rounded-full blur-3xl animate-ambient ${
          isDark ? 'bg-sky-500/15' : 'bg-sky-400/20'
        }`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none fixed -bottom-32 right-1/4 w-[26rem] h-[26rem] rounded-full blur-3xl animate-ambient ${
          isDark ? 'bg-amber-500/10' : 'bg-amber-400/15'
        }`}
        style={{ animationDelay: '3.2s' }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 min-h-full flex flex-col justify-between gap-8">
        {/* Header flotante minimalista */}
        <header className="flex items-center justify-between gap-3 animate-fade-up">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-amber-500 p-[1px] shadow-lg shadow-sky-500/15">
              <div
                className={`w-full h-full rounded-[11px] flex items-center justify-center ${
                  isDark ? 'bg-slate-950' : 'bg-white'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base tracking-tight leading-none">
                ElectroCAD Studio
              </div>
              <div className={`text-[10.5px] font-mono tracking-wider mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                IEC · IRAM · AEA
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".cadproj,.json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                try {
                  importProjectJson(await f.text(), { restoreModule: true });
                  showToast(`Proyecto cargado: ${f.name}`, 'success');
                } catch {
                  showToast('Archivo .cadproj inválido', 'error');
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold backdrop-blur-md transition ${
                isDark
                  ? 'bg-slate-900/75 border-slate-700/80 text-slate-200 hover:bg-slate-800'
                  : 'bg-white/85 border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Abrir .cadproj</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold backdrop-blur-md transition ${
                isDark
                  ? 'bg-slate-900/75 border-slate-700/80 text-slate-200 hover:bg-slate-800'
                  : 'bg-white/85 border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'
              }`}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
              <span>{isDark ? 'Claro' : 'Oscuro'}</span>
            </button>
          </div>
        </header>

        {/* Hero + Tarjetas de Herramientas */}
        <section className="space-y-8 sm:space-y-10 my-auto">
          <div className="text-center max-w-2xl mx-auto space-y-3 animate-fade-up" style={{ animationDelay: '40ms' }}>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold tracking-wide backdrop-blur-sm ${
                isDark
                  ? 'bg-slate-900/70 border-slate-700/80 text-sky-300'
                  : 'bg-white/90 border-slate-200 text-sky-700 shadow-sm'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-400" /> Suite de Ingeniería Eléctrica
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-[1.12]">
              Diseño eléctrico,{' '}
              <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-400 bg-clip-text text-transparent">
                luminotecnia 3D
              </span>{' '}
              y tableros en un entorno limpio
            </h1>

            <p className={`text-sm sm:text-base leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Elige el módulo de trabajo. Cada entorno está diseñado para operar de forma independiente con cálculo normativo integrado.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={card.onOpen}
                style={{ animationDelay: `${card.delayMs}ms` }}
                className={`animate-fade-up group relative flex flex-col text-left rounded-2xl border overflow-hidden transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isDark
                    ? 'bg-slate-900/75 border-slate-800/90 backdrop-blur-md'
                    : 'bg-white border-slate-200 shadow-sm'
                } ${card.accentBorder}`}
              >
                {/* Contenedor visual 16:10 con zoom y destello diagonal */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                  <img
                    src={card.image}
                    alt={card.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
                      isDark
                        ? 'from-slate-900 via-slate-900/20 to-transparent'
                        : 'from-slate-950/75 via-transparent to-transparent'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="card-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100"
                  />
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider backdrop-blur-md ${card.badgeCls}`}
                  >
                    {card.icon}
                    {card.badge}
                  </span>
                </div>

                {/* Cuerpo textual minimalista */}
                <div className="flex flex-col flex-1 justify-between p-4 sm:p-5 gap-4">
                  <div className="space-y-2">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {card.title}
                    </h2>
                    <p className={`text-xs sm:text-[13px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {card.description}
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {card.chips.map((chip) => (
                        <span
                          key={chip}
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium border ${
                            isDark
                              ? 'bg-slate-800/80 border-slate-700/80 text-slate-300'
                              : 'bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          {chip}
                        </span>
                      ))}
                    </div>

                    <div
                      className={`pt-2.5 border-t flex items-center justify-between text-xs font-bold ${
                        isDark ? 'border-slate-800' : 'border-slate-100'
                      } ${card.ctaCls}`}
                    >
                      <span>{card.cta}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {savedProjects.length > 0 && (
            <div className={`flex flex-wrap items-center justify-center gap-2 pt-2 text-xs`}>
              <span className={isDark ? 'text-slate-400 font-semibold' : 'text-slate-600 font-semibold'}>
                Proyectos guardados:
              </span>
              {savedProjects.slice(0, 4).map((prj) => (
                <button
                  key={prj.id}
                  type="button"
                  onClick={() => {
                    loadProjectFromLibrary(prj.id);
                    showToast(`Proyecto cargado: ${prj.name}`, 'info');
                  }}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 transition ${
                    isDark
                      ? 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-sky-500/70'
                      : 'bg-white border-slate-300 text-slate-800 hover:border-sky-500'
                  }`}
                >
                  <FolderOpen className="w-3 h-3 text-amber-400" />
                  <span>{prj.name}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Pie minimalista */}
        <footer
          className={`flex flex-wrap items-center justify-center sm:justify-between gap-3 pt-4 border-t text-[11px] animate-fade-up ${
            isDark ? 'border-slate-800/80 text-slate-500' : 'border-slate-200 text-slate-500'
          }`}
          style={{ animationDelay: '340ms' }}
        >
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Normativa IEC 60617 / IRAM / AEA 90364
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Simulación y Fotometría en Tiempo Real
          </span>
          <span className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-sky-400" /> Web Responsiva Desktop y Móvil
          </span>
        </footer>
      </div>
    </div>
  );
};
