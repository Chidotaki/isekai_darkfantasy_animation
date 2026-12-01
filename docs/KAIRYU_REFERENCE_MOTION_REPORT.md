# Tachibana Kairyū — Reference-Driven Animation Experiment Report

**Branch:** `feat/kairyu-reference-motion-test`  
**Character:** Tachibana Kairyū (**Character Design V1 — Locked**, unchanged 64×64 skin, classic Minecraft proportions, concealed neck & knee joints)  
**Baseline Compared Against:** V5 Stepping Turn (`kairyu-turn-v5-normal.mp4` / `evaluateSteppingTurn90`)  
**Methodology:** Reference-driven 16-key choreographed storyboard (`P01–P16`) + analytical dual-foot 2-bone leg IK in world space (no procedural sine-wave gait, no Blender dependency, no motion-capture claim).

---

## 1. Objective & Architectural Shift (V5 → Reference-Driven)

Prior V1–V5 tests used forward-kinematics (FK) leg angles with single-foot root-chasing. That approach could lock at most one supporting foot at a time and tended to produce stiff, upright turning silhouettes.

This experiment replaces procedural gait curves with:
1. **Explicit Authored Storyboard Keyframes** ([kairyuReferenceMotion.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/kairyuReferenceMotion.ts)) — 16 timestamped poses (`P01–P16`, `0.00s–6.00s`) specifying pelvis world position, hip yaw, torso pitch/yaw/roll, head pitch/yaw/roll, right/left arm rotations, independent world-space foot targets (`footR`, `footL`), and explicit `plantedR`/`plantedL` stance flags.
2. **Independent Dual-Foot Analytical 2-Bone Leg IK** (`solveTwoBoneLegIK`) — solves upper-leg pitch (`legX`) and knee bend (`kneeX`) directly against `MinecraftSkinCharacter`'s Three.js `Euler('XYZ')` leg hierarchy (`SEG_LEN = 0.31824 m`, `FULL_LEG = 0.63648 m`, `HIP_HALF_W = 0.10608 m`).
   - Allows **both feet** to remain pinned simultaneously during double-support weight transfer.
   - Guarantees zero sideways knee twist, preserving concealed rigid Minecraft knee joints.
   - Computes exact 3D forward-kinematics foot positions (`actualFeet`) alongside live world-space drift in millimeters.

---

## 2. Storyboard & Timing Breakdown (6.00s, 30 FPS, 180 Frames)

| Key | Time | Phase | Authored Beat | Support State |
|-----|------|-------|---------------|---------------|
| `P01` | `0.00s` | Walk Forward (`+X`) | Start contact (R forward, L back) | Double (`R` + `L`) |
| `P02` | `0.38s` | Walk Forward (`+X`) | Passing (R support, L lifts) | Right (`R`) |
| `P03` | `0.74s` | Walk Forward (`+X`) | Step 1 contact (L plants, R push-off) | Double (`R` + `L`) |
| `P04` | `1.12s` | Walk Forward (`+X`) | Passing (L support, R lifts) | Left (`L`) |
| `P05` | `1.50s` | Walk Forward (`+X`) | Step 2 contact (R plants, L push-off) | Double (`R` + `L`) |
| `P06` | `2.02s` | Decelerate | Braking step (R supports, L brings forward) | Right (`R`) |
| `P07` | `2.50s` | Decelerate | Supporting L established + head leads toward `+Z` | Double → Left |
| `P08` | `2.90s` | Stepping Turn (`+X → +Z`) | Free-foot lift (L anchored, R steps toward `+Z`) | Left (`L`) |
| `P09` | `3.28s` | Stepping Turn (`+X → +Z`) | R plants toward `+Z` & double-support weight transfer | Double (`R` + `L`) |
| `P10` | `3.66s` | Stepping Turn (`+X → +Z`) | Trailing L lifts & swings into `+Z` (R anchored) | Right (`R`) |
| `P11` | `4.04s` | Continue Walk (`+Z`) | Seamless walk contact along `+Z` (L plants) | Double (`R` + `L`) |
| `P12` | `4.45s` | Continue Walk (`+Z`) | Passing along `+Z` (L support, R lifts) | Left (`L`) |
| `P13` | `4.86s` | Continue Walk (`+Z`) | Walk contact along `+Z` (R plants) | Double (`R` + `L`) |
| `P14` | `5.26s` | Continue Walk (`+Z`) | Decelerating passing (R support, L closes) | Right (`R`) |
| `P15` | `5.64s` | Continue Walk (`+Z`) | Final braking contact (both feet grounded) | Double (`R` + `L`) |
| `P16` | `6.00s` | Continue Walk (`+Z`) | Balanced final standing settle | Double (`R` + `L`) |

---

## 3. Foot-Contact Verification (180-Frame World-Space Measurement)

Verified deterministically across all 180 frames via [measure-reference-drift.cjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/measure-reference-drift.cjs):

```json
{
  "framesChecked": 180,
  "maxPlantedDriftRightMm": 1.624,
  "worstFrameRight": 99,
  "maxPlantedDriftLeftMm": 1.267,
  "worstFrameLeft": 94,
  "maxPlantedFloorErrRightMm": 0.953,
  "maxPlantedFloorErrLeftMm": 0.073
}
```

