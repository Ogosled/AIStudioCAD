import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createLabGridTexture(
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#12141A' : '#E7EBF0';
  ctx.fillRect(0, 0, size, size);

  // Fine sub-grid
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.10)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Primary meter lines
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  // Subtle cross ticks
  ctx.fillStyle = isDark ? 'rgba(45,212,191,0.32)' : 'rgba(13,122,111,0.32)';
  ctx.fillRect(0, 0, 6, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Composite 8-part precision projectile launcher (pedestal, leveling feet, elevator column,
 * articulated gimbal yoke, protractor arc, and turned LatheGeometry barrel).
 */
export function buildProjectileLauncher(): {
  root: THREE.Group;
  elevatorGroup: THREE.Group;
  barrelPivot: THREE.Group;
  muzzleTipLocal: THREE.Vector3;
} {
  const root = new THREE.Group();

  const darkAnodized = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    roughness: 0.42,
    metalness: 0.78,
  });
  const brushedAluminum = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    roughness: 0.28,
    metalness: 0.88,
  });
  const satinBrass = new THREE.MeshStandardMaterial({
    color: 0xd4a348,
    roughness: 0.22,
    metalness: 0.9,
  });
  const matteRubber = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.88,
    metalness: 0.05,
  });

  // 1. Chamfered heavy base plinth (bottom at y = 0)
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.22, 8), darkAnodized);
  basePlate.position.y = 0.14;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  // 2. Four rubber leveling feet
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), matteRubber);
    foot.position.set(Math.cos(a) * 1.02, 0.04, Math.sin(a) * 1.02);
    root.add(foot);
  }

  // 3. Telescoping vertical elevator column (scales with initialHeight)
  const columnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.45, 20), brushedAluminum);
  columnBase.position.y = 0.45;
  columnBase.castShadow = true;
  root.add(columnBase);

  const elevatorGroup = new THREE.Group();
  root.add(elevatorGroup);

  // 4. Gimbal yoke carriage
  const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.76), darkAnodized);
  yokeBase.position.y = 0.08;
  yokeBase.castShadow = true;
  elevatorGroup.add(yokeBase);

  const cheekGeo = new THREE.BoxGeometry(0.14, 0.72, 0.46);
  const leftCheek = new THREE.Mesh(cheekGeo, brushedAluminum);
  leftCheek.position.set(0, 0.48, -0.34);
  leftCheek.castShadow = true;
  elevatorGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, brushedAluminum);
  rightCheek.position.set(0, 0.48, 0.34);
  rightCheek.castShadow = true;
  elevatorGroup.add(rightCheek);

  // 5. Brass protractor arc
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.028, 10, 28, Math.PI / 2),
    satinBrass
  );
  arc.position.set(0, 0.72, 0.43);
  elevatorGroup.add(arc);

  // 6. Articulated barrel pivot at (0, 0.72, 0)
  const barrelPivot = new THREE.Group();
  barrelPivot.position.set(0, 0.72, 0);
  elevatorGroup.add(barrelPivot);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.92, 16), satinBrass);
  axle.rotation.x = Math.PI / 2;
  barrelPivot.add(axle);

  // Turned LatheGeometry barrel rotated to point along +X
  const lathePoints = [
    new THREE.Vector2(0.0, -0.45),
    new THREE.Vector2(0.24, -0.45),
    new THREE.Vector2(0.26, -0.15),
    new THREE.Vector2(0.21, 0.35),
    new THREE.Vector2(0.17, 1.25),
    new THREE.Vector2(0.21, 1.32),
    new THREE.Vector2(0.21, 1.44),
    new THREE.Vector2(0.13, 1.44),
    new THREE.Vector2(0.13, 1.15),
  ];
  const barrelMesh = new THREE.Mesh(new THREE.LatheGeometry(lathePoints, 24), darkAnodized);
  barrelMesh.rotation.z = -Math.PI / 2;
  barrelMesh.castShadow = true;
  barrelPivot.add(barrelMesh);

  // 7. Muzzle brass accent collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 12, 24), satinBrass);
  collar.rotation.y = Math.PI / 2;
  collar.position.x = 1.28;
  barrelPivot.add(collar);

  return {
    root,
    elevatorGroup,
    barrelPivot,
    muzzleTipLocal: new THREE.Vector3(1.48, 0, 0),
  };
}

