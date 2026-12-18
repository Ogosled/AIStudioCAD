export interface PixelPoint {
  x: number;
  y: number;
}

export interface RawTrackedPoint {
  id: string;
  px: number;
  py: number;
  t: number; // seconds
}

export interface CalibratedKinematicsPoint {
  id: string;
  t: number;
  x: number; // meters (origin-relative, rotated by axisAngleDeg)
  y: number; // meters
  sigmaX: number; // propagated spatial uncertainty (m)
  sigmaY: number; // propagated spatial uncertainty (m)
  vx: number | null; // m/s
  vy: number | null; // m/s
  speed: number | null; // m/s
  sigmaSpeed: number | null; // propagated speed uncertainty (m/s)
  ax: number | null; // m/s^2
  ay: number | null; // m/s^2
  accel: number | null; // m/s^2
}

export type FitModelType = 'quadratic' | 'linear' | 'sinusoidal' | 'exponential';

export interface CurveFitResult {
  model: FitModelType;
  valid: boolean;
  rSquared: number;
  equationPlain: string;
  equationLatex: string;
  primaryMetricLabel: string;
  primaryMetricValue: number;
  primaryMetricUncertainty: number;
  primaryMetricUnit: string;
  // Evaluate fitted curve y(t)
  evaluate: (t: number) => number;
  residuals: { t: number; residual: number }[];
  // Backwards-compatible fields for quadratic g extraction
  c0: number;
  c1: number;
  c2: number;
  estimatedG: number;
  uncertaintyG: number;
}

export interface TrackerOptions {
  axisAngleDeg?: number; // tilt coordinate frame for inclined planes
  sigmaPx?: number; // instrumental pixel picking uncertainty
  fps?: number; // for timing uncertainty
  homography?: number[] | null; // optional 3x3 row-major matrix mapping pixel -> metric (m)
  fitModel?: FitModelType;
}

export interface TrackerSummary {
  points: CalibratedKinematicsPoint[];
  avgSpeed: number;
  maxSpeed: number;
  totalDistance: number;
  netDisplacement: number;
  fit: CurveFitResult;
}

/**
 * Computes meters per pixel from two calibration endpoints and known real-world distance.
 */
export function computeMetersPerPixel(
  a: PixelPoint,
  b: PixelPoint,
  realLengthMeters: number
): number {
  const pixelDist = Math.hypot(b.x - a.x, b.y - a.y);
  if (pixelDist < 1 || realLengthMeters <= 0) {
    return 0.005;
  }
  return realLengthMeters / pixelDist;
}

/**
 * Computes a 3x3 planar homography matrix H mapping 4 source image points
 * to 4 known real-world metric coordinates (eliminates camera perspective distortion).
 */
export function computeHomography(
  src: [PixelPoint, PixelPoint, PixelPoint, PixelPoint],
  dst: [PixelPoint, PixelPoint, PixelPoint, PixelPoint]
): number[] | null {
  const M: number[][] = [];
  const rhs: number[] = [];

  for (let i = 0; i < 4; i++) {
    const x = src[i].x;
    const y = src[i].y;
    const u = dst[i].x;
    const v = dst[i].y;
    M.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    rhs.push(u);
    M.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    rhs.push(v);
  }

  const h = solveLinearSystem(M, rhs);
  if (!h) return null;
  return [...h, 1];
}

export function applyHomography(H: number[], p: PixelPoint): PixelPoint {
  const w = H[6] * p.x + H[7] * p.y + H[8];
  const safeW = Math.abs(w) < 1e-9 ? 1e-9 : w;
  return {
    x: (H[0] * p.x + H[1] * p.y + H[2]) / safeW,
    y: (H[3] * p.x + H[4] * p.y + H[5]) / safeW,
  };
}

function solveLinearSystem(AInput: number[][], bInput: number[]): number[] | null {
  const n = bInput.length;
  const A = AInput.map((row, i) => [...row, bInput[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivotRow][col])) {
        pivotRow = row;
      }
    }
    if (Math.abs(A[pivotRow][col]) < 1e-12) return null;
    [A[col], A[pivotRow]] = [A[pivotRow], A[col]];

    for (let row = col + 1; row < n; row++) {
      const factor = A[row][col] / A[col][col];
      for (let k = col; k <= n; k++) {
        A[row][k] -= factor * A[col][k];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = A[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= A[i][j] * x[j];
    }
    x[i] = sum / A[i][i];
  }
  return x;
}

