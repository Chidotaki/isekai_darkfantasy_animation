/**
 * Phase 15: Exact Shared FK Kinematics, Blade-Contact Solver & Flexible Chain Physics
 * for the Tengen vs Gyutaro Minecraft Combat Benchmark.
 *
 * Mirrored strictly to `MinecraftSkinCharacter.tsx` (`MC_PX = 0.052`, `CHARACTER_V1_LOCK`).
 * Zero randomness / zero mutable global state — 100% deterministic from pose inputs.
 */
import {Euler, Matrix4, Quaternion, Vector3} from 'three';
import {CHARACTER_V1_LOCK, MC_PX, type MinecraftCharacterPose} from '../characterV1';

export type DuelFighterRole = 'A' | 'B';

export const DUEL_SCALE_A = CHARACTER_V1_LOCK.characters['duel-fighter-a'].scale; // 1.08
export const DUEL_SCALE_B = CHARACTER_V1_LOCK.characters['duel-fighter-b'].scale; // 0.96

// Weapon local-space landmarks relative to wrist grip `[0, -9.2 * MC_PX, 0]` inside arm group
export const CLEAVER_LOCAL = {
  chainAnchor: new Vector3(0, 0.02, -0.15),
  bladeBase: new Vector3(0, 0, 0.12),
  bladeMid: new Vector3(0, 0, 0.62),
  bladeTip: new Vector3(0, 0, 1.12),
} as const;

export const SICKLE_LOCAL = {
  bladeBase: new Vector3(0, 0.02, 0.08),
  bladeBend: new Vector3(0, 0.10, 0.44),
  bladeTip: new Vector3(0, 0.02, 0.82),
} as const;

export type WorldSegment = readonly [Vector3, Vector3];

export type FighterWorldKinematics = {
  readonly soleMinY: number;
  readonly soleR: Vector3;
  readonly soleL: Vector3;
  readonly torsoCenter: Vector3;
  readonly headCenter: Vector3;
  readonly wristR: Vector3;
  readonly wristL: Vector3;
  readonly chainAnchorR: Vector3;
  readonly chainAnchorL: Vector3;
  /** Primary contact test segments for right weapon. */
  readonly weaponSegmentsR: readonly WorldSegment[];
  /** Primary contact test segments for left weapon. */
  readonly weaponSegmentsL: readonly WorldSegment[];
  /** Right blade tip in world space (used for trail anchors). */
  readonly tipR: Vector3;
  /** Left blade tip in world space (used for trail anchors). */
  readonly tipL: Vector3;
};

const _euler = new Euler();
const _mRoot = new Matrix4();
const _mPelvisLeg = new Matrix4();
const _mUpper = new Matrix4();
const _mTmp = new Matrix4();
const _mTmp2 = new Matrix4();
const _qTmp = new Quaternion();
const _vPos = new Vector3();
const _vScale = new Vector3();

function composeLocal(x: number, y: number, z: number, rx: number, ry: number, rz: number, target: Matrix4): Matrix4 {
  _euler.set(rx, ry, rz, 'XYZ');
  _qTmp.setFromEuler(_euler);
  _vPos.set(x, y, z);
  _vScale.set(1, 1, 1);
  return target.compose(_vPos, _qTmp, _vScale);
}

function evalLegEnd(
  mPelvis: Matrix4,
  hipX: number,
  thighEuler: readonly [number, number, number],
  kneeX: number,
): {soleCenter: Vector3; minCornerY: number} {
  const mThigh = new Matrix4().multiplyMatrices(
    mPelvis,
    composeLocal(hipX, 0, 0, thighEuler[0], thighEuler[1], thighEuler[2], _mTmp),
  );
  const mKnee = mThigh.multiply(composeLocal(0, -6.0 * MC_PX, 0, kneeX, 0, 0, _mTmp2));
  const soleCenter = new Vector3(0, -6.0 * MC_PX, 0).applyMatrix4(mKnee);

  let minCornerY = soleCenter.y;
  const hw = 2.0 * MC_PX;
  const hd = 2.0 * MC_PX;
  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      const p = new Vector3(cx, -6.0 * MC_PX, cz).applyMatrix4(mKnee);
      if (p.y < minCornerY) minCornerY = p.y;
    }
  }
  return {soleCenter, minCornerY};
}

/**
 * Computes exact world positions of soles, torso/head collision capsules, wrists,
 * chain anchors, and blade segments mirroring `MinecraftSkinCharacter.tsx`.
 */
