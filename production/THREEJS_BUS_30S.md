# The empty seat — 30-second voxel acting test

`VoxelBusCinematic30s`: 1920×1080, 30 FPS, 900 frames, silent H.264.
Continues PR #10's revised `a351388` prototype. PR #10 merged during this task, so
the 30-second work is delivered on `feat/voxel-bus-30s-animation`. The original
`VoxelThreeJsTest` remains available; neither PR #9 nor the production clip pipeline
is involved. This is a visual test, not registered Episode 001 footage.

## Run on Windows

From the feature checkout with its existing dependencies:

```powershell
npm.cmd run preview:threejs
npm.cmd run check
npm.cmd run check:threejs-motion
npm.cmd run check:production
npm.cmd run check:assets
npm.cmd run render:bus30:gate
npm.cmd run render:bus30:frames
# Inspect the gate and representative frames before proceeding:
npm.cmd run render:bus30:preview
npm.cmd run render:bus30
```

Studio uses port 3005. Gate/preview use a real 960×540 drawing buffer, DPR 1.
Every render uses ANGLE and concurrency 1. Run one render at a time; do not run
VieNeu-TTS alongside it. No new dependencies, imported artwork or postprocessing.

Local outputs under `out/threejs-bus30/` (not committed):

- `motion-gate.mp4`: 16-second test excerpts: approach/stop/turn/look-up,
  seated reply, then departure turn/walk. Wide gate views expose feet and hands.
- `frames/element-{045,270,390,480,570,630,690,810,885}.png`: shot samples.
- `preview.mp4`: full scene at 960×540.
- `voxel-bus-cinematic-30s.mp4`: full 1080p deliverable.

## Performance and shot continuity

The supplied bus brief and `production/episode-001/chapter1-plan.json` S001
guide this test. The correction brief identifies the standing performer as Kairyū;
the existing brown-haired model is simplified without adding story content.
No manuscript dialogue is invented. The classmate asks
through restrained physical acting, Yuu briefly responds, and the classmate leaves
toward the group. His eventual sitting is outside the shown action. The adjacent
seat stays empty; there is no bag placement, magic, named relationship or extra event.

| Time | Camera and action |
| --- | --- |
| 0–7 s | Establishing aisle push; Yuu reads and touches his phone |
| 7–15 s | Full-body approach, settling stop and stepped turn; Yuu looks up |
| 15–22 s | Two shot, Yuu reaction close-up, then return to the two shot |
| 22–30 s | Full-body turn/departure, then an empty-seat reaction hold |

Actors always use one absolute scene clock across cuts. Cameras stay on the same
side of the interaction axis. Seat coordinates and lighting do not change for a
shot. The path follows the gap between seat backs, not the offset floor stripe.

## Small reusable animation system

- `animation/pose.ts`: root motion and 18 quaternion-controlled joints including hips; compiled
  authored key tracks, masked action blending, Hermite root paths and analytic
  two-bone IK. Rotation interpolation uses normalized quaternion slerp.
- `animation/actions.ts`: idle, sitting, walking upper-body counter-motion,
  stopping, turning, looking up/around, asking gesture and seated reply.
- `animation/busPerformance.ts`: this scene's root path, explicit alternating
  contact schedule, lifted turn steps, pauses, gaze, blink and simple mouth cues.
- `RiggedVoxelCharacter.tsx`: nested shoulders/arms/hands, hips/legs/feet and
  torso/neck/head. A hand socket keeps the phone and fingers together.
- `CleanVoxelCharacter.tsx`: shared single-box heads, jackets, hands and shoes.
  Original 32×32 sRGB nearest-filtered color maps carry fringe shapes, eyes,
  eyebrows, mouth, ears, collar, tie, lapel seams, badge, cuffs and sole bands.
  Only the front-face color map changes for blinking, gaze and speech; head
  geometry and proportions stay fixed. Resources are shared and disposed.
- `YuuGeometry.tsx` keeps the original five-second model intact. `BusLighting.tsx`
  is unchanged; both versions use the same morning light.

## Style and movement correction

Removed stacked hair tufts, the separate jaw/nose/ear pieces, raised facial
features, layered lapels/collar/badge/buttons, finger stacks and shoe caps.
One short neck block sits mostly inside the textured collar. Its rotation stays
neutral; authored head rotation remains below 0.55 radians relative to the torso.
Yuu's glance uses his torso and eyes instead of compounding neck/head swivels.
Background students use the same clean head/jacket forms in this composition.

