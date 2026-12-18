import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { SimulatorId } from '../../physics/curriculum';
import {
  computeLorentzMetrics,
  computeOpticsMetrics,
  computeOrbitMetrics,
  computePendulumEnergies,
  computeProjectileMetrics,
  computeThermoMetrics,
  computeWaveHeight,
  createInitialLorentzState,
  createInitialOrbitState,
  generateProjectileTrajectory,
  LorentzParams,
  LorentzState,
  OpticsParams,
  OrbitParams,
  OrbitState,
  PendulumParams,
  PendulumState,
  ProjectileParams,
  sampleDragTrajectoryAt,
  sampleProjectileAt,
  sampleThermoPVCurve,
  simulateProjectileWithDrag,
  stepLorentzRK4,
  stepOrbitRK4,
  stepPendulumRK4,
  ThermoParams,
  WaveParams,
} from '../../physics/kinematics';
import {
  formatEnergy,
  formatLength,
  formatSpeed,
  UnitSystem,
} from '../../physics/units';
import type { ScopeData } from './LiveOscilloscope';
import {
  buildLorentzChamber,
  buildOpticalBench,
  buildPendulumApparatus,
  buildProjectileLauncher,
  buildSatelliteCraft,
  buildThermoChamber,
  buildWaveSurface,
  createContactShadowTexture,
  createLabGridTexture,
  detectSoftwareWebGL,
  disposeObject3D,
} from './threeUtils';

export type CameraPreset = 'perspective' | 'side' | 'top';

export interface LiveTelemetry {
  primaryLabel: string;
  items: { label: string; value: string; unit: string }[];
}

interface PhysicsViewport3DProps {
  simType: SimulatorId;
  isDark: boolean;
  accentHex: number;
  accentCss: string;
  playing: boolean;
  resetSignal: number;
  cameraPreset: CameraPreset;
  cameraSignal: number;
  unitSystem: UnitSystem;
  projectileParams: ProjectileParams;
  pendulumParams: PendulumParams;
  orbitParams: OrbitParams;
  lorentzParams: LorentzParams;
  waveParams: WaveParams;
  thermoParams: ThermoParams;
  opticsParams: OpticsParams;
  onTelemetry: (data: LiveTelemetry) => void;
  onScopeData?: (data: ScopeData) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _velDir = new THREE.Vector3();
const _accDir = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _gasDummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function getCameraGoal(
  simType: SimulatorId,
  preset: CameraPreset,
  aspect: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
) {
  if (simType === 'projectile') {
    if (preset === 'side') {
      outPos.set(16.5, 8.2, 40);
      outLook.set(16.5, 4.6, 0);
    } else if (preset === 'top') {
      outPos.set(16.5, 42, 6);
      outLook.set(16.5, 0, 0);
    } else {
      outPos.set(22, 14.5, 36);
      outLook.set(15.5, 4.4, 0);
    }
  } else if (simType === 'pendulum') {
    if (preset === 'side') {
      outPos.set(0, 3.2, 10.5);
      outLook.set(0, 2.8, 0);
    } else if (preset === 'top') {
      outPos.set(0, 12.5, 3.2);
      outLook.set(0, 2.6, 0);
    } else {
      outPos.set(6.8, 4.8, 8.8);
      outLook.set(0, 2.8, 0);
    }
  } else if (simType === 'orbit') {
    if (preset === 'side') {
      outPos.set(0, 2.5, 24);
      outLook.set(0, 0, 0);
    } else if (preset === 'top') {
      outPos.set(0, 26, 0.5);
      outLook.set(0, 0, 0);
    } else {
      outPos.set(16, 13, 18);
      outLook.set(0, 0, 0);
    }
  } else if (simType === 'lorentz') {
    if (preset === 'side') {
      outPos.set(0, 4.2, 15.5);
      outLook.set(0, 3.6, 0);
    } else if (preset === 'top') {
      outPos.set(0, 18, 1.4);
      outLook.set(0, 3.4, 0);
    } else {
      outPos.set(11.5, 8.6, 13.5);
      outLook.set(0, 3.6, 0);
    }
  } else if (simType === 'waves') {
    if (preset === 'side') {
      outPos.set(0, 5.2, 18.5);
      outLook.set(0, 1.8, 0);
    } else if (preset === 'top') {
      outPos.set(0, 22, 1.5);
      outLook.set(0, 1.5, 0);
    } else {
      outPos.set(13.5, 11.2, 14.5);
      outLook.set(0, 1.5, 0);
    }
  } else if (simType === 'thermo') {
    if (preset === 'side') {
      outPos.set(0, 4.6, 13.5);
      outLook.set(0, 4.0, 0);
    } else if (preset === 'top') {
      outPos.set(0, 17, 2.2);
      outLook.set(0, 3.8, 0);
    } else {
      outPos.set(9.2, 6.8, 11.5);
      outLook.set(0, 3.8, 0);
    }
  } else {
    // optics
    if (preset === 'side') {
      outPos.set(0, 3.6, 20.5);
      outLook.set(0, 3.2, 0);
    } else if (preset === 'top') {
      outPos.set(0, 24, 1.8);
      outLook.set(0, 3.0, 0);
    } else {
      outPos.set(6.5, 8.2, 20.5);
      outLook.set(0, 3.2, 0);
    }
  }

  // Pull camera gracefully further back on portrait/mobile screens so apparatus stays fully framed
  if (aspect < 1) {
    const pullFactor = Math.min(1.82, 1.02 / Math.max(0.56, aspect));
    outPos.sub(outLook).multiplyScalar(pullFactor).add(outLook);
  }
}

export const PhysicsViewport3D: React.FC<PhysicsViewport3DProps> = ({
  simType,
  isDark,
  accentHex,
  accentCss,
  playing,
  resetSignal,
  cameraPreset,
  cameraSignal,
  unitSystem,
  projectileParams,
  pendulumParams,
  orbitParams,
  lorentzParams,
  waveParams,
  thermoParams,
  opticsParams,
  onTelemetry,
  onScopeData,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    simType,
    isDark,
    accentHex,
    accentCss,
    playing,
    unitSystem,
    projectileParams,
    pendulumParams,
    orbitParams,
    lorentzParams,
    waveParams,
    thermoParams,
    opticsParams,
    onTelemetry,
    onScopeData,
  });
  stateRef.current = {
    simType,
    isDark,
    accentHex,
    accentCss,
    playing,
    unitSystem,
    projectileParams,
    pendulumParams,
    orbitParams,
    lorentzParams,
    waveParams,
    thermoParams,
    opticsParams,
    onTelemetry,
    onScopeData,
  };

  const controlSignalRef = useRef({
    resetSignal,
    cameraPreset,
    cameraSignal,
    lastHandledReset: -1,
    lastHandledCamera: -1,
    lastSimType: simType,
    lastIsDark: isDark,
    lastAccentHex: accentHex,
  });
  controlSignalRef.current.resetSignal = resetSignal;
  controlSignalRef.current.cameraPreset = cameraPreset;
  controlSignalRef.current.cameraSignal = cameraSignal;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(300, mount.clientWidth);
    const height = Math.max(260, mount.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);
    getCameraGoal(stateRef.current.simType, 'perspective', width / height, _camTargetPos, _camTargetLook);
    camera.position.copy(_camTargetPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_camTargetLook);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxDistance = 85;
    controls.minDistance = 4;
    controls.maxPolarAngle = Math.PI * 0.495;

