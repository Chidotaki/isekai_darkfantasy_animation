# Phase 34.4 · Walking and prop correction

**Human review required.** [Draft PR 14](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/14) · [Implementation 9f45bd951297181a92527088bb520c71093ce20d](https://github.com/Chidotaki/isekai_darkfantasy_animation/commit/9f45bd951297181a92527088bb520c71093ce20d). The rejected 91b7dc5 renders remain in review/. No library expansion or production promotion.

## Walk · 2.4–5.3 s

| Matched stage | Right knee flexion | Hip height | Right upper arm excursion from start |
|---|---:|---:|---:|
| A · Evaluated Woodplank | 38.5–81.6° | 561–588 mm | Authored swing |
| B · 34.3 isolated | 38.5–81.6° | 572–609 mm | 63.8° |
| C · 34.4 isolated | 38.5–81.6° | 568–603 mm | 63.8° |
| D · Reviewed composition | 38.5–81.6° | 568–603 mm | 0° |
| Revised composition | 20.2–81.6° | 592–620 mm | 32.0° |

The crouch starts in the source. Vertical sole fitting changed hip height but preserved knee angles. Source scale stayed at 0.832 m per world unit. Both rigs have approximately 312 mm thigh and lower-leg spans. The prior 52 mm ankle-pivot calibration remains. The composed carry froze the right arm. The revision blends the walking arm and M14 carry equally, preserving the rigid socket and the existing running pose.

The four local Moo-Ack projects were inspected under the restricted launcher. The animated-root walk showed straighter support but an extension snap near its IK limit. Transferring its whole leg cycle also stalled forward movement. The selected correction uses only its side-specific median support flexion to calibrate Woodplank's knee bend. It preserves the original swing, leg direction, ankle orientation, torso and 29-frame period. Hip clearance follows the deformed boot.

Distributing support displacement across handoffs removed full stops within the repeating walk. Speed changed from 0–1.42 to 0.35–1.45 m/s. Successive half-cycle travel changed from 466/431 to 502/443 mm. At 60 Hz peak longitudinal slip below the 10 mm contact threshold fell from 18.9 to 9.0 mm per sample. Mean slip rose from 1.20 to 1.43 mm. Stopping still reaches 26.1 mm on a releasing foot. The moving run GLB reproduced byte-for-byte.

## M14 · 12.2–13.7 s

All 89 evaluated samples, including endpoints, were compared with both isolated transfers and both compositions. M14 has 372 Bézier keys, no NLA strip or keyed constraint switch. No missing samples, duplicate prop orientations, quaternion sign reversals, bind resets or retiming were found. Deformation tracks had finite values and regular time spacing. The 44-frame action plays once from 12.133 to 13.600 s. Its overlaps with the identical held entry and exit poses last one sample.

The source moves 53.2° then 50.3° over consecutive 30 fps intervals near 12.7 s. It then eases into a near-hold before a fast recovery. The apparent wrist stiffness is present in the source. These beats and the near-zero independent wrist rotation remain. The moving source shoulder line exposed a real mapping error in the fixed trunk midpoint. A small spine correction follows that line while preserving chest, forearm, hand and prop world orientations. Peak shoulder error fell from 32.0 to 17.9 mm. Peak grip-to-source-axis error was 53.5 mm in B, 28.8 mm in C and D and 18.2 mm after correction. The existing hand and sword silhouettes still differ from the reference.

## Playback and files

The revised take covers 15.14 m in 15.4 s. All 43 engine tests passed. Replay checks at 30 and 60 Hz found less than 0.001° prop deviation, zero measured socket drift, no sampled blade or guard intersections and under 0.8 mm penetration including interpolated sole probes. Visual checks used decoded frames, zoomed comparisons and transition sheets. Automated Chromium playback reached the end of all five files. The wide view reported one dropped frame. FFprobe decoded all expected frames.

Local files are under `D:\AnimationEngineProject\out\ekza-seamless-v2\out\phase34-4\corrected\`

- `WALK_BEFORE_AFTER.mp4` shows three cycles at 60 fps. The in-place source is displayed on the previous travel path. Both Ekza panels use actual scene travel.
- `M14_BEFORE_AFTER.mp4` shows matched source and compositions at 60 fps. `M14_CLOSEUP_SLOW.mp4` plays those samples at 30 fps for half speed.
- `wide.mp4` and `side.mp4` each have 924 frames at 60 fps. The additional frames show real Blender subframes. The fast authored timing remains visible.

Use the audited 34.3/34.4 sessions and local tools. Run restricted.py study walk_cycle_loop_animated_root and set EKZA_WALK_SESSION to the new restricted session if rebuilding the reference. Run compose.mjs with the existing expansion session and --correct, then verify.mjs --correct, check-correction.mjs with the session, inspect.mjs with the session and --after --frames, film.mjs --correct and encode.mjs --correct. Media and source data remain private.
