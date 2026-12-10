import React from 'react';
import type { SwitchgearBrand } from '@cad/shared-schemas';
import { getDevicePinBadges, type PlacedDevice } from '../panel/panelGeometry';
import { getBrandProfile, getBrandSeriesModel } from '../panel/brandCatalog';

export interface PanelApparatusSvgProps {
  dev: PlacedDevice;
  brand?: SwitchgearBrand;
  isEnergized: boolean;
  isTripped: boolean;
  isClosed: boolean;
  showThermal: boolean;
  showControls?: boolean;
  onToggle: (id: string) => void;
  onNudge: (railId: number, id: string, delta: number) => void;
  onMoveRail?: (id: string, targetRailId: number) => void;
}

export const PanelApparatusSvg: React.FC<PanelApparatusSvgProps> = ({
  dev, brand = 'schneider', isEnergized, isTripped, isClosed, showThermal, showControls = true, onToggle, onNudge, onMoveRail,
}) => {
  const { x, y, w, h, category: cat, tag, railId } = dev;
  const prof = getBrandProfile(brand);
  const seriesLbl = getBrandSeriesModel(brand, cat);
  const isQm = cat === 'motor_breaker_qm';
  const isMcb = cat.startsWith('mcb_') || cat.startsWith('rcd_') || cat === 'breaker';
  const isContactor = cat.includes('contactor');
  const isThermal = cat === 'thermal_relay';
  const isTi = cat === 'panel_meter';
  const isTrafo = cat === 'control_transformer';
  const isPsu = cat === 'power_source_dc' || cat === 'power_supply_dc';
  const isPlcOrTimer = cat.startsWith('timer') || cat === 'auxiliary_relay' || cat === 'plc_module';
  const isTerm = cat.includes('terminal');
  const isPe = cat === 'pe_terminal' || tag.startsWith('PE');
  const isClickable = isQm || isMcb || isThermal;
  const badges = getDevicePinBadges(dev);

  const screw = (cx: number, cy: number, r = 1.25) => (
    <g key={`${cx.toFixed(1)}-${cy.toFixed(1)}`}>
      <rect x={cx - r * 1.35} y={cy - r * 1.35} width={r * 2.7} height={r * 2.7} rx={0.4} fill="#334155" stroke="#0f172a" strokeWidth={0.25} />
      <circle cx={cx} cy={cy} r={r} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.3} />
      <line x1={cx - r * 0.7} y1={cy - r * 0.2} x2={cx + r * 0.7} y2={cy + r * 0.2} stroke="#1e293b" strokeWidth={0.4} />
    </g>
  );

  const isLightContactor = prof.id === 'chint';

  return (
    <g id={`dev-${dev.id}`} className="select-none">
      <g
        onClick={isClickable ? () => onToggle(dev.id) : undefined}
        className={isClickable ? 'cursor-pointer' : 'cursor-default'}
      >
        <title>{`${tag} · ${prof.name} ${seriesLbl} (${dev.widthMm}×${dev.heightMm}mm)${isClickable ? ' — Clic para accionar' : ''}${dev.overflowsRail ? ' ⚠ EXCEDE EL GABINETE' : ''}`}</title>

        {/* 1. BORNERA MODULAR DIN 8mm (X1 / X2 / PE) */}
        {isTerm && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={0.8} fill={isPe ? '#15803d' : tag.startsWith('X2') ? '#0284c7' : '#64748b'} stroke="#0f172a" strokeWidth={0.45} />
            {isPe && <rect x={x + 1} y={y} width={Math.max(2, w - 2)} height={h} fill="#eab308" opacity={0.85} />}
            <rect x={x + 0.8} y={y + 8} width={Math.max(2, w - 1.6)} height={Math.max(8, h - 16)} rx={0.4} fill="#f8fafc" />
            <text transform={`translate(${x + w / 2 + 1} ${y + h / 2}) rotate(-90)`} textAnchor="middle" fontSize={3.1} fill="#0f172a" fontWeight="bold">
              {tag.replace('X1:', '').replace('PE_M1', 'PE')}
            </text>
          </g>
        )}

        {/* 2. GUARDAMOTOR MAGNETOTÉRMICO REALISTA POR MARCA (GV2ME / MS132 / 3RV20 / MPW / NS2) */}
        {isQm && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.6} fill={prof.mcbBody} stroke="#334155" strokeWidth={0.75} />
            <rect x={x + 0.8} y={y + 0.8} width={w - 1.6} height={8} rx={1} fill="#cbd5e1" opacity={0.65} />
            <rect x={x + 0.8} y={y + h - 8.8} width={w - 1.6} height={8} rx={1} fill="#cbd5e1" opacity={0.65} />
            {/* Franja corporativa superior con Marca + Serie */}
            <rect x={x + 1.2} y={y + 9.2} width={w - 2.4} height={4.6} rx={0.5} fill={prof.accentColor} />
            <text x={x + 2.5} y={y + 12.6} fontSize={2.6} fontWeight="bold" fill={prof.textOnAccent}>{prof.shortName}</text>
            <text x={x + w - 2.2} y={y + 12.6} textAnchor="end" fontSize={2.3} fontWeight="bold" fill={prof.textOnAccent}>{prof.series.qm}</text>

            {/* Etiqueta TAG amarillo + Indicador contacto */}
            <rect x={x + 2} y={y + 15} width={w * 0.44} height={5.6} rx={0.6} fill="#fde047" stroke="#ca8a04" strokeWidth={0.3} />
            <text x={x + 2 + w * 0.22} y={y + 19} textAnchor="middle" fontSize={3.5} fontWeight="bold" fill="#0f172a">{tag}</text>
            <rect x={x + w * 0.56} y={y + 15.2} width={w * 0.36} height={5.2} rx={0.6} fill={isClosed ? '#dc2626' : '#16a34a'} />
            <text x={x + w * 0.74} y={y + 19} textAnchor="middle" fontSize={3} fontWeight="bold" fill="#fff">{isClosed ? 'ON' : 'OFF'}</text>

            {/* Dial de regulación Ir + Mando rotativo (ABB/Siemens/WEG) o Pulsadores I/O (Schneider/CHINT) */}
            <circle cx={x + w * 0.27} cy={y + h * 0.56} r={3.6} fill="#f8fafc" stroke="#334155" strokeWidth={0.55} />
            <line x1={x + w * 0.27} y1={y + h * 0.56} x2={x + w * 0.27 + 2.2} y2={y + h * 0.56 - 2.1} stroke="#dc2626" strokeWidth={0.9} />
            {prof.rotaryQm ? (
              <g transform={`translate(${x + w * 0.68}, ${y + h * 0.56})`}>
                <circle cx={0} cy={0} r={5.6} fill="#1e293b" stroke="#475569" strokeWidth={0.6} />
                <g transform={`rotate(${isClosed ? 0 : -55})`}>
                  <rect x={-1.8} y={-5.2} width={3.6} height={10.4} rx={0.8} fill="#ef4444" stroke="#0f172a" strokeWidth={0.35} />
                </g>
              </g>
            ) : (
              <g>
                <rect x={x + w * 0.48} y={y + h * 0.45} width={w * 0.43} height={12} rx={1.1} fill="#0f172a" />
                <rect x={x + w * 0.52} y={y + h * 0.47} width={w * 0.16} height={8.5} rx={0.7} fill={isClosed ? '#16a34a' : '#334155'} />
                <text x={x + w * 0.60} y={y + h * 0.47 + 6} textAnchor="middle" fontSize={3.2} fill="#fff" fontWeight="bold">I</text>
                <rect x={x + w * 0.72} y={y + h * 0.47} width={w * 0.16} height={8.5} rx={0.7} fill="#dc2626" />
                <text x={x + w * 0.80} y={y + h * 0.47 + 6} textAnchor="middle" fontSize={3.2} fill="#fff" fontWeight="bold">O</text>
              </g>
            )}
          </g>
        )}

        {/* 3. TERMOMAGNÉTICA / DIFERENCIAL REALISTA POR MARCA (iC60N / S200 / 5SY6 / MDW / NB1) */}
        {isMcb && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.5} fill={prof.mcbBody} stroke="#475569" strokeWidth={0.7} />
            <rect x={x + 0.6} y={y + 0.6} width={w - 1.2} height={7.5} rx={0.8} fill="#e2e8f0" />
            <rect x={x + 0.6} y={y + h - 8.1} width={w - 1.2} height={7.5} rx={0.8} fill="#e2e8f0" />
            {dev.slots.map((_, i) => i > 0 && (
              <line key={i} x1={x + (w * i) / dev.slots.length} y1={y + 4} x2={x + (w * i) / dev.slots.length} y2={y + h - 4} stroke="#cbd5e1" strokeWidth={0.55} />
            ))}
            {/* Franja corporativa de marca */}
            <rect x={x + 1} y={y + 9} width={Math.max(4, w - 2)} height={4} rx={0.4} fill={prof.accentColor} />
            <text x={x + w / 2} y={y + 12} textAnchor="middle" fontSize={w < 14 ? 2.1 : 2.5} fontWeight="bold" fill={prof.textOnAccent}>
              {w < 14 ? prof.shortName.slice(0, 4) : `${prof.shortName} ${prof.series.mcb.split(' ')[0]}`}
            </text>
            {/* Portaetiqueta */}
            <rect x={x + 1.5} y={y + 14.5} width={Math.max(4, w - 3)} height={5.8} rx={0.6} fill="#facc15" stroke="#ca8a04" strokeWidth={0.25} />
            <text x={x + w / 2} y={y + 18.7} textAnchor="middle" fontSize={w < 14 ? 2.7 : 3.3} fontWeight="bold" fill="#0f172a">
              {w < 14 ? tag : `${tag} ${dev.slots.length}P`}
            </text>
            {/* Ventana mecánica estado (Rojo=I, Verde=O) y Maneta real */}
            <rect x={x + w / 2 - 2.6} y={y + 22} width={5.2} height={2.5} rx={0.4} fill={isClosed ? '#dc2626' : '#16a34a'} />
            <rect x={x + 2} y={isClosed ? y + h * 0.48 : y + h * 0.59} width={Math.max(4, w - 4)} height={6.8} rx={1} fill="#0f172a" stroke="#334155" strokeWidth={0.5} />
            <line x1={x + 3} y1={isClosed ? y + h * 0.48 + 2 : y + h * 0.59 + 4.8} x2={x + w - 3} y2={isClosed ? y + h * 0.48 + 2 : y + h * 0.59 + 4.8} stroke={prof.accentColor} strokeWidth={1.1} />
          </g>
        )}

        {/* 4. CONTACTOR DE POTENCIA REALISTA POR MARCA (LC1D / AF16 / SIRIUS 3RT2 / CWB / NXC) */}
        {isContactor && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.6} fill={prof.contactorBody} stroke="#0f172a" strokeWidth={0.75} />
            {/* Cajas superiores e inferiores de bornes escalonados */}
            <rect x={x + 1} y={y + 1} width={w - 2} height={8.5} rx={0.8} fill={isLightContactor ? '#e2e8f0' : '#334155'} />
            <rect x={x + 1} y={y + h - 9.5} width={w - 2} height={8.5} rx={0.8} fill={isLightContactor ? '#e2e8f0' : '#334155'} />
            {/* Frente cuerpo contactor + ranuras ventilación */}
            <rect x={x + 2} y={y + 10.5} width={w - 4} height={Math.max(10, h - 21)} rx={0.8} fill={isLightContactor ? '#ffffff' : '#0f172a'} stroke="#475569" strokeWidth={0.45} />
            <rect x={x + 2} y={y + 10.5} width={w - 4} height={4.2} rx={0.5} fill={prof.accentColor} />
            <text x={x + 3.2} y={y + 13.7} fontSize={2.4} fontWeight="bold" fill={prof.textOnAccent}>{prof.shortName}</text>
            <text x={x + w - 3} y={y + 13.7} textAnchor="end" fontSize={2.2} fontWeight="bold" fill={prof.textOnAccent}>{prof.series.contactor}</text>
            {/* Identificación TAG */}
            <rect x={x + 3.5} y={y + 16} width={w - 7} height={5.2} rx={0.6} fill="#facc15" />
            <text x={x + w / 2} y={y + 19.9} textAnchor="middle" fontSize={3.6} fontWeight="bold" fill="#0f172a">{tag}</text>
            {/* Émbolo mecánico móvil ON/OFF central */}
            <rect x={x + w / 2 - 7.5} y={y + h * 0.44} width={15} height={8.5} rx={0.9} fill={isEnergized ? prof.accentColor : '#334155'} stroke={isEnergized ? '#f8fafc' : '#64748b'} strokeWidth={0.6} />
            <text x={x + w / 2} y={y + h * 0.44 + 5.7} textAnchor="middle" fontSize={3.2} fill="#fff" fontWeight="bold">{isEnergized ? 'ON' : 'OFF'}</text>
            <text x={x + w / 2} y={y + h * 0.72} textAnchor="middle" fontSize={2.6} fontWeight="bold" fill={isLightContactor ? '#0369a1' : '#38bdf8'}>
              {(dev.coilLabel || '230V~').slice(0, 9)}
            </text>
          </g>
        )}

        {/* 5. RELÉ TÉRMICO ACOPLADO DEBAJO DE KM1 (LRD / TF42 / 3RU21 / RW27 / NXR) */}
        {isThermal && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.5} fill={prof.contactorBody} stroke={isTripped ? '#ef4444' : '#475569'} strokeWidth={isTripped ? 1.15 : 0.7} />
            {[0, 1, 2].map((i) => {
              const bx = x + (w * (i + 0.5)) / dev.slots.length;
              return <line key={i} x1={bx} y1={y - 1.5} x2={bx} y2={y + 3.5} stroke="#f59e0b" strokeWidth={1.6} />;
            })}
            <rect x={x + 1.5} y={y + 4.2} width={w - 3} height={3.2} rx={0.4} fill={prof.accentColor} />
            <text x={x + 3} y={y + 6.7} fontSize={2.1} fontWeight="bold" fill={prof.textOnAccent}>{prof.shortName} {prof.series.thermal}</text>
            <rect x={x + 2} y={y + 8.5} width={Math.max(8, w * 0.36)} height={5.2} rx={0.6} fill="#fde047" />
            <text x={x + 2 + Math.max(4, w * 0.18)} y={y + 12.2} textAnchor="middle" fontSize={3.2} fontWeight="bold" fill="#0f172a">{tag}</text>
            <rect x={x + w * 0.45} y={y + 8.5} width={Math.max(6, w * 0.23)} height={5.2} rx={0.6} fill="#ef4444" />
            <text x={x + w * 0.565} y={y + 12.2} textAnchor="middle" fontSize={2.5} fill="#fff" fontWeight="bold">T</text>
            <rect x={x + w * 0.72} y={y + 8.5} width={Math.max(6, w * 0.23)} height={5.2} rx={0.6} fill="#2563eb" />
            <text x={x + w * 0.835} y={y + 12.2} textAnchor="middle" fontSize={2.5} fill="#fff" fontWeight="bold">R</text>
            {/* Dial Ir bajo ventana */}
            <circle cx={x + w * 0.32} cy={y + h * 0.54} r={4.2} fill="#f8fafc" stroke="#334155" strokeWidth={0.5} />
            <line x1={x + w * 0.32} y1={y + h * 0.54} x2={x + w * 0.32 + 2.5} y2={y + h * 0.54 - 2.3} stroke="#dc2626" strokeWidth={0.9} />
            <text x={x + w * 0.68} y={y + h * 0.56} textAnchor="middle" fontSize={2.9} fill={isTripped ? '#f87171' : '#94a3b8'} fontWeight="bold">
              {isTripped ? 'TRIP!' : 'Ir 9A'}
            </text>
          </g>
        )}

        {/* 6. TRANSFORMADOR DE MANDO T1 A ESCALA REAL / FUENTE CC */}
        {(isPsu || isTrafo) && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={2} fill={isTrafo ? '#475569' : '#1e293b'} stroke={prof.accentColor} strokeWidth={0.9} />
            <rect x={x + 5} y={y + 12} width={w - 10} height={h - 24} rx={1} fill={isTrafo ? '#334155' : '#0f172a'} stroke="#94a3b8" strokeWidth={0.6} />
            {isTrafo && (
              <>
                <rect x={x + w * 0.2} y={y + 16} width={w * 0.6} height={h - 32} rx={1.5} fill="#b45309" stroke="#f59e0b" strokeWidth={0.75} />
                <line x1={x + w * 0.2} y1={y + h / 2} x2={x + w * 0.8} y2={y + h / 2} stroke="#fbbf24" strokeWidth={0.6} strokeDasharray="2 1" />
              </>
            )}
            <rect x={x + 6} y={y + 13} width={w - 12} height={4.5} rx={0.6} fill={prof.accentColor} />
            <text x={x + w - 8} y={y + 16.5} textAnchor="end" fontSize={2.7} fontWeight="bold" fill={prof.textOnAccent}>{prof.shortName} {prof.series.trafo}</text>
            <rect x={x + 7} y={y + 13.5} width={15} height={5.8} rx={0.7} fill="#facc15" />
            <text x={x + 14.5} y={y + 17.8} textAnchor="middle" fontSize={3.8} fontWeight="bold" fill="#0f172a">{tag}</text>
            <text x={x + w / 2} y={y + h * 0.5} textAnchor="middle" fontSize={4} fill="#fef08a" fontWeight="bold">
              {dev.coilLabel || (isTrafo ? '400/24V~ 160VA' : '24V DC')}
            </text>
            <text x={x + w / 2} y={y + h * 0.64} textAnchor="middle" fontSize={3.2} fill="#fed7aa" fontWeight="bold">
              {isTrafo ? `TRAFO ${dev.widthMm}×${dev.heightMm}mm` : 'FUENTE CC'}
            </text>
            <text x={x + w / 2} y={y + h - 13} textAnchor="middle" fontSize={2.8} fill="#e2e8f0">PRI 0-400V / SEC</text>
          </g>
        )}

        {/* 7. BLOQUE TRANSFORMADOR DE INTENSIDAD TRIFÁSICO TI (TA1..3) */}
        {isTi && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={2} fill="#1e293b" stroke={prof.accentColor} strokeWidth={0.85} />
            <rect x={x + 2} y={y + 8} width={w - 4} height={h - 16} rx={1} fill="#0f172a" stroke="#334155" strokeWidth={0.5} />
            {[0, 1, 2].map((i) => {
              const cx = x + (w * (i + 0.5)) / 3;
              const cy = y + h * 0.55;
              return (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={Math.min(7.5, w * 0.12)} fill="#334155" stroke="#38bdf8" strokeWidth={0.8} />
                  <circle cx={cx} cy={cy} r={3.2} fill="#92400e" stroke="#facc15" strokeWidth={0.4} />
                  <text x={cx} y={y + h - 8} textAnchor="middle" fontSize={2.8} fill="#7dd3fc" fontWeight="bold">L{i + 1}</text>
                </g>
              );
            })}
            <rect x={x + 3} y={y + 9} width={22} height={6} rx={0.6} fill="#38bdf8" />
            <text x={x + 14} y={y + 13.5} textAnchor="middle" fontSize={3.4} fontWeight="bold" fill="#0f172a">{tag}</text>
            <text x={x + w - 4} y={y + 13.5} textAnchor="end" fontSize={2.8} fill="#fde047" fontWeight="bold">{prof.series.ti} 25/5A</text>
          </g>
        )}

        {/* 8. PLC MODULAR 4 MÓDULOS DIN O RELÉ AUXILIAR / TEMPORIZADOR */}
        {cat === 'plc_module' && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.8} fill={prof.contactorBody} stroke="#334155" strokeWidth={0.8} />
            <rect x={x + 1} y={y + 8.5} width={Math.max(8, w - 2)} height={4.2} rx={0.5} fill={prof.accentColor} />
            <text x={x + w / 2} y={y + 11.7} textAnchor="middle" fontSize={2.6} fontWeight="bold" fill={prof.textOnAccent}>
              {prof.shortName} {prof.id === 'siemens' ? 'LOGO! 8' : prof.id === 'schneider' ? 'Zelio SR2' : 'PLC IEC'}
            </text>
            {/* Display LCD iluminado */}
            <rect x={x + 4} y={y + 15} width={w - 8} height={19} rx={1} fill={isEnergized ? '#1e3a8a' : '#0f172a'} stroke="#475569" strokeWidth={0.5} />
            <text x={x + w / 2} y={y + 22} textAnchor="middle" fontSize={3.6} fill="#fde047" fontWeight="bold">{tag}</text>
            <text x={x + w / 2} y={y + 27.5} textAnchor="middle" fontSize={2.6} fill={isEnergized ? '#4ade80' : '#94a3b8'}>
              {isEnergized ? 'RUN · 8I/4Q' : 'STOP · 230V'}
            </text>
            <rect x={x + w * 0.28} y={y + 37} width={w * 0.44} height={9} rx={1} fill="#334155" stroke="#64748b" strokeWidth={0.4} />
            <text x={x + w / 2} y={y + 42.8} textAnchor="middle" fontSize={2.6} fill="#e2e8f0" fontWeight="bold">◄ ▲ OK ▼ ►</text>
          </g>
        )}

        {isPlcOrTimer && cat !== 'plc_module' && (
          <g>
            <rect x={x} y={y} width={w} height={h} rx={1.5} fill={prof.mcbBody} stroke="#475569" strokeWidth={0.65} />
            <rect x={x + 1} y={y + 9} width={Math.max(4, w - 2)} height={4} rx={0.5} fill={prof.accentColor} />
            <rect x={x + 1.5} y={y + 14.5} width={Math.max(4, w - 3)} height={14} rx={0.7} fill="#0f172a" />
            <text x={x + w / 2} y={y + 21.5} textAnchor="middle" fontSize={3.3} fill="#fde047" fontWeight="bold">{tag}</text>
            <text x={x + w / 2} y={y + 26.5} textAnchor="middle" fontSize={2.2} fill="#94a3b8">{prof.series.timer}</text>
            <circle cx={x + w / 2} cy={y + h * 0.54} r={3} fill="#cbd5e1" stroke="#334155" strokeWidth={0.4} />
            <circle cx={x + w / 2} cy={y + h * 0.68} r={1.8} fill={isEnergized ? '#22c55e' : '#64748b'} />
          </g>
        )}

        {/* Tornillos físicos en bornes */}
        {badges.map((b) => screw(b.x, b.y, isTerm ? 0.95 : 1.2))}

        {showThermal && <rect x={x} y={y} width={w} height={h} rx={1.5} fill={dev.loss > 8 ? 'rgba(239,68,68,0.45)' : dev.loss > 3 ? 'rgba(245,158,11,0.38)' : 'rgba(16,185,129,0.25)'} pointerEvents="none" />}

        {dev.overflowsRail && (
          <g pointerEvents="none">
            <rect x={x - 1} y={y - 1} width={w + 2} height={h + 2} rx={1.5} fill="rgba(220,38,38,0.16)" stroke="#dc2626" strokeWidth={1.1} strokeDasharray="3 1.5" />
            <text x={x + w / 2} y={y - 2.5} textAnchor="middle" fontSize={3.5} fontWeight="bold" fill="#ef4444">¡DESBORDE!</text>
          </g>
        )}
      </g>

      {showControls && !isTerm && (
        <g fontSize={4} fill="#64748b">
          <path d={`M ${x + 1} ${y + h + 3.8} l 2.8 -2 l 0 4 z`} className="cursor-pointer hover:fill-amber-400" onClick={() => onNudge(railId, dev.id, -18)} />
          {onMoveRail && railId > 1 && <path d={`M ${x + w / 2 - 3} ${y + h + 2} l 2 3 l -4 0 z`} className="cursor-pointer hover:fill-sky-400" onClick={() => onMoveRail(dev.id, railId - 1)} />}
          {onMoveRail && <path d={`M ${x + w / 2 + 3} ${y + h + 5} l 2 -3 l -4 0 z`} className="cursor-pointer hover:fill-sky-400" onClick={() => onMoveRail(dev.id, railId + 1)} />}
          <path d={`M ${x + w - 1} ${y + h + 3.8} l -2.8 -2 l 0 4 z`} className="cursor-pointer hover:fill-amber-400" onClick={() => onNudge(railId, dev.id, 18)} />
        </g>
      )}
    </g>
  );
};
