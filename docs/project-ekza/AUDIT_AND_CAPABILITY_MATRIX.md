# Project Ekza — Phase 21 Repository Audit & Capability Matrix

**Date**: 2026-12-15  
**Workspace**: `D:\AnimationEngineProject`  
**Isolated Lab**: `D:\AnimationEngineProject\out\ekza-studio-lab` (MIT Licensed)  
**Voxel POC**: `D:\AnimationEngineProject\out\threejs-voxel-poc`  

---

## 1. Repository Inventory

| Area | Path | Role & Status |
|---|---|---|
| Root Remotion 2D Project | `D:\AnimationEngineProject` | Episode 001 2D Remotion setup (`remotion 4.0.545`, `react 19.2.0`). Contains active user character refs & assets (`src/visual/LayeredCharacter.tsx`, `public/asakura_yuu_facial_assets_4x5/`). Keep completely untouched. |
| Three.js Voxel POC | `D:\AnimationEngineProject\out\threejs-voxel-poc` | Active 3D Three.js + R3F + Remotion pipeline (`three 0.187.0`). Houses Character Design V1 (`src/threejs/characterV1.ts`), locked 64×64 skins (`public/assets/voxel-skins/`), rigid 20-bone `SkinnedMesh` GLB builder (`scripts/build-minecraft-rig-v2.mjs`), Quaternius retargeting scripts, and PixelFX integration. |
| Ekza Studio Lab | `D:\AnimationEngineProject\out\ekza-studio-lab` | MIT-licensed headless-first TypeScript 3D animation studio monorepo. Houses `@ekza-studio/anim-core`, `@ekza-studio/doc`, `@ekza-studio/rig`, `@ekza-studio/io`, `@ekza-studio/editor-core`, `@ekza-studio/agent-tools`, `@ekza-studio/mcp-server`, `@ekza-studio/motion-analysis` (stubbed), `@ekza-studio/viewport`, `@ekza-studio/curve-editor`, `apps/web`. |
| AnimStudio Lab | `D:\AnimationEngineProject\out\animstudio-lab` | AGPL-3.0 external experimentation lab from Phase 17/18. Strictly isolated from proprietary/engine runtime code. |
| Phase 20 Baselines | `D:\AnimationEngineProject\out\phase20-reference-duel-v1*` | Immutable archived combat experiments (`v1`, `v1-1`, `v1-2`, `v1-3`). Must remain untouched except for baseline read-only comparison. |
| **New Modular Engine** | `D:\AnimationEngineProject\packages\ekza-engine` | New AI-native, zero-UI, deterministic TypeScript animation engine built in Phases 21–32. |

---

## 2. Engine Capability Matrix