/**
 * Composite 9-part laboratory A-frame pendulum gantry with bearing block, protractor, rod, and turned brass bob.
 */
export function buildPendulumApparatus(): {
  root: THREE.Group;
  armPivot: THREE.Group;
  rodMesh: THREE.Mesh;
  bobGroup: THREE.Group;
  pivotY: number;
} {
  const root = new THREE.Group();
  const pivotY = 5.4;

  const brushedAlum = new THREE.MeshStandardMaterial({
    color: 0xcbd3df,
    roughness: 0.28,
    metalness: 0.85,
  });
  const slateFrame = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.55,
    metalness: 0.65,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    roughness: 0.18,
    metalness: 0.92,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.94,
  });

  // 1. Weighted precision base rails
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 2.2), slateFrame);
  basePlate.position.y = 0.1;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  // 2. Front & back structural A-frame legs (4 angled struts)
  const strutGeo = new THREE.CylinderGeometry(0.08, 0.1, 5.65, 14);
  const legOffsets: [number, number, number][] = [
    [-1.7, -0.75, -0.27],
    [1.7, -0.75, 0.27],
    [-1.7, 0.75, -0.27],
    [1.7, 0.75, 0.27],
  ];
  for (const [x, z, tiltZ] of legOffsets) {
    const leg = new THREE.Mesh(strutGeo, brushedAlum);
    leg.position.set(x * 0.54, pivotY * 0.5 + 0.12, z * 0.55);
    leg.rotation.z = tiltZ;
    leg.rotation.x = z > 0 ? -0.11 : 0.11;
    leg.castShadow = true;
    root.add(leg);
  }

  // 3. Top crossbeam & central bearing housing
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.72), slateFrame);
  beam.position.set(0, pivotY + 0.12, 0);
  beam.castShadow = true;
  root.add(beam);

  const bearingHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.54, 20),
    brushedAlum
  );
  bearingHousing.rotation.x = Math.PI / 2;
  bearingHousing.position.set(0, pivotY, 0);
  root.add(bearingHousing);

  // 4. Graduated brass angle protractor arc behind pivot
  const protractor = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.022, 10, 40, Math.PI),
    brassMat
  );
  protractor.position.set(0, pivotY, -0.28);
  protractor.rotation.z = Math.PI;
  root.add(protractor);

  // 5. Swinging arm pivot at (0, pivotY, 0)
  const armPivot = new THREE.Group();
  armPivot.position.set(0, pivotY, 0);
  root.add(armPivot);

  const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.64, 16), brassMat);
  pivotPin.rotation.x = Math.PI / 2;
  armPivot.add(pivotPin);

  // Unit-length steel rod scaled dynamically to physical length L
  const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 14);
  rodGeo.translate(0, -0.5, 0);
  const rodMesh = new THREE.Mesh(rodGeo, steelMat);
  rodMesh.castShadow = true;
  armPivot.add(rodMesh);

  // 6. Multi-part turned brass pendulum bob
  const bobGroup = new THREE.Group();
  armPivot.add(bobGroup);

  const bobCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 16), steelMat);
  bobCollar.position.y = 0.34;
  bobGroup.add(bobCollar);

  const bobSphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), brassMat);
  bobSphere.castShadow = true;
  bobGroup.add(bobSphere);

  const equatorialBand = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.025, 10, 28), slateFrame);
  equatorialBand.rotation.x = Math.PI / 2;
  bobGroup.add(equatorialBand);

  const pointerTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 14), steelMat);
  pointerTip.rotation.x = Math.PI;
  pointerTip.position.y = -0.44;
  bobGroup.add(pointerTip);

  return { root, armPivot, rodMesh, bobGroup, pivotY };
}

/**
 * Composite 7-part orbital satellite (hexagonal titanium bus, twin solar arrays, gold trusses, dish antenna).
 */
