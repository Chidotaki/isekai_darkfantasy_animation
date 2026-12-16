import { type ReadonlyTransform, type Transform, mat4Compose, mat4Decompose, mat4Identity, mat4Multiply } from '../math/mat4.js';
import { type Quat, type ReadonlyQuat, quatMultiply, quatNormalize } from '../math/quat.js';
import { type ReadonlyVec3, type Vec3 } from '../math/vec3.js';

export const MC_PX = 0.052;

export const VOXEL_BONE_NAMES = [
  'Root',
  'Hips',
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'UpperArm_R',
  'Forearm_R',
  'Hand_R',
  'Weapon_R',
  'UpperArm_L',
  'Forearm_L',
  'Hand_L',
  'Weapon_L',
  'Thigh_R',
  'Calf_R',
  'Foot_R',
  'Thigh_L',
  'Calf_L',
  'Foot_L',
] as const;

export type VoxelBoneName = (typeof VOXEL_BONE_NAMES)[number];

export interface BoneJointLimit {
  readonly twistAxis: ReadonlyVec3;
  readonly maxSwingRad: number;
  readonly minTwistRad: number;
  readonly maxTwistRad: number;
  /** Optional single hinge axis constraint (e.g. knee/elbow positive flexion). */
  readonly hingeAxis?: ReadonlyVec3;
  readonly minHingeRad?: number;
  readonly maxHingeRad?: number;
}

export interface BoneDef {
  readonly index: number;
  readonly name: VoxelBoneName;
  readonly parentIndex: number;
  readonly restLocal: ReadonlyTransform;
  /** Approximate segment mass fraction (sums ~1.0 across body for CoM). */
  readonly mass: number;
  /** Offset from bone origin to segment center of mass in bone local space. */
  readonly comOffsetLocal: ReadonlyVec3;
  readonly collisionRadius: number;
  readonly limit: BoneJointLimit;
}

export interface VisualMeshSpec {
  readonly seamless?: 'sharp' | 'bevel' | 'smooth' | 'studio';
  readonly modelType: 'classic-4px';
  readonly skinResolution: readonly [number, number];
  readonly skinPath: string;
  readonly skinSha256: string;
  readonly concealNeckPeg: boolean;
  readonly twoSegmentLimbs: boolean;
}

export interface WeaponSocketSpec {
  readonly socketBone: VoxelBoneName;
  readonly weaponId: string;
  readonly gripOffsetLocal: ReadonlyVec3;
  readonly tipOffsetLocal: ReadonlyVec3;
  readonly bladeRadiusM: number;
  readonly skinPath: string;
}

export interface ControlRigSpec {
  readonly fkBones: readonly VoxelBoneName[];
  readonly ikChains: readonly {
    readonly id: string;
    readonly upper: VoxelBoneName;
    readonly mid: VoxelBoneName;
    readonly end: VoxelBoneName;
    readonly hingeLocal: ReadonlyVec3;
    readonly defaultPoleLocalOffset: ReadonlyVec3;
  }[];
  readonly lookAtBone: VoxelBoneName;
  readonly rootControlBone: VoxelBoneName;
}

export interface CharacterMetadata {
  readonly id: string;
  readonly displayName: string;
  readonly scale: number;
  readonly heightM: number;
  readonly footSoleOffsetY: number;
  readonly handReachM: number;
  readonly legReachM: number;
  readonly role: 'protagonist' | 'rival' | 'duelist' | 'npc';
}

export interface VoxelRigSpec {
  readonly metadata: CharacterMetadata;
  readonly visual: VisualMeshSpec;
  readonly bones: readonly BoneDef[];
  readonly boneIndexByName: ReadonlyMap<string, number>;
  readonly controlRig: ControlRigSpec;
  readonly weapons: readonly WeaponSocketSpec[];
}

