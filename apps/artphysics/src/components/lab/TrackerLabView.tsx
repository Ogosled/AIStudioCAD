import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Cloud,
  Crosshair,
  Download,
  FileCode2,
  FileText,
  Film,
  Focus,
  Grid2x2,
  Image as ImageIcon,
  Pause,
  Play,
  Ruler,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  TrendingUp,
  Undo2,
  Upload,
} from 'lucide-react';
import { useCloudSync } from '../../context/CloudSyncContext';
import { usePalette } from '../../context/PaletteContext';
import { simulateProjectileWithDrag } from '../../physics/kinematics';
import { generateLabPdfReport } from '../../physics/reportPdf';
import {
  analyzeTrackedPoints,
  computeHomography,
  computeMetersPerPixel,
  exportTrackerCSV,
  exportTrackerLaTeX,
  FitModelType,
  PixelPoint,
  RawTrackedPoint,
} from '../../physics/tracker';
import {
  ColorSignature,
  findObjectCentroidInPatch,
  sampleColorSignature,
} from '../../physics/vision';
import { MathTex } from '../MathTex';
import { LabChartMode, TrackerCharts } from './TrackerCharts';

type LabTool = 'mark' | 'scale' | 'origin' | 'auto' | 'perspective';
type MediaKind = 'demo_strobe' | 'demo_video' | 'photo' | 'video';
type GuidedPracticeId = 'parabolic' | 'freefall' | 'incline';

interface GuidedPractice {
  id: GuidedPracticeId;
  title: string;
  targetLabel: string;
  targetValue: number;
  unit: string;
}

const GUIDED_PRACTICES: GuidedPractice[] = [
  {
    id: 'parabolic',
    title: 'Tiro parabólico',
    targetLabel: 'g teórico',
    targetValue: 9.81,
    unit: 'm/s²',
  },
  {
    id: 'freefall',
    title: 'Caída libre',
    targetLabel: 'g teórico',
    targetValue: 9.81,
    unit: 'm/s²',
  },
  {
    id: 'incline',
    title: 'Plano inclinado (20°)',
    targetLabel: 'g·sen(20°)',
    targetValue: 9.81 * Math.sin((20 * Math.PI) / 180),
    unit: 'm/s²',
  },
];

export interface SharedExperimentPayload {
  title: string;
  scaleMetersPerPx: number;
  fps: number;
  fitModel?: FitModelType;
  axisAngleDeg?: number;
  points: { t: number; x: number; y: number }[];
}

interface TrackerLabViewProps {
  sharedPayload?: SharedExperimentPayload | null;
}

const CANVAS_W = 840;
const CANVAS_H = 500;

const STROBE_SCALE_A: PixelPoint = { x: 110, y: 446 };
const STROBE_SCALE_B: PixelPoint = { x: 310, y: 446 };
const STROBE_ORIGIN: PixelPoint = { x: 110, y: 410 };
const STROBE_DT = 0.08;
const STROBE_PX_PER_M = 200;

function getStrobeSamplePixels(): { px: number; py: number; t: number }[] {
  const g = 9.81;
  const v0x = 3.2;
  const v0y = 4.1;
  const pts: { px: number; py: number; t: number }[] = [];
  for (let i = 0; i <= 9; i++) {
    const t = i * STROBE_DT;
    const xM = v0x * t;
    const yM = v0y * t - 0.5 * g * t * t;
    if (yM < -0.1) break;
    pts.push({
      t,
      px: STROBE_ORIGIN.x + xM * STROBE_PX_PER_M,
      py: STROBE_ORIGIN.y - yM * STROBE_PX_PER_M,
    });
  }
  return pts;
}

const DEMO_VIDEO_FPS = 30;
const DEMO_VIDEO_FRAMES = 22;

function getDemoVideoBallPos(frameIndex: number): { px: number; py: number; t: number } {
  const t = frameIndex / DEMO_VIDEO_FPS;
  const xM = 1.6 * t;
  const yM = 1.65 + 1.1 * t - 0.5 * 9.81 * t * t;
  return {
    t,
    px: 200 + xM * 200,
    py: Math.min(430, 420 - Math.max(0, yM) * 200),
  };
}

/**
 * Compact vector SVG trajectory thumbnail rendered from Firestore point coordinates (zero base64 storage).
 */
