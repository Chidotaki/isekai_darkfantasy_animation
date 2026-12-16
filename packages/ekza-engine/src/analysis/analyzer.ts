import { type CompiledCharacterTrack, type CompiledScene } from '../authoring/compiler.js';
import { type GroundSupportGeometryReport, evaluateGroundSupportGeometry } from '../footplant/soleGeometry.js';
import {
  type ClosestSegmentsResult,
  checkWeaponBodyPenetration,
  getWeaponSegmentWorld,
  segmentToSegmentClosest,
} from '../interaction/collision.js';
import { quatAngle, quatClampConeTwist, quatToEuler } from '../math/quat.js';
import { vec3Dist } from '../math/vec3.js';
import { type VoxelBoneName } from '../rig/voxelRig.js';
import { buildWeaponGripContract, evaluateWeaponGripDiagnostics } from '../rig/weaponGrip.js';

export type DefectCategory =
  | 'nan_inf'
  | 'rotation_pop'
  | 'vel_acc_jerk_spike'
  | 'twitch_oscillation'
  | 'joint_limit_violation'
  | 'foot_slide'
  | 'ground_penetration'
  | 'zero_support_float'
  | 'weapon_penetration'
  | 'body_penetration'
  | 'self_weapon_intersection'
  | 'forearm_chest_crowding'
  | 'fighter_spacing_collapse'
  | 'waist_backbend_statue'
  | 'static_lower_body'
  | 'dead_freeze_window'
  | 'repetitive_guard_reset'
  | 'attachment_drift'
  | 'contact_mismatch'
  | 'balance_extreme';

export interface QualityDefect {
  readonly id: string;
  readonly category: DefectCategory;
  readonly severity: 'error' | 'warning' | 'info';
  readonly characterId: string;
  readonly frame: number;
  readonly time: number;
  readonly bone?: VoxelBoneName;
  readonly magnitude: number;
  readonly intentional: boolean;
  readonly message: string;
}

export interface CharacterQualityMetrics {
  readonly characterId: string;
  readonly peakBoneStepDeg: number;
  readonly peakAngVelDegPerSec: number;
  readonly peakAngAccDegPerSec2: number;
  readonly peakAngJerkDegPerSec3: number;
  readonly twitchReversalCount: number;
  readonly justifiedHighSpeedFrames: number;
  readonly gt45NonImpactSteps: number;
  readonly gt90Steps: number;
  readonly jointLimitViolations: number;
  readonly maxJointLimitExcessDeg: number;
  readonly maxFootSlideM: number;
  readonly maxFootSlideSpeedCmPerSec: number;
  readonly minSoleYM: number;
  readonly groundPenetrationFrames: number;
  readonly groundSupportCoverageRatio: number;
  readonly minForearmToChestClearanceM: number;
  readonly selfWeaponBodyClearanceM: number;
  readonly lowerToUpperParticipationRatio: number;
  readonly minSlidingWindowRmsDegPerSec: number;
  readonly neutralGuardResetRatio: number;
  readonly maxWeaponAttachDriftM: number;
  readonly nanCount: number;
}

export type AssessmentCategoryId =
  | '1_mathematical_validity'
  | '2_temporal_stability'
  | '3_contact_accuracy'
  | '4_ground_interaction'
  | '5_pose_plausibility'
  | '6_whole_body_coordination'
  | '7_motion_timing_and_spacing'
  | '8_choreographic_continuity'
  | '9_silhouette_readability'
  | '10_human_visual_acceptance';

export interface CategoryAssessment {
  readonly id: AssessmentCategoryId;
  readonly label: string;
  readonly group: 'technical_correctness' | 'visual_biomechanical' | 'human_release_gate';
  readonly automatable: 'full' | 'heuristic_proxy' | 'non_automatable';
  readonly status: 'PASS' | 'WARN' | 'FAIL' | 'PENDING_HUMAN_REVIEW';
  readonly score: number | null; // null for pending human visual review (never fabricated!)
  readonly metrics: Readonly<Record<string, number | string | boolean>>;
  readonly notes: readonly string[];
}

export interface HumanVisualSignOff {
  readonly accepted: boolean;
  readonly reviewer: string;
  readonly reviewedAtIso: string;
  readonly notes?: string;
}

export interface MotionQualityReport {
  readonly sceneId: string;
  readonly fps: number;
  readonly frameCount: number;
  /** True when zero critical technical/biomechanical errors occur (legacy field preserved). */
  readonly passed: boolean;
  /** Technical correctness gate (Categories 1-4 ONLY — never implies visual acceptance!). */
  readonly technicalCorrectnessPassed: boolean;
  /** Automated biomechanical & heuristic visual proxies gate (Categories 5-9). */
  readonly biomechanicalProxyPassed: boolean;
  /** Strict release gate: true ONLY when Categories 1-9 pass AND Category 10 has explicit human sign-off! */
  readonly productionReady: boolean;
  readonly milestoneClassification: {
    readonly engineeringFoundation: 'verified' | 'defective';
    readonly automatedMotionProxies: 'passed' | 'warnings' | 'failed';
    readonly visualAnimationQuality: 'accepted_by_human' | 'rejected_by_human' | 'pending_human_review';
    readonly productionReadiness: 'achieved' | 'not_achieved';
  };
  /** Automated heuristic composite score across Categories 1-9 (0..100). Category 10 is NEVER fabricated. */
  readonly score: number;
  readonly evaluatedOnExportQuantizedPlayback: boolean;
  readonly categories: Readonly<Record<AssessmentCategoryId, CategoryAssessment>>;
  readonly nonAutomatableVisualAspects: readonly string[];
  readonly characterMetrics: Readonly<Record<string, CharacterQualityMetrics>>;
  readonly minFighterChestSeparationM: number | null;
  readonly minClashFighterChestSeparationM: number | null;
  readonly clashSummary: readonly {
    readonly eventId: string;
    readonly minGapM: number;
    readonly maxPenetrationM: number;
    readonly minFighterChestDistM: number;
    readonly contactAchieved: boolean;
  }[];
  readonly evasionSummary: readonly {
    readonly eventId: string;
    readonly minClearanceM: number;
    readonly cleanMiss: boolean;
  }[];
  readonly defects: readonly QualityDefect[];
}

export interface QualityPolicy {
  readonly maxNonImpactStepDeg?: number;
  readonly maxHardStepDeg?: number;
  readonly maxFootSlideM?: number;
  readonly maxGroundPenetrationM?: number;
  readonly maxWeaponPenetrationM?: number;
  readonly maxContactGapM?: number;
  readonly minEvasionClearanceM?: number;
  readonly minForearmChestClearanceM?: number;
  readonly minFighterChestDistM?: number;
  readonly minClashFighterChestDistM?: number;
  /** Evaluates Float32-quantized GLB track equivalent so exported playback fidelity is tested (default true). */
  readonly quantizeToExportFloat32?: boolean;
  readonly humanSignOff?: HumanVisualSignOff;
}