function defaultJointLimit(name: VoxelBoneName): BoneJointLimit {
  const deg = (d: number): number => (d * Math.PI) / 180;
  switch (name) {
    case 'Root':
      return { twistAxis: [0, 1, 0], maxSwingRad: Math.PI, minTwistRad: -Math.PI, maxTwistRad: Math.PI };
    case 'Hips':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(70), minTwistRad: -Math.PI, maxTwistRad: Math.PI };
    case 'Spine':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(45), minTwistRad: deg(-45), maxTwistRad: deg(45) };
    case 'Chest':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(50), minTwistRad: deg(-55), maxTwistRad: deg(55) };
    case 'Neck':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(35), minTwistRad: deg(-40), maxTwistRad: deg(40) };
    case 'Head':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(55), minTwistRad: deg(-70), maxTwistRad: deg(70) };
    case 'UpperArm_R':
    case 'UpperArm_L':
      return { twistAxis: [0, -1, 0], maxSwingRad: deg(155), minTwistRad: deg(-110), maxTwistRad: deg(110) };
    case 'Forearm_R':
    case 'Forearm_L':
      return {
        twistAxis: [0, -1, 0],
        maxSwingRad: deg(150),
        minTwistRad: deg(-70),
        maxTwistRad: deg(70),
        hingeAxis: [1, 0, 0],
        minHingeRad: deg(-150),
        maxHingeRad: deg(10),
      };
    case 'Hand_R':
    case 'Hand_L':
      return { twistAxis: [0, -1, 0], maxSwingRad: deg(85), minTwistRad: deg(-100), maxTwistRad: deg(100) };
    case 'Weapon_R':
    case 'Weapon_L':
      return { twistAxis: [0, 1, 0], maxSwingRad: deg(40), minTwistRad: deg(-45), maxTwistRad: deg(45) };
    case 'Thigh_R':
    case 'Thigh_L':
      return { twistAxis: [0, -1, 0], maxSwingRad: deg(120), minTwistRad: deg(-55), maxTwistRad: deg(55) };
    case 'Calf_R':
    case 'Calf_L':
      return {
        twistAxis: [0, -1, 0],
        maxSwingRad: deg(145),
        minTwistRad: deg(-20),
        maxTwistRad: deg(20),
        hingeAxis: [1, 0, 0],
        minHingeRad: deg(-10),
        maxHingeRad: deg(145),
      };
    case 'Foot_R':
    case 'Foot_L':
      return { twistAxis: [0, 0, 1], maxSwingRad: deg(65), minTwistRad: deg(-35), maxTwistRad: deg(35) };
  }
}

