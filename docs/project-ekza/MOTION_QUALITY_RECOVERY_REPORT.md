# PROJECT EKZA — PHASE 33+: MOTION QUALITY RECOVERY & ANIMATION INTELLIGENCE REPORT

**Date**: 2026-12-16  
**Workspace**: `D:\AnimationEngineProject`  
**Milestone Status (Honest Reclassification)**:
- **Engineering Foundation (Phases 21–33)**: **Implemented & Verified** (`34/34` Vitest unit & regression tests passing; 11-stage non-invalidating compiler verified; Float32 GLB round-trip error $\le 0.0001^\circ$).
- **Automated Technical & Biomechanical Proxies (Categories 1–9)**: **Passed on all 5 isolated validation clips (`Tests A–E`)** with `0` defects under uninflated legacy thresholds (`28°` non-impact step @ 60fps, `8.0°` joint limit, `1.5 cm` foot slide, `2.0 cm` blade penetration).
- **Visual Animation Quality (Category 10)**: **`PENDING_HUMAN_REVIEW`** — requires human inspection of the 15 rendered fixed-camera MP4s at 1× normal playback speed.
- **Production Readiness**: **`NOT ACHIEVED`** — gated on human visual sign-off of `Tests A–E` before re-authoring any 24-second+ multi-exchange combat scene.

---

## 1. Summary of Root Causes & Architectural Recovery

Following the visual rejection of the Phase 30 24-second `yuu-vs-kairyu` demonstration (which scored `82/100` on legacy technical checks while exhibiting rigid upright guards, repetitive neutral resets, `0.68 m` chest-to-chest crowding, backward waist-tipping recoils, and 1-frame solver snaps), we suspended feature/UI expansion and executed a ground-up motion quality recovery:

