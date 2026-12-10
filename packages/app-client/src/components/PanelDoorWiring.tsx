import React from 'react';
import type { DoorWiringMap } from '../panel/panelDoorMap';

export interface PanelDoorWiringProps {
  doorMap: DoorWiringMap;
  showWires: boolean;
  dimmed?: boolean;
}

/** Herrajes traseros de puerta IP65: cola de chancho espiralada real entre placa y puerta, trenza PE, regletas y bornes. */
export const PanelDoorWiring: React.FC<PanelDoorWiringProps> = ({ doorMap, showWires, dimmed = false }) => {
  const { door, blocks, instruments, selectors, terminals, rowY } = doorMap;
  const { x, y, width, height } = door;
  const doorPe = { x: x + 14, y: y + height - 18 };

  // Coordenadas reales de la cola de chancho (pasa del gabinete derecho hacia el lomo izquierdo de la puerta)
  const pAnchorX = rowY.ruloX - 18;
  const pAnchorY = y + height - 56;
  const dAnchorX = x + 6;
  const dAnchorY = y + height - 28;
  const midX = (pAnchorX + dAnchorX) / 2;
  const midY = (pAnchorY + dAnchorY) / 2 + 12;
  const hosePath = `M ${pAnchorX} ${pAnchorY} C ${pAnchorX + 12} ${pAnchorY + 34}, ${midX - 12} ${midY + 26}, ${midX + 2} ${midY - 2} C ${midX + 14} ${midY - 22}, ${dAnchorX - 10} ${dAnchorY + 12}, ${dAnchorX} ${dAnchorY}`;

  // Espiral helicoidal decorativa en 12 vueltas siguiendo el trazado S de la cola de chancho
  const coilRings = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const inv = 1 - t;
    // Aproximación cuadrática de la curva principal para posicionar los anillos helicoidales del helicoidal
    const cx = inv * inv * pAnchorX + 2 * inv * t * (midX - 2) + t * t * dAnchorX;
    const cy = inv * inv * pAnchorY + 2 * inv * t * (midY + 16) + t * t * dAnchorY;
    return { cx, cy, rot: -22 + t * 44 };
  });

  const screwWithBadge = (cx: number, cy: number, label: string, key: string, side: 'top' | 'bottom') => {
    const badgeY = side === 'top' ? cy + 4.5 : cy - 4.5;
    return (
      <g key={key}>
        <circle cx={cx} cy={cy} r={1.8} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.4} />
        <rect x={cx - 4.5} y={badgeY - 2.3} width={9} height={4.4} rx={0.8} fill="#090d16" stroke="#facc15" strokeWidth={0.35} />
        <text x={cx} y={badgeY + 1} textAnchor="middle" fontSize={3} fontWeight="bold" fill="#fef08a">{label}</text>
      </g>
    );
  };

  const motorPins = Array.from(terminals.values()).filter((t) => t.zone === 'field');

  return (
    <g id="door-rear-hardware" pointerEvents="none">
      {/* COLA DE CHANCHO ESPIRALADA REALISTA (Chicote Flexible Gabinete ↔ Puerta IP65) */}
      <g id="cola-de-chancho-umbilical" opacity={dimmed ? 0.3 : 0.96}>
        {/* Sombra de funda flexible */}
        <path d={hosePath} fill="none" stroke="#020617" strokeWidth={11} strokeLinecap="round" opacity={0.35} />
        {/* Núcleo interior oscuro del mazo */}
        <path d={hosePath} fill="none" stroke="#1e293b" strokeWidth={8.5} strokeLinecap="round" />
        {/* Cable conductor asomando por el centro del helicoidal */}
        <path d={hosePath} fill="none" stroke="#38bdf8" strokeWidth={1.6} strokeDasharray="3 5" opacity={0.7} />
        <path d={hosePath} fill="none" stroke="#dc2626" strokeWidth={1.6} strokeDasharray="2 6" strokeDashoffset={2} opacity={0.75} />
        {/* Banda helicoidal negra envolvente (Cola de chancho espiralada) */}
        <path d={hosePath} fill="none" stroke="#475569" strokeWidth={9.5} strokeDasharray="3.2 2.4" strokeLinecap="butt" />
        <path d={hosePath} fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeDasharray="2.8 2.8" strokeLinecap="round" opacity={0.45} />
        {coilRings.map((r, idx) => (
          <ellipse
            key={idx}
            cx={r.cx}
            cy={r.cy}
            rx={5.2}
            ry={2.1}
            transform={`rotate(${r.rot} ${r.cx} ${r.cy})`}
            fill="none"
            stroke="#64748b"
            strokeWidth={0.85}
          />
        ))}
        {/* Bases adhesivas/atornilladas con precintos en placa y puerta */}
        <rect x={pAnchorX - 5} y={pAnchorY - 4} width={10} height={8} rx={1.2} fill="#334155" stroke="#0f172a" strokeWidth={0.7} />
        <circle cx={pAnchorX} cy={pAnchorY} r={1.4} fill="#cbd5e1" />
        <rect x={dAnchorX - 4} y={dAnchorY - 5} width={9} height={10} rx={1.2} fill="#334155" stroke="#0f172a" strokeWidth={0.7} />
        <circle cx={dAnchorX + 0.5} cy={dAnchorY} r={1.4} fill="#cbd5e1" />
        <rect x={midX - 24} y={y + height + 1} width={48} height={6} rx={1.2} fill="#090d16" stroke="#334155" strokeWidth={0.35} opacity={0.92} />
        <text x={midX} y={y + height + 5.2} textAnchor="middle" fontSize={3.1} fill="#cbd5e1" fontWeight="bold">
          Cola de chancho (Mazo puerta)
        </text>
      </g>

      {showWires && (
        <g>
          {/* PUESTA A TIERRA EQUIPOTENCIAL DE PUERTA (trenza flexible Cu Verde-Amarillo con terminales ojal) */}
          <g opacity={dimmed ? 0.2 : 0.95}>
            <path d={`M ${doorPe.x} ${doorPe.y} V ${y + height - 4} H ${x - 14} V ${rowY.peBarY} H ${rowY.peBarRightX - 10}`} fill="none" stroke="#16a34a" strokeWidth={1.8} />
            <path d={`M ${doorPe.x} ${doorPe.y} V ${y + height - 4} H ${x - 14} V ${rowY.peBarY} H ${rowY.peBarRightX - 10}`} fill="none" stroke="#facc15" strokeWidth={1.8} strokeDasharray="3.2,3.2" />
          </g>
          <circle cx={doorPe.x} cy={doorPe.y} r={3.2} fill="#eab308" stroke="#0f172a" strokeWidth={0.5} />
          <rect x={doorPe.x - 6} y={doorPe.y - 8} width={12} height={6} rx={0.8} fill="#15803d" />
          <text x={doorPe.x} y={doorPe.y - 3.6} textAnchor="middle" fontSize={3.1} fill="#fef08a" fontWeight="bold">PE</text>

          {/* Regletas traseras de medidores (PM1, PA1, PV1, PF1, PC1) y selectoras SA1/SV1 */}
          {instruments.map((inst) => (
            <g key={`term-${inst.id}`}>
              {inst.pins.map((p) => (
                <g key={`${inst.id}-${p.label}`}>
                  <circle cx={p.x} cy={p.y} r={1.4} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.35} />
                  <text x={p.x} y={p.y + 4.8} textAnchor="middle" fontSize={2.5} fill="#334155" fontWeight="bold">{p.label}</text>
                </g>
              ))}
            </g>
          ))}
          {selectors.map((sel) => (
            <g key={`term-${sel.id}`}>
              {[...sel.topPins, ...sel.botPins].map((p, i) => (
                <g key={`${sel.id}-${i}`}>
                  <circle cx={p.x} cy={p.y} r={1.3} fill="#fde047" stroke="#0f172a" strokeWidth={0.35} />
                  <text x={p.x} y={p.y - 2.2} textAnchor="middle" fontSize={2.3} fill="#0f172a" fontWeight="bold">{p.label}</text>
                </g>
              ))}
            </g>
          ))}

          {/* Bornes del Motor en campo */}
          {motorPins.map((mp) => (
            <g key={mp.key}>
              <circle cx={mp.x} cy={mp.y} r={1.8} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.4} />
              <rect x={mp.x - 4} y={mp.y + 2} width={8} height={4.4} rx={0.6} fill="#090d16" stroke="#38bdf8" strokeWidth={0.35} />
              <text x={mp.x} y={mp.y + 5.2} textAnchor="middle" fontSize={2.6} fontWeight="bold" fill="#fef08a">{mp.pin}</text>
            </g>
          ))}

          {/* Bloques de contacto NC/NA/LED */}
          {blocks.map((b) => (
            <g key={b.id}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={1.2} fill={b.fill} stroke="#0f172a" strokeWidth={0.5} />
              {screwWithBadge(b.topPin.x, b.topPin.y, b.topPin.label, `${b.id}-top`, 'top')}
              {screwWithBadge(b.botPin.x, b.botPin.y, b.botPin.label, `${b.id}-bot`, 'bottom')}
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