function invert3x3(m: number[][]): number[][] | null {
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-12) return null;
  const invDet = 1 / det;
  return [
    [(e * i - f * h) * invDet, (c * h - b * i) * invDet, (b * f - c * e) * invDet],
    [(f * g - d * i) * invDet, (a * i - c * g) * invDet, (c * d - a * f) * invDet],
    [(d * h - e * g) * invDet, (b * g - a * h) * invDet, (a * e - b * d) * invDet],
  ];
}

/**
 * Converts tracked image pixels into calibrated physical kinematics with:
 * - optional 4-point homography perspective correction
 * - rotated coordinate axes (inclined planes)
 * - propagated spatial & velocity uncertainties
 * - multi-model curve fitting (linear, quadratic, sinusoidal, exponential)
 */
export function analyzeTrackedPoints(
  rawPoints: RawTrackedPoint[],
  origin: PixelPoint,
  metersPerPx: number,
  options: TrackerOptions = {}
): TrackerSummary {
  const sorted = [...rawPoints].sort((a, b) => a.t - b.t);
  const n = sorted.length;
  const angleRad = ((options.axisAngleDeg ?? 0) * Math.PI) / 180;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const sigmaPx = Math.max(0.2, options.sigmaPx ?? 1.5);
  const sigmaPos = sigmaPx * metersPerPx;
  const sigmaT = 0.5 / Math.max(1, options.fps ?? 30);
  const H = options.homography ?? null;

  const basePoints: CalibratedKinematicsPoint[] = sorted.map((p) => {
    let rawX: number;
    let rawY: number;

    if (H) {
      const originM = applyHomography(H, origin);
      const ptM = applyHomography(H, { x: p.px, y: p.py });
      rawX = ptM.x - originM.x;
      rawY = ptM.y - originM.y;
    } else {
      rawX = (p.px - origin.x) * metersPerPx;
      rawY = (origin.y - p.py) * metersPerPx;
    }

    // Rotate frame by axisAngleDeg
    const x = rawX * cosA + rawY * sinA;
    const y = -rawX * sinA + rawY * cosA;

    return {
      id: p.id,
      t: p.t,
      x,
      y,
      sigmaX: sigmaPos,
      sigmaY: sigmaPos,
      vx: null,
      vy: null,
      speed: null,
      sigmaSpeed: null,
      ax: null,
      ay: null,
      accel: null,
    };
  });

  // Velocity + propagated uncertainty
  if (n >= 2) {
    for (let i = 0; i < n; i++) {
      let dt = 0;
      let dx = 0;
      let dy = 0;
      if (i === 0) {
        dt = basePoints[1].t - basePoints[0].t;
        dx = basePoints[1].x - basePoints[0].x;
        dy = basePoints[1].y - basePoints[0].y;
      } else if (i === n - 1) {
        dt = basePoints[n - 1].t - basePoints[n - 2].t;
        dx = basePoints[n - 1].x - basePoints[n - 2].x;
        dy = basePoints[n - 1].y - basePoints[n - 2].y;
      } else {
        dt = basePoints[i + 1].t - basePoints[i - 1].t;
        dx = basePoints[i + 1].x - basePoints[i - 1].x;
        dy = basePoints[i + 1].y - basePoints[i - 1].y;
      }

      if (dt > 1e-6) {
        const vx = dx / dt;
        const vy = dy / dt;
        const speed = Math.hypot(vx, vy);
        const relPosErr = (Math.SQRT2 * sigmaPos) / Math.max(1e-4, Math.hypot(dx, dy));
        const relTimeErr = (Math.SQRT2 * sigmaT) / dt;
        const sigmaSpeed = speed * Math.hypot(relPosErr, relTimeErr);

        basePoints[i].vx = vx;
        basePoints[i].vy = vy;
        basePoints[i].speed = speed;
        basePoints[i].sigmaSpeed = Math.min(99.9, sigmaSpeed);
      }
    }
  }

  // Acceleration
  if (n >= 3) {
    for (let i = 1; i < n - 1; i++) {
      const prev = basePoints[i - 1];
      const next = basePoints[i + 1];
      const dt = next.t - prev.t;
      if (
        dt > 1e-6 &&
        prev.vx !== null &&
        next.vx !== null &&
        prev.vy !== null &&
        next.vy !== null
      ) {
        basePoints[i].ax = (next.vx - prev.vx) / dt;
        basePoints[i].ay = (next.vy - prev.vy) / dt;
        basePoints[i].accel = Math.hypot(basePoints[i].ax!, basePoints[i].ay!);
      }
    }
  }

  let totalDistance = 0;
  for (let i = 1; i < n; i++) {
    totalDistance += Math.hypot(
      basePoints[i].x - basePoints[i - 1].x,
      basePoints[i].y - basePoints[i - 1].y
    );
  }

  const netDisplacement =
    n >= 2
      ? Math.hypot(basePoints[n - 1].x - basePoints[0].x, basePoints[n - 1].y - basePoints[0].y)
      : 0;

  const speeds = basePoints.map((p) => p.speed).filter((s): s is number => s !== null);
  const avgSpeed = speeds.length > 0 ? speeds.reduce((acc, v) => acc + v, 0) / speeds.length : 0;
  const maxSpeed = speeds.length > 0 ? Math.max(...speeds) : 0;

  const fit = fitCurveModel(
    basePoints.map((p) => ({ t: p.t, y: p.y })),
    options.fitModel ?? 'quadratic',
    sigmaPos
  );

  return {
    points: basePoints,
    avgSpeed,
    maxSpeed,
    totalDistance,
    netDisplacement,
    fit,
  };
}

