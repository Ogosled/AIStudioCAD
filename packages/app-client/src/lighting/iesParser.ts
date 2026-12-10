import type { LuminaireSpec } from './lightingTypes';

export interface IesCandelaPoint {
  angleDeg: number;
  cd: number;
}

/**
 * Parser TypeScript puro del estándar fotométrico IESNA LM-63 (.IES).
 * Extrae metadatos, flujo nominal por lámpara, potencia e intensidad luminosa promedio C0-C180/C90-C270.
 */
export function parseIesFile(rawText: string, fileName = 'luminaria.ies'): LuminaireSpec {
  const clean = String(rawText || '').replace(/\r/g, '');
  const lines = clean.split('\n');
  const tiltIdx = lines.findIndex((l) => /^TILT\s*=/.test(l.trim().toUpperCase()));
  if (tiltIdx < 0) {
    throw new Error('Archivo .IES inválido: falta la cabecera obligatoria TILT=.');
  }

  let brand = 'Importada IES';
  let nameMeta = '';
  let catMeta = '';
  for (let i = 0; i < tiltIdx; i++) {
    const line = lines[i].trim();
    const mManuf = line.match(/^\[MANUFAC\]\s*(.+)$/i);
    if (mManuf) brand = mManuf[1].trim();
    const mLum = line.match(/^\[LUMINAIRE\]\s*(.+)$/i);
    if (mLum) nameMeta = mLum[1].trim();
    const mCat = line.match(/^\[LUMCAT\]\s*(.+)$/i);
    if (mCat) catMeta = mCat[1].trim();
  }

  const tiltHeader = lines[tiltIdx].trim().toUpperCase();
  let startLine = tiltIdx + 1;
  if (tiltHeader !== 'TILT=NONE') {
    // Formato con tabla TILT=INCLUDE: saltar 4 líneas descriptivas de tabla tilt tras la cabecera
    startLine += 4;
  }

  const tokens = lines
    .slice(startLine)
    .join(' ')
    .trim()
    .split(/\s+/)
    .map((t) => Number(t))
    .filter((n) => Number.isFinite(n));

  // Los 13 parámetros estándar LM-63 después de TILT:
  // [0]numLamps [1]lumensPerLamp [2]multiplier [3]numVert [4]numHoriz [5]photometricType [6]unitsType [7]width [8]length [9]height [10]ballastFactor [11]future [12]inputWatts
  if (tokens.length < 15) {
    throw new Error('Archivo .IES incompleto: bloque fotométrico insuficiente.');
  }

  const numLamps = Math.max(1, tokens[0]);
  const lumensPerLamp = tokens[1];
  const multiplier = Math.max(0.01, tokens[2] || 1);
  const nVert = Math.round(tokens[3]);
  const nHoriz = Math.round(tokens[4]);
  const inputWatts = Math.max(1, Math.round(tokens[12] || 40));

  if (nVert < 2 || nHoriz < 1) {
    throw new Error('Archivo .IES inválido: cantidad de ángulos verticales u horizontales no válida.');
  }

  const headerOffset = 13;
  const vStart = headerOffset;
  const hStart = vStart + nVert;
  const cdStart = hStart + nHoriz;
  const needed = cdStart + nVert * nHoriz;

  if (tokens.length < needed) {
    throw new Error(`Archivo .IES truncado: se esperaban ${needed} valores y se encontraron ${tokens.length}.`);
  }

  const vAngles = tokens.slice(vStart, hStart);
  // Promediar todos los planos C horizontales en cada ángulo vertical gamma
  const rawCurve: IesCandelaPoint[] = vAngles.map((ang, vi) => {
    let sumCd = 0;
    for (let hi = 0; hi < nHoriz; hi++) {
      sumCd += tokens[cdStart + hi * nVert + vi] * multiplier;
    }
    return {
      angleDeg: Math.max(0, Math.min(180, ang)),
      cd: Math.max(0, sumCd / nHoriz),
    };
  });
  rawCurve.sort((a, b) => a.angleDeg - b.angleDeg);

  // Integrar flujo aproximado si lumensPerLamp <= 0 (flujo absoluto)
  let integratedLumens = 0;
  for (let i = 0; i < rawCurve.length - 1; i++) {
    const a0 = (rawCurve[i].angleDeg * Math.PI) / 180;
    const a1 = (rawCurve[i + 1].angleDeg * Math.PI) / 180;
    const avgCd = (rawCurve[i].cd + rawCurve[i + 1].cd) / 2;
    integratedLumens += avgCd * 2 * Math.PI * Math.max(0, Math.cos(a0) - Math.cos(a1));
  }

  const totalLumens =
    lumensPerLamp > 0 ? Math.round(numLamps * lumensPerLamp * multiplier) : Math.max(100, Math.round(integratedLumens));

  // Estimar ángulo de haz FWHM (50% de I_max)
  const peakCd = Math.max(...rawCurve.map((p) => p.cd), 1);
  let halfBeamDeg = 55;
  for (const pt of rawCurve) {
    if (pt.angleDeg > 2 && pt.cd <= peakCd * 0.5) {
      halfBeamDeg = pt.angleDeg;
      break;
    }
  }
  const beamAngleDeg = Math.round(Math.max(20, Math.min(150, halfBeamDeg * 2)));

  const baseTitle = nameMeta || catMeta || fileName.replace(/\.ies$/i, '');
  const cleanId = `ies-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const code = (catMeta || baseTitle).replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase() || 'IES01';

  return {
    id: cleanId,
    code,
    brand: brand.slice(0, 24),
    category: 'industrial',
    name: `${baseTitle} (${totalLumens} lm · ${inputWatts}W .IES)`,
    shape: beamAngleDeg <= 75 ? 'flood' : totalLumens >= 12000 ? 'highbay' : 'panel',
    lumens: totalLumens,
    watts: inputWatts,
    kelvin: 4000,
    cri: 80,
    ipRating: 'IP65',
    mounting: 'Fotométrica .IES',
    beamAngleDeg,
    maxShr: Number(Math.max(0.8, Math.min(1.5, Math.tan((halfBeamDeg * Math.PI) / 180) * 1.1)).toFixed(2)),
    iesCandelaCurve: rawCurve,
  };
}

/** Interpola linealmente las candelas reales de una curva IES para un ángulo respecto al nadir (grados). */
export function interpolateIesCandela(curve: IesCandelaPoint[], angleDeg: number): number {
  if (!curve || curve.length === 0) return 0;
  if (angleDeg <= curve[0].angleDeg) return curve[0].cd;
  const last = curve[curve.length - 1];
  if (angleDeg >= last.angleDeg) return last.cd;

  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i];
    const b = curve[i + 1];
    if (angleDeg >= a.angleDeg && angleDeg <= b.angleDeg) {
      const span = Math.max(1e-6, b.angleDeg - a.angleDeg);
      const t = (angleDeg - a.angleDeg) / span;
      return a.cd + t * (b.cd - a.cd);
    }
  }
  return last.cd;
}
