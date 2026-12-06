import * as THREE from 'three';

/**
 * Create an articulated semi-realistic 3D character rig with joined limbs,
 * torso pivot, expressive face (eyebrows, eyes, mouth), and shoulder/elbow refs
 * compatible with `poseSeated`, `setExpression`, `solveArmIK`, and `animateClapping`.
 *
 * @param {Object} [opts]
 * @param {number} [opts.shirt=0x2a6fb8]
 * @param {number} [opts.pants=0x1e293b]
 * @param {number} [opts.skin=0xf1c27d]
 * @param {number} [opts.hair=0x231a16]
 * @param {number} [opts.shoes=0x111827]
 * @param {number} [opts.scale=1]
 * @returns {THREE.Group}
 */
export function createPerson(opts = {}) {
  const {
    shirt = 0x2a6fb8,
    pants = 0x1e293b,
    skin = 0xf1c27d,
    hair = 0x231a16,
    shoes = 0x111827,
    scale = 1,
  } = opts;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.62, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.72, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.78, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.85, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoes, roughness: 0.55, metalness: 0.08 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.28 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x9f3b3b, roughness: 0.5 });

  // Pelvis / hips root at y = 0.88
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), pantsMat);
  hips.position.y = 0.88;
  hips.castShadow = true;
  root.add(hips);

  // Legs (left/right hip -> thigh -> knee -> shin -> foot)
  const makeLeg = (sx) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sx * 0.09, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.30, 8, 12), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.38, 0);
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.31, 8, 12), pantsMat);
    shin.position.y = -0.20;
    shin.castShadow = true;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.23), shoeMat);
    shoe.position.set(0, -0.44, 0.05);
    shoe.castShadow = true;
    kneePivot.add(shoe);

    root.add(hipPivot);
    return { hipPivot, kneePivot };
  };

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Upper body torso pivot seated on hips
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.94, 0);
  root.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 12, 20), shirtMat);
  torso.scale.set(1.08, 1.0, 0.72);
  torso.position.y = 0.24;
  torso.castShadow = true;
  torsoPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 18), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.48;
  torsoPivot.add(collar);

  // Neck + head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.51, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.1, 12), skinMat);
  neck.position.y = 0.04;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 24, 20), skinMat);
  head.scale.set(0.92, 1.05, 0.96);
  head.position.y = 0.18;
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.137, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.scale.set(0.94, 1.04, 1.0);
  hairCap.position.set(0, 0.195, -0.014);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  // Ears & nose
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(sx * 0.122, 0.18, -0.01);
    headPivot.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.175, 0.132);
  headPivot.add(nose);

  // Eyes & eyebrows
  const makeEye = (sx) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.046, 0.205, 0.114);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), whiteMat);
    sclera.scale.set(1.0, 0.85, 0.5);
    g.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), darkMat);
    pupil.position.z = 0.008;
    g.add(pupil);
    headPivot.add(g);
    return g;
  };
  const eyeL = makeEye(-1);
  const eyeR = makeEye(1);

  const makeBrow = (sx) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.010, 0.014), hairMat);
    brow.position.set(sx * 0.047, 0.236, 0.118);
    headPivot.add(brow);
    return brow;
  };
  const browL = makeBrow(-1);
  const browR = makeBrow(1);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.014), mouthMat);
  mouth.position.set(0, 0.132, 0.116);
  headPivot.add(mouth);

  // Arms (joined at shoulder socket with sphere cap -> upper -> elbow -> forearm -> hand)
  const makeArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.176, 0.41, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.051, 14, 12), shirtMat);
    shoulder.add(shoulderCap);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.21, 10, 14), shirtMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), skinMat);
    elbow.add(elbowCap);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.20, 8, 12), skinMat);
    fore.position.y = -0.125;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.65);
    hand.position.y = -0.255;
    hand.castShadow = true;
    elbow.add(hand);

    torsoPivot.add(shoulder);
    return { shoulder, elbow, hand, upperLen: 0.26, foreLen: 0.255 };
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);

  root.userData = {
    hips,
    legL,
    legR,
    torsoPivot,
    headPivot,
    eyeL,
    eyeR,
    browL,
    browR,
    mouth,
    armL,
    armR,
  };
  return root;
}