const TrajectoryMiniThumb: React.FC<{ points: { x: number; y: number }[] }> = ({ points }) => {
  if (points.length < 2) {
    return (
      <div className="w-12 h-9 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] shrink-0" />
    );
  }
  let minX = Math.min(...points.map((p) => p.x));
  let maxX = Math.max(...points.map((p) => p.x));
  let minY = Math.min(...points.map((p) => p.y));
  let maxY = Math.max(...points.map((p) => p.y));
  if (Math.abs(maxX - minX) < 1e-4) {
    minX -= 0.5;
    maxX += 0.5;
  }
  if (Math.abs(maxY - minY) < 1e-4) {
    minY -= 0.5;
    maxY += 0.5;
  }
  const poly = points
    .map((p) => {
      const x = 4 + ((p.x - minX) / (maxX - minX)) * 40;
      const y = 32 - ((p.y - minY) / (maxY - minY)) * 28;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox="0 0 48 36"
      aria-hidden="true"
      className="w-12 h-9 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] shrink-0"
    >
      <polyline fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" points={poly} />
    </svg>
  );
};

export const TrackerLabView: React.FC<TrackerLabViewProps> = ({ sharedPayload }) => {
  const { user, isDark, experiments, saveExperiment, deleteExperiment, createSharedSnapshot } =
    useCloudSync();
  const { paletteMeta } = usePalette();
  const accentColor = isDark ? paletteMeta.swatchDark : paletteMeta.swatchLight;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mediaKind, setMediaKind] = useState<MediaKind>('demo_strobe');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [tool, setTool] = useState<LabTool>('mark');

  // Calibration, tilted axis, uncertainty & homography perspective quad
  const [scaleA, setScaleA] = useState<PixelPoint>(STROBE_SCALE_A);
  const [scaleB, setScaleB] = useState<PixelPoint>(STROBE_SCALE_B);
  const [scalePendingA, setScalePendingA] = useState<PixelPoint | null>(null);
  const [realScaleMeters, setRealScaleMeters] = useState<number>(1.0);
  const [origin, setOrigin] = useState<PixelPoint>(STROBE_ORIGIN);
  const [axisAngleDeg, setAxisAngleDeg] = useState<number>(0);
  const [sigmaPx, setSigmaPx] = useState<number>(1.5);
  const [perspQuad, setPerspQuad] = useState<PixelPoint[]>([]);

  // Automatic color-centroid tracker state
  const [autoTarget, setAutoTarget] = useState<{
    signature: ColorSignature;
    seed: PixelPoint;
  } | null>(null);
  const [autoTrackingBusy, setAutoTrackingBusy] = useState<boolean>(false);

  // Precision 3x magnifier loupe cursor
  const [hoverCursor, setHoverCursor] = useState<PixelPoint | null>(null);

  // Timing & video controls
  const [fps, setFps] = useState<number>(12.5);
  const [demoFrame, setDemoFrame] = useState<number>(0);
  const [videoTime, setVideoTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoPlaying, setVideoPlaying] = useState<boolean>(false);

  // Tracked points
  const [rawPoints, setRawPoints] = useState<RawTrackedPoint[]>(() =>
    getStrobeSamplePixels()
      .slice(0, 3)
      .map((s, idx) => ({ id: `init_${idx}`, px: s.px, py: s.py, t: s.t }))
  );

  // Right-panel UI
  const [fitModel, setFitModel] = useState<FitModelType>('quadratic');
  const [chartMode, setChartMode] = useState<LabChartMode>('yt');
  const [expTitle, setExpTitle] = useState('Lanzamiento parabólico');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [showSavedList, setShowSavedList] = useState(false);

  // Guided Lab Practices & Theoretical RK4 Overlay ("Simulador vs. Laboratorio")
  const [showGuided, setShowGuided] = useState(false);
  const [activePractice, setActivePractice] = useState<GuidedPracticeId>('parabolic');
  const [showModelOverlay, setShowModelOverlay] = useState(false);
  const [modelV0, setModelV0] = useState(5.2);
  const [modelAngleDeg, setModelAngleDeg] = useState(52);
  const [modelDragK, setModelDragK] = useState(0);

  // Restore shared read-only snapshot if opened via ?share=
  useEffect(() => {
    if (!sharedPayload) return;
    setExpTitle(sharedPayload.title);
    setFps(sharedPayload.fps);
    setFitModel(sharedPayload.fitModel ?? 'quadratic');
    setAxisAngleDeg(sharedPayload.axisAngleDeg ?? 0);
    const invScale = 1 / Math.max(1e-5, sharedPayload.scaleMetersPerPx);
    setRawPoints(
      sharedPayload.points.map((pt, i) => ({
        id: `shared_${i}`,
        t: pt.t,
        px: STROBE_ORIGIN.x + pt.x * invScale,
        py: STROBE_ORIGIN.y - pt.y * invScale,
      }))
    );
  }, [sharedPayload]);

  const metersPerPx = useMemo(
    () => computeMetersPerPixel(scaleA, scaleB, realScaleMeters),
    [scaleA, scaleB, realScaleMeters]
  );

  const homographyMatrix = useMemo(() => {
    if (perspQuad.length !== 4) return null;
    const L = Math.max(0.1, realScaleMeters);
    const dst: [PixelPoint, PixelPoint, PixelPoint, PixelPoint] = [
      { x: 0, y: L }, // top-left
      { x: L, y: L }, // top-right
      { x: L, y: 0 }, // bottom-right
      { x: 0, y: 0 }, // bottom-left
    ];
    return computeHomography(
      perspQuad as [PixelPoint, PixelPoint, PixelPoint, PixelPoint],
      dst
    );
  }, [perspQuad, realScaleMeters]);

  const summary = useMemo(
    () =>
      analyzeTrackedPoints(rawPoints, origin, metersPerPx, {
        axisAngleDeg,
        sigmaPx,
        fps,
        homography: homographyMatrix,
        fitModel,
      }),
    [rawPoints, origin, metersPerPx, axisAngleDeg, sigmaPx, fps, homographyMatrix, fitModel]
  );

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  useEffect(() => {
    if (mediaKind !== 'demo_video' || !videoPlaying) return;
    const id = window.setInterval(() => {
      setDemoFrame((prev) => (prev + 1) % DEMO_VIDEO_FRAMES);
    }, 1000 / 15);
    return () => window.clearInterval(id);
  }, [mediaKind, videoPlaying]);

  /**
   * Draws only the raw media frame (no overlay annotations) onto any 2D context.
   * Used both for display and for clean RGBA computer-vision sampling.
   */
  const drawMediaFrame = useCallback(
    (ctx: CanvasRenderingContext2D, overrideDemoFrame?: number) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      const frameIdx = overrideDemoFrame ?? demoFrame;

      if (mediaKind === 'demo_strobe' || mediaKind === 'demo_video') {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        bgGrad.addColorStop(0, '#14171F');
        bgGrad.addColorStop(1, '#1C202B');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= CANVAS_W; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, CANVAS_H);
          ctx.stroke();
        }
        for (let y = 0; y <= CANVAS_H; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(CANVAS_W, y);
          ctx.stroke();
        }

        ctx.fillStyle = '#252A36';
        ctx.fillRect(0, 434, CANVAS_W, CANVAS_H - 434);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, 434);
        ctx.lineTo(CANVAS_W, 434);
        ctx.stroke();

        // 1.00 m calibration bar
        const barX1 = 110;
        const barX2 = 310;
        const barY = 446;
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(barX1, barY - 4, barX2 - barX1, 8);
        ctx.fillStyle = '#111827';
        for (let k = 0; k < 10; k += 2) {
          ctx.fillRect(barX1 + k * 20, barY - 4, 20, 8);
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillText('1.00 m (regla patrón)', barX1, barY + 20);

        if (mediaKind === 'demo_strobe') {
          const samples = getStrobeSamplePixels();
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          samples.forEach((s, i) => {
            if (i === 0) ctx.moveTo(s.px, s.py);
            else ctx.lineTo(s.px, s.py);
          });
          ctx.stroke();
          ctx.restore();

          samples.forEach((s, idx) => {
            const r = 11;
            const ballGrad = ctx.createRadialGradient(s.px - 3, s.py - 3, 2, s.px, s.py, r);
            ballGrad.addColorStop(0, '#FFFFFF');
            ballGrad.addColorStop(0.45, '#93C5FD');
            ballGrad.addColorStop(1, '#1D4ED8');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(s.px, s.py, r, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.font = '10px "IBM Plex Mono", monospace';
            ctx.fillText(`f${idx}`, s.px - 6, s.py - 15);
          });
        } else {
          const b = getDemoVideoBallPos(frameIdx);
          // Distinct amber/gold sphere for clean color-centroid auto-tracking
          const ballGrad = ctx.createRadialGradient(b.px - 4, b.py - 4, 2, b.px, b.py, 13);
          ballGrad.addColorStop(0, '#FEF08A');
          ballGrad.addColorStop(0.55, '#F59E0B');
          ballGrad.addColorStop(1, '#B45309');
          ctx.fillStyle = ballGrad;
          ctx.beginPath();
          ctx.arc(b.px, b.py, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '12px "IBM Plex Mono", monospace';
          ctx.fillText(
            `FRAME ${String(frameIdx).padStart(2, '0')} / ${DEMO_VIDEO_FRAMES - 1}   t = ${b.t.toFixed(3)} s`,
            20,
            28
          );
        }
      } else if (mediaKind === 'photo' && imageRef.current) {
        const img = imageRef.current;
        const scale = Math.min(CANVAS_W / img.naturalWidth, CANVAS_H / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.fillStyle = '#0D0F14';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(img, (CANVAS_W - dw) / 2, (CANVAS_H - dh) / 2, dw, dh);
      } else if (mediaKind === 'video' && videoRef.current) {
        const vid = videoRef.current;
        ctx.fillStyle = '#0D0F14';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          const scale = Math.min(CANVAS_W / vid.videoWidth, CANVAS_H / vid.videoHeight);
          const dw = vid.videoWidth * scale;
          const dh = vid.videoHeight * scale;
          ctx.drawImage(vid, (CANVAS_W - dw) / 2, (CANVAS_H - dh) / 2, dw, dh);
        }
      }
    },
    [mediaKind, demoFrame]
  );

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw clean raw media onto offscreen buffer too so 3x loupe zooms raw pixels cleanly
    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement('canvas');
      offscreenRef.current.width = CANVAS_W;
      offscreenRef.current.height = CANVAS_H;
    }
    const offCtx = offscreenRef.current.getContext('2d', { willReadFrequently: true });
    if (offCtx) {
      drawMediaFrame(offCtx);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(offscreenRef.current, 0, 0);
    } else {
      drawMediaFrame(ctx);
    }

    // 2. Draw Perspective Homography Quad (if any points placed)
    if (perspQuad.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#A855F7';
      ctx.fillStyle = 'rgba(168, 85, 247, 0.12)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      perspQuad.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      if (perspQuad.length === 4) {
        ctx.closePath();
        ctx.fill();
      }
      ctx.stroke();

      perspQuad.forEach((pt, i) => {
        ctx.fillStyle = '#A855F7';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F3E8FF';
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillText(`P${i + 1}`, pt.x + 7, pt.y - 5);
      });
      ctx.restore();
    }

    // 3. Draw Rotated Coordinate Axes at Origin
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate((-axisAngleDeg * Math.PI) / 180);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(125, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(0, -125);
    ctx.stroke();
    ctx.fillStyle = '#10B981';
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillText(axisAngleDeg !== 0 ? `+x' (${axisAngleDeg}°)` : '+x', 130, 4);
    ctx.fillText(axisAngleDeg !== 0 ? "+y'" : '+y', -16, -129);
    ctx.restore();

    // 4. Draw Calibration Scale Ruler
    const pA = scalePendingA ?? scaleA;
    const pB = scalePendingA ? null : scaleB;
    ctx.save();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    if (pB) {
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      [pA, pB].forEach((pt) => {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      const mx = (pA.x + pB.x) / 2;
      const my = (pA.y + pB.y) / 2 - 10;
      ctx.fillStyle = '#FCD34D';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillText(`${realScaleMeters.toFixed(2)} m`, mx - 20, my);
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Auto-tracker locked template indicator
    if (autoTarget && tool === 'auto') {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(autoTarget.seed.x, autoTarget.seed.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5b. Theoretical RK4 Overlay ("Simulador vs. Laboratorio")
    if (showModelOverlay) {
      const sim = simulateProjectileWithDrag({
        v0: modelV0,
        angleDeg: modelAngleDeg,
        gravity: 9.81,
        initialHeight: 0,
        dragCoeff: modelDragK,
      });
      const pxPerM = 1 / Math.max(1e-5, metersPerPx);
      const rad = (axisAngleDeg * Math.PI) / 180;
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      let started = false;
      for (const s of sim.samples) {
        const wx = s.x * Math.cos(rad) - s.y * Math.sin(rad);
        const wy = s.x * Math.sin(rad) + s.y * Math.cos(rad);
        const cx = origin.x + wx * pxPerM;
        const cy = origin.y - wy * pxPerM;
        if (cx < -40 || cx > CANVAS_W + 40 || cy < -40 || cy > CANVAS_H + 40) continue;
        if (!started) {
          ctx.moveTo(cx, cy);
          started = true;
        } else {
          ctx.lineTo(cx, cy);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // 6. Draw Tracked Trajectory Polyline, Nodes & Velocity Vectors
    if (rawPoints.length > 0) {
      const sortedRaw = [...rawPoints].sort((a, b) => a.t - b.t);
      if (sortedRaw.length >= 2) {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        sortedRaw.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        });
        ctx.stroke();
        ctx.restore();
      }

      const angleRad = (axisAngleDeg * Math.PI) / 180;
      sortedRaw.forEach((pt, idx) => {
        const kin = summary.points[idx];
        if (kin && kin.vx !== null && kin.vy !== null) {
          const worldVx = kin.vx * Math.cos(angleRad) - kin.vy * Math.sin(angleRad);
          const worldVy = kin.vx * Math.sin(angleRad) + kin.vy * Math.cos(angleRad);
          const vScale = 14;
          const vxPx = worldVx * vScale;
          const vyPx = -worldVy * vScale;
          if (Math.hypot(vxPx, vyPx) > 4) {
            ctx.save();
            ctx.strokeStyle = '#34D399';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pt.px, pt.py);
            ctx.lineTo(pt.px + vxPx, pt.py + vyPx);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.fillStyle = accentColor;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillText(String(idx + 1), pt.px + 8, pt.py - 6);
        ctx.restore();
      });
    }

    // 7. Precision 3x Magnifier Loupe in opposite top corner while hovering/dragging
    if (hoverCursor && offscreenRef.current) {
      const loupeR = 52;
      const loupeCx = hoverCursor.x < CANVAS_W * 0.5 ? CANVAS_W - loupeR - 16 : loupeR + 16;
      const loupeCy = loupeR + 16;
      const zoom = 3;
      const srcSize = (loupeR * 2) / zoom;

      ctx.save();
      ctx.beginPath();
      ctx.arc(loupeCx, loupeCy, loupeR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0D0F14';
      ctx.fillRect(loupeCx - loupeR, loupeCy - loupeR, loupeR * 2, loupeR * 2);
      ctx.drawImage(
        offscreenRef.current,
        hoverCursor.x - srcSize / 2,
        hoverCursor.y - srcSize / 2,
        srcSize,
        srcSize,
        loupeCx - loupeR,
        loupeCy - loupeR,
        loupeR * 2,
        loupeR * 2
      );
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(loupeCx - 16, loupeCy);
      ctx.lineTo(loupeCx + 16, loupeCy);
      ctx.moveTo(loupeCx, loupeCy - 16);
      ctx.lineTo(loupeCx, loupeCy + 16);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(loupeCx, loupeCy, loupeR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(13, 15, 20, 0.8)';
      ctx.fillRect(loupeCx - 16, loupeCy + loupeR - 17, 32, 13);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('3.0×', loupeCx, loupeCy + loupeR - 7);
      ctx.restore();
    }
  }, [
    drawMediaFrame,
    perspQuad,
    origin,
    axisAngleDeg,
    scalePendingA,
    scaleA,
    scaleB,
    realScaleMeters,
    autoTarget,
    tool,
    rawPoints,
    summary.points,
    hoverCursor,
    accentColor,
    showModelOverlay,
    modelV0,
    modelAngleDeg,
    modelDragK,
    metersPerPx,
  ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, videoTime]);

  useEffect(() => {
    if (mediaKind !== 'video' || !videoPlaying) return;
    let rafId = 0;
    const loop = () => {
      if (videoRef.current) {
        setVideoTime(videoRef.current.currentTime);
      }
      drawCanvas();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mediaKind, videoPlaying, drawCanvas]);

  const getCanvasCoords = (clientX: number, clientY: number): PixelPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;

    if (tool === 'origin') {
      setOrigin(pt);
      return;
    }

    if (tool === 'scale') {
      if (!scalePendingA) {
        setScalePendingA(pt);
      } else {
        setScaleA(scalePendingA);
        setScaleB(pt);
        setScalePendingA(null);
        setTool('mark');
      }
      return;
    }

    if (tool === 'perspective') {
      setPerspQuad((prev) => (prev.length >= 4 ? [pt] : [...prev, pt]));
      return;
    }

    if (tool === 'auto') {
      const off = offscreenRef.current;
      const offCtx = off?.getContext('2d', { willReadFrequently: true });
      if (offCtx) {
        drawMediaFrame(offCtx);
        const imgData = offCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
        const sig = sampleColorSignature(imgData.data, CANVAS_W, CANVAS_H, pt.x, pt.y, 6);
        setAutoTarget({ signature: sig, seed: pt });
        setSaveNotice('Color objetivo capturado. Pulsa "Rastrear" para seguir el objeto.');
        window.setTimeout(() => setSaveNotice(null), 3200);
      }
      return;
    }

    // Tool === 'mark'
    let t = 0;
    if (mediaKind === 'video' && videoRef.current) {
      t = videoRef.current.currentTime;
    } else if (mediaKind === 'demo_video') {
      t = demoFrame / DEMO_VIDEO_FPS;
    } else {
      t = rawPoints.length * (1 / Math.max(1, fps));
    }

    setRawPoints((prev) => [
      ...prev.slice(0, 119),
      { id: `pt_${Date.now()}_${prev.length}`, px: pt.x, py: pt.y, t },
    ]);

    if (mediaKind === 'demo_video') {
      setDemoFrame((f) => Math.min(DEMO_VIDEO_FRAMES - 1, f + 1));
    } else if (mediaKind === 'video' && videoRef.current) {
      const nextT = Math.min(
        videoRef.current.duration || 0,
        videoRef.current.currentTime + 1 / Math.max(1, fps)
      );
      videoRef.current.currentTime = nextT;
      setVideoTime(nextT);
    }
  };

  /**
   * Runs automatic color-centroid tracking across frames of demo_video or uploaded HTML5 video.
   */
  const runAutoTracker = async () => {
    if (!autoTarget || autoTrackingBusy) return;
    const off = offscreenRef.current;
    const offCtx = off?.getContext('2d', { willReadFrequently: true });
    if (!off || !offCtx) return;

    setAutoTrackingBusy(true);
    try {
      const tracked: RawTrackedPoint[] = [];
      let cx = autoTarget.seed.x;
      let cy = autoTarget.seed.y;

      if (mediaKind === 'demo_video') {
        for (let f = demoFrame; f < DEMO_VIDEO_FRAMES; f++) {
          drawMediaFrame(offCtx, f);
          const imgData = offCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
          const match = findObjectCentroidInPatch(
            imgData.data,
            CANVAS_W,
            CANVAS_H,
            autoTarget.signature,
            { cx, cy, radius: 58 },
            76
          );
          if (match.confidence < 0.08) break;
          cx = match.x;
          cy = match.y;
          tracked.push({ id: `auto_v_${f}`, px: cx, py: cy, t: f / DEMO_VIDEO_FPS });
        }
        if (tracked.length > 0) {
          setRawPoints(tracked);
          setDemoFrame(Math.min(DEMO_VIDEO_FRAMES - 1, demoFrame + tracked.length - 1));
          setSaveNotice(`Auto-rastreo completado (${tracked.length} fotogramas).`);
          window.setTimeout(() => setSaveNotice(null), 2800);
        }
      } else if (mediaKind === 'video' && videoRef.current) {
        const vid = videoRef.current;
        vid.pause();
        setVideoPlaying(false);
        const dtStep = 1 / Math.max(1, fps);
        const maxFrames = 36;
        let currentT = vid.currentTime;
        const duration = vid.duration || 0;

        for (let i = 0; i < maxFrames && currentT <= duration; i++) {
          await new Promise<void>((resolve) => {
            const onSeeked = () => {
              vid.removeEventListener('seeked', onSeeked);
              resolve();
            };
            vid.addEventListener('seeked', onSeeked);
            vid.currentTime = currentT;
          });
          drawMediaFrame(offCtx);
          const imgData = offCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
          const match = findObjectCentroidInPatch(
            imgData.data,
            CANVAS_W,
            CANVAS_H,
            autoTarget.signature,
            { cx, cy, radius: 64 },
            78
          );
          if (match.confidence < 0.08) break;
          cx = match.x;
          cy = match.y;
          tracked.push({ id: `auto_u_${i}`, px: cx, py: cy, t: currentT });
          currentT += dtStep;
        }
        if (tracked.length > 0) {
          setRawPoints(tracked);
          setVideoTime(vid.currentTime);
          setSaveNotice(`Auto-rastreo completado (${tracked.length} fotogramas).`);
          window.setTimeout(() => setSaveNotice(null), 2800);
        }
      }
    } finally {
      setAutoTrackingBusy(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
    setRawPoints([]);
    setAutoTarget(null);
    setPerspQuad([]);
    setExpTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));

    if (file.type.startsWith('video/')) {
      setMediaKind('video');
      setFps(30);
      setVideoPlaying(false);
    } else {
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
        setMediaKind('photo');
        setFps(10);
        drawCanvas();
      };
      img.src = url;
    }
    e.target.value = '';
  };

  const loadDemoStrobe = () => {
    setMediaKind('demo_strobe');
    setFps(12.5);
    setScaleA(STROBE_SCALE_A);
    setScaleB(STROBE_SCALE_B);
    setRealScaleMeters(1.0);
    setOrigin(STROBE_ORIGIN);
    setAxisAngleDeg(0);
    setPerspQuad([]);
    setAutoTarget(null);
    setExpTitle('Tiro parabólico estroboscópico');
    setRawPoints(
      getStrobeSamplePixels()
        .slice(0, 3)
        .map((s, idx) => ({ id: `strobe_${idx}`, px: s.px, py: s.py, t: s.t }))
    );
  };

  const loadDemoVideo = () => {
    setMediaKind('demo_video');
    setFps(DEMO_VIDEO_FPS);
    setDemoFrame(0);
    setVideoPlaying(false);
    setScaleA({ x: 110, y: 446 });
    setScaleB({ x: 310, y: 446 });
    setRealScaleMeters(1.0);
    setOrigin({ x: 200, y: 420 });
    setAxisAngleDeg(0);
    setPerspQuad([]);
    setAutoTarget({
      signature: { r: 235, g: 162, b: 36 },
      seed: { x: 200, y: 90 },
    });
    setExpTitle('Caída libre 30 FPS');
    setRawPoints([]);
  };

  const autoCompleteDemoTrack = () => {
    if (mediaKind === 'demo_strobe') {
      setRawPoints(
        getStrobeSamplePixels().map((s, idx) => ({
          id: `auto_${idx}`,
          px: s.px,
          py: s.py,
          t: s.t,
        }))
      );
    } else if (mediaKind === 'demo_video') {
      void runAutoTracker();
    }
  };

  const stepVideoFrame = (deltaFrames: number) => {
    if (mediaKind === 'demo_video') {
      setVideoPlaying(false);
      setDemoFrame((f) => Math.max(0, Math.min(DEMO_VIDEO_FRAMES - 1, f + deltaFrames)));
    } else if (mediaKind === 'video' && videoRef.current) {
      videoRef.current.pause();
      setVideoPlaying(false);
      const nextT = Math.max(
        0,
        Math.min(
          videoRef.current.duration || 0,
          videoRef.current.currentTime + deltaFrames / Math.max(1, fps)
        )
      );
      videoRef.current.currentTime = nextT;
      setVideoTime(nextT);
    }
  };

  const toggleVideoPlay = () => {
    if (mediaKind === 'demo_video') {
      setVideoPlaying((p) => !p);
    } else if (mediaKind === 'video' && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setVideoPlaying(true);
      } else {
        videoRef.current.pause();
        setVideoPlaying(false);
      }
    }
  };

  const downloadFile = (content: string, mime: string, ext: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${expTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'artphysics_datos'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    if (summary.points.length === 0) return;
    downloadFile(exportTrackerCSV(summary.points), 'text/csv;charset=utf-8;', 'csv');
  };

  const handleExportLaTeX = () => {
    if (summary.points.length === 0) return;
    downloadFile(
      exportTrackerLaTeX(expTitle, summary, fps, metersPerPx),
      'application/x-tex;charset=utf-8;',
      'tex'
    );
  };

  const handleExportPDF = () => {
    if (summary.points.length === 0) return;
    let dataUrl: string | null = null;
    try {
      dataUrl = canvasRef.current?.toDataURL('image/jpeg', 0.88) ?? null;
    } catch {
      dataUrl = null;
    }
    generateLabPdfReport({
      title: expTitle,
      summary,
      fps,
      metersPerPx,
      axisAngleDeg,
      hasHomography: Boolean(homographyMatrix),
      canvasDataUrl: dataUrl,
    });
  };

  const handleSaveCloud = async () => {
    if (summary.points.length === 0) return;
    const saved = await saveExperiment({
      title: expTitle,
      mediaType: mediaKind === 'photo' ? 'photo' : mediaKind === 'video' ? 'video' : 'demo',
      scaleMetersPerPx: metersPerPx,
      fps,
      avgSpeed: summary.avgSpeed,
      maxSpeed: summary.maxSpeed,
      estimatedG: summary.fit.valid ? summary.fit.estimatedG : 0,
      uncertaintyG: summary.fit.valid ? summary.fit.uncertaintyG : 0,
      rSquared: summary.fit.valid ? summary.fit.rSquared : 0,
      fitModel,
      axisAngleDeg,
      points: summary.points.map((p) => ({ t: p.t, x: p.x, y: p.y })),
    });
    if (saved) {
      setSaveNotice('Guardado.');
      window.setTimeout(() => setSaveNotice(null), 2600);
    }
  };

  const handleShareExperiment = async () => {
    if (summary.points.length === 0) return;
    const shareId = await createSharedSnapshot({
      kind: 'experiment',
      title: expTitle,
      payload: {
        title: expTitle,
        scaleMetersPerPx: metersPerPx,
        fps,
        fitModel,
        axisAngleDeg,
        points: summary.points.slice(0, 120).map((p) => ({ t: p.t, x: p.x, y: p.y })),
      },
    });
    if (!shareId) {
      setSaveNotice('Inicia sesión para compartir.');
      window.setTimeout(() => setSaveNotice(null), 3000);
      return;
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback
    }
    setShareCopied(true);
    setSaveNotice('Enlace copiado.');
    window.setTimeout(() => {
      setShareCopied(false);
      setSaveNotice(null);
    }, 2800);
  };

  const handleStartPractice = (practiceId: GuidedPracticeId) => {
    setActivePractice(practiceId);
    setFitModel('quadratic');
    if (practiceId === 'parabolic') {
      loadDemoStrobe();
      setModelV0(5.2);
      setModelAngleDeg(52);
      setModelDragK(0);
    } else if (practiceId === 'freefall') {
      loadDemoVideo();
    } else {
      loadDemoStrobe();
      setAxisAngleDeg(20);
      setExpTitle('Plano inclinado 20°');
    }
  };

  const practiceDef =
    GUIDED_PRACTICES.find((p) => p.id === activePractice) ?? GUIDED_PRACTICES[0];
  const measuredMetric = summary.fit.valid ? Math.abs(summary.fit.estimatedG) : null;
  const practiceErrorPct =
    measuredMetric !== null && practiceDef.targetValue > 0
      ? (Math.abs(measuredMetric - practiceDef.targetValue) / practiceDef.targetValue) * 100
      : null;

  const isVideoMode = mediaKind === 'video' || mediaKind === 'demo_video';

  return (
    <section
      aria-label="Laboratorio experimental de foto y video"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-14"
    >
      {mediaKind === 'video' && mediaUrl && (
        <video
          ref={videoRef}
          src={mediaUrl}
          muted
          playsInline
          onLoadedMetadata={(e) => {
            setVideoDuration(e.currentTarget.duration || 0);
            drawCanvas();
          }}
          onSeeked={() => drawCanvas()}
          className="hidden"
        />
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileUpload}
        className="hidden"
        aria-label="Subir foto o video experimental"
      />

      {/* Minimal Top Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Laboratorio
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6] font-mono-tabular">
            <span>{(1 / metersPerPx).toFixed(0)} px/m</span>
            <span aria-hidden="true">·</span>
            <span>{rawPoints.length} puntos</span>
            {homographyMatrix && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-purple-600 dark:text-purple-400 font-sans font-medium">
                  Perspectiva activa
                </span>
              </>
            )}
          </div>
        </div>

        {/* Source, Guided Practices & Saved Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Subir
          </button>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]">
            <button
              type="button"
              onClick={loadDemoStrobe}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                mediaKind === 'demo_strobe'
                  ? 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Foto
            </button>
            <button
              type="button"
              onClick={loadDemoVideo}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                mediaKind === 'demo_video'
                  ? 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Video
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGuided((v) => !v)}
            aria-expanded={showGuided}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showGuided
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                : 'bg-white dark:bg-[#141416] text-[#1D1D1F] dark:text-[#F5F5F7] border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Prácticas
          </button>

          <button
            type="button"
            onClick={() => setShowSavedList((v) => !v)}
            aria-expanded={showSavedList}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#141416] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Guardados</span>
            {experiments.length > 0 && (
              <span className="font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                · {experiments.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Guided Practices Panel */}
      <AnimatePresence>
        {showGuided && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-4 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {GUIDED_PRACTICES.map((p) => {
                const active = activePractice === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleStartPractice(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              {[
                { label: 'Escala', done: realScaleMeters > 0 },
                { label: '5+ puntos', done: rawPoints.length >= 5 },
                {
                  label: 'R² ≥ 0.95',
                  done: summary.fit.valid && summary.fit.rSquared >= 0.95,
                },
              ].map((step) => (
                <span
                  key={step.label}
                  className={`inline-flex items-center gap-1 ${
                    step.done
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 opacity-40" />
                  )}
                  {step.label}
                </span>
              ))}

              <span className="font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold">
                {practiceDef.targetLabel}: {practiceDef.targetValue.toFixed(2)} {practiceDef.unit}
                {practiceErrorPct !== null ? ` · Error ${practiceErrorPct.toFixed(1)}%` : ''}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Experiments Drawer */}
      {showSavedList && (
        <div className="mt-4 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Análisis guardados
            </h2>
            {!user && (
              <span className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                Inicia sesión para guardar análisis
              </span>
            )}
          </div>
          {experiments.length === 0 ? (
            <p className="mt-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              Sin análisis guardados.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {experiments.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E]"
                >
                  <TrajectoryMiniThumb points={exp.points} />
                  <button
                    type="button"
                    onClick={() => {
                      setExpTitle(exp.title);
                      setFps(exp.fps);
                      setFitModel(exp.fitModel ?? 'quadratic');
                      setAxisAngleDeg(exp.axisAngleDeg ?? 0);
                      setRawPoints(
                        exp.points.map((pt, i) => ({
                          id: `cloud_${i}`,
                          t: pt.t,
                          px: origin.x + pt.x / exp.scaleMetersPerPx,
                          py: origin.y - pt.y / exp.scaleMetersPerPx,
                        }))
                      );
                      setShowSavedList(false);
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {exp.title}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                      {exp.pointCount} pts · g={exp.estimatedG.toFixed(2)} · {exp.updatedAtLabel}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteExperiment(exp.id)}
                    aria-label={`Eliminar experimento ${exp.title}`}
                    className="p-1.5 text-[#6E6E73] hover:text-red-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split Stage: Optical Canvas (7 cols) + Kinematics Deck (5 cols) */}
      <div className="mt-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Optical Tracking Stage */}
        <div className="xl:col-span-7 space-y-3">
          {/* Precision 5-Tool Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['scale', 'Escala', <Ruler className="w-3.5 h-3.5" key="r" />],
                  ['origin', 'Origen', <Crosshair className="w-3.5 h-3.5" key="c" />],
                  ['mark', 'Marcar', <Sparkles className="w-3.5 h-3.5" key="s" />],
                  ['auto', 'Auto', <Focus className="w-3.5 h-3.5" key="a" />],
                  ['perspective', 'Perspectiva', <Grid2x2 className="w-3.5 h-3.5" key="p" />],
                ] as const
              ).map(([id, label, icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTool(id);
                    if (id === 'scale') setScalePendingA(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    tool === id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E]'
                  }`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowModelOverlay((v) => !v)}
                aria-pressed={showModelOverlay}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  showModelOverlay
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E]'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Modelo
              </button>
              {tool === 'auto' && isVideoMode && autoTarget && (
                <button
                  type="button"
                  onClick={() => void runAutoTracker()}
                  disabled={autoTrackingBusy}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {autoTrackingBusy ? 'Rastreando...' : 'Rastrear'}
                </button>
              )}
              {perspQuad.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPerspQuad([])}
                  className="px-2 py-1.5 rounded-lg text-xs font-medium text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 whitespace-nowrap cursor-pointer"
                >
                  Quitar 4 pts
                </button>
              )}
              {(mediaKind === 'demo_strobe' || mediaKind === 'demo_video') && (
                <button
                  type="button"
                  onClick={autoCompleteDemoTrack}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {mediaKind === 'demo_video' ? 'Auto-rastrear' : 'Completar'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setRawPoints((prev) => prev.slice(0, -1))}
                disabled={rawPoints.length === 0}
                aria-label="Deshacer último punto"
                className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E] disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRawPoints([])}
                disabled={rawPoints.length === 0}
                aria-label="Limpiar puntos"
                className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#A1A1A6] hover:text-red-500 hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E] disabled:opacity-35 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Simulador vs. Laboratorio Theoretical RK4 Controls */}
          <AnimatePresence>
            {showModelOverlay && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="grid grid-cols-3 gap-4 px-4 py-2.5 rounded-xl bg-amber-500/8 border border-amber-500/25 text-xs"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#6E6E73] dark:text-[#A1A1A6]">v₀ teórico</span>
                    <span className="font-mono-tabular font-semibold">{modelV0.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={14}
                    step={0.1}
                    value={modelV0}
                    onChange={(e) => setModelV0(Number(e.target.value))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Ángulo θ</span>
                    <span className="font-mono-tabular font-semibold">{modelAngleDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={85}
                    step={1}
                    value={modelAngleDeg}
                    onChange={(e) => setModelAngleDeg(Number(e.target.value))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Arrastre k</span>
                    <span className="font-mono-tabular font-semibold">{modelDragK.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.25}
                    step={0.01}
                    value={modelDragK}
                    onChange={(e) => setModelDragK(Number(e.target.value))}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Interactive Tracking Canvas with 3x Precision Magnifier Loupe */}
          <div className="rounded-2xl overflow-hidden border border-[#E5E5EA] dark:border-[#2C2C2E] bg-[#0D0F14]">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onClick={handleCanvasClick}
              onPointerMove={(e) => {
                const pt = getCanvasCoords(e.clientX, e.clientY);
                if (pt) setHoverCursor(pt);
              }}
              onPointerLeave={() => setHoverCursor(null)}
              data-testid="tracker-canvas"
              className="w-full h-auto block cursor-crosshair touch-none"
            />
          </div>

          {/* Calibration, Tilted Axis, Uncertainty & Frame-Stepping Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-xs">
            <div className="flex flex-wrap items-center gap-3.5">
              <label className="flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6]">
                <span>Regla (m)</span>
                <input
                  type="number"
                  min={0.05}
                  max={50}
                  step={0.05}
                  value={realScaleMeters}
                  onChange={(e) => setRealScaleMeters(Math.max(0.01, Number(e.target.value) || 1))}
                  className="w-15 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6]">
                <span>Hz</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  step={0.5}
                  value={fps}
                  onChange={(e) => setFps(Math.max(1, Number(e.target.value) || 30))}
                  className="w-15 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6]">
                <span>Eje θ°</span>
                <input
                  type="number"
                  min={-90}
                  max={90}
                  step={1}
                  value={axisAngleDeg}
                  onChange={(e) => setAxisAngleDeg(Number(e.target.value) || 0)}
                  className="w-14 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6]">
                <span>σ px</span>
                <input
                  type="number"
                  min={0.2}
                  max={10}
                  step={0.2}
                  value={sigmaPx}
                  onChange={(e) => setSigmaPx(Math.max(0.2, Number(e.target.value) || 1.5))}
                  className="w-14 px-2 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
              </label>
            </div>

            {isVideoMode && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepVideoFrame(-1)}
                  aria-label="Fotograma anterior"
                  className="p-1.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleVideoPlay}
                  aria-label={videoPlaying ? 'Pausar video' : 'Reproducir video'}
                  className="p-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  {videoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => stepVideoFrame(1)}
                  aria-label="Siguiente fotograma"
                  className="p-1.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <span className="ml-1 font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                  {mediaKind === 'demo_video'
                    ? `f${demoFrame}/${DEMO_VIDEO_FRAMES - 1}`
                    : `${videoTime.toFixed(2)}s / ${videoDuration.toFixed(2)}s`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Kinematics Metrics, Multi-Model Fit, Charts & Export Deck */}
        <div className="xl:col-span-5 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                maxLength={100}
                aria-label="Título del análisis"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => void handleSaveCloud()}
                disabled={summary.points.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                Guardar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportPDF}
                disabled={summary.points.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                PDF
              </button>
              <button
                type="button"
                onClick={handleExportLaTeX}
                disabled={summary.points.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                LaTeX
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                disabled={summary.points.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => void handleShareExperiment()}
                disabled={summary.points.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer ml-auto"
              >
                {shareCopied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
                Compartir
              </button>
            </div>
          </div>

          {saveNotice && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">{saveNotice}</p>
          )}

          {/* Multi-Model Curve Fitting Selector */}
          <div className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Ajuste
              </span>
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E]">
                {(
                  [
                    ['quadratic', 'Cuad.'],
                    ['linear', 'Lineal'],
                    ['sinusoidal', 'Seno'],
                    ['exponential', 'Exp.'],
                  ] as const
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFitModel(m)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      fitModel === m
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-[#1D1D1F] dark:text-[#F5F5F7] overflow-x-auto py-0.5">
              <MathTex tex={summary.fit.valid ? summary.fit.equationLatex : '\\text{Registra 3+ puntos}'} />
            </div>
          </div>

          {/* Quantitative Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">v media</div>
              <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {summary.avgSpeed.toFixed(2)}
                <span className="text-[10px] font-normal text-[#6E6E73] ml-1">m/s</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">v máx</div>
              <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {summary.maxSpeed.toFixed(2)}
                <span className="text-[10px] font-normal text-[#6E6E73] ml-1">m/s</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                {summary.fit.primaryMetricLabel}
              </div>
              <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-[var(--accent)]">
                {summary.fit.valid
                  ? `${summary.fit.primaryMetricValue.toFixed(2)}±${summary.fit.primaryMetricUncertainty.toFixed(2)}`
                  : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">Ajuste R²</div>
              <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {summary.fit.valid ? summary.fit.rSquared.toFixed(4) : '—'}
              </div>
            </div>
          </div>

          {/* Interactive Charts with Error Bars & Residuals */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Gráfica con barras ±σ
              </span>
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1E]">
                {(
                  [
                    ['yx', 'y(x)'],
                    ['yt', 'y(t)'],
                    ['vt', '|v|(t)'],
                    ['residuals', 'Res.'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setChartMode(k)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono-tabular font-medium cursor-pointer transition-colors ${
                      chartMode === k
                        ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]'
                        : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <TrackerCharts points={summary.points} fit={summary.fit} mode={chartMode} />
          </div>

          {/* Scrollable Tabular Data Table with Uncertainty */}
          <div className="pt-2 border-t border-[#E5E5EA] dark:border-[#2C2C2E]">
            <div className="max-h-48 overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11px] font-mono-tabular">
                <thead>
                  <tr className="text-[#6E6E73] dark:text-[#A1A1A6] border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
                    <th className="py-1.5 pr-2 font-medium">#</th>
                    <th className="py-1.5 pr-2 font-medium">t (s)</th>
                    <th className="py-1.5 pr-2 font-medium">x (m)</th>
                    <th className="py-1.5 pr-2 font-medium">y ± σ (m)</th>
                    <th className="py-1.5 pr-2 font-medium">|v| ± σ</th>
                    <th className="py-1.5 font-medium">ay</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.points.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 text-center font-sans text-xs text-[#6E6E73] dark:text-[#A1A1A6]"
                      >
                        Haz clic sobre el objeto en el lienzo o usa Auto-rastreo.
                      </td>
                    </tr>
                  ) : (
                    summary.points.map((pt, idx) => (
                      <tr
                        key={pt.id}
                        className="border-b border-[#E5E5EA]/50 dark:border-[#2C2C2E]/50 text-[#1D1D1F] dark:text-[#F5F5F7]"
                      >
                        <td className="py-1.5 pr-2 text-[#6E6E73]">{idx + 1}</td>
                        <td className="py-1.5 pr-2">{pt.t.toFixed(3)}</td>
                        <td className="py-1.5 pr-2">{pt.x.toFixed(3)}</td>
                        <td className="py-1.5 pr-2">
                          {pt.y.toFixed(3)}±{pt.sigmaY.toFixed(3)}
                        </td>
                        <td className="py-1.5 pr-2">
                          {pt.speed !== null && pt.sigmaSpeed !== null
                            ? `${pt.speed.toFixed(2)}±${pt.sigmaSpeed.toFixed(2)}`
                            : '—'}
                        </td>
                        <td className="py-1.5">
                          {pt.ay !== null ? pt.ay.toFixed(2) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