    let cameraTransitionActive = false;
    controls.addEventListener('start', () => {
      cameraTransitionActive = false;
    });

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4252, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.1);
    keyLight.position.set(16, 26, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
    rimLight.position.set(-18, 12, -14);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let gridTex = createLabGridTexture(stateRef.current.isDark, maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gridTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });

    // =========================================================================
    // SUB-SCENE 1: PROJECTILE LAUNCHER (IDEAL + AERODYNAMIC DRAG COMPARISON)
    // =========================================================================
    const projectileGroup = new THREE.Group();
    scene.add(projectileGroup);

    const launcher = buildProjectileLauncher();
    projectileGroup.add(launcher.root);

    const launcherShadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), contactShadowMat);
    launcherShadow.rotation.x = -Math.PI / 2;
    launcherShadow.position.set(0, 0.02, 0);
    projectileGroup.add(launcherShadow);

    const projBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 20),
      new THREE.MeshStandardMaterial({
        color: 0x0071e3,
        roughness: 0.2,
        metalness: 0.65,
      })
    );
    projBall.castShadow = true;
    projectileGroup.add(projBall);

    const projShadow = new THREE.Mesh(new THREE.CircleGeometry(0.65, 20), contactShadowMat);
    projShadow.rotation.x = -Math.PI / 2;
    projShadow.position.y = 0.025;
    projectileGroup.add(projShadow);

    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.95, 32),
      new THREE.MeshBasicMaterial({
        color: 0x0071e3,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.03;
    projectileGroup.add(targetRing);

    const idealGhostRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 28),
      new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.48,
      })
    );
    idealGhostRing.rotation.x = -Math.PI / 2;
    idealGhostRing.position.y = 0.028;
    idealGhostRing.visible = false;
    projectileGroup.add(idealGhostRing);

    const MAX_TRAIL_PTS = 80;
    const projArcPositions = new Float32Array(MAX_TRAIL_PTS * 3);
    const projArcGeo = new THREE.BufferGeometry();
    projArcGeo.setAttribute('position', new THREE.BufferAttribute(projArcPositions, 3));
    const projArcLine = new THREE.Line(
      projArcGeo,
      new THREE.LineBasicMaterial({ color: 0x0071e3, transparent: true, opacity: 0.9 })
    );
    projArcLine.frustumCulled = false;
    projectileGroup.add(projArcLine);

    // Ideal vacuum comparison arc (shown whenever dragCoeff > 0)
    const idealArcPositions = new Float32Array(MAX_TRAIL_PTS * 3);
    const idealArcGeo = new THREE.BufferGeometry();
    idealArcGeo.setAttribute('position', new THREE.BufferAttribute(idealArcPositions, 3));
    const idealArcLine = new THREE.Line(
      idealArcGeo,
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 })
    );
    idealArcLine.frustumCulled = false;
    idealArcLine.visible = false;
    projectileGroup.add(idealArcLine);

    const projVelArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      2.5,
      0x10b981,
      0.55,
      0.32
    );
    projectileGroup.add(projVelArrow);

    // =========================================================================
    // SUB-SCENE 2: PENDULUM APPARATUS
    // =========================================================================
    const pendulumGroup = new THREE.Group();
    scene.add(pendulumGroup);

    const pendulum = buildPendulumApparatus();
    pendulumGroup.add(pendulum.root);

    const pendBaseShadow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), contactShadowMat);
    pendBaseShadow.rotation.x = -Math.PI / 2;
    pendBaseShadow.position.set(0, 0.02, 0);
    pendulumGroup.add(pendBaseShadow);

    const bobShadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), contactShadowMat);
    bobShadow.rotation.x = -Math.PI / 2;
    bobShadow.position.set(0, 0.028, 0);
    pendulumGroup.add(bobShadow);

    const PEND_TRAIL_PTS = 70;
    const pendTrailPos = new Float32Array(PEND_TRAIL_PTS * 3);
    const pendTrailGeo = new THREE.BufferGeometry();
    pendTrailGeo.setAttribute('position', new THREE.BufferAttribute(pendTrailPos, 3));
    const pendTrailLine = new THREE.Line(
      pendTrailGeo,
      new THREE.LineBasicMaterial({ color: 0xd9a74a, transparent: true, opacity: 0.78 })
    );
    pendTrailLine.frustumCulled = false;
    pendulumGroup.add(pendTrailLine);

    // =========================================================================
    // SUB-SCENE 3: 3D GRAVITATIONAL ORBIT
    // =========================================================================
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const centralStar = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    orbitGroup.add(centralStar);

    const starHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    orbitGroup.add(starHalo);

    const orbitRefRing = new THREE.Mesh(
      new THREE.RingGeometry(9.92, 10.08, 72),
      new THREE.MeshBasicMaterial({
        color: 0x64748b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.32,
      })
    );
    orbitRefRing.rotation.x = -Math.PI / 2;
    orbitGroup.add(orbitRefRing);

    const satellite = buildSatelliteCraft();
    orbitGroup.add(satellite);

    const ORBIT_TRAIL_PTS = 240;
    const orbitTrailPos = new Float32Array(ORBIT_TRAIL_PTS * 3);
    const orbitTrailGeo = new THREE.BufferGeometry();
    orbitTrailGeo.setAttribute('position', new THREE.BufferAttribute(orbitTrailPos, 3));
    const orbitTrailLine = new THREE.Line(
      orbitTrailGeo,
      new THREE.LineBasicMaterial({ color: 0x2997ff, transparent: true, opacity: 0.9 })
    );
    orbitTrailLine.frustumCulled = false;
    orbitGroup.add(orbitTrailLine);

    const orbitVelArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(),
      2.6,
      0x2997ff,
      0.5,
      0.28
    );
    orbitGroup.add(orbitVelArrow);

    const orbitAccArrow = new THREE.ArrowHelper(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(),
      2.2,
      0xf59e0b,
      0.45,
      0.26
    );
    orbitGroup.add(orbitAccArrow);

    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 42 + (i % 20) * 1.4;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starFieldGeo = new THREE.BufferGeometry();
    starFieldGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starField = new THREE.Points(
      starFieldGeo,
      new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.22, transparent: true, opacity: 0.7 })
    );
    orbitGroup.add(starField);

    // =========================================================================
    // SUB-SCENE 4: LORENTZ FORCE (HELMHOLTZ E/B CHAMBER)
    // =========================================================================
    const lorentzGroup = new THREE.Group();
    scene.add(lorentzGroup);

    const chamber = buildLorentzChamber();
    lorentzGroup.add(chamber.root);

    const chamberShadow = new THREE.Mesh(new THREE.CircleGeometry(6.4, 32), contactShadowMat);
    chamberShadow.rotation.x = -Math.PI / 2;
    chamberShadow.position.set(0, 0.02, 0);
    lorentzGroup.add(chamberShadow);

    const chargeBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 22, 18),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    lorentzGroup.add(chargeBall);

    const LORENTZ_TRAIL_PTS = 240;
    const lorentzTrailPos = new Float32Array(LORENTZ_TRAIL_PTS * 3);
    const lorentzTrailGeo = new THREE.BufferGeometry();
    lorentzTrailGeo.setAttribute('position', new THREE.BufferAttribute(lorentzTrailPos, 3));
    const lorentzTrailLine = new THREE.Line(
      lorentzTrailGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
    );
    lorentzTrailLine.frustumCulled = false;
    lorentzGroup.add(lorentzTrailLine);

    const lorentzVelArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      2.0,
      0x10b981,
      0.42,
      0.24
    );
    lorentzGroup.add(lorentzVelArrow);

    const lorentzForceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(),
      1.8,
      0xf59e0b,
      0.4,
      0.24
    );
    lorentzGroup.add(lorentzForceArrow);

    // =========================================================================
    // SUB-SCENE 5: 3D STANDING WAVES & TWIN-SOURCE INTERFERENCE
    // =========================================================================
    const wavesGroup = new THREE.Group();
    scene.add(wavesGroup);

    const waveTank = buildWaveSurface();
    wavesGroup.add(waveTank.root);

    const waveShadow = new THREE.Mesh(new THREE.CircleGeometry(9.6, 32), contactShadowMat);
    waveShadow.rotation.x = -Math.PI / 2;
    waveShadow.position.set(0, 0.02, 0);
    wavesGroup.add(waveShadow);

    // =========================================================================
    // SUB-SCENE 6: 3D THERMODYNAMICS (PISTON-CYLINDER & KINETIC GAS)
    // =========================================================================
    const thermoGroup = new THREE.Group();
    scene.add(thermoGroup);

    const thermoChamber = buildThermoChamber();
    thermoGroup.add(thermoChamber.root);

    const thermoShadow = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), contactShadowMat);
    thermoShadow.rotation.x = -Math.PI / 2;
    thermoShadow.position.set(0, 0.02, 0);
    thermoGroup.add(thermoShadow);

    interface GasParticle {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
    }
    const gasParticles: GasParticle[] = [];
    const initGasParticles = () => {
      gasParticles.length = 0;
      const rMax = thermoChamber.chamberRadius - 0.35;
      for (let i = 0; i < thermoChamber.particleCount; i++) {
        // Deterministic golden-ratio spiral initial positions & unit velocity directions
        const frac = (i + 0.5) / thermoChamber.particleCount;
        const r = rMax * Math.sqrt((i * 0.6180339) % 1);
        const ang = i * 2.39996;
        const theta = Math.acos(1 - 2 * frac);
        const phi = i * 1.91;
        gasParticles.push({
          x: r * Math.cos(ang),
          y: thermoChamber.chamberBaseY + 0.3 + frac * 2.6,
          z: r * Math.sin(ang),
          vx: Math.sin(theta) * Math.cos(phi),
          vy: Math.cos(theta),
          vz: Math.sin(theta) * Math.sin(phi),
        });
      }
    };
    initGasParticles();

    // =========================================================================
    // SUB-SCENE 7: 3D GEOMETRIC OPTICS (THIN LENS BENCH & PRINCIPAL RAYS)
    // =========================================================================
    const opticsGroup = new THREE.Group();
    scene.add(opticsGroup);

    const opticalBench = buildOpticalBench();
    opticsGroup.add(opticalBench.root);

    const opticsShadow = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.6), contactShadowMat);
    opticsShadow.rotation.x = -Math.PI / 2;
    opticsShadow.position.set(0, 0.02, 0);
    opticsGroup.add(opticsShadow);

    // =========================================================================
    // SIMULATION RUNTIME STATE & SCOPE BUFFERS
    // =========================================================================
    let projTime = 0;
    let pendState: PendulumState = {
      theta: (stateRef.current.pendulumParams.initialAngleDeg * Math.PI) / 180,
      omega: 0,
      t: 0,
    };
    const pendHistory: THREE.Vector3[] = [];
    const pendScopeK: { x: number; y: number }[] = [];
    const pendScopeU: { x: number; y: number }[] = [];

    let orbitState: OrbitState = createInitialOrbitState(stateRef.current.orbitParams);
    const orbitHistory: THREE.Vector3[] = [];
    const orbitScopeR: { x: number; y: number }[] = [];
    const orbitScopeV: { x: number; y: number }[] = [];

    let lorentzState: LorentzState = createInitialLorentzState(stateRef.current.lorentzParams);
    const lorentzHistory: THREE.Vector3[] = [];
    const lorentzScopeVx: { x: number; y: number }[] = [];
    const lorentzScopeVz: { x: number; y: number }[] = [];

    let waveTime = 0;

    // Cache drag simulation for current projectile parameters
    let cachedDragKey = '';
    let cachedDragSim = simulateProjectileWithDrag(stateRef.current.projectileParams);

    const resetSimulations = () => {
      projTime = 0;
      cachedDragKey = '';
      pendState = {
        theta: (stateRef.current.pendulumParams.initialAngleDeg * Math.PI) / 180,
        omega: 0,
        t: 0,
      };
      pendHistory.length = 0;
      pendScopeK.length = 0;
      pendScopeU.length = 0;

      orbitState = createInitialOrbitState(stateRef.current.orbitParams);
      orbitHistory.length = 0;
      orbitScopeR.length = 0;
      orbitScopeV.length = 0;

      lorentzState = createInitialLorentzState(stateRef.current.lorentzParams);
      lorentzHistory.length = 0;
      lorentzScopeVx.length = 0;
      lorentzScopeVz.length = 0;

      waveTime = 0;
    };

    const applyAccentColors = () => {
      const hex = stateRef.current.accentHex;
      (projBall.material as THREE.MeshStandardMaterial).color.setHex(hex);
      (targetRing.material as THREE.MeshBasicMaterial).color.setHex(hex);
      (projArcLine.material as THREE.LineBasicMaterial).color.setHex(hex);
      (orbitTrailLine.material as THREE.LineBasicMaterial).color.setHex(hex);
      (lorentzTrailLine.material as THREE.LineBasicMaterial).color.setHex(hex);
    };

    const applyThemeAndVisibility = () => {
      const { simType: activeSim, isDark: dark } = stateRef.current;
      const isOrbit = activeSim === 'orbit';
      const bgHex = isOrbit ? 0x070910 : dark ? 0x0b0d12 : 0xedf1f6;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, isOrbit ? 0.007 : 0.0065);
      floorMesh.visible = !isOrbit;
      projectileGroup.visible = activeSim === 'projectile';
      pendulumGroup.visible = activeSim === 'pendulum';
      orbitGroup.visible = activeSim === 'orbit';
      lorentzGroup.visible = activeSim === 'lorentz';
      wavesGroup.visible = activeSim === 'waves';
      thermoGroup.visible = activeSim === 'thermo';
      opticsGroup.visible = activeSim === 'optics';

      applyAccentColors();

      if (controlSignalRef.current.lastIsDark !== dark) {
        controlSignalRef.current.lastIsDark = dark;
        const nextGrid = createLabGridTexture(dark, maxAniso);
        floorMat.map = nextGrid;
        floorMat.needsUpdate = true;
        gridTex.dispose();
        gridTex = nextGrid;
      }
    };

    applyThemeAndVisibility();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(260, Math.floor(entry.contentRect.width));
      const h = Math.max(220, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(mount);

    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let lastTelemetryPush = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const updateScene = (dt: number, now: number) => {
      const {
        simType: activeSim,
        playing: isPlaying,
        unitSystem: units,
        accentHex: currentAccentHex,
        accentCss: currentAccentCss,
        projectileParams: pParams,
        pendulumParams: pendParams,
        orbitParams: oParams,
        lorentzParams: lParams,
        waveParams: wParams,
        thermoParams: tParams,
        opticsParams: optParams,
      } = stateRef.current;

      if (controlSignalRef.current.lastSimType !== activeSim) {
        controlSignalRef.current.lastSimType = activeSim;
        lastTelemetryPush = 0;
        applyThemeAndVisibility();
        resetSimulations();
        getCameraGoal(activeSim, 'perspective', camera.aspect, _camTargetPos, _camTargetLook);
        camera.position.copy(_camTargetPos);
        controls.target.copy(_camTargetLook);
        cameraTransitionActive = false;
      } else if (controlSignalRef.current.lastIsDark !== stateRef.current.isDark) {
        applyThemeAndVisibility();
      } else if (controlSignalRef.current.lastAccentHex !== currentAccentHex) {
        controlSignalRef.current.lastAccentHex = currentAccentHex;
        applyAccentColors();
      }

      if (controlSignalRef.current.lastHandledReset !== controlSignalRef.current.resetSignal) {
        controlSignalRef.current.lastHandledReset = controlSignalRef.current.resetSignal;
        resetSimulations();
        initGasParticles();
      }

      if (controlSignalRef.current.lastHandledCamera !== controlSignalRef.current.cameraSignal) {
        controlSignalRef.current.lastHandledCamera = controlSignalRef.current.cameraSignal;
        getCameraGoal(
          activeSim,
          controlSignalRef.current.cameraPreset,
          camera.aspect,
          _camTargetPos,
          _camTargetLook
        );
        cameraTransitionActive = true;
      }

      if (cameraTransitionActive) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(_camTargetPos, alpha);
        controls.target.lerp(_camTargetLook, alpha);
        if (
          camera.position.distanceTo(_camTargetPos) < 0.08 &&
          controls.target.distanceTo(_camTargetLook) < 0.08
        ) {
          camera.position.copy(_camTargetPos);
          controls.target.copy(_camTargetLook);
          cameraTransitionActive = false;
        }
      }
      controls.update();

      // --- 1. PROJECTILE ---
      if (activeSim === 'projectile') {
        const scale = 0.65;
        const hasDrag = (pParams.dragCoeff ?? 0) > 1e-5;
        const dragKey = `${pParams.v0}_${pParams.angleDeg}_${pParams.gravity}_${pParams.initialHeight}_${pParams.dragCoeff ?? 0}`;
        if (dragKey !== cachedDragKey) {
          cachedDragKey = dragKey;
          cachedDragSim = simulateProjectileWithDrag(pParams);
        }

        const idealMetrics = computeProjectileMetrics(pParams);
        const activeFlightTime = hasDrag ? cachedDragSim.flightTime : idealMetrics.flightTime;
        const activeRange = hasDrag ? cachedDragSim.range : idealMetrics.range;
        const activeMaxH = hasDrag ? cachedDragSim.maxHeight : idealMetrics.maxHeight;

        if (isPlaying) {
          projTime += dt;
          if (projTime > activeFlightTime + 0.65) {
            projTime = 0;
          }
        }
        const tClamped = Math.min(projTime, activeFlightTime);
        const sample = hasDrag
          ? sampleDragTrajectoryAt(cachedDragSim.samples, tClamped)
          : sampleProjectileAt(pParams, tClamped);

        const elevY = pParams.initialHeight * scale;
        launcher.elevatorGroup.position.y = Math.max(0.22, elevY);
        launcher.barrelPivot.rotation.z = (pParams.angleDeg * Math.PI) / 180;
        launcher.barrelPivot.updateMatrixWorld(true);
        _muzzleWorld.copy(launcher.muzzleTipLocal).applyMatrix4(launcher.barrelPivot.matrixWorld);

        const idealPts = generateProjectileTrajectory(pParams, MAX_TRAIL_PTS - 1);
        for (let i = 0; i < MAX_TRAIL_PTS; i++) {
          const pt = hasDrag
            ? sampleDragTrajectoryAt(cachedDragSim.samples, (activeFlightTime * i) / (MAX_TRAIL_PTS - 1))
            : idealPts[i];
          projArcPositions[i * 3] = pt.x * scale;
          projArcPositions[i * 3 + 1] = Math.max(0.06, pt.y * scale + 0.72);
          projArcPositions[i * 3 + 2] = 0;

          const ipt = idealPts[i];
          idealArcPositions[i * 3] = ipt.x * scale;
          idealArcPositions[i * 3 + 1] = Math.max(0.06, ipt.y * scale + 0.72);
          idealArcPositions[i * 3 + 2] = -0.04;
        }
        projArcGeo.attributes.position.needsUpdate = true;
        idealArcGeo.attributes.position.needsUpdate = true;
        idealArcLine.visible = hasDrag;
        idealGhostRing.visible = hasDrag;
        idealGhostRing.position.set(idealMetrics.range * scale, 0.028, 0);

        const bx = sample.x * scale;
        const by = Math.max(0.42, sample.y * scale + 0.72);
        projBall.position.set(bx, by, 0);
        projShadow.position.set(bx, 0.025, 0);
        const shadowScale = Math.max(0.4, 1 - sample.y * 0.03);
        projShadow.scale.set(shadowScale, shadowScale, 1);
        targetRing.position.set(activeRange * scale, 0.03, 0);

        if (sample.speed > 0.2) {
          _velDir.set(sample.vx, sample.vy, 0).normalize();
          projVelArrow.visible = true;
          projVelArrow.position.set(bx, by, 0);
          projVelArrow.setDirection(_velDir);
          projVelArrow.setLength(Math.min(5.5, 0.9 + sample.speed * 0.14), 0.52, 0.3);
        } else {
          projVelArrow.visible = false;
        }

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          const xF = formatLength(sample.x, units, 1);
          const yF = formatLength(sample.y, units, 1);
          const vF = formatSpeed(sample.speed, units, 1);
          const rF = formatLength(activeRange, units, 1);
          const hF = formatLength(activeMaxH, units, 1);
          stateRef.current.onTelemetry({
            primaryLabel: 'Tiro Parabólico 3D',
            items: [
              { label: 't', value: sample.t.toFixed(2), unit: 's' },
              { label: 'x', value: xF.value, unit: xF.unit },
              { label: 'y', value: yF.value, unit: yF.unit },
              { label: '|v|', value: vF.value, unit: vF.unit },
              { label: 'Alcance', value: rF.value, unit: rF.unit },
              { label: 'h máx', value: hF.value, unit: hF.unit },
            ],
          });

          if (stateRef.current.onScopeData) {
            const stride = Math.max(1, Math.floor(idealPts.length / 26));
            const realCurve = [];
            const idealCurve = [];
            for (let i = 0; i < idealPts.length; i += stride) {
              const tI = (activeFlightTime * i) / (idealPts.length - 1);
              const rPt = hasDrag
                ? sampleDragTrajectoryAt(cachedDragSim.samples, tI)
                : idealPts[i];
              realCurve.push({ x: rPt.x, y: rPt.y });
              idealCurve.push({ x: idealPts[i].x, y: idealPts[i].y });
            }
            const series = hasDrag
              ? [
                  { label: 'Arrastre', color: currentAccentCss, points: realCurve },
                  { label: 'Vacío', color: '#94A3B8', points: idealCurve, dashed: true },
                ]
              : [{ label: 'y(x)', color: currentAccentCss, points: realCurve }];
            stateRef.current.onScopeData({
              title: 'Perfil de Trayectoria',
              xLabel: 'x (m)',
              yLabel: 'y (m)',
              series,
            });
          }
        }

      // --- 2. PENDULUM ---
      } else if (activeSim === 'pendulum') {
        if (isPlaying) {
          const subSteps = 4;
          const subDt = dt / subSteps;
          for (let s = 0; s < subSteps; s++) {
            pendState = stepPendulumRK4(pendState, pendParams, subDt);
          }
        }
        const visualLen = THREE.MathUtils.clamp(pendParams.length * 1.45, 1.4, 4.35);
        pendulum.rodMesh.scale.set(1, visualLen, 1);
        pendulum.bobGroup.position.set(0, -visualLen, 0);
        pendulum.armPivot.rotation.z = pendState.theta;

        const bobX = Math.sin(pendState.theta) * visualLen;
        const bobY = pendulum.pivotY - Math.cos(pendState.theta) * visualLen;
        bobShadow.position.set(bobX, 0.028, 0);

        if (isPlaying || pendHistory.length === 0) {
          pendHistory.push(new THREE.Vector3(bobX, bobY, 0));
          if (pendHistory.length > PEND_TRAIL_PTS) pendHistory.shift();
          for (let i = 0; i < PEND_TRAIL_PTS; i++) {
            const src = pendHistory[Math.min(i, pendHistory.length - 1)];
            pendTrailPos[i * 3] = src.x;
            pendTrailPos[i * 3 + 1] = src.y;
            pendTrailPos[i * 3 + 2] = src.z;
          }
          pendTrailGeo.attributes.position.needsUpdate = true;
          pendTrailGeo.setDrawRange(0, pendHistory.length);
        }

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          const energies = computePendulumEnergies(pendState, pendParams);
          const kF = formatEnergy(energies.kinetic, units, 2);
          const uF = formatEnergy(energies.potential, units, 2);
          const eF = formatEnergy(energies.total, units, 2);

          pendScopeK.push({ x: pendState.t, y: energies.kinetic });
          pendScopeU.push({ x: pendState.t, y: energies.potential });
          if (pendScopeK.length > 55) {
            pendScopeK.shift();
            pendScopeU.shift();
          }

          stateRef.current.onTelemetry({
            primaryLabel: 'Péndulo y Energía Mecánica',
            items: [
              { label: 'θ', value: ((pendState.theta * 180) / Math.PI).toFixed(1), unit: '°' },
              { label: 'ω', value: pendState.omega.toFixed(2), unit: 'rad/s' },
              { label: 'K', value: kF.value, unit: kF.unit },
              { label: 'U', value: uF.value, unit: uF.unit },
              { label: 'E total', value: eF.value, unit: eF.unit },
              { label: 'T₀', value: energies.periodApprox.toFixed(2), unit: 's' },
            ],
          });

          stateRef.current.onScopeData?.({
            title: 'Intercambio Energético',
            xLabel: 't (s)',
            yLabel: 'Energía (J)',
            series: [
              { label: 'K', color: '#10B981', points: [...pendScopeK] },
              { label: 'U', color: '#F59E0B', points: [...pendScopeU] },
            ],
          });
        }

      // --- 3. GRAVITATIONAL ORBIT ---
      } else if (activeSim === 'orbit') {
        centralStar.rotation.y += dt * 0.25;
        if (isPlaying) {
          const subSteps = 4;
          const subDt = (dt * 0.85) / subSteps;
          for (let s = 0; s < subSteps; s++) {
            orbitState = stepOrbitRK4(orbitState, oParams.mu, subDt);
          }
          if (Math.hypot(orbitState.x, orbitState.y, orbitState.z) > 48) {
            orbitState = createInitialOrbitState(oParams);
            orbitHistory.length = 0;
            orbitScopeR.length = 0;
            orbitScopeV.length = 0;
          }
        }

        orbitRefRing.scale.setScalar(oParams.initialRadius / 10);
        satellite.position.set(orbitState.x, orbitState.y, orbitState.z);
        satellite.lookAt(0, 0, 0);

        if (isPlaying || orbitHistory.length === 0) {
          orbitHistory.push(new THREE.Vector3(orbitState.x, orbitState.y, orbitState.z));
          if (orbitHistory.length > ORBIT_TRAIL_PTS) orbitHistory.shift();
          for (let i = 0; i < ORBIT_TRAIL_PTS; i++) {
            const src = orbitHistory[Math.min(i, orbitHistory.length - 1)];
            orbitTrailPos[i * 3] = src.x;
            orbitTrailPos[i * 3 + 1] = src.y;
            orbitTrailPos[i * 3 + 2] = src.z;
          }
          orbitTrailGeo.attributes.position.needsUpdate = true;
          orbitTrailGeo.setDrawRange(0, orbitHistory.length);
        }

        const speed = Math.hypot(orbitState.vx, orbitState.vy, orbitState.vz);
        if (speed > 0.05) {
          _velDir.set(orbitState.vx, orbitState.vy, orbitState.vz).normalize();
          orbitVelArrow.position.set(orbitState.x, orbitState.y, orbitState.z);
          orbitVelArrow.setDirection(_velDir);
          orbitVelArrow.setLength(Math.min(4.8, 1.0 + speed * 0.35), 0.48, 0.26);
        }

        _accDir.set(-orbitState.x, -orbitState.y, -orbitState.z).normalize();
        orbitAccArrow.position.set(orbitState.x, orbitState.y, orbitState.z);
        orbitAccArrow.setDirection(_accDir);
        orbitAccArrow.setLength(2.2, 0.42, 0.24);

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          const m = computeOrbitMetrics(orbitState, oParams.mu);
          orbitScopeR.push({ x: orbitState.t, y: m.radius });
          orbitScopeV.push({ x: orbitState.t, y: m.speed });
          if (orbitScopeR.length > 55) {
            orbitScopeR.shift();
            orbitScopeV.shift();
          }

          stateRef.current.onTelemetry({
            primaryLabel: 'Órbita Gravitacional 3D',
            items: [
              { label: 'r', value: m.radius.toFixed(2), unit: 'u' },
              { label: 'v', value: m.speed.toFixed(2), unit: 'u/s' },
              { label: 'v_c', value: m.circularSpeed.toFixed(2), unit: 'u/s' },
              { label: 'e', value: m.eccentricity.toFixed(3), unit: '' },
              { label: 'ε', value: m.specificEnergy.toFixed(1), unit: 'J/kg' },
              { label: 'Órbita', value: m.regime, unit: '' },
            ],
          });

          stateRef.current.onScopeData?.({
            title: 'Radio y Rapidez Orbital',
            xLabel: 't (s)',
            yLabel: 'r / v',
            series: [
              { label: 'r(t)', color: '#2997FF', points: [...orbitScopeR] },
              { label: 'v(t)', color: '#F59E0B', points: [...orbitScopeV] },
            ],
          });
        }

      // --- 4. LORENTZ E/B CHAMBER ---
      } else if (activeSim === 'lorentz') {
        const hasE = Math.abs(lParams.electricFieldE) > 0.05;
        chamber.leftPlate.visible = hasE;
        chamber.rightPlate.visible = hasE;

        if (isPlaying) {
          const subSteps = 6;
          const subDt = (dt * 0.7) / subSteps;
          for (let s = 0; s < subSteps; s++) {
            lorentzState = stepLorentzRK4(lorentzState, lParams, subDt);
          }
          // Loop particle smoothly if it exits the Helmholtz chamber
          if (
            lorentzState.y > 7.4 ||
            Math.hypot(lorentzState.x, lorentzState.z) > 6.5 ||
            lorentzState.t > 14
          ) {
            lorentzState = createInitialLorentzState(lParams);
            lorentzHistory.length = 0;
            lorentzScopeVx.length = 0;
            lorentzScopeVz.length = 0;
          }
        }

        const px = lorentzState.x * 0.72;
        const py = 0.8 + lorentzState.y * 0.75;
        const pz = lorentzState.z * 0.72;
        chargeBall.position.set(px, py, pz);

        if (isPlaying || lorentzHistory.length === 0) {
          lorentzHistory.push(new THREE.Vector3(px, py, pz));
          if (lorentzHistory.length > LORENTZ_TRAIL_PTS) lorentzHistory.shift();
          for (let i = 0; i < LORENTZ_TRAIL_PTS; i++) {
            const src = lorentzHistory[Math.min(i, lorentzHistory.length - 1)];
            lorentzTrailPos[i * 3] = src.x;
            lorentzTrailPos[i * 3 + 1] = src.y;
            lorentzTrailPos[i * 3 + 2] = src.z;
          }
          lorentzTrailGeo.attributes.position.needsUpdate = true;
          lorentzTrailGeo.setDrawRange(0, lorentzHistory.length);
        }

        const vMag = Math.hypot(lorentzState.vx, lorentzState.vy, lorentzState.vz);
        if (vMag > 0.05) {
          _velDir.set(lorentzState.vx, lorentzState.vy, lorentzState.vz).normalize();
          lorentzVelArrow.visible = true;
          lorentzVelArrow.position.set(px, py, pz);
          lorentzVelArrow.setDirection(_velDir);
          lorentzVelArrow.setLength(Math.min(2.6, 0.7 + vMag * 0.2), 0.38, 0.22);
        } else {
          lorentzVelArrow.visible = false;
        }

        const fx = lParams.chargeOverMass * (lParams.electricFieldE - lorentzState.vz * lParams.magneticFieldB);
        const fz = lParams.chargeOverMass * (lorentzState.vx * lParams.magneticFieldB);
        const fMag = Math.hypot(fx, fz);
        if (fMag > 0.05) {
          _accDir.set(fx, 0, fz).normalize();
          lorentzForceArrow.visible = true;
          lorentzForceArrow.position.set(px, py, pz);
          lorentzForceArrow.setDirection(_accDir);
          lorentzForceArrow.setLength(Math.min(2.4, 0.6 + fMag * 0.14), 0.36, 0.2);
        } else {
          lorentzForceArrow.visible = false;
        }

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          const lm = computeLorentzMetrics(lorentzState, lParams);
          const vF = formatSpeed(lm.speed, units, 2);
          const rF = formatLength(lm.larmorRadius, units, 2);

          lorentzScopeVx.push({ x: lorentzState.t, y: lorentzState.vx });
          lorentzScopeVz.push({ x: lorentzState.t, y: lorentzState.vz });
          if (lorentzScopeVx.length > 55) {
            lorentzScopeVx.shift();
            lorentzScopeVz.shift();
          }

          stateRef.current.onTelemetry({
            primaryLabel: 'Fuerza de Lorentz E/B',
            items: [
              { label: '|v|', value: vF.value, unit: vF.unit },
              { label: 'rL', value: rF.value, unit: rF.unit },
              { label: 'ωc', value: lm.cyclotronOmega.toFixed(2), unit: 'rad/s' },
              { label: '|aL|', value: lm.forceMag.toFixed(2), unit: 'm/s²' },
            ],
          });

          stateRef.current.onScopeData?.({
            title: 'Velocidad Ciclotrónica',
            xLabel: 't (s)',
            yLabel: 'vx, vz (m/s)',
            series: [
              { label: 'vx', color: '#38BDF8', points: [...lorentzScopeVx] },
              { label: 'vz', color: '#F59E0B', points: [...lorentzScopeVz] },
            ],
          });
        }

      // --- 5. 3D STANDING WAVES & INTERFERENCE ---
      } else if (activeSim === 'waves') {
        if (isPlaying) {
          waveTime += dt;
        }

        const isInterf = wParams.interference >= 0.5;
        waveTank.sourceA.visible = isInterf;
        waveTank.sourceB.visible = isInterf;

        const posAttr = waveTank.geometry.attributes.position as THREE.BufferAttribute;
        const colAttr = waveTank.geometry.attributes.color as THREE.BufferAttribute;
        const halfSize = waveTank.size * 0.5;
        const invSize = 1 / waveTank.size;
        const ampNorm = Math.max(0.15, wParams.amplitude);

        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const z = posAttr.getZ(i);
          const u = (x + halfSize) * invSize;
          const v = (z + halfSize) * invSize;
          const y = computeWaveHeight(u, v, waveTime, wParams);
          posAttr.setY(i, y);

          const norm = THREE.MathUtils.clamp(y / ampNorm, -1, 1);
          const tCol = (norm + 1) * 0.5;
          const r = 0.06 + tCol * 0.24;
          const g = 0.28 + tCol * 0.56;
          const b = 0.42 + tCol * 0.36;
          colAttr.setXYZ(i, r, g, b);
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        waveTank.geometry.computeVertexNormals();

        if (isInterf) {
          const dipOffset = Math.sin(2 * Math.PI * wParams.frequency * waveTime) * 0.28;
          waveTank.sourceA.position.y = dipOffset;
          waveTank.sourceB.position.y = dipOffset;
        }

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          const centerY = computeWaveHeight(0.5, 0.5, waveTime, wParams);
          const aF = formatLength(wParams.amplitude, units, 2);
          stateRef.current.onTelemetry({
            primaryLabel: isInterf ? 'Interferencia Coherente' : 'Membrana Estacionaria 3D',
            items: [
              { label: 'Modo', value: isInterf ? '2 Fuentes' : `(${wParams.modeN}, ${wParams.modeM})`, unit: '' },
              { label: 'f', value: wParams.frequency.toFixed(2), unit: 'Hz' },
              { label: 'A', value: aF.value, unit: aF.unit },
              { label: 'z(centro)', value: centerY.toFixed(2), unit: 'm' },
            ],
          });

          if (stateRef.current.onScopeData) {
            const slice: { x: number; y: number }[] = [];
            for (let k = 0; k <= 32; k++) {
              const u = k / 32;
              slice.push({ x: u, y: computeWaveHeight(u, 0.5, waveTime, wParams) });
            }
            stateRef.current.onScopeData({
              title: 'Perfil Central z(x)',
              xLabel: 'x / L',
              yLabel: 'z (m)',
              series: [{ label: 'Perfil', color: currentAccentCss, points: slice }],
            });
          }
        }

      // --- 6. 3D THERMODYNAMICS (IDEAL GAS PISTON-CYLINDER) ---
      } else if (activeSim === 'thermo') {
        const tm = computeThermoMetrics(tParams);
        const vNorm = THREE.MathUtils.clamp((tParams.volumeL - 1.0) / 7.0, 0, 1);
        const pistonY =
          thermoChamber.chamberBaseY + 1.15 + vNorm * (thermoChamber.chamberMaxY - thermoChamber.chamberBaseY - 1.45);
        thermoChamber.pistonGroup.position.y = pistonY;

        // Thermal color shift (cool teal -> warm amber -> hot coral)
        const tempNorm = THREE.MathUtils.clamp((tm.effectiveTempK - 200) / 700, 0, 1);
        _tmpColor.setHSL(0.49 - tempNorm * 0.44, 0.78, 0.52);
        thermoChamber.particleMat.color.copy(_tmpColor);
        thermoChamber.particleMat.emissive.copy(_tmpColor).multiplyScalar(0.45);
        thermoChamber.heaterMat.emissive.setHSL(0.08 - tempNorm * 0.06, 0.9, 0.45);
        thermoChamber.heaterMat.emissiveIntensity = 0.15 + tempNorm * 0.95;

        const speedScale = (tm.vRms / 480) * 3.6;
        const rBound = thermoChamber.chamberRadius - 0.24;
        const yMin = thermoChamber.chamberBaseY + 0.22;
        const yMax = Math.max(yMin + 0.35, pistonY - 0.18);
        const visibleCount = Math.min(
          thermoChamber.particleCount,
          Math.max(14, Math.round(tParams.moles * 22))
        );

        for (let i = 0; i < thermoChamber.particleCount; i++) {
          const p = gasParticles[i];
          if (i >= visibleCount) {
            _gasDummy.position.set(0, -100, 0);
            _gasDummy.scale.setScalar(0.001);
            _gasDummy.updateMatrix();
            thermoChamber.particlesMesh.setMatrixAt(i, _gasDummy.matrix);
            continue;
          }

          if (isPlaying) {
            p.x += p.vx * speedScale * dt;
            p.y += p.vy * speedScale * dt;
            p.z += p.vz * speedScale * dt;
          }

          if (p.y < yMin) {
            p.y = yMin;
            p.vy = Math.abs(p.vy);
          } else if (p.y > yMax) {
            p.y = yMax;
            p.vy = -Math.abs(p.vy);
          }

          const rad = Math.hypot(p.x, p.z);
          if (rad > rBound) {
            const nx = p.x / rad;
            const nz = p.z / rad;
            p.x = nx * rBound;
            p.z = nz * rBound;
            const dot = p.vx * nx + p.vz * nz;
            if (dot > 0) {
              p.vx -= 2 * dot * nx;
              p.vz -= 2 * dot * nz;
            }
          }

          _gasDummy.position.set(p.x, p.y, p.z);
          _gasDummy.scale.setScalar(1);
          _gasDummy.updateMatrix();
          thermoChamber.particlesMesh.setMatrixAt(i, _gasDummy.matrix);
        }
        thermoChamber.particlesMesh.instanceMatrix.needsUpdate = true;

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          stateRef.current.onTelemetry({
            primaryLabel: tParams.processMode >= 0.5 ? 'Proceso Adiabático' : 'Proceso Isotérmico',
            items: [
              { label: 'P', value: tm.pressureKPa.toFixed(1), unit: 'kPa' },
              { label: 'V', value: tParams.volumeL.toFixed(1), unit: 'L' },
              { label: 'T', value: tm.effectiveTempK.toFixed(0), unit: 'K' },
              { label: 'U', value: tm.internalEnergyKJ.toFixed(2), unit: 'kJ' },
              { label: 'v_rms', value: tm.vRms.toFixed(0), unit: 'm/s' },
            ],
          });

          if (stateRef.current.onScopeData) {
            const pvCurve = sampleThermoPVCurve(tParams, 28);
            const currentDot = [
              { x: Math.max(1, tParams.volumeL - 0.14), y: tm.pressureKPa },
              { x: Math.min(8, tParams.volumeL + 0.14), y: tm.pressureKPa },
            ];
            stateRef.current.onScopeData({
              title: 'Diagrama P-V',
              xLabel: 'V (L)',
              yLabel: 'P (kPa)',
              series: [
                {
                  label: tParams.processMode >= 0.5 ? 'Adiabática' : 'Isoterma',
                  color: currentAccentCss,
                  points: pvCurve,
                },
                { label: 'Estado', color: '#F59E0B', points: currentDot },
              ],
            });
          }
        }

      // --- 7. 3D GEOMETRIC OPTICS (THIN LENS & PRINCIPAL RAYS) ---
      } else {
        const om = computeOpticsMetrics(optParams);
        const cmToWorld = 0.28;
        const axisY = opticalBench.axisY;
        const fCm =
          Math.abs(optParams.focalLength) < 1.5
            ? optParams.focalLength >= 0
              ? 1.5
              : -1.5
            : optParams.focalLength;

        const fWorld = fCm * cmToWorld;
        const objX = -THREE.MathUtils.clamp(optParams.objectDist * cmToWorld, 1.5, 11.8);
        const objH = THREE.MathUtils.clamp(optParams.objectHeight * 0.42, 0.5, 2.2);

        // Lens thickness reflects refractive index & converging vs diverging sign
        const lensThick = THREE.MathUtils.clamp((optParams.lensIndex - 1.15) * 0.34, 0.08, 0.34);
        opticalBench.lensMesh.scale.set(om.isConverging ? lensThick : lensThick * 0.55, 1, 1);
        opticalBench.lensMat.color.setHex(om.isConverging ? 0x99f6e4 : 0xfecdd3);
        opticalBench.lensMat.emissive.setHex(om.isConverging ? 0x0d9488 : 0xe11d48);

        opticalBench.focalLeft.position.set(-Math.abs(fWorld), axisY, 0);
        opticalBench.focalRight.position.set(Math.abs(fWorld), axisY, 0);

        opticalBench.objectCarriage.position.set(objX, 0, 0);
        opticalBench.objectStem.scale.set(1, Math.max(0.2, objH - 0.36), 1);
        opticalBench.objectTip.position.y = axisY + Math.max(0.2, objH - 0.16);

        const imgXRaw = om.imageDist * cmToWorld;
        const imgHRaw = om.imageHeight * 0.42;
        const imgVisible = !om.isAtInfinity && Math.abs(imgXRaw) <= 12.2;
        opticalBench.imageCarriage.visible = imgVisible;

        const imgX = THREE.MathUtils.clamp(imgXRaw, -11.8, 11.8);
        const imgH = THREE.MathUtils.clamp(imgHRaw, -2.5, 2.5);

        if (imgVisible) {
          opticalBench.imageCarriage.position.set(imgX, 0, 0);
          const sign = imgH >= 0 ? 1 : -1;
          const absH = Math.max(0.32, Math.abs(imgH));
          opticalBench.imageStem.scale.set(1, Math.max(0.12, absH - 0.34) * sign, 1);
          opticalBench.imageTip.rotation.z = sign >= 0 ? 0 : Math.PI;
          opticalBench.imageTip.position.y = axisY + sign * Math.max(0.18, absH - 0.15);
          opticalBench.imageMat.opacity = om.isReal ? 0.96 : 0.46;
        }

        // Compute 3 principal rays from object tip (objX, axisY + objH)
        const xEnd = 11.8;
        const tipY = axisY + objH;

        const setRay3 = (line: THREE.Line, p0: [number, number], p1: [number, number], p2: [number, number]) => {
          const attr = line.geometry.attributes.position as THREE.BufferAttribute;
          attr.setXYZ(0, p0[0], p0[1], 0.04);
          attr.setXYZ(1, p1[0], p1[1], 0.04);
          attr.setXYZ(2, p2[0], p2[1], 0.04);
          attr.needsUpdate = true;
        };

        const setVirt2 = (line: THREE.Line, visible: boolean, p0: [number, number], p1: [number, number]) => {
          line.visible = visible;
          if (!visible) return;
          const attr = line.geometry.attributes.position as THREE.BufferAttribute;
          attr.setXYZ(0, p0[0], p0[1], -0.02);
          attr.setXYZ(1, p1[0], p1[1], -0.02);
          attr.needsUpdate = true;
        };

        // Ray 1: Parallel to axis -> refracts through focal point F' = (fWorld, axisY)
        const slope1 = (axisY - tipY) / fWorld;
        const ray1EndX = om.isReal && !om.isAtInfinity && imgX > 0.2 ? Math.min(xEnd, imgX + 1.5) : xEnd;
        const ray1EndY = THREE.MathUtils.clamp(tipY + slope1 * ray1EndX, 0.9, 6.4);
        setRay3(opticalBench.rayLines[0], [objX, tipY], [0, tipY], [ray1EndX, ray1EndY]);
        setVirt2(opticalBench.virtualRayLines[0], !om.isReal && imgVisible, [0, tipY], [imgX, axisY + imgH]);

        // Ray 2: Straight through optical center (0, axisY)
        const slope2 = (axisY - tipY) / (0 - objX);
        const ray2EndY = THREE.MathUtils.clamp(axisY + slope2 * xEnd, 0.9, 6.4);
        setRay3(opticalBench.rayLines[1], [objX, tipY], [0, axisY], [xEnd, ray2EndY]);
        setVirt2(opticalBench.virtualRayLines[1], !om.isReal && imgVisible, [0, axisY], [imgX, axisY + imgH]);

        // Ray 3: Aimed at front focus (-fWorld, axisY) -> exits parallel at yLens3
        const denom3 = -fWorld - objX;
        const yLens3 =
          Math.abs(denom3) > 0.25
            ? THREE.MathUtils.clamp(tipY + ((axisY - tipY) / denom3) * (0 - objX), axisY - 2.0, axisY + 2.0)
            : axisY;
        setRay3(opticalBench.rayLines[2], [objX, tipY], [0, yLens3], [xEnd, yLens3]);
        setVirt2(opticalBench.virtualRayLines[2], !om.isReal && imgVisible, [0, yLens3], [imgX, axisY + imgH]);

        if (now - lastTelemetryPush > 135) {
          lastTelemetryPush = now;
          stateRef.current.onTelemetry({
            primaryLabel: om.isConverging ? 'Lente Convergente' : 'Lente Divergente',
            items: [
              { label: 's', value: optParams.objectDist.toFixed(1), unit: 'cm' },
              { label: 'f', value: fCm.toFixed(1), unit: 'cm' },
              {
                label: "s'",
                value: om.isAtInfinity ? '∞' : om.imageDist.toFixed(1),
                unit: om.isAtInfinity ? '' : 'cm',
              },
              {
                label: 'm',
                value: om.isAtInfinity ? '∞' : `${om.magnification.toFixed(2)}×`,
                unit: '',
              },
              {
                label: 'Imagen',
                value: om.isAtInfinity ? 'Infinito' : om.isReal ? 'Real' : 'Virtual',
                unit: '',
              },
            ],
          });

          if (stateRef.current.onScopeData) {
            const rayProfile1 = [
              { x: -optParams.objectDist, y: optParams.objectHeight },
              { x: 0, y: optParams.objectHeight },
              { x: 35, y: optParams.objectHeight * (1 - 35 / fCm) },
            ];
            const rayProfile2 = [
              { x: -optParams.objectDist, y: optParams.objectHeight },
              { x: 0, y: 0 },
              { x: 35, y: (-optParams.objectHeight / optParams.objectDist) * 35 },
            ];
            stateRef.current.onScopeData({
              title: 'Trazado de Rayos',
              xLabel: 'x (cm)',
              yLabel: 'y (cm)',
              series: [
                { label: 'Paralelo', color: currentAccentCss, points: rayProfile1 },
                { label: 'Central', color: '#F59E0B', points: rayProfile2 },
              ],
            });
          }
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      updateScene(dt, now);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envRT.dispose();
      gridTex.dispose();
      shadowTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={canvasMountRef}
        data-testid="threejs-viewport"
        data-sim={simType}
        className="w-full h-full"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F5F5F7] dark:bg-[#0B0D12] text-sm text-[#6E6E73] dark:text-[#A1A1A6]">
          Restaurando contexto gráfico 3D...
        </div>
      )}
    </div>
  );
};