export function buildSatelliteCraft(): THREE.Group {
  const craft = new THREE.Group();

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    roughness: 0.3,
    metalness: 0.85,
  });
  const goldFoil = new THREE.MeshStandardMaterial({
    color: 0xe3b341,
    roughness: 0.22,
    metalness: 0.92,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x0b3b8c,
    roughness: 0.18,
    metalness: 0.45,
    emissive: 0x051a44,
    emissiveIntensity: 0.35,
  });

  // 1. Hexagonal main bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 6), titaniumMat);
  bus.rotation.z = Math.PI / 2;
  craft.add(bus);

  // 2. Thermal gold foil endcap
  const foilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.14, 6), goldFoil);
  foilCap.rotation.z = Math.PI / 2;
  foilCap.position.x = -0.32;
  craft.add(foilCap);

  // 3. Parabolic high-gain dish antenna on front
  const dishPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.03),
    new THREE.Vector2(0.26, 0.11),
    new THREE.Vector2(0.32, 0.2),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPoints, 20), titaniumMat);
  dish.rotation.z = -Math.PI / 2;
  dish.position.x = 0.28;
  craft.add(dish);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.22, 10), goldFoil);
  feedHorn.rotation.z = -Math.PI / 2;
  feedHorn.position.x = 0.42;
  craft.add(feedHorn);

  // 4. Twin solar wing trusses + blue photovoltaic arrays
  const truss = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 10), goldFoil);
  truss.rotation.x = Math.PI / 2;
  craft.add(truss);

  const wingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.85);
  const leftWing = new THREE.Mesh(wingGeo, solarMat);
  leftWing.position.set(0, 0, -0.78);
  craft.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, solarMat);
  rightWing.position.set(0, 0, 0.78);
  craft.add(rightWing);

  return craft;
}

/**
 * Composite 8-part Helmholtz electromagnetic chamber (base plinth, 4 columns, twin copper coils,
 * twin E-field capacitor plates, and subtle B-field guide lines).
 */
export function buildLorentzChamber(): {
  root: THREE.Group;
  leftPlate: THREE.Mesh;
  rightPlate: THREE.Mesh;
} {
  const root = new THREE.Group();

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97a3d,
    roughness: 0.24,
    metalness: 0.9,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.5,
    metalness: 0.7,
  });
  const alumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    roughness: 0.28,
    metalness: 0.85,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.35,
    metalness: 0.65,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });

  // 1. Heavy circular lab plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.1, 0.24, 36), slateMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  root.add(plinth);

  // 2. Twin Helmholtz copper coils (lower & upper)
  const coilGeo = new THREE.TorusGeometry(4.8, 0.22, 16, 48);
  const lowerCoil = new THREE.Mesh(coilGeo, copperMat);
  lowerCoil.rotation.x = Math.PI / 2;
  lowerCoil.position.y = 1.15;
  lowerCoil.castShadow = true;
  root.add(lowerCoil);

  const upperCoil = new THREE.Mesh(coilGeo, copperMat);
  upperCoil.rotation.x = Math.PI / 2;
  upperCoil.position.y = 6.35;
  upperCoil.castShadow = true;
  root.add(upperCoil);

  // 3. Four structural aluminum support posts
  const postGeo = new THREE.CylinderGeometry(0.11, 0.12, 6.4, 14);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const post = new THREE.Mesh(postGeo, alumMat);
    post.position.set(Math.cos(a) * 5.05, 3.35, Math.sin(a) * 5.05);
    post.castShadow = true;
    root.add(post);
  }

  // 4. Twin parallel capacitor plates for Ex electric field
  const plateGeo = new THREE.BoxGeometry(0.08, 4.4, 5.2);
  const leftPlate = new THREE.Mesh(plateGeo, plateMat);
  leftPlate.position.set(-4.1, 3.75, 0);
  root.add(leftPlate);

  const rightPlate = new THREE.Mesh(plateGeo, plateMat);
  rightPlate.position.set(4.1, 3.75, 0);
  root.add(rightPlate);

  // 5. Subtle vertical B-field reference filaments
  const fieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
  });
  const filamentGeo = new THREE.CylinderGeometry(0.015, 0.015, 5.0, 6);
  const coords: [number, number][] = [
    [-2.0, -2.0],
    [2.0, -2.0],
    [-2.0, 2.0],
    [2.0, 2.0],
    [0, 0],
  ];
  for (const [x, z] of coords) {
    const rod = new THREE.Mesh(filamentGeo, fieldMat);
    rod.position.set(x, 3.75, z);
    root.add(rod);
  }

  return { root, leftPlate, rightPlate };
}

