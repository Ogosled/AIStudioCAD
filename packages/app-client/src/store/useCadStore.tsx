import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { PanelConfigSchema, type Netlist, type Component, type Wire, type WayPoint, type PanelConfig, type PanelLayout, type SymbolMeta } from '@cad/shared-schemas';
import { simulateStep, generatePanelLayout, type SimulationResult } from '@cad/simulation-engine';
import { projectStorage } from '@cad/database-catalog';
import { getSymbolById, registerCustomSymbols } from '@cad/symbol-assets';
import type { MacroBlock } from '../macros/macroLibrary';
import { instantiateMacro, saveCustomMacro } from '../macros/macroLibrary';
import { BUILTIN_CIRCUITS } from '../templates/builtin-circuits';
import { createComponentFromSymbol, resetNetlistSimulationState, toggleNodeInNetlist, setNodeMomentaryState, buildBus3Wires, type ToolMode } from './cadHelpers';
import { DEFAULT_DUCT, type DuctConfig } from '../panel/panelGeometry';
import { createDefaultDaylightConfig, type DaylightConfig, type LightingRoom, type LuminaireSpec } from '../lighting/lightingTypes';
import type { LightingReportDocument } from '../lighting/lightingReportData';
import { registerCustomLuminaires } from '../lighting/lightingEngine';
import type { LoadScheduleItem } from '../sizing/aea90364Engine';
import { createDefaultIramMetadata, type IramSheetMetadata } from '../blueprint/iramBlueprintData';

export type SuiteModuleId = 'home' | 'automation' | 'lighting' | 'sizing';
export type DocsSubTab = 'terminals_bom' | 'symbols';
export type WorkspaceTab = 'schematic' | 'panel2d' | 'docs_catalog' | 'calc_aea' | 'terminals_bom' | 'symbols';
export type LightingTab = 'studio3d' | 'calc_aea' | 'panel' | 'report_plan';
export type BlueprintMode = 'panel' | 'schematic' | 'both' | null;
export type { ToolMode } from './cadHelpers';

export interface SavedProjectMeta {
  id: string;
  name: string;
  updatedAt: string;
  json: string;
}

export interface LightingProjectBundle {
  rooms: LightingRoom[];
  daylight: DaylightConfig;
  customFixtures?: LuminaireSpec[];
  reportDoc?: LightingReportDocument | null;
  reportTextLocked?: boolean;
  activeModule?: SuiteModuleId;
  loadScheduleItems?: LoadScheduleItem[];
  customSymbols?: SymbolMeta[];
  iramBlueprintMeta?: IramSheetMetadata;
}

const AUTOSAVE_LS_KEY = 'cad-ei:autosave-v2';
const PROJECTS_LS_KEY = 'cad-ei:projects-library-v1';
const CUSTOM_SYMBOLS_LS_KEY = 'cad-ei:custom-symbols-v1';

function readSavedCustomSymbols(): SymbolMeta[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_SYMBOLS_LS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialProjectSnapshot() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTOSAVE_LS_KEY);
    return raw ? projectStorage.deserializeProject(raw) : null;
  } catch {
    return null;
  }
}

