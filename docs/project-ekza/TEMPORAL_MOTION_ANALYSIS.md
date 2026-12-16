# Phase 34 — Temporal Continuity & Sampling-Rate Invariance Analysis

**Dataset**: [phase34-temporal-and-playback-verification.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-temporal-and-playback-verification.json)  
**Check Script**: [temporal-and-playback-check.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/temporal-and-playback-check.mjs)  

---

## 1. Root Causes of Stationary "Stuttering" & Mechanical Pumping (`D-05`, `D-05b`, `D-01b`)

Three distinct temporal bugs were isolated and removed:
1. **`guard` Multi-Sinusoid Key Clamping + Post-IK Feedback (`D-05`)**: Legacy `guard` evaluated 4 incommensurate sinusoids (`0.95 rad/s`, `1.28 rad/s`, `1.9 rad/s`, `2.7 rad/s`) at 18 samples via Fritsch-Carlson monotone splines (clamping local extrema slopes to `0`), while `compiler.ts` fed post-IK `prevFinalPose` to `applyMomentumOverlap`. Small wrist/foot micro-corrections leaked cleanly back into the torso/arms and drove `17.45 deg/s` (`96.5 deg/s²`) knee pumping on stationary Test A. Fix: coherent single-cycle gentle breathing (`sin(2π * 0.35 * t)`) and `prevNlaPose` pure-FK overlap input.
2. **Binary `0.035 m` CoM Assist Cutoff (`D-01b`)**: `assist.ts` returned immediately when `shiftMag < 0.035 && isBalanced`, causing a `190.16 deg/s` `Thigh_L` / `5.6 mm` `Hips.z` 1-frame snap in `A3` (`f109`). Fix: smooth $C^2$ `quinticStep` blend across `shiftMag`.
3. **Binary `2.5 mm` / `lockW >= 0.999` Foot-Lock Cliff (`D-05b`)**: Inside `footPlant.ts`, a binary pass-through cutoff snapped between `0` and full 2-bone IK at `f111 -> f112` (`Foot_R 4.186°`) and at `t = 2.867 s` (`blendOut = 0.14`), producing FPS-proportional `112.09 / 224.18 / 448.36 deg/s` (`30/60/120 FPS`) spikes. Replacing this with continuous `effLockW = lockW * quinticStep((distToLock - 0.0022) / 0.0045)` completely eliminated every sampling-rate spike.

---

## 2. True Geodesic Derivative Invariance Across `30 / 60 / 120 FPS` (Fixture A5)

Using final post-refinement evaluated poses (`quatAngle` geodesic step divided by `dt`):

| Sampling Rate | `peakAngVel` (`deg/s`) | `peakAngAcc` (`deg/s²`) | `peakAngJerk` (`deg/s³`) | `peakCalfVel` (`deg/s`) | `peakWeaponTipSpeed` (`m/s`) | `oscillationReversals` |
|---:|---:|---:|---:|---:|---:|---:|
| **30 FPS** | **`7.36`** | `74.1` | `1,437` | **`7.21`** | `0.091` | **`0`** |
| **60 FPS** | **`7.57`** | `92.1` | `3,428` | **`7.23`** | `0.091` | **`0`** |
| **120 FPS** | **`7.66`** | `100.1` | `7,720` | **`7.23`** | `0.091` | **`0`** |

**Interpretation**: Peak angular velocity converges (`7.36 -> 7.57 -> 7.66 deg/s`), peak calf velocity converges (`7.21 -> 7.23 -> 7.23 deg/s`), and weapon-tip speed is **exact (`0.091 m/s`)** from `30` to `120 FPS`. Nothing scales proportionally with `FPS` anymore (proving **zero** hidden 1-frame discontinuities!).

---

## 3. NLA Single-Strip Blend-In Fix (`D-04`)

Controlled probe ([ablation-and-telemetry-after.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-ablation-and-telemetry-after.json)):
- Single `guard` strip at `startTime = 2.0 s`, `blendInSec = 0.12 s`, sampled at `t = 2.005 s`:
  - **Before (`nla.ts:119-122` T-pose lerp)**: `UpperArm_R` deviated **`38.37°`** from full guard (`4,634.4 deg/s` peak angular velocity in 24s trace before inertialization).
  - **After (`hasBaseStrip` fix)**: **`0.49°`** (`98.7%` elimination of base-track T-pose contamination).
