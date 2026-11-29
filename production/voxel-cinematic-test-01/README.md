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

From the repository root, substitute the installed Blender executable:

```powershell
python production/voxel-cinematic-test-01/verify_sources.py
& 'C:\path\to\blender.exe' --background --factory-startup --python production/voxel-cinematic-test-01/build_scene.py -- --gate
```

The builder is intended for Blender 4.2+ EEVEE. It saves an editable `.blend` and
renders actual frames **30, 150 and 330** under `out/voxel-cinematic-test-01/`.
Review those images for identity, uniform, phone contact, eyes, seating, foot
contact, backpack clearance, lighting, camera visibility and the empty-seat hold.
Revise the sources before proceeding if the result fails the cinematic quality gate.

```powershell
& 'C:\path\to\blender.exe' --background --factory-startup --python production/voxel-cinematic-test-01/build_scene.py -- --render
python production/voxel-cinematic-test-01/encode_delivery.py
```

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

Remaining deliverables: rendered `.blend`, three clips, combined video, measured
media manifest and actual preview images. The visual feasibility criterion remains
**unproven**. See `delivery-status.json` for explicit pending states.