function emptyFit(model: FitModelType): CurveFitResult {
  return {
    model,
    valid: false,
    rSquared: 0,
    equationPlain: '—',
    equationLatex: '\\text{—}',
    primaryMetricLabel: model === 'quadratic' ? 'g ajuste' : 'Parámetro',
    primaryMetricValue: 0,
    primaryMetricUncertainty: 0,
    primaryMetricUnit: model === 'quadratic' ? 'm/s²' : '',
    evaluate: () => 0,
    residuals: [],
    c0: 0,
    c1: 0,
    c2: 0,
    estimatedG: 0,
    uncertaintyG: 0,
  };
}

export function fitCurveModel(
  samples: { t: number; y: number }[],
  model: FitModelType,
  instrumentalSigmaY = 0.008
): CurveFitResult {
  if (model === 'linear') return fitLinearVertical(samples, instrumentalSigmaY);
  if (model === 'sinusoidal') return fitSinusoidalVertical(samples);
  if (model === 'exponential') return fitExponentialVertical(samples);
  return fitQuadraticVertical(samples, instrumentalSigmaY);
}

export function fitLinearVertical(
  samples: { t: number; y: number }[],
  instrumentalSigmaY = 0.008
): CurveFitResult {
  const n = samples.length;
  if (n < 2) return emptyFit('linear');

  let st = 0;
  let sy = 0;
  let st2 = 0;
  let sty = 0;
  for (const { t, y } of samples) {
    st += t;
    sy += y;
    st2 += t * t;
    sty += t * y;
  }
  const denom = n * st2 - st * st;
  if (Math.abs(denom) < 1e-12) return emptyFit('linear');

  const slope = (n * sty - st * sy) / denom;
  const intercept = (sy - slope * st) / n;

  const yMean = sy / n;
  let ssTot = 0;
  let ssRes = 0;
  const residuals = samples.map(({ t, y }) => {
    const pred = intercept + slope * t;
    const res = y - pred;
    ssTot += (y - yMean) * (y - yMean);
    ssRes += res * res;
    return { t, residual: res };
  });

  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
  const s2 = n > 2 ? Math.max(ssRes / (n - 2), instrumentalSigmaY * instrumentalSigmaY) : instrumentalSigmaY * instrumentalSigmaY;
  const sxx = st2 - (st * st) / n;
  const sigmaSlope = sxx > 1e-12 ? Math.sqrt(s2 / sxx) : 0;

  return {
    model: 'linear',
    valid: true,
    rSquared,
    equationPlain: `y(t) = ${intercept.toFixed(3)} + ${slope.toFixed(3)}t`,
    equationLatex: `y(t) = ${intercept.toFixed(2)} ${slope >= 0 ? '+' : '-'} ${Math.abs(slope).toFixed(2)}t`,
    primaryMetricLabel: 'v_y lineal',
    primaryMetricValue: slope,
    primaryMetricUncertainty: sigmaSlope,
    primaryMetricUnit: 'm/s',
    evaluate: (t: number) => intercept + slope * t,
    residuals,
    c0: intercept,
    c1: slope,
    c2: 0,
    estimatedG: 0,
    uncertaintyG: 0,
  };
}

