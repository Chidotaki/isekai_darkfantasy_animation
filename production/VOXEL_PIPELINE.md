# Voxel production handoff

Blockbench → Mine-imator or Blender → rendered shots → Remotion for editing,
narration, original subtitles and SFX. No 3D editor runs inside Remotion.

The existing `src/visual/`, rigs, facial sprites, NPCs, demos and Chapter 1 plans
are preserved. `src/production/` still owns Episode → Scene → Shot scheduling.
The new clip path is opt-in; React shots still use `animation` renderer keys.
The Chapter 1 plan's old 2D style notes are historical; keep its story order,
shot/cue IDs, school-uniform continuity and deliberate silences for voxel delivery.
No Episode 001 production composition or completed assets are introduced here.

## Asset registration

Add reviewed metadata to `src/production/voxelAssets.ts` (`voxelAssets`). It starts
empty intentionally. IDs are versioned references; filenames are not dynamic code.

| Kind | Location | Purpose |
| --- | --- | --- |
| `editable` | `production/source-assets/…` | Character models/textures, animation projects, environments and props; provenance only |
| `video` | `public/voxel/…` | Delivered 1920×1080, constant 30 FPS shot clips; measured frame count, optional alpha and source IDs |
| `audio` | `public/voxel/…` or `public/audio/…` | Narration/dialogue/SFX/ambience/music with measured duration |

Paths are relative to the project for editable sources and to `public/` for
runtime files. No URLs, absolute paths or traversal. Source files and delivered
renders under these locations are ignored by Git; share large binaries separately.
Metadata should be committed only when recipients can obtain the referenced files.
Missing runtime files fail preflight; placeholders never silently hide them.

Example shape only (these files are **not** supplied):

```ts
'source.example': {
  kind:'editable', role:'animation-project', editor:'Blender',
  path:'production/source-assets/example/shot.blend', version:'1.0.0',
},
'clip.example': {
  kind:'video', path:'voxel/example/shot-v001.mp4', version:'1.0.0',
  sourceIds:['source.example'], width:1920, height:1080, fps:30, durationInFrames:120,
},
'voice.example': {
  kind:'audio', category:'narration', path:'voxel/example/voice.wav', version:'1.0.0',
  voiceId:'vi-female-narrator', durationSeconds:2.5, // replace with measured value
},
```

## Antigravity delivery contract

Deliver one clip per **existing stable shot ID**, e.g. `s001-sh001-v001.mp4`,
plus a small manifest of version, public-relative path, measured frames, dimensions,
FPS, alpha flag and source asset IDs. Put editable masters outside `public/`.
Use H.264 MP4, constant 30 FPS, 1920×1080, square pixels, no burned-in subtitles
or narration. Deliver separate WAVs named by existing cue IDs (`s001-v01.wav`, etc.).
Clip audio is muted by default; register SFX separately or explicitly opt in.
Document any head/tail handles so `trimBefore` uses source frames, not seconds.

Optional transparent layers use VP9 WebM or ProRes 4444 MOV, with `alpha:true`.
Verify alpha in Remotion on the target machine before approval; not every editor
export/codec combination is equivalent. Prefer a single flattened clip unless an
independent overlay is needed. Do not deliver raw image sequences for this path.

Use `npm run media:inspect -- voxel/example/shot-v001.mp4` (or a WAV path).
This reads metadata with the Mediabunny bundled by the pinned Remotion media
dependency, closes each file and does not load an episode into memory.
Copy measured values into the registry; `check:assets` checks them against files.
Video inspection visits every encoded packet's timing metadata, without decoding
pixels. Presentation timestamps must cover a zero-based 30 FPS grid exactly once,
with 1/30-second frame durations and a matching track duration. A 1.1 ms tolerance
allows millisecond container rounding; accumulated drift, gaps, duplicates and VFR
fail. Up to 64 pending reordered frames are supported for B-frames. Average FPS
alone is not accepted. Re-export incompatible files as zero-based constant 30 FPS.

## Timeline and voice

A shot keeps `id`, `durationInFrames`, `camera` and `characters`. Choose either
`animation:'existing-renderer'` or `clip:{assetId:'clip.example',trimBefore:15,muted:true}`.
For already-rendered camera work use `{x:960,y:540,zoom:1}` and `characters:[]`;
Remotion does not reanimate that camera/cast. Optional `videoLayers` are bounded,
alpha-backed overlays with their own IDs/from/duration and clip references.
Clip-only scenes may omit `location`. Any scene containing a React shot still
requires a valid legacy background; supplied background references are always checked.

