import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Compass,
  FlaskConical,
  Home,
  LogOut,
  Monitor,
  Moon,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import artemisBadgeUrl from '../assets/brand/artemis-badge.webp';
import { ThemePreference, useCloudSync } from '../context/CloudSyncContext';
import { PALETTES, usePalette } from '../context/PaletteContext';
import { PHYSICS_PROBLEMS, THEORY_MODULES } from '../physics/curriculum';
import { PWAInstallButton } from './PWAInstallButton';

export type AppSection = 'home' | 'simulators' | 'theory' | 'problems' | 'lab';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
}

const NAV_ITEMS: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'simulators', label: 'Simuladores', icon: Compass },
  { id: 'theory', label: 'Teoría', icon: BookOpen },
  { id: 'problems', label: 'Problemas', icon: Calculator },
  { id: 'lab', label: 'Laboratorio', icon: FlaskConical },
];

export const TopNav: React.FC<TopNavProps> = ({ activeSection, onNavigate }) => {
  const {
    user,
    isDark,
    authLoading,
    authError,
    signInWithGoogle,
    signOut,
    themePreference,
    setThemePreference,
    completedTopics,
    exploredSimulators,
    problemAttempts,
    experiments,
  } = useCloudSync();

  const { palette, setPalette } = usePalette();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const solvedCount = PHYSICS_PROBLEMS.filter((p) => problemAttempts[p.id]?.solved).length;

  return (
    <>
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-14 md:h-[60px] bg-white/95 dark:bg-[#0A0A0C]/95 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Portal return + ArtPhysics brand with Ártemis logo */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <a
              href="/"
              title="Volver al portal ArtemiStudio"
              aria-label="Volver al portal ArtemiStudio"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:border-[var(--accent)] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <img
                src={artemisBadgeUrl}
                alt="Logo Ártemis"
                className="w-7 h-7 rounded-md object-contain shrink-0 shadow-xs"
              />
              <span>ArtPhysics</span>
            </button>
          </div>

          {/* Zone 2: Clean single-line navigation links with spring gliding underline */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="topNavUnderline"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[var(--accent)] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Account & Appearance) */}
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={user ? 'Cuenta y apariencia' : 'Iniciar sesión o apariencia'}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                user
                  ? 'bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]'
                  : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Perfil'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-3.5 h-3.5" />
              )}
              <span>{user ? (user.displayName?.split(' ')[0] || 'Perfil') : 'Entrar'}</span>
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 mt-2.5 w-72 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-xl p-4 z-50 space-y-4"
                >
                  {user ? (
                    <>
                      <div className="flex items-center gap-3">
                        {user.photoURL ? (
                          <img
                            src={user.photoURL}
                            alt={user.displayName || 'Perfil'}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center font-semibold text-sm">
                            {(user.displayName || 'E').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                            {user.displayName || 'Perfil'}
                          </div>
                          <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                            {user.email}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                          <div className="text-[10px] text-[#6E6E73] dark:text-[#A1A1A6]">Teoría</div>
                          <div className="mt-0.5 font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {completedTopics.length}/{THEORY_MODULES.length}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                          <div className="text-[10px] text-[#6E6E73] dark:text-[#A1A1A6]">Problemas</div>
                          <div className="mt-0.5 font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {solvedCount}/{PHYSICS_PROBLEMS.length}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                          <div className="text-[10px] text-[#6E6E73] dark:text-[#A1A1A6]">Simuladores</div>
                          <div className="mt-0.5 font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {exploredSimulators.length}/7
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                          <div className="text-[10px] text-[#6E6E73] dark:text-[#A1A1A6]">Laboratorio</div>
                          <div className="mt-0.5 font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {experiments.length}
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-snug">
                        Guarda tu progreso y análisis entre dispositivos.
                      </p>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => {
                          void signInWithGoogle();
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {authLoading ? 'Conectando...' : 'Continuar con Google'}
                      </button>
                      {authError && (
                        <p className="text-[11px] text-red-600 dark:text-red-400">{authError}</p>
                      )}
                    </div>
                  )}

                  {/* Theme Preference Selector */}
                  <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-3">
                    <div>
                      <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] mb-1.5">
                        Tema
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                        {(
                          [
                            ['auto', 'Auto', Monitor],
                            ['light', 'Claro', Sun],
                            ['dark', 'Oscuro', Moon],
                          ] as const
                        ).map(([mode, label, Icon]) => {
                          const active = themePreference === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => void setThemePreference(mode as ThemePreference)}
                              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                                  : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Curated Color Palette Switcher */}
                    <div>
                      <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] mb-1.5">
                        Paleta
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PALETTES.map((p) => {
                          const active = palette === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPalette(p.id)}
                              className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[#1D1D1F] dark:text-[#F5F5F7]'
                                  : 'border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: isDark ? p.swatchDark : p.swatchLight }}
                              />
                              <span className="truncate">{p.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <PWAInstallButton />

                  <a
                    href="/"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1C1C1E] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Portal ArtemiStudio
                  </a>

                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-red-600 dark:hover:text-red-400 hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Cerrar sesión
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0A0A0C]/95 border-t border-[#E5E5EA] dark:border-[#2C2C2E] grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--accent)]'
                  : 'text-[#6E6E73] dark:text-[#A1A1A6]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobileNavIndicator"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute top-0 left-3 right-3 h-[2px] bg-[var(--accent)] rounded-full"
                />
              )}
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
