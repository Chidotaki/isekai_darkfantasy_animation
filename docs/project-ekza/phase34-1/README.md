# Phase 34.1 · Seamless Rig V2

**Experimental. Human acceptance pending. Keep V1 as the default.** The beveled variant removes the separate limb caps and gives the last part of each limb to the wrist or ankle. The biggest remaining risks are a compressed inside crease, uncorrected legacy poses, and foot sliding in the FK demonstrations. No combat solver or production preset was promoted.

[Research](REFERENCES.md) · [Yuu GLB](../../../public/assets/ekza-seamless-v2/asakura-yuu.glb) · [Kairyu GLB](../../../public/assets/ekza-seamless-v2/tachibana-kairyu.glb) · [Measurements](evidence/surfaces.json) · [Legacy tracks](evidence/legacy.json)

![Elbow at 120 degrees with four profiles and four views](evidence/08-Forearm_R.png)

[Rest comparison](evidence/Bind-silhouette.png) · [Knee](evidence/09-Calf_R.png) · [Wrist](evidence/11-Hand_R.png) · [Ankle](evidence/20-Foot_R.png) · [Torso](evidence/23-Chest.png) · [Compound pose](evidence/Compound-pose.png)

## Architecture and contracts

- The opt-in `seamlessRig(source, profile)` keeps the character ID, scale, 20 named controls, V1 head and overlay, and byte-identical 64×64 PNG. The exported sampler uses nearest filtering. The unmodified rigid preset and old GLBs remain available. V2 regularizes the overlapping 6.3 and 6.25 pixel V1 boxes into one 12-pixel limb. This slightly changes exposed joint pixels and removes the 0.3-pixel upper overlap. Bind silhouettes are close, not pixel identical.
- Each limb has 24 longitudinal spans, 25 rectangular cross-sections, two end caps and no interior caps. Side UVs run continuously through the 12 atlas rows. Hard edges use duplicated normals and UVs. Coincident border vertices have matching skin data. The visible torso blends Hips, Spine and Chest. Its overlay shares the same normalized rows. Shoulders use a 0.20-pixel medial sleeve overlap. The separate head, sleeves, torso and legs are not a single welded body.
- Each major hinge uses 13 auxiliary skin joints parented to the upper segment. These are computed deformation frames with no separate cuboids or artist controls. Each frame maps the two depth rails of a single continuous tube. The rail tangents meet at a half-angle miter. Bevel mixes in 54% quadratic interpolation and smooth uses 92%. At deep bends the inside corner tapers to reduce pinching. Beyond 120° the remaining rotation passes through the residual quaternion. There is no amplitude clamp on authored controls. Quality beyond 120° is unapproved.
- The exporter binds all 72 skin joints in rest space, then bakes local translation, quaternion and scale for each auxiliary ring. Existing control quaternions and root/hips translations remain independent. The GLBs include a 28-pose inspection clip at integer seconds. Inspect the keys individually. Interpolation between unrelated stress keys is not a performance animation. New clips can be baked through `exportCompiledCharacterToGlb` or evaluated with `syncSeamlessGLB(THREE, root)` after a mixer update. An unbaked 20-channel clip needs this call. Recalculate skin bounds when enabling dynamic culling. Live pose and bake agree at tested keys, not necessarily between keys.
- `retargetSeamless` copies named orientations and scales Root/Hips translation by character scale. The target owns the bind offsets. Hand and Foot are 4.5 pixels below their parent pivots. Each palm socket sits 0.7 pixels below Hand, preserving the original bind grasp. The distal full-weight vertices and socket rotate together. V2 uses a cuff-aware prop offset. The broad-phase palm box is expressed in the moving hand frame. `getWeaponSegmentWorld` uses the socket transform once. The Ekza curve document retains the character ID and records the bend profile.
- The four sole corners sit at local X/Z ±1.96 pixels and Y −1.5 pixels relative to Foot. The contact detector and planting pass account for the lowest rotated corner and translate floor targets into ankle heights. `inspectSkinnedSurface` reads the rendered skinned triangles, compares actual sole vertices to the analytic corners and tests the prop boxes against triangles in box space. This is a sampled surface test. It includes the conservative outer hair shell, excludes intentional grip contact and does not certify continuous collision freedom, transparent texel coverage, self-collision between every body part, or clothing fit.

## Results and review limits

