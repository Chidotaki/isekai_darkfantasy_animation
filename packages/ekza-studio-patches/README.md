# Ekza Studio (v0.7.0) — Phase 28 MIT Patches

This folder preserves the Phase 28 upgrades made to an isolated checkout of
`ekza-space/ekza-studio` (`Release v0.7.0`, commit `b7e3e92`), kept out of
`out/ekza-studio-lab/` so upstream source is not duplicated wholesale.

## Licensing Boundary
- Upstream Ekza Studio source & these Phase 28 patches are **MIT-licensed** (see `LICENSE`, keeping `packages/anim-core` Apache-2.0 and `TRADEMARKS.md` notices intact).
- AGPL experimental tooling (`out/animstudio-lab/`) is strictly excluded from this repository and is not redistributed here.

## Reproducing on a Fresh Clone
1. Clone `https://github.com/ekza-space/ekza-studio.git` at `b7e3e92` into `out/ekza-studio-lab`.
2. Apply `git apply ../../packages/ekza-studio-patches/phase28-studio-modifications.patch`.
3. Copy `packages/ekza-studio-patches/added-files/packages/*` into `out/ekza-studio-lab/packages/`.
4. Install workspace dependencies and run tests across `motion-analysis`, `rig`, `viewport`, and `curve-editor`.