| Capability | Status in Repo Before Phase 21 | Assessment & Decision | Target Architecture |
|---|---|---|---|
| **Vector / Quat / Mat4 Math** | Partially implemented (`@ekza-studio/anim-core`: quat/mat4/SLERP/hemisphere) | Strong baseline, missing **SQUAD**, **swing-twist decomposition**, **cone+twist clamping**, **angular velocity/acceleration/jerk**, and **centroid Catmull-Rom arc-length** parameterization. | **Build & Extend** in `packages/ekza-engine/src/math/` |
| **Animation Curve Engine** | Implemented for AnimX Hermite/Bézier in `@ekza-studio/anim-core` | Missing explicit **Fritsch-Carlson clamped overshoot prevention**, analytical **1st/2nd/3rd derivative evaluation**, **time-remapping/speed ramps**, **intentional impact break tags**, and **SVG curve+derivative diagnostic plots**. | **Build & Extend** in `packages/ekza-engine/src/curves/` |
| **Voxel Rig & Character Design V1** | Implemented (`characterV1.ts` + `build-minecraft-rig-v2.mjs`) | 20-bone rigid cuboid skeleton works cleanly (`weight=1.0`, concealed joints, `Weapon_R/L`). Needed clean separation of visual mesh / deformation skeleton / control rig / metadata / weapon sockets + direct presets for **Yuu & Kairyu**. | **Reuse & Modularize** in `packages/ekza-engine/src/rig/voxelRig.ts` |
| **Two-Bone IK** | Implemented (`@ekza-studio/rig/src/ik/twoBone.ts`) | Analytic hinge+pole+soft reach works well; expose cleanly with joint-limit validation & error telemetry. | **Reuse Concept + Extend** in `packages/ekza-engine/src/ik/twoBone.ts` |
| **Multi-Bone IK (FABRIK / CCD)** | **Missing** | Needed for full spine/shoulder/arm aiming & weapon contact distribution without twisting `UpperArm` or breaking `Head`/`Chest`. | **Implement** in `packages/ekza-engine/src/ik/{fabrik,ccd}.ts` |
| **Constraint Graph** | **Stubbed** (`@ekza-studio/rig/src/constraints/index.ts` throws `not-implemented`) | Critical gap. Need prioritized, cycle-checked `position`, `rotation`, `orientation`, `parent`, `lookAt`, `aim`, `distance`, `copyTransform` with maintain-offset, axis masks, influence windows, & conflict diagnostics. | **Implement** in `packages/ekza-engine` AND backport real ops into `out/ekza-studio-lab/packages/rig` |
| **Foot Planting & Ground Contact** | Partial (`@ekza-studio/rig/src/ik/plantFeet.ts`) | Worked only per-pose manually; Phase 20 V1.2/V1.3 clips still had `0.11m–0.35m` foot sliding and `-5mm` sole penetration. Needs automated contact detection, authored intervals, lock blending, pelvis drop compensation, and ground clamp. | **Build** in `packages/ekza-engine/src/footplant/` |
| **NLA, Layers, Masking, Inertialization** | Partial (`anim-core` layers only; no NLA/inertialization) | Abrupt clip transitions in Phase 20 caused pop/reset artifacts (`v1-2` tried ad-hoc JS inertialization script). Needs reusable NLA tracks, bone masks, additive quaternion layers, pose library, events, and general quaternion/vector inertialization. | **Build** in `packages/ekza-engine/src/composition/` |
| **Physically Inspired Motion Assistance** | **Missing** | Absent across all phases. Causes weightless, ungrounded, symmetrical swings. Need segmental CoM, support polygon, balance margin, weight transfer, momentum overlap, and asymmetric directional impact recoil. | **Build** in `packages/ekza-engine/src/physics/` |
| **Multi-Character Interaction & Collision** | **Missing** (ad-hoc scripts per duel) | Single-character tools could not synchronize attack/parry/clash/recoil. Needs shared interaction timeline, weapon proxies, swept segment-to-segment collision, and coordinated hold/deflect/separate solver. | **Build** in `packages/ekza-engine/src/interaction/` |
| **Reusable Combat Primitives & AI Authoring API** | **Missing** | Previously agents wrote thousands of fragile frame keys or patched procedural curves. Needs 20 parameterized whole-body primitives + declarative JSON scene compiler + fluent TS API + headless CLI. | **Build** in `packages/ekza-engine/src/{combat,authoring}/` |
| **GLB & `.ekzanim` Interop** | Implemented (`@ekza-studio/io` + bespoke export scripts) | Reuse pure GLTF/GLB container export + verify round-trip with Three.js `GLTFLoader`; export editable `.ekzanim.json` layers to Ekza Studio. | **Integrate & Verify** in `packages/ekza-engine/src/interop/` |
| **Motion Quality Analysis & Auto Refiner** | **Stubbed** (`@ekza-studio/motion-analysis` throws `not-implemented`) | Previously ad-hoc JSON checks only detected `gt90Steps`. Need complete `motion-analysis` implementation in Ekza Studio AND full quality analyzer + reversible constraint-aware refiner in `ekza-engine`. | **Implement** in both `ekza-engine` and `out/ekza-studio-lab/packages/motion-analysis` |
| **Ekza Studio Diagnostic Overlays** | **Missing** | Viewport has no CoM, support polygon, motion-path arc, contact normal, or derivative graph markers. | **Build** in `out/ekza-studio-lab/packages/{viewport,curve-editor}` |

---

## 3. Root-Cause Analysis of Historical Motion Defects

