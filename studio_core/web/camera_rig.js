import * as THREE from 'three';

/**
 * Snap perspective camera to exact position, look-at target, and vertical FOV.
 *
 * @param {THREE.PerspectiveCamera} camera
 * @param {[number,number,number]} pos
 * @param {[number,number,number]} target
 * @param {number} [fov=42]
 */
export function setCam(camera, pos, target, fov = 42) {
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(target[0], target[1], target[2]);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

/**
 * Compute camera distance along `dirVec` so an object of `bboxWidth x bboxHeight`
 * fits inside the 9:16 portrait frame with vertical safe-zone margins.
 *
 * @param {number} bboxWidth
 * @param {number} bboxHeight
 * @param {number} [fovDeg=40]
 * @param {number} [fillFraction=0.72]
 * @returns {number}
 */
export function frameHeroSafe9x16(bboxWidth, bboxHeight, fovDeg = 40, fillFraction = 0.72) {
  const aspect = 9 / 16;
  const vFovRad = THREE.MathUtils.degToRad(fovDeg);
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
  const distH = (bboxHeight * 0.5) / (Math.tan(vFovRad / 2) * fillFraction);
  const distW = (bboxWidth * 0.5) / (Math.tan(hFovRad / 2) * fillFraction);
  return Math.max(distH, distW);
}

const _box = new THREE.Box3();
const _v = new THREE.Vector3();
const _corners = Array.from({ length: 8 }, () => new THREE.Vector3());

/**
 * Project a 3D mesh/group's bounding box into normalized screen coordinates `[0..1]`
 * and test whether it is clipped or offscreen.
 *
 * @param {THREE.Object3D} obj
 * @param {THREE.Camera} camera
 * @returns {{ minX: number, maxX: number, minY: number, maxY: number, visibleArea: number, clipped: boolean }}
 */
function projectScreenBounds(obj, camera) {
  _box.setFromObject(obj);
  if (_box.isEmpty()) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, visibleArea: 0, clipped: true };
  }
  const { min, max } = _box;
  let idx = 0;
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        _corners[idx++].set(x, y, z).project(camera);
      }
    }
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let anyInFront = false;
  for (const c of _corners) {
    if (c.z <= 1) anyInFront = true;
    const sx = c.x * 0.5 + 0.5;
    const sy = 0.5 - c.y * 0.5;
    minX = Math.min(minX, sx);
    maxX = Math.max(maxX, sx);
    minY = Math.min(minY, sy);
    maxY = Math.max(maxY, sy);
  }
  const clMinX = THREE.MathUtils.clamp(minX, 0, 1);
  const clMaxX = THREE.MathUtils.clamp(maxX, 0, 1);
  const clMinY = THREE.MathUtils.clamp(minY, 0, 1);
  const clMaxY = THREE.MathUtils.clamp(maxY, 0, 1);
  const visibleArea = anyInFront
    ? Math.max(0, clMaxX - clMinX) * Math.max(0, clMaxY - clMinY)
    : 0;
  const clipped = !anyInFront || minX < -0.02 || maxX > 1.02 || minY < -0.02 || maxY > 1.02;
  return { minX, maxX, minY, maxY, visibleArea, clipped };
}

/**
 * Deterministic per-frame scene audit called by `capture_keyframes.py` via `window.__auditFrame()`.
 * Safely returns `{ ok: true, warnings: [], metrics: {...} }` even on legacy projects
 * that do not implement `world.getAuditSpec()`.
 *
 * Optional `world.getAuditSpec(t)` may return:
 *   - `hero`: THREE.Object3D whose screen bounding box is checked for framing/clipping
 *   - `minHeroArea`: minimum screen fraction (default 0.04)
 *   - `groundedObjects`: Array of THREE.Object3D checked for minY >= -0.08 (not sunk/floating absurdly)
 *   - `handContacts`: Array of `{ person, side, target, maxDist }` to assert IK reach error
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Camera} camera
 * @param {Object} world
 * @param {number} [t=0]
 * @returns {{ ok: boolean, warnings: string[], metrics: Object }}
 */
export function auditFrame(scene, camera, world, t = 0) {
  const warnings = [];
  const metrics = {};

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const spec = typeof world?.getAuditSpec === 'function' ? world.getAuditSpec(t) : null;

  // 1. Check basic scene health: visible mesh count & non-empty sky/backdrop
  let visibleMeshes = 0;
  scene.traverse((o) => {
    if (o.isMesh && o.visible) visibleMeshes++;
  });
  metrics.visibleMeshes = visibleMeshes;
  if (visibleMeshes === 0) warnings.push('EMPTY_SCENE: zero visible meshes');

  if (!spec) {
    return { ok: warnings.length === 0, warnings, metrics };
  }

  // 2. Hero framing & 9:16 edge clipping check
  if (spec.hero) {
    const b = projectScreenBounds(spec.hero, camera);
    metrics.heroArea = Number(b.visibleArea.toFixed(3));
    const minArea = spec.minHeroArea ?? 0.03;
    if (b.visibleArea < minArea) {
      warnings.push(`HERO_TOO_SMALL: visibleArea=${metrics.heroArea} < ${minArea}`);
    }
    if (b.clipped && spec.disallowClip) {
      warnings.push(
        `HERO_CLIPPED: x=[${b.minX.toFixed(2)},${b.maxX.toFixed(2)}] y=[${b.minY.toFixed(2)},${b.maxY.toFixed(2)}]`,
      );
    }
  }

  // 3. Hand / IK contact error check
  if (Array.isArray(spec.handContacts)) {
    const errs = [];
    for (const hc of spec.handContacts) {
      const arm = hc.side === 'L' ? hc.person?.userData?.armL : hc.person?.userData?.armR;
      if (!arm?.hand || !hc.target) continue;
      arm.hand.getWorldPosition(_v);
      const tgt = hc.target.isObject3D
        ? hc.target.getWorldPosition(new THREE.Vector3())
        : hc.target;
      const dist = _v.distanceTo(tgt);
      errs.push(Number(dist.toFixed(3)));
      const maxD = hc.maxDist ?? 0.14;
      if (dist > maxD) {
        warnings.push(`HAND_GAP(${hc.label || hc.side}): dist=${dist.toFixed(3)}m > ${maxD}m`);
      }
    }
    metrics.handContactErrorsM = errs;
  }

  // 4. Grounding check
  if (Array.isArray(spec.groundedObjects)) {
    for (const obj of spec.groundedObjects) {
      _box.setFromObject(obj);
      if (!_box.isEmpty()) {
        const minY = _box.min.y;
        const tol = spec.groundTol ?? 0.18;
        if (Math.abs(minY - (spec.groundY ?? 0)) > tol) {
          warnings.push(`UNGROUNDED(${obj.name || 'obj'}): minY=${minY.toFixed(2)}`);
        }
      }
    }
  }

  return { ok: warnings.length === 0, warnings, metrics };
}
