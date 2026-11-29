# Three.js voxel cinematic feasibility test

`VoxelThreeJsTest`: 1920×1080, 30 FPS, 150 frames / 5 seconds, silent.
Independent entry: `src/threejs/index.tsx`. No Blender, external artwork, remote
assets, physics, postprocessing, narration or subtitles are used.

## Run on Windows

From the feature checkout, with dependencies installed from `package-lock.json`:

```powershell
npm.cmd run preview:threejs
npm.cmd run render:threejs:frames
npm.cmd run render:threejs
```

Studio opens on port 3005. Select `VoxelThreeJsTest`. The frame command renders
frames 15, 75 and 135 at **960×540**, overriding composition dimensions so the
WebGL drawing buffer is also smaller. Full rendering keeps the authored 1080p
dimensions. Both use ANGLE and concurrency 1. Remotion obtains its own bundled
browser on first use; allow that download before offline rendering.

Outputs (ignored by Git):

- `out/threejs-voxel/frames/element-015.png`
- `out/threejs-voxel/frames/element-075.png`
- `out/threejs-voxel/frames/element-135.png`
- `out/threejs-voxel/voxel-threejs-test.mp4`

## Implementation

- `VoxelYuu.tsx`: reusable seated rigid puppet, joint-space torso/head groups,
  compact stepped hair, inset pixel eyes, sleeves/hands, legs/shoes and phone.
  The fingers and phone share the wrist transform; the forearm follows its endpoint.
  PR #9's Blockbench source was inspected for uniform palette and proportions;
  the seated geometry is authored directly here without importing or altering it.
- `BusInterior.tsx`: enclosed ceiling/window cabin, receding upholstered seat rows,
  five restrained background classmates, aisle, curtains and ceiling fixtures.
  Moving roadside trees, guardrail, distant forest and mountains supply depth.
  This remains a set for one camera angle, not a complete vehicle model.
- `voxel.tsx`: one shared box geometry, shared rough materials and one original
  deterministic 16×16 weave texture, with explicit resource disposal.
- `VoxelThreeJsTest.tsx`: one canvas, camera, fog, hemisphere/fill light and one
  2048×2048 shadow map. Warm window light and cool fill preserve readable faces;
  hemisphere ground light approximates cabin bounce. DPR is capped at 1;
  no expensive effects or imported models.

Coordinates are metres, Y up, face/feet along +Z. All animation is a pure function
of `useCurrentFrame()`: breathing at 3.8 seconds per cycle, thumb motion on frames
16–43, a small phone-lowering/settling action on 43–74, blink on 77–83, eyes leading
on 86–98 and a head turn toward the empty seat on 94–119. A small torso follow
finishes on 124. The camera pushes forward 16 cm on 18–125 while holding the empty
seat in frame, without orbiting. No `useFrame`, wall-clock time, random input or accumulated
simulation state drives the shot. ThreeCanvas owns the render scheduling.

Pinned additions: `@remotion/three` 4.0.545 (matching Remotion), Fiber 9.8.2
(React 19.2), Three.js/types 0.187.0. No Drei or postprocessing dependencies.
The installed APIs were checked against source/types and the official
[ThreeCanvas](https://www.remotion.dev/docs/three-canvas) and
[Fiber compatibility](https://r3f.docs.pmnd.rs/getting-started/installation) docs.

## Verification and limitations

TypeScript, production compatibility and asset checks pass. Actual frames 15/75/135
were inspected for framing, material/face continuity, seated contact, phone grip
and shadows before full rendering. The revised full 1080p H.264 render took
**33.1 seconds**, including bundling/browser startup, producing 2,914,051 bytes.
FFprobe confirmed 150 frames, exactly 5 seconds and no audio stream;
every packet presentation timestamp/duration was checked against the 30 FPS grid.
The complete video decoded without errors. Frames 15/75/135 extracted from that
MP4 were also inspected at 1080p (`out/threejs-voxel/final-15.png`, `final-75.png`,
`final-135.png`). An independent render of frame 75 at 960×540 was byte-identical
to the corresponding three-frame-pass PNG on this backend. This is local evidence,
not a cross-driver pixel guarantee.

These are Windows/ANGLE local wall times, not a general 16 GB hardware benchmark;
peak RAM/VRAM and interactive FPS have not been measured.

Fiber emits a `THREE.Clock` deprecation warning with this Three.js version. That
internal clock does not drive this composition's animation. No runtime error was
observed in the preview or full render. Keep other heavy applications closed while rendering.

The puppet has a single seated pose and restrained acting, not a general locomotion
rig. The five background classmates use simpler geometry and limited head motion.
Rectangular joints, simple hair/face shapes, repeated background trees and
approximate shadow-map lighting remain visible stylistic limits. There is no glass
refraction, baked GI or cinematic depth of field. This is rendered feasibility
evidence for visual review, **not approved final character art or episode footage**.

## Three.js versus PR #9's Blender workflow

| Three.js / this prototype | Blender / existing source proposal |
| --- | --- |
| Renders directly from the Remotion frame clock; one code checkout | Separate editable scene and rendered-clip handoff |
| Camera, geometry and acting changes are TypeScript edits | Interactive modelling/posing and richer lighting tools |
| Small procedural set, browser/WebGL shading limits | More art-direction control, but an installed renderer is required |
| Local render evidence exists for this test | PR #9 has source assets; Blender execution remains unverified here |

No performance superiority is claimed without a comparable Blender render. Legacy
2D compositions, the Episode → Scene → Shot system, voice/subtitle pipeline and
PR #9 remain unchanged. This test is not registered as production footage.