export function buildVoxelSkeleton(scale: number): {
  bones: BoneDef[];
  byName: Map<string, number>;
} {
  const s = scale * MC_PX;
  const spec: Array<[VoxelBoneName, VoxelBoneName | null, Vec3, number, Vec3, number]> = [
    ['Root', null, [0, 0, 0], 0.0, [0, 0, 0], 0.02],
    ['Hips', 'Root', [0, 12 * s, 0], 0.16, [0, 2 * s, 0], 0.12 * scale],
    ['Spine', 'Hips', [0, 4 * s, 0], 0.14, [0, 2 * s, 0], 0.12 * scale],
    ['Chest', 'Spine', [0, 4 * s, 0], 0.18, [0, 2 * s, 0], 0.14 * scale],
    ['Neck', 'Chest', [0, 4 * s, 0], 0.02, [0, 0, 0], 0.06 * scale],
    ['Head', 'Neck', [0, 0.001 * scale, 0], 0.09, [0, 4 * s, 0], 0.21 * scale],
    ['UpperArm_R', 'Chest', [-6 * s, 2 * s, 0], 0.04, [0, -2 * s, 0], 0.105 * scale],
    ['Forearm_R', 'UpperArm_R', [0, -4 * s, 0], 0.03, [0, -2.5 * s, 0], 0.1 * scale],
    ['Hand_R', 'Forearm_R', [0, -5.2 * s, 0], 0.015, [0, -1 * s, 0], 0.08 * scale],
    ['Weapon_R', 'Hand_R', [0, 0, 0], 0.015, [0, 0, 0.35 * scale], 0.04 * scale],
    ['UpperArm_L', 'Chest', [6 * s, 2 * s, 0], 0.04, [0, -2 * s, 0], 0.105 * scale],
    ['Forearm_L', 'UpperArm_L', [0, -4 * s, 0], 0.03, [0, -2.5 * s, 0], 0.1 * scale],
    ['Hand_L', 'Forearm_L', [0, -5.2 * s, 0], 0.015, [0, -1 * s, 0], 0.08 * scale],
    ['Weapon_L', 'Hand_L', [0, 0, 0], 0.0, [0, 0, 0], 0.03 * scale],
    ['Thigh_R', 'Hips', [-2 * s, 0, 0], 0.08, [0, -3 * s, 0], 0.11 * scale],
    ['Calf_R', 'Thigh_R', [0, -6 * s, 0], 0.05, [0, -3 * s, 0], 0.105 * scale],
    ['Foot_R', 'Calf_R', [0, -6 * s, 0], 0.02, [0, 0, 1 * s], 0.08 * scale],
    ['Thigh_L', 'Hips', [2 * s, 0, 0], 0.08, [0, -3 * s, 0], 0.11 * scale],
    ['Calf_L', 'Thigh_L', [0, -6 * s, 0], 0.05, [0, -3 * s, 0], 0.105 * scale],
    ['Foot_L', 'Calf_L', [0, -6 * s, 0], 0.02, [0, 0, 1 * s], 0.08 * scale],
  ];

  const byName = new Map<string, number>();
  spec.forEach(([name], idx) => byName.set(name, idx));

  const bones: BoneDef[] = spec.map(([name, parentName, t, mass, comOffsetLocal, collisionRadius], index) => ({
    index,
    name,
    parentIndex: parentName ? (byName.get(parentName) ?? -1) : -1,
    restLocal: { t, q: [0, 0, 0, 1], s: [1, 1, 1] },
    mass,
    comOffsetLocal,
    collisionRadius,
    limit: defaultJointLimit(name),
  }));

  return { bones, byName };
}

export function createVoxelRigSpec(opts: {
  id: string;
  displayName: string;
  scale: number;
  skinPath: string;
  skinSha256: string;
  role: CharacterMetadata['role'];
  weapons?: readonly WeaponSocketSpec[];
}): VoxelRigSpec {
  const { bones, byName } = buildVoxelSkeleton(opts.scale);
  return {
    metadata: {
      id: opts.id,
      displayName: opts.displayName,
      scale: opts.scale,
      heightM: 32 * MC_PX * opts.scale,
      footSoleOffsetY: 0,
      handReachM: (4 + 5.2) * MC_PX * opts.scale,
      legReachM: (6 + 6) * MC_PX * opts.scale,
      role: opts.role,
    },
    visual: {
      modelType: 'classic-4px',
      skinResolution: [64, 64],
      skinPath: opts.skinPath,
      skinSha256: opts.skinSha256,
      concealNeckPeg: true,
      twoSegmentLimbs: true,
    },
    bones,
    boneIndexByName: byName,
    controlRig: {
      fkBones: VOXEL_BONE_NAMES,
      ikChains: [
        { id: 'leg_L', upper: 'Thigh_L', mid: 'Calf_L', end: 'Foot_L', hingeLocal: [1, 0, 0], defaultPoleLocalOffset: [0, 0, 1] },
        { id: 'leg_R', upper: 'Thigh_R', mid: 'Calf_R', end: 'Foot_R', hingeLocal: [1, 0, 0], defaultPoleLocalOffset: [0, 0, 1] },
        { id: 'arm_L', upper: 'UpperArm_L', mid: 'Forearm_L', end: 'Hand_L', hingeLocal: [-1, 0, 0], defaultPoleLocalOffset: [0, -0.3, -1] },
        { id: 'arm_R', upper: 'UpperArm_R', mid: 'Forearm_R', end: 'Hand_R', hingeLocal: [-1, 0, 0], defaultPoleLocalOffset: [0, -0.3, -1] },
      ],
      lookAtBone: 'Head',
      rootControlBone: 'Root',
    },
    weapons: opts.weapons ?? [],
  };
}

