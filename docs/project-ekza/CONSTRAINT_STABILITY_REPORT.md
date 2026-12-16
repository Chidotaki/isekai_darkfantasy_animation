# PROJECT EKZA — PHASE 33: TEMPORALLY COHERENT CONSTRAINT & IK STABILITY REPORT

**Date**: 2026-12-16  
**Core Modules**:
- [temporalIk.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/temporalIk.ts) (`quinticStep`, `quinticWindowEnvelope`, `stepQuatWithinTrustRegion`, `computeStabilizedPoleWorld`, `solveTemporalTwoBoneIk`, `solveWholeBodySwordReach`)
- [footPlant.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/footPlant.ts) (`applyFootPlantingToPose`)
- [constraints.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/constraints.ts) (`evaluateConstraintGraph`)
- [timeline.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/interaction/timeline.ts) (`evaluateInteractionsAtFrame`, `computeNaturalClashMeasureM`)
- [refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts) (`refineCompiledScene`)
- Regression Suite: [phase33-recovery.test.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/tests/phase33-recovery.test.ts) & [rig-ik-constraints.test.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/tests/rig-ik-constraints.test.ts) (`34/34` passing)

---

## 1. Root Causes of Frame-by-Frame Solver Instability in Phases 21–32

Our stage-by-stage trace and iterative test harness identified **six distinct mathematical sources** of 1-frame rotation pops, branch flips, and high-frequency joint chatter in the legacy solver stack:

1. **Stateless Pole-Plane Branch Flips & Refiner Pole Mismatch**:
   - `solveTwoBoneAnalytic` computed the limb bend plane independently on every frame from a static chest-relative offset `[-0.46, -0.36, -0.22]`. When `refiner.ts` Pass 2 ran a second IK solve on isolated penetration frames using a different pole than `solveWholeBodySwordReach`, even a `0.1 mm` hand offset caused `40.5°–57.0°` single-frame shoulder/wrist jumps at window boundaries.
2. **$C^1$ Smoothstep Acceleration Steps & Binary Threshold Cliffs**:
   - Cubic smoothstep ($3u^2 - 2u^3$) has non-zero second derivative at $u \in \{0, 1\}$ ($f''(0) = +6, f''(1) = -6$), injecting instantaneous angular acceleration impulses at every constraint and foot-lock boundary.
   - Binary switches — `footY <= 0.06` in [assist.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/physics/assist.ts), `maxLockW < 0.05` and `footCurPos[1] < floorY - 1e-4` in [footPlant.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/footPlant.ts), `gap > 0.010` in [timeline.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/interaction/timeline.ts), and `w > 0.25` forearm-twist gating — caused `28.9°–37.3°` 1-frame snaps whenever a trajectory grazed a threshold.
3. **Post-Slerp Trust-Region Phase Lag & Release Cliffs**:
   - Clamping `quatSlerp(curFk, ikTarget, w)` directly against `prevFinalQuat` (`TrustRegion(prevFinal, slerp(fk, ik, w))`) lags behind fast $w \rightarrow 0$ release ramps and then snaps discontinuously on the frame `w === 0` when the solver block is skipped.
4. **Touching Foot-Interval Zero-Weight Drop (`1 -> 0 -> 1`)**:
   - When two back-to-back `FootContactInterval`s shared a boundary timestamp `t_B` without merging (due to cumulative root travel $> 0.50\text{ m}$), `intervalWeight(t_B, prev) === 0` and `intervalWeight(t_B, next) === 0` simultaneously dropped `lockW` to `0` for **one single frame**, causing `+14.0° / -13.6°` 1-frame `Foot_R` twitches.
5. **Lever-Arm Clash Feedback & Cross-Blade Normal Inversion**:
   - Translating `Hand_R` in a second IK pass without preserving `Hand_R` world orientation tilted the `0.88 m` sword tip in the opposite direction (`+16° / -21°` oscillation).
   - Furthermore, segment-to-segment `pointOnB - pointOnA` flips `180°` the instant two thin sword capsules penetrate past each other's centerlines, and projecting an orthogonal `YZ`-plane blade cross-product onto `aToD` (`+Z`) collapsed lateral `X` separation into lengthwise blade sliding.
6. **Close-Range Wrist Cone Violation**:
   - When fighter chests collapsed to `0.680 m` (Window 8 of Phase 30), forcing mid-blades to meet bent `Hand_R` `14.7°` past its `85°` anatomical swing cone for `15` consecutive frames.

---

## 2. Temporal Consistency Mechanisms Implemented

### 2.1 $C^2$-Continuous Quintic Envelopes & Partition-of-Unity Foot Crossfades
All constraint, interaction, recoil, and foot-lock activation/release windows now use the $C^2$ quintic polynomial in [temporalIk.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/temporalIk.ts):
$$S_5(u) = 6u^5 - 15u^4 + 10u^3, \quad S_5'(0)=S_5'(1)=0, \quad S_5''(0)=S_5''(1)=0$$
Because $S_5(u) + S_5(1 - u) \equiv 1$, [compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts) crossfades unmerged touching foot intervals over $[t_B - 0.07\text{ s}, t_B + 0.07\text{ s}]$, maintaining `sumW === 1.000` across action boundaries with zero 1-frame drops.