export function evalFighterWorldKinematics(
  pose: MinecraftCharacterPose,
  role: DuelFighterRole,
  scaleOverride?: number,
): FighterWorldKinematics {
  const scale = scaleOverride ?? (role === 'A' ? DUEL_SCALE_A : DUEL_SCALE_B);
  const pelvisY = 12.0 * MC_PX + pose.pelvisOffsetY;
  const pelvisX = pose.pelvisOffsetX ?? 0;
  const pelvisYaw = pose.pelvisYaw ?? 0;

  _euler.set(0, pose.yaw, 0, 'XYZ');
  _qTmp.setFromEuler(_euler);
  _vPos.set(pose.root[0], pose.root[1], pose.root[2]);
  _vScale.set(scale, scale, scale);
  _mRoot.compose(_vPos, _qTmp, _vScale);

  // Legs use [0, pelvisY, 0] with identity rotation in root space
  _mPelvisLeg.multiplyMatrices(_mRoot, composeLocal(0, pelvisY, 0, 0, 0, 0, _mTmp));
  const legR = evalLegEnd(_mPelvisLeg, -2.0 * MC_PX, pose.thighR, pose.kneeR);
  const legL = evalLegEnd(_mPelvisLeg, 2.0 * MC_PX, pose.thighL, pose.kneeL);
  const soleMinY = Math.min(legR.minCornerY, legL.minCornerY);

  // Upper body: pelvisX, pelvisY, torso rotation + pelvisYaw * 0.35
  _mUpper.multiplyMatrices(
    _mRoot,
    composeLocal(
      pelvisX,
      pelvisY,
      0,
      pose.torso[0],
      pose.torso[1] + pelvisYaw * 0.35,
      pose.torso[2],
      _mTmp,
    ),
  );

  const torsoCenter = new Vector3(0, 6.0 * MC_PX, 0).applyMatrix4(_mUpper);
  const mHead = new Matrix4().multiplyMatrices(
    _mUpper,
    composeLocal(0, 12.0 * MC_PX - 0.004, 0, pose.head[0], pose.head[1], pose.head[2], _mTmp),
  );
  const headCenter = new Vector3(0, 4.0 * MC_PX, 0).applyMatrix4(mHead);

  const evalArm = (isRight: boolean) => {
    const sx = isRight ? -6.0 * MC_PX : 6.0 * MC_PX;
    const armE = isRight ? pose.armR : pose.armL;
    const mArm = new Matrix4().multiplyMatrices(
      _mUpper,
      composeLocal(sx, 10.0 * MC_PX, 0, armE[0], armE[1], armE[2], _mTmp),
    );
    const mWrist = mArm.multiply(composeLocal(0, -9.2 * MC_PX, 0, 0, 0, 0, _mTmp2));
    const wrist = new Vector3(0, 0, 0).applyMatrix4(mWrist);

    if (role === 'A') {
      const anchor = CLEAVER_LOCAL.chainAnchor.clone().applyMatrix4(mWrist);
      const base = CLEAVER_LOCAL.bladeBase.clone().applyMatrix4(mWrist);
      const tip = CLEAVER_LOCAL.bladeTip.clone().applyMatrix4(mWrist);
      return {
        wrist,
        anchor,
        tip,
        segments: [[base, tip] as const],
      };
    }

    const base = SICKLE_LOCAL.bladeBase.clone().applyMatrix4(mWrist);
    const bend = SICKLE_LOCAL.bladeBend.clone().applyMatrix4(mWrist);
    const tip = SICKLE_LOCAL.bladeTip.clone().applyMatrix4(mWrist);
    return {
      wrist,
      anchor: wrist.clone(),
      tip,
      segments: [
        [base, bend] as const,
        [bend, tip] as const,
      ],
    };
  };

  const armR = evalArm(true);
  const armL = evalArm(false);

  return {
    soleMinY,
    soleR: legR.soleCenter,
    soleL: legL.soleCenter,
    torsoCenter,
    headCenter,
    wristR: armR.wrist,
    wristL: armL.wrist,
    chainAnchorR: armR.anchor,
    chainAnchorL: armL.anchor,
    weaponSegmentsR: armR.segments,
    weaponSegmentsL: armL.segments,
    tipR: armR.tip,
    tipL: armL.tip,
  };
}

export type ClosestSegmentResult = {
  readonly dist: number;
  readonly pointA: Vector3;
  readonly pointB: Vector3;
  readonly midpoint: Vector3;
};