42 engine tests passed. Eight GLBs round-tripped with all authored bones and the locked skins. Each character has 28 stress sheets plus three whole-character sheets. Each sheet compares the rigid, sharp, bevel and smooth meshes from front, right side, rear and three-quarter. Isolated limb sheets hide unrelated geometry for inspection. Full-character sheets show assembled transitions.

| Check | Result |
| --- | --- |
| Elbow and knee | 0°, 30°, 60°, 90°, 120° on both characters. The bevel avoids the sharp point and retains a flatter outline than smooth. |
| Wrist and ankle | Wrist pitch and roll ±28°, yaw ±55°. Ankle pitch ±28° and roll ±22°. The palm turns and the sole tilts with the respective controls. A prior cuff collision was removed and retested. |
| Upper body | Shoulder elevation 130° and rotation 70°, torso bend ±40°, twist ±60°, compound and left-chain poses. A visible sleeve boundary remains. |
| Skin surface | Zero measured split across duplicated position seams on the base mesh. Every welded geometric edge has two incident triangles per island. Maximum sole discrepancy below 0.000001 m. Peak live-versus-baked position difference below 0.000001 m. |
| Texture and silhouette | The smallest sampled edge is about 4.1% of bind length at 120°. The longest is about 1.98×. This is a local edge metric, not pixel stretch. Compression remains visible at the inner crease. Inspect the sleeve and boot at near camera distances. |
| Five dynamic MP4s | 594 paired frames at 30 fps and 1280×720. Identical control rotations were verified per frame. V2 had no measured ground penetration over 0.5 mm or prop-box hits during the visible prop clips. Feet can slide in the unassisted walk, run and turn. |
| Existing assets | Idle, dash and horizontal slash bind to V2. Raw dash produced 9 body-hit samples per character out of 66. Maximum floor penetration reached 10.29 cm on the dash and 6.17 cm on the slash. The slash reached 142.86° hinge rotation. These direct replays fail clearance. |

The static GLBs also carry a prop for wrist tests. At the isolated 120° elbow, raised shoulder and compound stress keys, the attached prop can cross other regions when left visible. Non-prop sheets hide it. These cases remain in the surface JSON. There is no full-body self-intersection guarantee.

The five comparison studies use fresh FK data shared by both panels. The common root height is authored from V2 support corners and the intended flight curve. This favors V2 ground clearance, so V1 floor differences are not an independent score. No runtime IK, refiner, wrist clamp or foot lock runs. The draw begins at the hip with the prop already held, without a scabbard or pickup. The slash has a deliberate cut between the half-speed and full-speed takes. The old asset compatibility pass is separate and retains its original root data.

[Walk](evidence/walk-review.jpg) · [Run](evidence/run-review.jpg) · [Crouch, rise, jump, landing, turn](evidence/body-review.jpg) · [Draw and raise](evidence/draw-review.jpg) · [Two speeds](evidence/slash-review.jpg) · [Dynamic checks](evidence/dynamic-summary.json) · [Media metadata](evidence/media.json) · [Round trips](evidence/export.json)

## Reproduce

Run from the repository root using the existing Phase 34 toolchain. The review scripts resolve neighboring threejs-voxel-poc and ekza-studio-lab dependencies by default in the isolated checkout. Elsewhere set EKZA_THREE_ROOT to the Three package directory, EKZA_PLAYWRIGHT to Playwright's index.mjs, EKZA_CHROME and EKZA_FFMPEG to the executable paths. Vitest uses the existing Phase 34 lab alias. Node's exporter verification can warn that Blob textures cannot be decoded. The regression runner compares the original PNG bytes, and Chromium loads the textured GLBs separately.

```powershell
node ../../node_modules/typescript/bin/tsc -p packages/ekza-engine/tsconfig.build.json
node ../ekza-studio-lab/apps/web/node_modules/vitest/vitest.mjs run --config packages/ekza-engine/vitest.config.ts
node scripts/project-ekza/seamless/fixtures.mjs
node scripts/project-ekza/seamless/regression.mjs
node scripts/project-ekza/seamless/review.mjs stress
node scripts/project-ekza/seamless/motion.mjs
node scripts/project-ekza/seamless/review.mjs dynamic
node scripts/project-ekza/seamless/compatibility.mjs
node scripts/project-ekza/seamless/gallery.mjs
```

Open `out/phase34-1/index.html` for the complete local review. The PR includes representative sheets and frame samples. The five full videos and all 62 PNG sheets are in the local review package. Human approval remains required before adoption.
