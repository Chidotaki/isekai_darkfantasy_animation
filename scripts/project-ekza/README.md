# Project Ekza — Reproducible Diagnostic & Render Scripts

Because `out/` is gitignored to avoid committing large binary MP4/PNG/GLB artifacts,
this directory archives the exact `.mjs` harnesses and `.scene.json` specifications
used for Phases 30, 33, and 34 validation.

- `phase30-validation/`: Phase 30 24s `yuu-vs-kairyu` baseline compilation and rendering scripts.
- `phase33-audit/` & `phase33-recovery/`: 11-stage differential tracer and Tests A–E harnesses.
- `phase34-forensics/`: Rig audit, cumulative/minus-one ablation, 30/60/120 FPS determinism checks,
  and A0–A5 isolated Playwright/ffmpeg validation suite.

## Prerequisites
- Built `@isekai/ekza-engine` (`npm --prefix packages/ekza-engine run build`)
- `three` + `playwright` + `ffmpeg`/`ffprobe` available in the local workspace (`out/threejs-voxel-poc/node_modules`)