Audio, subtitles and `silentIntervals` may belong to a shot, scene or episode.
All starts use the owner's frame clock, ends are exclusive. Put narration that
spans cuts at scene/episode scope so it is not restarted or cut off by a shot.
`narrationCue({id,mediaId,from,displayText}, voxelAssets)` derives duration from the
measured WAV seconds. Keep original cue IDs and explicit starts; no automatic
packing, text-length estimates, respeeding or continuous narration is applied.

All spoken material uses logical voice `vi-female-narrator`, one externally selected
Vietnamese female voice for both narration and dialogue. `toTtsText(displayText)`
applies `Asakura Yuu` → `Asakura Yu` **only** to TTS input. `subtitle` and explicit
`subtitles` display original text. No speech synthesis/model installation is included.

Silence uses `{id,from,durationInFrames,scope:'voice'|'all'}`. Voice-only holds
allow ambience/SFX; `all` requires complete audio silence. Overlap fails validation,
including cues from enclosing scopes and unmuted clip audio. Fix timings explicitly;
the renderer never truncates narration just to fit a hold.

Scene `transition:{fadeInFrames,fadeOutFrames}` fades visuals through the scene
background **within** its duration. Audio/subtitles retain their clocks. Cuts and
these fades avoid simultaneous decoding of neighboring clips; overlapping
cross-dissolves are not implemented.

## Local previews and checks

```sh
npm run preview:voxel
npm run render:voxel:frames
npm run check
npm run check:production
npm run check:assets
```

The separate entry `src/voxel/index.tsx` registers `VoxelPipelineTest` (8 seconds),
`VoxelScenePreview` (4 seconds), and `VoxelShotPreview` (2 seconds). Default media
slots are visibly empty; diagnostic subtitles are noncanonical. Frames 30/75 show
text spanning a cut, and frame 150 shows deliberate silence. To try real delivery,
register a ≥4-second clip and a ≤3.5-second voice WAV, then set the test composition's
`videoAssetId` / `narrationAssetId` props. Placeholders are forbidden in production.

For other previews use `defineEpisodePreview(manifest, animations, {sceneId,shotId?})`
and register the returned component/duration. It retains the episode clock, including
audio already in progress at the preview start. It does not rewrite IDs or trim twice.

### Delivered media previews without source edits

Both `VoxelScenePreview` and `VoxelShotPreview` accept a JSON props file:

```json
{
  "manifest": { "...": "the complete existing EpisodeManifest object" },
  "assets": null,
  "sceneId": "s001",
  "shotId": "s001-sh002"
}
```

The manifest above is a shape illustration: insert the actual delivery manifest,
including its original cue IDs, audio, subtitles and silence intervals. Set `kind`
to `production`; delivery previews reject placeholders and React renderer keys.
`assets:null` uses `voxelAssets.ts`. Alternatively, put a complete `VoxelAssetLibrary`
object in `assets` to register delivered metadata for that session without editing
TypeScript. It replaces, rather than merges with, the default registry. This metadata
still references actual local files in `public/` and gets the same validation.
Keep private delivery props under `production/*.private.json` or `out/`.

```sh
npm run check:assets -- --props production/preview.private.json
npm run preview:voxel -- --props=production/preview.private.json
npx remotion render src/voxel/index.tsx VoxelShotPreview out/shot.mp4 --props=production/preview.private.json --is-production=false
```

Use `VoxelScenePreview` for the entire selected scene (`shotId` is ignored there).
Change only the JSON selection IDs between sessions. Composition duration is derived
from the selected scene/shot via `calculateMetadata`; source trims and enclosing
narration/subtitle clocks stay intact even when the preview starts mid-cue.
With `manifest:null`, these compositions show only the labeled technical fixture;
`VoxelPipelineTest` remains the separate development-only slot demonstration.

CLI concurrency defaults to **1**; fallback frame cache is capped at 128 MiB.
No premounting/preloading of whole episodes is added. Preview a shot/scene at a time;
do not run 3D rendering/TTS concurrently with Chromium on the 16 GB workstation.
Legacy `npm run preview` remains available. Generated outputs stay under `out/`.

Limits: no finished voxel models/animation clips/narration are supplied; no TTS,
3D engine, automatic subtitle transcription or timeline editor. Duration fitting
is an explicit editorial decision. Alpha requires delivery-specific visual QA.

API references: [Remotion Video](https://www.remotion.dev/docs/media/video),
[CLI configuration](https://www.remotion.dev/docs/config),
[Mediabunny metadata](https://mediabunny.dev/guide/reading-media-files).