/**
 * Ordinary least squares fit for y(t) = c0 + c1*t + c2*t^2 with standard-error propagation on g = -2*c2.
 */
export function fitQuadraticVertical(
  samples: { t: number; y: number }[],
  instrumentalSigmaY = 0.008
): CurveFitResult {
  const n = samples.length;
  if (n < 3) return emptyFit('quadratic');

  let s0 = n;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let sy = 0;
  let sty = 0;
  let st2y = 0;

  for (const { t, y } of samples) {
    const t2 = t * t;
    s1 += t;
    s2 += t2;
    s3 += t2 * t;
    s4 += t2 * t2;
    sy += y;
    sty += t * y;
    st2y += t2 * y;
  }

  const normalMat = [
    [s0, s1, s2],
    [s1, s2, s3],
    [s2, s3, s4],
  ];
  const coeffs = solveLinearSystem(normalMat, [sy, sty, st2y]);
  if (!coeffs) return emptyFit('quadratic');

  const [c0, c1, c2] = coeffs;
  const yMean = sy / n;
  let ssTot = 0;
  let ssRes = 0;
  const residuals = samples.map(({ t, y }) => {
    const pred = c0 + c1 * t + c2 * t * t;
    const res = y - pred;
    ssTot += (y - yMean) * (y - yMean);
    ssRes += res * res;
    return { t, residual: res };
  });

  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
  const inv = invert3x3(normalMat);
  const dof = Math.max(1, n - 3);
  const residualVar = n > 3 ? ssRes / dof : 0;
  const effVar = Math.max(residualVar, instrumentalSigmaY * instrumentalSigmaY);
  const sigmaC2 = inv && inv[2][2] > 0 ? Math.sqrt(inv[2][2] * effVar) : 0;
  const uncertaintyG = 2 * sigmaC2;
  const estimatedG = -2 * c2;

  return {
    model: 'quadratic',
    valid: true,
    rSquared,
    equationPlain: `y(t) = ${c0.toFixed(3)} + ${c1.toFixed(3)}t + ${c2.toFixed(3)}t²`,
    equationLatex: `y(t) = ${c0.toFixed(2)} ${c1 >= 0 ? '+' : '-'} ${Math.abs(c1).toFixed(2)}t ${c2 >= 0 ? '+' : '-'} ${Math.abs(c2).toFixed(2)}t^2`,
    primaryMetricLabel: 'g ajuste',
    primaryMetricValue: estimatedG,
    primaryMetricUncertainty: uncertaintyG,
    primaryMetricUnit: 'm/s²',
    evaluate: (t: number) => c0 + c1 * t + c2 * t * t,
    residuals,
    c0,
    c1,
    c2,
    estimatedG,
    uncertaintyG,
  };
}

/**
 * Fits y(t) = d + A*sin(w*t + phi) by scanning candidate angular frequencies w
 * and solving the exact linear least squares problem for [d, a*cos(wt), b*sin(wt)].
 */
