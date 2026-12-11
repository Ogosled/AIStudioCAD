import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Upload,
  LayoutGrid,
  Lightbulb,
  Plus,
  Trash2,
  Sun,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  Package,
  Box,
  Columns2,
  Moon,
  Compass,
  ChevronDown,
  LampCeiling,
  X,
  Hand,
} from 'lucide-react';
import { MobileBottomSheet } from './MobileBottomSheet';
import { NumericStepperInput } from './NumericStepperInput';
import { useCadStore } from '../store/useCadStore';
import { auditLightingRoomsAea } from '../sizing/aea90364Engine';
import {
  AMBIENT_PRESETS,
  CLEANLINESS_PRESETS,
  DAYLIGHT_SCENARIOS,
  GLASS_PRESETS,
  LUMINAIRE_CATALOG,
  OBSTACLE_PRESETS,
  PLACEMENT_METHOD_META,
  ROOM_SHAPE_META,
  SURFACE_TONE_PRESETS,
  createDefaultRooms,
  getCleanlinessFromMaintenanceFactor,
  getMaintenanceFactorForCleanliness,
  getReflectanceForSurfaceTone,
  getSurfaceToneFromReflectance,
  type CircuitZoneId,
  type DaylightScenario,
  type EnvironmentCleanliness,
  type LightingRoom,
  type LuminaireCategory,
  type ObstacleKind,
  type PlacementMethod,
  type PlacedLuminaire,
  type RoomObstacle,
  type RoomShape,
  type RoomWindow,
  type SurfaceKind,
} from '../lighting/lightingTypes';
import {
  autoPlaceAllRooms,
  autoPlaceLuminairesForRoom,
  buildRoomPolygon,
  computePhotometricGrid,
  createManualLuminaire,
  getEffectiveMountHeight,
  getFixture,
  getRoomBounds,
  getRoomLocalPolygon,
  getWindowWorldGeometry,
  optimizeRoomLuminaires,
} from '../lighting/lightingEngine';
import { Lighting3DCanvas } from '../lighting/Lighting3DCanvas';
import { parseIesFile } from '../lighting/iesParser';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { showToast } from '../utils/toastBus';
import { RoomPolygonEditor2D } from '../lighting/RoomPolygonEditor2D';
import {
  buildAutoReportDraft,
  buildAutoReportTexts,
} from '../lighting/lightingReportData';
import { LightingReportView } from '../lighting/LightingReportView';
import { LightingPanelView } from '../lighting/LightingPanelView';
import { ElectricalCalcAeaView } from './ElectricalCalcAeaView';

type InspectorTab = 'room' | 'luminaires' | 'windows' | 'obstacles';

const CATEGORY_TABS: { id: 'all' | LuminaireCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'oficina', label: 'Oficina' },
  { id: 'comercial', label: 'Comercial' },
  { id: 'exterior', label: 'Exterior' },
  { id: 'emergencia', label: 'Emerg.' },
];

