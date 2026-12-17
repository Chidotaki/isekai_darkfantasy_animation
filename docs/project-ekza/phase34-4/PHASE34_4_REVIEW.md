# Ekza 34.4 · Asakura Yuu motion review

[Draft PR 14](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/14) · Implementation [8c13fba6ef6716207eeb4c905e088de520907bb0](https://github.com/Chidotaki/isekai_darkfantasy_animation/commit/8c13fba6ef6716207eeb4c905e088de520907bb0) · Baseline 9111c68

**Private review only. Human acceptance pending.** The [scene](../../../scripts/project-ekza/phase34-4/scene.json) uses the existing NLATimeline with motion IDs, cycle counts, starting phases, pose holds and short overlaps. Both fixed cameras show the same 15.4 s take at 30 fps. Yuu travels 14.78 m along +Z. The approach view gives the final performance more screen space. The side view exposes displacement but makes the character smaller.

## Library and composition

The [catalog](../../../references/ekza-motion-candidates-34-4.json) contains all eight marked Woodplank collections. M03 walk and M04 run include in-place and forward variants. M14 retains its authored prop performance. New entries are M11 wave, M16 cheer, M17 collapse to knees and prone, M18 fall onto back and M19 backflip. M17 and M18 finish on the ground and are one-shots. The other six match their starting positions and orientations within 0.001° and 0.001 mm at the endpoints. Pose agreement alone does not certify loop velocity.

There was no marked idle, breathing cycle, ordinary jump, body turn or transition asset. Unmarked actions were excluded. The scene holds M14's upright entry pose, blends into M03 at 1.95 s, switches to M04 at 5.43 s, slows through M03 at 7.90 s and blends to the held pose at 11.08 s. Full M14 plays from 12.13 to 13.60 s and returns to its entry pose. The four 0.20–0.25 s blends and forward displacement are generated. The still holds have no independent breathing. Travel carries the right arm in M14's starting pose relative to the moving torso. Expect less arm swing than in the independent gait clips.

## Findings from the first and revised renders

| Check | First transfer | Revised result |
|---|---:|---:|
| M03 maximum sole difference | 34.1 mm | 26.5 mm |
| M04 maximum sole difference | 53.4 mm | 37.2 mm |
| M14 grip distance from source axis | 53.5 mm | 28.8 mm |
| M17 / M18 deepest body penetration at keys | 419 / 115 mm | under 0.001 mm |
| Scene blend penetration at keys | 29.3 mm | under 0.001 mm |

Phase 34.3's 38.0 and 104.7 mm figures compared entire source leg minima with target soles, including negative source heights. At run frame 18.5 the lowest source leg point lies near the knee. The table remeasures both versions using corresponding bottom faces, 25 source vertices per foot identified in the upright mesh, target skinned sole vertices and a zero lower bound on the reference. The source scale is consistent at 0.832 m per unit. The 78 mm pivot offset and different boot deformation affected clearance. A local one-pixel downward ankle pivot adjustment preserved rest geometry and reduced the discrepancy. No production rig or skin was edited.

M03 keeps the support foot down. M04 removes the second stance's vertical bias while retaining 282 mm peak lower-sole clearance in flight. M17–19 follow the lowest body surface instead of forcing inverted or raised feet to the floor. Different bend profiles and silhouette lengths remain visible, especially at deep folds and prone contacts. These are review candidates.

M14's socket is centered in the existing palm, 52 mm below the hand pivot. The existing mesh, forearm relationship and wrist rotations remain intact. Maximum calibrated prop angle error was 0.00017°. The symmetric source guard still leaves the previous sign convention ambiguous. During travel the original free arm swung the attached prop through the body. After using the authored carry, the final scene had zero sampled guard/blade box intersections against skinned triangles, no measurable socket drift and 79 mm minimum tip clearance. Proxy boxes cannot rule out every contact between keys.

Forward speed comes from the supporting sole's backward movement with interpolation through flight. Walk and run advance 0.897 m and 2.347 m per cycle. At 60 Hz, the mean absolute longitudinal displacement of a contact point below 10 mm on consecutive samples was 1.20 / 0.23 mm per step. Peaks were 18.9 / 0.65 mm. The first walk-to-run blend slipped 116 mm in one step. Matching support phases and recomputing support after blending reduced that join to under 0.1 mm per step. Residual slip reaches 29.2 mm during stopping, including the releasing foot. Cycle seam speeds differ by 0.18 / 0.05 m/s. The walk slows briefly near double support. The run keeps its abrupt authored compression and strong flight. These remain priorities for human review.

## Verification and local files

The 43 engine regressions and three archive preflight tests passed. The three baseline GLBs, metrics and pose sheets reproduced byte-for-byte in a separate session. GLB replay of 925 scene poses stayed within 0.01 mm and 0.001° of the composed transforms. Root facing stayed fixed. Additional half-step playback probes found up to 0.78 mm sole penetration. FFprobe decoded 462 frames in each 1280×640 take and 29, 20 and 44 frames in the detail comparisons. Chromium played both takes through to the end in separate automated tests. It reported five dropped frames on the approach and zero on the side view. Visual inspection used rendered samples and contact sheets. Continuous playback was checked programmatically.

The local review directory is `D:\AnimationEngineProject\out\ekza-seamless-v2\out\phase34-4\review\`. Open index.html, wide.mp4, side.mp4, M03.mp4, M04.mp4 or M14.mp4 there. library.json indexes ten local GLBs including the two forward variants. Yuu.glb contains the full scene. The local ZIP in the parent directory includes rendered review material and must remain private. The source ZIP, Blender projects, GLBs, mesh caches and transform data are excluded from the review ZIP and Git.

## Reproduce

Use the audited [34.3 setup](../phase34-3/BLENDER_MOTION_EXTRACTION_REPORT.md). The restricted worker rechecked the project and Blender hashes, disabled auto-execution and ran offline. No downloaded code was enabled. The pinned environment and assets were reused. Set EKZA_BASE_SESSION if the original private sample folder differs. Use the actual new expand session printed by the first command, or reuse the existing verified session shown here. Run from the development checkout. Keep Blender restricted. The local FFmpeg tools required a workspace exception after a sandbox startup crash.

```powershell
python -I -S -B scripts/project-ekza/phase34-3/restricted.py expand wood
$session = 'restricted-vve5wdvk'
$s = 'scripts/project-ekza/phase34-4'
node "$s/build.mjs" $session --first
node "$s/compare.mjs" $session --first
node "$s/build.mjs" $session
node "$s/compare.mjs" $session
node "$s/compose.mjs" $session --draft
node "$s/film.mjs" --draft
node "$s/compose.mjs" $session
node "$s/verify.mjs"
node "$s/film.mjs"
node "$s/encode.mjs"
node "$s/review.mjs"
```
