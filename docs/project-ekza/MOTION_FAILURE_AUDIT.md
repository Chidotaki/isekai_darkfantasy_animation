# PROJECT EKZA — PHASE 33: MANDATORY VISUAL & TELEMETRY MOTION FAILURE AUDIT

**Milestone Reclassification (Effective Immediately):**
- **Engineering foundation (Phases 21–32):** Implemented, subject to further verification.
- **Visual animation quality:** **NOT ACCEPTED** (the Phase 30 24-second `yuu-vs-kairyu` demonstration scored `82/100` technically yet fails visual review due to rigid posture, repetitive guard resets, close-range forearm crowding, upper-body-only clashes, and 1-frame solver twitches).
- **Production readiness:** **NOT ACHIEVED**.

---

## 1. Visual Evidence & Quantitative Dataset Inspected

All findings in this audit were verified directly against rendered frames extracted from [`yuu-vs-kairyu-diagnostic-60fps.mp4`](file:///D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu-diagnostic-60fps.mp4) and [`yuu-vs-kairyu-skeleton-debug-30fps.mp4`](file:///D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu-skeleton-debug-30fps.mp4), cross-checked against 11-stage intermediate pose telemetry:

- **Visual Failure Contact Strips (54 diagnostic + 54 skeleton-debug frames):**
  - Windows 1–3 (`0.0–9.0s`): [`audit-windows-1-to-3.png`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/audit-windows-1-to-3.png)
  - Windows 4–6 (`10.0–14.5s`): [`audit-windows-4-to-6.png`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/audit-windows-4-to-6.png)
  - Windows 7–9 (`15.0–24.0s`): [`audit-windows-7-to-9.png`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/audit-windows-7-to-9.png)
- **11-Stage Differential & Joint Transform Dataset:**
  - [`before-stage-diagnostics.json`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/before-stage-diagnostics.json)
- **Legacy Baseline Reports:**
  - [`quality-report.json`](file:///D:/AnimationEngineProject/out/project-ekza-validation/quality-report.json), [`refiner-diff.json`](file:///D:/AnimationEngineProject/out/project-ekza-validation/refiner-diff.json), [`yuu-vs-kairyu.scene.json`](file:///D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu.scene.json)

---

## 2. Window-by-Window Visual & Kinematic Failure Audit (All 9 Observed Windows)

### Window 1 (`0.0–1.5s`, Frames `0–90` @ 60fps) — Rigid Guard and Approach
1. **Exact Affected Frames:** `f0–f36` (`guard`, `0.00–0.60s`) and `f37–f90` (`advance`, `0.62–1.50s`), followed by boundary snap at `f103` (Yuu) and `f109` (Kairyu).
2. **Extracted Joint Transforms (`f72`, `t=1.20s`):**
   - `guardPoseSimilarityRatio`: **`1.000` (100% of frames)** for both `yuu` and `kairyu` remain within `< 8.5°` mean upper-body deviation from `GUARD_BASE`.
   - Upper body frozen at `UpperArm_R ≈ [-39.0°, -12.6°, -9.2°]`, `Forearm_R ≈ [-47.0°, 6.9°, 5.7°]`, holding both blades nearly vertical (`~80°`) in mirrored statuesque symmetry.
   - During `advance` (`u ∈ [0.36, 0.64]`, `f56–f71`), `activeFootContacts = []` (**zero foot support!**): `Root.z` glides smoothly forward while `Calf_R` kicks up to `849.6°/s` (`f84`) in mid-air with neither foot anchored to the ground.
3. **Originating Actions:** `yuu_0_guard`, `yuu_1_advance`, `kairyu_24_guard`, `kairyu_25_advance`.
4. **Pipeline Stages Involved:**
   - **Stage 0 (`base_action`):** `guard` moves `Hips.y` by only `1.7cm` and `UpperArm_R.x` by `2.3°` over `0.6s`; `advance` leaves a `28%` zero-contact gap (`contacts: R [0..0.36], L [0.64..1.0]`) while keeping upper body locked to `...g0`.
   - **Stage 3 (`root_motion`):** Smoothstep `Root` translation moves the character independently of stance-leg push-off.
5. **Classification:** **Authoring defect** (static `GUARD_BASE` upper body + zero-support stride definition) compounded by **Solver defect** (lack of single-stance CoM transfer & continuous swing-foot clearance).
6. **Isolated Reproduction Test:** **Test A — Natural Guard** (`3.5s`) and **Test B — Natural Approach** (`3.5s`).

---

### Window 2 (`2.5–3.5s`, Frames `150–210` @ 60fps) — Unnatural Strike / Contact / Recovery Sequence
1. **Exact Affected Frames:** `f155–f171` (`clash_1` lead-in), `f172–f181` (`clash_1` hold at `t=2.87s`), `f182–f210` (release into `GUARD_BASE`).
2. **Extracted Joint Transforms (`f174`, `t=2.90s`):**
   - Fighter chest separation drops to `minFighterChestDistM = 1.0539m` (too close for two `0.86–0.88m` blades plus `0.48m` arms).
   - At `f163–f171`, `Forearm_R` spikes to `1,093.9°/s` (`f171`) as world-space 2-bone arm IK pulls `Hand_R` toward `clashCenter` while `Thigh_L/R` and `Hips` remain static underneath.
   - By `f209` (`t=3.48s`), both characters snap directly back into `GUARD_BASE`.
3. **Originating Actions:** `yuu_3_diagonalSlash`, `kairyu_27_highParry`, interaction `clash_1`.
4. **Pipeline Stages Involved:**
   - **Stage 5 (`interaction`):** `resolveInteractionEventsFrame` solves `Hand_R` with `applyTwoBoneIkToPose` + minor `-0.22 rad` `Chest` yaw while ignoring pelvis/stance distance.
   - **Stage 7 (`foot_planting`):** Runs *after* `interaction` and drops `Hips` by up to `6.58cm`, shifting `Weapon_R` tip after `Hand_R` was already solved (**Downstream Invalidation #1**).
5. **Classification:** **Both** — **Solver defect** (upper-arm-only clash IK + downstream FootPlanting invalidation) and **Authoring defect** (`u=1.0: ...g0` forced reset at end of slash/parry).
6. **Isolated Reproduction Test:** **Test C — Single Sword Slash** (`2.5s`) and **Test D — Single Weapon Clash** (`3.5s`).

---

### Window 3 (`4.0–9.0s`, Frames `240–540` @ 60fps) — Repetitive Guard Resets
1. **Exact Affected Frames:** `f240–f540` (especially `f312` @ `5.20s`, `f423` @ `7.05s`, `f537` @ `8.95s`, plus 1-frame twitches at `f260/261` and `f345/346`).
2. **Extracted Joint Transforms:**
   - `guardPoseSimilarityRatio`: **`0.874` (`87.4%` of frames)** for `yuu` and `0.392` for `kairyu` across a 5-second combat exchange!
   - Visual frames at `t=5.20s`, `t=7.05s`, and `t=8.95s` in [`audit-windows-1-to-3.png`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/audit-windows-1-to-3.png) are nearly pixel-identical to `t=1.50s`.
   - At `f345` (`t=5.75s`, `yuu_6_sidestep`), `UpperArm_R` jumps in 1 frame from `[-38.96°, -12.61°, -9.17°]` to `[-40.67°, +3.95°, -36.73°]` (`2,237.5°/s` @ `f261`, `1,933.5°/s` @ `f345`) and snaps back to `[-38.96°, -12.61°, -9.17°]` on `f346`!
3. **Originating Actions:** `yuu_4_recoil` through `yuu_9_recovery`; `kairyu_28_horizontalSlash` through `kairyu_33_stagger`.
4. **Pipeline Stages Involved:**
   - **Stage 0 (`base_action`):** Every primitive in [`primitives.ts`](file:///D:/AnimationEngineProject/packages/ekza-engine/src/combat/primitives.ts) hardcodes `{ u: 0.0, ...g0 }` and `{ u: 1.0, ...g0 }`, erasing stance, momentum, and weapon line after every action.
   - **Stage 9 (`refinement`):** Pass 2 triggers stateless 1-frame `applyTwoBoneIkToPose` at `f260` and `f345` when blades pass within `-2.2cm` during non-clash movement.
5. **Classification:** **Authoring architecture defect** (stateless `GUARD_BASE` boundary conditions) + **Solver defect** (stateless 1-frame refiner IK).
6. **Isolated Reproduction Test:** **Test E — Continuous Combination** (`6.5s`).

---

### Window 4 (`10.0–11.0s`, Frames `600–660` @ 60fps) — Close Spacing and Weak Evasion
1. **Exact Affected Frames:** `f600–f660` (`evade_1` around `t=10.55s`, `f633`; 1-frame twitch at `f614/615`).
2. **Extracted Joint Transforms (`f633`, `t=10.55s`):**
   - `minFighterChestDistM = 1.0203m`.
   - `dodge` primitive pitches `Spine` (`+25.2°`) and `Chest` (`+21.8°`) **forward toward the attacker** while translating laterally by only `stride * 0.12 = 6.6cm` and backward `-6.0cm`, placing Kairyu's head directly in front of Yuu's chest (`audit-windows-4-to-6.png`, Row 1) instead of angled offline slip/voiding out of measure.
   - At `f614` (`t=10.233s`), Kairyu's `UpperArm_R` snaps `32.90°` (`1,973.8°/s`) from `[-28.84°, -15.06°, -18.06°]` → `[-25.46°, +5.76°, -43.73°]` → `[-27.24°, -15.45°, -19.47°]` (`f615`).
3. **Originating Actions:** `yuu_10_horizontalSlash`, `yuu_11_diagonalSlash`, `kairyu_34_lowParry`, `kairyu_35_dodge`.
4. **Pipeline Stages Involved:** **Stage 0 (`base_action`)** (`dodge` forward bend + insufficient offline step) and **Stage 9 (`refinement`)** (`f614` 1-frame separation pulse).
5. **Classification:** **Authoring defect** + **Stage 9 Refiner defect**.
6. **Isolated Reproduction Test:** **Test E — Continuous Combination** (offline slip evasion beat).

---

### Window 5 (`11.7–12.7s`, Frames `702–762` @ 60fps) — Crowded Weapon and Arm Positioning
1. **Exact Affected Frames:** `f708–f738` (`clash_3` around `t=12.10s`, `f726`).
2. **Extracted Joint Transforms (`f726`, `t=12.10s`):**
   - `minFighterChestDistM = 0.8329m` (`83.3cm` chest-to-chest!).
   - Because `guideBladeToContactPoint` places the `68%` blade mark (`0.58m` from `Hand_R`) at `clashCenter` (`0.416m` ahead of each fighter's chest), `desiredHandPos` is pushed **behind the front plane of each fighter's torso**, forcing `UpperArm_R` (`132.2°` stage delta on Kairyu at `f726`, `1,524.9°/s` on Yuu at `f720`) to jam elbows backward and crowd forearms across the chest.
3. **Originating Actions:** `yuu_12_verticalSlash`, `kairyu_36_deflection`, interaction `clash_3`.
4. **Pipeline Stages Involved:** **Stage 3 (`root_motion`)** (cumulative root drift without combat-measure regulation) and **Stage 5 (`interaction`)** (solving arm IK to a crowded midpoint without adjusting body distance or contact fraction).
5. **Classification:** **Solver & whole-body coordination defect** (violating Section 5 & Section 8: forcing arm IK to reach an unnaturally close contact target instead of regulating stance/measure).
6. **Isolated Reproduction Test:** **Test D — Single Weapon Clash** and **Test E — Continuous Combination**.

---

### Window 6 (`13.0–14.5s`, Frames `780–870` @ 60fps) — Insufficient Natural Movement
1. **Exact Affected Frames:** `f780–f870` (plus `Calf_R` refiner spikes at `f792` Kairyu and `f848` Yuu).
2. **Extracted Joint Transforms:**
   - `guardPoseSimilarityRatio`: **`1.000` (100% of frames)** for both `yuu` and `kairyu`!
   - Both fighters slide backward (`retreat`) and stand in `guard` with frozen upper bodies while `Stage 9: Refinement` injects a `39.32°` `Calf_R` delta at `f848` (Yuu) and `39.65°` at `f794` (Kairyu).
3. **Originating Actions:** `yuu_13_recovery`, `yuu_14_retreat`, `yuu_15_guard`; `kairyu_37_retreat`, `kairyu_38_guard`.
4. **Pipeline Stages Involved:** **Stage 0 (`base_action`)** (dead `guard`/`recovery`/`retreat` upper-body curves) + **Stage 9 (`refinement`)** (Pass 3 foot-planting re-anchor conflict).
5. **Classification:** **Authoring defect** + **Stage 9 Refiner defect**.
6. **Isolated Reproduction Test:** **Test A — Natural Guard** and **Test B — Natural Approach**.

---

### Window 7 (`15.0–17.5s`, Frames `900–1050` @ 60fps) — Excessive Upper-Body Dependence
1. **Exact Affected Frames:** `f940–f1035` (`clash_4` at `f963`, `t=16.05s`; `stagger`/`recoil` at `f1005–f1025`, `t=16.85s`).
2. **Extracted Joint Transforms (`f1011`, `t=16.85s`):**
   - `minFighterChestDistM = 0.9062m`.
   - During `yuu_17_stagger` and `kairyu_41_recoil`, `Spine.x = -13.8°` and `Chest.x = -14.9°` (`~28.7°` combined backward waist hyperextension) while both feet stay narrow underneath (`contacts` only locks `R` at `[0.65..1.0]`), making both voxel characters tip backward from the waist like rigid statues instead of stepping a rear support foot back under their displaced Center of Mass (`audit-windows-7-to-9.png`, Row 1, col 5).
3. **Originating Actions:** `yuu_16_highParry`, `yuu_17_stagger`; `kairyu_40_counterattack`, `kairyu_41_recoil`.
4. **Pipeline Stages Involved:** **Stage 0 (`base_action`)** (waist-hinge recoil without rear-foot step) and **Stage 4 (`physical_assist`)** (`applyWeightTransferAssist` ran at world origin *before* `Root` transform in `compiler.ts`!).
5. **Classification:** **Whole-body authoring defect** + **Pipeline stage-ordering defect**.
6. **Isolated Reproduction Test:** **Test D — Single Weapon Clash** (rear-foot-supported recoil).

---

### Window 8 (`19.1–20.1s`, Frames `1146–1206` @ 60fps) — Crowded Clash and Awkward Silhouette
1. **Exact Affected Frames:** `f1152–f1182` (`clash_5` around `t=19.35s`, `f1161`), including **all 15 `jointLimitViolations` (`f1160–f1174`)**.
2. **Extracted Joint Transforms (`f1161`, `t=19.35s`):**
   - **`minFighterChestDistM = 0.6802m`** (`68.0cm` chest-to-chest — less than one sword blade length!).
   - Yuu `UpperArm_R` stage delta reaches **`150.04°`** (`f1167`, `1,863.9°/s` @ `f1158`), and Kairyu `Hand_R` twists to `localEulerDeg = [-0.26°, -16.78°, -99.63°]`, exceeding its `85°` anatomical swing limit by **`14.70°` across 15 consecutive frames (`f1160–f1174`)**.
   - Visually (`audit-windows-7-to-9.png`, Row 2, cols 2–3), both hilts and forearms collapse into an unreadable knot between the fighters' chins.
3. **Originating Actions:** `yuu_20_weaponClash`, `kairyu_44_diagonalSlash`, interaction `clash_5`.
4. **Pipeline Stages Involved:** **Stage 3 (`root_motion`)** (`0.68m` spacing collapse) + **Stage 5 (`interaction`)** (`guideBladeToContactPoint` running `enforceLimits: false` without torso/stance spacing correction).
5. **Classification:** **Solver & measure-control defect**.
6. **Isolated Reproduction Test:** **Test D — Single Weapon Clash** and **Test E — Continuous Combination**.

---

### Window 9 (`21.5–24.0s`, Frames `1290–1440` @ 60fps) — Mechanical Return to Guard
1. **Exact Affected Frames:** `f1290–f1440` (`150` frames = `2.50s`).
2. **Extracted Joint Transforms (`f1368`, `t=22.80s`):**
   - `guardPoseSimilarityRatio`: **`1.000` (100% of frames)** for both `yuu` and `kairyu`!
   - All 6 sampled frames (`21.55s` to `23.95s` in `audit-windows-7-to-9.png`, Row 3) are virtually frozen mannequins in identical `GUARD_BASE` poses.
3. **Originating Actions:** `yuu_21_disengage`, `yuu_22_recovery`, `yuu_23_guard`; `kairyu_45_disengage`, `kairyu_46_recovery`, `kairyu_47_guard`.
4. **Pipeline Stages Involved:** **Stage 0 (`base_action`)** (neutral `GUARD_BASE` reset + absence of asymmetric post-combat stance, breathing, and weight micro-shift).
5. **Classification:** **Authoring & state-machine defect**.
6. **Isolated Reproduction Test:** **Test A — Natural Guard** and **Test E — Continuous Combination**.

---

## 3. Forensic Root-Cause Audit of Reported Technical Warnings

### A. All 12 Single-Frame `30.2°–37.3°` Rotation Warnings (`quality-report.json`)
Cross-comparing pre-refinement (`Stage 8: final_fk`) against post-refinement (`Stage 9: refinement`) in [`before-stage-diagnostics.json`](file:///D:/AnimationEngineProject/out/project-ekza-phase33-audit/before-stage-diagnostics.json) proves that **0 of the 12 warnings existed after Stage 8** (`preRefineStepDeg ≤ 4.13°` on every single frame) — **all 12 were injected by `Stage 9: refineCompiledScene`**:

| Defect ID | Character | Frame (`t`) | Bone | Pre-Refine Step | Post-Refine Step (`deg/s`) | Exact Cause in `refiner.ts` |
| --- | --- | --- | --- | --- | --- | --- |
| `def_0` | `yuu` | `f103` (`1.717s`) | `Calf_R` | `1.64°` | `31.93°` (`1,915.5°/s`) | Pass 3 re-ran `applyFootPlantingToPose` with unmerged raw intervals (`blendOut: 0.05`) hitting binary `lock.w < 0.25` switch (`65.75° → 33.83° → 49.70°`). |
| `def_7` | `kairyu` | `f109` (`1.817s`) | `Calf_R` | `1.64°` | `31.48°` (`1,888.6°/s`) | Same Pass 3 re-anchor + binary `lock.w < 0.25` switch (`65.26° → 33.78° → 49.42°`). |
| `def_1, def_2` | `yuu` | `f237–238` (`3.95s`) | `UpperArm_R` | `1.18° / 1.20°` | `34.81° / 35.00°` (`2,100°/s`) | Pass 2 called stateless `applyTwoBoneIkToPose` on **1 isolated frame (`f237`)**, snapping roll `z: -19.3° → -48.6° → -18.0°`. |
| `def_3, def_4` | `yuu` | `f260–261` (`4.33s`) | `UpperArm_R` | `2.77° / 3.12°` | `36.83° / 37.29°` (`2,237.5°/s`) | Pass 2 isolated 1-frame IK pulse on `f260` (`z: -9.9° → -44.6° → -9.1°`). |
| `def_8, def_9` | `kairyu` | `f260–261` (`4.33s`) | `UpperArm_R` | `3.29° / 4.13°` | `30.75° / 30.18°` (`1,844.9°/s`) | Same Pass 2 isolated 1-frame IK pulse on `f260` (`z: +24.0° → -12.6° → +19.8°`). |
| `def_5, def_6` | `yuu` | `f345–346` (`5.75s`) | `UpperArm_R` | `0.00° / 0.00°` | `32.22° / 32.22°` (`1,933.5°/s`) | Pass 2 isolated 1-frame IK pulse on `f345` (`z: -9.2° → -36.7° → -9.2°`). |
| `def_10, def_11` | `kairyu` | `f614–615` (`10.23s`) | `UpperArm_R` | `0.95° / 0.93°` | `32.90° / 32.05°` (`1,973.8°/s`) | Pass 2 isolated 1-frame IK pulse on `f614` (`z: -18.1° → -43.7° → -19.5°`). |

### B. All 15 Mild Joint-Limit Violations (`quality-report.json`)
- **Exact Frames & Bone:** `kairyu` `Hand_R` on frames **`f1160..f1174`** (`t = 19.333s..19.567s`, `clash_5`, Window 8).
- **Magnitude:** `9.98°` to `14.70°` beyond `Hand_R`'s `85°` cone swing limit (`localEulerDeg ≈ [-0.23°, -16.95°, -99.63°]`; pre-refinement excess was `23.27°`, partially damped to `14.70°` by Refiner Pass 1).
- **Exact Root Cause:** Fighter chest spacing collapsed to `0.6802m` in Window 8 while `guideBladeToContactPoint` (`Stage 5: interaction`) used unconstrained `quatShortestArc` (`enforceLimits: false`) on `Hand_R` alone instead of maintaining natural combat measure (`~1.30–1.50m`) and distributing blade alignment across torso, shoulder, elbow, and wrist within anatomical limits.

### C. Critical `PoseBuffer.clone()` World-Transform Cache Bug Discovered & Fixed
- During 11-stage instrumentation, we also uncovered a latent bug in [`voxelRig.ts`](file:///D:/AnimationEngineProject/packages/ekza-engine/src/rig/voxelRig.ts): `PoseBuffer.clone()` copied `worldMat` and `dirty = false` without copying `worldXfCache`, causing cloned clean poses to return `[0, 0, 0]` on `getWorldPos()` unless `evaluateFK(true)` was forced. This has been fixed directly in `PoseBuffer.clone()`.
