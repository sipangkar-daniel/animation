import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mulberry32, makeCanvasTex } from '/textures.js';

/**
 * Configure studio PMREM environment lighting + key/fill/rim light rig so every
 * exterior and interior scene avoids dark metallic blackouts or harsh glare.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} renderer
 * @param {Object} [opts]
 * @param {number} [opts.envIntensity=0.72]
 * @param {number} [opts.sunIntensity=2.6]
 * @param {number} [opts.sunColor=0xfff4df]
 * @param {[number,number,number]} [opts.sunPos=[18,26,14]]
 * @returns {{ sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, rim: THREE.DirectionalLight }}
 */
export function setupStudioLighting(scene, renderer, opts = {}) {
  const {
    envIntensity = 0.72,
    sunIntensity = 2.6,
    sunColor = 0xfff4df,
    sunPos = [18, 26, 14],
  } = opts;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ('environmentIntensity' in scene) scene.environmentIntensity = envIntensity;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x8b6f52, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(sunColor, sunIntensity);
  sun.position.set(sunPos[0], sunPos[1], sunPos[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.85);
  rim.position.set(-14, 10, -18);
  scene.add(rim);

  return { sun, hemi, rim };
}

/**
 * Create a smooth 3-stop procedural gradient sky dome so exterior horizons never
 * look flat or white-washed.
 *
 * @param {Object} [opts]
 * @param {string} [opts.topColor='#1d4ed8']
 * @param {string} [opts.midColor='#7dd3fc']
 * @param {string} [opts.horizonColor='#fed7aa']
 * @param {number} [opts.radius=260]
 * @returns {THREE.Mesh}
 */
export function createSkyDome(opts = {}) {
  const {
    topColor = '#1e40af',
    midColor = '#60a5fa',
    horizonColor = '#fde68a',
    radius = 260,
  } = opts;

  const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, topColor);
    g.addColorStop(0.45, midColor);
    g.addColorStop(0.75, horizonColor);
    g.addColorStop(1.0, midColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1);

  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'SkyDome';
  return mesh;
}

/**
 * Create a puffy multi-lobe volumetric cloud cluster with a subtle two-tone shaded
 * underside so clouds read with depth against bright daytime skies.
 *
 * @param {number} [seed=1]
 * @param {number} [scale=1]
 * @returns {THREE.Group}
 */
export function createCloudCluster(seed = 1, scale = 1) {
  const rng = mulberry32(seed * 997 + 13);
  const grp = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, metalness: 0.0 });
  const underMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.95, metalness: 0.0 });

  const puffs = 5 + Math.floor(rng() * 4);
  for (let i = 0; i < puffs; i++) {
    const r = (1.1 + rng() * 1.1) * scale;
    const isBottom = i % 3 === 0;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), isBottom ? underMat : topMat);
    m.position.set(
      (i - puffs * 0.5) * 1.35 * scale + (rng() - 0.5) * 0.5,
      (isBottom ? -0.35 : 0.25 + rng() * 0.65) * scale,
      (rng() - 0.5) * 1.2 * scale,
    );
    m.scale.set(1.25, 0.72, 0.95);
    grp.add(m);
  }
  return grp;
}

/**
 * Soft radial ground/ocean shadow disk cast beneath cloud layers or aircraft.
 *
 * @param {number} [radius=8]
 * @param {number} [opacity=0.22]
 * @returns {THREE.Mesh}
 */
export function createCloudShadowDisk(radius = 8, opacity = 0.22) {
  const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, w * 0.5);
    g.addColorStop(0, `rgba(15, 23, 42, ${opacity})`);
    g.addColorStop(0.55, `rgba(15, 23, 42, ${opacity * 0.55})`);
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Create a distant low-poly mountain range ring for open horizon depth.
 *
 * @param {Object} [opts]
 * @param {number} [opts.radius=120]
 * @param {number} [opts.count=26]
 * @param {number} [opts.seed=42]
 * @param {number} [opts.color=0x475569]
 * @returns {THREE.Group}
 */
export function createDistantMountains(opts = {}) {
  const { radius = 120, count = 26, seed = 42, color = 0x475569 } = opts;
  const rng = mulberry32(seed);
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0.0 });

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const h = 10 + rng() * 18;
    const r = 12 + rng() * 10;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5 + Math.floor(rng() * 3)), mat);
    peak.position.set(Math.cos(ang) * radius, h * 0.35 - 2, Math.sin(ang) * radius);
    peak.rotation.y = rng() * Math.PI;
    grp.add(peak);
  }
  return grp;
}

/**
 * Stylized deciduous tree seated flush at y = 0.
 *
 * @param {number} [seed=1]
 * @param {number} [scale=1]
 * @returns {THREE.Group}
 */
export function createTree(seed = 1, scale = 1) {
  const rng = mulberry32(seed * 73 + 9);
  const grp = new THREE.Group();
  grp.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.9 });
  const leafPalette = [0x2e6f40, 0x3b8248, 0x4d9451];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafPalette[Math.floor(rng() * leafPalette.length)],
    roughness: 0.85,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.5, 8), trunkMat);
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  grp.add(trunk);

  const blobs = [
    [0, 2.05, 0, 0.95],
    [-0.45, 1.75, 0.28, 0.68],
    [0.48, 1.80, -0.22, 0.64],
  ];
  for (const [bx, by, bz, br] of blobs) {
    const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 1), leafMat);
    canopy.position.set(bx, by, bz);
    canopy.castShadow = true;
    grp.add(canopy);
  }
  return grp;
}

/**
 * Compact sculpted passenger car seated flush at y = 0 (for living city/road shots).
 *
 * @param {number} [color=0x2563eb]
 * @returns {THREE.Group}
 */
export function createSculptedCar(color = 0x2563eb) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.56, 3.85, 3, 0.12), bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  grp.add(chassis);

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.52, 2.05, 3, 0.14), glassMat);
  cabin.position.set(0, 0.98, -0.15);
  cabin.castShadow = true;
  grp.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.84, 1.18], [0.84, 1.18], [-0.84, -1.18], [0.84, -1.18]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    w.castShadow = true;
    grp.add(w);
  }
  return grp;
}