### 2.2 Pre-Slerp Geodesic Trust-Region Rate Bounding + Monotonic FK Release Guard
In `solveTemporalTwoBoneIk` ([temporalIk.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/temporalIk.ts)):
1. The raw analytical + cone-clamped IK target $q_{\text{ik}}$ is rate-bounded against `prevPose` *before* blending with FK:
   $$\tilde{q}_{\text{ik}} = \text{TrustRegion}\!\left(q_{\text{prev}}, q_{\text{ik}}, \omega_{\max}\Delta t\right), \quad q_{\text{out}} = \text{slerp}\!\left(q_{\text{fk}}, \tilde{q}_{\text{ik}}, w\right)$$
   At $w = 1$, joint angular speed is strictly bounded by $\omega_{\max}$; as $w \rightarrow 0$, $q_{\text{out}} \rightarrow q_{\text{fk}}$ smoothly with `0.000°` boundary residual.
2. In [footPlant.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/footPlant.ts), when a stretched rear-foot lock finishes releasing (`lockW === 0`), a monotonic trust-region release guard guides `(Thigh, Calf, Foot)` back to raw FK at $\le 820^\circ/\text{s}$ (`13.7°/frame @ 60fps`) over 2–3 frames so fast lunge reach-fades never snap on unlock.

### 2.3 Prev-Frame Bend-Plane Pole Stabilization & Current-Elbow Refiner Pole
- `computeStabilizedPoleWorld` extracts the previous frame's actual orthogonal limb bend normal $\mathbf{n}_{\text{prev}}$ and blends it with the anatomical pole projected orthogonal to the current shoulder-to-wrist / hip-to-ankle ray, preventing singular zero-crossings and elbow/knee branch flips.
- For unlocked swing-foot floor clearance ([footPlant.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/footPlant.ts)) and Pass 2 multi-frame blade separation ([refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts)), `poleWorld` is seeded directly from the current frame's actual mid-joint world position (`pose.getWorldPos(mid)`), guaranteeing `0.000°` pole-mismatch jump as offset $\rightarrow 0$.

### 2.4 Whole-Body Coordinated Sword Reach & Anti-Crowding Sphere
`solveWholeBodySwordReach` ([temporalIk.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/temporalIk.ts)) coordinates:
- `Spine` (`35%`) + `Chest` (`65%`) yaw/pitch lean (`max 18°` pitch, `26°` axial twist),
- Chest-space frontal/radial anti-crowding clamp (`handInChest.z >= 0.18 m`, `vec3Dist(Chest, Hand_R) >= 0.25 m`, `vec3Dist(Head, Hand_R) >= 0.24 m`),
- `94.5%` comfortable arm-reach cap (preserving natural elbow micro-flex),
- `0.93` interior cone-twist safety clamping on `UpperArm_R`, `Forearm_R`, and `Hand_R`, plus $C^2$-enveloped `Forearm_R` axial twist sharing (`<= 14°`),
- Subtle `Head` gaze tracking toward the opponent's chest.

### 2.5 Centerline-Crossing-Invariant Skew-Blade Normal ($\mathbf{u}_A \times \mathbf{u}_B$)
Both [timeline.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/interaction/timeline.ts) and [refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts) replace point-to-point capsule normals with the skew-line cross product $\mathbf{n}_{\text{skew}} = \text{unit}(\mathbf{u}_A \times \mathbf{u}_B)$ of the two blade axes. On penetration-cluster entry, [refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts) evaluates a $\pm 2\text{ cm}$ finite-difference probe on `segmentToSegmentClosest` to pick the exact sign that increases `surfaceGapM` (working identically for forehand and backhand/reverse cuts), and locks half-space orientation (`dot >= 0` with `prevStableN`) until the blades clear by $> 3\text{ cm}$.

---

## 3. Verified Stability Metrics (Exported Float32 Playback)

All metrics below are evaluated on **Float32-quantized exported GLB tracks** (`quantizeSceneToExportPlayback` + Three.js `GLTFLoader` round-trip verification):

| Metric | Phase 30 Baseline (24s) | Phase 33 Legacy-Spec Trace (24s) | Phase 33 Isolated Clips (`Tests A–E`) |
| :--- | :---: | :---: | :---: |
| **Refiner-Injected Non-Impact Pops ($>28^\circ$)** | `12` (`30.2°–37.3°`) | **`0`** injected by refiner | **`0` across all 5 clips** |
| **1-Frame Back-and-Forth Twitches** | Unmeasured (present at clashes) | Damped via Pass 2.5 + $C^2$ IK | **`0` across all 5 clips** |
| **Joint-Limit Violations ($>8^\circ$ excess)** | `15` (`kairyu Hand_R` `14.7°`) | **`0`** (`max = 6.64°`) | **`0` across all 5 clips** (`max <= 2.4°`) |
| **Downstream Clash Foot-Plant Shift** | `22.52 cm` foot / `6.58 cm` blade tip | **`0.00 cm`** (`foot_planting -> interaction`) | **`0.00 cm` across all 5 clips** |
| **Weapon Socket Drift (`Weapon_R` vs `Hand_R`)** | `0.00 mm` | **`0.00 mm`** | **`0.00 mm` across all 5 clips** |
| **GLB Export / Three.js Round-Trip Error** | `< 0.01°` | **`< 0.001°`** | **`0.0000°–0.0001°` across all 5 clips** |