/** Approved Character Design V1 preset for Asakura Yuu (exact locked 64x64 skin). */
export function createYuuVoxelRig(): VoxelRigSpec {
  return createVoxelRigSpec({
    id: 'asakura-yuu',
    displayName: 'Asakura Yuu',
    scale: 1.0,
    skinPath: 'out/threejs-voxel-poc/public/assets/voxel-skins/asakura-yuu.png',
    skinSha256: '3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A',
    role: 'protagonist',
    weapons: [
      {
        socketBone: 'Weapon_R',
        weaponId: 'yuu-azure-edge',
        gripOffsetLocal: [0, 0, 3.22 * MC_PX],
        tipOffsetLocal: [0, 0, 0.94],
        bladeRadiusM: 0.032,
        skinPath: 'out/project-ekza-validation/assets/yuu-sword.png',
      },
    ],
  });
}

/** Approved Character Design V1 preset for Tachibana Kairyu (exact locked 64x64 skin). */
export function createKairyuVoxelRig(): VoxelRigSpec {
  return createVoxelRigSpec({
    id: 'tachibana-kairyu',
    displayName: 'Tachibana Kairyu',
    scale: 1.02,
    skinPath: 'out/threejs-voxel-poc/public/assets/voxel-skins/tachibana-kairyu.png',
    skinSha256: '3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7',
    role: 'rival',
    weapons: [
      {
        socketBone: 'Weapon_R',
        weaponId: 'kairyu-crimson-sabre',
        gripOffsetLocal: [0, 0, 3.22 * MC_PX * 1.02],
        tipOffsetLocal: [0, 0, 0.92],
        bladeRadiusM: 0.032,
        skinPath: 'out/project-ekza-validation/assets/kairyu-blade.png',
      },
    ],
  });
}

/**
 * Stateful, allocation-friendly forward-kinematics PoseBuffer with dirty-flag world cache.
 */
export class PoseBuffer {
  public readonly rig: VoxelRigSpec;
  public readonly localT: Float64Array;
  public readonly localQ: Float64Array;
  public readonly localS: Float64Array;
  public readonly worldMat: Float64Array;
  private readonly worldXfCache: Transform[] = [];
  private dirty = true;
  public fkEvalCount = 0;