/**
 * Pose a character created with `createPerson` into a seated posture.
 *
 * @param {THREE.Group} person
 * @param {Object} [opts]
 * @param {number} [opts.thighAngle=-1.45]
 * @param {number} [opts.kneeAngle=1.45]
 * @param {number} [opts.torsoLean=0.04]
 * @param {number} [opts.seatDrop=-0.36]
 */
export function poseSeated(person, opts = {}) {
  const {
    thighAngle = -1.45,
    kneeAngle = 1.45,
    torsoLean = 0.04,
    seatDrop = -0.36,
  } = opts;
  const u = person.userData;
  if (!u || !u.legL) return;

  u.hips.position.y = 0.88 + seatDrop;
  u.torsoPivot.position.y = 0.94 + seatDrop;
  u.torsoPivot.rotation.x = torsoLean;

  for (const leg of [u.legL, u.legR]) {
    leg.hipPivot.position.y = 0.88 + seatDrop;
    leg.hipPivot.rotation.x = thighAngle;
    leg.kneePivot.rotation.x = kneeAngle;
  }
}

/**
 * Set facial expression (`neutral`, `curious`, `happy`, `tense`, `shocked`, `clap`)
 * on a `createPerson` rig without mutating limb positions.
 *
 * @param {THREE.Group} person
 * @param {string} [mood='neutral']
 */
export function setExpression(person, mood = 'neutral') {
  const u = person.userData;
  if (!u || !u.browL) return;

  // Reset defaults
  u.browL.position.y = 0.236;
  u.browR.position.y = 0.236;
  u.browL.rotation.z = 0;
  u.browR.rotation.z = 0;
  u.eyeL.scale.set(1, 1, 1);
  u.eyeR.scale.set(1, 1, 1);
  u.mouth.scale.set(1, 1, 1);
  u.mouth.rotation.z = 0;

  if (mood === 'curious') {
    u.browL.position.y = 0.244;
    u.browL.rotation.z = 0.14;
    u.browR.rotation.z = -0.05;
    u.mouth.scale.set(0.7, 0.9, 1);
  } else if (mood === 'happy' || mood === 'clap') {
    u.browL.position.y = 0.244;
    u.browR.position.y = 0.244;
    u.mouth.scale.set(1.25, 1.4, 1);
  } else if (mood === 'tense') {
    u.browL.position.y = 0.228;
    u.browR.position.y = 0.228;
    u.browL.rotation.z = -0.22;
    u.browR.rotation.z = 0.22;
    u.mouth.scale.set(0.85, 0.75, 1);
  } else if (mood === 'shocked') {
    u.browL.position.y = 0.252;
    u.browR.position.y = 0.252;
    u.eyeL.scale.set(1.22, 1.35, 1);
    u.eyeR.scale.set(1.22, 1.35, 1);
    u.mouth.scale.set(0.75, 2.3, 1);
  }
}

const _ikShoulderPos = new THREE.Vector3();
const _ikLocalTarget = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikBendNormal = new THREE.Vector3();
const _ikElbowTarget = new THREE.Vector3();
const _ikMat = new THREE.Matrix4();
const _ikQuat = new THREE.Quaternion();

/**
 * Solve 2-bone analytical arm IK so `arm.hand` reaches `targetWorldPos`
 * while bending the elbow toward `poleOffsetWorld` (relative to shoulder).
 * Calls `updateMatrixWorld(true)` automatically so chained transforms stay exact.
 *
 * @param {THREE.Group} person
 * @param {'L'|'R'} side
 * @param {THREE.Vector3} targetWorldPos
 * @param {THREE.Vector3} [poleOffsetWorld]
 */
