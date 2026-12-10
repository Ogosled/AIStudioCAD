import React, { useEffect } from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import type { Component, Pin } from '@cad/shared-schemas';
import { getDefaultSymbolForCategory, getSymbolById } from '@cad/symbol-assets';
import type { MotorStatus } from '@cad/simulation-engine';
import { IecPowerSvg } from './IecPowerSvg';
import { IecControlSvg } from './IecControlSvg';

export interface ElectricalNodeData extends Record<string, unknown> {
  comp: Component;
  isSelected: boolean;
  isActive: boolean;
  isShorted: boolean;
  simRunning?: boolean;
  isGhost?: boolean;
  paperWhite?: boolean;
  crossRefCols: string[];
  motorStatus?: MotorStatus;
  activePinStart?: { nodeId: string; pinId: string } | null;
  connectedPins?: string[];
  highlightedPins?: string[];
  isDimmedByNet?: boolean;
  onDirectToggle: (id: string) => void;
  onMomentaryPress?: (id: string, pressed: boolean) => void;
  onPinClick?: (nodeId: string, pinId: string) => void;
}

const POWER_CATEGORIES = new Set([
  'power_source_ac', 'power_source_dc', 'power_supply_dc', 'control_transformer',
  'fuse_holder', 'motor_breaker_qm', 'breaker', 'mcb_1p', 'mcb_2p', 'mcb_3p', 'mcb_4p',
  'rcd_2p', 'rcd_4p', 'motor_3ph', 'motor_3ph_ind', 'motor_3ph_dahlander',
  'motor_1ph', 'motor_dc', 'motor_dc_shunt', 'motor_dc_series',
]);

