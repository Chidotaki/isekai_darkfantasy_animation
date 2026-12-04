# Voxel cinematic test 01 — editable sources, rendering blocked

**No video or rendered preview exists yet.** No suitable local Blender, Blockbench,
Mine-imator or `bpy` installation was found. These are authored sources awaiting
application import, rendering and visual revision, not a completed cinematic.
PR #8 is merged; no Remotion architecture change is needed or included.

## Actual assets

- `models/asakura-yuu.bbmodel`: 51 original cuboids, messy black hair, dark-gray
  eyes, navy school blazer, white shirt, muted red tie, dark trousers and phone.
- `models/male-classmate.bbmodel`: 51 original cuboids, distinct shorter brown
  hair silhouette, the same uniform, and backpack. An unnamed generic classmate.
- `models/school-bus-interior.bbmodel`: 154 cuboids; six fixed double-seat rows
  on both sides, a 0.9 m aisle, window openings, seatbacks and rails.
- `textures/school-morning-atlas.png`: original 64×64 pixel material atlas,
  embedded in each Blockbench model as well as supplied separately.
- Characters contain named hierarchical pivots, idle/sitting actions and a
  basic walking blocking action. `blocking.py` supplies shot-specific motion;
  `build_scene.py` creates rigid articulated Blender objects, planted-foot targets,
  eye direction/blinks, seated phone pose, cameras and morning lighting.

Scale: 20 model units/metre. Yuu stays in `row3_-1_1`; `row3_-1_0` stays empty.
School uniforms follow the existing student artwork. Yuu's fantasy costume is
excluded. The private manuscript was unavailable; actions follow the user's
15-second test brief, with no dialogue or additional story events. Existing S001
planning descriptions are preserved; these three IDs are a test-local clip mapping.

## Continue on a machine with Blender

Open each `.bbmodel` in Blockbench 5+ to edit geometry, pivots and atlas UVs.
The format follows the [official Blockbench project format](https://blockbench.net/wiki/docs/bbmodel/).
Import compatibility has only been checked structurally, not in the application.

This session can read Windows installation folders and execute the installed
Windows Python (`C:\Python313\python.exe`). Blender was not found on PATH or in
the checked standard locations; an unreported custom installation is still possible.

From the repository root, run the Windows launcher with your installed Blender
4.2+ executable. Omit `-BlenderPath` if Blender is on PATH or in a standard Blender
Foundation installation folder. This script does not install anything.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\production\voxel-cinematic-test-01\render-local.ps1 -Mode Gate -BlenderPath 'C:\path\to\blender.exe'
```

The execution-policy flag applies only to this invocation of the reviewed local
script; it does not change the machine's policy. `Gate` builds the project if
missing, then renders frames **30, 150 and 330** into
`out/voxel-cinematic-test-01/gate/`. Use `-Mode Build` to create only the editable
`out/voxel-cinematic-test-01/voxel-cinematic-test-01.blend`. The builder refuses to
overwrite an existing project. Gate/Render load that saved project and preserve
manual Blender edits; save your edits in Blender before running either command.
The three shots are camera animation segments with timeline markers at 0, 120
and 270; the third shot includes an empty-seat insert at frame 315.
Review those images for identity, uniform, phone contact, eyes, seating, foot
contact, backpack clearance, lighting, camera visibility and the empty-seat hold.
Revise the saved Blender project before proceeding if the result fails the quality
gate. If rebuilding from source instead, move the old `.blend` aside explicitly.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\production\voxel-cinematic-test-01\render-local.ps1 -Mode Render -BlenderPath 'C:\path\to\blender.exe'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\production\voxel-cinematic-test-01\render-local.ps1 -Mode Encode -BlenderPath 'C:\path\to\blender.exe'
```

The launcher uses Blender's bundled Python, so separate Python is not required.
Rendering uses EEVEE, two CPU threads and one Blender process, without persistent
render data. Actual memory use and speed remain unmeasured; keep other heavy apps
closed on a 16 GB machine and allow disk space for 450 lossless PNGs. Render replaces
the PNG sequence in place so edits cannot leave a mixture of old and new frames.
Encoding uses the existing Remotion FFmpeg binaries, one process/thread at a time.
It requires all 450 real rendered PNGs, preserves existing MP4s, and outputs three
H.264 1080p/30 FPS clips plus `voxel-cinematic-test-01.mp4`, without audio or text.
Shot lengths: 120/150/180 frames; no handles or trims. A measured delivery manifest
is written only after encoding. No clips are registered with Remotion prematurely.

`create_assets.py` reproduces the authored models/atlas, **overwriting those named
files**; do not run it over manual Blockbench edits. Source construction is standard
library Python; the Blender script requires Blender's own Python. No installation,
download, external script or speech model is invoked.

## Quality report

Passed: source hierarchy/UV checks, animation references, all 450 foot-target reach
checks, centre-aisle root path and Python syntax. This does **not** prove absence of
clipping, attractive shading, editor compatibility or natural motion. Blender code
has not executed here. Walk blocking, joint gaps, seated hands/phone, turning feet,
background posing and all camera views require actual render review. Exterior
landscape is currently simple moving 3D blocks and may need art-direction revision.
The supplied `.bbmodel` assets are editable V1 candidates, not approved final art.

Remaining deliverables: generated `.blend`, three clips, combined video, measured
media manifest and actual preview images. The visual feasibility criterion remains
**unproven**. See `delivery-status.json` for explicit pending states.