- **Horizontal planted-foot drift:** `<= 1.62 mm` (Right) and `<= 1.27 mm` (Left) across the entire 6-second L-shaped walk + turn + walk-out.
- **Vertical floor contact error:** `<= 0.95 mm` (Right) and `<= 0.07 mm` (Left).
- **Double-support stability:** Both feet remain simultaneously locked during weight-transfer beats (`P07`, `P09`, `P11`, `P15–P16`).

---

## 4. Delivered Compositions & Media Verification

All compositions are registered in [src/threejs/index.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx) and implemented in [src/threejs/KairyuReferenceMotionTest.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/KairyuReferenceMotionTest.tsx):

| Composition | Output File (local `out/motion-test/`, gitignored) | Spec | Purpose |
|-------------|-----------------------------------------------------|------|---------|
| `KairyuReferenceMotionTest` | `kairyu-ref-normal.mp4` | `1920×1080`, 30 FPS, 180f, `6.00s`, H.264, silent (0 audio streams) | Primary full-speed review |
| `KairyuReferenceMotionHalfSpeed` | `kairyu-ref-halfspeed.mp4` | `1280×720`, 30 FPS, 360f, `12.00s`, 0.5× speed | Slow-motion foot/weight review |
| `KairyuReferenceMotionDebug` | `kairyu-ref-debug.mp4` | `1280×720`, 30 FPS, 180f, `6.00s` | Foot anchors, L-path trace, support phase & live mm drift HUD |
| `KairyuReferenceContactSheet` | `kairyu-ref-contact-sheet.png` | `1920×1080` 4×2 grid | Key-pose silhouette sheet (`P01, P03, P05, P07, P08, P09, P10, P13`) |
| `KairyuReferenceVsV5` | `kairyu-ref-vs-v5.mp4` | `1280×720`, 30 FPS, 75f, `2.50s` | Side-by-side aligned turn comparison (`V5 0.00–2.50s` vs `REF 2.25–4.75s`) |

`ffprobe` verification on `kairyu-ref-normal.mp4` confirmed `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, and `0` audio streams.  
Repository gates (`npm run check`, `npm run check:production`, `npm run check:assets`) all passed with exit code `0`.

---

## 5. Honest Visual QA Findings & Remaining Limitations

### What Improved Clearly Over V5
- **Weight & knee flexion:** In `kairyu-ref-vs-v5.mp4`, V5 looks stiff and pillar-legged, whereas the reference-driven pass visibly drops weight into the knees, shifts pelvis balance over the supporting foot, and swings arms in restrained opposition.
- **Head-leads-turn anticipation:** At `2.0–2.5s` (`P07`), Kairyū looks toward `+Z` before his pelvis and legs complete the turn.
- **Real stepping turn & seamless walk-out:** Left foot stays anchored while Right steps cleanly into `+Z`, followed by double-support transfer, trailing Left recovery, and continuous forward steps along `+Z` with zero snapping.
- **Framing & character lock:** Full body remains comfortably inside the fixed 3/4 frame from start to finish; Character Design V1 skin, hair, proportions, and concealed joints are completely preserved.

### Remaining Limitations (Honest Assessment)
1. **Rigid lower-leg / shoe block (no ankle joint):** Because Character Design V1 keeps authentic rigid Minecraft limbs with the shoe painted onto the lower leg, bending the knee tilts the bottom of the shoe slightly during mid-stride push-off. Adding an ankle hinge would break the locked V1 silhouette.
2. **Hand-authored easing vs. organic mocap:** Keyframes use smooth cosine interpolation between 16 authored beats. While substantially more grounded than V1–V5, it does not replicate subtle optical-mocap micro-asymmetries (e.g., shoulder roll lag, breathing, or uneven step cadence).
3. **Single-plane knee IK:** `solveTwoBoneLegIK` bends the knee strictly in the hip-yaw sagittal plane to keep knee seams concealed. That works cleanly for locomotion and 90° turns, but complex future shots (deep crouching, sword stances, lateral combat dodges) would require an explicit knee pole vector or external keyframe curves.

---

## 6. Fallback Workflow Evaluation (For Future Cinematic Shots)

| Approach | Strengths | Limitations | Best Use in This Project |
|----------|-----------|-------------|--------------------------|
| **Three.js Authored Keyframes + Dual-Foot 2-Bone IK** *(used here)* | 100% deterministic in Remotion, zero external software dependency, git-diffable TypeScript data, sub-2mm foot lock, fast iteration. | Hand-authoring complex multi-character combat or expressive acting in code arrays is slow. | **Locomotion, turns, seated/standing transitions, and camera-blocking tests.** |
| **Blockbench Keyframe Animation (`.bbmodel` / JSON curves)** | Purpose-built for Minecraft rigs, visual timeline + graph editor, lightweight free tool, exports clean keyframe JSON importable into Three.js. | Requires maintaining a small JSON-to-`MinecraftCharacterPose` importer; no built-in full-body IK unless rigged with plugins. | **Recommended next step for expressive character acting, gestures, and multi-beat hero shots** without heavy 3D pipeline overhead. |
| **Blender Optional Animation Authoring (glTF/JSON keyframe export)** | Full Rigify/IK/FK control, nonlinear animation (NLA), graph editor, and mocap retargeting if ever needed; exports baked per-frame rotations into Three.js + Remotion. | Heaviest toolchain dependency and rig-sync maintenance; overkill for simple walking/seating beats. | **Only if future episodes require complex dark-fantasy combat choreography or multi-character physical interaction.** |