/**
 * Composite 3D acoustic/optical wave tank with machined rim, twin coherent emitter pins,
 * and subdivided PBR vertex-colored deformable wave membrane.
 */
export function buildWaveSurface(): {
  root: THREE.Group;
  mesh: THREE.Mesh;
  geometry: THREE.PlaneGeometry;
  sourceA: THREE.Group;
  sourceB: THREE.Group;
  size: number;
  segments: number;
} {
  const root = new THREE.Group();
  const size = 13.6;
  const segments = 46;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.46,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Tank perimeter walls (4 beveled bars + 4 corner brass posts)
  const wallThickness = 0.34;
  const wallHeight = 1.95;
  const half = size / 2 + wallThickness / 2;

  const horizGeo = new THREE.BoxGeometry(size + wallThickness * 2, wallHeight, wallThickness);
  const vertGeo = new THREE.BoxGeometry(wallThickness, wallHeight, size);

  const northWall = new THREE.Mesh(horizGeo, frameMat);
  northWall.position.set(0, wallHeight / 2, -half);
  northWall.castShadow = true;
  root.add(northWall);

  const southWall = new THREE.Mesh(horizGeo, frameMat);
  southWall.position.set(0, wallHeight / 2, half);
  southWall.castShadow = true;
  root.add(southWall);

  const westWall = new THREE.Mesh(vertGeo, frameMat);
  westWall.position.set(-half, wallHeight / 2, 0);
  westWall.castShadow = true;
  root.add(westWall);

  const eastWall = new THREE.Mesh(vertGeo, frameMat);
  eastWall.position.set(half, wallHeight / 2, 0);
  eastWall.castShadow = true;
  root.add(eastWall);

  // Brass corner finials
  const cornerGeo = new THREE.CylinderGeometry(0.18, 0.2, wallHeight + 0.16, 16);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(cornerGeo, brassMat);
      cap.position.set(sx * half, (wallHeight + 0.16) / 2, sz * half);
      root.add(cap);
    }
  }

  // Deformable vertex-colored wave surface
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const vertCount = geometry.attributes.position.count;
  const colors = new Float32Array(vertCount * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const surfaceMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.2,
    metalness: 0.32,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, surfaceMat);
  mesh.position.y = 1.75;
  root.add(mesh);

  // Twin coherent dipper pins for interference mode
  const makeEmitter = (xPos: number) => {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 12), brassMat);
    rod.position.y = 3.2;
    g.add(rod);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    tip.position.y = 2.05;
    g.add(tip);
    g.position.set(xPos, 0, 0);
    g.visible = false;
    root.add(g);
    return g;
  };

  const sourceA = makeEmitter(-size * 0.15);
  const sourceB = makeEmitter(size * 0.15);

  return { root, mesh, geometry, sourceA, sourceB, size, segments };
}

/**
 * Composite 3D thermodynamic piston-cylinder apparatus with thermal base, borosilicate glass chamber,
 * moving piston head/rod, and instanced kinetic gas molecules.
 */
