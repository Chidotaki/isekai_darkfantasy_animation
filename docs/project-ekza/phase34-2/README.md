# Ekza 34.2 · Motion and deformation review

**Review candidates only. Human visual acceptance remains pending.** Start with the four-panel comparison. Look across each row for deformation and down either column for motion. The new movement changes the prop's pointing direction during the crossing. Swapping the skin alone leaves the old elevated pose intact.

![Comparison near the main crossing](evidence/comparison.png)

[Horizontal](evidence/S1.png) · [Descending](evidence/S2.png) · [Vertical](evidence/S3.png) · [Rising](evidence/S4.png) · [Four projections](evidence/debug.png) · [Yuu](../../../public/assets/ekza-phase34-2/asakura-yuu.glb) · [Kairyu](../../../public/assets/ekza-phase34-2/tachibana-kairyu.glb)

## Review map

- [Rig references and deformation](RIG.md) covers reference research, topology, joint volume and stress limits.
- [Motion evidence and architecture](MOTION.md) covers the original slash, mesh axes, reference poses, authored trajectories and the debugger.
- [Pipeline and validation](VALIDATION.md) covers the source audit, legacy compatibility, dynamic studies, runtime checks, production costs and remaining risks.
- [Compact measurements](evidence/verification.json) · [Stress results](evidence/surface.json) · [Candidate library](evidence/catalog.json)

The local archive opens offline. Extract it and open `index.html`. Use the arrow keys or slider to inspect individual decoded frames. S5 is the normal-speed group. Each of S1–S4 also has a 0.5× version. S0 and the four coordinate studies include measured diagnostic overlays. S6 is one continuous take. The joint atlas contains 33 four-view comparisons per actor. The GLBs under `models/` have one stress sample per integer second. The beyond-limit keys deliberately demonstrate defects.

## Reproduction

Run from the Git checkout root. This workstation uses the existing adjacent Ekza Studio lab for Vitest and Playwright and the Three.js voxel project for Three and FFmpeg. Override `EKZA_THREE_ROOT`, `EKZA_PLAYWRIGHT` (module file), `EKZA_FFMPEG` and `EKZA_CHROME` for other locations. The relative TypeScript and Vitest commands below refer to the workspace layout. No additional packages were installed.

```powershell
node ../../node_modules/typescript/bin/tsc -p packages/ekza-engine/tsconfig.build.json
node ../ekza-studio-lab/apps/web/node_modules/vitest/vitest.mjs run --config packages/ekza-engine/vitest.config.ts
# Rebuild the historical clip only on a checkout without it
if (!(Test-Path out/phase34-1/slash-bevel.glb)) { node scripts/project-ekza/seamless/motion.mjs }
$dir = 'scripts/project-ekza/phase34-2'
node "$dir/surface.mjs"
node "$dir/audit.mjs"
node "$dir/compile.mjs"
node "$dir/verify.mjs"
node "$dir/sockets.mjs"
node "$dir/take.mjs"
node "$dir/take.mjs" "$dir/example.json"
foreach ($mode in 'stress','sheets','films','compare','debug') {
  node "$dir/render.mjs" $mode
  if ($LASTEXITCODE -ne 0) { throw $mode }
}
node "$dir/review.mjs"
node "$dir/check.mjs"
node "$dir/package.mjs"
```

Open `out/phase34-2/index.html`. The final package step needs Python 3 with the standard library. Node's geometry-only exporter round trip may warn that a blob texture cannot load. The surface check compares the embedded PNG bytes and both nearest sampler settings. The separate Chromium renderer requires a loaded texture. A clean checkout can generate all films from source. The local MP4s, temporary animation bakes and review ZIP stay outside Git.

The default rigid rig, previous bevel profile, older scene evaluations and locked skins remain in place. Shiori has no new preset in this two-rig experiment. No duel, deployment or merge is included.