export const LightingModuleView: React.FC = () => {
  const {
    theme,
    lightingTab,
    setLightingTab,
    lightingRooms: rooms,
    setLightingRooms: setRooms,
    snapshotLightingHistory,
    lightingUndo,
    lightingRedo,
    canLightingUndo,
    canLightingRedo,
    lightingDaylight: daylight,
    setLightingDaylight: setDaylight,
    lightingCustomFixtures: customFixtures,
    addLightingCustomFixture,
    lightingReportDoc: reportDoc,
    setLightingReportDoc: setReportDoc,
    lightingReportTextLocked: reportTextLocked,
    setLightingReportTextLocked: setReportTextLocked,
    loadCustomNetlist,
  } = useCadStore();
  const isDark = theme === 'dark';

  const roomMenuRef = useRef<HTMLDivElement>(null);
  const envMenuRef = useRef<HTMLDivElement>(null);
  const kpiRef = useRef<HTMLDivElement>(null);
  const iesInputRef = useRef<HTMLInputElement>(null);

  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [selectedObstacleId, setSelectedObstacleId] = useState<string | null>(null);
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [selectedLuminaireId, setSelectedLuminaireId] = useState<string | null>(null);
  const [lumCategory, setLumCategory] = useState<'all' | LuminaireCategory>('all');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('luminaires');
  const [cameraMode, setCameraMode] = useState<'3d' | '2d'>('3d');
  const [placeMode, setPlaceMode] = useState<boolean>(false);
  const [roomMenuOpen, setRoomMenuOpen] = useState<boolean>(false);
  const [envMenuOpen, setEnvMenuOpen] = useState<boolean>(false);
  const [kpiDetailsOpen, setKpiDetailsOpen] = useState<boolean>(false);
  const [controlsOpen, setControlsOpen] = useState<boolean>(
    () => (typeof window === 'undefined' ? false : window.innerWidth >= 1024)
  );

  useDismissiblePopover('lighting-room-menu', roomMenuOpen, () => setRoomMenuOpen(false), roomMenuRef);
  useDismissiblePopover('lighting-env-menu', envMenuOpen, () => setEnvMenuOpen(false), envMenuRef);
  useDismissiblePopover('lighting-kpi-details', kpiDetailsOpen, () => setKpiDetailsOpen(false), kpiRef);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightingTab !== 'studio3d') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (canLightingUndo) {
          e.preventDefault();
          lightingUndo();
          showToast('Acción deshecha', 'info');
        }
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        if (canLightingRedo) {
          e.preventDefault();
          lightingRedo();
          showToast('Acción rehecha', 'info');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightingTab, canLightingUndo, canLightingRedo, lightingUndo, lightingRedo]);

  // Estado inicial del asistente "Nuevo Espacio"
  const [wizardName, setWizardName] = useState('Taller / Sala 1');
  const [wizardShape, setWizardShape] = useState<RoomShape>('rect');
  const [wizardLen, setWizardLen] = useState(8);
  const [wizardWid, setWizardWid] = useState(6);
  const [wizardHeight, setWizardHeight] = useState(3.2);
  const [wizardLux, setWizardLux] = useState(300);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];
  const roomObstacles = selectedRoom?.obstacles || [];
  const roomWindows = selectedRoom?.windows || [];
  const selectedObstacle = roomObstacles.find((o) => o.id === selectedObstacleId) || roomObstacles[0] || null;
  const selectedWindow = roomWindows.find((w) => w.id === selectedWindowId) || roomWindows[0] || null;
  const selectedFixture = selectedRoom ? getFixture(selectedRoom.luminaireId) : LUMINAIRE_CATALOG[0];
  const effectiveMountH = selectedRoom ? getEffectiveMountHeight(selectedRoom, selectedFixture) : 3.0;
  const localWalls = useMemo(
    () => (selectedRoom ? getRoomLocalPolygon(selectedRoom) : []),
    [selectedRoom]
  );

  // Luminarias vigentes (manuales exactas o calculadas) + fotometría en tiempo real
  const luminaires = useMemo(() => autoPlaceAllRooms(rooms, daylight), [rooms, daylight]);
  const summary = useMemo(() => computePhotometricGrid(rooms, luminaires, daylight), [rooms, luminaires, daylight]);
  const audits = useMemo(() => auditLightingRoomsAea(rooms, luminaires, 25), [rooms, luminaires]);
  const selStats = summary.rooms.find((s) => s.roomId === selectedRoom?.id);
  const selectedRoomLums = useMemo(
    () => (selectedRoom ? luminaires.filter((l) => l.roomId === selectedRoom.id) : []),
    [luminaires, selectedRoom]
  );

  const activeReportDoc = useMemo(() => {
    if (reportDoc && reportTextLocked) return reportDoc;
    return buildAutoReportDraft(rooms, luminaires, summary, daylight, audits, reportDoc);
  }, [reportDoc, reportTextLocked, rooms, luminaires, summary, daylight, audits]);

  const updateSelectedRoom = (patch: Partial<LightingRoom>) => {
    if (!selectedRoom) return;
    setRooms((prev) => prev.map((r) => (r.id === selectedRoom.id ? { ...r, ...patch } : r)));
  };

  const addRoom = (
    shape: RoomShape,
    opts?: { name?: string; lengthM?: number; widthM?: number; heightM?: number; targetLux?: number }
  ) => {
    const maxRight = rooms.reduce((mx, r) => Math.max(mx, r.originX + r.lengthM), 0);
    const idx = rooms.length + 1;
    const defaultCustomVerts =
      shape === 'custom_poly'
        ? [
            { x: 0, y: 0 },
            { x: 6, y: 0 },
            { x: 9, y: 3 },
            { x: 7.5, y: 7 },
            { x: 0, y: 6.5 },
          ]
        : undefined;
    const labelMap: Record<RoomShape, string> = {
      rect: `Recinto ${idx}`,
      l_shape: `Sector L ${idx}`,
      u_shape: `Nave U ${idx}`,
      t_shape: `Sala T ${idx}`,
      trapezoid: `Trapecio ${idx}`,
      chamfer: `Ochava ${idx}`,
      custom_poly: `Polígono ${idx}`,
    };
    const heightM = Math.max(2.2, opts?.heightM ?? 3.2);
    const luminaireId = heightM >= 5 ? 'highbay-150' : 'batten-ip65-45';
    const newRoom: LightingRoom = {
      id: `room-${Date.now().toString(36)}`,
      name: (opts?.name || '').trim() || labelMap[shape],
      shape,
      originX: rooms.length === 0 ? 0 : Number((maxRight + 0.6).toFixed(1)),
      originY: 0,
      lengthM: Math.max(2, opts?.lengthM ?? (shape === 'u_shape' || shape === 't_shape' ? 10 : 8)),
      widthM: Math.max(2, opts?.widthM ?? 6),
      heightM,
      workPlaneM: 0.85,
      mountHeightM: Number(Math.max(1.35, heightM - 0.35).toFixed(2)),
      cutWidthFrac: 0.45,
      cutDepthFrac: 0.45,
      ...(defaultCustomVerts ? { customVertices: defaultCustomVerts } : {}),
      targetLux: opts?.targetLux ?? 300,
      maintenanceFactor: 0.75,
      reflectanceCeiling: 0.8,
      reflectanceWall: 0.5,
      reflectanceFloor: 0.2,
      luminaireId,
      method: 'lumen_grid',
      placementMode: 'manual',
      manualLuminaires: [],
      taskZone: { xFrac: 0.2, yFrac: 0.25, wFrac: 0.45, dFrac: 0.5 },
      obstacles: [],
      windows: [],
    };
    setRooms((prev) => [...prev, newRoom]);
    setSelectedRoomId(newRoom.id);
    setSelectedObstacleId(null);
    setSelectedWindowId(null);
    setSelectedLuminaireId(null);
    setRoomMenuOpen(false);
    setPlaceMode(true);
    setInspectorTab(shape === 'custom_poly' ? 'room' : 'luminaires');
    if (shape === 'custom_poly') setControlsOpen(true);
  };

  const loadSampleProject = () => {
    const sample = createDefaultRooms();
    setRooms(sample);
    setSelectedRoomId(sample[0]?.id || 'room-1');
    setSelectedObstacleId(sample[0]?.obstacles?.[0]?.id || null);
    setSelectedWindowId(sample[0]?.windows?.[0]?.id || null);
    setSelectedLuminaireId(null);
    setPlaceMode(false);
  };

  const handlePlaceLuminaireAt = (roomId: string, x: number, y: number) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const baseLums = r.placementMode === 'manual' ? (r.manualLuminaires || []) : autoPlaceLuminairesForRoom(r);
        const created = createManualLuminaire(r, x, y, r.luminaireId, customFixtures);
        setSelectedRoomId(roomId);
        setSelectedLuminaireId(created.id);
        return {
          ...r,
          placementMode: 'manual',
          manualLuminaires: [...baseLums, created],
        };
      })
    );
  };

  const handleMoveLuminaire = (roomId: string, lumId: string, x: number, y: number) => {
    setRooms(
      (prev) =>
        prev.map((r) => {
          if (r.id !== roomId) return r;
          const baseLums = r.placementMode === 'manual' ? (r.manualLuminaires || []) : autoPlaceLuminairesForRoom(r);
          return {
            ...r,
            placementMode: 'manual',
            manualLuminaires: baseLums.map((l) => (l.id === lumId ? { ...l, x, y } : l)),
          };
        }),
      false
    );
  };

  const handleMoveObstacle = (roomId: string, obsId: string, x: number, y: number) => {
    setRooms(
      (prev) =>
        prev.map((r) =>
          r.id === roomId
            ? {
                ...r,
                obstacles: (r.obstacles || []).map((o) => (o.id === obsId ? { ...o, x, y } : o)),
              }
            : r
        ),
      false
    );
  };

  const handleMoveRoomVertex = (roomId: string, vIdx: number, localX: number, localY: number) => {
    setRooms(
      (prev) =>
        prev.map((r) => {
          if (r.id !== roomId || !r.customVertices || !r.customVertices[vIdx]) return r;
          const nextVerts = r.customVertices.map((v, i) => (i === vIdx ? { x: localX, y: localY } : v));
          return { ...r, customVertices: nextVerts };
        }),
      false
    );
  };

  const handleAddCenterLuminaire = () => {
    if (!selectedRoom) return;
    const b = getRoomBounds(selectedRoom);
    const poly = buildRoomPolygon(selectedRoom);
    const offset = (selectedRoomLums.length % 5) * 0.45 - 0.9;
    let cx = Number(((b.minX + b.maxX) / 2 + offset * 0.35).toFixed(2));
    let cy = Number(((b.minY + b.maxY) / 2 + offset * 0.25).toFixed(2));
    if (poly.length >= 3) {
      cx = Math.max(b.minX + 0.5, Math.min(b.maxX - 0.5, cx));
      cy = Math.max(b.minY + 0.5, Math.min(b.maxY - 0.5, cy));
    }
    handlePlaceLuminaireAt(selectedRoom.id, cx, cy);
  };

  const handleUpdateManualLuminaire = (
    lumId: string,
    patch: Partial<PlacedLuminaire> & { fixtureId?: string }
  ) => {
    if (!selectedRoom) return;
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== selectedRoom.id) return r;
        const baseLums = r.placementMode === 'manual' ? (r.manualLuminaires || []) : autoPlaceLuminairesForRoom(r);
        const nextLums = baseLums.map((l) => {
          if (l.id !== lumId) return l;
          if (patch.fixtureId && patch.fixtureId !== l.fixtureId) {
            const spec = getFixture(patch.fixtureId);
            return {
              ...l,
              ...patch,
              fixtureId: spec.id,
              watts: spec.watts,
              lumens: spec.lumens,
              kelvin: spec.kelvin,
              beamAngleDeg: spec.beamAngleDeg,
              shape: spec.shape,
            };
          }
          return { ...l, ...patch };
        });
        return { ...r, placementMode: 'manual', manualLuminaires: nextLums };
      })
    );
  };

  const handleDeleteManualLuminaire = (lumId: string) => {
    if (!selectedRoom) return;
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== selectedRoom.id) return r;
        const baseLums = r.placementMode === 'manual' ? (r.manualLuminaires || []) : autoPlaceLuminairesForRoom(r);
        const nextLums = baseLums.filter((l) => l.id !== lumId);
        return { ...r, placementMode: 'manual', manualLuminaires: nextLums };
      })
    );
    if (selectedLuminaireId === lumId) setSelectedLuminaireId(null);
  };

  const handleClearRoomLuminaires = () => {
    if (!selectedRoom) return;
    updateSelectedRoom({ placementMode: 'manual', manualLuminaires: [] });
    setSelectedLuminaireId(null);
  };

  const handleOptimizePlacement = () => {
    if (!selectedRoom) return;
    const res = optimizeRoomLuminaires(selectedRoom, daylight);
    updateSelectedRoom({ placementMode: 'manual', manualLuminaires: res.luminaires });
    // Limpiar overrides manuales previos del recinto para que el control Día/Noche automático actúe de inmediato
    if (daylight.circuitOverrides) {
      const prefix = `${selectedRoom.id}:`;
      const nextOverrides = Object.fromEntries(
        Object.entries(daylight.circuitOverrides).filter(([k]) => !k.startsWith(prefix))
      );
      setDaylight((prev) => ({ ...prev, circuitOverrides: nextOverrides }));
    }
    setSelectedLuminaireId(res.luminaires[0]?.id || null);
    setPlaceMode(false);

    const circuitPart =
      res.circuits.length > 1
        ? ` (${res.circuits.map((c) => `${c.id}: ${c.count}`).join(' · ')})`
        : '';
    const luxPart =
      daylight.scenario !== 'night' && res.daylightSavingsPct > 0
        ? `${res.nightAvgLux} lx noche / ${res.dayAvgLux} lx día · -${res.daylightSavingsPct}% W`
        : `${res.nightAvgLux} lx · U0 ${res.nightUniformityU0}`;
    if (res.oversizedWarning) {
      showToast(`Optimizado: ${res.luminaires.length} u.${circuitPart}. ${res.oversizedWarning}`, 'info');
    } else {
      showToast(`Optimizado: ${res.luminaires.length} u.${circuitPart} · ${luxPart}`, 'success');
    }
  };

  const toggleRoomCircuit = (roomId: string, cid: CircuitZoneId, currentOn: boolean) => {
    const key = `${roomId}:${cid}`;
    setDaylight((prev) => ({
      ...prev,
      circuitOverrides: {
        ...(prev.circuitOverrides || {}),
        [key]: !currentOn,
      },
    }));
  };

  const resetRoomCircuitOverrides = (roomId: string) => {
    const prefix = `${roomId}:`;
    setDaylight((prev) => ({
      ...prev,
      circuitOverrides: Object.fromEntries(
        Object.entries(prev.circuitOverrides || {}).filter(([k]) => !k.startsWith(prefix))
      ),
    }));
  };

  const removeRoom = (id: string) => {
    const next = rooms.filter((r) => r.id !== id);
    setRooms(next);
    if (selectedRoomId === id) {
      setSelectedRoomId(next[0]?.id || '');
      setSelectedObstacleId(next[0]?.obstacles?.[0]?.id || null);
      setSelectedWindowId(next[0]?.windows?.[0]?.id || null);
      setSelectedLuminaireId(null);
    }
  };

  const addWindow = () => {
    if (!selectedRoom) return;
    const existing = selectedRoom.windows || [];
    const wallCount = Math.max(3, localWalls.length);
    const nextWall = existing.length % wallCount;
    const newWin: RoomWindow = {
      id: `win-${Date.now().toString(36)}-${existing.length + 1}`,
      name: `Ventana V${existing.length + 1}`,
      wallIndex: nextWall,
      offsetFrac: 0.5,
      widthM: 2.0,
      sillHeightM: 1.0,
      heightM: Math.min(1.5, Math.max(0.6, selectedRoom.heightM - 1.2)),
      transmittance: 0.8,
    };
    updateSelectedRoom({ windows: [...existing, newWin] });
    setSelectedWindowId(newWin.id);
    setInspectorTab('windows');
    setControlsOpen(true);
    if (daylight.scenario === 'night') {
      setDaylight((prev) => ({ ...prev, scenario: 'clear_noon' }));
    }
  };

  const updateSelectedWindow = (patch: Partial<RoomWindow>) => {
    if (!selectedRoom || !selectedWindow) return;
    const nextWins = (selectedRoom.windows || []).map((w) =>
      w.id === selectedWindow.id ? { ...w, ...patch } : w
    );
    updateSelectedRoom({ windows: nextWins });
  };

  const removeWindow = (winId: string) => {
    if (!selectedRoom) return;
    const nextWins = (selectedRoom.windows || []).filter((w) => w.id !== winId);
    updateSelectedRoom({ windows: nextWins });
    if (selectedWindowId === winId) {
      setSelectedWindowId(nextWins[0]?.id || null);
    }
  };

  const addObstacle = (kind: ObstacleKind) => {
    if (!selectedRoom) return;
    const preset = OBSTACLE_PRESETS.find((p) => p.kind === kind) || OBSTACLE_PRESETS[0];
    const existing = selectedRoom.obstacles || [];
    const lenX = Math.min(preset.lengthX, Math.max(0.4, selectedRoom.lengthM - 1.2));
    const widY = Math.min(preset.widthY, Math.max(0.4, selectedRoom.widthM - 1.2));
    const offset = (existing.length % 4) * 0.6;
    const posX = Number(Math.min(Math.max(0.4, selectedRoom.lengthM * 0.25 + offset), Math.max(0.4, selectedRoom.lengthM - lenX - 0.3)).toFixed(2));
    const posY = Number(Math.min(Math.max(0.4, selectedRoom.widthM * 0.28 + offset * 0.5), Math.max(0.4, selectedRoom.widthM - widY - 0.3)).toFixed(2));
    const maxH = kind === 'beam' ? preset.heightZ : Math.min(preset.heightZ, selectedRoom.heightM);
    const baseZ = kind === 'beam' ? Number(Math.max(1.8, selectedRoom.heightM - maxH - 0.15).toFixed(2)) : preset.baseZ;

    const newObs: RoomObstacle = {
      id: `obs-${Date.now().toString(36)}-${existing.length + 1}`,
      name: `${preset.defaultName} ${existing.length + 1}`,
      kind,
      x: posX,
      y: posY,
      lengthX: Number(lenX.toFixed(2)),
      widthY: Number(widY.toFixed(2)),
      baseZ,
      heightZ: Number(Math.max(0.2, maxH).toFixed(2)),
      blocksLuminaire: preset.blocksLuminaire,
      castsShadow: preset.castsShadow,
      color: preset.color,
    };

    updateSelectedRoom({ obstacles: [...existing, newObs] });
    setSelectedObstacleId(newObs.id);
    setInspectorTab('obstacles');
    setControlsOpen(true);
  };

  const updateSelectedObstacle = (patch: Partial<RoomObstacle>) => {
    if (!selectedRoom || !selectedObstacle) return;
    const nextObs = (selectedRoom.obstacles || []).map((o) =>
      o.id === selectedObstacle.id ? { ...o, ...patch } : o
    );
    updateSelectedRoom({ obstacles: nextObs });
  };

  const removeObstacle = (obsId: string) => {
    if (!selectedRoom) return;
    const nextObs = (selectedRoom.obstacles || []).filter((o) => o.id !== obsId);
    updateSelectedRoom({ obstacles: nextObs });
    if (selectedObstacleId === obsId) {
      setSelectedObstacleId(nextObs[0]?.id || null);
    }
  };

  const allCatalog = useMemo(() => [...LUMINAIRE_CATALOG, ...customFixtures], [customFixtures]);
  const filteredCatalog = useMemo(() => {
    if (lumCategory === 'all') return allCatalog;
    return allCatalog.filter((f) => f.category === lumCategory || f.id === selectedRoom?.luminaireId);
  }, [allCatalog, lumCategory, selectedRoom?.luminaireId]);

  if (lightingTab === 'calc_aea') {
    return (
      <ElectricalCalcAeaView
        context="lighting"
        lightingRooms={rooms}
        lightingLuminaires={luminaires}
        onOpenLightingPanel={() => setLightingTab('panel')}
      />
    );
  }

  if (lightingTab === 'panel') {
    return (
      <LightingPanelView
        rooms={rooms}
        luminaires={luminaires}
        summary={summary}
        daylight={daylight}
        isDark={isDark}
        onGoToStudio3D={() => setLightingTab('studio3d')}
      />
    );
  }

  if (lightingTab === 'report_plan') {
    if (rooms.length === 0) {
      return (
        <div className={`flex flex-1 items-center justify-center p-6 ${isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'}`}>
          <div className={`max-w-md w-full rounded-3xl border p-8 text-center space-y-4 ${isDark ? 'bg-[#141416] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${isDark ? 'bg-[#0A84FF]/15 text-[#2997FF]' : 'bg-[#0066CC]/10 text-[#0066CC]'}`}>
              <Lightbulb className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg tracking-tight">Sin recintos</h3>
            <p className={`text-[13px] leading-relaxed ${isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]'}`}>
              Creá un recinto en Escena 3D para generar el plano y la memoria.
            </p>
            <button
              type="button"
              onClick={() => setLightingTab('studio3d')}
              className={`px-5 py-2.5 rounded-full text-white font-medium text-[13px] transition-colors ${
                isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0071E3] hover:bg-[#0077ED]'
              }`}
            >
              Ir a Escena 3D
            </button>
          </div>
        </div>
      );
    }
    return (
      <LightingReportView
        rooms={rooms}
        luminaires={luminaires}
        summary={summary}
        daylight={daylight}
        audits={audits}
        doc={activeReportDoc}
        onChangeDoc={(next) => {
          setReportTextLocked(true);
          setReportDoc(next);
        }}
        onRegenerateTexts={() => {
          setReportTextLocked(false);
          setReportDoc({
            ...activeReportDoc,
            texts: buildAutoReportTexts(rooms, luminaires, summary, daylight, audits),
          });
        }}
        isDark={isDark}
      />
    );
  }

  // Design tokens matching the user's crisp Apple architectural studio reference
  const inputCls = `mt-1 w-full px-3 py-1.5 rounded-xl border text-[12.5px] font-medium tabular-nums outline-none transition-colors ${
    isDark
      ? 'bg-[#242426] border-white/[0.10] text-[#F5F5F7] focus:border-[#0A84FF]'
      : 'bg-white border-black/[0.08] text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:border-[#0071E3]'
  }`;

  const mutedText = isDark ? 'text-[#A1A1A6]' : 'text-[#6E6E73]';

  const subtleBtn = isDark
    ? 'bg-white/[0.07] border-white/[0.09] text-[#F5F5F7] hover:bg-white/[0.13]'
    : 'bg-white/90 border-black/[0.08] text-[#1D1D1F] hover:bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]';

  const activePillBtn = isDark
    ? 'bg-[#0A84FF] border-transparent text-white shadow-sm'
    : 'bg-[#0071E3] border-transparent text-white shadow-sm';

  const glassPillShell = isDark
    ? 'bg-[#1C1C1E]/90 border-white/[0.10] text-[#F5F5F7] shadow-[0_10px_30px_rgba(0,0,0,0.5)]'
    : 'bg-white/90 border-black/[0.07] text-[#1D1D1F] shadow-[0_10px_30px_rgba(0,0,0,0.08)]';

  const innerCardCls = isDark
    ? 'bg-white/[0.04] border-white/[0.08]'
    : 'bg-[#F5F6FA] border-black/[0.05]';

  // Asistente limpio inicial para estudiantes
  if (rooms.length === 0) {
    return (
      <div className={`flex flex-1 items-center justify-center p-5 overflow-y-auto animate-view-enter ${isDark ? 'bg-[#0A0B0F] text-[#F5F5F7]' : 'bg-[#F2F4F8] text-[#1D1D1F]'}`}>
        <div className={`max-w-lg w-full rounded-[28px] border p-7 sm:p-8 space-y-6 shadow-[0_20px_60px_rgba(0,0,0,0.08)] ${isDark ? 'bg-[#161618] border-white/[0.08]' : 'bg-white border-black/[0.06]'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center ${isDark ? 'bg-[#0A84FF]/15 text-[#2997FF]' : 'bg-[#0071E3]/10 text-[#0071E3]'}`}>
              <LampCeiling className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-xl tracking-[-0.02em]">Nuevo Recinto</h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 text-xs">
            <label className="col-span-2">
              <span className={`font-medium ${mutedText}`}>Nombre del recinto</span>
              <input value={wizardName} onChange={(e) => setWizardName(e.target.value)} className={inputCls} />
            </label>
            <label>
              <span className={`font-medium ${mutedText}`}>Forma en planta</span>
              <select value={wizardShape} onChange={(e) => setWizardShape(e.target.value as RoomShape)} className={inputCls}>
                {ROOM_SHAPE_META.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={`font-medium ${mutedText}`}>Ambiente (IRAM)</span>
              <select value={wizardLux} onChange={(e) => setWizardLux(Number(e.target.value))} className={inputCls}>
                {AMBIENT_PRESETS.map((p) => (
                  <option key={p.id} value={p.lux}>{p.name} ({p.lux} lx)</option>
                ))}
              </select>
            </label>
            {wizardShape !== 'custom_poly' && (
              <>
                <NumericStepperInput
                  label="Largo X"
                  unit="m"
                  min={2}
                  max={50}
                  step={0.5}
                  compact
                  value={wizardLen}
                  onChange={setWizardLen}
                  isDark={isDark}
                />
                <NumericStepperInput
                  label="Ancho Y"
                  unit="m"
                  min={2}
                  max={50}
                  step={0.5}
                  compact
                  value={wizardWid}
                  onChange={setWizardWid}
                  isDark={isDark}
                />
              </>
            )}
            <div className={wizardShape === 'custom_poly' ? 'col-span-2' : ''}>
              <NumericStepperInput
                label="Altura Techo Z"
                unit="m"
                min={2.2}
                max={18}
                step={0.2}
                compact
                value={wizardHeight}
                onChange={setWizardHeight}
                isDark={isDark}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => addRoom(wizardShape, {
                name: wizardName,
                lengthM: wizardLen,
                widthM: wizardWid,
                heightM: wizardHeight,
                targetLux: wizardLux,
              })}
              className={`flex-1 py-2.5 px-5 rounded-full text-white font-medium text-[13px] transition-colors flex items-center justify-center gap-1.5 ${
                isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0071E3] hover:bg-[#0077ED]'
              }`}
            >
              <Plus className="w-4 h-4" /> Crear Espacio
            </button>
            <button
              type="button"
              onClick={loadSampleProject}
              className={`py-2.5 px-4 rounded-full border text-[13px] font-medium transition-colors ${subtleBtn}`}
            >
              Cargar ejemplo de muestra
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col flex-1 h-full min-h-0 overflow-hidden animate-view-enter ${isDark ? 'bg-[#0A0B0F] text-[#F5F5F7]' : 'bg-[#EFF2F6] text-[#1D1D1F]'}`}>
      {/* Escenario 3D Full-Bleed */}
      <div className="relative flex-1 min-h-0 w-full h-full">
        <Lighting3DCanvas
          rooms={rooms}
          luminaires={luminaires}
          summary={summary}
          daylight={daylight}
          selectedRoomId={selectedRoom?.id || ''}
          selectedObstacleId={inspectorTab === 'obstacles' ? selectedObstacleId : null}
          selectedWindowId={inspectorTab === 'windows' ? selectedWindowId : null}
          selectedLuminaireId={inspectorTab === 'luminaires' ? selectedLuminaireId : null}
          placeMode={placeMode}
          isDark={isDark}
          cameraMode={cameraMode}
          onCameraModeChange={setCameraMode}
          onSelectRoom={setSelectedRoomId}
          onSelectObstacle={(rId, obsId) => {
            setSelectedRoomId(rId);
            setSelectedObstacleId(obsId);
            setSelectedLuminaireId(null);
            if (obsId) {
              setInspectorTab('obstacles');
              setControlsOpen(true);
            }
          }}
          onSelectWindow={(rId, winId) => {
            setSelectedRoomId(rId);
            setSelectedWindowId(winId);
            setSelectedLuminaireId(null);
            if (winId) {
              setInspectorTab('windows');
              setControlsOpen(true);
            }
          }}
          onSelectLuminaire={(rId, lumId) => {
            setSelectedRoomId(rId);
            setSelectedLuminaireId(lumId);
            if (lumId) {
              setInspectorTab('luminaires');
              setControlsOpen(true);
            }
          }}
          onPlaceLuminaire={handlePlaceLuminaireAt}
          onMoveLuminaire={handleMoveLuminaire}
          onMoveObstacle={handleMoveObstacle}
          onMoveRoomVertex={handleMoveRoomVertex}
          onEntityDragStart={snapshotLightingHistory}
        />

        {/* Píldora Flotante Superior-Izquierda Discreta: Recinto activo + Undo/Redo + Ambiente */}
        <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-1.5 max-w-[calc(100%-28px)] sm:max-w-none">
          <div ref={roomMenuRef} className="relative">
            <button
              type="button"
              onClick={() => { setRoomMenuOpen((v) => !v); setEnvMenuOpen(false); }}
              className={`h-9 px-3 rounded-full border backdrop-blur-xl text-[12px] font-medium flex items-center gap-1.5 transition-colors ${glassPillShell}`}
              title="Cambiar o agregar recintos"
            >
              <span className="truncate max-w-[110px] sm:max-w-[150px]">{selectedRoom?.name || 'Recinto'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
            </button>
            {roomMenuOpen && (
              <div className={`absolute left-0 top-full mt-2 w-56 rounded-2xl border backdrop-blur-2xl p-2 space-y-1 z-40 text-xs ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_14px_36px_rgba(0,0,0,0.12)]'
              }`}>
                <div className={`px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  Recintos ({rooms.length})
                </div>
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedRoomId(r.id);
                      setSelectedObstacleId(r.obstacles?.[0]?.id || null);
                      setSelectedWindowId(r.windows?.[0]?.id || null);
                      setSelectedLuminaireId(null);
                      setRoomMenuOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl cursor-pointer transition-colors ${
                      r.id === selectedRoom?.id
                        ? isDark ? 'bg-[#0A84FF]/20 text-white font-semibold' : 'bg-[#0071E3]/10 text-[#0071E3] font-semibold'
                        : isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.04]'
                    }`}
                  >
                    <span className="truncate">{r.name}</span>
                    <button
                      type="button"
                      aria-label={`Eliminar ${r.name}`}
                      onClick={(e) => { e.stopPropagation(); removeRoom(r.id); }}
                      className="opacity-55 hover:opacity-100 hover:text-[#DC2626] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className={`my-1 border-t ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
                <div className={`px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  + Agregar Espacio
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {ROOM_SHAPE_META.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => addRoom(s.id)}
                      className={`px-2 py-1.5 rounded-xl text-left text-[11px] font-medium transition-colors truncate ${
                        isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                      }`}
                    >
                      + {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`hidden sm:flex items-center p-0.5 rounded-full border backdrop-blur-xl ${glassPillShell}`}>
            <button
              type="button"
              aria-label="Deshacer"
              disabled={!canLightingUndo}
              onClick={lightingUndo}
              title="Deshacer (Ctrl+Z)"
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                !canLightingUndo ? 'opacity-30 cursor-not-allowed' : isDark ? 'hover:bg-white/[0.10]' : 'hover:bg-black/[0.05]'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Rehacer"
              disabled={!canLightingRedo}
              onClick={lightingRedo}
              title="Rehacer (Ctrl+Y)"
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                !canLightingRedo ? 'opacity-30 cursor-not-allowed' : isDark ? 'hover:bg-white/[0.10]' : 'hover:bg-black/[0.05]'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div ref={envMenuRef} className="relative">
            <button
              type="button"
              aria-label="Ambiente"
              onClick={() => { setEnvMenuOpen((v) => !v); setRoomMenuOpen(false); }}
              className={`h-9 px-2.5 rounded-full border backdrop-blur-xl text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                envMenuOpen ? activePillBtn : glassPillShell
              }`}
              title="Luz natural, cielo y modo emergencia"
            >
              {daylight.scenario === 'night' ? (
                <Moon className="w-3.5 h-3.5 opacity-80" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#D97706]" />
              )}
              <span className="hidden xl:inline">Ambiente</span>
            </button>

            {envMenuOpen && (
              <div className={`absolute left-0 top-full mt-2 w-64 rounded-2xl border backdrop-blur-2xl p-3 space-y-2.5 z-40 text-xs ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_14px_36px_rgba(0,0,0,0.12)]'
              }`}>
                <label className="block">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Escenario Luz Natural</span>
                  <select
                    aria-label="Escenario Luz Natural"
                    value={daylight.scenario}
                    onChange={(e) => setDaylight((prev) => ({ ...prev, scenario: e.target.value as DaylightScenario }))}
                    className={inputCls}
                  >
                    {DAYLIGHT_SCENARIOS.map((sc) => (
                      <option key={sc.id} value={sc.id}>{sc.name}</option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Norte (°)</span>
                  <input
                    type="number"
                    step="15"
                    min={-180}
                    max={180}
                    value={daylight.northAngleDeg}
                    onChange={(e) => setDaylight((prev) => ({ ...prev, northAngleDeg: Number(e.target.value) || 0 }))}
                    className={`w-20 px-2.5 py-1 rounded-xl border font-mono text-xs outline-none ${
                      isDark ? 'bg-[#141416] border-white/[0.12] text-white' : 'bg-[#F5F6FA] border-black/[0.08] text-[#1D1D1F]'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDaylight((prev) => ({ ...prev, artificialLightsOn: !prev.artificialLightsOn }))}
                  className={`w-full px-3 py-1.5 rounded-xl border text-[11.5px] font-medium transition-colors ${
                    daylight.artificialLightsOn
                      ? isDark ? 'bg-[#30D158]/15 border-[#30D158]/35 text-[#30D158]' : 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
                      : subtleBtn
                  }`}
                >
                  Luz Artificial: {daylight.artificialLightsOn ? 'ON' : 'OFF'}
                </button>
                {daylight.artificialLightsOn && (
                  <button
                    type="button"
                    onClick={() =>
                      setDaylight((prev) => ({
                        ...prev,
                        autoDaylightControl: prev.autoDaylightControl === false ? true : false,
                      }))
                    }
                    className={`w-full px-3 py-1.5 rounded-xl border text-[11px] font-medium flex items-center justify-between transition-colors ${
                      daylight.autoDaylightControl !== false
                        ? isDark ? 'bg-[#0A84FF]/15 border-[#0A84FF]/35 text-[#2997FF]' : 'bg-[#0071E3]/10 border-[#0071E3]/25 text-[#0071E3]'
                        : subtleBtn
                    }`}
                    title="Apaga automáticamente los circuitos cercanos a ventanas cuando la luz natural cubre el objetivo"
                  >
                    <span>Circuitos Día/Noche</span>
                    <span>{daylight.autoDaylightControl !== false ? 'AUTO' : 'MANUAL'}</span>
                  </button>
                )}
                {selectedRoom && selStats?.circuits && selStats.circuits.length > 1 && daylight.artificialLightsOn && !daylight.emergencyMode && (
                  <div className={`p-2 rounded-xl border space-y-1.5 ${innerCardCls}`}>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className={`font-medium ${mutedText}`}>Circuitos · {selectedRoom.name}</span>
                      {selStats.circuits.some((c) => c.isManualOverride) && (
                        <button
                          type="button"
                          onClick={() => resetRoomCircuitOverrides(selectedRoom.id)}
                          className="text-[10px] font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {selStats.circuits.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleRoomCircuit(selectedRoom.id, c.id, c.isOn)}
                          title={`${c.label}: ${c.count} u. (${c.watts} W) · ${c.autoReason || ''}`}
                          className={`px-2 py-1 rounded-lg border text-[10.5px] font-medium flex items-center justify-between gap-1 transition-colors ${
                            c.isOn
                              ? isDark ? 'bg-[#30D158]/15 border-[#30D158]/35 text-[#30D158]' : 'bg-emerald-50 border-emerald-200 text-[#15803D]'
                              : subtleBtn
                          }`}
                        >
                          <span className="truncate">{c.label.replace(/^C\d+\s*·\s*/, `${c.id} `)}</span>
                          <span className="font-mono text-[9.5px] shrink-0">{c.isOn ? 'ON' : 'OFF'}</span>
                        </button>
                      ))}
                    </div>
                    {(selStats.daylightSavingsPct ?? 0) > 0 && (
                      <div className="text-[10px] font-medium text-[#15803D] dark:text-[#30D158] text-right tabular-nums">
                        Ahorro diurno: -{selStats.daylightSavingsPct}% W ({selStats.totalWatts}/{selStats.installedWatts} W)
                      </div>
                    )}
                  </div>
                )}
                <div className={`p-2.5 rounded-xl border space-y-1.5 ${
                  daylight.emergencyMode
                    ? isDark ? 'bg-[#FF453A]/15 border-[#FF453A]/40' : 'bg-red-50 border-red-200'
                    : innerCardCls
                }`}>
                  <button
                    type="button"
                    onClick={() =>
                      setDaylight((prev) => ({
                        ...prev,
                        emergencyMode: !prev.emergencyMode,
                        emergencyMinLux: prev.emergencyMinLux ?? 1,
                      }))
                    }
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-between transition-colors ${
                      daylight.emergencyMode
                        ? 'bg-[#DC2626] border-transparent text-white'
                        : subtleBtn
                    }`}
                  >
                    <span>Modo Emergencia (Corte Red)</span>
                    <span>{daylight.emergencyMode ? 'ACTIVO' : 'OFF'}</span>
                  </button>
                  {daylight.emergencyMode && (
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className={mutedText}>Mín. J 20-27</span>
                      <select
                        aria-label="Iluminancia mínima emergencia"
                        value={daylight.emergencyMinLux ?? 1}
                        onChange={(e) => setDaylight((prev) => ({ ...prev, emergencyMinLux: Number(e.target.value) as 1 | 5 }))}
                        className={`px-2 py-1 rounded-lg border font-mono text-[10.5px] ${
                          isDark ? 'bg-[#141416] border-white/[0.12] text-white' : 'bg-white border-black/[0.08]'
                        }`}
                      >
                        <option value={1}>1 lx (Vía escape Dec. 351/79)</option>
                        <option value={5}>5 lx (Riesgo / Tablero J 20-27)</option>
                      </select>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (rooms.length === 0) return;
                    setLightingTab('panel');
                    showToast('Tablero Seccional de Iluminación (TS-ILUM) abierto', 'success');
                    setEnvMenuOpen(false);
                  }}
                  className={`w-full px-3 py-1.5 rounded-xl border text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors ${subtleBtn}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Tablero de Iluminación
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CÁPSULA CENTRAL FLOTANTE ESCRITORIO: [ 3D | Planta 2D ]  Colocar  Optimizar */}
        <div
          className={`hidden lg:flex absolute top-3.5 left-1/2 -translate-x-1/2 ${
            controlsOpen ? 'lg:left-[calc(50%-165px)]' : 'lg:left-1/2'
          } z-20 items-center gap-1.5 p-1.5 rounded-full border backdrop-blur-2xl transition-all ${glassPillShell}`}
        >
          <div
            className={`flex items-center p-0.5 rounded-full ${
              isDark ? 'bg-white/[0.07]' : 'bg-black/[0.05]'
            }`}
          >
            <button
              type="button"
              onClick={() => setCameraMode('3d')}
              className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all ${
                cameraMode === '3d'
                  ? isDark
                    ? 'bg-[#2C2C2E] text-white shadow-sm'
                    : 'bg-white text-[#1D1D1F] shadow-sm'
                  : isDark
                    ? 'text-[#A1A1A6] hover:text-white'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              3D
            </button>
            <button
              type="button"
              onClick={() => setCameraMode('2d')}
              className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition-all ${
                cameraMode === '2d'
                  ? isDark
                    ? 'bg-[#2C2C2E] text-white shadow-sm'
                    : 'bg-white text-[#1D1D1F] shadow-sm'
                  : isDark
                    ? 'text-[#A1A1A6] hover:text-white'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              Planta 2D
            </button>
          </div>

          <button
            type="button"
            aria-label="Colocar Manual"
            onClick={() => setPlaceMode((v) => !v)}
            title="Haz clic en el recinto para colocar luminarias manualmente"
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all whitespace-nowrap ${
              placeMode
                ? isDark
                  ? 'bg-[#0A84FF]/20 text-[#2997FF] ring-1 ring-[#0A84FF]/60'
                  : 'bg-[#0071E3]/15 text-[#0071E3] ring-1 ring-[#0071E3]/40'
                : isDark
                  ? 'bg-white/[0.08] text-[#F5F5F7] hover:bg-white/[0.14]'
                  : 'bg-black/[0.05] text-[#1D1D1F] hover:bg-black/[0.09]'
            }`}
          >
            Colocar
          </button>

          <button
            type="button"
            aria-label="Optimizar Colocación"
            onClick={handleOptimizePlacement}
            title="Calcular y distribuir luminarias automáticamente según norma IRAM-AADL"
            className={`px-4 py-1.5 rounded-full text-white text-[12px] font-medium transition-colors whitespace-nowrap shadow-sm ${
              isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0071E3] hover:bg-[#0077ED]'
            }`}
          >
            Optimizar
          </button>
        </div>

        {/* Botón flotante para abrir el inspector en escritorio cuando se oculta */}
        {!controlsOpen && (
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            className={`hidden lg:flex absolute top-3.5 right-3.5 z-20 h-9 px-3.5 rounded-full border backdrop-blur-xl text-[12px] font-medium items-center gap-1.5 transition-colors ${glassPillShell}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Parámetros
          </button>
        )}

        {/* BARRA TÁCTIL INFERIOR MÓVIL (zona del pulgar con objetivos ≥ 44px) */}
        <div
          role="toolbar"
          aria-label="Controles táctiles de luminotecnia"
          className={`lg:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1.5 rounded-full border backdrop-blur-2xl max-w-[calc(100%-16px)] ${glassPillShell}`}
        >
          <button
            type="button"
            aria-pressed={placeMode}
            onClick={() => setPlaceMode((v) => !v)}
            className={`min-h-[44px] px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors touch-manipulation whitespace-nowrap shrink-0 ${
              placeMode
                ? isDark
                  ? 'bg-[#0A84FF]/22 text-[#60A5FA] ring-1 ring-[#0A84FF]/55'
                  : 'bg-[#0071E3]/14 text-[#0071E3] ring-1 ring-[#0071E3]/40'
                : isDark
                  ? 'text-[#D1D1D6] active:bg-white/[0.10]'
                  : 'text-[#3A3A3C] active:bg-black/[0.06]'
            }`}
            title={placeMode ? 'Modo Colocar luminarias al tocar' : 'Modo Navegar: rota y haz zoom sin colocar luminarias'}
          >
            {placeMode ? <LampCeiling className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
            <span>{placeMode ? 'Colocar' : 'Navegar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCameraMode((m) => (m === '3d' ? '2d' : '3d'))}
            aria-label={`Cambiar a vista ${cameraMode === '3d' ? 'Planta 2D' : '3D'}`}
            className={`min-w-[44px] min-h-[44px] px-2.5 rounded-full text-[12px] font-semibold flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
              isDark ? 'bg-white/[0.08] text-white active:bg-white/[0.16]' : 'bg-black/[0.05] text-[#1D1D1F] active:bg-black/[0.10]'
            }`}
          >
            {cameraMode === '3d' ? '2D' : '3D'}
          </button>

          <button
            type="button"
            onClick={handleOptimizePlacement}
            className={`min-h-[44px] px-3.5 rounded-full text-white text-[12px] font-medium transition-colors touch-manipulation whitespace-nowrap shadow-sm shrink-0 ${
              isDark ? 'bg-[#0A84FF] active:bg-[#2997FF]' : 'bg-[#0071E3] active:bg-[#0077ED]'
            }`}
          >
            Optimizar
          </button>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            aria-label="Abrir parámetros"
            className={`min-w-[44px] min-h-[44px] px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors touch-manipulation shrink-0 ${
              controlsOpen
                ? isDark
                  ? 'bg-[#2C2C2E] text-white'
                  : 'bg-[#1D1D1F] text-white'
                : isDark
                  ? 'text-[#D1D1D6] active:bg-white/[0.10]'
                  : 'text-[#3A3A3C] active:bg-black/[0.06]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden xs:inline">Ajustes</span>
          </button>
        </div>

        {/* PÍLDORA FOTOMÉTRICA INFERIOR-IZQUIERDA EXACTA A LA REFERENCIA: 520 lx · U0 0.72 · 8 u. */}
        <div ref={kpiRef} className="absolute bottom-[76px] left-3 lg:bottom-4 lg:left-4 z-20">
          {kpiDetailsOpen && (
            <div
              className={`mb-2 w-72 sm:w-80 rounded-2xl border backdrop-blur-2xl p-3.5 space-y-2 text-[11.5px] ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_14px_36px_rgba(0,0,0,0.12)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[12px]">Resumen Fotométrico</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium ${
                    selStats?.compliant
                      ? isDark ? 'bg-[#30D158]/15 text-[#30D158]' : 'bg-emerald-50 text-[#15803D]'
                      : isDark ? 'bg-[#FF9F0A]/15 text-[#FF9F0A]' : 'bg-amber-50 text-[#B45309]'
                  }`}
                >
                  {selStats?.compliant ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                  {selStats?.compliant ? 'Cumple IRAM' : `Meta ${selectedRoom?.targetLux ?? 300} lx`}
                </span>
              </div>
              <div className={`grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono tabular-nums text-[11px] ${mutedText}`}>
                <div>Emin: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{selStats?.eMin ?? 0} lx</strong></div>
                <div>Potencia: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{summary.totalWatts} W</strong></div>
                <div>Densidad: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{selStats?.powerDensityWm2 ?? 0} W/m²</strong></div>
                <div>UGR: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{selStats?.estimatedUgr ?? 10}</strong></div>
                <div>Corriente: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{summary.totalAmps220} A</strong></div>
                <div>Superficie: <strong className={isDark ? 'text-white' : 'text-[#1D1D1F]'}>{selStats?.areaM2 ?? 0} m²</strong></div>
                {daylight.scenario !== 'night' && (selStats?.eAvgDaylight ?? 0) > 0 && (
                  <div className="col-span-2 text-[#D97706] dark:text-[#FF9F0A]">
                    Aporte Luz Natural: +{selStats?.eAvgDaylight} lx
                  </div>
                )}
                {(selStats?.daylightSavingsPct ?? 0) > 0 && (
                  <div className="col-span-2 text-[#15803D] dark:text-[#30D158]">
                    Ahorro circuitos Día: -{selStats?.daylightSavingsPct}% ({selStats?.totalWatts}/{selStats?.installedWatts} W)
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setKpiDetailsOpen((v) => !v)}
            className={`px-4 py-2.5 rounded-2xl border backdrop-blur-2xl flex items-center gap-2.5 transition-all hover:scale-[1.01] ${glassPillShell}`}
            title="Ver detalles fotométricos completos"
          >
            <span className="flex items-center gap-2 text-[14px] sm:text-[16px] font-medium tracking-[-0.02em] tabular-nums">
              <span className={`font-semibold ${selStats?.compliant ? '' : 'text-[#D97706] dark:text-[#FF9F0A]'}`}>
                {selStats?.eAvg ?? 0} lx
              </span>
              <span className="opacity-30">·</span>
              <span>U0 {selStats?.uniformityU0 ?? 0}</span>
              <span className="opacity-30">·</span>
              <span>{selStats?.luminaireCount ?? 0} u.</span>
            </span>
            <ChevronDown className={`w-3.5 h-3.5 opacity-50 transition-transform ${kpiDetailsOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* INSPECTOR FLOTANTE DERECHO (ESCRITORIO) / BOTTOM SHEET DESLIZABLE (CELULAR) */}
        {selectedRoom && (
          <MobileBottomSheet
            open={controlsOpen}
            onClose={() => setControlsOpen(false)}
            title="Parámetros"
            subtitle={selectedRoom.name}
            isDark={isDark}
            desktopHiddenClass="lg:hidden"
            desktopAsideClassName={`lg:inset-x-auto lg:absolute lg:top-4 lg:right-4 lg:bottom-4 lg:max-h-none lg:w-[322px] lg:rounded-[26px] lg:border lg:pb-0 lg:z-30 ${
              isDark
                ? 'lg:bg-[#161618]/95 lg:border-white/[0.10] lg:shadow-[0_20px_54px_rgba(0,0,0,0.65)]'
                : 'lg:bg-white/95 lg:border-black/[0.06] lg:shadow-[0_20px_54px_rgba(15,23,42,0.10)]'
            }`}
          >

            {/* Cabecera de 4 pestañas icono-arriba (Recinto | Luminarias | Ventanas | Obstáculos) */}
            <div
              className={`relative grid grid-cols-4 gap-1 p-1.5 border-b shrink-0 ${
                isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-[#F2F3F7]/90 border-black/[0.05]'
              }`}
            >
              <button
                type="button"
                onClick={() => setInspectorTab('room')}
                className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-all ${
                  inspectorTab === 'room'
                    ? isDark
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
                    : `${mutedText} hover:opacity-100`
                }`}
              >
                <Box className="w-4 h-4 stroke-[1.75]" />
                <span>Recinto</span>
              </button>

              <button
                type="button"
                aria-label="Luminarias (Lum.)"
                onClick={() => setInspectorTab('luminaires')}
                className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-all ${
                  inspectorTab === 'luminaires'
                    ? isDark
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
                    : `${mutedText} hover:opacity-100`
                }`}
              >
                <LampCeiling className="w-4 h-4 stroke-[1.75]" />
                <span>Luminarias</span>
              </button>

              <button
                type="button"
                onClick={() => setInspectorTab('windows')}
                className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-all ${
                  inspectorTab === 'windows'
                    ? isDark
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
                    : `${mutedText} hover:opacity-100`
                }`}
              >
                <Columns2 className="w-4 h-4 stroke-[1.75]" />
                <span>Ventanas</span>
              </button>

              <button
                type="button"
                onClick={() => setInspectorTab('obstacles')}
                className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-all ${
                  inspectorTab === 'obstacles'
                    ? isDark
                      ? 'bg-[#2C2C2E] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
                    : `${mutedText} hover:opacity-100`
                }`}
              >
                <Package className="w-4 h-4 stroke-[1.75]" />
                <span>Obstáculos</span>
              </button>
            </div>

            {/* Cuerpo scrollable del Inspector */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* PESTAÑA 1: RECINTO */}
              {inspectorTab === 'room' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <label className="col-span-2">
                      <span className={`text-[11px] font-medium ${mutedText}`}>Nombre del espacio</span>
                      <input value={selectedRoom.name} onChange={(e) => updateSelectedRoom({ name: e.target.value })} className={inputCls} />
                    </label>
                    <label>
                      <span className={`text-[11px] font-medium ${mutedText}`}>Forma en planta</span>
                      <select
                        value={selectedRoom.shape}
                        onChange={(e) => {
                          const nextShape = e.target.value as RoomShape;
                          if (nextShape === 'custom_poly' && !selectedRoom.customVertices) {
                            updateSelectedRoom({ shape: nextShape, customVertices: localWalls });
                          } else {
                            updateSelectedRoom({ shape: nextShape });
                          }
                        }}
                        className={inputCls}
                      >
                        {ROOM_SHAPE_META.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className={`text-[11px] font-medium ${mutedText}`}>Nivel IRAM</span>
                      <select value={selectedRoom.targetLux} onChange={(e) => updateSelectedRoom({ targetLux: Number(e.target.value) })} className={inputCls}>
                        {AMBIENT_PRESETS.map((p) => (
                          <option key={p.id} value={p.lux}>{p.name} ({p.lux} lx)</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Controles 2x2 limpios con teclado numérico y botones rápidos − / + */}
                  {selectedRoom.shape !== 'custom_poly' && (
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <NumericStepperInput
                        label="Largo X"
                        unit="m"
                        min={2}
                        max={50}
                        step={0.5}
                        compact
                        value={selectedRoom.lengthM}
                        onChange={(next) => updateSelectedRoom({ lengthM: Math.max(2, next) })}
                        isDark={isDark}
                      />
                      <NumericStepperInput
                        label="Ancho Y"
                        unit="m"
                        min={2}
                        max={50}
                        step={0.5}
                        compact
                        value={selectedRoom.widthM}
                        onChange={(next) => updateSelectedRoom({ widthM: Math.max(2, next) })}
                        isDark={isDark}
                      />
                    </div>
                  )}

                  {/* Sliders intuitivos para estudiantes */}
                  <div className={`pt-3 border-t space-y-3.5 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium">Altura techo (m)</span>
                        <span className="font-mono tabular-nums font-medium">{selectedRoom.heightM.toFixed(1)} m</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Altura techo slider"
                        min={2.2}
                        max={12}
                        step={0.1}
                        value={Math.min(12, selectedRoom.heightM)}
                        onChange={(e) => {
                          const nextH = Number(e.target.value);
                          updateSelectedRoom({
                            heightM: nextH,
                            mountHeightM: selectedRoom.mountHeightM ? Math.min(nextH, selectedRoom.mountHeightM) : undefined,
                          });
                        }}
                        className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium">Plano de trabajo (m)</span>
                        <span className="font-mono tabular-nums font-medium">{selectedRoom.workPlaneM.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Plano de trabajo slider"
                        min={0}
                        max={1.4}
                        step={0.05}
                        value={selectedRoom.workPlaneM}
                        onChange={(e) => updateSelectedRoom({ workPlaneM: Number(e.target.value) })}
                        className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Superficies y Ambiente: Techo, Paredes, Piso (Claro/Medio/Oscuro) + Limpieza (Limpio/Normal/Sucio) */}
                  <div className={`pt-3.5 border-t space-y-3 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold tracking-[-0.01em]">Superficies y Ambiente</span>
                      <span className={`text-[10.5px] ${mutedText}`}>IRAM-AADL</span>
                    </div>

                    {([
                      { key: 'ceiling' as SurfaceKind, label: 'Techo', value: selectedRoom.reflectanceCeiling },
                      { key: 'wall' as SurfaceKind, label: 'Paredes', value: selectedRoom.reflectanceWall },
                      { key: 'floor' as SurfaceKind, label: 'Piso', value: selectedRoom.reflectanceFloor ?? 0.2 },
                    ]).map((surf) => {
                      const activeTone = getSurfaceToneFromReflectance(surf.key, surf.value);
                      const presets = SURFACE_TONE_PRESETS[surf.key];
                      const activePreset = presets.find((p) => p.id === activeTone) ?? presets[1];
                      return (
                        <div key={surf.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-medium">{surf.label}</span>
                            <span className={`tabular-nums text-[11px] font-medium ${mutedText}`}>
                              ρ {activePreset.reflectance.toFixed(2).replace('.', ',')}
                            </span>
                          </div>
                          <div
                            role="radiogroup"
                            aria-label={`Color de ${surf.label.toLowerCase()}`}
                            className={`grid grid-cols-3 p-0.5 rounded-xl border ${
                              isDark ? 'bg-white/[0.05] border-white/[0.08]' : 'bg-[#F2F3F7] border-black/[0.05]'
                            }`}
                          >
                            {presets.map((preset) => {
                              const isActive = activeTone === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isActive}
                                  onClick={() => {
                                    const nextRefl = getReflectanceForSurfaceTone(surf.key, preset.id);
                                    if (surf.key === 'ceiling') updateSelectedRoom({ reflectanceCeiling: nextRefl });
                                    else if (surf.key === 'wall') updateSelectedRoom({ reflectanceWall: nextRefl });
                                    else updateSelectedRoom({ reflectanceFloor: nextRefl });
                                  }}
                                  className={`py-1.5 px-2 rounded-[10px] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all ${
                                    isActive
                                      ? isDark
                                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                                        : 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                                      : `${mutedText} hover:opacity-100`
                                  }`}
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15 dark:border-white/20"
                                    style={{ backgroundColor: isDark ? preset.swatchDark : preset.swatchLight }}
                                  />
                                  <span>{preset.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {/* Estado del ambiente (Factor de Mantenimiento FM) */}
                    {(() => {
                      const activeCleanliness: EnvironmentCleanliness = getCleanlinessFromMaintenanceFactor(
                        selectedRoom.maintenanceFactor
                      );
                      const activeCleanPreset =
                        CLEANLINESS_PRESETS.find((c) => c.id === activeCleanliness) ?? CLEANLINESS_PRESETS[1];
                      return (
                        <div className="space-y-1.5 pt-0.5">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-medium">Estado del ambiente</span>
                            <span className={`tabular-nums text-[11px] font-medium ${mutedText}`}>
                              FM {activeCleanPreset.maintenanceFactor.toFixed(2).replace('.', ',')}
                            </span>
                          </div>
                          <div
                            role="radiogroup"
                            aria-label="Estado de limpieza del ambiente"
                            className={`grid grid-cols-3 p-0.5 rounded-xl border ${
                              isDark ? 'bg-white/[0.05] border-white/[0.08]' : 'bg-[#F2F3F7] border-black/[0.05]'
                            }`}
                          >
                            {CLEANLINESS_PRESETS.map((preset) => {
                              const isActive = activeCleanliness === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isActive}
                                  onClick={() =>
                                    updateSelectedRoom({
                                      maintenanceFactor: getMaintenanceFactorForCleanliness(preset.id),
                                    })
                                  }
                                  className={`py-1.5 px-2 rounded-[10px] text-[11px] font-medium transition-all ${
                                    isActive
                                      ? isDark
                                        ? 'bg-[#2C2C2E] text-white shadow-sm'
                                        : 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                                      : `${mutedText} hover:opacity-100`
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {selectedRoom.shape !== 'rect' && selectedRoom.shape !== 'custom_poly' && (
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <label>
                        <span className={`text-[11px] font-medium ${mutedText}`}>Recorte X</span>
                        <input type="number" inputMode="decimal" step="0.05" min={0.2} max={0.7} value={selectedRoom.cutWidthFrac} onChange={(e) => updateSelectedRoom({ cutWidthFrac: Number(e.target.value) || 0.45 })} className={inputCls} />
                      </label>
                      <label>
                        <span className={`text-[11px] font-medium ${mutedText}`}>Recorte Y</span>
                        <input type="number" inputMode="decimal" step="0.05" min={0.2} max={0.7} value={selectedRoom.cutDepthFrac} onChange={(e) => updateSelectedRoom({ cutDepthFrac: Number(e.target.value) || 0.45 })} className={inputCls} />
                      </label>
                    </div>
                  )}

                  <RoomPolygonEditor2D
                    room={selectedRoom}
                    isDark={isDark}
                    onUpdateVertices={(verts, convert) => {
                      let maxX = 2, maxY = 2;
                      for (const v of verts) {
                        maxX = Math.max(maxX, v.x);
                        maxY = Math.max(maxY, v.y);
                      }
                      updateSelectedRoom({
                        shape: convert ? 'custom_poly' : selectedRoom.shape,
                        customVertices: verts,
                        lengthM: Number(Math.max(2, maxX).toFixed(1)),
                        widthM: Number(Math.max(2, maxY).toFixed(1)),
                      });
                    }}
                  />
                </div>
              )}

              {/* PESTAÑA 2: LUMINARIAS */}
              {inspectorTab === 'luminaires' && (
                <div className="space-y-4">
                  {/* Resumen rápido 2x2 de la luminaria seleccionada */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className={`px-3 py-2 rounded-2xl border ${innerCardCls}`}>
                      <div className={`text-[10.5px] ${mutedText}`}>Flujo luminoso</div>
                      <div className="text-[13px] font-semibold tabular-nums mt-0.5">{selectedFixture.lumens} lm</div>
                    </div>
                    <div className={`px-3 py-2 rounded-2xl border ${innerCardCls}`}>
                      <div className={`text-[10.5px] ${mutedText}`}>Potencia · Color</div>
                      <div className="text-[13px] font-semibold tabular-nums mt-0.5">{selectedFixture.watts} W · {selectedFixture.kelvin}K</div>
                    </div>
                  </div>

                  {/* Acciones rápidas: + Centro, Vaciar */}
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-[11px] font-semibold ${mutedText}`}>
                      Colocadas ({selectedRoomLums.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleAddCenterLuminaire}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${subtleBtn}`}
                        title="Agregar una luminaria manual al centro del recinto"
                      >
                        + Centro
                      </button>
                      {selectedRoomLums.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearRoomLuminaires}
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                            isDark ? 'bg-[#FF453A]/15 border-[#FF453A]/30 text-[#FF453A]' : 'bg-red-50 border-red-200 text-[#DC2626]'
                          }`}
                        >
                          Vaciar
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Categorías y Modelo */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {CATEGORY_TABS.map((ct) => (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => setLumCategory(ct.id)}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium border transition-colors ${
                            lumCategory === ct.id ? activePillBtn : subtleBtn
                          }`}
                        >
                          {ct.label}
                        </button>
                      ))}
                    </div>

                    <label className="block text-xs">
                      <span className={`text-[11px] font-medium ${mutedText}`}>Modelo de luminaria</span>
                      <select value={selectedRoom.luminaireId} onChange={(e) => updateSelectedRoom({ luminaireId: e.target.value })} className={inputCls}>
                        {filteredCatalog.map((f) => (
                          <option key={f.id} value={f.id}>
                            [{f.code}] {f.brand} · {f.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <input
                        ref={iesInputRef}
                        type="file"
                        accept=".ies,.IES,text/plain"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const spec = parseIesFile(await file.text(), file.name);
                            addLightingCustomFixture(spec);
                            updateSelectedRoom({ luminaireId: spec.id });
                            showToast(`Fotometría .IES importada: ${spec.name}`, 'success');
                          } catch (err) {
                            showToast((err as Error).message || 'Archivo .IES inválido', 'error');
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => iesInputRef.current?.click()}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors ${subtleBtn}`}
                      >
                        <Upload className="w-3 h-3" /> Importar .IES
                      </button>
                      {selectedRoomLums.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const baseLums = selectedRoom.placementMode === 'manual' ? (selectedRoom.manualLuminaires || []) : selectedRoomLums;
                            updateSelectedRoom({
                              placementMode: 'manual',
                              manualLuminaires: baseLums.map((l) => ({
                                ...l,
                                fixtureId: selectedFixture.id,
                                watts: selectedFixture.watts,
                                lumens: selectedFixture.lumens,
                                kelvin: selectedFixture.kelvin,
                                beamAngleDeg: selectedFixture.beamAngleDeg,
                                shape: selectedFixture.shape,
                              })),
                            });
                            showToast('Modelo aplicado a todas las luminarias', 'success');
                          }}
                          className="text-[11px] font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline"
                        >
                          Aplicar a todas
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sliders Apple limpios: Altura de Montaje + Nivel Objetivo */}
                  <div className={`pt-3 border-t space-y-3.5 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium">Altura de montaje</span>
                        <span className="font-mono tabular-nums font-medium">{effectiveMountH.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Altura de montaje slider"
                        min={Number((selectedRoom.workPlaneM + 0.5).toFixed(2))}
                        max={selectedRoom.heightM}
                        step="0.05"
                        value={effectiveMountH}
                        onChange={(e) => {
                          const nextZ = Number(e.target.value);
                          updateSelectedRoom({
                            mountHeightM: nextZ,
                            ...(selectedRoom.placementMode === 'manual'
                              ? { manualLuminaires: (selectedRoom.manualLuminaires || []).map((l) => ({ ...l, z: nextZ })) }
                              : {}),
                          });
                        }}
                        className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium">Nivel objetivo</span>
                        <span className="font-mono tabular-nums font-medium">{selectedRoom.targetLux} lx</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Nivel objetivo lux slider"
                        min={100}
                        max={1000}
                        step={50}
                        value={Math.min(1000, Math.max(100, selectedRoom.targetLux))}
                        onChange={(e) => updateSelectedRoom({ targetLux: Number(e.target.value) })}
                        className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                      />
                    </div>

                    <label className="block text-xs">
                      <span className={`text-[11px] font-medium ${mutedText}`}>Método de optimización</span>
                      <select
                        aria-label="Método de Optimización"
                        value={selectedRoom.method}
                        onChange={(e) => updateSelectedRoom({ method: e.target.value as PlacementMethod })}
                        className={inputCls}
                      >
                        {PLACEMENT_METHOD_META.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Posición individual */}
                  <div className={`pt-3 border-t space-y-2 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                    <div className={`text-[11px] font-semibold ${mutedText}`}>
                      Ubicación individual
                    </div>
                    {selectedRoomLums.length === 0 ? (
                      <div className={`text-[11.5px] p-3 rounded-2xl border ${innerCardCls} ${mutedText}`}>
                        Sin luminarias.
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1 max-h-24 overflow-y-auto pr-0.5">
                          {selectedRoomLums.map((lum, i) => {
                            const active = lum.id === selectedLuminaireId;
                            const spec = getFixture(lum.fixtureId);
                            return (
                              <div
                                key={lum.id}
                                onClick={() => setSelectedLuminaireId(lum.id)}
                                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] cursor-pointer font-mono tabular-nums transition-colors ${
                                  active
                                    ? isDark ? 'bg-[#0A84FF]/15 border-[#0A84FF] font-semibold' : 'bg-[#0071E3]/10 border-[#0071E3] font-semibold'
                                    : innerCardCls
                                }`}
                              >
                                <span className="truncate flex items-center gap-1.5">
                                  <span className="truncate">#{i + 1} · {spec.code} ({lum.x}, {lum.y})</span>
                                  {lum.circuitId && (
                                    <span
                                      className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold shrink-0 ${
                                        lum.circuitId === 'C1'
                                          ? isDark ? 'bg-[#FF9F0A]/18 text-[#FF9F0A]' : 'bg-amber-100/90 text-[#B45309]'
                                          : isDark ? 'bg-[#0A84FF]/18 text-[#2997FF]' : 'bg-blue-100/90 text-[#0066CC]'
                                      }`}
                                    >
                                      {lum.circuitId}
                                    </span>
                                  )}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Eliminar luminaria ${i + 1}`}
                                  onClick={(e) => { e.stopPropagation(); handleDeleteManualLuminaire(lum.id); }}
                                  className="text-[#DC2626] dark:text-[#FF453A] opacity-70 hover:opacity-100 shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                        {(() => {
                          const selLum = selectedRoomLums.find((l) => l.id === selectedLuminaireId) || selectedRoomLums[0];
                          if (!selLum) return null;
                          const rot = selLum.rotationDeg ?? 0;
                          const cId = selLum.circuitId || 'C1';
                          return (
                            <div className="space-y-2 pt-1">
                              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                                <label>
                                  <span className={mutedText}>X (m)</span>
                                  <input type="number" step="0.25" value={selLum.x} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { x: Number(e.target.value) || 0 })} className={inputCls} />
                                </label>
                                <label>
                                  <span className={mutedText}>Y (m)</span>
                                  <input type="number" step="0.25" value={selLum.y} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { y: Number(e.target.value) || 0 })} className={inputCls} />
                                </label>
                                <label>
                                  <span className={mutedText}>Z (m)</span>
                                  <input type="number" step="0.1" min={selectedRoom.workPlaneM + 0.5} max={selectedRoom.heightM} value={selLum.z} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { z: Number(e.target.value) || effectiveMountH })} className={inputCls} />
                                </label>
                              </div>
                              <div className="flex items-center justify-between gap-1 text-[11px]">
                                <span className={mutedText}>Orientación</span>
                                <div className="flex items-center gap-1">
                                  {[0, 45, 90].map((deg) => (
                                    <button
                                      key={deg}
                                      type="button"
                                      onClick={() => handleUpdateManualLuminaire(selLum.id, { rotationDeg: deg })}
                                      className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-medium ${
                                        rot === deg ? activePillBtn : subtleBtn
                                      }`}
                                    >
                                      {deg}°
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-1 text-[11px]">
                                <span className={mutedText}>Circuito</span>
                                <div className="flex items-center gap-1">
                                  {(['C1', 'C2', 'C3'] as CircuitZoneId[]).map((cid) => (
                                    <button
                                      key={cid}
                                      type="button"
                                      onClick={() => handleUpdateManualLuminaire(selLum.id, { circuitId: cid })}
                                      className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-medium ${
                                        cId === cid ? activePillBtn : subtleBtn
                                      }`}
                                    >
                                      {cid}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* PESTAÑA 3: VENTANAS */}
              {inspectorTab === 'windows' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`text-[12px] font-semibold`}>Ventanas y luz natural</span>
                    <button
                      type="button"
                      onClick={addWindow}
                      className={`px-3 py-1 rounded-full text-white text-[11.5px] font-medium flex items-center gap-1 ${
                        isDark ? 'bg-[#0A84FF] hover:bg-[#2997FF]' : 'bg-[#0071E3] hover:bg-[#0077ED]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" /> Ventana
                    </button>
                  </div>

                  <div className={`p-3 rounded-2xl border space-y-2.5 text-xs ${innerCardCls}`}>
                    <label className="block">
                      <span className={`text-[11px] font-medium ${mutedText}`}>Condición solar / cielo</span>
                      <select
                        value={daylight.scenario}
                        onChange={(e) => setDaylight((prev) => ({ ...prev, scenario: e.target.value as DaylightScenario }))}
                        className={inputCls}
                      >
                        {DAYLIGHT_SCENARIOS.map((sc) => (
                          <option key={sc.id} value={sc.id}>{sc.name}</option>
                        ))}
                      </select>
                    </label>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className={`flex items-center gap-1 ${mutedText}`}>
                          <Compass className="w-3.5 h-3.5" /> Norte
                        </span>
                        <span className="font-mono tabular-nums font-medium">{daylight.northAngleDeg}°</span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={15}
                        value={daylight.northAngleDeg}
                        onChange={(e) => setDaylight((prev) => ({ ...prev, northAngleDeg: Number(e.target.value) }))}
                        className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                      />
                    </div>
                  </div>

                  {roomWindows.length === 0 ? (
                    <div className={`text-[12px] leading-relaxed p-3 rounded-2xl border ${innerCardCls} ${mutedText}`}>
                      Agrega ventanas para ver los vanos en 3D y calcular el aporte de luz natural sobre el plano de trabajo.
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {roomWindows.map((win) => {
                          const active = win.id === selectedWindow?.id;
                          const wg = getWindowWorldGeometry(selectedRoom, win, daylight.northAngleDeg);
                          return (
                            <div
                              key={win.id}
                              onClick={() => setSelectedWindowId(win.id)}
                              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11.5px] cursor-pointer transition-colors ${
                                active
                                  ? isDark ? 'bg-[#0A84FF]/15 border-[#0A84FF] font-semibold' : 'bg-[#0071E3]/10 border-[#0071E3] font-semibold'
                                  : innerCardCls
                              }`}
                            >
                              <span className="truncate">
                                {win.name} · <span className={`font-mono text-[10.5px] ${mutedText}`}>M{(win.wallIndex % Math.max(1, localWalls.length)) + 1} · {wg?.areaM2 ?? 0}m²</span>
                              </span>
                              <button
                                type="button"
                                aria-label={`Eliminar ventana ${win.name}`}
                                onClick={(e) => { e.stopPropagation(); removeWindow(win.id); }}
                                className="opacity-60 hover:opacity-100 hover:text-[#DC2626] shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {selectedWindow && (
                        <div className={`p-3 rounded-2xl border grid grid-cols-2 gap-2.5 text-xs ${innerCardCls}`}>
                          <label className="col-span-2">
                            <span className={`text-[11px] font-medium ${mutedText}`}>Muro</span>
                            <select
                              value={selectedWindow.wallIndex % Math.max(1, localWalls.length)}
                              onChange={(e) => updateSelectedWindow({ wallIndex: Number(e.target.value) })}
                              className={inputCls}
                            >
                              {localWalls.map((pt, idx) => {
                                const nxt = localWalls[(idx + 1) % localWalls.length];
                                const len = Math.hypot(nxt.x - pt.x, nxt.y - pt.y).toFixed(1);
                                return (
                                  <option key={idx} value={idx}>Muro M{idx + 1} ({len} m)</option>
                                );
                              })}
                            </select>
                          </label>
                          <div className="col-span-2 space-y-1">
                            <div className="flex items-center justify-between text-[11.5px]">
                              <span className={mutedText}>Posición en muro</span>
                              <span className="font-mono tabular-nums">{Math.round(selectedWindow.offsetFrac * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0.1}
                              max={0.9}
                              step="0.05"
                              value={selectedWindow.offsetFrac}
                              onChange={(e) => updateSelectedWindow({ offsetFrac: Number(e.target.value) })}
                              className="w-full accent-[#0071E3] dark:accent-[#0A84FF] cursor-pointer"
                            />
                          </div>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Ancho (m)</span>
                            <input type="number" step="0.2" min={0.4} max={12} value={selectedWindow.widthM} onChange={(e) => updateSelectedWindow({ widthM: Math.max(0.4, Number(e.target.value) || 1.5) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Alto (m)</span>
                            <input type="number" step="0.1" min={0.4} max={4} value={selectedWindow.heightM} onChange={(e) => updateSelectedWindow({ heightM: Math.max(0.4, Number(e.target.value) || 1.4) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Antepecho (m)</span>
                            <input type="number" step="0.1" min={0.1} max={3} value={selectedWindow.sillHeightM} onChange={(e) => updateSelectedWindow({ sillHeightM: Math.max(0.1, Number(e.target.value) || 0.9) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Vidrio</span>
                            <select value={selectedWindow.transmittance} onChange={(e) => updateSelectedWindow({ transmittance: Number(e.target.value) })} className={inputCls}>
                              {GLASS_PRESETS.map((gp) => (
                                <option key={gp.id} value={gp.transmittance}>{gp.name}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* PESTAÑA 4: OBSTÁCULOS 3D Y SOMBRAS (mantenida y optimizada para estudiantes) */}
              {inspectorTab === 'obstacles' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-[12px] font-semibold block">Agregar obstáculo 3D</span>
                    <div className="flex flex-wrap gap-1.5">
                      {OBSTACLE_PRESETS.map((preset) => (
                        <button
                          key={preset.kind}
                          type="button"
                          onClick={() => addObstacle(preset.kind)}
                          className={`px-2.5 py-1.5 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors ${subtleBtn}`}
                        >
                          <Plus className="w-3 h-3" /> {preset.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {roomObstacles.length === 0 ? (
                    <div className={`text-[12px] leading-relaxed p-3 rounded-2xl border ${innerCardCls} ${mutedText}`}>
                      Agrega estanterías, columnas, vigas o mesas para evaluar sombras reales en el mapa de lux. Puedes arrastrarlos directamente en la vista 3D.
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {roomObstacles.map((obs) => {
                          const active = obs.id === selectedObstacle?.id;
                          return (
                            <div
                              key={obs.id}
                              onClick={() => setSelectedObstacleId(obs.id)}
                              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11.5px] cursor-pointer transition-colors ${
                                active
                                  ? isDark ? 'bg-[#0A84FF]/15 border-[#0A84FF] font-semibold' : 'bg-[#0071E3]/10 border-[#0071E3] font-semibold'
                                  : innerCardCls
                              }`}
                            >
                              <div className="truncate flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: obs.color || '#94a3b8' }} />
                                <span className="truncate">{obs.name}</span>
                                <span className={`text-[10px] font-mono ${mutedText}`}>
                                  ({obs.lengthX}×{obs.widthY}×{obs.heightZ}m)
                                </span>
                              </div>
                              <button
                                type="button"
                                aria-label={`Eliminar obstáculo ${obs.name}`}
                                onClick={(e) => { e.stopPropagation(); removeObstacle(obs.id); }}
                                className="opacity-60 hover:opacity-100 hover:text-[#DC2626] shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {selectedObstacle && (
                        <div className={`p-3 rounded-2xl border grid grid-cols-2 gap-2.5 text-xs ${innerCardCls}`}>
                          <label className="col-span-2">
                            <span className={`text-[11px] font-medium ${mutedText}`}>Nombre</span>
                            <input value={selectedObstacle.name} onChange={(e) => updateSelectedObstacle({ name: e.target.value })} className={inputCls} />
                          </label>
                          <label className="col-span-2">
                            <span className={`text-[11px] font-medium ${mutedText}`}>Tipo</span>
                            <select
                              value={selectedObstacle.kind}
                              onChange={(e) => {
                                const k = e.target.value as ObstacleKind;
                                const p = OBSTACLE_PRESETS.find((x) => x.kind === k);
                                updateSelectedObstacle({ kind: k, color: p?.color || selectedObstacle.color });
                              }}
                              className={inputCls}
                            >
                              {OBSTACLE_PRESETS.map((p) => <option key={p.kind} value={p.kind}>{p.label}</option>)}
                            </select>
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Pos X (m)</span>
                            <input type="number" step="0.2" min={0} max={selectedRoom.lengthM} value={selectedObstacle.x} onChange={(e) => updateSelectedObstacle({ x: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Pos Y (m)</span>
                            <input type="number" step="0.2" min={0} max={selectedRoom.widthM} value={selectedObstacle.y} onChange={(e) => updateSelectedObstacle({ y: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Largo X (m)</span>
                            <input type="number" step="0.2" min={0.15} max={selectedRoom.lengthM} value={selectedObstacle.lengthX} onChange={(e) => updateSelectedObstacle({ lengthX: Math.max(0.15, Number(e.target.value) || 0.5) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Ancho Y (m)</span>
                            <input type="number" step="0.2" min={0.15} max={selectedRoom.widthM} value={selectedObstacle.widthY} onChange={(e) => updateSelectedObstacle({ widthY: Math.max(0.15, Number(e.target.value) || 0.5) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Base Z0 (m)</span>
                            <input type="number" step="0.2" min={0} max={selectedRoom.heightM} value={selectedObstacle.baseZ} onChange={(e) => updateSelectedObstacle({ baseZ: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                          </label>
                          <label>
                            <span className={`text-[11px] font-medium ${mutedText}`}>Altura H (m)</span>
                            <input type="number" step="0.2" min={0.2} max={18} value={selectedObstacle.heightZ} onChange={(e) => updateSelectedObstacle({ heightZ: Math.max(0.2, Number(e.target.value) || 1) })} className={inputCls} />
                          </label>
                          <label className="col-span-2 flex items-center gap-2 pt-1 cursor-pointer text-[11.5px]">
                            <input type="checkbox" checked={selectedObstacle.castsShadow} onChange={(e) => updateSelectedObstacle({ castsShadow: e.target.checked })} className="rounded accent-[#0071E3]" />
                            <span>Proyecta sombra fotométrica 3D</span>
                          </label>
                          <label className="col-span-2 flex items-center gap-2 cursor-pointer text-[11.5px]">
                            <input type="checkbox" checked={selectedObstacle.blocksLuminaire} onChange={(e) => updateSelectedObstacle({ blocksLuminaire: e.target.checked })} className="rounded accent-[#0071E3]" />
                            <span>Impide montar luminarias encima</span>
                          </label>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </MobileBottomSheet>
        )}
      </div>
    </div>
  );
};