/** Exact Ericson closest-points distance between two finite 3D line segments [a0,a1] and [b0,b1]. */
export function closestSegmentDistance(
  a0: Vector3,
  a1: Vector3,
  b0: Vector3,
  b1: Vector3,
): ClosestSegmentResult {
  const d1 = new Vector3().subVectors(a1, a0);
  const d2 = new Vector3().subVectors(b1, b0);
  const r = new Vector3().subVectors(a0, b0);
  const a = d1.dot(d1);
  const e = d2.dot(d2);
  const f = d2.dot(r);

  let s = 0;
  let t = 0;
  const EPS = 1e-8;

  if (a <= EPS && e <= EPS) {
    return {
      dist: a0.distanceTo(b0),
      pointA: a0.clone(),
      pointB: b0.clone(),
      midpoint: new Vector3().addVectors(a0, b0).multiplyScalar(0.5),
    };
  }
  if (a <= EPS) {
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = d1.dot(r);
    if (e <= EPS) {
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = d1.dot(d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }

  const pointA = a0.clone().addScaledVector(d1, s);
  const pointB = b0.clone().addScaledVector(d2, t);
  const dist = pointA.distanceTo(pointB);
  const midpoint = new Vector3().addVectors(pointA, pointB).multiplyScalar(0.5);
  return {dist, pointA, pointB, midpoint};
}

/** Finds closest distance across all segments of two weapons (handles curved multi-segment sickles). */
export function closestWeaponPairDistance(
  segsA: readonly WorldSegment[],
  segsB: readonly WorldSegment[],
): ClosestSegmentResult {
  let best: ClosestSegmentResult | null = null;
  for (const [a0, a1] of segsA) {
    for (const [b0, b1] of segsB) {
      const res = closestSegmentDistance(a0, a1, b0, b1);
      if (!best || res.dist < best.dist) best = res;
    }
  }
  return best!;
}

export type ChainSolution = {
  readonly points: readonly Vector3[];
  readonly totalLength: number;
  readonly stretchRatio: number;
  readonly minBodyClearance: number;
};

/**
 * Deterministic physics-inspired flexible chain solver connecting Fighter A's two cleaver hilts.
 * Computes slack catenary drape + velocity whip lag + torso/head capsule push-out so the chain
 * arcs behind shoulders or trails naturally without stiff bar look or chest clipping.
 */
export function computeFlexibleChainLinks(
  anchorR: Vector3,
  anchorL: Vector3,
  prevAnchorR: Vector3,
  prevAnchorL: Vector3,
  torsoCenter: Vector3,
  headCenter: Vector3,
  linkCount = 16,
  maxRestLength = 2.05,
): ChainSolution {
  const span = anchorR.distanceTo(anchorL);
  const slack = Math.max(0.06, Math.min(0.62, (maxRestLength - span) * 0.42));

  const velR = new Vector3().subVectors(anchorR, prevAnchorR);
  const velL = new Vector3().subVectors(anchorL, prevAnchorL);
  const avgVel = new Vector3().addVectors(velR, velL).multiplyScalar(0.5);
  // Clamp whip magnitude to avoid explosive outliers on cuts
  if (avgVel.length() > 0.25) avgVel.setLength(0.25);

  // Midpoint push back slightly behind torso when anchors pass across chest
  const midDirect = new Vector3().addVectors(anchorR, anchorL).multiplyScalar(0.5);
  const pushFromTorso = new Vector3().subVectors(midDirect, torsoCenter);
  pushFromTorso.y = 0;
  if (pushFromTorso.lengthSq() < 1e-4) pushFromTorso.set(0, 0, -1);
  pushFromTorso.normalize();

  const pts: Vector3[] = [];
  const N = linkCount; // N+1 points, N links
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const bell = Math.sin(Math.PI * t);
    const p = new Vector3().lerpVectors(anchorR, anchorL, t);
    // Natural gravity drape + backward whip lag opposite wrist motion
    p.y -= slack * bell * 0.92;
    p.addScaledVector(avgVel, -bell * 1.15);
    p.addScaledVector(pushFromTorso, slack * 0.28 * bell);
    // Keep above ground floor
    if (p.y < 0.08) p.y = 0.08;
    pts.push(p);
  }

  // Smooth spine capsule [spineBase -> headTop] keep-out so pushing out of head never pushes into torso
  const spineA = torsoCenter.clone().addScaledVector(new Vector3().subVectors(headCenter, torsoCenter), -0.45);
  const spineB = headCenter.clone();
  const spineAB = new Vector3().subVectors(spineB, spineA);
  const spineLenSq = Math.max(1e-5, spineAB.lengthSq());
  const capsuleRadius = 0.30;

  const closestOnSpine = (p: Vector3) => {
    const t = Math.max(0, Math.min(1, new Vector3().subVectors(p, spineA).dot(spineAB) / spineLenSq));
    return spineA.clone().addScaledVector(spineAB, t);
  };

  const projectPoint = (p: Vector3) => {
    const q = closestOnSpine(p);
    const diff = new Vector3().subVectors(p, q);
    const d = diff.length();
    if (d < capsuleRadius) {
      if (d > 1e-4) {
        p.copy(q).addScaledVector(diff, capsuleRadius / d);
      } else {
        p.copy(q).add(new Vector3(0, 0, -capsuleRadius));
      }
    }
    if (p.y < 0.08) p.y = 0.08;
  };

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < N; i++) {
      pts[i].lerp(
        new Vector3().addVectors(pts[i - 1], pts[i + 1]).multiplyScalar(0.5),
        0.30,
      );
      projectPoint(pts[i]);
    }
  }
  for (let i = 1; i < N; i++) {
    projectPoint(pts[i]);
  }

  let totalLength = 0;
  let minBodyClearance = Infinity;
  for (let i = 0; i < N; i++) {
    totalLength += pts[i].distanceTo(pts[i + 1]);
  }
  for (let i = 1; i < N; i++) {
    const p = pts[i];
    minBodyClearance = Math.min(minBodyClearance, p.distanceTo(closestOnSpine(p)));
  }

  return {
    points: pts,
    totalLength,
    stretchRatio: totalLength / Math.max(maxRestLength, span),
    minBodyClearance,
  };
}
