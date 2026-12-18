import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Aperture,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  LineChart,
  Magnet,
  Maximize2,
  Minimize2,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  TrendingUp,
  Waves,
} from 'lucide-react';
import { useCloudSync } from '../../context/CloudSyncContext';
import { usePalette } from '../../context/PaletteContext';
import type { SimulatorId } from '../../physics/curriculum';
import type {
  LorentzParams,
  OpticsParams,
  OrbitParams,
  PendulumParams,
  ProjectileParams,
  ThermoParams,
  WaveParams,
} from '../../physics/kinematics';
import type { UnitSystem } from '../../physics/units';
import { LiveOscilloscope, ScopeData } from './LiveOscilloscope';
import { CameraPreset, LiveTelemetry, PhysicsViewport3D } from './PhysicsViewport3D';

export interface SharedSimPayload {
  simType: SimulatorId;
  params: Record<string, number>;
}

interface SimulatorsViewProps {
  activeSim: SimulatorId;
  onSelectSim: (sim: SimulatorId) => void;
  unitSystem: UnitSystem;
  onToggleUnitSystem: () => void;
  sharedPayload?: SharedSimPayload | null;
}

const DEFAULT_PROJECTILE: ProjectileParams = {
  v0: 22,
  angleDeg: 45,
  gravity: 9.81,
  initialHeight: 1.5,
  dragCoeff: 0,
};

const DEFAULT_PENDULUM: PendulumParams = {
  length: 2.0,
  initialAngleDeg: 42,
  gravity: 9.81,
  damping: 0.04,
  mass: 1.5,
};

const DEFAULT_ORBIT: OrbitParams = {
  mu: 400,
  initialRadius: 10,
  initialSpeed: 6.32,
  inclinationDeg: 14,
};

const DEFAULT_LORENTZ: LorentzParams = {
  chargeOverMass: 1.6,
  magneticFieldB: 1.4,
  electricFieldE: 0,
  vPerp: 5.5,
  vParallel: 1.1,
};

const DEFAULT_WAVES: WaveParams = {
  modeN: 2,
  modeM: 3,
  amplitude: 1.25,
  frequency: 0.75,
  interference: 0,
};

const DEFAULT_THERMO: ThermoParams = {
  volumeL: 4.0,
  temperatureK: 340,
  moles: 1.5,
  processMode: 0,
};

const DEFAULT_OPTICS: OpticsParams = {
  objectDist: 24,
  focalLength: 10,
  objectHeight: 3.5,
  lensIndex: 1.52,
};

