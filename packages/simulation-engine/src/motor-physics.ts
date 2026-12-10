import type { Component, ElectricalPotential } from '@cad/shared-schemas';

export interface MotorStatus {
  rotation: 'CW' | 'CCW' | 'STOPPED';
  connection: 'DIRECT' | 'STAR' | 'DELTA' | 'SHUNT_DC' | 'SINGLE_PHASE' | 'NONE';
  phaseLoss: boolean;
  currentA: number;
  rpm: number;
  dynamicBraking?: boolean;
  inrushActive?: boolean;
}

export function evaluateAllMotors(
  nodes: Component[],
  potentials: Map<string, Set<ElectricalPotential>>,
  hasShortCircuit: boolean,
  faults: string[],
  activeNodes: Set<string>,
  dtMs = 100
): Record<string, MotorStatus> {
  const motorStates: Record<string, MotorStatus> = {};

  for (const motor of nodes.filter((n) => n.category.startsWith('motor_'))) {
    const isMechOverload = Boolean(motor.state['mechanicalOverload'] === true);
    const nomRpm = Number(motor.state['nominalRpm'] || 1475);

    if (
      motor.category === 'motor_3ph' ||
      motor.category === 'motor_3ph_ind' ||
      motor.category === 'motor_3ph_dahlander'
    ) {
      const u1 = Array.from(potentials.get(`${motor.id}:U1`) || [])[0];
      const v1 = Array.from(potentials.get(`${motor.id}:V1`) || [])[0];
      const w1 = Array.from(potentials.get(`${motor.id}:W1`) || [])[0];
      const isUnifilar = motor.symbolId === 'unifilar-motor-3ph';
      const phasesPresent = [u1, v1, w1].filter((p) => p && ['L1', 'L2', 'L3'].includes(p));
      const uniquePhases = new Set(phasesPresent);
      const hasAll3 = (isUnifilar ? Boolean(u1 && ['L1', 'L2', 'L3'].includes(u1)) : uniquePhases.size === 3) && !hasShortCircuit;
      const phaseLoss = !isUnifilar && phasesPresent.length > 0 && uniquePhases.size < 3 && !hasShortCircuit;

      if (phaseLoss) {
        faults.push(`PHASE_LOSS: Motor ${motor.tag} alimentado con solo ${uniquePhases.size} fases`);
      }

      let rotation: 'CW' | 'CCW' | 'STOPPED' = 'STOPPED';
      if (hasAll3) {
        const isClockwise =
          isUnifilar ||
          (u1 === 'L1' && v1 === 'L2' && w1 === 'L3') ||
          (u1 === 'L2' && v1 === 'L3' && w1 === 'L1') ||
          (u1 === 'L3' && v1 === 'L1' && w1 === 'L2');
        rotation = isClockwise ? 'CW' : 'CCW';
        activeNodes.add(motor.id);
      }

      let connection: MotorStatus['connection'] = 'DIRECT';
      const star = nodes.find((c) => (c.state['role'] === 'star' || (!c.state['role'] && (c.tag === 'KM2' || c.tag === 'KMY'))) && c.state['energized'] === true);
      const delta = nodes.find((c) => (c.state['role'] === 'delta' || (!c.state['role'] && (c.tag === 'KM3' || c.tag === 'KMD'))) && c.state['energized'] === true);

      if (delta || motor.state['startingMode'] === 'delta') connection = 'DELTA';
      else if (star || motor.state['startingMode'] === 'star') connection = 'STAR';

      const nominalA = Number(motor.ratedCurrentA || motor.state['nominalCurrentA'] || 9.0);
      const baseA =
        rotation === 'STOPPED'
          ? phaseLoss ? Number((nominalA * 1.8).toFixed(1)) : 0
          : connection === 'STAR' ? Number((nominalA * 0.58).toFixed(1)) : nominalA;
      let currentA = rotation !== 'STOPPED' && isMechOverload ? Number((baseA * 1.85).toFixed(1)) : baseA;
      const runElapsedMs = rotation !== 'STOPPED' ? Number(motor.state['runElapsedMs'] || 0) + dtMs : 0;
      motor.state['runElapsedMs'] = runElapsedMs;
      const inrushActive = rotation !== 'STOPPED' && motor.state['simulateInrush'] === true && runElapsedMs <= 800;
      if (inrushActive) {
        currentA = Number((currentA * (connection === 'STAR' ? 2.1 : 5.2)).toFixed(1));
      }

      motorStates[motor.id] = {
        rotation,
        connection,
        phaseLoss,
        currentA,
        rpm: rotation === 'STOPPED' ? 0 : isMechOverload ? Math.max(900, nomRpm - 210) : connection === 'STAR' ? 1420 : nomRpm,
        ...(inrushActive ? { inrushActive: true } : {}),
      };
      motor.state['running'] = rotation !== 'STOPPED';
      continue;
    }

    if (motor.category === 'motor_1ph') {
      const u1 = Array.from(potentials.get(`${motor.id}:U1`) || [])[0];
      const u2 = Array.from(potentials.get(`${motor.id}:U2`) || [])[0];
      const z1 = Array.from(potentials.get(`${motor.id}:Z1`) || [])[0];
      const z2 = Array.from(potentials.get(`${motor.id}:Z2`) || [])[0];

      const mainPowered = Boolean(u1 && u2 && u1 !== u2) || Boolean(motor.state['running'] && u1);
      const auxPowered = Boolean(z1 && z2 && z1 !== z2) || Boolean(motor.state['capacitorConnected'] !== false && u1);

      let rotation: 'CW' | 'CCW' | 'STOPPED' = 'STOPPED';
      if (mainPowered && auxPowered && !hasShortCircuit) {
        rotation = u1 === z1 || motor.state['reverseAux'] !== true ? 'CW' : 'CCW';
        activeNodes.add(motor.id);
      } else if (mainPowered && !auxPowered && !hasShortCircuit) {
        faults.push(`START_CAP_OPEN: Motor monofásico ${motor.tag} sin par de arranque en bobinado auxiliar Z1-Z2`);
      }

      const nomA = Number(motor.ratedCurrentA || 6.5);
      const runElapsedMs = rotation !== 'STOPPED' ? Number(motor.state['runElapsedMs'] || 0) + dtMs : 0;
      motor.state['runElapsedMs'] = runElapsedMs;
      const inrushActive = rotation !== 'STOPPED' && motor.state['simulateInrush'] === true && runElapsedMs <= 800;
      const runA = isMechOverload ? Number((nomA * 1.8).toFixed(1)) : nomA;
      motorStates[motor.id] = {
        rotation,
        connection: rotation !== 'STOPPED' ? 'SINGLE_PHASE' : 'NONE',
        phaseLoss: mainPowered && !auxPowered,
        currentA: rotation !== 'STOPPED' ? (inrushActive ? Number((runA * 4.2).toFixed(1)) : runA) : 0,
        rpm: rotation !== 'STOPPED' ? (isMechOverload ? 1240 : 1440) : 0,
        ...(inrushActive ? { inrushActive: true } : {}),
      };
      motor.state['running'] = rotation !== 'STOPPED';
      continue;
    }

    if (
      motor.category === 'motor_dc' ||
      motor.category === 'motor_dc_shunt' ||
      motor.category === 'motor_dc_series'
    ) {
      const a1 = Array.from(potentials.get(`${motor.id}:A1`) || [])[0] || (motor.state['armaturePos'] as string);
      const a2 = Array.from(potentials.get(`${motor.id}:A2`) || [])[0] || (motor.state['armatureNeg'] as string);
      const e1 = Array.from(potentials.get(`${motor.id}:E1`) || [])[0] || 'DC_POS';
      const e2 = Array.from(potentials.get(`${motor.id}:E2`) || [])[0] || 'DC_NEG';

      const armatureValid = Boolean(a1 && a2 && a1 !== a2);
      const fieldValid = Boolean(e1 && e2 && e1 !== e2);
      const dynamicBraking = Boolean(motor.state['dynamicBraking'] === true);

      let rotation: 'CW' | 'CCW' | 'STOPPED' = 'STOPPED';
      if (armatureValid && fieldValid && !hasShortCircuit && !dynamicBraking) {
        const armPol = a1 === 'DC_POS' || a1 === 'L1' ? 1 : -1;
        const fldPol = e1 === 'DC_POS' || e1 === 'L1' ? 1 : -1;
        rotation = armPol * fldPol > 0 ? 'CW' : 'CCW';
        activeNodes.add(motor.id);
      }

      const nomA = Number(motor.ratedCurrentA || 8.0);
      motorStates[motor.id] = {
        rotation,
        connection: rotation !== 'STOPPED' ? 'SHUNT_DC' : 'NONE',
        phaseLoss: false,
        currentA: rotation !== 'STOPPED' ? (isMechOverload ? Number((nomA * 1.8).toFixed(1)) : nomA) : 0,
        rpm: rotation !== 'STOPPED' ? Number(motor.state['targetRpm'] || 1500) : 0,
        dynamicBraking,
      };
      motor.state['running'] = rotation !== 'STOPPED';
    }
  }

  return motorStates;
}
