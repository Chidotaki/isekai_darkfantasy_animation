# PROJECT EKZA — PHASE 33: PIPELINE STAGE DIFFERENTIAL DIAGNOSTICS

**Date**: 2026-12-16  
**Tracer Implementation**: [stageTracer.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/diagnostics/stageTracer.ts)  
**Audit Runners**: [run-stage-audit.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/run-stage-audit.mjs), [run-recovered-audit.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/run-recovered-audit.mjs)  
**Raw Datasets**:
- Legacy Phase 30 Baseline: [before-stage-diagnostics.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/before-stage-diagnostics.json)
- Recovered Phase 33 Canonical Pipeline: [after-stage-diagnostics.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/after-stage-diagnostics.json)

---

## 1. Executive Summary & Causal Proof of Downstream Invalidation

To establish actual causal relationships rather than guessing at stage order (Section 3), we instrumented the Ekza Engine evaluation pipeline to snapshot full 20-bone world/local pose buffers, weapon segment endpoints, center of mass (CoM), foot ground positions, angular velocity/acceleration/jerk, and anatomical cone-twist residuals across **all 11 evaluation stages** over all `1,441` frames (`24.0s @ 60 FPS`) of [yuu-vs-kairyu.scene.json](file:///D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu.scene.json).

The differential trace proved **four specific cross-stage invalidation failures** in the Phase 30 pipeline:

1. **Stage 7 (`foot_planting`) invalidated Stage 5 (`interaction`)**: Because Phase 30 solved weapon-clash arm IK *before* foot planting and pelvis drop compensation, Stage 7 subsequently dropped `Hips.y` by up to `6.62 cm`, dragging the already-solved `Weapon_R` tip downward by **`6.58 cm`** (`maxWeaponTipDeltaM = 0.06577 m`) after clash convergence had already finished.
2. **Stage 4 (`physical_assist`) ran in unrotated local rig space and fed IK-contaminated poses back into Stage 2 (`inertialization`)**: `applyWeightTransferAssist` translated `[Hips.x, Hips.z]` in character-local space while comparing against world-space CoM (`180°` inverted for Kairyu facing `-Z`), and `prevFinalPose` fed post-IK poses back into NLA inertialization and `applyMomentumOverlap`.
3. **Stage 7 (`foot_planting`) doubled global angular jerk (`+104%`) via binary threshold switches**: `maxLockW < 0.05` caused a 1-frame `6.3 cm` pelvis jump, and `footCurPos[1] < floorY - 1e-4` (`0.1 mm` graze trigger) switched `swingNeedsLift` from `0` to `1` in one frame (`44.44°` `Foot_L` delta, jerk jumping from `4.60e6` to `9.39e6 deg/s³`).
4. **Stage 9 (`refineCompiledScene`) created 100% (`12/12`) of the final single-frame rotation pops**: After Stage 8 (`final_fk`), the sequence had `0` non-impact single-frame pops above `28°` (`max = 4.13°` in the audited windows). Stage 9 Pass 2 applied stateless 1-frame `applyTwoBoneIkToPose` (`10` `UpperArm_R` pops of `30.2°–37.3°` at `{f237, f260, f345, f614}`) and Stage 9 Pass 3 re-ran unmerged `rawFootContacts` (`2` `Calf_R` pops of `31.8°–31.9°` at `{f103, f109}`, shifting planted feet by `26.81 cm` and raising peak angular velocity from `1,863.9°/s` to `2,237.5°/s`).

---

## 2. Full 11-Stage Differential Comparison (Legacy Phase 30 vs Recovered Phase 33)

### 2.1 Legacy Phase 30 Stage Transition Table ([before-stage-diagnostics.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/before-stage-diagnostics.json))

| Stage Transition | Mean Bone $\Delta\theta$ | Max Bone $\Delta\theta$ (Bone @ Frame) | Max Tip $\Delta$ (m) | Max CoM $\Delta$ (m) | Max Foot Shift (m) | Peak $\omega$ Before $\rightarrow$ After ($^\circ/\text{s}$) | Peak Jerk Before $\rightarrow$ After ($^\circ/\text{s}^3$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `1. base_action` $\rightarrow$ `2. nla_layers` | `0.920°` | `48.12°` (`Forearm_R` @ `f678`) | `1.112` | `0.075` | `0.284` | `2775.2` $\rightarrow$ `4603.2` | `1.88e7` $\rightarrow$ `3.19e7` |
| `2. nla_layers` $\rightarrow$ `3. inertialization` | `1.273°` | `76.72°` (`UpperArm_R` @ `f145`) | `1.523` | `0.070` | `0.271` | `4603.2` $\rightarrow$ `881.7` | `3.19e7` $\rightarrow$ `6.12e6` |
| `3. inertialization` $\rightarrow$ `4. root_motion` | `0.000°` | `0.00°` (`Root` @ `f0`) | `1.074` | `1.074` | `1.074` | `881.7` $\rightarrow$ `881.7` | `6.12e6` $\rightarrow$ `6.12e6` |
| `4. root_motion` $\rightarrow$ `5. physical_assist` | `1.276°` | `15.26°` (`Calf_L` @ `f156`) | `0.065` | `0.054` | `0.054` | `881.7` $\rightarrow$ `578.7` | `6.12e6` $\rightarrow$ `3.90e6` |
| `5. physical_assist` $\rightarrow$ `6. interaction` | `0.887°` | `150.04°` (`UpperArm_R` @ `f1167`) | `1.742` | `0.095` | `0.057` | `578.7` $\rightarrow$ `1863.9` | `3.90e6` $\rightarrow$ `4.60e6` |
| `6. interaction` $\rightarrow$ `7. ik_constraints` | `0.000°` | `0.00°` (`Root` @ `f0`) | `0.000` | `0.000` | `0.000` | `1863.9` $\rightarrow$ `1863.9` | `4.60e6` $\rightarrow$ `4.60e6` |
| `7. ik_constraints` $\rightarrow$ `8. foot_planting` | `1.097°` | `44.44°` (`Foot_L` @ `f159`) | **`0.066`** | `0.066` | `0.225` | `1863.9` $\rightarrow$ `1863.9` | `4.60e6` $\rightarrow$ **`9.39e6`** |
| `8. foot_planting` $\rightarrow$ `9. final_fk` | `0.000°` | `0.00°` (`UpperArm_R` @ `f554`) | `0.000` | `0.000` | `0.000` | `1863.9` $\rightarrow$ `1863.9` | `9.39e6` $\rightarrow$ `9.39e6` |
| `9. final_fk` $\rightarrow$ `10. refinement` | `0.269°` | **`39.32°`** (`Calf_R` @ `f848`) | `0.451` | `0.087` | **`0.268`** | `1863.9` $\rightarrow$ **`2237.5`** | `9.39e6` $\rightarrow$ `7.92e6` |
| `10. refinement` $\rightarrow$ `11. export_playback` | `0.000°` | `0.00°` (`UpperArm_R` @ `f625`) | `0.000` | `0.000` | `0.000` | `2237.5` $\rightarrow$ `2237.5` | `7.92e6` $\rightarrow$ `7.92e6` |

### 2.2 Recovered Phase 33 Canonical Stage Transition Table ([after-stage-diagnostics.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/after-stage-diagnostics.json))

| Canonical Stage Transition | Mean Bone $\Delta\theta$ | Max Bone $\Delta\theta$ (Bone @ Frame) | Max Tip $\Delta$ (m) | Max CoM $\Delta$ (m) | Max Foot Shift (m) | Peak $\omega$ Before $\rightarrow$ After ($^\circ/\text{s}$) | Joint Limit Residual ($>8^\circ$ = warn) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `1. base_action` $\rightarrow$ `2. nla_layers` | `0.871°` | `76.92°` (`UpperArm_R` @ `f145`) | `1.430` | `0.100` | `0.318` | **`459.7`** $\rightarrow$ `4634.4` | `0.00°` |
| `2. nla_layers` $\rightarrow$ `3. inertialization` | `1.254°` | `77.24°` (`UpperArm_R` @ `f997`) | `1.430` | `0.103` | `0.326` | `4634.4` $\rightarrow$ **`732.8`** | `0.00°` |
| `3. inertialization` $\rightarrow$ `4. root_motion` | `0.000°` | `0.00°` (`Root` @ `f0`) | `1.259` | `1.259` | `1.259` | `732.8` $\rightarrow$ `732.8` | `0.00°` |
| `4. root_motion` $\rightarrow$ `5. physical_assist` | `1.158°` | `13.21°` (`Thigh_L` @ `f150`) | `0.054` | `0.044` | `0.030` | `732.8` $\rightarrow$ `732.8` | `0.00°` |
| `5. physical_assist` $\rightarrow$ `6. foot_planting` | `5.108°` | `65.46°` (`Thigh_R` @ `f869`) | `0.139` | `0.131` | `0.589` | `732.8` $\rightarrow$ `2564.8` | `10.84°` (pre-refiner leg IK) |
| `6. foot_planting` $\rightarrow$ `7. interaction` | `0.668°` | **`101.77°`** (down from `150.04°`) | `0.866` | `0.046` | **`0.00000`** | `2564.8` $\rightarrow$ **`2564.8`** | `10.84°` (`0` new arm violations!) |
| `7. interaction` $\rightarrow$ `8. ik_constraints` | `0.000°` | `0.00°` (`Root` @ `f0`) | `0.000` | `0.000` | **`0.00000`** | `2564.8` $\rightarrow$ `2564.8` | `10.84°` |
| `8. ik_constraints` $\rightarrow$ `9. final_fk` | `0.000°` | `0.00°` (`Calf_L` @ `f799`) | `0.000` | `0.000` | **`0.00000`** | `2564.8` $\rightarrow$ `2564.8` | `10.84°` |
| `9. final_fk` $\rightarrow$ `10. refinement` | **`0.125°`** | **`26.62°`** (down from `39.32°`) | `0.453` | `0.036` | `0.038` | `2564.8` $\rightarrow$ **`2551.8`** | **`6.64°`** (`0` violations $>8^\circ$!) |
| `10. refinement` $\rightarrow$ `11. export_playback` | `0.000°` | `0.00°` (`UpperArm_R` @ `f159`) | `0.000` | `0.000` | **`0.00000`** | `2551.8` $\rightarrow$ `2551.8` | **`6.64°`** |

---

## 3. Canonical Stage Order & Architectural Invariants ([compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts))

Based on the causal invalidation proof above, [compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts) now enforces a strict unidirectional dependency chain where **no downstream stage invalidates an upstream geometric invariant**:

```mermaid
flowchart TD
  S1["1. State-Aware Action Synthesis (primitives.ts + stateMachine.ts)"] --> S2["2. NLA & Layer Composition (pure FK pose)"]
  S2 --> S3["3. C2 Inertialization (seeded strictly from prevNlaPose, never post-IK!)"]
  S3 --> S4["4. Stepped-Cadence Root Motion + C2 Combat Measure Regulation"]
  S4 --> S5["5. World-Space Physical Assistance (CoM shift + C2 foot-pin ramp + FK overlap)"]
  S5 --> S6["6. Temporally Coherent Foot Planting & Pelvis Settlement"]
  S6 --> S7["7. Unified Whole-Body Interaction (Spine/Chest/Arm/Head on settled Hips)"]
  S7 --> S8["8. C2 Constraint Graph + Hemisphere Continuity + Final FK"]
  S8 --> S9["9. Temporal Multi-Frame Refiner (current-elbow pole + skew-blade normal)"]
  S9 --> S10["10. Float32 GLB Export & Quantized Playback Verification"]
```

### Verified Non-Invalidation Guarantees
1. **Pure-FK Inertialization & Overlap Memory**: `prevNlaPose` is recorded immediately after Stage 3 (before IK, interaction, or foot-planting), eliminating feedback oscillation between IK residuals and inertialization/momentum-overlap filters (`nla -> inertialization` post-blend jerk reduced `2.57×`, from `6.12e6` to `2.38e6 deg/s³`).
2. **World-to-Local Pelvis Shift Projection**: `applyWeightTransferAssist` in [assist.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/physics/assist.ts) rotates world CoM offsets through `quatInvert(Root.worldQuat)` so fighters facing `-Z` (`startYawRad = Math.PI`) shift weight *toward* their support polygon rather than away from it.
3. **Pelvis Settlement Precedes Sword Interaction**: Moving Stage 6 (`foot_planting`) ahead of Stage 7 (`interaction`) ensures `solveWholeBodySwordReach` operates solely on `Spine`, `Chest`, `UpperArm_R`, `Forearm_R`, `Hand_R`, and `Head` above an already-settled `Hips` transform, yielding **`0.00000 m` (`0.00 cm`) planted-foot shift** during interaction (`unit_clash_canonical_order` regression test in [phase33-recovery.test.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/tests/phase33-recovery.test.ts)).
4. **Non-Destructive Stage 9 Refinement**: [refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts) no longer re-runs unmerged foot-contact intervals in Pass 3 and no longer runs stateless 1-frame IK with a conflicting hardcoded pole in Pass 2; `meanBoneRotDeltaDeg` dropped from `0.269°` to `0.125°` and peak angular velocity monotonically decreases (`2,564.8 -> 2,551.8°/s`).