  constructor(rig: VoxelRigSpec) {
    this.rig = rig;
    const n = rig.bones.length;
    this.localT = new Float64Array(n * 3);
    this.localQ = new Float64Array(n * 4);
    this.localS = new Float64Array(n * 3);
    this.worldMat = new Float64Array(n * 16);
    for (let i = 0; i < n; i++) {
      this.worldXfCache.push({ t: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] });
    }
    this.resetToBind();
  }

  public resetToBind(): void {
    for (const b of this.rig.bones) {
      const i3 = b.index * 3;
      const i4 = b.index * 4;
      this.localT[i3] = b.restLocal.t[0];
      this.localT[i3 + 1] = b.restLocal.t[1];
      this.localT[i3 + 2] = b.restLocal.t[2];
      this.localQ[i4] = b.restLocal.q[0];
      this.localQ[i4 + 1] = b.restLocal.q[1];
      this.localQ[i4 + 2] = b.restLocal.q[2];
      this.localQ[i4 + 3] = b.restLocal.q[3];
      this.localS[i3] = b.restLocal.s[0];
      this.localS[i3 + 1] = b.restLocal.s[1];
      this.localS[i3 + 2] = b.restLocal.s[2];
    }
    this.dirty = true;
  }

  public markDirty(): void {
    this.dirty = true;
  }

  public isDirty(): boolean {
    return this.dirty;
  }

  public indexOf(boneName: string): number {
    const idx = this.rig.boneIndexByName.get(boneName);
    if (idx === undefined) throw new Error(`Unknown bone '${boneName}' in rig '${this.rig.metadata.id}'`);
    return idx;
  }

  public getLocalPos(idx: number): Vec3 {
    const o = idx * 3;
    return [this.localT[o]!, this.localT[o + 1]!, this.localT[o + 2]!];
  }

  public getLocalQuat(idx: number): Quat {
    const o = idx * 4;
    return [this.localQ[o]!, this.localQ[o + 1]!, this.localQ[o + 2]!, this.localQ[o + 3]!];
  }

  public getLocalScale(idx: number): Vec3 {
    const o = idx * 3;
    return [this.localS[o]!, this.localS[o + 1]!, this.localS[o + 2]!];
  }

  public setLocalPos(idx: number, t: ReadonlyVec3): void {
    const o = idx * 3;
    this.localT[o] = t[0];
    this.localT[o + 1] = t[1];
    this.localT[o + 2] = t[2];
    this.dirty = true;
  }

  public setLocalQuat(idx: number, q: ReadonlyQuat): void {
    const nq = quatNormalize(q);
    const o = idx * 4;
    this.localQ[o] = nq[0];
    this.localQ[o + 1] = nq[1];
    this.localQ[o + 2] = nq[2];
    this.localQ[o + 3] = nq[3];
    this.dirty = true;
  }

  public applyLocalDeltaQuat(idx: number, dq: ReadonlyQuat): void {
    this.setLocalQuat(idx, quatMultiply(this.getLocalQuat(idx), dq));
  }

  public evaluateFK(force = false): void {
    if (!this.dirty && !force) return;
    const localM = new Float64Array(16);
    const parentM = new Float64Array(16);
    const outM = new Float64Array(16);

    for (const b of this.rig.bones) {
      const i = b.index;
      mat4Compose(
        {
          t: this.getLocalPos(i),
          q: this.getLocalQuat(i),
          s: this.getLocalScale(i),
        },
        localM,
      );
      if (b.parentIndex === -1) {
        this.worldMat.set(localM, i * 16);
      } else {
        parentM.set(this.worldMat.subarray(b.parentIndex * 16, b.parentIndex * 16 + 16));
        mat4Multiply(parentM, localM, outM);
        this.worldMat.set(outM, i * 16);
      }
      const xf = mat4Decompose(this.worldMat.subarray(i * 16, i * 16 + 16));
      this.worldXfCache[i] = xf;
    }
    this.dirty = false;
    this.fkEvalCount++;
  }

  public getWorldMatrix(idx: number): Float64Array {
    this.evaluateFK();
    return this.worldMat.slice(idx * 16, idx * 16 + 16);
  }

  public getWorldTransform(idx: number): Transform {
    this.evaluateFK();
    const c = this.worldXfCache[idx]!;
    return {
      t: [c.t[0], c.t[1], c.t[2]],
      q: [c.q[0], c.q[1], c.q[2], c.q[3]],
      s: [c.s[0], c.s[1], c.s[2]],
    };
  }

  public getWorldPos(boneName: string): Vec3 {
    const idx = this.indexOf(boneName);
    return this.getWorldTransform(idx).t;
  }

  public getWorldQuat(boneName: string): Quat {
    const idx = this.indexOf(boneName);
    return this.getWorldTransform(idx).q;
  }

  public clone(): PoseBuffer {
    const p = new PoseBuffer(this.rig);
    p.localT.set(this.localT);
    p.localQ.set(this.localQ);
    p.localS.set(this.localS);
    p.worldMat.set(this.worldMat);
    for (let i = 0; i < this.worldXfCache.length; i++) {
      const src = this.worldXfCache[i]!;
      p.worldXfCache[i] = {
        t: [src.t[0], src.t[1], src.t[2]],
        q: [src.q[0], src.q[1], src.q[2], src.q[3]],
        s: [src.s[0], src.s[1], src.s[2]],
      };
    }
    p.dirty = this.dirty;
    return p;
  }

  public copyFrom(other: PoseBuffer): void {
    this.localT.set(other.localT);
    this.localQ.set(other.localQ);
    this.localS.set(other.localS);
    this.dirty = true;
  }
}

export function createIdentityMat(): Float64Array {
  return mat4Identity();
}