Inspecting Phase 17–20 assets and diagnostics (`v1-2-comparison-report.json`, `v1-3-diagnostics.json`) reveals distinct root causes rather than one bug:

1. **Jerky Motion & Rotation Discontinuities**: Adjacent quaternions or baked Euler channels across clip boundaries (`q` vs `-q` antipodal hemisphere switches, unwrapped Euler flips) created `> 110°` blade-tip direction flips (`6` in V1.2 Fighter A, up to `172.5°`).
2. **Abrupt Pose Transitions & Neutral Resets**: Fixed linear crossfades between mismatched stances interpolated through neutral-like intermediate orientations without preserving outgoing angular velocity.
3. **Conflicting Keyframes (Dense vs Sparse)**: Inserting sparse key edits directly over dense baked motion (reported explicitly in Phase 20 Ekza tests: `105.8°` jump / `1.39m` tip snap) broke spline tangents; lack of proper additive layers / masked overrides made manual edits fragile.
4. **Unnatural Acceleration / Deceleration ("Robotic Uniformity")**: Hand-tuned or linear procedural curves lacked anticipation compression, S-curve speed profiles, overshoot, and settling decay.
5. **Foot Sliding & Ground Penetration**: Retargeted root motion was applied without contact-window IK pinning or sole height clamping, producing up to `0.3545m` (`35.4cm`) slip during hold phases in V1.2 and `0.1189m` slip / `-0.005m` ground penetration in V1.3.
6. **Poor Weight Transfer & Body Coordination**: Arms rotated locally around shoulders while hips, spine, chest, head, and off-arm stayed decoupled or rotated simultaneously with zero phase offset.
7. **Weak Weapon Impacts & Artificial Recoil**: Weapons either missed by `0.49m–1.25m` (Duel V1), deeply overlapped (`359–510` voxel overlaps / `-0.042m` penetration in V1.2), or caused symmetrical backward sliding when recoil wasn't propagated through contact normal -> arm -> shoulder -> chest -> supported stance.
8. **Mechanical Combat Loop**: Individual clips ran in separate tracks with zero shared cause-and-effect timeline, forcing post-hoc arm tweaking (Phase 20B/C) that twisted wrists and pointed blades backward behind shoulders.

---

## 4. Quantitative Baseline (Phase 20 V1.2 & V1.3)

From `out/phase20-reference-duel-v1-2/v1-2-comparison-report.json` and `out/phase20-reference-duel-v1-3/v1-3-diagnostics.json`:

| Metric | V1.2 Fighter A | V1.2 Fighter B | V1.3 Section (`f102–183`) A | V1.3 Section (`f102–183`) B | Project Ekza Target Gate |
|---|---|---|---|---|---|
| Peak Bone Step Velocity (deg/frame @ 30fps) | `38.58°` | `51.83°` | `27.92°` | *(sampled per window)* | Controlled impact snaps allowed; unintended pops `0` |
| Bone Step `> 90°` | `0` | `0` | `0` | `0` | `0` |
| Bone Accel Spikes `> 25°/f²` | `4` | `4` | Reduced | Reduced | Zero unintended spikes |
| Weapon Tip Dir Flips `> 110°` | `6` (`172.5°` peak) | `5` (`160.2°` peak) | `0` (`103.7°` max) | Reduced | `0` non-impact |
| Ground Foot Slide during Hold (`holdSlips`) | up to `0.3545m` | up to `0.1316m` | up to `0.1189m` | Retained base | `< 0.015m` (`1.5cm`) |
| Ground Penetration (`minSoleY`) | `-0.0003m` | `-0.0005m` | `-0.0050m` | Retained base | `<= 0.002m` |
| Weapon Clash Gap / Penetration | C2 `-0.0379m` (`359` ov) | C3 `-0.0422m` (`510` ov) | Visually aligned `C2/C3` | Visually aligned `C2/C3` | Gap `<= 0.025m`, Pen `<= 0.025m` |
| Authoring Effort per 20–30s Duel | Manual clip stitching | Manual clip stitching | Manual Ekza keyframing (~hours per 2.7s) | Manual Ekza keyframing | Declarative AI JSON (~30–80 lines) + automated analysis/refine |
