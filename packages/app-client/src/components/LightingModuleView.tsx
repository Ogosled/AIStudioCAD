import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Undo2, Redo2, Upload, LayoutGrid } from 'lucide-react';
import {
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
  Sparkles,
  Crosshair,
  ChevronDown,
} from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { auditLightingRoomsAea } from '../sizing/aea90364Engine';
import {
  AMBIENT_PRESETS,
  DAYLIGHT_SCENARIOS,
  GLASS_PRESETS,
  LUMINAIRE_CATALOG,
  OBSTACLE_PRESETS,
  PLACEMENT_METHOD_META,
  ROOM_SHAPE_META,
  createDefaultDaylightConfig,
  createDefaultRooms,
  type DaylightConfig,
  type DaylightScenario,
  type LightingRoom,
  type LuminaireCategory,
  type ObstacleKind,
  type PlacementMethod,
  type PlacedLuminaire,
  type RoomObstacle,
  type RoomShape,
  type RoomWindow,
} from '../lighting/lightingTypes';
import {
  autoPlaceAllRooms,
  autoPlaceLuminairesForRoom,
  buildRoomPolygon,
  computePhotometricGrid,
  createManualLuminaire,
  buildLightingPanelNetlist,
  getEffectiveMountHeight,
  getFixture,
  getRoomBounds,
  getRoomLocalPolygon,
  getWindowWorldGeometry,
} from '../lighting/lightingEngine';
import { Lighting3DCanvas } from '../lighting/Lighting3DCanvas';
import { parseIesFile } from '../lighting/iesParser';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { showToast } from '../utils/toastBus';
import { RoomPolygonEditor2D } from '../lighting/RoomPolygonEditor2D';
import {
  buildAutoReportDraft,
  buildAutoReportTexts,
  type LightingReportDocument,
} from '../lighting/lightingReportData';
import { LightingReportView } from '../lighting/LightingReportView';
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

  const addRoomMenuRef = useRef<HTMLDivElement>(null);
  const envMenuRef = useRef<HTMLDivElement>(null);
  const iesInputRef = useRef<HTMLInputElement>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [selectedObstacleId, setSelectedObstacleId] = useState<string | null>(null);
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [selectedLuminaireId, setSelectedLuminaireId] = useState<string | null>(null);
  const [lumCategory, setLumCategory] = useState<'all' | LuminaireCategory>('all');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('room');
  const [placeMode, setPlaceMode] = useState<boolean>(false);
  const [addRoomMenuOpen, setAddRoomMenuOpen] = useState<boolean>(false);
  const [envMenuOpen, setEnvMenuOpen] = useState<boolean>(false);
  const [kpiDetailsOpen, setKpiDetailsOpen] = useState<boolean>(false);
  const [controlsOpen, setControlsOpen] = useState<boolean>(
    () => (typeof window === 'undefined' ? false : window.innerWidth >= 1280)
  );

  useDismissiblePopover('lighting-add-room', addRoomMenuOpen, () => setAddRoomMenuOpen(false), addRoomMenuRef);
  useDismissiblePopover('lighting-env-menu', envMenuOpen, () => setEnvMenuOpen(false), envMenuRef);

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
  const luminaires = useMemo(() => autoPlaceAllRooms(rooms), [rooms]);
  const summary = useMemo(() => computePhotometricGrid(rooms, luminaires, daylight), [rooms, luminaires, daylight]);
  const audits = useMemo(() => auditLightingRoomsAea(rooms, luminaires, 25), [rooms, luminaires]);
  const selStats = summary.rooms.find((s) => s.roomId === selectedRoom?.id);
  const selectedRoomLums = useMemo(
    () => (selectedRoom ? luminaires.filter((l) => l.roomId === selectedRoom.id) : []),
    [luminaires, selectedRoom]
  );

  // Sincronizar textos de Memoria automáticamente si aún no fueron editados manualmente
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
    const heightM = Math.max(2.2, opts?.heightM ?? 3.4);
    const luminaireId = heightM >= 5 ? 'highbay-150' : 'panel-led-40';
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
      mountHeightM: Number(Math.max(1.35, heightM - 0.1).toFixed(2)),
      cutWidthFrac: 0.45,
      cutDepthFrac: 0.45,
      ...(defaultCustomVerts ? { customVertices: defaultCustomVerts } : {}),
      targetLux: opts?.targetLux ?? 300,
      maintenanceFactor: 0.8,
      reflectanceCeiling: 0.7,
      reflectanceWall: 0.5,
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
    setAddRoomMenuOpen(false);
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
      // Garantizar punto interior en L/U/T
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
    const optimized = autoPlaceLuminairesForRoom({ ...selectedRoom, placementMode: 'auto' });
    updateSelectedRoom({ placementMode: 'manual', manualLuminaires: optimized });
    setSelectedLuminaireId(optimized[0]?.id || null);
    setPlaceMode(false);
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
      widthM: 2.2,
      sillHeightM: 1.0,
      heightM: Math.min(1.5, Math.max(0.6, selectedRoom.heightM - 1.3)),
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
      />
    );
  }

  if (lightingTab === 'report_plan') {
    if (rooms.length === 0) {
      return (
        <div className={`flex flex-1 items-center justify-center p-6 ${isDark ? 'bg-slate-950 text-slate-200' : 'bg-slate-50 text-slate-800'}`}>
          <div className={`max-w-md w-full rounded-2xl border p-6 text-center space-y-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-lg'}`}>
            <Lightbulb className="w-8 h-8 text-amber-400 mx-auto" />
            <h3 className="font-bold text-base">Sin recintos creados aún</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Crea primero al menos un recinto en Estudio 3D para generar la Memoria Técnica y el Plano IRAM 2010.
            </p>
            <button
              type="button"
              onClick={() => setLightingTab('studio3d')}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Ir a Estudio 3D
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

  const inputCls = `mt-0.5 w-full px-2 py-1 rounded-lg border font-mono text-xs ${
    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
  }`;

  if (rooms.length === 0) {
    return (
      <div className={`flex flex-1 items-center justify-center p-4 overflow-y-auto animate-view-enter ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <div className={`max-w-lg w-full rounded-2xl border p-6 shadow-2xl space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">Nuevo Espacio de Iluminación</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Crea el recinto en blanco para ubicar luminarias manualmente o con optimización automática.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="col-span-2">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Nombre del recinto:</span>
              <input value={wizardName} onChange={(e) => setWizardName(e.target.value)} className={inputCls} />
            </label>
            <label>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Forma en planta:</span>
              <select value={wizardShape} onChange={(e) => setWizardShape(e.target.value as RoomShape)} className={inputCls}>
                {ROOM_SHAPE_META.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ambiente (IRAM):</span>
              <select value={wizardLux} onChange={(e) => setWizardLux(Number(e.target.value))} className={inputCls}>
                {AMBIENT_PRESETS.map((p) => (
                  <option key={p.id} value={p.lux}>{p.name} ({p.lux} lx)</option>
                ))}
              </select>
            </label>
            {wizardShape !== 'custom_poly' && (
              <>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Largo X (m):</span>
                  <input type="number" step="0.5" min={2} max={50} value={wizardLen} onChange={(e) => setWizardLen(Math.max(2, Number(e.target.value) || 4))} className={inputCls} />
                </label>
                <label>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ancho Y (m):</span>
                  <input type="number" step="0.5" min={2} max={50} value={wizardWid} onChange={(e) => setWizardWid(Math.max(2, Number(e.target.value) || 4))} className={inputCls} />
                </label>
              </>
            )}
            <label className={wizardShape === 'custom_poly' ? 'col-span-2' : ''}>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Altura Techo Z (m):</span>
              <input type="number" step="0.2" min={2.2} max={18} value={wizardHeight} onChange={(e) => setWizardHeight(Math.max(2.2, Number(e.target.value) || 3))} className={inputCls} />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => addRoom(wizardShape, {
                name: wizardName,
                lengthM: wizardLen,
                widthM: wizardWid,
                heightM: wizardHeight,
                targetLux: wizardLux,
              })}
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Crear Espacio
            </button>
            <button
              type="button"
              onClick={loadSampleProject}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cargar ejemplo de muestra
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 overflow-hidden animate-view-enter ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Barra Superior Limpia: Recintos + Colocación Manual / Optimización + Ambiente + Panel */}
      <div className={`flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b shrink-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1">
            {rooms.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  r.id === selectedRoom?.id
                    ? 'bg-sky-600 text-white border-sky-400'
                    : isDark
                      ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                }`}
                onClick={() => {
                  setSelectedRoomId(r.id);
                  setSelectedObstacleId(r.obstacles?.[0]?.id || null);
                  setSelectedWindowId(r.windows?.[0]?.id || null);
                  setSelectedLuminaireId(null);
                }}
              >
                <span>{r.name}</span>
                <button
                  type="button"
                  aria-label={`Eliminar ${r.name}`}
                  onClick={(e) => { e.stopPropagation(); removeRoom(r.id); }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-300"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          {/* + Espacio desplegable */}
          <div ref={addRoomMenuRef} className="relative">
            <button
              type="button"
              onClick={() => { setAddRoomMenuOpen((v) => !v); setEnvMenuOpen(false); }}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                isDark ? 'bg-slate-800 border-slate-700 text-emerald-400 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-emerald-700 hover:bg-slate-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Espacio <ChevronDown className="w-3 h-3" />
            </button>
            {addRoomMenuOpen && (
              <div className={`absolute left-0 top-full mt-1 w-44 rounded-xl border shadow-2xl p-1.5 space-y-0.5 z-40 text-xs ${
                isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
              }`}>
                {ROOM_SHAPE_META.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addRoom(s.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-between ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span>+ {s.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={() => setPlaceMode((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
              placeMode
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                : isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
            }`}
            title="Activar o desactivar colocación manual al clic en el recinto"
          >
            <Crosshair className="w-3.5 h-3.5" /> Colocar Manual
          </button>

          <button
            type="button"
            onClick={handleOptimizePlacement}
            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition"
            title="Distribuir luminarias automáticamente según modelo, altura, obstáculos y norma"
          >
            <Sparkles className="w-3.5 h-3.5" /> Optimizar Colocación
          </button>

          {/* Ambiente / Ventanas / Obstáculos agrupado */}
          <div ref={envMenuRef} className="relative">
            <button
              type="button"
              onClick={() => { setEnvMenuOpen((v) => !v); setAddRoomMenuOpen(false); }}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {daylight.scenario === 'night' ? <Moon className="w-3.5 h-3.5 text-indigo-400" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
              <span className="hidden sm:inline">Ambiente</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {envMenuOpen && (
              <div className={`absolute right-0 top-full mt-1 w-60 rounded-xl border shadow-2xl p-2.5 space-y-2 z-40 text-xs ${
                isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
              }`}>
                <label className="block">
                  <span className={`text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Escenario Luz Natural:</span>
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
                  <span className={`text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Norte (°):</span>
                  <input
                    type="number"
                    step="15"
                    min={-180}
                    max={180}
                    value={daylight.northAngleDeg}
                    onChange={(e) => setDaylight((prev) => ({ ...prev, northAngleDeg: Number(e.target.value) || 0 }))}
                    className={`w-20 px-2 py-0.5 rounded border font-mono text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDaylight((prev) => ({ ...prev, artificialLightsOn: !prev.artificialLightsOn }))}
                  className={`w-full px-2 py-1.5 rounded-lg border text-[11px] font-bold ${
                    daylight.artificialLightsOn
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-400'
                      : isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-300 text-slate-600'
                  }`}
                >
                  Luz Artificial: {daylight.artificialLightsOn ? 'ON' : 'OFF'}
                </button>
                <div className={`p-2 rounded-lg border space-y-1.5 ${
                  daylight.emergencyMode
                    ? 'bg-red-950/30 border-red-500/40'
                    : isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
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
                    className={`w-full px-2 py-1 rounded-md border text-[11px] font-bold flex items-center justify-between ${
                      daylight.emergencyMode
                        ? 'bg-red-600/20 border-red-500/60 text-red-400'
                        : isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    <span>Modo Emergencia (Corte Red)</span>
                    <span>{daylight.emergencyMode ? 'ACTIVO' : 'OFF'}</span>
                  </button>
                  {daylight.emergencyMode && (
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Mín. J 20-27:</span>
                      <select
                        aria-label="Iluminancia mínima emergencia"
                        value={daylight.emergencyMinLux ?? 1}
                        onChange={(e) => setDaylight((prev) => ({ ...prev, emergencyMinLux: Number(e.target.value) as 1 | 5 }))}
                        className={`px-1.5 py-0.5 rounded border font-mono text-[10.5px] ${
                          isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        <option value={1}>1 lx (Vía escape Dec. 351/79)</option>
                        <option value={5}>5 lx (Riesgo / Tablero J 20-27)</option>
                      </select>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/40">
                  <button
                    type="button"
                    onClick={() => { addWindow(); setEnvMenuOpen(false); }}
                    className="px-2 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-[10.5px] font-bold flex items-center justify-center gap-1"
                  >
                    <Columns2 className="w-3 h-3" /> + Ventana
                  </button>
                  <button
                    type="button"
                    onClick={() => { addObstacle('shelf'); setEnvMenuOpen(false); }}
                    className="px-2 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10.5px] font-bold flex items-center justify-center gap-1"
                  >
                    <Package className="w-3 h-3" /> + Obstáculo
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Deshacer"
              disabled={!canLightingUndo}
              onClick={lightingUndo}
              title="Deshacer último cambio (Ctrl+Z)"
              className={`p-1 rounded-lg border text-[11px] font-bold transition ${
                !canLightingUndo
                  ? 'opacity-40 cursor-not-allowed border-slate-700 text-slate-500'
                  : isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Rehacer"
              disabled={!canLightingRedo}
              onClick={lightingRedo}
              title="Rehacer cambio (Ctrl+Y)"
              className={`p-1 rounded-lg border text-[11px] font-bold transition ${
                !canLightingRedo
                  ? 'opacity-40 cursor-not-allowed border-slate-700 text-slate-500'
                  : isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (rooms.length === 0) return;
              const panelNetlist = buildLightingPanelNetlist(rooms, luminaires);
              loadCustomNetlist(panelNetlist, 'panel2d');
              showToast(`Tablero seccional generado (${rooms.length} circuitos)`, 'success');
            }}
            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm transition"
            title="Generar tablero seccional AEA de iluminación en Automación / Tablero 2D"
          >
            <LayoutGrid className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Tablero 2D</span>
          </button>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
              controlsOpen
                ? 'bg-sky-600/20 border-sky-500/50 text-sky-400'
                : isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> {controlsOpen ? 'Ocultar' : 'Parámetros'}
          </button>
        </div>
      </div>

      {/* Área Principal: Controles + Escena 3D Interactiva */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-y-auto lg:overflow-hidden p-2 gap-2">
        {controlsOpen && selectedRoom && (
          <aside className={`w-full lg:w-80 xl:w-[21.5rem] rounded-xl border p-2.5 flex flex-col gap-2.5 overflow-y-auto shrink-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            {/* 4 Sub-pestañas compactas del Inspector 3D */}
            <div className={`grid grid-cols-4 gap-1 p-1 rounded-lg border text-[10.5px] font-bold shrink-0 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              <button
                type="button"
                onClick={() => setInspectorTab('room')}
                className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                  inspectorTab === 'room'
                    ? 'bg-sky-600 text-white'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Box className="w-3 h-3" /> Recinto
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('luminaires')}
                className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                  inspectorTab === 'luminaires'
                    ? 'bg-sky-600 text-white'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-3 h-3" /> Lum.
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('windows')}
                className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                  inspectorTab === 'windows'
                    ? 'bg-cyan-500 text-slate-950'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="w-3 h-3" /> Vent ({roomWindows.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('obstacles')}
                className={`py-1.5 rounded-md flex items-center justify-center gap-1 transition ${
                  inspectorTab === 'obstacles'
                    ? 'bg-amber-500 text-slate-950'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package className="w-3 h-3" /> Obst ({roomObstacles.length})
              </button>
            </div>

            {/* Sub-pestaña 1: Geometría del Recinto + Editor de Espacios No Rectangulares */}
            {inspectorTab === 'room' && (
              <div className="space-y-2.5">
                <div className={`text-[11px] font-bold uppercase ${isDark ? 'text-sky-400' : 'text-sky-600'}`}>
                  1. Geometría y Forma del Espacio
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="col-span-2">
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Nombre del Recinto:</span>
                    <input value={selectedRoom.name} onChange={(e) => updateSelectedRoom({ name: e.target.value })} className={inputCls} />
                  </label>
                  <label>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Forma / Planta:</span>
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
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ambiente (IRAM):</span>
                    <select value={selectedRoom.targetLux} onChange={(e) => updateSelectedRoom({ targetLux: Number(e.target.value) })} className={inputCls}>
                      {AMBIENT_PRESETS.map((p) => <option key={p.id} value={p.lux}>{p.name} ({p.lux} lx)</option>)}
                    </select>
                  </label>
                  {selectedRoom.shape !== 'custom_poly' && (
                    <>
                      <label>
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Largo X (m):</span>
                        <input type="number" step="0.5" min={2} max={50} value={selectedRoom.lengthM} onChange={(e) => updateSelectedRoom({ lengthM: Math.max(2, Number(e.target.value) || 4) })} className={inputCls} />
                      </label>
                      <label>
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ancho Y (m):</span>
                        <input type="number" step="0.5" min={2} max={50} value={selectedRoom.widthM} onChange={(e) => updateSelectedRoom({ widthM: Math.max(2, Number(e.target.value) || 4) })} className={inputCls} />
                      </label>
                    </>
                  )}
                  <label>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Altura Techo Z (m):</span>
                    <input
                      type="number"
                      step="0.2"
                      min={2.2}
                      max={18}
                      value={selectedRoom.heightM}
                      onChange={(e) => {
                        const nextH = Math.max(2.2, Number(e.target.value) || 3);
                        updateSelectedRoom({
                          heightM: nextH,
                          mountHeightM: selectedRoom.mountHeightM ? Math.min(nextH, selectedRoom.mountHeightM) : undefined,
                        });
                      }}
                      className={inputCls}
                    />
                  </label>
                  <label>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Posición X / Y (m):</span>
                    <div className="grid grid-cols-2 gap-1">
                      <input type="number" step="0.5" min={-20} max={60} value={selectedRoom.originX} onChange={(e) => updateSelectedRoom({ originX: Number(e.target.value) || 0 })} className={inputCls} />
                      <input type="number" step="0.5" min={-20} max={60} value={selectedRoom.originY} onChange={(e) => updateSelectedRoom({ originY: Number(e.target.value) || 0 })} className={inputCls} />
                    </div>
                  </label>
                  {selectedRoom.shape !== 'rect' && selectedRoom.shape !== 'custom_poly' && (
                    <>
                      <label>
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Recorte / Sesgo X:</span>
                        <input type="number" step="0.05" min={0.2} max={0.7} value={selectedRoom.cutWidthFrac} onChange={(e) => updateSelectedRoom({ cutWidthFrac: Number(e.target.value) || 0.45 })} className={inputCls} />
                      </label>
                      <label>
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Recorte / Sesgo Y:</span>
                        <input type="number" step="0.05" min={0.2} max={0.7} value={selectedRoom.cutDepthFrac} onChange={(e) => updateSelectedRoom({ cutDepthFrac: Number(e.target.value) || 0.45 })} className={inputCls} />
                      </label>
                    </>
                  )}
                </div>

                {/* Editor Interactivo de Polígono 2D para Cualquier Forma No Rectangular */}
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

            {/* Sub-pestaña 2: Catálogo LED, Colocación Manual y Optimización */}
            {inspectorTab === 'luminaires' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[11px] font-bold uppercase flex items-center gap-1 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                    <Sun className="w-3.5 h-3.5" /> 2. Luminarias ({selectedRoomLums.length})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleAddCenterLuminaire}
                      className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold"
                      title="Agregar una luminaria manual al centro del recinto"
                    >
                      + Centro
                    </button>
                    <button
                      type="button"
                      onClick={handleOptimizePlacement}
                      className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold"
                      title="Optimizar colocación automática"
                    >
                      Optimizar
                    </button>
                    {selectedRoomLums.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearRoomLuminaires}
                        className="px-1.5 py-0.5 rounded bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-400 text-[10px] font-bold"
                        title="Quitar todas las luminarias de este recinto"
                      >
                        Vaciar
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtros rápidos de categoría */}
                <div className="flex flex-wrap gap-1">
                  {CATEGORY_TABS.map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setLumCategory(ct.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border transition ${
                        lumCategory === ct.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>

                <label className="block text-xs">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Modelo Activo (Catálogo {allCatalog.length}):</span>
                  <select value={selectedRoom.luminaireId} onChange={(e) => updateSelectedRoom({ luminaireId: e.target.value })} className={inputCls}>
                    {filteredCatalog.map((f) => (
                      <option key={f.id} value={f.id}>
                        [{f.code}] {f.brand} · {f.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between gap-2">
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
                        showToast(`Fotometría .IES importada: ${spec.name} (${spec.lumens} lm)`, 'success');
                      } catch (err) {
                        showToast((err as Error).message || 'Archivo .IES inválido', 'error');
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => iesInputRef.current?.click()}
                    className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1 ${
                      isDark ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700' : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    }`}
                    title="Cargar curva fotométrica IESNA LM-63 (.ies)"
                  >
                    <Upload className="w-3 h-3" /> Importar .IES
                  </button>
                  {customFixtures.length > 0 && (
                    <span className="text-[10px] text-amber-400 font-mono">
                      {customFixtures.length} .IES cargada{customFixtures.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <div className={`flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[10px] font-mono ${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                  <span><strong className="text-amber-400">{selectedFixture.lumens}</strong> lm · <strong className="text-sky-400">{selectedFixture.watts}</strong> W · {selectedFixture.kelvin}K · {selectedFixture.ipRating}</span>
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
                      }}
                      className="text-sky-400 hover:underline font-sans font-bold"
                    >
                      Aplicar a todas
                    </button>
                  )}
                </div>

                {/* Altura de Montaje sincronizada */}
                <div className={`p-2 rounded-lg border space-y-1 text-xs ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <span className={isDark ? 'text-slate-300 font-semibold' : 'text-slate-700 font-semibold'}>
                      Altura Montaje (m):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const roofH = Number(Math.max(selectedRoom.workPlaneM + 0.5, selectedRoom.heightM - 0.08).toFixed(2));
                        updateSelectedRoom({
                          mountHeightM: roofH,
                          ...(selectedRoom.placementMode === 'manual'
                            ? { manualLuminaires: (selectedRoom.manualLuminaires || []).map((l) => ({ ...l, z: roofH })) }
                            : {}),
                        });
                      }}
                      className="px-1.5 py-0.5 rounded bg-sky-600/20 border border-sky-500/40 text-sky-400 text-[10px] font-bold"
                    >
                      Al techo ({selectedRoom.heightM}m)
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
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
                      className="flex-1 accent-amber-500"
                    />
                    <input
                      type="number"
                      aria-label="Altura de montaje (m)"
                      min={Number((selectedRoom.workPlaneM + 0.5).toFixed(2))}
                      max={selectedRoom.heightM}
                      step="0.1"
                      value={effectiveMountH}
                      onChange={(e) => {
                        const nextZ = Number(e.target.value) || selectedRoom.heightM;
                        updateSelectedRoom({
                          mountHeightM: nextZ,
                          ...(selectedRoom.placementMode === 'manual'
                            ? { manualLuminaires: (selectedRoom.manualLuminaires || []).map((l) => ({ ...l, z: nextZ })) }
                            : {}),
                        });
                      }}
                      className={`w-16 px-1.5 py-1 rounded border font-mono text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                    />
                  </div>
                </div>

                {/* Método compacto para botón Optimizar Colocación */}
                <label className="block text-xs">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Método de Optimización:</span>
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

                {selectedRoom.method === 'task_zone' && (
                  <div className={`grid grid-cols-2 gap-1.5 p-2 rounded-lg border text-[11px] ${isDark ? 'bg-slate-950 border-amber-500/40' : 'bg-amber-50 border-amber-300'}`}>
                    <label>
                      <span className={isDark ? 'text-amber-300' : 'text-amber-700'}>Zona X (0-0.6):</span>
                      <input type="number" step="0.05" min={0.05} max={0.6} value={selectedRoom.taskZone.xFrac} onChange={(e) => updateSelectedRoom({ taskZone: { ...selectedRoom.taskZone, xFrac: Number(e.target.value) } })} className={inputCls} />
                    </label>
                    <label>
                      <span className={isDark ? 'text-amber-300' : 'text-amber-700'}>Zona Y (0-0.6):</span>
                      <input type="number" step="0.05" min={0.05} max={0.6} value={selectedRoom.taskZone.yFrac} onChange={(e) => updateSelectedRoom({ taskZone: { ...selectedRoom.taskZone, yFrac: Number(e.target.value) } })} className={inputCls} />
                    </label>
                  </div>
                )}

                {/* Lista editable de luminarias colocadas */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800/40">
                  <div className={`text-[10.5px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Ubicación Individual ({selectedRoomLums.length})
                  </div>
                  {selectedRoomLums.length === 0 ? (
                    <div className={`text-[11px] p-2 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                      Recinto sin luminarias. Activa <strong>Colocar Manual</strong> y haz clic dentro del recinto o usa <strong>Optimizar Colocación</strong>.
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                        {selectedRoomLums.map((lum, i) => {
                          const active = lum.id === selectedLuminaireId;
                          const spec = getFixture(lum.fixtureId);
                          return (
                            <div
                              key={lum.id}
                              onClick={() => setSelectedLuminaireId(lum.id)}
                              className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border text-[10.5px] cursor-pointer font-mono transition ${
                                active
                                  ? 'bg-sky-500/20 border-sky-400 font-bold'
                                  : isDark ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <span className="truncate">
                                #{i + 1} · {spec.code} ({lum.x}, {lum.y})
                              </span>
                              <button
                                type="button"
                                aria-label={`Eliminar luminaria ${i + 1}`}
                                onClick={(e) => { e.stopPropagation(); handleDeleteManualLuminaire(lum.id); }}
                                className="text-rose-400 hover:text-rose-300 shrink-0"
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
                        return (
                          <div className="space-y-1.5 pt-1">
                            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                              <label>
                                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>X (m):</span>
                                <input type="number" step="0.25" value={selLum.x} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { x: Number(e.target.value) || 0 })} className={inputCls} />
                              </label>
                              <label>
                                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Y (m):</span>
                                <input type="number" step="0.25" value={selLum.y} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { y: Number(e.target.value) || 0 })} className={inputCls} />
                              </label>
                              <label>
                                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Z (m):</span>
                                <input type="number" step="0.1" min={selectedRoom.workPlaneM + 0.5} max={selectedRoom.heightM} value={selLum.z} onChange={(e) => handleUpdateManualLuminaire(selLum.id, { z: Number(e.target.value) || effectiveMountH })} className={inputCls} />
                              </label>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[10.5px]">
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Orientación:</span>
                              <div className="flex items-center gap-1">
                                {[0, 45, 90].map((deg) => (
                                  <button
                                    key={deg}
                                    type="button"
                                    onClick={() => handleUpdateManualLuminaire(selLum.id, { rotationDeg: deg })}
                                    className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${
                                      rot === deg
                                        ? 'bg-sky-600 text-white border-sky-400'
                                        : isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                                    }`}
                                  >
                                    {deg}°
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => handleUpdateManualLuminaire(selLum.id, { rotationDeg: (rot + 90) % 180 })}
                                  className="px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/15 text-amber-400 font-bold text-[10px]"
                                >
                                  +90°
                                </button>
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

            {/* Sub-pestaña 3: Ventanas e Iluminación Natural */}
            {inspectorTab === 'windows' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold uppercase flex items-center gap-1 ${isDark ? 'text-cyan-400' : 'text-cyan-700'}`}>
                    <Columns2 className="w-3.5 h-3.5" /> 3. Ventanas y Luz Natural
                  </span>
                  <button
                    type="button"
                    onClick={addWindow}
                    className="px-2 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10.5px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Ventana
                  </button>
                </div>

                {/* Escenario Diurno Global y Orientación Norte */}
                <div className={`p-2 rounded-lg border space-y-2 text-xs ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <label className="block">
                    <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Escenario Solar / Cielo:</span>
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
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-1 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      <Compass className="w-3.5 h-3.5 text-amber-400" /> Orientación Norte (°):
                    </span>
                    <input
                      type="number"
                      step="15"
                      min={-180}
                      max={180}
                      value={daylight.northAngleDeg}
                      onChange={(e) => setDaylight((prev) => ({ ...prev, northAngleDeg: Number(e.target.value) || 0 }))}
                      className={`w-20 px-2 py-0.5 rounded border font-mono text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                    />
                  </div>
                </div>

                {roomWindows.length === 0 ? (
                  <div className={`text-xs p-2.5 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                    Este recinto no posee ventanas. Agrega una para calcular su aporte de iluminación natural.
                  </div>
                ) : (
                  <>
                    <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                      {roomWindows.map((win) => {
                        const active = win.id === selectedWindow?.id;
                        const wg = getWindowWorldGeometry(selectedRoom, win, daylight.northAngleDeg);
                        return (
                          <div
                            key={win.id}
                            onClick={() => setSelectedWindowId(win.id)}
                            className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] cursor-pointer transition ${
                              active
                                ? 'bg-cyan-500/20 border-cyan-400 font-bold'
                                : isDark ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="truncate">
                              <span>{win.name}</span>{' '}
                              <span className={`text-[9.5px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                M{(win.wallIndex % Math.max(1, localWalls.length)) + 1} · {wg?.orientation ?? 'N'} · {wg?.areaM2 ?? 0} m²
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Eliminar ventana ${win.name}`}
                              onClick={(e) => { e.stopPropagation(); removeWindow(win.id); }}
                              className="text-slate-400 hover:text-rose-400 shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {selectedWindow && (
                      <div className={`p-2 rounded-lg border grid grid-cols-2 gap-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                        <label className="col-span-2">
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Nombre:</span>
                          <input value={selectedWindow.name} onChange={(e) => updateSelectedWindow({ name: e.target.value })} className={inputCls} />
                        </label>
                        <label className="col-span-2">
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Muro del Recinto:</span>
                          <select
                            value={selectedWindow.wallIndex % Math.max(1, localWalls.length)}
                            onChange={(e) => updateSelectedWindow({ wallIndex: Number(e.target.value) })}
                            className={inputCls}
                          >
                            {localWalls.map((pt, idx) => {
                              const nxt = localWalls[(idx + 1) % localWalls.length];
                              const len = Math.hypot(nxt.x - pt.x, nxt.y - pt.y).toFixed(1);
                              return (
                                <option key={idx} value={idx}>
                                  Muro M{idx + 1} ({len} m)
                                </option>
                              );
                            })}
                          </select>
                        </label>
                        <label className="col-span-2">
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Posición sobre Muro ({Math.round(selectedWindow.offsetFrac * 100)}%):</span>
                          <input
                            type="range"
                            min={0.1}
                            max={0.9}
                            step="0.05"
                            value={selectedWindow.offsetFrac}
                            onChange={(e) => updateSelectedWindow({ offsetFrac: Number(e.target.value) })}
                            className="w-full accent-cyan-500 mt-1"
                          />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ancho (m):</span>
                          <input type="number" step="0.2" min={0.4} max={12} value={selectedWindow.widthM} onChange={(e) => updateSelectedWindow({ widthM: Math.max(0.4, Number(e.target.value) || 1.5) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Antepecho (m):</span>
                          <input type="number" step="0.1" min={0.1} max={3} value={selectedWindow.sillHeightM} onChange={(e) => updateSelectedWindow({ sillHeightM: Math.max(0.1, Number(e.target.value) || 0.9) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Alto (m):</span>
                          <input type="number" step="0.1" min={0.4} max={4} value={selectedWindow.heightM} onChange={(e) => updateSelectedWindow({ heightM: Math.max(0.4, Number(e.target.value) || 1.4) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Acristalamiento:</span>
                          <select
                            value={selectedWindow.transmittance}
                            onChange={(e) => updateSelectedWindow({ transmittance: Number(e.target.value) })}
                            className={inputCls}
                          >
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

            {/* Sub-pestaña 4: Obstáculos 3D y Sombras */}
            {inspectorTab === 'obstacles' && (
              <div className="space-y-2.5">
                <div className={`text-[11px] font-bold uppercase flex items-center gap-1 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                  <Package className="w-3.5 h-3.5" /> 4. Obstáculos 3D y Sombras
                </div>

                <div className="flex flex-wrap gap-1">
                  {OBSTACLE_PRESETS.map((preset) => (
                    <button
                      key={preset.kind}
                      type="button"
                      onClick={() => addObstacle(preset.kind)}
                      className={`px-2 py-1 rounded-md border text-[10.5px] font-bold flex items-center gap-1 transition ${
                        isDark
                          ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
                          : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                      }`}
                    >
                      <Plus className="w-2.5 h-2.5 text-amber-400" /> {preset.shortLabel}
                    </button>
                  ))}
                </div>

                {roomObstacles.length === 0 ? (
                  <div className={`text-xs p-2.5 rounded-lg border ${isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                    Este recinto no tiene obstáculos aún.
                  </div>
                ) : (
                  <>
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                      {roomObstacles.map((obs) => {
                        const active = obs.id === selectedObstacle?.id;
                        return (
                          <div
                            key={obs.id}
                            onClick={() => setSelectedObstacleId(obs.id)}
                            className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] cursor-pointer transition ${
                              active
                                ? 'bg-amber-500/20 border-amber-400 font-bold'
                                : isDark ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="truncate flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: obs.color || '#64748b' }} />
                              <span className="truncate">{obs.name}</span>
                              <span className={`text-[9.5px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                ({obs.lengthX}×{obs.widthY}×{obs.heightZ}m)
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Eliminar obstáculo ${obs.name}`}
                              onClick={(e) => { e.stopPropagation(); removeObstacle(obs.id); }}
                              className="text-slate-400 hover:text-rose-400 shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {selectedObstacle && (
                      <div className={`p-2 rounded-lg border grid grid-cols-2 gap-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                        <label className="col-span-2">
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Nombre:</span>
                          <input value={selectedObstacle.name} onChange={(e) => updateSelectedObstacle({ name: e.target.value })} className={inputCls} />
                        </label>
                        <label className="col-span-2">
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Tipo:</span>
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
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Pos X (m):</span>
                          <input type="number" step="0.2" min={0} max={selectedRoom.lengthM} value={selectedObstacle.x} onChange={(e) => updateSelectedObstacle({ x: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Pos Y (m):</span>
                          <input type="number" step="0.2" min={0} max={selectedRoom.widthM} value={selectedObstacle.y} onChange={(e) => updateSelectedObstacle({ y: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Largo X (m):</span>
                          <input type="number" step="0.2" min={0.15} max={selectedRoom.lengthM} value={selectedObstacle.lengthX} onChange={(e) => updateSelectedObstacle({ lengthX: Math.max(0.15, Number(e.target.value) || 0.5) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ancho Y (m):</span>
                          <input type="number" step="0.2" min={0.15} max={selectedRoom.widthM} value={selectedObstacle.widthY} onChange={(e) => updateSelectedObstacle({ widthY: Math.max(0.15, Number(e.target.value) || 0.5) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Base Z0 (m):</span>
                          <input type="number" step="0.2" min={0} max={selectedRoom.heightM} value={selectedObstacle.baseZ} onChange={(e) => updateSelectedObstacle({ baseZ: Math.max(0, Number(e.target.value) || 0) })} className={inputCls} />
                        </label>
                        <label>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Altura H (m):</span>
                          <input type="number" step="0.2" min={0.2} max={18} value={selectedObstacle.heightZ} onChange={(e) => updateSelectedObstacle({ heightZ: Math.max(0.2, Number(e.target.value) || 1) })} className={inputCls} />
                        </label>
                        <label className="col-span-2 flex items-center gap-2 pt-1 cursor-pointer text-[11px]">
                          <input type="checkbox" checked={selectedObstacle.castsShadow} onChange={(e) => updateSelectedObstacle({ castsShadow: e.target.checked })} className="rounded accent-amber-500" />
                          <span>Proyecta sombra fotométrica 3D</span>
                        </label>
                        <label className="col-span-2 flex items-center gap-2 cursor-pointer text-[11px]">
                          <input type="checkbox" checked={selectedObstacle.blocksLuminaire} onChange={(e) => updateSelectedObstacle({ blocksLuminaire: e.target.checked })} className="rounded accent-sky-500" />
                          <span>Impide montar luminarias encima</span>
                        </label>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        )}

        {/* Columna derecha: Visor 3D + Barra Resumen Fotométrico */}
        <div className="flex flex-col flex-1 min-h-0 gap-1.5">
          <Lighting3DCanvas
            rooms={rooms}
            luminaires={luminaires}
            summary={summary}
            daylight={daylight}
            selectedRoomId={selectedRoom?.id || ''}
            selectedObstacleId={selectedObstacleId}
            selectedWindowId={selectedWindowId}
            selectedLuminaireId={selectedLuminaireId}
            placeMode={placeMode}
            onSelectRoom={setSelectedRoomId}
            onSelectObstacle={(rId, obsId) => {
              setSelectedRoomId(rId);
              setSelectedObstacleId(obsId);
              setSelectedLuminaireId(null);
              if (obsId) setInspectorTab('obstacles');
            }}
            onSelectWindow={(rId, winId) => {
              setSelectedRoomId(rId);
              setSelectedWindowId(winId);
              setSelectedLuminaireId(null);
              if (winId) setInspectorTab('windows');
            }}
            onSelectLuminaire={(rId, lumId) => {
              setSelectedRoomId(rId);
              setSelectedLuminaireId(lumId);
              if (lumId) setInspectorTab('luminaires');
            }}
            onPlaceLuminaire={handlePlaceLuminaireAt}
            onMoveLuminaire={handleMoveLuminaire}
            onMoveObstacle={handleMoveObstacle}
            onMoveRoomVertex={handleMoveRoomVertex}
            onEntityDragStart={snapshotLightingHistory}
          />

          {/* Barra Inferior Slim con Desplegable Opcional de Detalles */}
          <div className={`rounded-xl border px-3 py-1.5 shrink-0 font-mono text-xs ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1 font-bold">
                  <span className={isDark ? 'text-slate-400 font-normal' : 'text-slate-500 font-normal'}>Emed:</span>
                  <span className={selStats?.compliant ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-amber-400' : 'text-amber-600')}>
                    {selStats?.eAvg ?? 0} lx
                  </span>
                  {selStats?.compliant ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                </span>
                <span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>U0:</span>{' '}
                  <strong className={isDark ? 'text-sky-400' : 'text-sky-600'}>{selStats?.uniformityU0 ?? 0}</strong>
                </span>
                <span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Lum:</span>{' '}
                  <strong className={isDark ? 'text-amber-300' : 'text-amber-600'}>{selStats?.luminaireCount ?? 0} u.</strong>
                </span>
                <span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Pot:</span>{' '}
                  <strong>{summary.totalWatts} W</strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setKpiDetailsOpen((v) => !v)}
                className={`px-2 py-0.5 rounded-md border text-[10.5px] font-sans font-bold flex items-center gap-1 ${
                  kpiDetailsOpen
                    ? 'bg-sky-600/20 border-sky-500/40 text-sky-400'
                    : isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Detalles <ChevronDown className={`w-3 h-3 transition-transform ${kpiDetailsOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {kpiDetailsOpen && (
              <div className={`mt-1.5 pt-1.5 border-t flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] ${isDark ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
                <span>Emin: <strong>{selStats?.eMin ?? 0} lx</strong> (Meta {selectedRoom?.targetLux ?? 0} lx)</span>
                {daylight.emergencyMode && (
                  <span className={selStats?.compliant ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    Emergencia J 20-27 (≥ {daylight.emergencyMinLux ?? 1} lx): {selStats?.eMin ?? 0} lx
                  </span>
                )}
                {daylight.scenario !== 'night' && (selStats?.eAvgDaylight ?? 0) > 0 && (
                  <span className="text-amber-400">Natural: +{selStats?.eAvgDaylight} lx</span>
                )}
                <span>Altura h: <strong>{selStats?.mountHeightM ?? effectiveMountH} m</strong></span>
                <span>Eficiencia: <strong>{selStats?.powerDensityWm2 ?? 0} W/m²</strong></span>
                <span className={selStats?.ugrCompliant !== false ? 'text-emerald-400' : 'text-amber-400'}>
                  UGR: <strong>{selStats?.estimatedUgr ?? 10}</strong> (≤{selStats?.maxUgrLimit ?? 22})
                </span>
                <span>Corriente 220V: <strong>{summary.totalAmps220} A</strong></span>
                <span>Superficie: <strong>{selStats?.areaM2 ?? 0}{'\u00A0'}m²</strong></span>
                <span>Vent: <strong>{selStats?.windowCount ?? 0}</strong> · Obst: <strong>{selStats?.obstacleCount ?? 0}</strong></span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
