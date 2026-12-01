# Isekai Dark Fantasy — Motion Retargeting Phase 2 Report

**Branch:** `feat/retarget-phase2`  
**Characters:** Asakura Yuu & Tachibana Kairyū (**Character Design V1 — Locked**, unchanged 64×64 skins, rigid Minecraft cuboid limbs, concealed neck & knees)  
**Source Data:** Quaternius — *Universal Animation Library* (Standard Free Edition, CC0 1.0 Universal, [AnimationLibrary_Godot_Standard.gltf](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf))

---

## 1. Reusable Multi-Character Retargeting Pipeline

Refactored the Phase 1 prototype into a single declarative retargeting engine ([retarget-quaternius.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-quaternius.mjs)) generating a shared, deterministic, frame-indexed library ([quaterniusRetargetLibrary.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/quaterniusRetargetLibrary.ts)):
- Supports **any Character V1 ID** (`asakura-yuu` scale `1.00`, `tachibana-kairyu` scale `1.02`) and **any verified Quaternius clip sequence** without duplicating scripts.
- Computes exact 3D forward kinematics of `MinecraftSkinCharacter`'s leg hierarchy (`computeMcFootLocal`) to lock stance feet directly to `y = 0` and integrate forward locomotion from the character's own lowest shoe displacement.
- Renders synchronously in Remotion on Frame 0 (zero GLB pop-in).

---

## 2. Phase 2 Test Results & Measured Metrics

| Test | Character | Verified Source Clips | Duration | Distance | Max Stance Drift | Min Foot Y |
|------|-----------|-----------------------|----------|----------|------------------|------------|
| **1. Refined Walk/Stop** | Tachibana Kairyū | `Walk_Loop` → `Idle_Loop` | `3.00s` (90f) | `1.177 m` | **`0.049 mm`** | `-0.051 mm` |
| **Test A — Sit/Stand** | Asakura Yuu | `Sitting_Enter` → `Sitting_Idle_Loop` → `Sitting_Exit` | `4.00s` (120f) | Stationary (`rootZ = -0.187m` seated) | Feet pinned on floor | `-0.047 mm` |
| **Test B — Jog/Stop** | Tachibana Kairyū | `Jog_Fwd_Loop` → `Idle_Loop` | `3.00s` (90f) | `2.971 m` | **`0.050 mm`** | `-0.046 mm` |

---

## 3. Delivered Previews & Honest Visual Evaluation

All compositions are implemented in [RetargetPhase2Tests.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/RetargetPhase2Tests.tsx) and registered in [src/threejs/index.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx). Local renders (`out/motion-test/`, gitignored):
- **Refined Walk/Stop (1080p, 30 FPS, 3.0s):** [kairyu-walk-refined-p2.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-walk-refined-p2.mp4)
- **Test A — Yuu Sit/Stand (1080p, 30 FPS, 4.0s):** [yuu-sit-stand-p2.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/yuu-sit-stand-p2.mp4)
- **Test B — Kairyū Jog/Stop (1080p, 30 FPS, 3.0s):** [kairyu-jog-stop-p2.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-jog-stop-p2.mp4)
- **Representative 6-Frame Contact Sheet (1080p PNG):** [retarget-p2-sheet.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/retarget-p2-sheet.png)

### Visual QA Findings
1. **Refined Walk/Stop (`kairyu-walk-refined-p2.mp4`):** Damping torso pitch/roll (`0.42×`/`0.32×`) and head pitch/roll (`0.30×`/`0.22×`) removed the excessive head/torso bob from Phase 1 while keeping the lively walking cadence, opposing arm swing, and shoulder counter-rotation. Final stop settles cleanly upright with grounded feet (`0.049 mm` stance drift).
2. **Test A — Yuu Sit/Stand (`yuu-sit-stand-p2.mp4`):** Pelvis lowers smoothly onto the chair cushion (`y = 0.225 m`), knees align cleanly at the front seat edge, shins drop vertically to grounded feet, torso leans subtly during sit/rise, and Yuu recovers into a clean standing pose (`3.39s–4.00s`) with full headroom and zero knee/neck gaps.
3. **Test B — Kairyū Jog/Stop (`kairyu-jog-stop-p2.mp4`):** Faster `Jog_Fwd_Loop` locomotion (`2.971 m`) reads convincingly even with rigid Minecraft limbs — crisp arm drive, clear forward lean, `0.050 mm` stance lock, and smooth deceleration into a balanced stop.

### Remaining Limitations
- Rigid single-segment arms (no elbow hinge) and rigid two-segment legs (no ankle hinge) remain intentional Character Design V1 constraints; faster motions like `Jog_Fwd_Loop` look clean with `0.62×` knee damping, though high-intensity combat clips in future phases may benefit from testing whether rigid arms read cleanly on wide sword swings.
- Dedicated 90-degree turning clips still require an authored CC0/Pro turn clip outside the Free Standard pack.
