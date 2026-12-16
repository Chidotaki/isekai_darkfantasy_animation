# Pipeline audit, dynamic validation and costs

## Implementation boundaries

I verified the clean branch against GitHub PR 14 at 89e9701, based on 78d619f. The canonical implementation here is under `packages/ekza-engine/src`. The neighboring Ekza Studio web application supplies test and browser tooling. The voxel proof of concept supplies Three.js and FFmpeg. Its separate scene components and older camera experiments are not the rig exporter.

| Source within the engine | Finding and experiment decision |
|---|---|
| rig/voxelRig, rig/seamless, interop/glbExporter, interop/ekzanimBridge | Preserve the original local controls, weight presets and serialized profile names. Add studio as a selectable skin. Bake helper TRS into native glTF tracks. |
| rig/weaponGrip, interaction/collision, interaction/skinnedSurface | Keep the existing grip equation. Use measured geometry for pose diagnostics. The segment is insufficient for face roll or exact bounds. |
| combat/poseLibrary, curves/curve, composition/layers, composition/nla, composition/inertialize | Existing calibrated presets assume rigid distal anatomy. They are useful references for blocking. The rejected 34.1 slash is a separate scripted fixture. Neither that fixture nor the three sampled older tracks supplies an accepted reference performance. A single continuous clip has no strip boundary requiring inertialization. |
| composition/evaluator, physics/assist, ik/constraints, ik/temporalIk, interaction/timeline | Keep production behavior. No interaction event, recoil, external target or second actor is needed. Avoid history-dependent corrections and additional arm solving. |
| footplant/footPlant, footplant/soleGeometry, analysis/refiner | The original rigid fallback uses bone height. V2 uses corner clearance. Test actual vertices for both. The refiner can relax spikes and enforce limits. Bypass it to retain authored timing and expose bad poses. |

The neighboring 34.1 fixture scripts supply the loader, renderer conventions and previous motion sampler. The new folder provides an isolated scene compiler. It generates a single analytic leg pose from per-foot targets and heading. Pelvis and arm movement are authored. Exported FK playback is the control. This does not certify compatibility with every stateful production composition.

### Controlled ablations

For every S1–S4 and S6 sample, a clone of the FK pose received one stage at a time. Weight transfer at 0.45 shifted the tip by up to 27.6–40.8 mm depending on study. Momentum overlap at 0.5 with the preceding unmodified frame shifted it by up to 1.12–1.94 mm. The empty-interval floor pass changed the tip by 0 mm. None addressed an observed failure in these studies. The measurements describe change, without assigning aesthetic value. No claim of exhaustive solver benchmarking is made.

## Legacy reproduction

The legacy pass samples all unique source key times from the three `public/assets/voxel-models/combat-v1` clips. It directly applies their controls to each model and updates the procedural joints. The original 34.1 four-second-plus slash review is separate from the older horizontal slash file.

| Legacy track | Yuu lowest sole | Kairyu lowest sole | Observed condition |
|---|---:|---:|---|
| Idle | +23.8 mm | +13.7 mm | Floats above ground |
| Forward dash | −93.8 mm | −102.9 mm | 9 sampled prop intersections per rig |
| Horizontal slash | −50.8 mm | −61.7 mm | Left knee reaches 142.86° at 0.36667 s |

The source Calf_L quaternion is approximately (.9479455, 0, 0, .3184326). The angle of the rotated shaft relative to its bind vector independently gives 142.86°. This bend is present before deformation or retarget correction. The animation file cannot establish its creator's intent. Treat it as incompatible source articulation. All three files contain absolute Hips translations and the dash also carries Root translation. A shared hip height drives longer Kairyu legs farther into the floor. Moving the ankle pivot and changing the sole geometry alters the implied contact under rotation. No stale anchor, IK state or automatic refiner is active in this reproduction. The old files remain unchanged and unresolved. A retarget needs explicit support phases and pose changes before reuse.

## Controlled comparisons and categories

**A · Deformation.** See the [stress report](RIG.md). The upper and lower body overlap at the sockets. The raised shoulder can form a pointed inner fold. It is a visual review item even where triangles remain in contact.