export const ElectricalSymbolNode: React.FC<NodeProps> = ({ data }) => {
  const {
    comp, isSelected, isActive, isShorted, simRunning = false, isGhost = false,
    paperWhite = true, crossRefCols, motorStatus, activePinStart,
    connectedPins, highlightedPins, isDimmedByNet = false,
    onDirectToggle, onMomentaryPress, onPinClick,
  } = data as unknown as ElectricalNodeData;

  const updateNodeInternals = useUpdateNodeInternals();
  const symMeta = (comp.symbolId ? getSymbolById(comp.symbolId) : undefined) || getDefaultSymbolForCategory(comp.category);
  const pins: Pin[] = symMeta.pins && symMeta.pins.length > 0 ? symMeta.pins : comp.pins || [];
  const widthPx = symMeta.widthPx || 80;
  const heightPx = symMeta.heightPx || 80;
  const isSupplyBar = comp.category === 'power_source_ac';
  const isCoilSymbol = ['coil-a1-a2', 'coil-timer-on', 'coil-timer-off', 'coil-brake', 'timer-on-delay'].includes(comp.symbolId || '');

  useEffect(() => {
    if (!isGhost) updateNodeInternals(comp.id);
  }, [comp.id, comp.symbolId, comp.rotation, pins.length, isGhost, updateNodeInternals]);

  const isPowerSymbol =
    POWER_CATEGORIES.has(comp.category) ||
    (comp.category === 'thermal_relay' && comp.symbolId !== 'thermal-contact-nc' && comp.symbolId !== 'thermal-contact-no') ||
    (comp.category === 'contactor' && comp.symbolId !== 'coil-a1-a2' && comp.dinWidthMm > 0 && !comp.linkedTag);

  const isNC =
    comp.category === 'pushbutton_nc' || comp.category === 'emergency_stop' ||
    comp.symbolId === 'aux-contact-nc' || comp.symbolId === 'timer-contact-nc' ||
    comp.symbolId === 'thermal-contact-nc' || (comp.symbolId !== 'limit-switch' && comp.state['type'] === 'NC');

  const isSensor = comp.category === 'limit_switch';
  const isSensorDual = comp.symbolId === 'limit-switch';
  const sensorActuated = isSensor && Boolean(
    comp.state['actuated'] === true ||
    comp.state['pressed'] === true ||
    (!isSensorDual && !isNC && comp.state['closed'] === true)
  );

  // En modo Edición (!simRunning), los símbolos muestran su geometría normativa IEC 60617 en reposo:
  // NA y disyuntores (Q1, Q2, S1, KM1) abiertos a la izquierda dejando aire; NC (F1 95-96, S0 1-2) cerrados a la derecha
  const simClosed = comp.category === 'auxiliary_relay' && typeof comp.state['closed'] === 'boolean'
    ? comp.state['closed']
    : isSensor
      ? (isSensorDual ? sensorActuated : isNC ? !sensorActuated : sensorActuated)
      : isNC
        ? (comp.category === 'pushbutton_nc' || comp.category === 'emergency_stop' || comp.category === 'pushbutton'
            ? comp.state['pressed'] !== true
            : comp.symbolId === 'thermal-contact-nc' || comp.category === 'thermal_relay'
              ? comp.state['tripped'] !== true
              : comp.symbolId === 'timer-contact-nc'
                ? comp.state['done'] !== true
                : comp.state['energized'] !== true)
        : Boolean(comp.state['closed'] === true || comp.state['mainContactsClosed'] === true || comp.state['pressed'] === true || comp.state['energized'] === true);

  const isMomentary = comp.category === 'pushbutton' || comp.category === 'pushbutton_no' || comp.category === 'pushbutton_nc';
  const isSlaveContact = comp.category === 'auxiliary_relay' || comp.symbolId?.startsWith('thermal-contact');
  const closed = (simRunning || comp.state['pressed'] === true || sensorActuated || (isSlaveContact && comp.state['energized'] === true))
    ? simClosed
    : isNC;
  const energized = Boolean((simRunning || comp.state['energized'] === true) && (comp.state['energized'] === true || isActive || sensorActuated));
  const tripped = Boolean(comp.state['tripped'] === true);
  const timerDone = Boolean(comp.state['done'] === true && comp.category.startsWith('timer'));

  return (
    <div
      onPointerDown={(e) => {
        if (!simRunning || isGhost || !isMomentary || !onMomentaryPress) return;
        e.stopPropagation(); onMomentaryPress(comp.id, true);
      }}
      onPointerUp={(e) => {
        if (!simRunning || isGhost || !isMomentary || !onMomentaryPress || !comp.state['pressed']) return;
        e.stopPropagation(); onMomentaryPress(comp.id, false);
      }}
      onPointerLeave={() => {
        if (simRunning && !isGhost && isMomentary && onMomentaryPress && comp.state['pressed']) onMomentaryPress(comp.id, false);
      }}
      onClick={(e) => {
        if (isGhost || isMomentary) return;
        const isThermal = comp.category === 'thermal_relay' || (comp.symbolId || '').includes('thermal');
        const isSimSwitch = simRunning && (
          comp.category === 'emergency_stop' || comp.category === 'selector_switch' || comp.category === 'limit_switch' ||
          comp.category === 'motor_breaker_qm' || comp.category === 'breaker' ||
          comp.category.startsWith('mcb_') || comp.category.startsWith('rcd_') || comp.category === 'fuse_holder'
        );
        if (isThermal || isSimSwitch) { e.stopPropagation(); onDirectToggle(comp.id); }
      }}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        transform: comp.rotation ? `rotate(${comp.rotation}deg)` : undefined,
        opacity: isDimmedByNet ? 0.36 : undefined,
        transition: 'opacity 140ms ease',
      }}
      className={`relative select-none group ${simRunning ? 'nodrag' : ''} ${
        isGhost
          ? 'pointer-events-none text-cyan-600 opacity-85 ring-1 ring-dashed ring-cyan-500 bg-cyan-400/10 rounded-sm'
          : `cursor-pointer ${paperWhite ? 'text-slate-950' : 'text-slate-100'} ${isSelected ? 'outline outline-1 outline-dashed outline-slate-400 outline-offset-2 rounded-sm' : ''}`
      }`}
    >
      {/* Badge de Coordenadas (X, Y) y Rotación para el Ghost Preview 1:1 */}
      {isGhost && (
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-cyan-700 text-white font-mono font-bold text-[8px] whitespace-nowrap shadow">
          {comp.tag} ({comp.x},{comp.y}) Rot:{comp.rotation || 0}° [R]
        </div>
      )}

      {/* Identificador Técnico + Estado Sensor/Temporizador + Cuadro de Referencias Cruzadas */}
      {!isSupplyBar && !isGhost && (
        <div className="absolute right-full mr-1.5 top-1/2 -translate-y-1/2 text-right pointer-events-none leading-tight">
          <div className={`font-mono font-bold text-[10px] ${paperWhite ? 'text-slate-900' : 'text-amber-400'}`}>
            {comp.tag}
          </div>
          {comp.linkedTag && comp.linkedTag !== comp.tag && (
            <div className={`font-mono text-[8px] ${paperWhite ? 'text-slate-500' : 'text-slate-400'}`}>
              ({comp.linkedTag})
            </div>
          )}
          {isSensor && (simRunning || sensorActuated) && (
            <div className={`font-mono font-bold text-[7.5px] px-1 rounded inline-block mt-0.5 ${sensorActuated ? 'bg-emerald-600 text-white' : paperWhite ? 'bg-slate-200 text-slate-600' : 'bg-slate-800 text-slate-400'}`}>
              {sensorActuated ? '● ACT' : '○ OFF'}
            </div>
          )}
          {comp.category.startsWith('timer') && (
            <div className={`font-mono font-bold text-[7.5px] ${timerDone ? 'text-emerald-600' : comp.state['timing'] ? 'text-amber-600' : paperWhite ? 'text-slate-500' : 'text-slate-400'}`}>
              {comp.category === 'timer_off_delay' || comp.symbolId === 'coil-timer-off' ? 'TOF' : 'TON'}
            </div>
          )}
          {tripped && <div className="font-mono font-bold text-[8px] text-red-600 animate-pulse">TRIP!</div>}
          {crossRefCols && crossRefCols.length > 0 && (isCoilSymbol || comp.category.startsWith('timer') || isSensor || comp.symbolId === 'thermal-relay') && (
            <div className={`mt-0.5 font-mono text-[7px] whitespace-nowrap ${paperWhite ? 'text-slate-600' : 'text-slate-400'}`}>
              {crossRefCols.slice(0, 3).join(' | ')}
            </div>
          )}
        </div>
      )}

      {isShorted && !isGhost && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 px-1 py-0.5 rounded bg-red-600 text-white font-mono font-bold text-[8px] animate-bounce shadow">
          ⚡ CORTO
        </div>
      )}

      {/* Dibujo Vectorial UNE-EN 60617 / CADe_SIMU */}
      {isPowerSymbol ? (
        <IecPowerSvg comp={comp} closed={closed} tripped={tripped} motorStatus={motorStatus} paperWhite={paperWhite} />
      ) : (
        <IecControlSvg comp={comp} closed={closed} energized={energized} paperWhite={paperWhite} />
      )}

      {/* Telemetría en Vivo de Motores */}
      {motorStatus && !isGhost && simRunning && (
        <div className={`absolute -right-20 top-1/2 -translate-y-1/2 font-mono text-[8px] leading-tight pointer-events-none ${paperWhite ? 'text-slate-600' : 'text-slate-300'}`}>
          <div className={motorStatus.rotation === 'STOPPED' ? 'text-slate-500' : 'font-bold'}>
            {motorStatus.rotation === 'CW' ? '↻ CW' : motorStatus.rotation === 'CCW' ? '↺ CCW' : '■ STOP'}
          </div>
          <div>{motorStatus.rpm}rpm {motorStatus.currentA}A</div>
        </div>
      )}

      {/* Bornes Magnéticos: conectado (punto sólido), libre (anillo hueco) y resaltado de red activa */}
      {pins.map((pin) => {
        const isTop = pin.y <= 10, isBottom = pin.y >= heightPx - 10;
        const pos = isTop ? Position.Top : isBottom ? Position.Bottom : Position.Right;
        const isPinStart = !simRunning && activePinStart?.nodeId === comp.id && activePinStart?.pinId === pin.id;
        const isPinConnected = connectedPins ? connectedPins.includes(pin.id) : true;
        const isPinHighlighted = Boolean(highlightedPins?.includes(pin.id));
        return (
          <React.Fragment key={pin.id}>
            {!isSupplyBar && (
              <span
                style={{ left: `${pin.x + 4}px`, top: `${isTop ? pin.y + 1 : isBottom ? pin.y - 9 : pin.y - 6}px` }}
                className={`absolute font-mono text-[8px] pointer-events-none leading-none transition-colors ${
                  isPinHighlighted
                    ? paperWhite
                      ? 'text-[#0071E3] font-extrabold scale-110'
                      : 'text-[#38bdf8] font-extrabold scale-110'
                    : isGhost
                    ? 'text-cyan-700 font-bold'
                    : paperWhite
                    ? 'text-slate-700'
                    : 'text-slate-400'
                }`}
              >
                {pin.id}
              </span>
            )}
            {isGhost ? (
              <span style={{ left: `${pin.x}px`, top: `${pin.y}px` }} className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-cyan-500 border border-white shadow pointer-events-none" />
            ) : (
              <>
                {/* Indicador de borne: sólido si está cableado, anillo hueco sutil si está libre, halo azul si pertenece a la red resaltada */}
                {!isSupplyBar && (
                  <span
                    style={{
                      left: `${pin.x}px`,
                      top: `${pin.y}px`,
                      width: isPinStart || isPinHighlighted ? '8px' : isPinConnected ? '5.5px' : '5px',
                      height: isPinStart || isPinHighlighted ? '8px' : isPinConnected ? '5.5px' : '5px',
                      backgroundColor: isPinStart
                        ? '#06b6d4'
                        : isPinHighlighted
                        ? paperWhite ? '#0071E3' : '#0A84FF'
                        : isPinConnected
                        ? paperWhite ? '#0f172a' : '#e2e8f0'
                        : paperWhite ? '#ffffff' : '#09090b',
                      border: !isPinConnected && !isPinStart && !isPinHighlighted
                        ? `1.2px solid ${paperWhite ? '#64748b' : '#64748b'}`
                        : undefined,
                      boxShadow: isPinStart
                        ? '0 0 0 2px #0e7490'
                        : isPinHighlighted
                        ? `0 0 0 3px ${paperWhite ? 'rgba(0,113,227,0.32)' : 'rgba(10,132,255,0.42)'}`
                        : undefined,
                      opacity: !isPinConnected && simRunning && !isPinHighlighted ? 0 : 1,
                    }}
                    className={`cad-terminal-dot absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none z-10 transition-all ${
                      simRunning ? '' : 'group-hover:scale-125 group-hover:ring-2 group-hover:ring-emerald-500/70'
                    }`}
                  />
                )}
                <Handle
                  id={pin.id}
                  type="source"
                  position={pos}
                  isConnectable={!simRunning}
                  onClick={(e) => { if (!simRunning) { e.stopPropagation(); onPinClick?.(comp.id, pin.id); } }}
                  style={{
                    left: `${pin.x}px`,
                    top: `${pin.y}px`,
                    bottom: 'auto',
                    right: 'auto',
                    transform: 'translate(-50%, -50%)',
                    zIndex: 20,
                    pointerEvents: simRunning ? 'none' : 'auto',
                  }}
                  className={simRunning ? 'cad-pin-handle !pointer-events-none' : 'cad-pin-handle'}
                />
              </>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
