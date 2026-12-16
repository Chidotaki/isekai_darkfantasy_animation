import { type FootContactInterval, applyFootPlantingToPose } from '../footplant/footPlant.js';
import { type ConstraintGraphDiagnostics, type RigConstraint, evaluateConstraintGraph } from '../ik/constraints.js';
import { type ImpactImpulse, type PhysicsAssistOptions, applyImpactRecoilToPose, applyMomentumOverlap, applyWeightTransferAssist } from '../physics/assist.js';
import { PoseBuffer } from '../rig/voxelRig.js';
import { PoseInertializer } from './inertialize.js';
import { type AnimationLayer, evaluateLayerStack } from './layers.js';
import { NLATimeline } from './nla.js';

export interface CharacterEvalPipelineConfig {
  readonly timeline: NLATimeline;
  readonly layers?: readonly AnimationLayer[];
  readonly constraints?: readonly RigConstraint[];
  readonly footContacts?: readonly FootContactInterval[];
  readonly physicsAssist?: PhysicsAssistOptions;
  readonly impulses?: readonly ImpactImpulse[];
  readonly floorY?: number;
}

export interface CharacterEvalResult {
  readonly pose: PoseBuffer;
  readonly constraintDiag: ConstraintGraphDiagnostics;
  readonly activeStripIds: readonly string[];
  readonly inertialized: boolean;
}

/**
 * Canonical Deterministic Evaluation Pipeline:
 * 1. NLA & Layer Stack
 * 2. Inertialized Boundary Blend
 * 3. Physical Motion Assist (Weight Transfer + Momentum Overlap + Impact Recoil)
 * 4. Prioritized Constraint Graph
 * 5. Foot Planting & Ground Clamp
 * 6. World FK Update
 */
export function evaluateCharacterPipeline(
  baseRigPose: PoseBuffer,
  time: number,
  cfg: CharacterEvalPipelineConfig,
  state?: {
    prevTime?: number;
    prevPose?: PoseBuffer;
    prevActiveKey?: string;
    inertializer?: PoseInertializer;
  },
): CharacterEvalResult {
  const pose = baseRigPose;
  const nlaRes = cfg.timeline.evaluate(time, pose);

  if (cfg.layers && cfg.layers.length > 0) {
    const baseLayer: AnimationLayer = {
      id: '__nla_base',
      mode: 'override',
      weight: 1,
      evaluate: (_t, p) => p.copyFrom(pose),
    };
    evaluateLayerStack([baseLayer, ...cfg.layers], time, pose);
  }

  let inertialized = false;
  const curKey = nlaRes.activeStripIds.join('|');
  if (state?.inertializer && state.prevPose && state.prevActiveKey !== undefined && state.prevActiveKey !== curKey) {
    const dt = Math.max(1 / 120, Math.abs(time - (state.prevTime ?? time - 1 / 60)));
    const blendSec =
      cfg.timeline.strips.find((s) => s.id === nlaRes.activeStripIds[0])?.inertializeSec ?? 0.16;
    state.inertializer.triggerTransition(state.prevPose, state.prevPose, pose, dt, time, blendSec);
  }
  if (state?.inertializer) {
    inertialized = state.inertializer.applyToPose(time, pose);
  }

  // Physical Motion Assistance
  if (cfg.physicsAssist) {
    if ((cfg.physicsAssist.weightTransferStrength ?? 0) > 0) {
      applyWeightTransferAssist(pose, cfg.physicsAssist.weightTransferStrength);
    }
    if (state?.prevPose && (cfg.physicsAssist.overlapStrength ?? 0) > 0) {
      const dt = Math.max(1 / 120, Math.abs(time - (state.prevTime ?? time - 1 / 60)));
      applyMomentumOverlap(state.prevPose, pose, dt, cfg.physicsAssist);
    }
  }
  if (cfg.impulses) {
    for (const imp of cfg.impulses) {
      applyImpactRecoilToPose(pose, time, imp);
    }
  }

  // Prioritized Constraint Graph
  const constraintDiag = evaluateConstraintGraph(pose, cfg.constraints ?? [], time);

  // Foot Planting & Ground Clamp
  if (cfg.footContacts && cfg.footContacts.length > 0) {
    applyFootPlantingToPose(pose, time, cfg.footContacts, { floorY: cfg.floorY ?? 0 });
  }

  pose.evaluateFK(true);

  if (state) {
    state.prevTime = time;
    state.prevActiveKey = curKey;
    if (!state.prevPose) state.prevPose = pose.clone();
    else state.prevPose.copyFrom(pose);
  }

  return {
    pose,
    constraintDiag,
    activeStripIds: nlaRes.activeStripIds,
    inertialized,
  };
}