export function fitSinusoidalVertical(samples: { t: number; y: number }[]): CurveFitResult {
  const n = samples.length;
  if (n < 4) return emptyFit('sinusoidal');

  const tMin = samples[0].t;
  const tMax = samples[n - 1].t;
  const span = Math.max(0.05, tMax - tMin);
  const yMean = samples.reduce((acc, s) => acc + s.y, 0) / n;
  const ssTot = samples.reduce((acc, s) => acc + (s.y - yMean) ** 2, 0);

  let bestErr = Infinity;
  let best = { d: yMean, a: 0, b: 0, omega: 2 };

  const minOmega = (0.4 * Math.PI) / span;
  const maxOmega = Math.min(40, (6 * Math.PI) / span);
  const steps = 60;

  for (let i = 0; i <= steps; i++) {
    const w = minOmega + ((maxOmega - minOmega) * i) / steps;
    let m00 = n, m01 = 0, m02 = 0;
    let m11 = 0, m12 = 0, m22 = 0;
    let r0 = 0, r1 = 0, r2 = 0;

    for (const { t, y } of samples) {
      const c = Math.cos(w * t);
      const s = Math.sin(w * t);
      m01 += c;
      m02 += s;
      m11 += c * c;
      m12 += c * s;
      m22 += s * s;
      r0 += y;
      r1 += y * c;
      r2 += y * s;
    }

    const sol = solveLinearSystem(
      [
        [m00, m01, m02],
        [m01, m11, m12],
        [m02, m12, m22],
      ],
      [r0, r1, r2]
    );
    if (!sol) continue;

    let err = 0;
    for (const { t, y } of samples) {
      const pred = sol[0] + sol[1] * Math.cos(w * t) + sol[2] * Math.sin(w * t);
      err += (y - pred) ** 2;
    }
    if (err < bestErr) {
      bestErr = err;
      best = { d: sol[0], a: sol[1], b: sol[2], omega: w };
    }
  }

  const amp = Math.hypot(best.a, best.b);
  const phi = Math.atan2(best.a, best.b);
  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, Math.min(1, 1 - bestErr / ssTot));
  const freqHz = best.omega / (2 * Math.PI);
  const residuals = samples.map(({ t, y }) => ({
    t,
    residual: y - (best.d + best.a * Math.cos(best.omega * t) + best.b * Math.sin(best.omega * t)),
  }));

  return {
    model: 'sinusoidal',
    valid: true,
    rSquared,
    equationPlain: `y(t) = ${best.d.toFixed(2)} + ${amp.toFixed(2)} sin(${best.omega.toFixed(2)}t + ${phi.toFixed(2)})`,
    equationLatex: `y(t) = ${best.d.toFixed(2)} + ${amp.toFixed(2)}\\sin(${best.omega.toFixed(2)}t ${phi >= 0 ? '+' : '-'} ${Math.abs(phi).toFixed(2)})`,
    primaryMetricLabel: 'Frecuencia f',
    primaryMetricValue: freqHz,
    primaryMetricUncertainty: 0.02 * freqHz,
    primaryMetricUnit: 'Hz',
    evaluate: (t: number) => best.d + best.a * Math.cos(best.omega * t) + best.b * Math.sin(best.omega * t),
    residuals,
    c0: best.d,
    c1: amp,
    c2: best.omega,
    estimatedG: 0,
    uncertaintyG: 0,
  };
}

/**
 * Fits exponential decay/growth y(t) = yInf + A * exp(-lambda * t) via decay-rate scan + exact linear least squares.
 */
export function fitExponentialVertical(samples: { t: number; y: number }[]): CurveFitResult {
  const n = samples.length;
  if (n < 3) return emptyFit('exponential');

  const yMean = samples.reduce((acc, s) => acc + s.y, 0) / n;
  const ssTot = samples.reduce((acc, s) => acc + (s.y - yMean) ** 2, 0);
  const t0 = samples[0].t;

  let bestErr = Infinity;
  let best = { yInf: 0, A: 1, lambda: 1 };

  for (let i = 1; i <= 60; i++) {
    const lam = 0.1 * i; // 0.1 .. 6.0 1/s
    let sE = 0, sE2 = 0, sY = 0, sEY = 0;
    for (const { t, y } of samples) {
      const e = Math.exp(-lam * (t - t0));
      sE += e;
      sE2 += e * e;
      sY += y;
      sEY += e * y;
    }
    const sol = solveLinearSystem(
      [
        [n, sE],
        [sE, sE2],
      ],
      [sY, sEY]
    );
    if (!sol) continue;

    let err = 0;
    for (const { t, y } of samples) {
      const pred = sol[0] + sol[1] * Math.exp(-lam * (t - t0));
      err += (y - pred) ** 2;
    }
    if (err < bestErr) {
      bestErr = err;
      best = { yInf: sol[0], A: sol[1], lambda: lam };
    }
  }

  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, Math.min(1, 1 - bestErr / ssTot));
  const residuals = samples.map(({ t, y }) => ({
    t,
    residual: y - (best.yInf + best.A * Math.exp(-best.lambda * (t - t0))),
  }));

  return {
    model: 'exponential',
    valid: true,
    rSquared,
    equationPlain: `y(t) = ${best.yInf.toFixed(2)} + ${best.A.toFixed(2)} exp(-${best.lambda.toFixed(2)}t)`,
    equationLatex: `y(t) = ${best.yInf.toFixed(2)} ${best.A >= 0 ? '+' : '-'} ${Math.abs(best.A).toFixed(2)}\\,e^{-${best.lambda.toFixed(2)}t}`,
    primaryMetricLabel: 'Decaimiento λ',
    primaryMetricValue: best.lambda,
    primaryMetricUncertainty: 0.05,
    primaryMetricUnit: '1/s',
    evaluate: (t: number) => best.yInf + best.A * Math.exp(-best.lambda * (t - t0)),
    residuals,
    c0: best.yInf,
    c1: best.A,
    c2: best.lambda,
    estimatedG: 0,
    uncertaintyG: 0,
  };
}