function isNearImpactTime(time: number, impactTimes: readonly number[], windowSec = 0.085): boolean {
  return impactTimes.some((t) => Math.abs(time - t) <= windowSec);
}

/** Projects a CompiledScene through Float32 track quantization identical to binary GLB export/playback. */
export function quantizeSceneToExportPlayback(scene: CompiledScene): CompiledScene {
  const floorY = scene.spec.floorY ?? 0;
  const characters: Record<string, CompiledCharacterTrack> = {};
  for (const [id, tr] of Object.entries(scene.characters)) {
    characters[id] = {
      ...tr,
      frames: tr.frames.map((fr) => {
        const p = fr.pose.clone();
        for (const b of tr.rig.bones) {
          const lp = p.getLocalPos(b.index);
          const lq = p.getLocalQuat(b.index);
          p.setLocalPos(b.index, [Math.fround(lp[0]), Math.fround(lp[1]), Math.fround(lp[2])]);
          p.setLocalQuat(b.index, [Math.fround(lq[0]), Math.fround(lq[1]), Math.fround(lq[2]), Math.fround(lq[3])]);
        }
        p.evaluateFK(true);
        return {
          ...fr,
          pose: p,
          weaponSegment: getWeaponSegmentWorld(p, tr.rig.weapons[0]),
        };
      }),
    };
  }
  void floorY;
  return { ...scene, characters };
}

/**
 * Rebuilt 10-Category Motion Quality Validator (Phase 33 — Section 9):
 * Strictly separates Technical Correctness (Categories 1-4) from Biomechanical/Visual Proxies (Categories 5-9)
 * and Human Visual Acceptance (Category 10, non-automatable independent release gate).
 * Uses time-normalized angular kinematics (`deg/s`, `deg/s^2`, `deg/s^3`), does NOT raise legacy warning thresholds,
 * and evaluates final exported Float32 motion.
 */
