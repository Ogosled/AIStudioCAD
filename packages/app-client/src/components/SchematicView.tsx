import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ConnectionMode,
  ViewportPortal,
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type ReactFlowInstance,
} from '@xyflow/react';
import {
  Plus,
  X,
  FileText,
  ShieldAlert,
  CheckCircle2,
  Search,
  Activity,
  AlignCenterHorizontal,
  AlignCenterVertical,
  Tag,
  Spline,
  Workflow,
  Hand,
  MousePointerClick,
  Play,
  Square,
  Undo2,
  Maximize2,
} from 'lucide-react';
import { useDismissiblePopover } from '../hooks/useDismissiblePopover';
import { runSchematicErc, type ErcIssue } from '../schematic/schematicErc';
import { ALL_IEC_SYMBOLS, getDefaultSymbolForCategory, getSymbolById } from '@cad/symbol-assets';
import { isControlEndpoint } from '@cad/simulation-engine';
import type { PlcLadderRung } from '@cad/simulation-engine';
import type { SymbolMeta, Component } from '@cad/shared-schemas';
import { useCadStore } from '../store/useCadStore';
import { getNextCorrelativeTag } from '../store/cadHelpers';
import {
  buildInteractiveOrthoPreview,
  buildNetSummaries,
  computeSchematicWireRoutes,
  getNodePinWorldPos,
  getSymbolDimensions,
  pointsToSvgPath,
  type Point,
} from '../schematic/schematicWireRouter';
import { computeCrossReferences } from '../schematic/crossReferences';
import { ElectricalSymbolNode, type ElectricalNodeData } from './ElectricalSymbolNode';
import { OrthogonalWireEdge, type OrthogonalEdgeData } from './OrthogonalWireEdge';
import { IecPowerSvg } from './IecPowerSvg';
import { IecControlSvg } from './IecControlSvg';
import { CadeToolbar } from './CadeToolbar';
import { CadeSheetFrame } from './CadeSheetFrame';
import { InspectorPanel } from './InspectorPanel';
import { PlcLadderEditorModal } from './PlcLadderEditorModal';
import { showToast } from '../utils/toastBus';

const nodeTypes = { electrical: ElectricalSymbolNode };
const edgeTypes = { orthogonal: OrthogonalWireEdge };

const POWER_GHOST_CATS = new Set([
  'power_source_ac', 'power_source_dc', 'power_supply_dc', 'control_transformer',
  'fuse_holder', 'motor_breaker_qm', 'breaker', 'mcb_1p', 'mcb_2p', 'mcb_3p', 'mcb_4p',
  'rcd_2p', 'rcd_4p', 'motor_3ph', 'motor_3ph_ind', 'motor_3ph_dahlander',
  'motor_1ph', 'motor_dc', 'motor_dc_shunt', 'motor_dc_series',
]);

interface WireStartState {
  nodeId: string;
  pinId: string;
  fromTapPoint?: Point;
  waypoints: Point[];
}