1. **Mandatory Visual Failure Audit ([MOTION_FAILURE_AUDIT.md](file:///D:/AnimationEngineProject/docs/project-ekza/MOTION_FAILURE_AUDIT.md))**:
   - Extracted and visually audited 108 frames across all 9 reported problem windows, tracing every defect to exact frames, joint angles, and originating stages.
2. **11-Stage Differential Diagnostics & Canonical Ordering ([PIPELINE_STAGE_DIAGNOSTICS.md](file:///D:/AnimationEngineProject/docs/project-ekza/PIPELINE_STAGE_DIAGNOSTICS.md))**:
   - Proved that Stage 7 (`foot_planting`) running *after* Stage 5 (`interaction`) shifted weapon tips by `6.58 cm`, and Stage 9 (`refineCompiledScene`) created `100% (12/12)` of the `30.2°–37.3°` single-frame pops.
   - Reordered [compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts) so `foot_planting` settles the pelvis *before* `interaction` (`0.00 cm` planted-foot shift during clashes), seeded `inertialization` strictly from pure-FK `prevNlaPose`, and fixed world-to-local CoM projection in [assist.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/physics/assist.ts).
3. **Temporally Coherent IK & Constraint Stack ([CONSTRAINT_STABILITY_REPORT.md](file:///D:/AnimationEngineProject/docs/project-ekza/CONSTRAINT_STABILITY_REPORT.md))**:
   - Implemented [temporalIk.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/ik/temporalIk.ts) with $C^2$ quintic envelopes, pre-slerp geodesic trust-region rate bounding, prev-frame bend-plane pole stabilization, whole-body sword reach (`Spine` + `Chest` + `Arm` + `Head`) with a `0.25 m` chest anti-crowding sphere, partition-of-unity foot-interval crossfades, and centerline-crossing-invariant skew-blade separation ($\mathbf{u}_A \times \mathbf{u}_B$).
4. **Reference-Driven Whole-Body Templates & Non-Resetting Combat State Machine**:
   - Built [stateMachine.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/combat/stateMachine.ts) and upgraded all 20 primitives in [primitives.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/combat/primitives.ts) using the verified workspace HEMA visual study ([REFERENCE_BREAKDOWN_V1_3.md](file:///D:/AnimationEngineProject/out/phase20-reference-duel-v1-3/REFERENCE_BREAKDOWN_V1_3.md), Farrell vs Malagutti 2019 `1:47–2:11`) and approved 20-bone diagonal cleave asset.
   - Eliminated hardcoded `{ u: 0, ...GUARD_BASE }` and `{ u: 1, ...GUARD_BASE }` boundary resets; primitives now inherit `inState` (`leadFoot`, `guardLine`, `weightOnLead`, `pose`) and emit `outState`, enabling continuous forehand $\rightarrow$ rising overhead *moulinet* reverse cuts (`alber_low_follow -> vom_tag_high`), alternating `100%`-supported footwork, offline `45°` lateral slips, and rear-foot-braced recoils.
   - Verified and corrected right-handed `VoxelRig` thoracic yaw direction ($z'_{\text{RightShoulder}} = +6s\sin\theta_y$) paired with exact `Head` counter-rotation so forehand cuts drive the right shoulder *into* the strike while keeping the fighter's face and gaze locked straight forward on the opponent.
5. **10-Category Honest Motion Quality Validator ([analyzer.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/analyzer.ts))**:
   - Evaluates Float32-quantized exported playback across Categories `1–4` (Technical Correctness), Categories `5–9` (Biomechanical & Visual Heuristic Proxies), and Category `10` (`Human Visual Acceptance`, which defaults to `PENDING_HUMAN_REVIEW` with `score: null` and strictly blocks `productionReady: true` without human playback sign-off).

---

## 2. Incremental Isolated Validation (`Tests A–E`) — Before vs After

All 5 clips were rendered at fixed diagnostic camera angles with **zero motion blur, zero camera shake, zero PixelFX, and zero frame interpolation**:
- Summary Dataset: [tests-a-to-e-compile-summary.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/tests-a-to-e-compile-summary.json) & [render-metrics.json](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/render-metrics.json)

| Test Clip | Duration / Frames | Tech (Cat 1–4) | Biomech (Cat 5–9) | Cat 10 Human Gate | Defects | Min Chest Sep (m) | Clash / Evasion Accuracy | Visual Contact Sheet |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Test A — Natural Guard** | `3.5s` (`211f`) | `PASS` | `PASS` | `PENDING_HUMAN_REVIEW` | **`0`** | `1.52 m` | Living *Pflug* (`~48°`) vs *Vom Tag* roof slope | [testA-contact-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard-contact-sheet.png) |
| **Test B — Natural Approach** | `3.5s` (`211f`) | `PASS` | `PASS` | `PENDING_HUMAN_REVIEW` | **`0`** | `1.42 m` | `100%` foot support, alternating steps into measure | [testB-contact-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testB_natural_approach-contact-sheet.png) |
| **Test C — Single Sword Slash** | `2.6s` (`157f`) | `PASS` | `PASS` | `PENDING_HUMAN_REVIEW` | **`0`** | Single actor | Hip-before-chest kinetic chain, forward gaze lock | [testC-contact-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testC_single_slash-contact-sheet.png) |
| **Test D — Single Weapon Clash** | `3.6s` (`217f`) | `PASS` | `PASS` | `PENDING_HUMAN_REVIEW` | **`0`** | `1.27 m` | `clash_d1` gap `-1.26 cm`, visible deflection & step | [testD-contact-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testD_single_clash-contact-sheet.png) |
| **Test E — Continuous Combo** | `6.8s` (`409f`) | `PASS` | `PASS` | `PENDING_HUMAN_REVIEW` | **`0`** | `1.22 m` (clashes) | `3/3` clashes (`-0.82..-1.30 cm`), `1/1` slip (`19.4 cm`), `0` resets | [testE-contact-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testE_continuous_combo-contact-sheet.png) |

### Rendered Video Deliverables (`ffprobe` Verified)
- **Test A (`3.5s`)**:
  - [testA_natural_guard-diagnostic-60fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard/testA_natural_guard-diagnostic-60fps.mp4) (`1280×720`, `60fps`, `211f`)
  - [testA_natural_guard-skeleton-debug-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard/testA_natural_guard-skeleton-debug-30fps.mp4) (`1280×720`, `30fps`, `106f`)
  - [testA_natural_guard-before-after-ab-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard/testA_natural_guard-before-after-ab-30fps.mp4) (`1280×720`, `30fps`, `106f`)
- **Test B (`3.5s`)**:
  - [testB_natural_approach-diagnostic-60fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testB_natural_approach/testB_natural_approach-diagnostic-60fps.mp4) (`1280×720`, `60fps`, `211f`)
  - [testB_natural_approach-skeleton-debug-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testB_natural_approach/testB_natural_approach-skeleton-debug-30fps.mp4) (`1280×720`, `30fps`, `106f`)
  - [testB_natural_approach-before-after-ab-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testB_natural_approach/testB_natural_approach-before-after-ab-30fps.mp4) (`1280×720`, `30fps`, `106f`)
- **Test C (`2.6s`)**:
  - [testC_single_slash-diagnostic-60fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testC_single_slash/testC_single_slash-diagnostic-60fps.mp4) (`1280×720`, `60fps`, `157f`)
  - [testC_single_slash-skeleton-debug-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testC_single_slash/testC_single_slash-skeleton-debug-30fps.mp4) (`1280×720`, `30fps`, `79f`)
  - [testC_single_slash-before-after-ab-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testC_single_slash/testC_single_slash-before-after-ab-30fps.mp4) (`1280×720`, `30fps`, `79f`)
- **Test D (`3.6s`)**:
  - [testD_single_clash-diagnostic-60fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testD_single_clash/testD_single_clash-diagnostic-60fps.mp4) (`1280×720`, `60fps`, `217f`)
  - [testD_single_clash-skeleton-debug-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testD_single_clash/testD_single_clash-skeleton-debug-30fps.mp4) (`1280×720`, `30fps`, `109f`)
  - [testD_single_clash-before-after-ab-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testD_single_clash/testD_single_clash-before-after-ab-30fps.mp4) (`1280×720`, `30fps`, `109f`)
- **Test E (`6.8s`)**:
  - [testE_continuous_combo-diagnostic-60fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testE_continuous_combo/testE_continuous_combo-diagnostic-60fps.mp4) (`1280×720`, `60fps`, `409f`)
  - [testE_continuous_combo-skeleton-debug-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testE_continuous_combo/testE_continuous_combo-skeleton-debug-30fps.mp4) (`1280×720`, `30fps`, `205f`)
  - [testE_continuous_combo-before-after-ab-30fps.mp4](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testE_continuous_combo/testE_continuous_combo-before-after-ab-30fps.mp4) (`1280×720`, `30fps`, `205f`)

---

## 3. AI Token & Production Efficiency Measurements (Section 11)

Once the engine recovery was compiled, **all 5 isolated validation clips (`Tests A–E`) were generated purely from compact declarative `ekza-scene/v1` JSON specifications with `0` per-scene engine code modifications** ([build-tests-a-to-e.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase33-recovery/build-tests-a-to-e.mjs)):

| Clip ID | Declarative Spec Lines | Declarative Spec Bytes (~Est. Tokens) | Per-Scene Engine Edits | Local Compile + Refine + Analyze Time | Full 3-Video + Contact Sheet Render Time | Cross-Character Reusability |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `testA_natural_guard` | `46` lines | `796 B` (`~200` tokens) | `0` | `303.4 ms` | `11.51 s` | Shared across `asakura-yuu` & `tachibana-kairyu` |
| `testB_natural_approach` | `76` lines | `1,428 B` (`~360` tokens) | `0` | `220.1 ms` | `10.13 s` | Shared across `asakura-yuu` & `tachibana-kairyu` |
| `testC_single_slash` | `45` lines | `826 B` (`~210` tokens) | `0` | `69.7 ms` | `7.70 s` | Reusable across any `VoxelRigSpec` preset |
| `testD_single_clash` | `104` lines | `2,060 B` (`~515` tokens) | `0` | `284.1 ms` | `10.47 s` | Shared across `asakura-yuu` & `tachibana-kairyu` |
| `testE_continuous_combo` | `177` lines | `3,777 B` (`~945` tokens) | `0` | `460.0 ms` | `17.82 s` | Shared across `asakura-yuu` & `tachibana-kairyu` |

- Compare this against raw per-frame keyframe authoring: `Test E` (`409` frames $\times$ `2` characters $\times$ `20` bones $\times$ `7` TRS floats) represents `114,520` evaluated floating-point values synthesized deterministically in `460 ms` from a `3,777-byte` (`~945-token`) high-level combat intent specification (`>99%` specification reduction vs dense per-frame JSON).

---

## 4. Non-Automatable Visual Aspects & Remaining Honest Limitations

### 4.1 Visual Qualities That Cannot Be Automated Reliably
1. **Perceived Kinetic Snap, Rhythm, and Impact "Weight" at 1× Playback Speed**: Derivative bounds and CoM margins confirm physical plausibility, but whether an attack *feels* heavy, crisp, or dramatic in motion requires human visual judgement at normal playback speed.
2. **Aesthetic Silhouette Appeal & Martial Intent**: Clear forearm-to-chest distance (`>= 0.25 m`) and fighter measure (`>= 1.22 m`) prevent crowded jamming, yet subtle camera-relative line-of-action composition still benefits from human directorial review.
3. **Micro-Timing Nuance Between Exchanges**: Deciding whether a pause feels tense/deliberate versus hesitant cannot be reduced to a sliding-window RMS velocity threshold.

### 4.2 Remaining Structural Limitations of the Current Voxel Rig & Templates
1. **Single-Joint Voxel Foot Block (`No Toe / Ball-of-Foot Roll`)**: The approved 20-bone Character Design V1 skeleton has one `Foot_L/R` joint per leg without a separate toe-bend bone; rear-foot lunge push-offs tilt or settle the cuboid foot block as a single rigid unit rather than rolling onto the ball of the foot.
2. **No Clavicle / Scapula Bones**: Wide `4px` rigid cuboid arms attach directly to `Chest` at `[-6s, 2s, 0]`; extreme overhead or cross-body reaches rely on thoracic `Chest` yaw/roll rather than clavicular elevation.
3. **One-Handed `Weapon_R` Socket**: Weapons are driven by `Hand_R` with `Hand_L` acting as an expressive counter-balance/live off-hand rather than closed-chain two-handed pommel gripping (which causes cuboid chest clipping across the `8px` voxel torso).
4. **24-Second Full Duel Still Deferred**: Per Section 10 scope discipline, we intentionally have **not** regenerated a 24-second fight; advancing beyond the 6.8-second `Test E` combination is gated on user visual review of `Tests A–E`.

---

## 5. Reproduction Commands

```powershell
# 1. Build ekza-engine and run all 34 Vitest unit & Phase 33 regression tests
& "D:\AnimationEngineProject\node_modules\.bin\tsc.cmd" -p D:\AnimationEngineProject\packages\ekza-engine\tsconfig.build.json
& "D:\AnimationEngineProject\out\ekza-studio-lab\apps\web\node_modules\.bin\vitest.cmd" run --config D:\AnimationEngineProject\packages\ekza-engine\vitest.config.ts

# 2. Generate 11-stage before/after differential diagnostic JSON datasets
node D:\AnimationEngineProject\out\project-ekza-phase33-audit\run-stage-audit.mjs
node D:\AnimationEngineProject\out\project-ekza-phase33-audit\run-recovered-audit.mjs

# 3. Compile, validate, and export GLBs + quality reports for isolated Tests A-E
node D:\AnimationEngineProject\out\project-ekza-phase33-recovery\build-tests-a-to-e.mjs

# 4. Render all 15 fixed-camera diagnostic, skeleton-debug, and Before/After MP4s + 5 PNG contact sheets
node D:\AnimationEngineProject\out\project-ekza-phase33-recovery\render-tests-a-to-e.mjs
```