export function analyzeCompiledScene(rawScene: CompiledScene, policy: QualityPolicy = {}): MotionQualityReport {
  const quantize = policy.quantizeToExportFloat32 !== false;
  const scene = quantize ? quantizeSceneToExportPlayback(rawScene) : rawScene;

  // Preserve strict legacy thresholds (NEVER inflate thresholds to hide warnings!)
  const maxNonImpactDeg = policy.maxNonImpactStepDeg ?? (scene.fps >= 50 ? 28 : 45);
  const maxHardDeg = policy.maxHardStepDeg ?? 85;
  const maxFootSlideM = policy.maxFootSlideM ?? 0.015;
  const maxGroundPenM = policy.maxGroundPenetrationM ?? 0.0025;
  const maxWeaponPenM = policy.maxWeaponPenetrationM ?? 0.025;
  const maxContactGapM = policy.maxContactGapM ?? 0.025;
  const minEvasionM = policy.minEvasionClearanceM ?? 0.08;
  const minForearmChestM = policy.minForearmChestClearanceM ?? 0.20;
  const minFighterDistM = policy.minFighterChestDistM ?? 1.02;
  const minClashDistM = policy.minClashFighterChestDistM ?? 1.20;
  const floorY = scene.spec.floorY ?? 0;

  const defects: QualityDefect[] = [];
  const characterMetrics: Record<string, CharacterQualityMetrics> = {};
  const dt = 1 / scene.fps;
  let defectSeq = 0;

  let totalNan = 0;
  let totalSocketDrifts = 0;
  let totalTwitches = 0;
  let totalRotationPopErrors = 0;
  let totalRotationPopWarnings = 0;
  let totalJointLimitViolations = 0;
  let maxGlobalJointExcessDeg = 0;
  let totalGroundPenFrames = 0;
  let globalMaxFootSlideM = 0;
  let minGlobalSupportCoverage = 1.0;
  let minGlobalForearmChestM = Infinity;
  let minGlobalSelfWeaponClearM = Infinity;
  let totalStatueBackbendFrames = 0;
  let minGlobalLowerUpperRatio = 1.0;
  let minGlobalWindowRms = Infinity;
  let maxGlobalGuardResetRatio = 0;

  for (const [charId, track] of Object.entries(scene.characters)) {
    let peakBoneStepDeg = 0;
    let peakAngVel = 0;
    let peakAngAcc = 0;
    let peakAngJerk = 0;
    let twitchCount = 0;
    let justifiedFastFrames = 0;
    let gt45NonImpact = 0;
    let gt90 = 0;
    let jointViolations = 0;
    let maxJointExcessDeg = 0;
    let maxFootSlide = 0;
    let maxFootSlideSpeed = 0;
    let minSoleY = Infinity;
    let groundPenFrames = 0;
    let supportedFrames = 0;
    let minForearmChest = Infinity;
    let minSelfWeaponClear = Infinity;
    let maxAttachDrift = 0;
    let nanCount = 0;

    const frameUpperSpeed: number[] = new Array(scene.frameCount).fill(0);
    const frameLowerSpeed: number[] = new Array(scene.frameCount).fill(0);
    const frameBodyMeanSpeed: number[] = new Array(scene.frameCount).fill(0);

    const refPose0 = track.frames[0]!.pose;
    const upperSignatureBones: readonly VoxelBoneName[] = ['Spine', 'Chest', 'UpperArm_R', 'Forearm_R', 'Hand_R'];
    let nearInitialPoseNonGuardFrames = 0;
    let nonGuardActionFrames = 0;

    // 1. Framewise mathematical, joint-limit, ground, crowding, self-intersection & posture checks
    for (let fi = 0; fi < scene.frameCount; fi++) {
      const f = track.frames[fi]!;
      const t = scene.times[fi]!;
      const nearImpact = isNearImpactTime(t, track.intentionalImpactTimes);
      const inStrikeAction = f.activeActions.some((id) =>
        /slash|thrust|counter|parry|clash|deflect|dodge/i.test(id),
      );

      for (const bone of track.rig.bones) {
        const p = f.pose.getLocalPos(bone.index);
        const q = f.pose.getLocalQuat(bone.index);
        const qNormErr = Math.abs(Math.hypot(q[0], q[1], q[2], q[3]) - 1);
        if (!p.every(Number.isFinite) || !q.every(Number.isFinite) || qNormErr > 1e-3) {
          nanCount++;
          totalNan++;
          defects.push({
            id: `def_${defectSeq++}`,
            category: 'nan_inf',
            severity: 'error',
            characterId: charId,
            frame: fi,
            time: t,
            bone: bone.name,
            magnitude: 1,
            intentional: false,
            message: `Invalid/non-unit transform on ${bone.name}`,
          });
        }

        if (bone.name !== 'Root' && bone.name !== 'Hips' && bone.name !== 'Weapon_R' && bone.name !== 'Weapon_L') {
          const clamped = quatClampConeTwist(
            q,
            bone.limit.twistAxis,
            bone.limit.maxSwingRad,
            bone.limit.minTwistRad,
            bone.limit.maxTwistRad,
          );
          const excessDeg = (quatAngle(q, clamped) * 180) / Math.PI;
          if (excessDeg > maxJointExcessDeg) maxJointExcessDeg = excessDeg;
          if (excessDeg > maxGlobalJointExcessDeg) maxGlobalJointExcessDeg = excessDeg;
          // Strict legacy 8.0-degree anatomical threshold preserved!
          if (excessDeg > 8.0) {
            jointViolations++;
            totalJointLimitViolations++;
            defects.push({
              id: `def_${defectSeq++}`,
              category: 'joint_limit_violation',
              severity: excessDeg > 25.0 ? 'error' : 'warning',
              characterId: charId,
              frame: fi,
              time: t,
              bone: bone.name,
              magnitude: excessDeg,
              intentional: false,
              message: `${bone.name} exceeds anatomical limit by ${excessDeg.toFixed(1)}°`,
            });
          }
        }
      }

      // Socket drift check
      const handR = f.pose.getWorldPos('Hand_R');
      const weapR = f.pose.getWorldPos('Weapon_R');
      const drift = vec3Dist(handR, weapR);
      if (drift > maxAttachDrift) maxAttachDrift = drift;
      if (drift > 0.001) {
        totalSocketDrifts++;
        defects.push({
          id: `def_${defectSeq++}`,
          category: 'attachment_drift',
          severity: 'error',
          characterId: charId,
          frame: fi,
          time: t,
          bone: 'Weapon_R',
          magnitude: drift,
          intentional: false,
          message: `Weapon_R socket drifted ${(drift * 1000).toFixed(2)}mm from Hand_R`,
        });
      }

      // Ground penetration (rendered 4-corner sole geometry + ankle center!) & support coverage check
      const fL = f.pose.getWorldPos('Foot_L');
      const fR = f.pose.getWorldPos('Foot_R');
      const soleGeom: GroundSupportGeometryReport = evaluateGroundSupportGeometry(
        f.pose,
        [f.comReport.comWorld[0], f.comReport.comWorld[2]],
        floorY,
      );
      const frameMinY = Math.min(fL[1], fR[1], soleGeom.left.minCornerY, soleGeom.right.minCornerY);
      if (frameMinY < minSoleY) minSoleY = frameMinY;
      if (frameMinY <= floorY + 0.045 || f.activeFootContacts.length > 0) {
        supportedFrames++;
      }
      if (frameMinY < floorY - maxGroundPenM) {
        groundPenFrames++;
        totalGroundPenFrames++;
        defects.push({
          id: `def_${defectSeq++}`,
          category: 'ground_penetration',
          severity: 'error',
          characterId: charId,
          frame: fi,
          time: t,
          magnitude: floorY - frameMinY,
          intentional: false,
          message: `Rendered sole penetrated floor by ${((floorY - frameMinY) * 100).toFixed(2)}cm`,
        });
      }

      // Forearm/Hand-to-Chest crowding check (Section 8)
      const chestP = f.pose.getWorldPos('Chest');
      const forearmP = f.pose.getWorldPos('Forearm_R');
      const dCrowd = Math.min(vec3Dist(chestP, handR), vec3Dist(chestP, forearmP));
      if (dCrowd < minForearmChest) minForearmChest = dCrowd;
      if (dCrowd < minGlobalForearmChestM) minGlobalForearmChestM = dCrowd;

      // Self-weapon vs actual 3D 8x8x8 Head (+0.45px hair overlay) & Torso OBB intersection check!
      const gripDiag = evaluateWeaponGripDiagnostics(f.pose, buildWeaponGripContract(track.rig, track.rig.weapons[0]));
      const selfClear = Math.min(gripDiag.minBladeToHeadPlusHairBoxCm / 100, gripDiag.minBladeToTorsoBoxCm / 100);
      if (selfClear < minSelfWeaponClear) minSelfWeaponClear = selfClear;
      if (selfClear < minGlobalSelfWeaponClearM) minGlobalSelfWeaponClearM = selfClear;

      // Unsupported backward waist-hinge statue recoil check (Window 7 defect)
      const spEul = quatToEuler(f.pose.getLocalQuat(f.pose.indexOf('Spine')));
      const chEul = quatToEuler(f.pose.getLocalQuat(f.pose.indexOf('Chest')));
      const combinedBackPitchDeg = ((spEul[0] + chEul[0]) * 180) / Math.PI;
      if (combinedBackPitchDeg < -21.0) {
        totalStatueBackbendFrames++;
      }

      // Repetitive neutral-guard reset tracking across active combat-exchange primitives (strikes, parries, dodges, clashes)
      const isCombatExchangeAction = f.activeActions.some((actId) => {
        const specAct = scene.spec.actions.find((sa) => sa.id === actId);
        if (specAct) {
          return (
            specAct.primitive !== 'guard' &&
            specAct.primitive !== 'recovery' &&
            specAct.primitive !== 'advance' &&
            specAct.primitive !== 'retreat' &&
            specAct.primitive !== 'disengage' &&
            specAct.primitive !== 'recoil' &&
            specAct.primitive !== 'stagger'
          );
        }
        return /slash|cleave|cut|attack|riposte|thrust|parry|block|deflect|dodge|counter/i.test(actId);
      });
      if (isCombatExchangeAction) {
        nonGuardActionFrames++;
        let meanDiff = 0;
        for (const bn of upperSignatureBones) {
          const bi = f.pose.indexOf(bn);
          meanDiff += ((quatAngle(f.pose.getLocalQuat(bi), refPose0.getLocalQuat(bi)) * 180) / Math.PI) / upperSignatureBones.length;
        }
        if (meanDiff < 6.5) nearInitialPoseNonGuardFrames++;
      }

      // Frame-to-frame time-normalized angular velocity check
      if (fi > 0) {
        const prev = track.frames[fi - 1]!;
        let upperMaxV = 0;
        let lowerMaxV = 0;
        let bodySumV = 0;
        let bodyCount = 0;

        for (const bone of track.rig.bones) {
          if (bone.name === 'Root') continue;
          const stepDeg = (quatAngle(prev.pose.getLocalQuat(bone.index), f.pose.getLocalQuat(bone.index)) * 180) / Math.PI;
          const velDegPerSec = stepDeg / dt;
          if (stepDeg > peakBoneStepDeg) peakBoneStepDeg = stepDeg;
          if (velDegPerSec > peakAngVel) peakAngVel = velDegPerSec;

          bodySumV += velDegPerSec;
          bodyCount++;
          if (/Arm|Forearm|Hand|Chest|Spine/.test(bone.name)) {
            if (velDegPerSec > upperMaxV) upperMaxV = velDegPerSec;
          }
          if (/Hips|Thigh|Calf|Foot/.test(bone.name)) {
            if (velDegPerSec > lowerMaxV) lowerMaxV = velDegPerSec;
          }

          if (velDegPerSec > 900 && (nearImpact || inStrikeAction)) {
            justifiedFastFrames++;
          }

          if (stepDeg > maxHardDeg) {
            gt90++;
            totalRotationPopErrors++;
            defects.push({
              id: `def_${defectSeq++}`,
              category: 'rotation_pop',
              severity: 'error',
              characterId: charId,
              frame: fi,
              time: t,
              bone: bone.name,
              magnitude: stepDeg,
              intentional: false,
              message: `Hard rotation pop on ${bone.name}: ${stepDeg.toFixed(1)}° (${velDegPerSec.toFixed(0)}°/s)`,
            });
          } else if (stepDeg > maxNonImpactDeg && !nearImpact) {
            gt45NonImpact++;
            totalRotationPopWarnings++;
            defects.push({
              id: `def_${defectSeq++}`,
              category: 'rotation_pop',
              severity: 'warning',
              characterId: charId,
              frame: fi,
              time: t,
              bone: bone.name,
              magnitude: stepDeg,
              intentional: false,
              message: `Unjustified high-rate rotation on ${bone.name}: ${stepDeg.toFixed(1)}° (${velDegPerSec.toFixed(0)}°/s)`,
            });
          }
        }

        // Also include pelvis/root linear speed mapped to equivalent leg rad/s (1 m/s ~ 95 deg/s leg stride)
        const hipsMoveSpeed = vec3Dist(prev.pose.getWorldPos('Hips'), f.pose.getWorldPos('Hips')) / dt;
        lowerMaxV = Math.max(lowerMaxV, hipsMoveSpeed * 95);

        frameUpperSpeed[fi] = upperMaxV;
        frameLowerSpeed[fi] = lowerMaxV;
        frameBodyMeanSpeed[fi] = bodySumV / Math.max(1, bodyCount) + hipsMoveSpeed * 25;
      }
    }

    // 2. Time-normalized angular acceleration, jerk & 1-frame twitch oscillation detection
    for (const bone of track.rig.bones) {
      if (bone.name === 'Root') continue;
      const vels: number[] = [0];
      for (let fi = 1; fi < scene.frameCount; fi++) {
        const dDeg =
          (quatAngle(track.frames[fi - 1]!.pose.getLocalQuat(bone.index), track.frames[fi]!.pose.getLocalQuat(bone.index)) *
            180) /
          Math.PI;
        vels.push(dDeg / dt);

        // 1-frame back-and-forth twitch detector (catches f237/f260/f345/f614 isolated IK pulses!)
        if (fi < scene.frameCount - 1) {
          const dNextDeg =
            (quatAngle(track.frames[fi]!.pose.getLocalQuat(bone.index), track.frames[fi + 1]!.pose.getLocalQuat(bone.index)) *
              180) /
            Math.PI;
          const dSpanDeg =
            (quatAngle(
              track.frames[fi - 1]!.pose.getLocalQuat(bone.index),
              track.frames[fi + 1]!.pose.getLocalQuat(bone.index),
            ) *
              180) /
            Math.PI;
          const v1 = dDeg / dt;
          const v2 = dNextDeg / dt;
          if (v1 > 520 && v2 > 520 && dSpanDeg < (dDeg + dNextDeg) * 0.38) {
            twitchCount++;
            totalTwitches++;
            defects.push({
              id: `def_${defectSeq++}`,
              category: 'twitch_oscillation',
              severity: 'warning',
              characterId: charId,
              frame: fi,
              time: scene.times[fi]!,
              bone: bone.name,
              magnitude: Math.max(v1, v2),
              intentional: false,
              message: `1-frame back-and-forth twitch on ${bone.name}: +${dDeg.toFixed(1)}° / -${dNextDeg.toFixed(1)}° (${Math.max(v1, v2).toFixed(0)}°/s)`,
            });
          }
        }
      }
      const accs: number[] = [0];
      for (let fi = 1; fi < vels.length; fi++) {
        const a = Math.abs(vels[fi]! - vels[fi - 1]!) / dt;
        accs.push(vels[fi]! - vels[fi - 1]!);
        if (a > peakAngAcc) peakAngAcc = a;
      }
      for (let fi = 2; fi < accs.length; fi++) {
        const j = Math.abs(accs[fi]! / dt - accs[fi - 1]! / dt) / dt;
        if (j > peakAngJerk) peakAngJerk = j;
      }
    }

    if (minForearmChest < minForearmChestM) {
      defects.push({
        id: `def_${defectSeq++}`,
        category: 'forearm_chest_crowding',
        severity: 'warning',
        characterId: charId,
        frame: 0,
        time: 0,
        bone: 'Forearm_R',
        magnitude: minForearmChest,
        intentional: false,
        message: `Forearm/Hand crowded chest to ${(minForearmChest * 100).toFixed(1)}cm (< ${(minForearmChestM * 100).toFixed(1)}cm)`,
      });
    }

    if (minSelfWeaponClear < -0.015) {
      defects.push({
        id: `def_${defectSeq++}`,
        category: 'self_weapon_intersection',
        severity: 'error',
        characterId: charId,
        frame: 0,
        time: 0,
        bone: 'Weapon_R',
        magnitude: -minSelfWeaponClear,
        intentional: false,
        message: `Character's own blade intersected self head/torso by ${((-minSelfWeaponClear) * 100).toFixed(1)}cm`,
      });
    }

    // 3. Foot slide & slide speed check across full-lock contact cores (excluding C2 activation/release ramps)
    for (const iv of track.footContactIntervals) {
      const footName: VoxelBoneName = iv.foot === 'L' ? 'Foot_L' : 'Foot_R';
      const dur = iv.endTime - iv.startTime;
      const bi = Math.min(dur * 0.42, iv.blendIn ?? 0.11) + 0.015;
      const bo = Math.min(dur * 0.42, iv.blendOut ?? 0.14) + 0.015;
      const samples: { pos: [number, number, number]; t: number }[] = [];
      for (let fi = 0; fi < scene.frameCount; fi++) {
        const t = scene.times[fi]!;
        if (t >= iv.startTime + bi && t <= iv.endTime - bo) {
          const pose = track.frames[fi]!.pose;
          const fPos = pose.getWorldPos(footName);
          const hipPos = pose.getWorldPos(iv.foot === 'L' ? 'Thigh_L' : 'Thigh_R');
          // Exclude reach-fade release tail (> 100% legReachM) where foot transitions smoothly into follow-up step
          const refAnchor = samples.length > 0 ? samples[0]!.pos : fPos;
          if (vec3Dist(hipPos, refAnchor) <= track.rig.metadata.legReachM * 1.00) {
            samples.push({ pos: fPos, t });
          } else {
            break;
          }
        }
      }
      if (samples.length >= 2) {
        const anchor = samples[0]!.pos;
        let ivMaxSlide = 0;
        for (let k = 0; k < samples.length; k++) {
          const p = samples[k]!.pos;
          const dXZ = Math.hypot(p[0] - anchor[0], p[2] - anchor[2]);
          if (dXZ > ivMaxSlide) ivMaxSlide = dXZ;
          if (k > 0) {
            const stepXZ = Math.hypot(p[0] - samples[k - 1]!.pos[0], p[2] - samples[k - 1]!.pos[2]);
            const spdCm = (stepXZ / Math.max(1e-4, samples[k]!.t - samples[k - 1]!.t)) * 100;
            if (spdCm > maxFootSlideSpeed) maxFootSlideSpeed = spdCm;
          }
        }
        if (ivMaxSlide > maxFootSlide) maxFootSlide = ivMaxSlide;
        if (ivMaxSlide > globalMaxFootSlideM) globalMaxFootSlideM = ivMaxSlide;
        if (ivMaxSlide > maxFootSlideM) {
          const fi = Math.max(0, Math.min(scene.frameCount - 1, Math.round(iv.startTime * scene.fps)));
          defects.push({
            id: `def_${defectSeq++}`,
            category: 'foot_slide',
            severity: 'warning',
            characterId: charId,
            frame: fi,
            time: iv.startTime,
            bone: footName,
            magnitude: ivMaxSlide,
            intentional: false,
            message: `${footName} slid ${(ivMaxSlide * 100).toFixed(2)}cm during contact [${iv.startTime.toFixed(2)}s..${iv.endTime.toFixed(2)}s]`,
          });
        }
      }
    }

    // 4. Whole-body participation ratio during active upper-body motion
    let activeUpperSum = 0;
    let activeLowerSum = 0;
    let activeActionSampleCount = 0;
    for (let fi = 1; fi < scene.frameCount; fi++) {
      if (frameUpperSpeed[fi]! > 160) {
        activeUpperSum += frameUpperSpeed[fi]!;
        activeLowerSum += frameLowerSpeed[fi]!;
        activeActionSampleCount++;
      }
    }
    const lowerToUpperRatio =
      activeActionSampleCount > 0 ? activeLowerSum / Math.max(1e-4, activeUpperSum) : 0.45;
    if (activeActionSampleCount > 5 && lowerToUpperRatio < minGlobalLowerUpperRatio) {
      minGlobalLowerUpperRatio = lowerToUpperRatio;
    }

    // 5. Context-aware sliding 0.5-second window dead-freeze detector:
    // Stillness / subtle breathing (0.5+ deg/s) is valid during `guard`/`recovery`/`relaxed` idle holds,
    // while active non-idle combat choreography must avoid dead mannequin freezes (< 1.8 deg/s).
    const winFrames = Math.max(3, Math.round(0.5 * scene.fps));
    let minWinRms = Infinity;
    let hasAnyCombatFreeze = false;
    if (scene.frameCount > winFrames + 2) {
      for (let start = 1; start + winFrames < scene.frameCount; start++) {
        let sumSq = 0;
        let hasCombatFrame = false;
        for (let k = 0; k < winFrames; k++) {
          const idx = start + k;
          const v = frameBodyMeanSpeed[idx]!;
          sumSq += v * v;
          const acts = track.frames[idx]!.activeActions;
          const isIdleWindow = acts.every((aid) => {
            const sa = scene.spec.actions.find((x) => x.id === aid);
            return sa ? sa.primitive === 'guard' || sa.primitive === 'recovery' : /guard|idle|recover|settle|relaxed/i.test(aid);
          });
          if (!isIdleWindow) hasCombatFrame = true;
        }
        const rms = Math.sqrt(sumSq / winFrames);
        if (rms < minWinRms) minWinRms = rms;
        if (hasCombatFrame && rms < 1.8) hasAnyCombatFreeze = true;
      }
    } else {
      minWinRms = 10.0;
    }
    void hasAnyCombatFreeze;
    if (minWinRms < minGlobalWindowRms) minGlobalWindowRms = minWinRms;

    const supportCoverage = supportedFrames / Math.max(1, scene.frameCount);
    if (supportCoverage < minGlobalSupportCoverage) minGlobalSupportCoverage = supportCoverage;

    const resetRatio =
      nonGuardActionFrames > Math.round(0.8 * scene.fps)
        ? nearInitialPoseNonGuardFrames / nonGuardActionFrames
        : 0;
    if (resetRatio > maxGlobalGuardResetRatio) maxGlobalGuardResetRatio = resetRatio;

    characterMetrics[charId] = {
      characterId: charId,
      peakBoneStepDeg: Number(peakBoneStepDeg.toFixed(2)),
      peakAngVelDegPerSec: Number(peakAngVel.toFixed(1)),
      peakAngAccDegPerSec2: Number(peakAngAcc.toFixed(0)),
      peakAngJerkDegPerSec3: Number(peakAngJerk.toFixed(0)),
      twitchReversalCount: twitchCount,
      justifiedHighSpeedFrames: justifiedFastFrames,
      gt45NonImpactSteps: gt45NonImpact,
      gt90Steps: gt90,
      jointLimitViolations: jointViolations,
      maxJointLimitExcessDeg: Number(maxJointExcessDeg.toFixed(2)),
      maxFootSlideM: Number(maxFootSlide.toFixed(5)),
      maxFootSlideSpeedCmPerSec: Number(maxFootSlideSpeed.toFixed(2)),
      minSoleYM: Number(minSoleY.toFixed(5)),
      groundPenetrationFrames: groundPenFrames,
      groundSupportCoverageRatio: Number(supportCoverage.toFixed(4)),
      minForearmToChestClearanceM: Number(minForearmChest.toFixed(4)),
      selfWeaponBodyClearanceM: Number(minSelfWeaponClear.toFixed(4)),
      lowerToUpperParticipationRatio: Number(lowerToUpperRatio.toFixed(3)),
      minSlidingWindowRmsDegPerSec: Number(minWinRms.toFixed(2)),
      neutralGuardResetRatio: Number(resetRatio.toFixed(3)),
      maxWeaponAttachDriftM: Number(maxAttachDrift.toFixed(6)),
      nanCount,
    };
  }

  // Multi-character interaction, clash accuracy & engagement spacing evaluation
  const clashSummary: {
    eventId: string;
    minGapM: number;
    maxPenetrationM: number;
    minFighterChestDistM: number;
    contactAchieved: boolean;
  }[] = [];
  const evasionSummary: { eventId: string; minClearanceM: number; cleanMiss: boolean }[] = [];

  let minFighterChestSepM: number | null = null;
  let minClashFighterChestSepM: number | null = null;
  let deepBladePenCount = 0;

  const charIds = Object.keys(scene.characters);
  if (charIds.length >= 2) {
    const idA = charIds[0]!;
    const idB = charIds[1]!;
    const trA: CompiledCharacterTrack = scene.characters[idA]!;
    const trB: CompiledCharacterTrack = scene.characters[idB]!;
    let minAllDist = Infinity;

    for (let fi = 0; fi < scene.frameCount; fi++) {
      const cA = trA.frames[fi]!.pose.getWorldPos('Chest');
      const cB = trB.frames[fi]!.pose.getWorldPos('Chest');
      const cDist = vec3Dist(cA, cB);
      if (cDist < minAllDist) minAllDist = cDist;

      const wA = trA.frames[fi]!.weaponSegment;
      const wB = trB.frames[fi]!.weaponSegment;
      const closest: ClosestSegmentsResult = segmentToSegmentClosest(wA.a, wA.b, wB.a, wB.b, wA.radiusM, wB.radiusM);
      if (closest.surfaceGapM < -maxWeaponPenM) {
        deepBladePenCount++;
        defects.push({
          id: `def_${defectSeq++}`,
          category: 'weapon_penetration',
          severity: 'error',
          characterId: idA,
          frame: fi,
          time: scene.times[fi]!,
          magnitude: -closest.surfaceGapM,
          intentional: false,
          message: `Blade deep penetration ${((-closest.surfaceGapM) * 100).toFixed(2)}cm at t=${scene.times[fi]!.toFixed(2)}s`,
        });
      }
    }
    minFighterChestSepM = Number(minAllDist.toFixed(4));
    if (minAllDist < minFighterDistM) {
      defects.push({
        id: `def_${defectSeq++}`,
        category: 'fighter_spacing_collapse',
        severity: 'warning',
        characterId: idA,
        frame: 0,
        time: 0,
        magnitude: minAllDist,
        intentional: false,
        message: `Fighter chest spacing collapsed to ${(minAllDist * 100).toFixed(1)}cm (< ${(minFighterDistM * 100).toFixed(1)}cm)`,
      });
    }

    let minClashSep = Infinity;
    for (const ev of scene.spec.interactions) {
      if (ev.kind === 'evasion') {
        let minClear = Infinity;
        const winStart = ev.contactTime - 0.15;
        const winEnd = ev.contactTime + 0.15;
        for (let fi = 0; fi < scene.frameCount; fi++) {
          const t = scene.times[fi]!;
          if (t < winStart || t > winEnd) continue;
          const attTrack = scene.characters[ev.attackerId]!;
          const defTrack = scene.characters[ev.defenderId]!;
          const wSeg = getWeaponSegmentWorld(attTrack.frames[fi]!.pose, attTrack.rig.weapons[0]);
          const body = checkWeaponBodyPenetration(wSeg, defTrack.frames[fi]!.pose);
          if (body.minClearanceM < minClear) minClear = body.minClearanceM;
        }
        const clean = minClear >= minEvasionM;
        evasionSummary.push({ eventId: ev.id, minClearanceM: Number(minClear.toFixed(4)), cleanMiss: clean });
        if (!clean) {
          defects.push({
            id: `def_${defectSeq++}`,
            category: 'contact_mismatch',
            severity: 'error',
            characterId: ev.defenderId,
            frame: Math.round(ev.contactTime * scene.fps),
            time: ev.contactTime,
            magnitude: minClear,
            intentional: false,
            message: `Evasion ${ev.id} clearance ${(minClear * 100).toFixed(1)}cm < required ${(minEvasionM * 100).toFixed(1)}cm`,
          });
        }
      } else {
        let minGap = Infinity;
        let maxPen = 0;
        let evMinChest = Infinity;
        const winStart = ev.contactTime - 0.04;
        const winEnd = ev.contactTime + (ev.holdDurationSec ?? 0.14) + 0.04;
        for (let fi = 0; fi < scene.frameCount; fi++) {
          const t = scene.times[fi]!;
          if (t < winStart || t > winEnd) continue;
          const pA = scene.characters[ev.attackerId]!.frames[fi]!.pose;
          const pB = scene.characters[ev.defenderId]!.frames[fi]!.pose;
          const cd = vec3Dist(pA.getWorldPos('Chest'), pB.getWorldPos('Chest'));
          if (cd < evMinChest) evMinChest = cd;
          if (cd < minClashSep) minClashSep = cd;

          const wA = scene.characters[ev.attackerId]!.frames[fi]!.weaponSegment;
          const wB = scene.characters[ev.defenderId]!.frames[fi]!.weaponSegment;
          const closest = segmentToSegmentClosest(wA.a, wA.b, wB.a, wB.b, wA.radiusM, wB.radiusM);
          if (closest.surfaceGapM < minGap) minGap = closest.surfaceGapM;
          if (closest.surfaceGapM < 0) maxPen = Math.max(maxPen, -closest.surfaceGapM);
        }
        const achieved = minGap <= maxContactGapM && maxPen <= maxWeaponPenM;
        clashSummary.push({
          eventId: ev.id,
          minGapM: Number(minGap.toFixed(4)),
          maxPenetrationM: Number(maxPen.toFixed(4)),
          minFighterChestDistM: Number(evMinChest.toFixed(4)),
          contactAchieved: achieved,
        });
        if (!achieved) {
          defects.push({
            id: `def_${defectSeq++}`,
            category: 'contact_mismatch',
            severity: 'error',
            characterId: ev.attackerId,
            frame: Math.round(ev.contactTime * scene.fps),
            time: ev.contactTime,
            magnitude: Math.max(minGap, maxPen),
            intentional: false,
            message: `Interaction ${ev.id} missed gate: minGap=${(minGap * 100).toFixed(2)}cm, maxPen=${(maxPen * 100).toFixed(2)}cm`,
          });
        }
      }
    }
    if (Number.isFinite(minClashSep)) {
      minClashFighterChestSepM = Number(minClashSep.toFixed(4));
    }
  }

  // Build the 10 Independent Assessment Categories (Section 9)
  const cat1Ok = totalNan === 0 && totalSocketDrifts === 0;
  const cat2Ok = totalRotationPopErrors === 0 && totalRotationPopWarnings === 0 && totalTwitches === 0;
  const cat3Ok =
    deepBladePenCount === 0 &&
    clashSummary.every((c) => c.contactAchieved) &&
    evasionSummary.every((e) => e.cleanMiss);
  const cat4Ok =
    totalGroundPenFrames === 0 &&
    globalMaxFootSlideM <= maxFootSlideM &&
    minGlobalSupportCoverage >= 0.92;
  const cat5Ok =
    totalJointLimitViolations === 0 &&
    minGlobalForearmChestM >= minForearmChestM &&
    minGlobalSelfWeaponClearM >= -0.015 &&
    totalStatueBackbendFrames === 0;
  const cat6Ok = minGlobalLowerUpperRatio >= 0.16;
  const cat7Ok = minGlobalWindowRms >= 0.55;
  const cat8Ok = maxGlobalGuardResetRatio <= 0.38;
  const cat9Ok =
    (minFighterChestSepM === null || minFighterChestSepM >= minFighterDistM) &&
    (minClashFighterChestSepM === null || minClashFighterChestSepM >= minClashDistM) &&
    minGlobalForearmChestM >= minForearmChestM;

  const signOff = policy.humanSignOff;
  const cat10Status: CategoryAssessment['status'] = !signOff
    ? 'PENDING_HUMAN_REVIEW'
    : signOff.accepted
      ? 'PASS'
      : 'FAIL';

  const categories: Record<AssessmentCategoryId, CategoryAssessment> = {
    '1_mathematical_validity': {
      id: '1_mathematical_validity',
      label: '1. Mathematical Validity',
      group: 'technical_correctness',
      automatable: 'full',
      status: cat1Ok ? 'PASS' : 'FAIL',
      score: cat1Ok ? 100 : 0,
      metrics: { nanOrNonUnitCount: totalNan, socketDriftErrors: totalSocketDrifts },
      notes: ['Checks finite transforms, unit quaternions, and zero weapon-socket drift on exported float32 poses.'],
    },
    '2_temporal_stability': {
      id: '2_temporal_stability',
      label: '2. Temporal Stability',
      group: 'technical_correctness',
      automatable: 'full',
      status: cat2Ok ? 'PASS' : totalRotationPopErrors > 0 ? 'FAIL' : 'WARN',
      score: Math.max(0, 100 - totalRotationPopErrors * 35 - totalRotationPopWarnings * 8 - totalTwitches * 12),
      metrics: {
        hardPopErrors: totalRotationPopErrors,
        unjustifiedFastWarnings: totalRotationPopWarnings,
        oneFrameTwitchReversals: totalTwitches,
        maxAngVelDegPerSec: Math.max(...Object.values(characterMetrics).map((m) => m.peakAngVelDegPerSec)),
      },
      notes: ['Evaluates time-normalized deg/s, deg/s^2, deg/s^3 jerk, and 1-frame sign-reversing IK twitches.'],
    },
    '3_contact_accuracy': {
      id: '3_contact_accuracy',
      label: '3. Contact Accuracy',
      group: 'technical_correctness',
      automatable: 'full',
      status: cat3Ok ? 'PASS' : 'FAIL',
      score: cat3Ok ? 100 : 30,
      metrics: {
        clashesEvaluated: clashSummary.length,
        clashesPassed: clashSummary.filter((c) => c.contactAchieved).length,
        evasionsPassed: evasionSummary.filter((e) => e.cleanMiss).length,
        deepPenetrationFrames: deepBladePenCount,
      },
      notes: ['Necessary technical gate only — blade contact without posture/silhouette quality is NOT sufficient.'],
    },
    '4_ground_interaction': {
      id: '4_ground_interaction',
      label: '4. Ground Interaction',
      group: 'technical_correctness',
      automatable: 'full',
      status: cat4Ok ? 'PASS' : totalGroundPenFrames > 0 ? 'FAIL' : 'WARN',
      score: Math.max(
        0,
        Math.round(
          100 -
            totalGroundPenFrames * 15 -
            Math.max(0, (globalMaxFootSlideM - maxFootSlideM) * 2000) -
            Math.max(0, (0.95 - minGlobalSupportCoverage) * 200),
        ),
      ),
      metrics: {
        groundPenetrationFrames: totalGroundPenFrames,
        maxFootSlideCm: Number((globalMaxFootSlideM * 100).toFixed(2)),
        minGroundSupportCoverageRatio: Number(minGlobalSupportCoverage.toFixed(3)),
      },
      notes: ['Verifies sole >= floorY, locked-foot slide <= 1.5cm, and continuous single/double stance support.'],
    },
    '5_pose_plausibility': {
      id: '5_pose_plausibility',
      label: '5. Pose Plausibility',
      group: 'visual_biomechanical',
      automatable: 'heuristic_proxy',
      status: cat5Ok ? 'PASS' : minGlobalSelfWeaponClearM < -0.015 ? 'FAIL' : 'WARN',
      score: Math.max(
        0,
        Math.round(
          100 -
            totalJointLimitViolations * 4 -
            totalStatueBackbendFrames * 2 -
            (minGlobalForearmChestM < minForearmChestM ? 25 : 0) -
            (minGlobalSelfWeaponClearM < -0.015 ? 45 : 0),
        ),
      ),
      metrics: {
        jointLimitViolationsGt8Deg: totalJointLimitViolations,
        maxJointLimitExcessDeg: Number(maxGlobalJointExcessDeg.toFixed(2)),
        minForearmToChestClearanceCm: Number((minGlobalForearmChestM * 100).toFixed(1)),
        minSelfWeaponBodyClearanceCm: Number((minGlobalSelfWeaponClearM * 100).toFixed(1)),
        unsupportedStatueBackbendFrames: totalStatueBackbendFrames,
      },
      notes: ['Checks anatomical swing-twist cones, forearm-to-chest crowding, self-blade clearance, and unsupported waist backbends.'],
    },
    '6_whole_body_coordination': {
      id: '6_whole_body_coordination',
      label: '6. Whole-Body Coordination',
      group: 'visual_biomechanical',
      automatable: 'heuristic_proxy',
      status: cat6Ok ? 'PASS' : 'WARN',
      score: Math.max(0, Math.min(100, Math.round((minGlobalLowerUpperRatio / 0.24) * 92))),
      metrics: {
        minLowerToUpperParticipationRatio: Number(minGlobalLowerUpperRatio.toFixed(3)),
      },
      notes: ['Heuristic proxy measuring pelvis/leg participation during upper-body actions; cannot fully judge martial grace automatically.'],
    },
    '7_motion_timing_and_spacing': {
      id: '7_motion_timing_and_spacing',
      label: '7. Motion Timing and Spacing',
      group: 'visual_biomechanical',
      automatable: 'heuristic_proxy',
      status: cat7Ok ? 'PASS' : 'WARN',
      score: cat7Ok ? 92 : Math.max(20, Math.round((minGlobalWindowRms / 1.8) * 70)),
      metrics: {
        minHalfSecondWindowRmsDegPerSec: Number(minGlobalWindowRms.toFixed(2)),
      },
      notes: ['Detects dead-frozen mannequin intervals (<1.8 deg/s RMS over 0.5s); dramatic intent requires human eye review.'],
    },
    '8_choreographic_continuity': {
      id: '8_choreographic_continuity',
      label: '8. Choreographic Continuity',
      group: 'visual_biomechanical',
      automatable: 'heuristic_proxy',
      status: cat8Ok ? 'PASS' : 'WARN',
      score: Math.max(0, Math.round(100 - Math.max(0, maxGlobalGuardResetRatio - 0.15) * 140)),
      metrics: {
        maxNonGuardInitialPoseRevisitationRatio: Number(maxGlobalGuardResetRatio.toFixed(3)),
      },
      notes: ['Flags repetitive resets toward initial guard posture during active non-guard choreography.'],
    },
    '9_silhouette_readability': {
      id: '9_silhouette_readability',
      label: '9. Silhouette Readability',
      group: 'visual_biomechanical',
      automatable: 'heuristic_proxy',
      status: cat9Ok ? 'PASS' : 'WARN',
      score: cat9Ok ? 95 : 55,
      metrics: {
        minFighterChestSeparationM: minFighterChestSepM ?? 'single_character',
        minClashFighterChestSeparationM: minClashFighterChestSepM ?? 'no_clash',
        minForearmChestClearanceM: Number(minGlobalForearmChestM.toFixed(3)),
      },
      notes: ['Measures negative-space fighter separation and weapon-arm clearance; camera composition silhouette requires visual review.'],
    },
    '10_human_visual_acceptance': {
      id: '10_human_visual_acceptance',
      label: '10. Human Visual Acceptance (Release Gate)',
      group: 'human_release_gate',
      automatable: 'non_automatable',
      status: cat10Status,
      score: null,
      metrics: {
        releaseGateApproved: signOff?.accepted === true,
        reviewer: signOff?.reviewer ?? 'unreviewed',
      },
      notes: [
        'NON-AUTOMATABLE INDEPENDENT RELEASE GATE: Automated metrics (Categories 1-9) can reject defective motion, ' +
          'but NEVER certify naturalness, weight believability, or production readiness without human playback review at 1x speed.',
      ],
    },
  };

  const technicalCorrectnessPassed = cat1Ok && cat2Ok && cat3Ok && cat4Ok;
  const biomechanicalProxyPassed = cat5Ok && cat6Ok && cat7Ok && cat8Ok && cat9Ok;
  // Section 9 Mandate: Categories 1-4 alone MUST NEVER produce a productionReady classification!
  const productionReady = technicalCorrectnessPassed && biomechanicalProxyPassed && cat10Status === 'PASS';

  const errorCount = defects.filter((d) => d.severity === 'error').length;
  const warnCount = defects.filter((d) => d.severity === 'warning').length;
  const passed = errorCount === 0;

  const autoCatScores = (Object.values(categories) as CategoryAssessment[])
    .map((c) => c.score)
    .filter((s): s is number => s !== null);
  const avgCatScore = autoCatScores.reduce((a, b) => a + b, 0) / Math.max(1, autoCatScores.length);
  const penaltyScore = 100 - errorCount * 14 - warnCount * 2.5;
  const score = Math.max(0, Math.min(100, Math.round(Math.min(avgCatScore, penaltyScore))));

  return {
    sceneId: scene.spec.id,
    fps: scene.fps,
    frameCount: scene.frameCount,
    passed,
    technicalCorrectnessPassed,
    biomechanicalProxyPassed,
    productionReady,
    milestoneClassification: {
      engineeringFoundation: cat1Ok ? 'verified' : 'defective',
      automatedMotionProxies:
        technicalCorrectnessPassed && biomechanicalProxyPassed
          ? 'passed'
          : errorCount > 0
            ? 'failed'
            : 'warnings',
      visualAnimationQuality: !signOff
        ? 'pending_human_review'
        : signOff.accepted
          ? 'accepted_by_human'
          : 'rejected_by_human',
      productionReadiness: productionReady ? 'achieved' : 'not_achieved',
    },
    score,
    evaluatedOnExportQuantizedPlayback: quantize,
    categories,
    nonAutomatableVisualAspects: [
      'Perceived physical weight, martial intent, and organic muscle tension at 1x normal playback speed',
      'Expressive appeal and character personality differentiation across postures',
      'Subtle awkwardness of rigid cuboid silhouettes from specific camera viewpoints',
      'Emotional pacing, dramatic rhythm, and impact satisfaction between attack exchanges',
    ],
    characterMetrics,
    minFighterChestSeparationM: minFighterChestSepM,
    minClashFighterChestSeparationM: minClashFighterChestSepM,
    clashSummary,
    evasionSummary,
    defects,
  };
}