export const SchematicView: React.FC = () => {
  const {
    theme,
    activeTemplateId,
    netlist, activeSheetId, setActiveSheetId, addSheet, renameSheet, deleteSheet,
    insertMacro, saveActiveSheetAsMacro,
    selectedNodeId, setSelectedNodeId, simRunning, setSimRunning,
    elapsedMs, simResult, stepSimulation, resetSimulation, forceShortCircuitTest,
    toolMode, setToolMode, pendingSymbol, setPendingSymbol,
    addComponentFromSymbol, updateComponent, renameComponentTag, toggleContactType,
    toggleComponentAction, setMomentaryPress, rotateComponent, deleteComponent,
    addWire, connectWireTap, deleteWire, shiftWireBend, updateWireBend, updateWireWaypoints,
    resetAllWireRoutes, branchFromWire, undo, redo, duplicateSelected, clearCanvas, setBlueprintMode,
    customSymbols,
  } = useCadStore();

  const isDark = theme === 'dark';
  const [paperWhite, setPaperWhite] = useState<boolean>(true);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState<boolean>(false);
  const [mobileTouchMode, setMobileTouchMode] = useState<'pan' | 'edit'>('edit');
  const [ercOpen, setErcOpen] = useState<boolean>(false);
  const ercRef = useRef<HTMLDivElement>(null);
  useDismissiblePopover('schematic-erc', ercOpen, () => setErcOpen(false), ercRef);
  const ercIssues = useMemo(() => runSchematicErc(netlist), [netlist]);

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const searchRef = useRef<HTMLDivElement>(null);
  useDismissiblePopover('schematic-search', searchOpen, () => setSearchOpen(false), searchRef);

  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [timingOpen, setTimingOpen] = useState<boolean>(false);
  const [timingSamples, setTimingSamples] = useState<{ tMs: number; signals: Record<string, boolean> }[]>([]);
  const [showWireLabels, setShowWireLabels] = useState<boolean>(true);
  const [showJumpOvers, setShowJumpOvers] = useState<boolean>(true);
  const [hoveredNetId, setHoveredNetId] = useState<string | null>(null);
  const [pinnedNetId, setPinnedNetId] = useState<string | null>(null);
  const activeNetId = pinnedNetId ?? hoveredNetId;

  const handleFocusErcIssue = useCallback((issue: ErcIssue) => {
    setErcOpen(false);
    if (issue.sheetId && issue.sheetId !== activeSheetId) {
      setActiveSheetId(issue.sheetId);
    }
    if (issue.nodeId) {
      setSelectedNodeId(issue.nodeId);
      window.requestAnimationFrame(() => {
        rfInstanceRef.current?.fitView({ nodes: [{ id: issue.nodeId! }], duration: 250, padding: 0.45 });
      });
    }
  }, [activeSheetId, setActiveSheetId, setSelectedNodeId]);
  const [editingPlcNodeId, setEditingPlcNodeId] = useState<string | null>(null);
  const [ghostPos, setGhostPos] = useState<Point | null>(null);
  const [wireCursorPos, setWireCursorPos] = useState<Point | null>(null);
  const [pendingRotation, setPendingRotation] = useState<number>(0);
  const [wireStart, setWireStart] = useState<WireStartState | null>(null);
  const [dragPositions, setDragPositions] = useState<Record<string, Point>>({});
  const [measuredVer, setMeasuredVer] = useState<number>(0);

  const wireStartRef = useRef<WireStartState | null>(null);
  const dragPositionsRef = useRef<Record<string, Point>>({});
  const measuredDimsRef = useRef<Map<string, { width: number; height: number }>>(new Map());
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null);

  const clearWireStart = useCallback(() => {
    wireStartRef.current = null;
    setWireStart(null);
    setWireCursorPos(null);
  }, []);

  const selectedNode = useMemo(() => netlist.nodes.find((n) => n.id === selectedNodeId) || null, [netlist.nodes, selectedNodeId]);

  useEffect(() => {
    if (!rfInstanceRef.current || netlist.nodes.length === 0) return;
    const id = window.setTimeout(() => {
      rfInstanceRef.current?.fitView({ padding: 0.14, duration: 180 });
    }, 50);
    return () => window.clearTimeout(id);
  }, [activeTemplateId, activeSheetId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if ((e.ctrlKey || e.metaKey) && ['d', 'v'].includes(e.key.toLowerCase())) { e.preventDefault(); duplicateSelected(); return; }
      if (e.key === 'Escape') {
        setPendingSymbol(null);
        setGhostPos(null);
        setPendingRotation(0);
        clearWireStart();
        setPinnedNetId(null);
        setHoveredNetId(null);
        setToolMode('select');
        setMultiSelectedIds([]);
        return;
      }
      if (e.key === 'Backspace' && wireStartRef.current && wireStartRef.current.waypoints.length > 0) {
        e.preventDefault();
        const trimmed: WireStartState = {
          ...wireStartRef.current,
          waypoints: wireStartRef.current.waypoints.slice(0, -1),
        };
        wireStartRef.current = trimmed;
        setWireStart(trimmed);
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (pendingSymbol) { setPendingRotation((r) => (r + 90) % 360); return; }
        if (selectedNodeId) rotateComponent(selectedNodeId);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNodeId) deleteComponent(selectedNodeId);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNodeId, pendingSymbol, rotateComponent, deleteComponent, undo, redo, duplicateSelected, setPendingSymbol, setToolMode, clearWireStart]);

  const trackedTimingNodes = useMemo(
    () =>
      netlist.nodes
        .filter(
          (n) =>
            !n.linkedTag &&
            (n.category === 'contactor' ||
              n.category.startsWith('motor_') ||
              n.category.startsWith('timer') ||
              n.category === 'pilot_light')
        )
        .slice(0, 6),
    [netlist.nodes]
  );

  useEffect(() => {
    if (!simRunning && elapsedMs === 0) {
      setTimingSamples([]);
      return;
    }
    if (!simRunning) return;
    if (elapsedMs % 200 !== 0) return;
    const signals: Record<string, boolean> = {};
    for (const tn of trackedTimingNodes) {
      signals[tn.tag] =
        simResult.activeNodes.includes(tn.id) ||
        Boolean(tn.state['energized'] || tn.state['running'] || tn.state['lit'] || tn.state['done']);
    }
    setTimingSamples((prev) => [...prev.slice(-35), { tMs: elapsedMs, signals }]);
  }, [simRunning, elapsedMs, trackedTimingNodes, simResult.activeNodes]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = netlist.nodes.filter((n) => !n.linkedTag);
    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (n) =>
          n.tag.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q) ||
          (n.symbolId || '').toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [netlist.nodes, searchQuery]);

  const alignSelectedNodes = useCallback(
    (axis: 'h' | 'v') => {
      if (multiSelectedIds.length < 2) return;
      const targets = netlist.nodes.filter(
        (n) => (n.sheetId || 'sheet-1') === activeSheetId && multiSelectedIds.includes(n.id)
      );
      if (targets.length < 2) return;
      const avg =
        axis === 'h'
          ? Math.round((targets.reduce((s, n) => s + (n.y ?? 0), 0) / targets.length) / 10) * 10
          : Math.round((targets.reduce((s, n) => s + (n.x ?? 0), 0) / targets.length) / 10) * 10;
      for (const n of targets) {
        updateComponent(n.id, axis === 'h' ? { y: avg } : { x: avg });
      }
    },
    [multiSelectedIds, netlist.nodes, activeSheetId, updateComponent]
  );

  const handlePinClick = useCallback((nodeId: string, pinId: string) => {
    const prev = wireStartRef.current;
    if (!prev) {
      const st: WireStartState = { nodeId, pinId, waypoints: [] };
      wireStartRef.current = st;
      setWireStart(st);
      return;
    }
    clearWireStart();
    if (prev.nodeId !== nodeId || prev.pinId !== pinId || prev.fromTapPoint) {
      let manualWaypoints: Point[] | undefined;
      if (prev.waypoints.length > 0) {
        const startNode = netlist.nodes.find((n) => n.id === prev.nodeId);
        const endNode = netlist.nodes.find((n) => n.id === nodeId);
        const startPos = prev.fromTapPoint || (startNode ? getNodePinWorldPos(startNode, prev.pinId, dragPositionsRef.current).pos : null);
        const endPos = endNode ? getNodePinWorldPos(endNode, pinId, dragPositionsRef.current).pos : null;
        if (startPos && endPos) {
          manualWaypoints = buildInteractiveOrthoPreview(startPos, prev.waypoints, endPos);
        }
      }
      addWire({
        fromNode: prev.nodeId,
        fromPin: prev.pinId,
        toNode: nodeId,
        toPin: pinId,
        ...(prev.fromTapPoint ? { fromTapPoint: prev.fromTapPoint } : {}),
        ...(manualWaypoints && manualWaypoints.length >= 2 ? { waypoints: manualWaypoints } : {}),
      });
    }
  }, [addWire, clearWireStart, netlist.nodes]);

  const handleTapWire = useCallback((targetWireIndex: number, tapPoint: Point) => {
    const prev = wireStartRef.current;
    if (!prev) return;
    clearWireStart();
    let manualWaypoints: Point[] | undefined;
    if (prev.waypoints.length > 0) {
      const startNode = netlist.nodes.find((n) => n.id === prev.nodeId);
      const startPos = prev.fromTapPoint || (startNode ? getNodePinWorldPos(startNode, prev.pinId, dragPositionsRef.current).pos : null);
      if (startPos) {
        manualWaypoints = buildInteractiveOrthoPreview(startPos, prev.waypoints, tapPoint);
      }
    }
    connectWireTap({
      fromNode: prev.nodeId,
      fromPin: prev.pinId,
      targetWireIndex,
      tapPoint,
      ...(prev.fromTapPoint ? { fromTapPoint: prev.fromTapPoint } : {}),
      ...(manualWaypoints && manualWaypoints.length >= 2 ? { waypoints: manualWaypoints } : {}),
    });
  }, [connectWireTap, clearWireStart, netlist.nodes]);

  const handleStartWireFromTap = useCallback((sourceWireIndex: number, tapPoint: Point) => {
    const w = netlist.wires[sourceWireIndex];
    if (!w) return;
    const nodeMap = new Map(netlist.nodes.map((n) => [n.id, n]));
    const fn = nodeMap.get(w.fromNode);
    const tn = nodeMap.get(w.toNode);
    const isSupply = (n?: Component, pin?: string) =>
      Boolean(n?.category === 'power_source_ac' || n?.category === 'power_source_dc' || pin === 'N' || pin === 'PE' || pin === 'DC_NEG');
    let anchorNode = w.toNode;
    let anchorPin = w.toPin;
    if (isSupply(fn, w.fromPin) && !isSupply(tn, w.toPin)) {
      anchorNode = w.fromNode;
      anchorPin = w.fromPin;
    } else if (!isSupply(tn, w.toPin)) {
      const dF = Math.hypot((fn?.x ?? 0) - tapPoint.x, (fn?.y ?? 0) - tapPoint.y);
      const dT = Math.hypot((tn?.x ?? 0) - tapPoint.x, (tn?.y ?? 0) - tapPoint.y);
      if (dF < dT) {
        anchorNode = w.fromNode;
        anchorPin = w.fromPin;
      }
    }
    const nextStart: WireStartState = { nodeId: anchorNode, pinId: anchorPin, fromTapPoint: tapPoint, waypoints: [] };
    wireStartRef.current = nextStart;
    setWireStart(nextStart);
    setWireCursorPos(tapPoint);
  }, [netlist.wires, netlist.nodes]);

  const sheets = useMemo(
    () => (netlist.sheets && netlist.sheets.length > 0 ? netlist.sheets : [{ id: 'sheet-1', name: 'Hoja 1: Fuerza y Mando' }]),
    [netlist.sheets]
  );
  const effectiveSheetId = sheets.some((s) => s.id === activeSheetId) ? activeSheetId : sheets[0].id;
  const activeSheetIndex = Math.max(0, sheets.findIndex((s) => s.id === effectiveSheetId));

  const sheetNodes = useMemo(
    () => netlist.nodes.filter((n) => (n.sheetId || 'sheet-1') === effectiveSheetId),
    [netlist.nodes, effectiveSheetId]
  );
  const sheetNodeIdSet = useMemo(() => new Set(sheetNodes.map((n) => n.id)), [sheetNodes]);

  const sheetWireEntries = useMemo(
    () =>
      netlist.wires
        .map((w, origIdx) => ({ w, origIdx }))
        .filter(({ w }) => sheetNodeIdSet.has(w.fromNode) && sheetNodeIdSet.has(w.toNode)),
    [netlist.wires, sheetNodeIdSet]
  );

  const crossRefMap = useMemo(() => computeCrossReferences(netlist), [netlist]);

  const localWirePotentials = useMemo(
    () =>
      sheetWireEntries.reduce<Record<number, typeof simResult.wirePotentials[number]>>((acc, e, localIdx) => {
        acc[localIdx] = simResult.wirePotentials[e.origIdx];
        return acc;
      }, {}),
    [sheetWireEntries, simResult.wirePotentials]
  );

  const routedWires = useMemo(
    () =>
      computeSchematicWireRoutes(
        sheetNodes,
        sheetWireEntries.map((e) => e.w),
        localWirePotentials,
        dragPositions
      ),
    [sheetNodes, sheetWireEntries, localWirePotentials, dragPositions]
  );

  const netSummaries = useMemo(
    () => buildNetSummaries(sheetNodes, sheetWireEntries.map((e) => e.w), routedWires, localWirePotentials),
    [sheetNodes, sheetWireEntries, routedWires, localWirePotentials]
  );

  const activeNetSummary = useMemo(
    () => (activeNetId ? netSummaries.get(activeNetId) ?? null : null),
    [activeNetId, netSummaries]
  );

  const connectedPinsByNode = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const add = (nid: string, pid: string) => {
      if (!map.has(nid)) map.set(nid, new Set());
      map.get(nid)!.add(pid);
    };
    for (const { w } of sheetWireEntries) {
      add(w.fromNode, w.fromPin);
      add(w.toNode, w.toPin);
    }
    return map;
  }, [sheetWireEntries]);

  const highlightedPinsByNode = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!activeNetSummary) return map;
    for (const ep of activeNetSummary.endpoints) {
      const list = map.get(ep.nodeId) || [];
      list.push(ep.pinId);
      map.set(ep.nodeId, list);
    }
    return map;
  }, [activeNetSummary]);

  const handleTogglePinNet = useCallback((netId: string | null) => {
    setPinnedNetId((prev) => (prev === netId ? null : netId));
  }, []);

  const rfNodes: Node[] = useMemo(() => {
    return sheetNodes.map((n, idx) => {
      const sym = (n.symbolId ? getSymbolById(n.symbolId) : undefined) || getDefaultSymbolForCategory(n.category);
      const symW = sym?.widthPx || 80;
      const symH = sym?.heightPx || 80;
      const savedMeasured = measuredDimsRef.current.get(n.id);
      const dragPos = dragPositions[n.id];
      const rawX = dragPos?.x ?? n.x ?? (120 + (idx % 4) * 140);
      const rawY = dragPos?.y ?? n.y ?? (90 + Math.floor(idx / 4) * 120);
      const safeX = Number.isFinite(rawX) ? rawX : 120;
      const safeY = Number.isFinite(rawY) ? rawY : 90;

      const isActive = simResult.activeNodes.includes(n.id) || n.state['closed'] === true || n.state['energized'] === true;
      const isShorted = simResult.hasShortCircuit && n.category.includes('contactor') && Boolean(n.state['energized']);
      const motorStatus = simResult.motorStates[n.id];
      const crossRefCols = (crossRefMap.get(n.id) || []).map((e) => e.summary);
      const nodeConn = connectedPinsByNode.get(n.id);
      const nodeHi = highlightedPinsByNode.get(n.id);
      const data: ElectricalNodeData = {
        comp: n,
        isSelected: n.id === selectedNodeId,
        isActive,
        isShorted,
        simRunning,
        paperWhite,
        crossRefCols,
        motorStatus,
        activePinStart: wireStart,
        connectedPins: nodeConn ? Array.from(nodeConn) : [],
        highlightedPins: nodeHi,
        isDimmedByNet: Boolean(activeNetSummary && !nodeHi),
        onDirectToggle: toggleComponentAction,
        onMomentaryPress: setMomentaryPress,
        onPinClick: handlePinClick,
      };
      return {
        id: n.id,
        type: 'electrical',
        selected: multiSelectedIds.includes(n.id) || n.id === selectedNodeId,
        position: { x: safeX, y: safeY },
        initialWidth: symW,
        initialHeight: symH,
        ...(savedMeasured ? { measured: savedMeasured } : {}),
        data,
      };
    });
  }, [sheetNodes, crossRefMap, dragPositions, measuredVer, selectedNodeId, multiSelectedIds, simResult, simRunning, paperWhite, wireStart, connectedPinsByNode, highlightedPinsByNode, activeNetSummary, toggleComponentAction, setMomentaryPress, handlePinClick]);

  const rfEdges: Edge[] = useMemo(() => {
    const pinDegree = new Map<string, number>(), nodeMap = new Map(sheetNodes.map((n) => [n.id, n]));
    for (const { w } of sheetWireEntries) {
      if (!w.fromTapPoint) pinDegree.set(`${w.fromNode}:${w.fromPin}`, (pinDegree.get(`${w.fromNode}:${w.fromPin}`) || 0) + 1);
      if (!w.tapPoint) pinDegree.set(`${w.toNode}:${w.toPin}`, (pinDegree.get(`${w.toNode}:${w.toPin}`) || 0) + 1);
    }
    return sheetWireEntries.map(({ w, origIdx }, localIdx) => {
      const route = routedWires[localIdx];
      const isHiNet = Boolean(activeNetId && route?.netId === activeNetId);
      return {
        id: `w-${origIdx}`, type: 'orthogonal', source: w.fromNode, sourceHandle: w.fromPin, target: w.toNode, targetHandle: w.toPin,
        data: {
          wireIndex: origIdx, potential: simResult.wirePotentials[origIdx] || 'FLOATING', paperWhite, toolMode, simRunning,
          isPowerWire: !(isControlEndpoint(nodeMap.get(w.fromNode), w.fromPin) || isControlEndpoint(nodeMap.get(w.toNode), w.toPin)),
          hasSourceJunction: !w.fromTapPoint && (pinDegree.get(`${w.fromNode}:${w.fromPin}`) || 0) >= 2,
          hasTargetJunction: !w.tapPoint && (pinDegree.get(`${w.toNode}:${w.toPin}`) || 0) >= 2,
          hasWireStart: Boolean(wireStart),
          points: route?.points,
          junctionPoints: route?.junctionPoints,
          crossingPoints: route?.crossingPoints,
          netId: route?.netId,
          netLabel: route?.netLabel,
          labelPoint: route?.labelPoint,
          showWireLabels,
          showJumpOvers,
          isHighlightedNet: isHiNet,
          isDimmed: Boolean(activeNetId && !isHiNet),
          isManual: route?.isManual,
          bendX: w.bendX || 0, bendY: w.bendY || 0,
          onHoverNet: setHoveredNetId,
          onSelectNet: handleTogglePinNet,
          onUpdateWireBend: updateWireBend, onUpdateWireWaypoints: updateWireWaypoints,
          onDeleteWire: deleteWire, onShiftBend: shiftWireBend, onBranchWire: branchFromWire,
          onTapWire: handleTapWire, onStartWireFromTap: handleStartWireFromTap,
        } satisfies OrthogonalEdgeData,
      };
    });
  }, [sheetNodes, sheetWireEntries, routedWires, simResult.wirePotentials, paperWhite, toolMode, simRunning, wireStart, activeNetId, showWireLabels, showJumpOvers, handleTogglePinNet, updateWireBend, updateWireWaypoints, deleteWire, shiftWireBend, branchFromWire, handleTapWire, handleStartWireFromTap]);

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    let dimChanged = false;
    for (const ch of changes) {
      if (ch.type === 'dimensions' && ch.dimensions && ch.dimensions.width > 0 && ch.dimensions.height > 0) {
        const prev = measuredDimsRef.current.get(ch.id);
        if (!prev || prev.width !== ch.dimensions.width || prev.height !== ch.dimensions.height) {
          measuredDimsRef.current.set(ch.id, { width: ch.dimensions.width, height: ch.dimensions.height });
          dimChanged = true;
        }
      } else if (ch.type === 'position') {
        if (ch.dragging && ch.position && Number.isFinite(ch.position.x) && Number.isFinite(ch.position.y)) {
          const sx = Math.round(ch.position.x / 10) * 10;
          const sy = Math.round(ch.position.y / 10) * 10;
          dragPositionsRef.current[ch.id] = { x: sx, y: sy };
          setDragPositions((prev) => (prev[ch.id]?.x === sx && prev[ch.id]?.y === sy ? prev : { ...prev, [ch.id]: { x: sx, y: sy } }));
        } else if (!ch.dragging) {
          const fallback = dragPositionsRef.current[ch.id];
          const finalPos = ch.position && Number.isFinite(ch.position.x) && Number.isFinite(ch.position.y)
            ? { x: Math.round(ch.position.x / 10) * 10, y: Math.round(ch.position.y / 10) * 10 }
            : fallback;
          if (finalPos) {
            updateComponent(ch.id, { x: finalPos.x, y: finalPos.y });
          }
          if (fallback) {
            delete dragPositionsRef.current[ch.id];
            setDragPositions((prev) => {
              if (!(ch.id in prev)) return prev;
              const copy = { ...prev };
              delete copy[ch.id];
              return copy;
            });
          }
        }
      }
    }
    if (dimChanged) setMeasuredVer((v) => v + 1);
  }, [updateComponent]);

  const handleNodeDragStop = useCallback((_e: unknown, node: Node) => {
    const fallback = dragPositionsRef.current[node.id];
    if (!fallback) return;
    delete dragPositionsRef.current[node.id];
    setDragPositions((prev) => {
      if (!(node.id in prev)) return prev;
      const copy = { ...prev };
      delete copy[node.id];
      return copy;
    });
    const sx = Math.round((Number.isFinite(node.position.x) ? node.position.x : fallback.x) / 10) * 10;
    const sy = Math.round((Number.isFinite(node.position.y) ? node.position.y : fallback.y) / 10) * 10;
    updateComponent(node.id, { x: sx, y: sy });
  }, [updateComponent]);

  const handleConnect = useCallback((c: Connection) => {
    if (c.source && c.target) {
      addWire({ fromNode: c.source, fromPin: c.sourceHandle || '2', toNode: c.target, toPin: c.targetHandle || '1' });
    }
  }, [addWire]);

  const screenToFlowSnapped = useCallback((clientX: number, clientY: number, sym?: SymbolMeta | null): Point | null => {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY) || (clientX === 0 && clientY === 0)) return null;
    if (rfInstanceRef.current) {
      const flowPos = rfInstanceRef.current.screenToFlowPosition({ x: clientX, y: clientY });
      if (!Number.isFinite(flowPos.x) || !Number.isFinite(flowPos.y)) return null;
      const w = sym?.widthPx || 0;
      const h = sym?.heightPx || 0;
      return {
        x: Math.round((flowPos.x - w / 2) / 10) * 10,
        y: Math.round((flowPos.y - h / 2) / 10) * 10,
      };
    }
    const rect = wrapperRef.current?.getBoundingClientRect();
    return {
      x: Math.max(40, Math.round((clientX - (rect?.left || 0) - (sym?.widthPx || 60) / 2) / 10) * 10),
      y: Math.max(50, Math.round((clientY - (rect?.top || 0) - (sym?.heightPx || 60) / 2) / 10) * 10),
    };
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const symId = e.dataTransfer.getData('application/cad-symbol');
    const sym: SymbolMeta | undefined = getSymbolById(symId) || ALL_IEC_SYMBOLS.find((s) => s.id === symId) || pendingSymbol || undefined;
    if (sym) {
      const pt = screenToFlowSnapped(e.clientX, e.clientY, sym);
      if (pt) addComponentFromSymbol(sym, pt, pendingRotation);
      setPendingSymbol(null);
      setGhostPos(null);
      setPendingRotation(0);
    }
  };

  const activeGuidePos = useMemo(() => {
    if (pendingSymbol && ghostPos) return { id: '__ghost__', x: ghostPos.x, y: ghostPos.y };
    const dragEntry = Object.entries(dragPositions)[0];
    if (dragEntry) return { id: dragEntry[0], x: dragEntry[1].x, y: dragEntry[1].y };
    return null;
  }, [pendingSymbol, ghostPos, dragPositions]);

  const guideLines = useMemo(() => {
    if (!activeGuidePos) return { xs: [] as number[], ys: [] as number[] };
    const xs = new Set<number>();
    const ys = new Set<number>();
    const draggedNode = sheetNodes.find((n) => n.id === activeGuidePos.id);
    const activePinsX: number[] = [activeGuidePos.x];
    const activePinsY: number[] = [activeGuidePos.y];
    if (draggedNode) {
      const dims = getSymbolDimensions(draggedNode);
      activePinsX.push(Math.round(activeGuidePos.x + dims.width / 2));
      activePinsY.push(Math.round(activeGuidePos.y + dims.height / 2));
      const sym = (draggedNode.symbolId ? getSymbolById(draggedNode.symbolId) : undefined) || getDefaultSymbolForCategory(draggedNode.category);
      for (const p of sym?.pins || []) {
        const wp = getNodePinWorldPos(draggedNode, p.id, { [draggedNode.id]: { x: activeGuidePos.x, y: activeGuidePos.y } }).pos;
        activePinsX.push(wp.x);
        activePinsY.push(wp.y);
      }
    } else if (pendingSymbol) {
      activePinsX.push(Math.round(activeGuidePos.x + (pendingSymbol.widthPx || 80) / 2));
      activePinsY.push(Math.round(activeGuidePos.y + (pendingSymbol.heightPx || 80) / 2));
      for (const p of pendingSymbol.pins || []) {
        activePinsX.push(activeGuidePos.x + p.x);
        activePinsY.push(activeGuidePos.y + p.y);
      }
    }

    for (const n of sheetNodes) {
      if (n.id === activeGuidePos.id) continue;
      const nx = n.x ?? 0;
      const ny = n.y ?? 0;
      const dims = getSymbolDimensions(n);
      const otherXs = [nx, Math.round(nx + dims.width / 2)];
      const otherYs = [ny, Math.round(ny + dims.height / 2)];
      const sym = (n.symbolId ? getSymbolById(n.symbolId) : undefined) || getDefaultSymbolForCategory(n.category);
      for (const p of sym?.pins || []) {
        const wp = getNodePinWorldPos(n, p.id).pos;
        otherXs.push(wp.x);
        otherYs.push(wp.y);
      }
      for (const ax of activePinsX) {
        if (otherXs.some((ox) => Math.abs(ox - ax) <= 2)) xs.add(ax);
      }
      for (const ay of activePinsY) {
        if (otherYs.some((oy) => Math.abs(oy - ay) <= 2)) ys.add(ay);
      }
    }
    return { xs: Array.from(xs).slice(0, 4), ys: Array.from(ys).slice(0, 4) };
  }, [activeGuidePos, sheetNodes, pendingSymbol]);

  const ghostComp = useMemo<Component | null>(() => {
    if (!pendingSymbol || !ghostPos) return null;
    const { tag, linkedTag } = getNextCorrelativeTag(netlist.nodes, pendingSymbol);
    const isGhostNc = pendingSymbol.id.endsWith('-nc') || pendingSymbol.id === 'emergency-stop' || pendingSymbol.category === 'pushbutton_nc';
    return {
      id: '__ghost_preview__', tag, linkedTag, symbolId: pendingSymbol.id, category: pendingSymbol.category,
      state: { ...(isGhostNc ? { type: 'NC' } : {}), closed: isGhostNc }, dinWidthMm: pendingSymbol.dinWidthMm,
      powerLossW: pendingSymbol.powerLossW, thermalZone: pendingSymbol.thermalZone, pins: pendingSymbol.pins,
      x: ghostPos.x, y: ghostPos.y, rotation: pendingRotation,
    };
  }, [pendingSymbol, ghostPos, pendingRotation, netlist.nodes]);

  const rubberWirePts = useMemo(() => {
    if (!wireStart || simRunning) return null;
    let startPos = wireStart.fromTapPoint;
    if (!startPos) {
      const startNode = netlist.nodes.find((n) => n.id === wireStart.nodeId);
      if (!startNode) return null;
      startPos = getNodePinWorldPos(startNode, wireStart.pinId, dragPositions).pos;
    }
    if (!wireCursorPos && wireStart.waypoints.length === 0) return null;
    return buildInteractiveOrthoPreview(startPos, wireStart.waypoints, wireCursorPos);
  }, [wireStart, wireCursorPos, simRunning, netlist.nodes, dragPositions]);

  const rubberWirePath = useMemo(() => (rubberWirePts ? pointsToSvgPath(rubberWirePts) : null), [rubberWirePts]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden select-none">
      <CadeToolbar
        simRunning={simRunning} onPlay={() => setSimRunning(true)} onStop={resetSimulation}
        onPause={() => setSimRunning(false)} onStep={() => stepSimulation(10)} onShortTest={forceShortCircuitTest}
        elapsedMs={elapsedMs} hasShortCircuit={simResult.hasShortCircuit} paperWhite={paperWhite}
        onTogglePaper={() => setPaperWhite(!paperWhite)} toolMode={toolMode} onSetToolMode={setToolMode}
        pendingSymbol={pendingSymbol} onSelectSymbol={(s) => { setSelectedNodeId(null); setPendingSymbol(s); setPendingRotation(0); }}
        onQuickInsertSymbol={(s) => addComponentFromSymbol(s, undefined, pendingRotation)}
        onInsertMacro={(mac) => insertMacro(mac)}
        onSaveSheetAsMacro={(name) => saveActiveSheetAsMacro(name)}
        onUndo={undo} onRedo={redo} onDuplicate={duplicateSelected} onClearCanvas={clearCanvas}
        onFitView={() => rfInstanceRef.current?.fitView({ padding: 0.14, duration: 220 })}
        onResetWireRoutes={resetAllWireRoutes}
        onOpenBlueprint={() => setBlueprintMode('schematic')}
        mobilePaletteOpen={mobilePaletteOpen}
        customSymbols={customSymbols}
        isDark={isDark}
        onToggleMobilePalette={(open) => {
          if (open) setSelectedNodeId(null);
          setMobilePaletteOpen(open);
        }}
      />

      {/* Barra Multi-Hoja minimalista (Fuerza, Mando, Auxiliares) */}
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 border-b text-[11px] overflow-x-auto shrink-0 transition-colors ${
          isDark
            ? 'bg-[#0A0A0C] border-white/[0.08] text-[#F5F5F7]'
            : 'bg-[#FFFFFF] border-black/[0.06] text-[#1D1D1F]'
        }`}
      >
        {sheets.map((sh, idx) => {
          const active = sh.id === effectiveSheetId;
          return (
            <div
              key={sh.id}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border cursor-pointer shrink-0 transition-colors ${
                active
                  ? isDark
                    ? 'bg-[#0A84FF] text-white border-transparent font-medium shadow-sm'
                    : 'bg-[#0066CC] text-white border-transparent font-medium shadow-sm'
                  : isDark
                    ? 'bg-white/[0.05] text-[#D1D1D6] border-white/[0.08] hover:bg-white/[0.10]'
                    : 'bg-[#F5F5F7] text-[#3A3A3C] border-transparent hover:bg-black/[0.06]'
              }`}
              onClick={() => setActiveSheetId(sh.id)}
              onDoubleClick={() => {
                const next = window.prompt('Nombre de la hoja:', sh.name);
                if (next) renameSheet(sh.id, next);
              }}
            >
              <FileText className="w-3 h-3 shrink-0 opacity-80" />
              <span>{idx + 1}. {sh.name}</span>
              {sheets.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); deleteSheet(sh.id); }}
                  className="ml-0.5 opacity-70 hover:opacity-100"
                  title="Eliminar hoja"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => addSheet()}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            isDark
              ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
              : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Agregar nueva hoja al proyecto"
        >
          <Plus className="w-3 h-3" /> Hoja
        </button>

        <div className={`h-3.5 w-px mx-0.5 shrink-0 ${isDark ? 'bg-white/[0.10]' : 'bg-black/[0.10]'}`} />

        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            searchOpen
              ? isDark ? 'bg-[#0A84FF] text-white border-transparent' : 'bg-[#0066CC] text-white border-transparent'
              : isDark
                ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
                : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Buscar componente por Tag (Ctrl+K)"
        >
          <Search className="w-3 h-3" /> <span className="hidden sm:inline">Buscar</span>
        </button>

        <button
          type="button"
          onClick={() => setTimingOpen((v) => !v)}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            timingOpen
              ? isDark ? 'bg-[#0A84FF] text-white border-transparent' : 'bg-[#0066CC] text-white border-transparent'
              : isDark
                ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
                : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Cronograma lógico de señales en vivo"
        >
          <Activity className="w-3 h-3" /> <span className="hidden sm:inline">Cronograma</span>
        </button>

        <div className={`h-3.5 w-px mx-0.5 shrink-0 ${isDark ? 'bg-white/[0.10]' : 'bg-black/[0.10]'}`} />

        <button
          type="button"
          aria-pressed={showWireLabels}
          onClick={() => setShowWireLabels((v) => !v)}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            showWireLabels
              ? isDark ? 'bg-[#0A84FF]/20 text-[#60A5FA] border-[#0A84FF]/35' : 'bg-[#0071E3]/10 text-[#0071E3] border-[#0071E3]/25'
              : isDark
                ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
                : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Mostrar u ocultar numeración equipotencial de cables (IEC)"
        >
          <Tag className="w-3 h-3" /> <span className="hidden sm:inline">N° Cables</span>
        </button>

        <button
          type="button"
          aria-pressed={showJumpOvers}
          onClick={() => setShowJumpOvers((v) => !v)}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            showJumpOvers
              ? isDark ? 'bg-[#0A84FF]/20 text-[#60A5FA] border-[#0A84FF]/35' : 'bg-[#0071E3]/10 text-[#0071E3] border-[#0071E3]/25'
              : isDark
                ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
                : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Mostrar arcos de salto en cruces de conductores distintos"
        >
          <Spline className="w-3 h-3" /> <span className="hidden sm:inline">Saltos</span>
        </button>

        <button
          type="button"
          onClick={() => {
            resetAllWireRoutes();
            showToast('Conductores reordenados automáticamente', 'success');
          }}
          className={`px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 shrink-0 transition-colors ${
            isDark
              ? 'bg-white/[0.05] hover:bg-white/[0.10] text-[#D1D1D6] border-white/[0.08]'
              : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
          }`}
          title="Recalcular auto-ruteo ortogonal ordenado en toda la hoja"
        >
          <Workflow className="w-3 h-3" /> <span className="hidden md:inline">Ordenar Cables</span>
        </button>

        {simRunning && Object.keys(simResult.motorStates).length > 0 && (
          <span
            className={`px-2.5 py-1 rounded-full border font-mono tabular-nums font-medium shrink-0 ${
              isDark
                ? 'bg-[#0A84FF]/15 border-[#0A84FF]/35 text-[#2997FF]'
                : 'bg-[#0066CC]/10 border-[#0066CC]/25 text-[#0066CC]'
            }`}
          >
            {Object.entries(simResult.motorStates)
              .map(([mId, st]) => {
                const tag = netlist.nodes.find((n) => n.id === mId)?.tag || 'M';
                return `${tag}: ${st.currentA}A${st.inrushActive ? '⚡' : ''}`;
              })
              .join(' · ')}
          </span>
        )}

        <div ref={ercRef} className="relative ml-auto shrink-0">
          <button
            type="button"
            onClick={() => setErcOpen((v) => !v)}
            className={`px-2.5 py-1 rounded-full border text-[11px] font-medium flex items-center gap-1 transition-colors ${
              ercIssues.length === 0
                ? isDark
                  ? 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158] hover:bg-[#30D158]/25'
                  : 'bg-emerald-50 border-emerald-200 text-[#16A34A] hover:bg-emerald-100/70'
                : isDark
                  ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/35 text-[#FF9F0A] hover:bg-[#FF9F0A]/25'
                  : 'bg-amber-50 border-amber-200 text-[#D97706] hover:bg-amber-100/70'
            }`}
            title="Verificación Eléctrica ERC del esquema activo"
          >
            {ercIssues.length === 0 ? <CheckCircle2 className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
            <span>{ercIssues.length === 0 ? 'ERC OK' : `ERC (${ercIssues.length})`}</span>
          </button>
          {ercOpen && (
            <div
              className={`absolute right-0 top-full mt-1.5 w-72 sm:w-80 rounded-2xl border backdrop-blur-xl p-3 space-y-2 z-50 text-xs ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_12px_36px_rgba(0,0,0,0.12)]'
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-1.5 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                <span className="font-semibold">Verificación Eléctrica (ERC)</span>
                <button type="button" onClick={() => setErcOpen(false)} className={`p-1 rounded-full ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'}`}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {ercIssues.length === 0 ? (
                <div className="text-[#16A34A] dark:text-[#30D158] text-[11.5px] py-1">Sin observaciones normativas ni nodos aislados.</div>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-1.5">
                  {ercIssues.map((iss) => (
                    <button
                      key={iss.id}
                      type="button"
                      onClick={() => handleFocusErcIssue(iss)}
                      className={`w-full text-left p-2 rounded-xl border space-y-0.5 transition-colors ${
                        isDark
                          ? 'border-white/[0.08] bg-white/[0.03] hover:border-[#0A84FF]/50'
                          : 'border-black/[0.06] bg-[#F5F5F7] hover:border-[#0066CC]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                        <span className={iss.severity === 'error' ? 'text-[#DC2626] dark:text-[#FF453A] font-semibold' : 'text-[#D97706] dark:text-[#FF9F0A] font-semibold'}>{iss.code}</span>
                        {iss.nodeId && <span className="text-[#0066CC] dark:text-[#2997FF]">Ir al elemento →</span>}
                      </div>
                      <div className="text-[11px]">{iss.message}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {searchOpen && (
          <div
            ref={searchRef}
            className={`absolute top-3 left-3 sm:left-auto sm:right-3 z-50 w-72 rounded-2xl border backdrop-blur-xl p-2.5 space-y-2 text-xs ${
              isDark
                ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-[#F5F5F7] shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
                : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-[0_12px_36px_rgba(0,0,0,0.12)]'
            }`}
          >
            <div
              className={`flex items-center gap-1.5 border rounded-xl px-2.5 py-1.5 ${
                isDark ? 'bg-[#141416] border-white/[0.10]' : 'bg-[#F5F5F7] border-black/[0.06]'
              }`}
            >
              <Search className="w-3.5 h-3.5 opacity-55 shrink-0" />
              <input
                type="text"
                autoFocus
                aria-label="Buscar componente en esquema"
                placeholder="Buscar tag (KM1, Q1, S0)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent outline-none text-xs"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="opacity-60 hover:opacity-100">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-0.5">
              {searchResults.length === 0 ? (
                <div className={`text-[11px] px-2 py-1.5 ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`}>Sin coincidencias</div>
              ) : (
                searchResults.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (n.sheetId && n.sheetId !== effectiveSheetId) setActiveSheetId(n.sheetId);
                      setSelectedNodeId(n.id);
                      setSearchOpen(false);
                      window.requestAnimationFrame(() => {
                        rfInstanceRef.current?.fitView({ nodes: [{ id: n.id }], duration: 250, padding: 0.45 });
                      });
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                      isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.05]'
                    }`}
                  >
                    <span className="font-mono font-semibold text-[#0066CC] dark:text-[#2997FF]">{n.tag}</span>
                    <span className={`text-[10.5px] truncate ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`}>{n.symbolId || n.category}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {multiSelectedIds.length >= 2 && (
          <div
            className={`absolute top-3 left-3 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-xl border text-[11px] ${
              isDark
                ? 'bg-[#1C1C1E]/95 border-white/[0.12] text-white shadow-xl'
                : 'bg-white/95 border-black/[0.08] text-[#1D1D1F] shadow-lg'
            }`}
          >
            <span className="font-semibold text-[#0066CC] dark:text-[#2997FF] mr-1">{multiSelectedIds.length} selec.</span>
            <button
              type="button"
              onClick={() => alignSelectedNodes('h')}
              className={`px-2 py-0.5 rounded-full flex items-center gap-1 font-medium ${isDark ? 'bg-white/[0.08] hover:bg-white/[0.15]' : 'bg-[#F5F5F7] hover:bg-black/[0.08]'}`}
              title="Alinear horizontalmente"
            >
              <AlignCenterHorizontal className="w-3 h-3" /> Alinear H
            </button>
            <button
              type="button"
              onClick={() => alignSelectedNodes('v')}
              className={`px-2 py-0.5 rounded-full flex items-center gap-1 font-medium ${isDark ? 'bg-white/[0.08] hover:bg-white/[0.15]' : 'bg-[#F5F5F7] hover:bg-black/[0.08]'}`}
              title="Alinear verticalmente"
            >
              <AlignCenterVertical className="w-3 h-3" /> Alinear V
            </button>
          </div>
        )}

        <div
          ref={wrapperRef}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (pendingSymbol) {
              const pt = screenToFlowSnapped(e.clientX, e.clientY, pendingSymbol);
              if (pt) setGhostPos(pt);
            }
          }}
          onDrop={handleDrop}
          onDragLeave={() => { if (pendingSymbol) setGhostPos(null); }}
          onMouseMove={(e) => {
            if (pendingSymbol) {
              const pt = screenToFlowSnapped(e.clientX, e.clientY, pendingSymbol);
              if (pt) setGhostPos(pt);
            } else if (wireStart && !simRunning) {
              const pt = screenToFlowSnapped(e.clientX, e.clientY, null);
              if (pt) setWireCursorPos(pt);
            }
          }}
          className={`flex-1 relative h-full min-h-0 ${paperWhite ? 'bg-[#FFFFFF] text-[#1D1D1F]' : 'bg-[#09090B] text-[#F5F5F7]'}`}
        >
          <CadeSheetFrame
            projectName={netlist.name || 'Esquema Eléctrico Industrial'}
            nodeCount={sheetNodes.length}
            wireCount={sheetWireEntries.length}
            simRunning={simRunning}
            paperWhite={paperWhite}
            sheetLabel={`${activeSheetIndex + 1}/${sheets.length}`}
          />

          {/* Banner flotante contextual en colocación o cableado paso a paso (estilo CADe_SIMU) */}
          {(wireStart || pendingSymbol) && !simRunning && (
            <div className="absolute top-3 right-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0071E3] text-white font-medium text-[11px] shadow-lg max-w-[calc(100%-24px)]">
              <span className="truncate">
                {wireStart
                  ? `Cable desde ${wireStart.fromTapPoint ? 'empalme' : `:${wireStart.pinId}`} · Clic en hoja fija esquina 90°${wireStart.waypoints.length > 0 ? ` (${wireStart.waypoints.length})` : ''} · Clic en borne o cable conecta`
                  : `Ubicando ${pendingSymbol?.name} — Toca la hoja para soltar`}
              </span>
              <button
                onClick={() => { clearWireStart(); setPendingSymbol(null); setGhostPos(null); }}
                className="p-0.5 rounded-full bg-white/20 hover:bg-white/30"
                title="Cancelar (Esc)"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* HUD flotante de inspección de red eléctrica (Rayos X: muestra Red + bornes conectados) */}
          {activeNetSummary && !wireStart && (
            <div
              role="status"
              aria-label="Inspección de red eléctrica activa"
              className={`absolute bottom-[74px] md:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border backdrop-blur-xl text-[11.5px] shadow-lg max-w-[calc(100%-24px)] ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.14] text-[#F5F5F7]'
                  : 'bg-white/95 border-black/[0.09] text-[#1D1D1F]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0071E3] dark:text-[#38bdf8] shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#0071E3] dark:bg-[#38bdf8]" />
                Red {activeNetSummary.label}
              </span>
              {activeNetSummary.potential !== 'FLOATING' && (
                <span className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-semibold shrink-0 ${
                  isDark ? 'bg-white/[0.08] text-[#D1D1D6]' : 'bg-[#F5F6F9] text-[#3A3A3C]'
                }`}>
                  {activeNetSummary.potential}
                </span>
              )}
              <span className={`font-mono truncate ${isDark ? 'text-[#D1D1D6]' : 'text-[#3A3A3C]'}`}>
                {activeNetSummary.summaryText}
              </span>
              {pinnedNetId && (
                <button
                  type="button"
                  onClick={() => setPinnedNetId(null)}
                  className={`p-0.5 rounded-full shrink-0 ${isDark ? 'hover:bg-white/[0.12]' : 'hover:bg-black/[0.07]'}`}
                  title="Cerrar inspección de red (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Barra Táctil Inferior para Celular (zona del pulgar con objetivos ≥ 44px) */}
          {!mobilePaletteOpen && !selectedNode && (
            <div
              role="toolbar"
              aria-label="Controles táctiles de esquema"
              className={`md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1.5 rounded-full border backdrop-blur-2xl max-w-[calc(100%-16px)] ${
                isDark
                  ? 'bg-[#1C1C1E]/95 border-white/[0.14] text-[#F5F5F7] shadow-[0_12px_32px_rgba(0,0,0,0.65)]'
                  : 'bg-white/95 border-black/[0.09] text-[#1D1D1F] shadow-[0_10px_28px_rgba(15,23,42,0.14)]'
              }`}
            >
              <button
                type="button"
                aria-pressed={mobileTouchMode === 'pan'}
                onClick={() => setMobileTouchMode((m) => (m === 'pan' ? 'edit' : 'pan'))}
                className={`min-h-[44px] px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors touch-manipulation shrink-0 ${
                  mobileTouchMode === 'pan'
                    ? isDark
                      ? 'bg-[#0A84FF]/22 text-[#60A5FA] ring-1 ring-[#0A84FF]/50'
                      : 'bg-[#0071E3]/14 text-[#0071E3] ring-1 ring-[#0071E3]/35'
                    : isDark
                      ? 'text-[#D1D1D6] active:bg-white/[0.10]'
                      : 'text-[#3A3A3C] active:bg-black/[0.06]'
                }`}
                title={mobileTouchMode === 'pan' ? 'Modo Navegar activo: mueve el plano sin arrastrar piezas' : 'Modo Editar activo'}
              >
                {mobileTouchMode === 'pan' ? <Hand className="w-4 h-4" /> : <MousePointerClick className="w-4 h-4" />}
                <span>{mobileTouchMode === 'pan' ? 'Navegar' : 'Editar'}</span>
              </button>

              <button
                type="button"
                onClick={() => (simRunning ? resetSimulation() : setSimRunning(true))}
                aria-label={simRunning ? 'Detener simulación' : 'Simular circuito'}
                className={`min-w-[44px] min-h-[44px] px-2.5 rounded-full flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
                  simRunning
                    ? 'bg-[#DC2626] text-white'
                    : isDark
                      ? 'bg-[#30D158] text-[#052e16]'
                      : 'bg-[#16A34A] text-white'
                }`}
              >
                {simRunning ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              </button>

              <button
                type="button"
                onClick={undo}
                aria-label="Deshacer"
                className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
                  isDark ? 'text-[#D1D1D6] active:bg-white/[0.10]' : 'text-[#3A3A3C] active:bg-black/[0.06]'
                }`}
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => rfInstanceRef.current?.fitView({ padding: 0.14, duration: 220 })}
                aria-label="Encuadrar vista"
                className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors touch-manipulation shrink-0 ${
                  isDark ? 'text-[#D1D1D6] active:bg-white/[0.10]' : 'text-[#3A3A3C] active:bg-black/[0.06]'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {!simRunning && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(null);
                    setMobileTouchMode('edit');
                    setMobilePaletteOpen(true);
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-white font-medium text-[12px] flex items-center gap-1 shadow-sm touch-manipulation shrink-0 ${
                    isDark ? 'bg-[#0A84FF] active:bg-[#2997FF]' : 'bg-[#0071E3] active:bg-[#0055B3]'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Símbolos
                </button>
              )}
            </div>
          )}

          <ReactFlow
            onInit={(inst) => { rfInstanceRef.current = inst; }}
            nodes={rfNodes}
            edges={rfEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodesDraggable={!simRunning && mobileTouchMode === 'edit'}
            nodesConnectable={!simRunning && mobileTouchMode === 'edit'}
            connectionMode={ConnectionMode.Loose}
            onNodesChange={handleNodesChange}
            onNodeDragStop={handleNodeDragStop}
            minZoom={0.25}
            maxZoom={2.5}
            translateExtent={[[-800, -500], [3800, 2800]]}
            onSelectionChange={({ nodes: sel }) => setMultiSelectedIds(sel.map((x) => x.id))}
            onNodeClick={(e, n) => {
              if (mobileTouchMode === 'pan' && !simRunning) return;
              if (toolMode === 'eraser') deleteComponent(n.id);
              else {
                setMobilePaletteOpen(false);
                setSelectedNodeId(n.id);
                if (e.shiftKey) {
                  setMultiSelectedIds((prev) => (prev.includes(n.id) ? prev.filter((x) => x !== n.id) : [...prev, n.id]));
                } else {
                  setMultiSelectedIds([n.id]);
                }
              }
            }}
            onNodeDoubleClick={(_e, n) => {
              const found = netlist.nodes.find((c) => c.id === n.id);
              if (found?.category === 'plc_module') setEditingPlcNodeId(found.id);
            }}
            onPaneContextMenu={(e) => {
              if (wireStartRef.current) {
                e.preventDefault();
                clearWireStart();
              }
            }}
            onPaneClick={(e) => {
              if (wireStartRef.current && !simRunning) {
                // Dibujo ortogonal paso a paso estilo CADe_SIMU: cada clic en hoja fija una esquina 90°
                const pt = screenToFlowSnapped(e.clientX, e.clientY, null);
                if (pt) {
                  const nextState: WireStartState = {
                    ...wireStartRef.current,
                    waypoints: [...wireStartRef.current.waypoints, pt],
                  };
                  wireStartRef.current = nextState;
                  setWireStart(nextState);
                }
                return;
              }
              if (pinnedNetId) setPinnedNetId(null);
              if (pendingSymbol) {
                const pt = screenToFlowSnapped(e.clientX, e.clientY, pendingSymbol);
                if (pt) addComponentFromSymbol(pendingSymbol, pt, pendingRotation);
                if (!e.shiftKey) { setPendingSymbol(null); setGhostPos(null); setPendingRotation(0); }
              } else {
                setSelectedNodeId(null);
              }
            }}
            onConnect={handleConnect}
            snapToGrid
            snapGrid={[10, 10]}
            fitView
          >
            <Background color={paperWhite ? '#d1d5db' : '#334155'} gap={10} size={0.9} />
            <Controls className="!hidden md:!flex !bottom-20 !left-6" />

            <ViewportPortal>
              <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
                {guideLines.xs.map((gx) => (
                  <line key={`gx-${gx}`} x1={gx} y1={-400} x2={gx} y2={1600} stroke="#06b6d4" strokeWidth={0.9} strokeDasharray="4 4" strokeOpacity={0.75} />
                ))}
                {guideLines.ys.map((gy) => (
                  <line key={`gy-${gy}`} x1={-400} y1={gy} x2={2200} y2={gy} stroke="#06b6d4" strokeWidth={0.9} strokeDasharray="4 4" strokeOpacity={0.75} />
                ))}
                {rubberWirePath && (
                  <g>
                    <path d={rubberWirePath} fill="none" stroke="#0071E3" strokeWidth={1.8} strokeDasharray="5 3" />
                    {(wireStart?.waypoints || []).map((wp, wi) => (
                      <circle key={`wp-${wi}`} cx={wp.x} cy={wp.y} r={3.2} fill="#0071E3" stroke="#ffffff" strokeWidth={1.2} />
                    ))}
                  </g>
                )}
              </svg>

              {pendingSymbol && ghostPos && ghostComp && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${ghostPos.x}px`,
                    top: `${ghostPos.y}px`,
                    width: `${pendingSymbol.widthPx || 80}px`,
                    height: `${pendingSymbol.heightPx || 80}px`,
                    transform: pendingRotation ? `rotate(${pendingRotation}deg)` : undefined,
                    pointerEvents: 'none',
                    zIndex: 60,
                  }}
                  className="text-cyan-600 opacity-85 ring-1 ring-dashed ring-cyan-500 bg-cyan-400/10 rounded-sm"
                >
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-cyan-700 text-white font-mono font-bold text-[8px] whitespace-nowrap shadow">
                    {ghostComp.tag} ({ghostPos.x},{ghostPos.y}) Rot:{pendingRotation}° [R]
                  </div>
                  {POWER_GHOST_CATS.has(pendingSymbol.category) ? (
                    <IecPowerSvg comp={ghostComp} closed={Boolean(ghostComp.state['closed'])} tripped={false} paperWhite={paperWhite} />
                  ) : (
                    <IecControlSvg comp={ghostComp} closed={Boolean(ghostComp.state['closed'])} energized={false} paperWhite={paperWhite} />
                  )}
                  {(pendingSymbol.pins || []).map((pin) => (
                    <span
                      key={pin.id}
                      style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-cyan-500 border border-white shadow"
                    />
                  ))}
                </div>
              )}
            </ViewportPortal>
          </ReactFlow>
        </div>

        {selectedNode && (
          <InspectorPanel
            selectedNode={selectedNode} allNodes={netlist.nodes} wires={netlist.wires}
            onUpdate={updateComponent} onRenameTag={renameComponentTag} onToggleContactType={toggleContactType}
            onToggleAction={toggleComponentAction} onRotate={rotateComponent}
            onDelete={deleteComponent} onDuplicate={duplicateSelected}
            onEditPlcLadder={(nodeId) => setEditingPlcNodeId(nodeId)}
            onClose={() => setSelectedNodeId(null)}
            isDark={isDark}
          />
        )}
      </div>

      {timingOpen && (
        <div
          className={`shrink-0 h-28 border-t px-4 py-2 flex flex-col gap-1.5 ${
            isDark
              ? 'bg-[#141416] border-white/[0.08] text-[#F5F5F7]'
              : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#2997FF]" />
              Cronograma Lógico ({trackedTimingNodes.length} señales · {(elapsedMs / 1000).toFixed(1)}s)
            </span>
            <button type="button" onClick={() => setTimingOpen(false)} className="opacity-60 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {trackedTimingNodes.length === 0 ? (
            <div className={`text-[11px] ${isDark ? 'text-[#86868B]' : 'text-[#6E6E73]'}`}>
              Agrega contactores, temporizadores o motores para visualizar ondas en simulación.
            </div>
          ) : (
            <svg viewBox="0 0 600 84" preserveAspectRatio="none" className={`w-full flex-1 rounded-xl border ${isDark ? 'bg-[#0A0A0C] border-white/[0.08]' : 'bg-white border-black/[0.06]'}`}>
              {trackedTimingNodes.map((tn, rowIdx) => {
                const rowH = 84 / trackedTimingNodes.length;
                const yLow = (rowIdx + 1) * rowH - 3;
                const yHigh = rowIdx * rowH + 3;
                const liveNow =
                  simResult.activeNodes.includes(tn.id) ||
                  Boolean(tn.state['energized'] || tn.state['running'] || tn.state['lit'] || tn.state['done']);
                let dPath = `M 58 ${liveNow ? yHigh.toFixed(1) : yLow.toFixed(1)} H 594`;
                if (timingSamples.length > 0) {
                  const firstY = timingSamples[0].signals[tn.tag] ? yHigh : yLow;
                  const segs = [`M 58 ${firstY.toFixed(1)}`];
                  for (let i = 1; i < timingSamples.length; i++) {
                    const x = (58 + (i / Math.max(1, timingSamples.length - 1)) * 536).toFixed(1);
                    const y = (timingSamples[i].signals[tn.tag] ? yHigh : yLow).toFixed(1);
                    segs.push(`H ${x} V ${y}`);
                  }
                  segs.push('H 594');
                  dPath = segs.join(' ');
                }
                const colors = ['#0066CC', '#D97706', '#16A34A', '#E11D48', '#7C3AED', '#0891B2'];
                return (
                  <g key={tn.id}>
                    <text x={6} y={yLow - 1} fontSize={8} fontWeight="bold" fill={colors[rowIdx % colors.length]} fontFamily="monospace">
                      {tn.tag}
                    </text>
                    <path d={dPath} fill="none" stroke={colors[rowIdx % colors.length]} strokeWidth={1.6} />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      )}

      {editingPlcNodeId && (() => {
        const plc = netlist.nodes.find((n) => n.id === editingPlcNodeId);
        if (!plc) return null;
        return (
          <PlcLadderEditorModal
            plcNode={plc}
            simRunning={simRunning}
            onSaveRungs={(nextRungs: PlcLadderRung[]) =>
              updateComponent(plc.id, { state: { ...plc.state, ladderRungs: nextRungs } })
            }
            onClose={() => setEditingPlcNodeId(null)}
          />
        );
      })()}
    </div>
  );
};