export const SimulatorsView: React.FC<SimulatorsViewProps> = ({
  activeSim,
  onSelectSim,
  unitSystem,
  onToggleUnitSystem,
  sharedPayload,
}) => {
  const {
    isDark,
    user,
    simPresets,
    saveSimPreset,
    deleteSimPreset,
    markSimulatorExplored,
    createSharedSnapshot,
  } = useCloudSync();
  const { paletteMeta } = usePalette();

  const sectionRef = useRef<HTMLElement | null>(null);

  const [playing, setPlaying] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [cameraSignal, setCameraSignal] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [showScope, setShowScope] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [presetTitle, setPresetTitle] = useState('');
  const [presetFeedback, setPresetFeedback] = useState<string | null>(null);

  const [projectileParams, setProjectileParams] = useState<ProjectileParams>(DEFAULT_PROJECTILE);
  const [pendulumParams, setPendulumParams] = useState<PendulumParams>(DEFAULT_PENDULUM);
  const [orbitParams, setOrbitParams] = useState<OrbitParams>(DEFAULT_ORBIT);
  const [lorentzParams, setLorentzParams] = useState<LorentzParams>(DEFAULT_LORENTZ);
  const [waveParams, setWaveParams] = useState<WaveParams>(DEFAULT_WAVES);
  const [thermoParams, setThermoParams] = useState<ThermoParams>(DEFAULT_THERMO);
  const [opticsParams, setOpticsParams] = useState<OpticsParams>(DEFAULT_OPTICS);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    primaryLabel: 'Tiro Parabólico 3D',
    items: [
      { label: 't', value: '0.00', unit: 's' },
      { label: 'x', value: '0.0', unit: 'm' },
      { label: 'y', value: '1.5', unit: 'm' },
      { label: '|v|', value: '22.0', unit: 'm/s' },
    ],
  });

  const [scopeData, setScopeData] = useState<ScopeData>({
    title: 'Osciloscopio',
    xLabel: 't',
    yLabel: 'y',
    series: [],
  });

  useEffect(() => {
    void markSimulatorExplored(activeSim);
  }, [activeSim, markSimulatorExplored]);

  // Apply shared read-only snapshot parameters if opened via ?share=
  useEffect(() => {
    if (!sharedPayload) return;
    const { simType, params } = sharedPayload;
    if (simType === 'projectile') {
      setProjectileParams({
        v0: params.v0 ?? DEFAULT_PROJECTILE.v0,
        angleDeg: params.angleDeg ?? DEFAULT_PROJECTILE.angleDeg,
        gravity: params.gravity ?? DEFAULT_PROJECTILE.gravity,
        initialHeight: params.initialHeight ?? DEFAULT_PROJECTILE.initialHeight,
        dragCoeff: params.dragCoeff ?? 0,
      });
    } else if (simType === 'pendulum') {
      setPendulumParams({
        length: params.length ?? DEFAULT_PENDULUM.length,
        initialAngleDeg: params.initialAngleDeg ?? DEFAULT_PENDULUM.initialAngleDeg,
        gravity: params.gravity ?? DEFAULT_PENDULUM.gravity,
        damping: params.damping ?? DEFAULT_PENDULUM.damping,
        mass: params.mass ?? DEFAULT_PENDULUM.mass,
      });
    } else if (simType === 'orbit') {
      setOrbitParams({
        mu: params.mu ?? DEFAULT_ORBIT.mu,
        initialRadius: params.initialRadius ?? DEFAULT_ORBIT.initialRadius,
        initialSpeed: params.initialSpeed ?? DEFAULT_ORBIT.initialSpeed,
        inclinationDeg: params.inclinationDeg ?? DEFAULT_ORBIT.inclinationDeg,
      });
    } else if (simType === 'lorentz') {
      setLorentzParams({
        chargeOverMass: params.chargeOverMass ?? DEFAULT_LORENTZ.chargeOverMass,
        magneticFieldB: params.magneticFieldB ?? DEFAULT_LORENTZ.magneticFieldB,
        electricFieldE: params.electricFieldE ?? DEFAULT_LORENTZ.electricFieldE,
        vPerp: params.vPerp ?? DEFAULT_LORENTZ.vPerp,
        vParallel: params.vParallel ?? DEFAULT_LORENTZ.vParallel,
      });
    } else if (simType === 'waves') {
      setWaveParams({
        modeN: params.modeN ?? DEFAULT_WAVES.modeN,
        modeM: params.modeM ?? DEFAULT_WAVES.modeM,
        amplitude: params.amplitude ?? DEFAULT_WAVES.amplitude,
        frequency: params.frequency ?? DEFAULT_WAVES.frequency,
        interference: params.interference ?? DEFAULT_WAVES.interference,
      });
    } else if (simType === 'thermo') {
      setThermoParams({
        volumeL: params.volumeL ?? DEFAULT_THERMO.volumeL,
        temperatureK: params.temperatureK ?? DEFAULT_THERMO.temperatureK,
        moles: params.moles ?? DEFAULT_THERMO.moles,
        processMode: params.processMode ?? DEFAULT_THERMO.processMode,
      });
    } else if (simType === 'optics') {
      setOpticsParams({
        objectDist: params.objectDist ?? DEFAULT_OPTICS.objectDist,
        focalLength: params.focalLength ?? DEFAULT_OPTICS.focalLength,
        objectHeight: params.objectHeight ?? DEFAULT_OPTICS.objectHeight,
        lensIndex: params.lensIndex ?? DEFAULT_OPTICS.lensIndex,
      });
    }
    setResetSignal((n) => n + 1);
  }, [sharedPayload]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleReset = useCallback(() => {
    setResetSignal((n) => n + 1);
  }, []);

  const handleCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraSignal((n) => n + 1);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && sectionRef.current?.requestFullscreen) {
        await sectionRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded preview iframes
    }
  };

  const getCurrentParams = (): Record<string, number> => {
    if (activeSim === 'projectile') {
      return {
        v0: projectileParams.v0,
        angleDeg: projectileParams.angleDeg,
        gravity: projectileParams.gravity,
        initialHeight: projectileParams.initialHeight,
        dragCoeff: projectileParams.dragCoeff ?? 0,
      };
    }
    if (activeSim === 'pendulum') return { ...pendulumParams };
    if (activeSim === 'orbit') return { ...orbitParams };
    if (activeSim === 'lorentz') return { ...lorentzParams };
    if (activeSim === 'waves') return { ...waveParams };
    if (activeSim === 'thermo') return { ...thermoParams };
    return { ...opticsParams };
  };

  const getDefaultTitle = (): string => {
    if (activeSim === 'projectile') {
      return `Tiro ${projectileParams.v0} m/s · ${projectileParams.angleDeg}°`;
    }
    if (activeSim === 'pendulum') return `Péndulo L=${pendulumParams.length} m`;
    if (activeSim === 'orbit') return `Órbita v=${orbitParams.initialSpeed} u/s`;
    if (activeSim === 'lorentz') return `Lorentz B=${lorentzParams.magneticFieldB} T`;
    if (activeSim === 'waves') {
      return waveParams.interference >= 0.5
        ? 'Interferencia 2 Fuentes'
        : `Ondas Modo (${waveParams.modeN}, ${waveParams.modeM})`;
    }
    if (activeSim === 'thermo') {
      return `Gas V=${thermoParams.volumeL} L · T=${thermoParams.temperatureK} K`;
    }
    return `Lente f=${opticsParams.focalLength} cm · s=${opticsParams.objectDist} cm`;
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveSimPreset({
      title: presetTitle.trim() || getDefaultTitle(),
      simType: activeSim,
      params: getCurrentParams(),
    });
    if (ok) {
      setPresetTitle('');
      setPresetFeedback('Guardado.');
      window.setTimeout(() => setPresetFeedback(null), 2400);
    }
  };

  const handleShareSnapshot = async () => {
    const shareId = await createSharedSnapshot({
      kind: 'simulator',
      title: getDefaultTitle(),
      payload: { simType: activeSim, params: getCurrentParams() },
    });
    if (!shareId) {
      setShareNote('Inicia sesión para compartir.');
      window.setTimeout(() => setShareNote(null), 3000);
      return;
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback in non-HTTPS contexts
    }
    setShareCopied(true);
    setShareNote('Enlace copiado.');
    window.setTimeout(() => {
      setShareCopied(false);
      setShareNote(null);
    }, 2800);
  };

  const applyPreset = (simType: SimulatorId, params: Record<string, number>) => {
    onSelectSim(simType);
    if (simType === 'projectile') {
      setProjectileParams({
        v0: params.v0 ?? DEFAULT_PROJECTILE.v0,
        angleDeg: params.angleDeg ?? DEFAULT_PROJECTILE.angleDeg,
        gravity: params.gravity ?? DEFAULT_PROJECTILE.gravity,
        initialHeight: params.initialHeight ?? DEFAULT_PROJECTILE.initialHeight,
        dragCoeff: params.dragCoeff ?? 0,
      });
    } else if (simType === 'pendulum') {
      setPendulumParams({
        length: params.length ?? DEFAULT_PENDULUM.length,
        initialAngleDeg: params.initialAngleDeg ?? DEFAULT_PENDULUM.initialAngleDeg,
        gravity: params.gravity ?? DEFAULT_PENDULUM.gravity,
        damping: params.damping ?? DEFAULT_PENDULUM.damping,
        mass: params.mass ?? DEFAULT_PENDULUM.mass,
      });
    } else if (simType === 'orbit') {
      setOrbitParams({
        mu: params.mu ?? DEFAULT_ORBIT.mu,
        initialRadius: params.initialRadius ?? DEFAULT_ORBIT.initialRadius,
        initialSpeed: params.initialSpeed ?? DEFAULT_ORBIT.initialSpeed,
        inclinationDeg: params.inclinationDeg ?? DEFAULT_ORBIT.inclinationDeg,
      });
    } else if (simType === 'lorentz') {
      setLorentzParams({
        chargeOverMass: params.chargeOverMass ?? DEFAULT_LORENTZ.chargeOverMass,
        magneticFieldB: params.magneticFieldB ?? DEFAULT_LORENTZ.magneticFieldB,
        electricFieldE: params.electricFieldE ?? DEFAULT_LORENTZ.electricFieldE,
        vPerp: params.vPerp ?? DEFAULT_LORENTZ.vPerp,
        vParallel: params.vParallel ?? DEFAULT_LORENTZ.vParallel,
      });
    } else if (simType === 'waves') {
      setWaveParams({
        modeN: params.modeN ?? DEFAULT_WAVES.modeN,
        modeM: params.modeM ?? DEFAULT_WAVES.modeM,
        amplitude: params.amplitude ?? DEFAULT_WAVES.amplitude,
        frequency: params.frequency ?? DEFAULT_WAVES.frequency,
        interference: params.interference ?? DEFAULT_WAVES.interference,
      });
    } else if (simType === 'thermo') {
      setThermoParams({
        volumeL: params.volumeL ?? DEFAULT_THERMO.volumeL,
        temperatureK: params.temperatureK ?? DEFAULT_THERMO.temperatureK,
        moles: params.moles ?? DEFAULT_THERMO.moles,
        processMode: params.processMode ?? DEFAULT_THERMO.processMode,
      });
    } else {
      setOpticsParams({
        objectDist: params.objectDist ?? DEFAULT_OPTICS.objectDist,
        focalLength: params.focalLength ?? DEFAULT_OPTICS.focalLength,
        objectHeight: params.objectHeight ?? DEFAULT_OPTICS.objectHeight,
        lensIndex: params.lensIndex ?? DEFAULT_OPTICS.lensIndex,
      });
    }
    setResetSignal((n) => n + 1);
    setShowPresets(false);
  };

  const filteredPresets = simPresets.filter((p) => p.simType === activeSim);

  const tabs: { id: SimulatorId; label: string; icon: React.ReactNode }[] = [
    { id: 'projectile', label: 'Parabólico', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'pendulum', label: 'Péndulo', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'orbit', label: 'Órbita', icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'lorentz', label: 'Lorentz', icon: <Magnet className="w-3.5 h-3.5" /> },
    { id: 'waves', label: 'Ondas', icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 'thermo', label: 'Termo', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'optics', label: 'Óptica', icon: <Aperture className="w-3.5 h-3.5" /> },
  ];

  const accentHex = isDark ? paletteMeta.hex3DDark : paletteMeta.hex3DLight;
  const accentCss = isDark ? paletteMeta.swatchDark : paletteMeta.swatchLight;

  return (
    <section
      ref={sectionRef}
      aria-label="Simuladores 3D"
      className="relative w-full h-[calc(100dvh-3.5rem)] md:h-[calc(100dvh-3.75rem)] overflow-hidden bg-[#EDF1F6] dark:bg-[#0B0D12]"
    >
      {/* Full-viewport 3D Canvas */}
      <PhysicsViewport3D
        simType={activeSim}
        isDark={isDark}
        accentHex={accentHex}
        accentCss={accentCss}
        playing={playing}
        resetSignal={resetSignal}
        cameraPreset={cameraPreset}
        cameraSignal={cameraSignal}
        unitSystem={unitSystem}
        projectileParams={projectileParams}
        pendulumParams={pendulumParams}
        orbitParams={orbitParams}
        lorentzParams={lorentzParams}
        waveParams={waveParams}
        thermoParams={thermoParams}
        opticsParams={opticsParams}
        onTelemetry={setTelemetry}
        onScopeData={showScope ? setScopeData : undefined}
      />

      {/* Minimal Top Overlay: Scene Switcher + Telemetry (left) & Compact Actions (right) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex flex-col items-start gap-2 max-w-full">
          {/* Segmented 7-Simulator Selector with Spring Gliding Indicator */}
          <div
            role="tablist"
            aria-label="Seleccionar simulador"
            className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-white/95 dark:bg-[#141416]/95 border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-sm overflow-x-auto max-w-full"
          >
            {tabs.map((tab) => {
              const isSelected = activeSim === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSim(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-[var(--accent-fg)]'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="simActivePill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.icon}
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Crisp Tabular Telemetry Strip */}
          <div
            aria-label="Telemetría"
            className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2 rounded-xl bg-white/92 dark:bg-[#141416]/92 border border-[#E5E5EA] dark:border-[#2C2C2E] text-xs"
          >
            {telemetry.items.map((item) => (
              <div key={item.label} className="flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6] font-medium">{item.label}</span>
                <span className="font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {item.value}
                </span>
                {item.unit && (
                  <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">{item.unit}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Compact Action Strip + Optional Live Oscilloscope */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleUnitSystem}
              aria-label={`Sistema de unidades: ${unitSystem}`}
              className="px-2.5 py-2 rounded-xl text-xs font-mono-tabular font-semibold bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {unitSystem}
            </button>

            <button
              type="button"
              onClick={() => setShowScope((v) => !v)}
              aria-pressed={showScope}
              aria-label="Gráfica"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showScope
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                  : 'bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gráfica</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareSnapshot()}
              aria-label="Compartir"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {shareCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              <span className="hidden sm:inline">Compartir</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="inline-flex items-center justify-center p-2 rounded-xl bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPresets((v) => !v)}
                aria-expanded={showPresets}
                aria-label="Presets"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/95 dark:bg-[#141416]/95 text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Presets</span>
                {filteredPresets.length > 0 && (
                  <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                    · {filteredPresets.length}
                  </span>
                )}
              </button>

              {showPresets && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-xl p-4 z-30">
                  <form onSubmit={handleSavePreset} className="flex gap-2">
                    <input
                      type="text"
                      value={presetTitle}
                      onChange={(e) => setPresetTitle(e.target.value)}
                      maxLength={80}
                      placeholder="Nombre del preset..."
                      aria-label="Nombre del preset"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Guardar
                    </button>
                  </form>
                  {presetFeedback && (
                    <p className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                      {presetFeedback}
                    </p>
                  )}
                  {!user && (
                    <p className="mt-2 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                      Inicia sesión para guardar presets.
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C2E] space-y-1.5 max-h-44 overflow-y-auto">
                    {filteredPresets.length === 0 ? (
                      <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                        Sin presets guardados.
                      </p>
                    ) : (
                      filteredPresets.map((preset) => (
                        <div
                          key={preset.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E]"
                        >
                          <button
                            type="button"
                            onClick={() => applyPreset(preset.simType, preset.params)}
                            className="text-left text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate flex-1 cursor-pointer"
                          >
                            {preset.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteSimPreset(preset.id)}
                            aria-label={`Eliminar preset ${preset.title}`}
                            className="p-1 text-[#6E6E73] hover:text-red-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {shareNote && (
            <div className="px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#141416]/95 border border-[#E5E5EA] dark:border-[#2C2C2E] text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-sm">
              {shareNote}
            </div>
          )}

          {showScope && <LiveOscilloscope data={scopeData} />}
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, solid rgba) */}
      <div
        className="pointer-events-none fixed md:absolute bottom-[68px] md:bottom-5 left-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
        style={{
          width: 'min(1080px, 95vw)',
          transform: dockCollapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
        }}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Mostrar controles 3D' : 'Ocultar controles 3D'}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl bg-white/95 dark:bg-[#141416]/95 border border-b-0 border-[#E5E5EA] dark:border-[#2C2C2E] text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Controles
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Ocultar
            </>
          )}
        </button>

        <div className="pointer-events-auto w-full rounded-2xl bg-white/95 dark:bg-[#141416]/95 border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-lg px-4 py-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Playback & Camera Controls */}
            <div className="flex items-center justify-between lg:justify-start gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pausar simulación' : 'Reproducir simulación'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reiniciar simulación"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E]">
                {(
                  [
                    ['perspective', '3D'],
                    ['side', 'Lateral'],
                    ['top', 'Cenital'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCamera(key)}
                    aria-label={`Vista de cámara ${label}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      cameraPreset === key
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                        : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                    }`}
                  >
                    {key === 'perspective' && <Eye className="w-3 h-3" />}
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Parameter Sliders */}
            <div
              className={`flex-1 grid gap-x-4 gap-y-2.5 ${
                activeSim === 'projectile'
                  ? 'grid-cols-2 sm:grid-cols-5'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {activeSim === 'projectile' && (
                <>
                  <SliderField
                    id="sim-v0"
                    label="v₀"
                    value={projectileParams.v0}
                    min={8}
                    max={40}
                    step={0.5}
                    unit="m/s"
                    onChange={(v0) => {
                      setProjectileParams((p) => ({ ...p, v0 }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="sim-angle"
                    label="Ángulo θ"
                    value={projectileParams.angleDeg}
                    min={5}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={(angleDeg) => {
                      setProjectileParams((p) => ({ ...p, angleDeg }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="sim-h0"
                    label="Altura y₀"
                    value={projectileParams.initialHeight}
                    min={0}
                    max={12}
                    step={0.5}
                    unit="m"
                    onChange={(initialHeight) => {
                      setProjectileParams((p) => ({ ...p, initialHeight }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="sim-g"
                    label="Gravedad"
                    value={projectileParams.gravity}
                    min={1.6}
                    max={20}
                    step={0.1}
                    unit="m/s²"
                    onChange={(gravity) => {
                      setProjectileParams((p) => ({ ...p, gravity }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="sim-drag"
                    label="Arrastre k"
                    value={projectileParams.dragCoeff ?? 0}
                    min={0}
                    max={0.08}
                    step={0.005}
                    unit="1/m"
                    onChange={(dragCoeff) => {
                      setProjectileParams((p) => ({ ...p, dragCoeff }));
                      handleReset();
                    }}
                  />
                </>
              )}

              {activeSim === 'pendulum' && (
                <>
                  <SliderField
                    id="pend-len"
                    label="Longitud L"
                    value={pendulumParams.length}
                    min={0.6}
                    max={3.0}
                    step={0.1}
                    unit="m"
                    onChange={(length) => setPendulumParams((p) => ({ ...p, length }))}
                  />
                  <SliderField
                    id="pend-ang"
                    label="Ángulo θ₀"
                    value={pendulumParams.initialAngleDeg}
                    min={5}
                    max={80}
                    step={1}
                    unit="°"
                    onChange={(initialAngleDeg) => {
                      setPendulumParams((p) => ({ ...p, initialAngleDeg }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="pend-damp"
                    label="Fricción b"
                    value={pendulumParams.damping}
                    min={0}
                    max={0.4}
                    step={0.01}
                    unit="1/s"
                    onChange={(damping) => setPendulumParams((p) => ({ ...p, damping }))}
                  />
                  <SliderField
                    id="pend-g"
                    label="Gravedad g"
                    value={pendulumParams.gravity}
                    min={1.6}
                    max={20}
                    step={0.1}
                    unit="m/s²"
                    onChange={(gravity) => setPendulumParams((p) => ({ ...p, gravity }))}
                  />
                </>
              )}

              {activeSim === 'orbit' && (
                <>
                  <SliderField
                    id="orb-v0"
                    label="Rapidez v₀"
                    value={orbitParams.initialSpeed}
                    min={3.5}
                    max={9.5}
                    step={0.05}
                    unit="u/s"
                    onChange={(initialSpeed) => {
                      setOrbitParams((p) => ({ ...p, initialSpeed }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="orb-r0"
                    label="Radio r₀"
                    value={orbitParams.initialRadius}
                    min={6}
                    max={15}
                    step={0.5}
                    unit="u"
                    onChange={(initialRadius) => {
                      setOrbitParams((p) => ({ ...p, initialRadius }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="orb-mu"
                    label="Masa μ (GM)"
                    value={orbitParams.mu}
                    min={180}
                    max={700}
                    step={10}
                    unit=""
                    onChange={(mu) => {
                      setOrbitParams((p) => ({ ...p, mu }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="orb-inc"
                    label="Inclinación"
                    value={orbitParams.inclinationDeg}
                    min={0}
                    max={60}
                    step={1}
                    unit="°"
                    onChange={(inclinationDeg) => {
                      setOrbitParams((p) => ({ ...p, inclinationDeg }));
                      handleReset();
                    }}
                  />
                </>
              )}

              {activeSim === 'lorentz' && (
                <>
                  <SliderField
                    id="lor-qm"
                    label="Carga q/m"
                    value={lorentzParams.chargeOverMass}
                    min={0.5}
                    max={3.5}
                    step={0.1}
                    unit="C/kg"
                    onChange={(chargeOverMass) => {
                      setLorentzParams((p) => ({ ...p, chargeOverMass }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="lor-b"
                    label="Campo B"
                    value={lorentzParams.magneticFieldB}
                    min={0.4}
                    max={3.0}
                    step={0.1}
                    unit="T"
                    onChange={(magneticFieldB) => {
                      setLorentzParams((p) => ({ ...p, magneticFieldB }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="lor-e"
                    label="Campo E"
                    value={lorentzParams.electricFieldE}
                    min={-2.5}
                    max={2.5}
                    step={0.25}
                    unit="V/m"
                    onChange={(electricFieldE) => {
                      setLorentzParams((p) => ({ ...p, electricFieldE }));
                      handleReset();
                    }}
                  />
                  <SliderField
                    id="lor-v"
                    label="Rapidez v⊥"
                    value={lorentzParams.vPerp}
                    min={2}
                    max={10}
                    step={0.5}
                    unit="m/s"
                    onChange={(vPerp) => {
                      setLorentzParams((p) => ({ ...p, vPerp }));
                      handleReset();
                    }}
                  />
                </>
              )}

              {activeSim === 'waves' && (
                <>
                  <SliderField
                    id="wave-n"
                    label={waveParams.interference >= 0.5 ? 'Número k' : 'Modo n'}
                    value={waveParams.modeN}
                    min={1}
                    max={5}
                    step={1}
                    unit=""
                    onChange={(modeN) => setWaveParams((p) => ({ ...p, modeN }))}
                  />
                  <SliderField
                    id="wave-m"
                    label="Modo m"
                    value={waveParams.modeM}
                    min={1}
                    max={5}
                    step={1}
                    unit=""
                    onChange={(modeM) => setWaveParams((p) => ({ ...p, modeM }))}
                  />
                  <SliderField
                    id="wave-f"
                    label="Frec. f"
                    value={waveParams.frequency}
                    min={0.25}
                    max={2.0}
                    step={0.05}
                    unit="Hz"
                    onChange={(frequency) => setWaveParams((p) => ({ ...p, frequency }))}
                  />
                  <div className="flex flex-col justify-between gap-1 min-w-0">
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] font-medium">
                      Régimen
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E]">
                      <button
                        type="button"
                        onClick={() => setWaveParams((p) => ({ ...p, interference: 0 }))}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          waveParams.interference < 0.5
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        Membrana
                      </button>
                      <button
                        type="button"
                        onClick={() => setWaveParams((p) => ({ ...p, interference: 1 }))}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          waveParams.interference >= 0.5
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        2 Fuentes
                      </button>
                    </div>
                  </div>
                </>
              )}

              {activeSim === 'thermo' && (
                <>
                  <SliderField
                    id="thermo-v"
                    label="Volumen V"
                    value={thermoParams.volumeL}
                    min={1.0}
                    max={8.0}
                    step={0.1}
                    unit="L"
                    onChange={(volumeL) => setThermoParams((p) => ({ ...p, volumeL }))}
                  />
                  <SliderField
                    id="thermo-t"
                    label="Temp. base T₀"
                    value={thermoParams.temperatureK}
                    min={200}
                    max={800}
                    step={10}
                    unit="K"
                    onChange={(temperatureK) => setThermoParams((p) => ({ ...p, temperatureK }))}
                  />
                  <SliderField
                    id="thermo-n"
                    label="Moles n"
                    value={thermoParams.moles}
                    min={0.5}
                    max={3.0}
                    step={0.1}
                    unit="mol"
                    onChange={(moles) => setThermoParams((p) => ({ ...p, moles }))}
                  />
                  <div className="flex flex-col justify-between gap-1 min-w-0">
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] font-medium">
                      Proceso
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E]">
                      <button
                        type="button"
                        onClick={() => setThermoParams((p) => ({ ...p, processMode: 0 }))}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          thermoParams.processMode < 0.5
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        Isotérmico
                      </button>
                      <button
                        type="button"
                        onClick={() => setThermoParams((p) => ({ ...p, processMode: 1 }))}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          thermoParams.processMode >= 0.5
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        Adiabático
                      </button>
                    </div>
                  </div>
                </>
              )}

              {activeSim === 'optics' && (
                <>
                  <SliderField
                    id="opt-s"
                    label="Objeto s"
                    value={opticsParams.objectDist}
                    min={6}
                    max={40}
                    step={0.5}
                    unit="cm"
                    onChange={(objectDist) => setOpticsParams((p) => ({ ...p, objectDist }))}
                  />
                  <SliderField
                    id="opt-f"
                    label="Foco f"
                    value={opticsParams.focalLength}
                    min={-24}
                    max={24}
                    step={0.5}
                    unit="cm"
                    onChange={(focalLength) => setOpticsParams((p) => ({ ...p, focalLength }))}
                  />
                  <SliderField
                    id="opt-h"
                    label="Altura h₀"
                    value={opticsParams.objectHeight}
                    min={1.5}
                    max={5.5}
                    step={0.1}
                    unit="cm"
                    onChange={(objectHeight) => setOpticsParams((p) => ({ ...p, objectHeight }))}
                  />
                  <SliderField
                    id="opt-n"
                    label="Índice n"
                    value={opticsParams.lensIndex}
                    min={1.3}
                    max={1.9}
                    step={0.02}
                    unit=""
                    onChange={(lensIndex) => setOpticsParams((p) => ({ ...p, lensIndex }))}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <div className="flex flex-col gap-1 min-w-0">
    <div className="flex items-baseline justify-between gap-2 text-[11px]">
      <label htmlFor={id} className="text-[#6E6E73] dark:text-[#A1A1A6] font-medium truncate">
        {label}
      </label>
      <span className="font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0">
        {step < 0.01 ? value.toFixed(3) : step < 0.1 ? value.toFixed(2) : value.toFixed(step < 1 ? 1 : 0)}
        {unit ? ` ${unit}` : ''}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full"
    />
  </div>
);