export function solveArmIK(person, side, targetWorldPos, poleOffsetWorld = new THREE.Vector3(0, -0.35, 0.35)) {
  const u = person.userData;
  const arm = side === 'L' ? u?.armL : u?.armR;
  if (!arm) return;

  person.updateMatrixWorld(true);
  const { shoulder, elbow, upperLen, foreLen } = arm;
  const parent = shoulder.parent;

  shoulder.getWorldPosition(_ikShoulderPos);
  _ikDir.subVectors(targetWorldPos, _ikShoulderPos);
  const rawDist = _ikDir.length();
  const minDist = Math.abs(upperLen - foreLen) + 0.02;
  const maxDist = upperLen + foreLen - 0.005;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  if (rawDist > 1e-5) _ikDir.multiplyScalar(1 / rawDist);
  else _ikDir.set(0, -1, 0);

  // Law of cosines for shoulder angle offset from target vector
  const cosA = THREE.MathUtils.clamp(
    (upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d),
    -1,
    1,
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Orthonormal bend axis perpendicular to target direction
  _ikPole.copy(poleOffsetWorld).normalize();
  _ikBendNormal.crossVectors(_ikDir, _ikPole);
  if (_ikBendNormal.lengthSq() < 1e-5) {
    _ikPole.set(side === 'L' ? -0.6 : 0.6, -0.4, 0.6).normalize();
    _ikBendNormal.crossVectors(_ikDir, _ikPole);
  }
  _ikBendNormal.normalize();
  const orthoPole = new THREE.Vector3().crossVectors(_ikBendNormal, _ikDir).normalize();

  // Elbow world position along upperLen
  _ikElbowTarget
    .copy(_ikShoulderPos)
    .addScaledVector(_ikDir, upperLen * cosA)
    .addScaledVector(orthoPole, upperLen * sinA);

  // Align shoulder local -Y axis toward _ikElbowTarget
  const upperWorldDir = new THREE.Vector3().subVectors(_ikElbowTarget, _ikShoulderPos).normalize();
  const parentWorldQuat = new THREE.Quaternion();
  parent.getWorldQuaternion(parentWorldQuat);

  const down = new THREE.Vector3(0, -1, 0);
  const shoulderWorldQuat = new THREE.Quaternion().setFromUnitVectors(down, upperWorldDir);
  // Apply twist so bend plane aligns with _ikBendNormal
  const elbowForward = new THREE.Vector3().subVectors(targetWorldPos, _ikElbowTarget).normalize();
  const localRight = new THREE.Vector3(1, 0, 0).applyQuaternion(shoulderWorldQuat);
  const desiredRight = new THREE.Vector3().crossVectors(upperWorldDir, elbowForward).normalize();
  if (desiredRight.lengthSq() > 1e-4) {
    const twistAngle = Math.atan2(
      desiredRight.dot(new THREE.Vector3().crossVectors(upperWorldDir, localRight)),
      desiredRight.dot(localRight),
    );
    const twistQ = new THREE.Quaternion().setFromAxisAngle(upperWorldDir, twistAngle);
    shoulderWorldQuat.premultiply(twistQ);
  }

  shoulder.quaternion.copy(parentWorldQuat).invert().multiply(shoulderWorldQuat);
  shoulder.updateMatrixWorld(true);

  // Orient elbow so forearm local -Y aims directly at targetWorldPos
  const elbowWorldPos = new THREE.Vector3();
  elbow.getWorldPosition(elbowWorldPos);
  const foreWorldDir = new THREE.Vector3().subVectors(targetWorldPos, elbowWorldPos).normalize();
  const shoulderNewWorldQuat = new THREE.Quaternion();
  shoulder.getWorldQuaternion(shoulderNewWorldQuat);
  _ikLocalTarget.copy(foreWorldDir).applyQuaternion(shoulderNewWorldQuat.invert());
  elbow.quaternion.setFromUnitVectors(down, _ikLocalTarget);
}

/**
 * Animate clapping hands in front of the character chest for outro sequences.
 *
 * @param {THREE.Group} person
 * @param {number} tSeconds - Global timeline time in seconds
 * @param {number} [rateHz=4.2]
 */
export function animateClapping(person, tSeconds, rateHz = 4.2) {
  const u = person.userData;
  if (!u || !u.torsoPivot) return;
  setExpression(person, 'clap');
  const s = Math.abs(Math.sin(tSeconds * Math.PI * rateHz));
  u.torsoPivot.rotation.x = 0.05;
  u.headPivot.rotation.x = -0.04 + 0.04 * s;
  u.armL.shoulder.rotation.set(-0.95, 0.25, 0.22 + 0.14 * s);
  u.armL.elbow.rotation.set(-1.35, 0, -0.35 - 0.18 * s);
  u.armR.shoulder.rotation.set(-0.95, -0.25, -0.22 - 0.14 * s);
  u.armR.elbow.rotation.set(-1.35, 0, 0.35 + 0.18 * s);
}