export function buildThermoChamber(): {
  root: THREE.Group;
  pistonGroup: THREE.Group;
  heaterPlate: THREE.Mesh;
  heaterMat: THREE.MeshStandardMaterial;
  particlesMesh: THREE.InstancedMesh;
  particleMat: THREE.MeshStandardMaterial;
  particleCount: number;
  chamberRadius: number;
  chamberBaseY: number;
  chamberMaxY: number;
} {
  const root = new THREE.Group();
  const chamberRadius = 2.45;
  const chamberBaseY = 0.72;
  const chamberMaxY = 6.9;

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.45,
    metalness: 0.78,
  });
  const alumMat = new THREE.MeshStandardMaterial({
    color: 0xd1d8e2,
    roughness: 0.26,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    roughness: 0.22,
    metalness: 0.9,
  });
  const heaterMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.65,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. Heavy laboratory plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.6, 0.36, 36), slateMat);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // 2. Thermal reservoir heater plate at chamber bottom
  const heaterPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius + 0.12, chamberRadius + 0.22, 0.36, 36),
    heaterMat
  );
  heaterPlate.position.y = 0.54;
  root.add(heaterPlate);

  // 3. Borosilicate cylinder jacket
  const cylHeight = chamberMaxY - chamberBaseY + 0.4;
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius + 0.14, chamberRadius + 0.14, cylHeight, 40, 1, true),
    glassMat
  );
  glassCyl.position.y = chamberBaseY + cylHeight * 0.5;
  root.add(glassCyl);

  // 4. Lower & upper machined brass flanges + 4 aluminum tie rods
  const flangeGeo = new THREE.TorusGeometry(chamberRadius + 0.2, 0.12, 12, 40);
  const lowerFlange = new THREE.Mesh(flangeGeo, brassMat);
  lowerFlange.rotation.x = Math.PI / 2;
  lowerFlange.position.y = chamberBaseY;
  root.add(lowerFlange);

  const upperFlange = new THREE.Mesh(flangeGeo, slateMat);
  upperFlange.rotation.x = Math.PI / 2;
  upperFlange.position.y = chamberMaxY + 0.42;
  root.add(upperFlange);

  const rodGeo = new THREE.CylinderGeometry(0.08, 0.08, cylHeight + 0.5, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rod = new THREE.Mesh(rodGeo, alumMat);
    rod.position.set(
      Math.cos(a) * (chamberRadius + 0.46),
      chamberBaseY + cylHeight * 0.5,
      Math.sin(a) * (chamberRadius + 0.46)
    );
    rod.castShadow = true;
    root.add(rod);
  }

  // 5. Movable piston assembly
  const pistonGroup = new THREE.Group();
  const pistonDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberRadius - 0.02, chamberRadius - 0.02, 0.44, 36),
    alumMat
  );
  pistonDisc.position.y = 0.22;
  pistonDisc.castShadow = true;
  pistonGroup.add(pistonDisc);

  const pistonSeal = new THREE.Mesh(
    new THREE.TorusGeometry(chamberRadius - 0.01, 0.07, 10, 36),
    slateMat
  );
  pistonSeal.rotation.x = Math.PI / 2;
  pistonSeal.position.y = 0.22;
  pistonGroup.add(pistonSeal);

  const pistonShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.8, 20), brassMat);
  pistonShaft.position.y = 2.34;
  pistonShaft.castShadow = true;
  pistonGroup.add(pistonShaft);

  const pistonCap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 24), slateMat);
  pistonCap.position.y = 4.24;
  pistonGroup.add(pistonCap);

  pistonGroup.position.y = 3.8;
  root.add(pistonGroup);

  // 6. Instanced gas molecules inside the chamber
  const particleCount = 68;
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d7a6f,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const particlesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    particleMat,
    particleCount
  );
  particlesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(particlesMesh);

  return {
    root,
    pistonGroup,
    heaterPlate,
    heaterMat,
    particlesMesh,
    particleMat,
    particleCount,
    chamberRadius,
    chamberBaseY,
    chamberMaxY,
  };
}

/**
 * Composite 3D geometric optics bench with aluminum track, glass lens mount, focal rings,
 * luminous object & image arrows, and principal light rays.
 */