Kairyū uses shorter, lower steps, progressively changing step lengths, stronger
support-leg weight transfer, coordinated hip/torso counter-motion, restrained arm
swing and delayed shoulder/arm settling. The approach starts slightly closer to
avoid rushing long strides; the interaction mark and departure destination stay
the same. Root yaw follows lifted turning steps. Hermite tangents now stay zero
across holds, preventing pre-walk drift and stop overshoot. The standing pose is
taller with less knee flexion. No random motion or simulation was added.

Matched local comparisons: `out/threejs-bus30/before-after-{390,570,690}.png`.
The previous MP4 and preview frames are retained under `style-before/`.
The bus layout, camera cuts, lighting, legacy five-second model, 2D system and
production pipelines remain unchanged. No new scene, combat or dependency.

The stationary foot's position and yaw remain fixed in world space. Swing feet
follow eased arcs with zero vertical velocity at lift/landing. Pelvis height is
limited by the planted leg's reach; IK does not stretch bones. Small supporting-leg
weight transfers and delayed torso/arm reactions add overlap. No solver state,
physics, wall-clock deltas, random input or previous rendered frame is used.

Three.js `AnimationClip`/`KeyframeTrack`/`AnimationMixer` were considered. A small
absolute sampler is simpler here because contact targets and IK must be resolved
after upper-body blending. There are no imported animation clips to manage. See
[Quaternion interpolation](https://threejs.org/docs/pages/Quaternion.html) and
[absolute mixer time](https://threejs.org/docs/pages/AnimationMixer.html#method:setTime).

## Verification

`check:threejs-motion` evaluates all 900 poses with forward kinematics, checks
ankle reach, sole/floor clearance, stationary foot position/yaw, root continuity,
head/neck/torso transition angles, neutral neck, limited head rotation and
scrambled-frame reproducibility. These
checks complement rendered inspection; they are not a general collision engine.

The corrected 16-second motion gate was rendered and inspected as ordered
MP4-extracted frame sequences covering walk, stop/look-up, reply and turn.
Nine corrected shot PNGs and the full 960×540 preview were rendered; paired frames
around all six hard cuts were inspected for spatial continuity. Three matched
before/after comparisons show the new silhouettes and reduced neck exposure.
The original five-second composition's independently re-rendered frame 75 remains
byte-identical to its pre-change PNG on this backend.
An independently rendered frame 690 of the new composition also matches its
batch-rendered PNG byte for byte on this backend.

The full 960×540 preview contains 900 frames at 30 FPS for 30 seconds. Its measured
wall time was 75.35 seconds, with a sampled peak renderer-process-tree working set
of 947.1 MiB (963.6 MiB private memory). Measurements use Windows process ancestry
and periodic working-set samples, including Node/Chromium/encoder descendants;
GPU memory is excluded and shared pages may be counted more than once. Studio
and other applications are not included. These are local observations, not a
general hardware benchmark.

The corrected 1920×1080 H.264 export completed in **107.97 seconds** at concurrency 1.
Sampled peak process-tree working set was **1435.3 MiB**, with **1623.4 MiB**
private memory, using the same measurement limitations above. File size is
11,171,027 bytes. Sequential decoding verified exactly **900 frames / 30 seconds**,
900 distinct decoded-frame hashes, no audio, and presentation timestamps and
packet durations on the constant 30 FPS grid. Full-resolution frames 390, 480,
570, 690 and 885 extracted from the final MP4 were inspected for head/neck and
phone continuity, foot placement, interaction framing and the final empty seat.
Machine-readable local results are in `verification.json` and `full-metrics.json`
beside the MP4. TypeScript, production, asset and targeted motion checks passed.

## Limits and next actions

The scene uses a fixed flat floor and authored paths; it has no automatic obstacle
avoidance, uneven-ground adaptation, fingers rig, cloth physics or crowd AI.
Background students have modest texture/pose variation and staggered gestures.
Facial animation uses discrete pixel states, not phoneme-based lip sync.
Lighting remains approximate without GI or depth of field. The walk is a short,
careful bus-aisle gait, not motion capture. Visual acceptance remains a user review.

Compared with the five-second prototype, this adds a second articulated actor,
world-space foot contacts, coordinated full-body actions, smooth action handoffs
and seven edited shots using five camera setups across four story beats. It does
not replace the old demo.

Future running/dodging can add faster root paths and airborne contact intervals;
the current two-support gait would need an explicit flight phase. Weapon geometry
can attach to the hand socket, with the other hand reaching a grip target. Sword
or spear attacks, hit reactions and recovery can use the existing torso/shoulder/
arm tracks with authored anticipation, contact and follow-through keys. Contact
events should use absolute frame markers. No combat scene or damage system is built.