function readSavedLibrary(): SavedProjectMeta[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PROJECTS_LS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface CadStoreState {
  activeModule: SuiteModuleId; setActiveModule: (mod: SuiteModuleId) => void;
  activeTab: WorkspaceTab; setActiveTab: (tab: WorkspaceTab) => void;
  lightingTab: LightingTab; setLightingTab: (tab: LightingTab) => void;
  docsSubTab: DocsSubTab; setDocsSubTab: (sub: DocsSubTab) => void;
  theme: 'dark' | 'light'; toggleTheme: () => void;
  activeTemplateId: string; loadTemplate: (id: string) => void; clearCanvas: () => void;
  loadCustomNetlist: (nextNetlist: Netlist, goToTab?: WorkspaceTab) => void;
  activeSheetId: string; setActiveSheetId: (id: string) => void;
  addSheet: (name?: string) => void; renameSheet: (id: string, name: string) => void; deleteSheet: (id: string) => void;
  insertMacro: (macro: MacroBlock, origin?: { x: number; y: number }) => void;
  saveActiveSheetAsMacro: (name: string) => MacroBlock;
  toolMode: ToolMode; setToolMode: (m: ToolMode) => void;
  pendingSymbol: SymbolMeta | null; setPendingSymbol: (s: SymbolMeta | null) => void;
  netlist: Netlist; selectedNodeId: string | null; setSelectedNodeId: (id: string | null) => void;
  simRunning: boolean; setSimRunning: (v: boolean) => void; elapsedMs: number; simResult: SimulationResult;
  stepSimulation: (dtMs: number) => void; resetSimulation: () => void;
  addComponentFromSymbol: (sym: SymbolMeta, coords?: { x: number; y: number }, rotation?: number) => void;
  updateComponent: (id: string, patch: Partial<Component>) => void;
  renameComponentTag: (id: string, newTag: string) => void;
  toggleContactType: (id: string) => void;
  toggleComponentAction: (id: string) => void; setMomentaryPress: (id: string, pressed: boolean) => void; rotateComponent: (id: string) => void;
  deleteComponent: (id: string) => void; duplicateSelected: () => void;
  undo: () => void; redo: () => void;
  addWire: (wire: Wire) => void;
  connectWireTap: (args: { fromNode: string; fromPin: string; targetWireIndex: number; tapPoint: WayPoint; fromTapPoint?: WayPoint; waypoints?: WayPoint[] }) => void;
  branchFromWire: (wireIndex: number, ySnap: number) => void;
  deleteWire: (wireIndex: number) => void; shiftWireBend: (wireIndex: number) => void;
  updateWireBend: (wireIndex: number, bendX: number, bendY: number) => void;
  updateWireWaypoints: (wireIndex: number, waypoints: WayPoint[] | undefined, commitHistory?: boolean) => void;
  resetAllWireRoutes: () => void;
  forceShortCircuitTest: () => void;
  panelConfig: PanelConfig; updatePanelConfig: (patch: Partial<PanelConfig>) => void;
  ductConfig: DuctConfig; updateDuctConfig: (patch: Partial<DuctConfig>) => void;
  blueprintMode: BlueprintMode; setBlueprintMode: (mode: BlueprintMode) => void;
  panelLayout: PanelLayout; recalculatePanelLayout: () => void;
  nudgeRailComponent: (railId: number, compId: string, deltaMm: number) => void;
  moveComponentToRail: (compId: string, targetRailId: number) => void;
  lightingRooms: LightingRoom[];
  setLightingRooms: (updater: LightingRoom[] | ((prev: LightingRoom[]) => LightingRoom[]), recordHistory?: boolean) => void;
  snapshotLightingHistory: () => void;
  lightingUndo: () => void;
  lightingRedo: () => void;
  canLightingUndo: boolean;
  canLightingRedo: boolean;
  lightingDaylight: DaylightConfig;
  setLightingDaylight: React.Dispatch<React.SetStateAction<DaylightConfig>>;
  lightingCustomFixtures: LuminaireSpec[];
  addLightingCustomFixture: (spec: LuminaireSpec) => void;
  lightingReportDoc: LightingReportDocument | null;
  setLightingReportDoc: React.Dispatch<React.SetStateAction<LightingReportDocument | null>>;
  lightingReportTextLocked: boolean;
  setLightingReportTextLocked: React.Dispatch<React.SetStateAction<boolean>>;
  savedProjects: SavedProjectMeta[];
  saveProjectToLibrary: (name: string) => SavedProjectMeta;
  loadProjectFromLibrary: (id: string) => void;
  deleteProjectFromLibrary: (id: string) => void;
  loadScheduleItems: LoadScheduleItem[];
  setLoadScheduleItems: React.Dispatch<React.SetStateAction<LoadScheduleItem[]>>;
  customSymbols: SymbolMeta[];
  addCustomSymbol: (sym: SymbolMeta) => void;
  deleteCustomSymbol: (id: string) => void;
  iramBlueprintMeta: IramSheetMetadata;
  setIramBlueprintMeta: React.Dispatch<React.SetStateAction<IramSheetMetadata>>;
  exportProjectJson: () => string; importProjectJson: (raw: string, opts?: { restoreModule?: boolean }) => void;
}

const CadStoreContext = createContext<CadStoreState | null>(null);

export const CadStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initSnapRef = useRef<ReturnType<typeof readInitialProjectSnapshot> | undefined>(undefined);
  if (initSnapRef.current === undefined) {
    initSnapRef.current = readInitialProjectSnapshot();
  }
  const initSnap = initSnapRef.current;
  const initLight = (initSnap?.lightingProject as LightingProjectBundle | undefined) || undefined;

  const [activeModule, setActiveModule] = useState<SuiteModuleId>('home');
  const [activeTab, setActiveTabState] = useState<WorkspaceTab>('schematic');
  const [lightingTab, setLightingTabState] = useState<LightingTab>('studio3d');
  const [docsSubTab, setDocsSubTab] = useState<DocsSubTab>('terminals_bom');
  const setActiveTab = useCallback((tab: WorkspaceTab) => {
    setActiveModule('automation');
    if (tab === 'terminals_bom' || tab === 'symbols') {
      setDocsSubTab(tab);
      setActiveTabState('docs_catalog');
    } else {
      setActiveTabState(tab);
    }
  }, []);
  const setLightingTab = useCallback((tab: LightingTab) => {
    setActiveModule('lighting');
    setLightingTabState(tab);
  }, []);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTemplateId, setActiveTemplateId] = useState<string>(BUILTIN_CIRCUITS[1].id);
  const [netlist, setNetlist] = useState<Netlist>(() =>
    initSnap?.netlist ? structuredClone(initSnap.netlist) : structuredClone(BUILTIN_CIRCUITS[1].netlist)
  );
  const [activeSheetId, setActiveSheetId] = useState<string>(
    () => initSnap?.netlist?.sheets?.[0]?.id || 'sheet-1'
  );
  const [history, setHistory] = useState<Netlist[]>([]);
  const [redoStack, setRedoStack] = useState<Netlist[]>([]);
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [pendingSymbol, setPendingSymbol] = useState<SymbolMeta | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [simRunning, setSimRunning] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [panelConfig, setPanelConfig] = useState<PanelConfig>(() =>
    initSnap?.panelConfig ? PanelConfigSchema.parse(initSnap.panelConfig) : PanelConfigSchema.parse({})
  );
  const [ductConfig, setDuctConfig] = useState<DuctConfig>(DEFAULT_DUCT);
  const [blueprintMode, setBlueprintMode] = useState<BlueprintMode>(null);

  // Estado persistente unificado de Luminotecnia 3D + historial Undo/Redo
  const [lightingRooms, setLightingRoomsState] = useState<LightingRoom[]>(() =>
    Array.isArray(initLight?.rooms) ? structuredClone(initLight.rooms) : []
  );
  const [lightingHistory, setLightingHistory] = useState<LightingRoom[][]>([]);
  const [lightingRedoStack, setLightingRedoStack] = useState<LightingRoom[][]>([]);
  const [lightingDaylight, setLightingDaylight] = useState<DaylightConfig>(() =>
    initLight?.daylight ? { ...createDefaultDaylightConfig(), ...initLight.daylight } : createDefaultDaylightConfig()
  );
  const [lightingCustomFixtures, setLightingCustomFixtures] = useState<LuminaireSpec[]>(() =>
    Array.isArray(initLight?.customFixtures) ? structuredClone(initLight.customFixtures) : []
  );
  const [lightingReportDoc, setLightingReportDoc] = useState<LightingReportDocument | null>(() =>
    initLight?.reportDoc ? structuredClone(initLight.reportDoc) : null
  );
  const [lightingReportTextLocked, setLightingReportTextLocked] = useState<boolean>(() =>
    Boolean(initLight?.reportTextLocked)
  );
  const [savedProjects, setSavedProjects] = useState<SavedProjectMeta[]>(() => readSavedLibrary());
  const [loadScheduleItems, setLoadScheduleItems] = useState<LoadScheduleItem[]>(() =>
    Array.isArray(initLight?.loadScheduleItems) ? structuredClone(initLight.loadScheduleItems) : []
  );
  const [customSymbols, setCustomSymbols] = useState<SymbolMeta[]>(() => {
    const merged = Array.isArray(initLight?.customSymbols) && initLight.customSymbols.length > 0
      ? structuredClone(initLight.customSymbols)
      : readSavedCustomSymbols();
    registerCustomSymbols(merged);
    return merged;
  });
  const [iramBlueprintMeta, setIramBlueprintMeta] = useState<IramSheetMetadata>(() =>
    initLight?.iramBlueprintMeta
      ? { ...createDefaultIramMetadata(initSnap?.netlist?.name || 'TABLERO INDUSTRIAL'), ...initLight.iramBlueprintMeta }
      : createDefaultIramMetadata(initSnap?.netlist?.name || 'TABLERO INDUSTRIAL')
  );

  const simRunningRef = useRef(simRunning); simRunningRef.current = simRunning;
  const activeTabRef = useRef(activeTab); activeTabRef.current = activeTab;
  const activeSheetIdRef = useRef(activeSheetId); activeSheetIdRef.current = activeSheetId;
  const selectedIdRef = useRef(selectedNodeId); selectedIdRef.current = selectedNodeId;
  const toolModeRef = useRef(toolMode); toolModeRef.current = toolMode;

  const pushNetlist = useCallback((updater: (prev: Netlist) => Netlist) => {
    setNetlist((prev) => {
      setHistory((h) => [...h.slice(-19), structuredClone(prev)]);
      setRedoStack([]);
      return updater(prev);
    });
  }, []);

  const simResult = useMemo(() => simulateStep(netlist, 0), [netlist]);
  const panelLayout = useMemo(() => generatePanelLayout(netlist.nodes, panelConfig, netlist.wires), [netlist, panelConfig]);

  useEffect(() => {
    if (!simRunning) return;
    const timer = setInterval(() => {
      setElapsedMs((prev) => prev + 100);
      setNetlist((curr) => {
        const next = simulateStep(curr, 100).updatedNetlist;
        const changed = curr.nodes.some((n, i) => JSON.stringify(n.state) !== JSON.stringify(next.nodes[i]?.state));
        return changed ? next : curr;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [simRunning]);

  const loadTemplate = useCallback((id: string) => {
    const found = BUILTIN_CIRCUITS.find((t) => t.id === id);
    if (!found) return;
    setSimRunning(false); setElapsedMs(0);
    setPanelConfig((p) => ({ ...p, manualXOffsets: {}, manualRailMap: {} }));
    setActiveTemplateId(id);
    const cloned = structuredClone(found.netlist);
    setNetlist(cloned);
    setActiveSheetId(cloned.sheets?.[0]?.id || 'sheet-1');
    setSelectedNodeId(null);
  }, []);

  const loadCustomNetlist = useCallback((nextNetlist: Netlist, goToTab?: WorkspaceTab) => {
    setSimRunning(false); setElapsedMs(0);
    setPanelConfig((p) => ({ ...p, manualXOffsets: {}, manualRailMap: {} }));
    setActiveTemplateId('00-lienzo-blanco');
    const cloned = structuredClone(nextNetlist);
    setNetlist(cloned);
    setActiveSheetId(cloned.sheets?.[0]?.id || 'sheet-1');
    setSelectedNodeId(null);
    setActiveModule('automation');
    if (goToTab) setActiveTabState(goToTab);
  }, []);

  const addSheet = useCallback((name?: string) => {
    pushNetlist((prev) => {
      const sheets = prev.sheets && prev.sheets.length > 0 ? [...prev.sheets] : [{ id: 'sheet-1', name: 'Hoja 1: Fuerza y Mando' }];
      const nextNum = sheets.length + 1;
      const newSheet = { id: `sheet-${Date.now().toString(36)}`, name: (name || `Hoja ${nextNum}`).trim() };
      setActiveSheetId(newSheet.id);
      return { ...prev, sheets: [...sheets, newSheet] };
    });
  }, [pushNetlist]);

  const renameSheet = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    pushNetlist((prev) => {
      const base = prev.sheets && prev.sheets.length > 0 ? prev.sheets : [{ id: 'sheet-1', name: 'Hoja 1: Fuerza y Mando' }];
      return { ...prev, sheets: base.map((s) => (s.id === id ? { ...s, name: clean } : s)) };
    });
  }, [pushNetlist]);

  const deleteSheet = useCallback((id: string) => {
    pushNetlist((prev) => {
      const base = prev.sheets && prev.sheets.length > 0 ? prev.sheets : [{ id: 'sheet-1', name: 'Hoja 1: Fuerza y Mando' }];
      if (base.length <= 1) return prev;
      const remaining = base.filter((s) => s.id !== id);
      const removedIds = new Set(prev.nodes.filter((n) => (n.sheetId || 'sheet-1') === id).map((n) => n.id));
      if (activeSheetIdRef.current === id) setActiveSheetId(remaining[0].id);
      return {
        ...prev,
        sheets: remaining,
        nodes: prev.nodes.filter((n) => (n.sheetId || 'sheet-1') !== id),
        wires: prev.wires.filter((w) => !removedIds.has(w.fromNode) && !removedIds.has(w.toNode) && w.sheetId !== id),
      };
    });
  }, [pushNetlist]);

  const clearCanvas = useCallback(() => loadTemplate('00-lienzo-blanco'), [loadTemplate]);
  const stepSimulation = useCallback((dtMs: number) => { setElapsedMs((prev) => prev + dtMs); setNetlist((curr) => simulateStep(curr, dtMs).updatedNetlist); }, []);
  const resetSimulation = useCallback(() => {
    setSimRunning(false); setElapsedMs(0);
    setNetlist((curr) => simulateStep(resetNetlistSimulationState(curr), 0).updatedNetlist);
  }, []);

  const addComponentFromSymbol = useCallback((sym: SymbolMeta, coords?: { x: number; y: number }, rotation: number = 0) => {
    pushNetlist((prev) => {
      const newComp = { ...createComponentFromSymbol(prev.nodes, sym, coords, rotation), sheetId: activeSheetIdRef.current };
      setSelectedNodeId(newComp.id);
      return { ...prev, nodes: [...prev.nodes, newComp] };
    });
    setPendingSymbol(null);
  }, [pushNetlist]);

  const insertMacro = useCallback((macro: MacroBlock, origin?: { x: number; y: number }) => {
    pushNetlist((prev) => {
      const curSheet = activeSheetIdRef.current;
      const sheetNodes = prev.nodes.filter((n) => (n.sheetId || 'sheet-1') === curSheet);
      const defaultX = origin?.x ?? (sheetNodes.length === 0 ? 160 : Math.max(...sheetNodes.map((n) => (n.x ?? 120) + 120), 160));
      const defaultY = origin?.y ?? 100;
      const inst = instantiateMacro(macro, prev.nodes, curSheet, { x: defaultX, y: defaultY });
      if (inst.nodes[0]) setSelectedNodeId(inst.nodes[0].id);
      return {
        ...prev,
        nodes: [...prev.nodes, ...inst.nodes],
        wires: [...prev.wires, ...inst.wires],
      };
    });
  }, [pushNetlist]);

  const saveActiveSheetAsMacro = useCallback((name: string): MacroBlock => {
    const curSheet = activeSheetIdRef.current;
    const sheetNodes = netlist.nodes.filter((n) => (n.sheetId || 'sheet-1') === curSheet);
    const idSet = new Set(sheetNodes.map((n) => n.id));
    const sheetWires = netlist.wires.filter((w) => idSet.has(w.fromNode) && idSet.has(w.toNode));
    const macro: MacroBlock = {
      id: `user_macro_${Date.now().toString(36)}`,
      name: name.trim() || 'Bloque Usuario',
      category: 'Usuario',
      description: `${sheetNodes.length} símbolos · ${sheetWires.length} conductores`,
      nodes: structuredClone(sheetNodes),
      wires: structuredClone(sheetWires),
    };
    saveCustomMacro(macro);
    return macro;
  }, [netlist]);

  const updateComponent = useCallback((id: string, patch: Partial<Component>) =>
    pushNetlist((prev) => ({ ...prev, nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })), [pushNetlist]);

  const renameComponentTag = useCallback((id: string, rawNewTag: string) => {
    const cleanTag = rawNewTag.trim();
    if (!cleanTag) return;
    pushNetlist((prev) => {
      const target = prev.nodes.find((n) => n.id === id);
      if (!target || target.tag === cleanTag) return prev;
      const oldTag = target.tag;
      const isParentNode = !target.linkedTag && !(target.symbolId?.startsWith('aux-contact') || target.symbolId?.startsWith('timer-contact') || target.symbolId?.startsWith('thermal-contact'));
      const nodes = prev.nodes.map((n) => {
        if (n.id === id) return { ...n, tag: cleanTag };
        if (isParentNode && (n.linkedTag === oldTag || (!n.linkedTag && n.tag === oldTag))) {
          return {
            ...n,
            linkedTag: n.linkedTag === oldTag ? cleanTag : n.linkedTag,
            tag: n.tag === oldTag ? cleanTag : n.tag,
          };
        }
        return n;
      });
      return { ...prev, nodes };
    });
  }, [pushNetlist]);

  const toggleContactType = useCallback((id: string) => {
    pushNetlist((prev) => {
      const target = prev.nodes.find((n) => n.id === id);
      if (!target) return prev;
      const symId = target.symbolId || '';
      let nextSymId = symId;
      let pinMap: Record<string, string> = {};
      if (symId === 'aux-contact-no') {
        nextSymId = 'aux-contact-nc';
        pinMap = { '13': '21', '14': '22' };
      } else if (symId === 'aux-contact-nc') {
        nextSymId = 'aux-contact-no';
        pinMap = { '21': '13', '22': '14' };
      } else if (symId === 'timer-contact-no') {
        nextSymId = 'timer-contact-nc';
        pinMap = { '67': '55', '68': '56' };
      } else if (symId === 'timer-contact-nc') {
        nextSymId = 'timer-contact-no';
        pinMap = { '55': '67', '56': '68' };
      } else if (target.category === 'limit_switch' && symId !== 'limit-switch') {
        const nextType = target.state['type'] === 'NC' ? 'NO' : 'NC';
        const actuated = Boolean(target.state['actuated'] || target.state['pressed']);
        const nodes = prev.nodes.map((n) =>
          n.id === id ? { ...n, state: { ...n.state, type: nextType, closed: nextType === 'NC' ? !actuated : actuated } } : n
        );
        return simulateStep({ ...prev, nodes }, 0).updatedNetlist;
      } else {
        return prev;
      }

      const nextSym = getSymbolById(nextSymId);
      const nextIsNc = nextSymId.endsWith('-nc');
      const nodes = prev.nodes.map((n) => {
        if (n.id !== id) return n;
        return {
          ...n,
          symbolId: nextSymId,
          pins: nextSym?.pins || n.pins,
          state: { ...n.state, type: nextIsNc ? 'NC' : 'NO', closed: nextIsNc ? !n.state['energized'] : Boolean(n.state['energized']) },
        };
      });
      const wires = prev.wires.map((w) => ({
        ...w,
        fromPin: w.fromNode === id && pinMap[w.fromPin] ? pinMap[w.fromPin] : w.fromPin,
        toPin: w.toNode === id && pinMap[w.toPin] ? pinMap[w.toPin] : w.toPin,
      }));
      return simulateStep({ ...prev, nodes, wires }, 0).updatedNetlist;
    });
  }, [pushNetlist]);

  const toggleComponentAction = useCallback((id: string) =>
    setNetlist((prev) => {
      const t = prev.nodes.find((n) => n.id === id || n.tag === id);
      if (activeTabRef.current === 'schematic' && !simRunningRef.current && t && (t.category === 'emergency_stop' || t.category.startsWith('pushbutton'))) return prev;
      return simulateStep({ ...prev, nodes: toggleNodeInNetlist(prev.nodes, id) }, 10).updatedNetlist;
    }), []);

  const setMomentaryPress = useCallback((id: string, pressed: boolean) => {
    if (activeTabRef.current === 'schematic' && !simRunningRef.current && pressed) return;
    setNetlist((prev) => simulateStep({ ...prev, nodes: prev.nodes.map((n) => (n.id === id || n.tag === id ? setNodeMomentaryState(n, pressed) : n)) }, 10).updatedNetlist);
  }, []);

  const rotateComponent = useCallback((id: string) =>
    pushNetlist((prev) => ({ ...prev, nodes: prev.nodes.map((n) => (n.id === id ? { ...n, rotation: ((n.rotation || 0) + 90) % 360 } : n)) })), [pushNetlist]);

  const deleteComponent = useCallback((id: string) => {
    pushNetlist((prev) => ({ ...prev, nodes: prev.nodes.filter((n) => n.id !== id), wires: prev.wires.filter((w) => w.fromNode !== id && w.toNode !== id) }));
    if (selectedIdRef.current === id) setSelectedNodeId(null);
  }, [pushNetlist]);

  const duplicateSelected = useCallback(() => {
    if (!selectedIdRef.current) return;
    pushNetlist((prev) => {
      const orig = prev.nodes.find((n) => n.id === selectedIdRef.current);
      if (!orig) return prev;
      const copy: Component = { ...structuredClone(orig), id: `node_${Date.now()}`, tag: `${orig.tag}_CP`, x: (orig.x || 160) + 90, y: (orig.y || 120) + 20 };
      setSelectedNodeId(copy.id);
      return { ...prev, nodes: [...prev.nodes, copy] };
    });
  }, [pushNetlist]);

  const undo = () => {
    if (history.length === 0) return;
    setRedoStack((r) => [...r, structuredClone(netlist)]); setNetlist(history[history.length - 1]); setHistory((h) => h.slice(0, -1));
  };
  const redo = () => {
    if (redoStack.length === 0) return;
    setHistory((h) => [...h, structuredClone(netlist)]); setNetlist(redoStack[redoStack.length - 1]); setRedoStack((r) => r.slice(0, -1));
  };
  const addWire = useCallback((wire: Wire) => pushNetlist((prev) => ({
    ...prev, wires: toolModeRef.current === 'wire_bus3' ? [...prev.wires, ...buildBus3Wires(prev.nodes.find((n) => n.id === wire.fromNode), prev.nodes.find((n) => n.id === wire.toNode), wire)] : [...prev.wires, wire],
  })), [pushNetlist]);
  const connectWireTap = useCallback(
    (args: { fromNode: string; fromPin: string; targetWireIndex: number; tapPoint: WayPoint; fromTapPoint?: WayPoint; waypoints?: WayPoint[] }) => {
      pushNetlist((prev) => {
        const targetWire = prev.wires[args.targetWireIndex];
        if (!targetWire) return prev;
        const nodeMap = new Map(prev.nodes.map((n) => [n.id, n]));
        const fn = nodeMap.get(targetWire.fromNode);
        const tn = nodeMap.get(targetWire.toNode);
        const isSupply = (n?: Component, pin?: string) =>
          Boolean(n?.category === 'power_source_ac' || n?.category === 'power_source_dc' || pin === 'N' || pin === 'PE' || pin === 'DC_NEG');

        let toNode = targetWire.toNode;
        let toPin = targetWire.toPin;
        if (args.fromNode === targetWire.toNode && args.fromPin === targetWire.toPin) {
          toNode = targetWire.fromNode;
          toPin = targetWire.fromPin;
        } else if (isSupply(fn, targetWire.fromPin) && !isSupply(tn, targetWire.toPin) && !(args.fromNode === targetWire.fromNode && args.fromPin === targetWire.fromPin)) {
          toNode = targetWire.fromNode;
          toPin = targetWire.fromPin;
        } else if (!isSupply(tn, targetWire.toPin)) {
          const dFrom = Math.hypot((fn?.x ?? 0) - args.tapPoint.x, (fn?.y ?? 0) - args.tapPoint.y);
          const dTo = Math.hypot((tn?.x ?? 0) - args.tapPoint.x, (tn?.y ?? 0) - args.tapPoint.y);
          if (dFrom < dTo && !(args.fromNode === targetWire.fromNode && args.fromPin === targetWire.fromPin)) {
            toNode = targetWire.fromNode;
            toPin = targetWire.fromPin;
          }
        }
        if (args.fromNode === toNode && args.fromPin === toPin && !args.fromTapPoint) return prev;
        const cleanTap = { x: Math.round(args.tapPoint.x * 10) / 10, y: Math.round(args.tapPoint.y * 10) / 10 };
        const cleanFromTap = args.fromTapPoint
          ? { x: Math.round(args.fromTapPoint.x * 10) / 10, y: Math.round(args.fromTapPoint.y * 10) / 10 }
          : undefined;
        const newWire: Wire = {
          fromNode: args.fromNode,
          fromPin: args.fromPin,
          toNode,
          toPin,
          tapPoint: cleanTap,
          ...(cleanFromTap ? { fromTapPoint: cleanFromTap } : {}),
          ...(args.waypoints && args.waypoints.length >= 2 ? { waypoints: args.waypoints } : {}),
        };
        return { ...prev, wires: [...prev.wires, newWire] };
      });
    },
    [pushNetlist]
  );
  const branchFromWire = useCallback((wireIndex: number, ySnap: number) => {
    if (!selectedIdRef.current) return;
    pushNetlist((prev) => {
      const targetWire = prev.wires[wireIndex], selNode = prev.nodes.find((n) => n.id === selectedIdRef.current);
      if (!targetWire || !selNode || selNode.id === targetWire.fromNode) return prev;
      return { ...prev, wires: [...prev.wires, { fromNode: targetWire.fromNode, fromPin: targetWire.fromPin, toNode: selNode.id, toPin: selNode.pins?.[0]?.id || '1', bendY: ySnap }] };
    });
  }, [pushNetlist]);
  const deleteWire = useCallback((wireIndex: number) => pushNetlist((prev) => ({ ...prev, wires: prev.wires.filter((_, i) => i !== wireIndex) })), [pushNetlist]);
  const shiftWireBend = useCallback((wireIndex: number) => pushNetlist((prev) => ({ ...prev, wires: prev.wires.map((w, i) => (i === wireIndex ? { ...w, bendY: ((w.bendY || 0) + 15) % 45 } : w)) })), [pushNetlist]);
  const updateWireBend = useCallback((wireIndex: number, bendX: number, bendY: number) => setNetlist((prev) => ({
    ...prev, wires: prev.wires.map((w, i) => (i === wireIndex ? { ...w, bendX: Math.round(bendX / 10) * 10, bendY: Math.round(bendY / 10) * 10 } : w)),
  })), []);
  const updateWireWaypoints = useCallback((wireIndex: number, waypoints: WayPoint[] | undefined, commitHistory = false) => {
    const clean = waypoints?.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
    const apply = (prev: Netlist): Netlist => ({
      ...prev,
      wires: prev.wires.map((w, i) => (i === wireIndex ? { ...w, bendX: undefined, bendY: undefined, waypoints: clean } : w)),
    });
    if (commitHistory) pushNetlist(apply);
    else setNetlist(apply);
  }, [pushNetlist]);
  const resetAllWireRoutes = useCallback(() => {
    pushNetlist((prev) => ({
      ...prev,
      wires: prev.wires.map((w) => ({ ...w, bendX: undefined, bendY: undefined, waypoints: undefined })),
    }));
  }, [pushNetlist]);

  const forceShortCircuitTest = () => setNetlist((prev) => ({ ...prev, nodes: prev.nodes.map((n) => (n.category.includes('contactor') ? { ...n, state: { ...n.state, energized: true, mainContactsClosed: true } } : n)) }));
  const recalculatePanelLayout = () => {
    setDuctConfig(DEFAULT_DUCT);
    setPanelConfig((p) => ({ ...p, layoutMode: 'auto', manualXOffsets: {}, manualRailMap: {} }));
  };
  const nudgeRailComponent = (_r: number, cId: string, d: number) =>
    setPanelConfig((p) => ({ ...p, layoutMode: 'manual', manualXOffsets: { ...p.manualXOffsets, [cId]: (p.manualXOffsets?.[cId] || 0) + d } }));
  const moveComponentToRail = (cId: string, targetRailId: number) =>
    setPanelConfig((p) => ({ ...p, layoutMode: 'manual', manualRailMap: { ...p.manualRailMap, [cId]: Math.max(1, targetRailId) } }));

  const setLightingRooms = useCallback(
    (updater: LightingRoom[] | ((prev: LightingRoom[]) => LightingRoom[]), recordHistory = true) => {
      setLightingRoomsState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;
        if (recordHistory) {
          setLightingHistory((h) => [...h.slice(-24), structuredClone(prev)]);
          setLightingRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const snapshotLightingHistory = useCallback(() => {
    setLightingRoomsState((curr) => {
      setLightingHistory((h) => [...h.slice(-24), structuredClone(curr)]);
      setLightingRedoStack([]);
      return curr;
    });
  }, []);

  const lightingUndo = useCallback(() => {
    setLightingHistory((h) => {
      if (h.length === 0) return h;
      const target = h[h.length - 1];
      setLightingRoomsState((curr) => {
        setLightingRedoStack((r) => [...r, structuredClone(curr)]);
        return target;
      });
      return h.slice(0, -1);
    });
  }, []);

  const lightingRedo = useCallback(() => {
    setLightingRedoStack((r) => {
      if (r.length === 0) return r;
      const target = r[r.length - 1];
      setLightingRoomsState((curr) => {
        setLightingHistory((h) => [...h, structuredClone(curr)]);
        return target;
      });
      return r.slice(0, -1);
    });
  }, []);

  const addLightingCustomFixture = useCallback((spec: LuminaireSpec) => {
    setLightingCustomFixtures((prev) => {
      const next = [...prev.filter((x) => x.id !== spec.id), spec];
      registerCustomLuminaires(next);
      return next;
    });
  }, []);

  useEffect(() => {
    registerCustomLuminaires(lightingCustomFixtures);
  }, [lightingCustomFixtures]);

  useEffect(() => {
    registerCustomSymbols(customSymbols);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CUSTOM_SYMBOLS_LS_KEY, JSON.stringify(customSymbols));
      }
    } catch { /* ignore */ }
  }, [customSymbols]);

  const addCustomSymbol = useCallback((sym: SymbolMeta) => {
    setCustomSymbols((prev) => {
      const next = [sym, ...prev.filter((s) => s.id !== sym.id)].slice(0, 24);
      registerCustomSymbols(next);
      return next;
    });
  }, []);

  const deleteCustomSymbol = useCallback((id: string) => {
    setCustomSymbols((prev) => {
      const next = prev.filter((s) => s.id !== id);
      registerCustomSymbols(next);
      return next;
    });
  }, []);

  const exportProjectJson = useCallback(() => {
    const lightingBundle: LightingProjectBundle = {
      rooms: lightingRooms,
      daylight: lightingDaylight,
      customFixtures: lightingCustomFixtures,
      reportDoc: lightingReportDoc,
      reportTextLocked: lightingReportTextLocked,
      activeModule,
      loadScheduleItems,
      customSymbols,
      iramBlueprintMeta,
    };
    return projectStorage.serializeProject(
      projectStorage.createProjectSnapshot(
        netlist.name || 'Proyecto Artemis',
        netlist,
        panelConfig,
        panelLayout,
        lightingBundle
      )
    );
  }, [
    netlist,
    panelConfig,
    panelLayout,
    lightingRooms,
    lightingDaylight,
    lightingCustomFixtures,
    lightingReportDoc,
    lightingReportTextLocked,
    activeModule,
    loadScheduleItems,
    customSymbols,
    iramBlueprintMeta,
  ]);

  const importProjectJson = useCallback((raw: string, opts?: { restoreModule?: boolean }) => {
    const proj = projectStorage.deserializeProject(raw);
    setNetlist(proj.netlist);
    setActiveSheetId(proj.netlist.sheets?.[0]?.id || 'sheet-1');
    setPanelConfig(proj.panelConfig);
    setHistory([]);
    setRedoStack([]);
    const lp = proj.lightingProject as LightingProjectBundle | undefined;
    if (lp && Array.isArray(lp.rooms)) {
      setLightingRoomsState(structuredClone(lp.rooms));
      if (lp.daylight) setLightingDaylight({ ...createDefaultDaylightConfig(), ...lp.daylight });
      const customList = Array.isArray(lp.customFixtures) ? structuredClone(lp.customFixtures) : [];
      setLightingCustomFixtures(customList);
      registerCustomLuminaires(customList);
      setLightingReportDoc(lp.reportDoc ? structuredClone(lp.reportDoc) : null);
      setLightingReportTextLocked(Boolean(lp.reportTextLocked));
      setLightingHistory([]);
      setLightingRedoStack([]);
    }
    if (lp?.loadScheduleItems) {
      setLoadScheduleItems(structuredClone(lp.loadScheduleItems));
    }
    if (Array.isArray(lp?.customSymbols) && lp.customSymbols.length > 0) {
      const syms = structuredClone(lp.customSymbols);
      setCustomSymbols(syms);
      registerCustomSymbols(syms);
    }
    if (lp?.iramBlueprintMeta) {
      setIramBlueprintMeta({ ...createDefaultIramMetadata(proj.netlist.name || 'TABLERO INDUSTRIAL'), ...lp.iramBlueprintMeta });
    }
    if (opts?.restoreModule) {
      const inferredModule: SuiteModuleId =
        lp?.activeModule && lp.activeModule !== 'home'
          ? lp.activeModule
          : (lp?.rooms?.length || 0) > 0 && proj.netlist.nodes.length === 0
            ? 'lighting'
            : (lp?.loadScheduleItems?.length || 0) > 0 && proj.netlist.nodes.length === 0
              ? 'sizing'
              : 'automation';
      setActiveModule(inferredModule);
    }
  }, []);

  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (typeof localStorage === 'undefined') return;
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE_LS_KEY, exportProjectJson());
      } catch { /* ignore storage quota */ }
    }, 600);
    return () => window.clearTimeout(t);
  }, [exportProjectJson]);

  const saveProjectToLibrary = useCallback((rawName: string): SavedProjectMeta => {
    const entry: SavedProjectMeta = {
      id: `prj_${Date.now().toString(36)}`,
      name: (rawName || netlist.name || 'Proyecto Artemis').trim(),
      updatedAt: new Date().toISOString(),
      json: exportProjectJson(),
    };
    setSavedProjects((prev) => {
      const next = [entry, ...prev.filter((p) => p.name !== entry.name)].slice(0, 12);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(PROJECTS_LS_KEY, JSON.stringify(next));
        }
      } catch { /* ignore */ }
      return next;
    });
    return entry;
  }, [exportProjectJson, netlist.name]);

  const loadProjectFromLibrary = useCallback((id: string) => {
    const found = savedProjects.find((p) => p.id === id);
    if (!found) return;
    importProjectJson(found.json, { restoreModule: true });
  }, [savedProjects, importProjectJson]);

  const deleteProjectFromLibrary = useCallback((id: string) => {
    setSavedProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(PROJECTS_LS_KEY, JSON.stringify(next));
        }
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  return (
    <CadStoreContext.Provider value={{
      activeModule, setActiveModule, activeTab, setActiveTab, lightingTab, setLightingTab, docsSubTab, setDocsSubTab, theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      activeTemplateId, loadTemplate, clearCanvas, loadCustomNetlist,
      activeSheetId, setActiveSheetId, addSheet, renameSheet, deleteSheet,
      insertMacro, saveActiveSheetAsMacro,
      toolMode, setToolMode, pendingSymbol, setPendingSymbol,
      netlist, selectedNodeId, setSelectedNodeId, simRunning, setSimRunning, elapsedMs, simResult,
      stepSimulation, resetSimulation,
      addComponentFromSymbol, updateComponent, renameComponentTag, toggleContactType, toggleComponentAction, setMomentaryPress, rotateComponent,
      deleteComponent, duplicateSelected, undo, redo, addWire, connectWireTap, branchFromWire, deleteWire, shiftWireBend, updateWireBend, updateWireWaypoints, resetAllWireRoutes,
      forceShortCircuitTest, panelConfig, updatePanelConfig: (patch) => setPanelConfig((p) => ({ ...p, ...patch })),
      ductConfig, updateDuctConfig: (patch) => setDuctConfig((d) => ({ ...d, ...patch })),
      blueprintMode, setBlueprintMode,
      panelLayout, recalculatePanelLayout, nudgeRailComponent, moveComponentToRail,
      lightingRooms, setLightingRooms, snapshotLightingHistory, lightingUndo, lightingRedo,
      canLightingUndo: lightingHistory.length > 0,
      canLightingRedo: lightingRedoStack.length > 0,
      lightingDaylight, setLightingDaylight,
      lightingCustomFixtures, addLightingCustomFixture,
      lightingReportDoc, setLightingReportDoc,
      lightingReportTextLocked, setLightingReportTextLocked,
      savedProjects, saveProjectToLibrary, loadProjectFromLibrary, deleteProjectFromLibrary,
      loadScheduleItems, setLoadScheduleItems,
      customSymbols, addCustomSymbol, deleteCustomSymbol,
      iramBlueprintMeta, setIramBlueprintMeta,
      exportProjectJson, importProjectJson,
    }}>
      {children}
    </CadStoreContext.Provider>
  );
};

export function useCadStore(): CadStoreState {
  const ctx = useContext(CadStoreContext);
  if (!ctx) throw new Error('useCadStore must be used inside CadStoreProvider');
  return ctx;
}