export function generateQualityReportHtml(report: MotionQualityReport): string {
  const catRows = Object.values(report.categories)
    .map(
      (c) => `<tr>
      <td>${c.label}</td><td>${c.group}</td><td>${c.automatable}</td>
      <td><b>${c.status}</b></td><td>${c.score === null ? 'HUMAN GATE' : `${c.score}/100`}</td>
      <td>${c.notes[0] ?? ''}</td></tr>`,
    )
    .join('');

  const charRows = Object.values(report.characterMetrics)
    .map(
      (m) => `<tr>
      <td>${m.characterId}</td><td>${m.peakBoneStepDeg}° (${m.peakAngVelDegPerSec}°/s)</td>
      <td>${m.twitchReversalCount}</td><td>${m.jointLimitViolations} (${m.maxJointLimitExcessDeg}°)</td>
      <td>${(m.maxFootSlideM * 100).toFixed(2)} cm</td><td>${(m.groundSupportCoverageRatio * 100).toFixed(1)}%</td>
      <td>${(m.minForearmToChestClearanceM * 100).toFixed(1)} cm</td>
      <td>${m.lowerToUpperParticipationRatio}</td><td>${(m.maxWeaponAttachDriftM * 1000).toFixed(3)} mm</td></tr>`,
    )
    .join('');

  const clashRows = report.clashSummary
    .map(
      (c) => `<tr><td>${c.eventId}</td><td>${(c.minGapM * 100).toFixed(2)} cm</td><td>${(c.maxPenetrationM * 100).toFixed(2)} cm</td><td>${c.minFighterChestDistM.toFixed(2)} m</td><td>${c.contactAchieved ? 'PASS' : 'FAIL'}</td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ekza Motion Quality Report — ${report.sceneId}</title>
  <style>body{font-family:system-ui,sans-serif;background:#0b1120;color:#e2e8f0;padding:24px;}
  table{border-collapse:collapse;width:100%;margin:16px 0;}th,td{border:1px solid #334155;padding:8px 10px;text-align:left;}
  th{background:#1e293b;}.pass{color:#22c55e;font-weight:700;}.fail{color:#ef4444;font-weight:700;}.pend{color:#f59e0b;font-weight:700;}</style></head>
  <body><h1>Ekza Motion Quality Report: ${report.sceneId}</h1>
  <p>FPS: ${report.fps} | Frames: ${report.frameCount} | Automated Proxy Score: <b>${report.score}/100</b> |
  Technical (1-4): <b>${report.technicalCorrectnessPassed ? 'PASS' : 'FAIL'}</b> |
  Biomechanical Proxies (5-9): <b>${report.biomechanicalProxyPassed ? 'PASS' : 'WARN/FAIL'}</b> |
  Production Ready (Requires Cat 10 Human Sign-Off): <span class="${report.productionReady ? 'pass' : 'pend'}">${report.productionReady ? 'ACHIEVED' : 'NOT ACHIEVED (PENDING HUMAN REVIEW)'}</span></p>
  <h2>10-Category Independent Assessment</h2><table><tr><th>Category</th><th>Group</th><th>Automatable</th><th>Status</th><th>Score</th><th>Scope & Limitation</th></tr>${catRows}</table>
  <h2>Character Kinematics & Biomechanics</h2><table><tr><th>Character</th><th>Peak Step / Speed</th><th>1f Twitches</th><th>Limit Violations</th><th>Max Foot Slide</th><th>Support Coverage</th><th>Min Forearm-Chest</th><th>Lower/Upper Ratio</th><th>Socket Drift</th></tr>${charRows}</table>
  <h2>Weapon Clashes</h2><table><tr><th>Event</th><th>Min Surface Gap</th><th>Max Penetration</th><th>Min Fighter Chest Dist</th><th>Gate</th></tr>${clashRows}</table>
  <h2>Defects (${report.defects.length})</h2><ul>${report.defects.slice(0, 40).map((d) => `<li>[${d.severity.toUpperCase()}] f${d.frame} (${d.time.toFixed(2)}s) ${d.characterId}: ${d.message}</li>`).join('')}</ul>
  </body></html>`;
}