export function buildOpticalBench(): {
  root: THREE.Group;
  axisY: number;
  lensMesh: THREE.Mesh;
  lensMat: THREE.MeshStandardMaterial;
  focalLeft: THREE.Mesh;
  focalRight: THREE.Mesh;
  objectCarriage: THREE.Group;
  objectStem: THREE.Mesh;
  objectTip: THREE.Mesh;
  imageCarriage: THREE.Group;
  imageStem: THREE.Mesh;
  imageTip: THREE.Mesh;
  imageMat: THREE.MeshStandardMaterial;
  rayLines: THREE.Line[];
  virtualRayLines: THREE.Line[];
} {
  const root = new THREE.Group();
  const axisY = 3.4;

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.46,
    metalness: 0.78,
  });
  const alumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd3df,
    roughness: 0.28,
    metalness: 0.86,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    roughness: 0.22,
    metalness: 0.9,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    emissive: 0x0d9488,
    emissiveIntensity: 0.18,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.48,
  });

  // 1. Machined optical rail & leveling feet
  const railLength = 26;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.34, 1.35), alumMat);
  rail.position.set(0, 0.56, 0);
  rail.castShadow = true;
  rail.receiveShadow = true;
  root.add(rail);

  const footGeo = new THREE.BoxGeometry(1.1, 0.42, 2.2);
  for (const fx of [-10.5, 0, 10.5]) {
    const foot = new THREE.Mesh(footGeo, slateMat);
    foot.position.set(fx, 0.21, 0);
    foot.castShadow = true;
    root.add(foot);
  }

  // Optical axis reference filament
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-railLength * 0.48, axisY, 0),
    new THREE.Vector3(railLength * 0.48, axisY, 0),
  ]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
  );
  root.add(axisLine);

  // 2. Central lens pedestal + brass retaining ring + glass lens
  const lensPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.25, 16), slateMat);
  lensPost.position.set(0, 1.25, 0);
  root.add(lensPost);

  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.1, 14, 48), brassMat);
  lensRing.rotation.y = Math.PI / 2;
  lensRing.position.set(0, axisY, 0);
  root.add(lensRing);

  const lensMesh = new THREE.Mesh(new THREE.SphereGeometry(2.08, 32, 24), lensMat);
  lensMesh.scale.set(0.18, 1, 1);
  lensMesh.position.set(0, axisY, 0);
  root.add(lensMesh);

  // 3. Focal point markers F and F'
  const focalGeo = new THREE.SphereGeometry(0.15, 16, 12);
  const focalMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const focalLeft = new THREE.Mesh(focalGeo, focalMat);
  focalLeft.position.set(-3, axisY, 0);
  root.add(focalLeft);

  const focalRight = new THREE.Mesh(focalGeo, focalMat);
  focalRight.position.set(3, axisY, 0);
  root.add(focalRight);

  // 4. Movable luminous Object arrow (left of lens)
  const objectCarriage = new THREE.Group();
  const objSlider = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 1.55), slateMat);
  objSlider.position.y = 0.78;
  objectCarriage.add(objSlider);

  const objPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, axisY - 0.9, 12), alumMat);
  objPost.position.y = 0.9 + (axisY - 0.9) * 0.5;
  objectCarriage.add(objPost);

  const objMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    emissive: 0x0f766e,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const unitCyl = new THREE.CylinderGeometry(0.08, 0.08, 1, 14);
  unitCyl.translate(0, 0.5, 0);
  const objectStem = new THREE.Mesh(unitCyl, objMat);
  objectStem.position.y = axisY;
  objectCarriage.add(objectStem);

  const objectTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 16), objMat);
  objectTip.position.y = axisY + 1.2;
  objectCarriage.add(objectTip);
  root.add(objectCarriage);

  // 5. Movable Image arrow (real or virtual)
  const imageCarriage = new THREE.Group();
  const imgSlider = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 1.55), slateMat);
  imgSlider.position.y = 0.78;
  imageCarriage.add(imgSlider);

  const imageMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    transparent: true,
    opacity: 0.95,
  });
  const imageStem = new THREE.Mesh(unitCyl.clone(), imageMat);
  imageStem.position.y = axisY;
  imageCarriage.add(imageStem);

  const imageTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 16), imageMat);
  imageTip.position.y = axisY - 1.2;
  imageCarriage.add(imageTip);
  root.add(imageCarriage);

  // 6. Three principal light rays (3 vertices each: object tip -> lens -> image/far right)
  const rayColors = [0x14b8a6, 0xf59e0b, 0xf43f5e];
  const rayLines: THREE.Line[] = [];
  const virtualRayLines: THREE.Line[] = [];

  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 3), 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: rayColors[i], transparent: true, opacity: 0.92 })
    );
    line.frustumCulled = false;
    root.add(line);
    rayLines.push(line);

    const vGeo = new THREE.BufferGeometry();
    vGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3), 3));
    const vLine = new THREE.Line(
      vGeo,
      new THREE.LineBasicMaterial({ color: rayColors[i], transparent: true, opacity: 0.36 })
    );
    vLine.frustumCulled = false;
    vLine.visible = false;
    root.add(vLine);
    virtualRayLines.push(vLine);
  }

  return {
    root,
    axisY,
    lensMesh,
    lensMat,
    focalLeft,
    focalRight,
    objectCarriage,
    objectStem,
    objectTip,
    imageCarriage,
    imageStem,
    imageTip,
    imageMat,
    rayLines,
    virtualRayLines,
  };
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    }
  });
}
