# Project Ekza — Engine Architecture (`ARCHITECTURE.md`)

**Package**: `@isekai/ekza-engine` (`D:\AnimationEngineProject\packages\ekza-engine`)  
**Companion Studio**: `D:\AnimationEngineProject\out\ekza-studio-lab` (MIT)

---

## 1. Design Principles

1. **Pure Data + Deterministic Simulation**: No hidden global state, zero DOM/WebGL/React dependency in core engine packages, identical results across Node CLI, Vitest, and browser preview.
2. **Whole-Body Before Keyframe Patching**: High-level AI intent compiles to coordinated hip, spine, chest, neck, head, shoulder, arm, leg, root, and weapon socket trajectories with explicit anticipation, overlapping phase lag, and recovery.
3. **Artistic Intent Over Blind Filtering**: Discontinuity detection separates intentional impact breaks (`artisticBreak: true`) from unintended flips/pops; smoothers and refiners never smear away fast weapon strikes or crisp impact stops.
4. **Canonical Evaluation Order** (single source of truth):
   1. **NLA & Layer Stack** (base tracks + masked overrides + additive quaternion layers + Pose Library)
   2. **Inertialized Boundary Blending** (velocity-preserving offset decay across clip/action transitions)
   3. **Root Motion Integration** (pelvis XZ progression, facing yaw, vertical weight dips)
   4. **Physically Inspired Motion Assistance** (weight transfer toward stance foot, torso/head/off-arm overlapping momentum)
   5. **Multi-Character Interaction Coordination** (synchronized weapon clash contacts, swept blade separation, defensive deflection & directional asymmetric recoil)
   6. **Prioritized Constraint Graph & IK** (Two-Bone Analytical, FABRIK, CCD, parent/point/orient/lookAt/aim/distance/copyTransform)
   7. **Foot Planting & Ground Clamping** (world-space contact locks, pelvis reach compensation, `soleY >= floorY` clamp)
   8. **World FK Update + Socket Propagation** (clean 20-bone world transforms + `Weapon_R` / `Weapon_L` weapon matrices)
5. **Reversible Automation**: Every automated repair emits a typed `RefinementPatch` so artists or AI agents can inspect exact diffs and revert any pass cleanly.

---

## 2. Package Layering

```
authoring/ (JSON schema v1, SceneBuilder API, Compiler, CLI)
    ├── combat/        (20 parameterized whole-body combat primitives)
    ├── analysis/      (Automated defect detector + reversible refiner + HTML/SVG report)
    ├── interaction/   (Shared multi-char timeline, swept blade collision, clash solver)
    ├── interop/       (Node Three.js 20-bone GLB exporter, GLB round-trip verifier, Ekza .ekzanim.json bridge)
    └── perf/          (Dirty-flag FK cache & multi-character scalability profiler)
         │
         ▼
composition/ (NLA sequencer, Override/Additive layers, BoneMask, PoseLibrary, Events, Inertializer, Evaluator)
physics/     (Segmental CoM, Support Polygon balance, Weight Transfer, Overlap/Momentum, Impact Recoil)
ik/          (TwoBoneIK, FABRIK, CCD, Prioritized ConstraintGraph)
footplant/   (Contact detector, Authored contact locks, Pelvis compensation, Ground clamp, Slide meter)
rig/         (VoxelRig Spec: VisualMesh + 20-Bone Skeleton + ControlRig + Limits + Presets for Yuu & Kairyu)
curves/      (AnimCurve: Hermite, Bezier, Catmull-Rom, Clamped Fritsch-Carlson, Extrapolation, Remap, Ops, SVG)
math/        (Vec3, Quat + SQUAD + Swing-Twist + Cone Limits, Mat4, Spline + Arc-Length, Kinematics)
```

---

## 3. Coordinate, Skeleton & Voxel Rig Conventions

- **World Space**: Right-handed Y-up (Three.js / glTF standard), floor at `y = 0`, character faces `+Z` at `yaw = 0`, `+X` is character's left, `-X` is character's right.
- **Rotation Conventions**: Quaternions `[x, y, z, w]`. Euler order `'ZYX'` intrinsic (identical to Ekza Studio `'xyz'`).
- **Voxel Scale**: Locked Character Design V1 (`MC_PX = 0.052m`, 32 px = `1.664m`; `asakura-yuu` scale `1.0`, `tachibana-kairyu` scale `1.02`).
- **20-Bone Rigid Hierarchy**:
  `Root → Hips → Spine → Chest → [Neck → Head, Shoulder_L → UpperArm_L → Forearm_L → Hand_L → Weapon_L, Shoulder_R → UpperArm_R → Forearm_R → Hand_R → Weapon_R], [Thigh_L → Shin_L → Foot_L, Thigh_R → Shin_R → Foot_R]`
  (preserving 100% compatibility with existing `duel-fighter-{a,b}-phase20-v3.glb` and Three.js Voxel POC pipelines).
