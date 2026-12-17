# Phase 35 · Facial performance review

**PENDING_HUMAN_REVIEW** - [Current E01 correction and review materials](NEUTRAL_CORRECTION.md)

The following report describes the earlier build. Its static neutral criterion has been retired. The local viewer now uses the revised E01.

**Original study** · [Draft PR #15](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/15) · [Implementation 92bb3906a4a89d7da205e1c65a2c5d9b6ed8ebc3](https://github.com/Chidotaki/isekai_darkfantasy_animation/commit/92bb3906a4a89d7da205e1c65a2c5d9b6ed8ebc3)

PR #14 was already merged on inspection. Branch `codex/phase35-facial-expression-library` starts at its reviewed head `2738e262fa396beaeaf446537e7d4e20d7bd4b8e`, whose tree matched main at the merge.

## Review locally

Open `index.html` directly in a WebGL-capable browser. Choose Yuu or Kairyu, change expressions, intensity, gaze, eyelids, mouth and camera, or play the study. The interactive viewer contains the two original character GLBs and runs offline.

Local directory `D:\AnimationEngineProject\out\ekza-seamless-v2\out\phase35\`

| File | What to inspect |
|---|---|
| FACE_ACTING_DEMO.mp4 | Yuu notices something, reacts, worries, resolves and relaxes. Fixed close-up, 12 seconds at 30 fps. |
| BODY_FACE_COMPOSITION.mp4 | Synchronized portrait and full-body views of five approved M03 cycles, 145 frames at 30 fps. |
| F01-neutral.png | Before and after, front and three-quarter. Yuu above Kairyu. |
| F02-controls.png | Isolated gaze, eyelid, eyebrow, aperture and smiling mouth tests. |
| F03-Yuu.png and F08-Kairyu.png | E01–E18 in order. |
| F04-intensity.png | Four expressions from 0 to 100% in 25% steps. |
| F05-transitions.png and F06-blink-gaze.png | Intermediate poses, closure and reopening with five gaze directions. |
| F08-Shiori-atlas.png | Separate 2D check of five existing atlas configurations as requested. |
| Ekza-35-facial-expression-review.zip | Private review package with the viewer, two videos, sheets and this report. |

## Evidence and design

The earlier Three.js code already sampled the approved skin palette, patched an 8×8 face region and cached discrete blink, gaze, mouth and expression states. I inspected frames from the existing local facial test MP4. The seamless GLBs use a skinned body, an overlay and a Head bone. They lack articulated eyes, brow or mouth meshes, face bones and facial morph tracks. The separate chapter-one sprite system already has measured atlas crops and anchors for Shiori. Neither a Shiori voxel GLB nor a matching locked skin was present.

**BPS Rig V4.** The verified local Woodplank action `Laughint (W/Face) (L)` provided an inspectable performance. I sampled frames 0, 16, 31, 46, 60 and 75, removed the head transform for comparison and rendered the evaluated geometry in flat diagnostic colors. The smile widened as the upper lids descended, the brows rose, a strip of upper teeth appeared and the lower mouth dropped. The final sample returned to the starting expression.

- Eye whites, pupils and eyelids are distinct meshes. The armature has separate pupil, upper and lower lid controls on each side. The laugh keys collective upper lids and eyebrows. The pupil remains visible through a narrowing opening.
- Brow end and middle controls deform segmented brows. The brow scale key changes their profile but stayed inactive in the sampled take. Lip controls and bend bones shape the opening independently of the teeth. Face masks, projected UVs and separate skin, mouth, eye and tooth materials preserve the block outline.
- Both head jaw keys affect six vertical vertex coordinates. The downward jaw value reached about 0.50 in the sampled laugh. The face's jaw key affects 17 coordinates but did not activate in these samples. Face Location and the teeth Jaw and Face up keys shift small groups. No separate tongue control was confirmed. The authored action combines control curves with driven shapes. I did not establish a universal preset blender.
- Blender 4.5.18 ran in the existing isolated profile, offline with auto-execution disabled and input and executable hashes checked. Shader dependency cycles and driver warnings limit conclusions about the original materials. I did not execute embedded scripts or install add-ons. The [Squared Media rig UI](https://github.com/Squared-Media/squared-media-rig-ui) was a research lead only. The linked YouTube player was unavailable. No film footage analysis is claimed.

**Choice.** Layered texture drawing reuses `getCharacterFaceProfile` and the existing face UV region. It avoids additional skeletons, shape-key exports and surfaces that can separate from the head. The runtime owns a cloned material and a nearest-filtered 1024×1024 canvas atlas per active actor. It redraws the face in 16 subdivisions per skin texel, retains the loader's color space and orientation, and leaves the overlay and source images alone. Lighting and head movement come from the existing geometry. There is no physical jaw, cheek displacement or mouth depth. Tongue and tooth colors are drawn inside the aperture. The texture upload cost has not been benchmarked on crowds.

## Authoring contract

The GLB stays unchanged. Save the actor ID and face cue array alongside the scene. Import `attachFace` from `src/threejs/animation/ekzaFace/surface.mjs` in the Three.js client. Call it once per character instance. Evaluate body and optional head tracks first, then call `face.seek(cues, seconds)` before rendering and `face.dispose()` on teardown. Keep the same Three.js instance and the GLB loader's 64×64 color map. The separate clock uses absolute scene seconds even when a body clip loops.

```json
{
  "actor": "asakura-yuu",
  "motion": "M03",
  "face": [
    {"at": 0, "expression": "worried", "intensity": 0.45},
    {"at": 0.7, "gaze": "left", "transition": 0.16},
    {"at": 1.1, "blink": {"eye": "left", "amount": 0.7}},
    {"at": 1.6, "reaction": "surprised", "duration": 0.55},
    {"at": 2.4, "expression": "soft_smile", "transition": 0.36},
    {"at": 3, "mouth": "open", "duration": 0.4, "transition": 0.1}
  ]
}
```

Use chronological cues. Expression and optional controls set the pose. Gaze owns the pupils. Temporary reactions fade back to the underlying pose. Mouth shapes own aperture, width and rounding while retaining emotional corners. Blinks close each eye last and reopen asymmetrically in time. The stand-alone demo adds a small authored head track. The M03 demonstration uses the original head motion. No audio analysis or TTS is involved.

The shared library supports neutral, soft smile, happy, serious, angry, sad, surprised, worried, afraid, pain, annoyed, confused, suspicious, tired, determined, laughing, crying and panicked. IDs such as `E15_DETERMINED` and lower-case names both work. Kairyu uses a larger response and brow range. Yuu retains restrained smiles. Shiori uses the existing 2D atlas only.

## Corrections and checks

The first close-ups showed crowded brows under the fringe, detached-looking surprise pupils and broken tooth edges. I adjusted lid-relative iris bounds, brow clearance and aperture margins, then rerendered. A downward glance exposed inconsistent highlights through half-closed lids. Their strength now fades with remaining visible iris height. A slightly stepped contour remains at close range. Serious and determined are intentionally close at low intensity.

- All four neutral comparisons matched the original rendered pixels exactly. Both identity skin hashes passed. Expression IDs, intensity endpoints, independent blinks, reactions, six mouth configurations, retained smile corners and seven transition pairs passed the focused checks.
- Selecting both performers, changing view, gaze, intensity, eyelid and mouth, blinking and resetting were exercised in the actual offline page. Out-of-order seeks returned identical rendered frames in both demos.
- With and without the facial layer, every sampled bone world matrix matched across all 145 walking frames. Approved M03 and M14 playback fingerprints, original M14 and M04 file hashes passed. The body rig, motion assets and exporter were unchanged.
- I inspected rendered frames and sheets. FFprobe decoded 360 and 145 frames. Automated Chromium playback reached the end of both videos with zero reported dropped frames. This is technical validation. Human visual acceptance remains pending.

## Reproduce

From the development checkout with the existing local Three.js, esbuild, Chromium, Playwright, FFmpeg and verified private motion files available, run the following commands. Set `EKZA_CHROME` to the local executable if needed.

```powershell
node scripts/project-ekza/phase35/check.mjs
node scripts/project-ekza/phase35/build.mjs
node scripts/project-ekza/phase35/render.mjs --film
node scripts/project-ekza/phase35/encode.mjs
```

The existing private reference study can be viewed with `node scripts/project-ekza/phase35/reference.mjs restricted-sh35ztwk`. Only if the cache must be rebuilt, use the existing restricted launcher in its non-elevated, network-restricted sandbox with `python -I -S -B scripts/project-ekza/phase34-3/restricted.py face wood` and use the returned session ID. Keep the review ZIP local. Exclude all source projects, evaluated reference caches, reference images and private motion files from redistribution.
