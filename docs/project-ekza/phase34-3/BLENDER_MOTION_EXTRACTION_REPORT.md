# Reproducing the private comparison

Run from the development checkout with Phase 34.2 available. Follow the [security audit](THIRD_PARTY_ASSET_SECURITY_AUDIT.md) first. New inputs need independent review. The code is restricted to the reviewed file hashes. This run used Blender 4.5.18 Portable outside Git, CPython 3.13, Node 22, existing Three.js, Playwright, Chromium and Remotion FFmpeg. It required no administrator account. The original project is never saved.

## Fresh private workspace

Before archive parsing, check Git exclusions, verify SHA-256 against the audit and official release manifest, and run Microsoft Defender custom scans of both ZIPs. Stop on any finding or incomplete scan. Use this preflight on fresh output only.

```powershell
$s = 'scripts/project-ekza/phase34-3'
$blender = 'D:\AnimationEngineProject\local-assets\blender-4.5.18-windows-x64.zip'
$wood = 'D:\AnimationEngineProject\local-assets\Free Animation Library (Woodplank).zip'
New-Item -ItemType Directory -Force out/phase34-3/private
python -I -S -B "$s/test_preflight.py"
python -I -S -B "$s/portable.py" $blender
python -I -S -B "$s/archive_gate.py" $wood
```

Review the complete inventories. Only after passing preflight, use the next commands on a machine without the existing installation or audit folder.

```powershell
python -I -S -B "$s/portable.py" $blender --extract D:\EkzaTools
python -I -S -B "$s/stage.py" $wood
```

Rescan the extracted application and isolated primary. Review both static reports, including the full embedded text, driver expressions, properties and references. Do not run anything from the library. Use a restricted non-admin sandbox with network denied. The launcher checks the executable and asset hash, starts factory settings with auto-execution disabled and checks the effective offline flag. The four optional Moo-Ack projects have separate gates and individual pinned filenames under out/phase34-3/private.

## Already audited checkout

The [34.2 instructions](../phase34-2/README.md) build the engine and prior L1, L2 and S1 Studio GLBs. Set EKZA_THREE_ROOT, EKZA_PLAYWRIGHT, EKZA_CHROME and EKZA_FFMPEG if those tools live elsewhere. Use the newly printed session name below. The completed local session was restricted-ql2vluy8.

```powershell
$s = 'scripts/project-ekza/phase34-3'
python -I -S -B "$s/restricted.py" inventory wood
python -I -S -B "$s/restricted.py" sample wood
$session = 'restricted-ql2vluy8' # substitute the successful sample session
node "$s/transfer.mjs" $session
node "$s/render.mjs" $session
node "$s/review.mjs" $session
```

The inspector makes selected collections visible in memory. It captures actual dependency-graph transforms and deformed head, face, torso, arm and leg meshes plus the M14 prop at integer frames and Blender subframes. Static topology and float32 position caches serve the local comparison only. The interchange omits source textures, shader graphs, code, paths and external dependencies. The importer checks timestamps, dimensions, limits, quaternion norms, index bounds, finite coordinates and buffer lengths before transfer. It bakes 60 samples per second to a private GLB and replays every sample through Three.js.

Open `out/phase34-3/private/<session>/index.html`. The local registry hashes the clips, contact sheets, GLBs and diagnostics. Per-frame JSON records both feet, vertical compensation, landmark and replay errors, and prop tests where applicable. The CPU loader skips texture decoding and emitted a blob warning. The exporter checked the locked skin and the browser loaded the textured material. Shader warnings in Blender are documented in the audit. FFmpeg failed to initialize in the workspace sandbox. Only the downstream renderer and video checks used a workspace exception with validated intermediates. The Blender asset worker stayed restricted.