export function exportTrackerCSV(points: CalibratedKinematicsPoint[]): string {
  const header = 't_s,x_m,sigma_x_m,y_m,sigma_y_m,vx_ms,vy_ms,v_ms,sigma_v_ms,ax_ms2,ay_ms2,a_ms2';
  const rows = points.map((p) =>
    [
      p.t.toFixed(4),
      p.x.toFixed(4),
      p.sigmaX.toFixed(4),
      p.y.toFixed(4),
      p.sigmaY.toFixed(4),
      p.vx !== null ? p.vx.toFixed(4) : '',
      p.vy !== null ? p.vy.toFixed(4) : '',
      p.speed !== null ? p.speed.toFixed(4) : '',
      p.sigmaSpeed !== null ? p.sigmaSpeed.toFixed(4) : '',
      p.ax !== null ? p.ax.toFixed(4) : '',
      p.ay !== null ? p.ay.toFixed(4) : '',
      p.accel !== null ? p.accel.toFixed(4) : '',
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function exportTrackerLaTeX(
  title: string,
  summary: TrackerSummary,
  fps: number,
  metersPerPx: number
): string {
  const rows = summary.points
    .map(
      (p, i) =>
        `${i + 1} & ${p.t.toFixed(3)} & ${p.x.toFixed(3)} \\pm ${p.sigmaX.toFixed(3)} & ${p.y.toFixed(3)} \\pm ${p.sigmaY.toFixed(3)} & ${
          p.speed !== null ? p.speed.toFixed(2) : '—'
        } \\\\`
    )
    .join('\n');

  return `\\documentclass[11pt]{article}
\\usepackage[utf8]{inputenc}
\\usepackage{amsmath,booktabs}
\\title{Reporte Experimental: ${title.replace(/[_&#%]/g, ' ')}}
\\date{\\today}
\\begin{document}
\\maketitle

\\section*{Resumen Cinem\\'atico}
\\begin{itemize}
  \\item Escala calibrada: $${(1 / metersPerPx).toFixed(1)}\\ \\text{px/m}$ ($${fps}\\ \\text{Hz}$)
  \\item Velocidad media: $${summary.avgSpeed.toFixed(2)}\\ \\text{m/s}$, m\\'axima: $${summary.maxSpeed.toFixed(2)}\\ \\text{m/s}$
  \\item Modelo ajustado (${summary.fit.model}): $${summary.fit.equationLatex}$ ($R^2 = ${summary.fit.rSquared.toFixed(4)}$)
  \\item Par\\'ametro principal (${summary.fit.primaryMetricLabel}): $${summary.fit.primaryMetricValue.toFixed(2)} \\pm ${summary.fit.primaryMetricUncertainty.toFixed(2)}\\ \\text{${summary.fit.primaryMetricUnit}}$
\\end{itemize}

\\section*{Tabla de Mediciones}
\\begin{tabular}{rrrrr}
\\toprule
\\# & $t$ (s) & $x$ (m) & $y$ (m) & $|v|$ (m/s) \\\\
\\midrule
${rows}
\\bottomrule
\\end{tabular}
\\end{document}
`;
}
