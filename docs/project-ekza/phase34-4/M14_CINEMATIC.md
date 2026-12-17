# M14 · Isolated cinematic candidate

**Human visual acceptance pending.** Keep the reference-matched clip in the library. No change to the continuous take.

## What the cameras show

I reviewed `M14_BEFORE_AFTER.mp4` and `M14_CLOSEUP_SLOW.mp4` and compared the evaluated Woodplank mesh (A) with the latest isolated Ekza clip (B). The close-up crops the blade. The three-quarter angle shortens its apparent reach. The fixed front and overhead views show the underlying issue in both A and B. The tip passes to the far side behind the body during preparation. On the forward gesture the hand passes center, but the tip stays on the starting side until recovery. The side view shows how much of the movement goes into depth.

The authored follow-through accounts for that silhouette. Prop shape, grip offsets and differences in arm proportions change the visible reach, but the source already has the same ending. The isolated B tip and the tip in the existing composition agree within 0.02 mm after subtracting hip translation across 89 samples. The composition preserves the gesture.

## What changed

C adds nine pose keys between frames 17 and 38. The spine and chest turn farther, the head counterturns, the shoulder carries the arm across and the elbow opens. The other arm drops to clear the head silhouette. The blade finishes on a lower diagonal before returning to the original guard. The stronger torso turn is the main artistic trade-off. The front view briefly foreshortens the blade as it comes toward the viewer.

Both the fixed front and hip-relative tracks show a crossing in C. The front crossing is around frame 21 and the hip-relative crossing is between 21.5 and 22. Inspect frames 24–30 for the held silhouette. The overlay uses the far face of each rendered blade and the right hand joint. Its dashed line is the fixed stage center. Hip-relative coordinates are stored separately in `motion.json`.

The local wrist and socket, character geometry, root travel, legs, duration, entry and exit stay unchanged. No independent prop keys or procedural targeting. The baked C passed the hand hierarchy and pose checks at 177 instants, including between keys. There were no sampled blade or guard intersections with the skinned mesh. All 43 engine tests passed.

## Local reproduction

Use the previously audited, offline evaluation caches, the reviewed `corrected/M14.glb` and existing tools. The shared loader expects the existing expansion session as its first argument. No Blender launch or new assets are needed.

```powershell
node scripts/project-ekza/phase34-4/m14-views.mjs $session --baseline
node scripts/project-ekza/phase34-4/m14-variant.mjs $session
node scripts/project-ekza/phase34-4/m14-views.mjs $session
node scripts/project-ekza/phase34-4/m14-encode.mjs
```

Review locally in `out/phase34-4/m14-variant/`. A uses evaluated source geometry in flat colors. B and C use their baked skins and props. Front, Three-quarter and axes (top and side) each have a 44-frame normal and 88-frame half-speed comparison at 30 fps. Half speed uses the available source half frames. Only the static trajectory sheet includes paths. The clean C take has no overlays. All seven files decoded fully and played through in Chromium after preloading. Keep all media, meshes and motion data private.