**B · Attachment.** Check the hand product, guard and tip boxes in each study JSON. The measured Yuu motion studies cleared the tested prop boxes at the 60 Hz keys and the five swing takes also cleared the intervening midpoints. The generated Kairyu S2 take passed its sampled attachment and intersection checks. Grip alignment alone does not ensure that every camera sees the hilt.

**C · Motion.** [Motion breakdown](MOTION.md) separates roll from longitudinal travel. A/B uses old 34.1 control curves on bevel/studio. C/D uses the new S1 controls on bevel/studio. Both rows use matched translations within each pair. The old curve is sampled over one 1.6 s cycle without the earlier support offset. The original 144-frame file is analyzed separately. Lighting, framing and prop are fixed in the four-way comparison. S0 through S4 have separate diagnostic renders. No motion blur, shake, interpolation effects, impact cuts or trails are in the clean films.

**D · Body and ground.** D1–D4 examine elbow/wrist, knee/ankle, raised shoulder/torso and a compound bend. L1 and L2 advance over two cycles. L3 crouches and rises, L4 includes an airborne interval, and L5 takes two steps into a quarter turn. W1–W4 isolate holding, repositioning, raising and wrist movement. Review the stylized gait, counterbalance and timing manually. No dynamic balance proof is implied.

The contact videos use the original rigid model as an additional control. The upper row uses common authored controls including vertical translation. The lower row independently shifts each rig by the difference between requested clearance and its own lowest rendered sole. Rigid V1 uses calf-bound bottom vertices. V2 uses the foot-weighted bottom vertices. The lower row is a vertical fit diagnostic. It cannot repair skating, unwanted poses or horizontal drift. S1 had 76 mm of V1 penetration before that fit, with V2 at ground. Independent run corrections reached 80 mm on V1 and 33 mm on V2, including differences in the flight curve. The standalone run retains the authored flight. L5 needed up to 0.31 mm of support adjustment. In the new swing takes the two sole centers moved less than 1 µm per supported step. The interpolated floor minimum reached approximately −0.10 mm on S4.

**E · Runtime.** The TypeScript build and all 43 engine tests passed. Separate Node integration checks reimport native GLBs, measure the visible body and overlay after skinning, and compare all sampled vertices against live controls with recomputed section transforms. Maximum difference at baked keys was below 0.001 mm. At eight off-grid times per study the largest difference was 1.88 mm or less. Replaying each timestamp after the end and beginning produced zero vertex discrepancy. These are CPU evaluations of the rendered mesh buffers, plus visual Chromium renders. They are not GPU pixel equivalence tests. Full-clip yaw tests at 0°, 90°, 180° and 270° cover hands, prop, head and feet on S1–S4 and S6. No orientation constraint runs after the bake. The offline check loads every film, checks duration and advances a frame.

**F · Human review.** Pending. Keep V1 as default and 34.1 as the comparison checkpoint. Review the pronounced sleeve fold, fast crossing, edge-on silhouettes, gait and exit poses before adopting any candidate.

## Authoring cost and reuse

The catalog selects S1–S4 and S6 with explicit entry/exit parameters, placement, contacts, plane, grip and orientation samples. The implementation remains in the study module. The JSON catalog indexes it. A compact take can select a registered action, actor, yaw and duration. The same S2 definition compiled for Yuu at 90° and 1.6 s and Kairyu at 270° and 1.8 s without editing motion code between calls. Measured minified specs were 61 and 67 UTF-8 bytes. The final runs took 0.568 and 0.490 seconds through GLB export while rendering ran concurrently. The output path for a single take is `out/phase34-2/work/take.glb`.

The measured study compilation and telemetry loop took 7.60 seconds summed across studies. Rendering and encoding 34 films took 159.84 seconds summed across clips for 2,183 output frames. These totals omit startup, stills, tests and packaging. Timing is workstation specific. The first pass exposed collision, cuff and knee issues. A second adjustment corrected remaining gait and jump interpolation. A later shoulder influence fix required rebuilding the media. No per-frame hand edits were applied. Automatic retries, investigation and authoring time were not separately instrumented. Token use and productivity multipliers were not measured. Human sign-off remains the gating manual step.
