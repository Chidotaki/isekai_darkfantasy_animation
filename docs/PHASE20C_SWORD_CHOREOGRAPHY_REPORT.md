# Phase 20C — Sword Choreography & Weapon Motion Correction Report

**Branch:** `feat/phase20c-sword-choreography` (branched from `feat/phase20b-combat-realism-polish` @ `de1234b`)  
**Scope:** Focused sword trajectory, forearm-to-blade wrist biomechanics, and grip/socket alignment correction over the Phase 20B dual-fighter combat sequence (`300` frames @ `30 FPS`, `10.00s`). Preserves Phase 20B lower-body footwork, root physics, body clearances, and zero PixelFX/camera cuts.

---

## 1. Root-Cause Findings from Phase 20B Forensic Audit

Inspection of `phase20b-vs-phase20a-ab-720p.mp4`, extracted frames at `2.9s` (`f=87`), `4.2s` (`f=126`), `6.5s` (`f=195`), and `duel-fighter-{a,b}-phase20b-v4.glb` established:

1. **Socket & Rest-Axis Integrity Verified:** On Rig V2 (`UpperArm_R -> Forearm_R -> Hand_R -> Weapon_R`), `Weapon_R` is a zero-offset leaf (`[0,0,0]`, identity quaternion `[0,0,0,1]`, zero animation tracks, `maxGripToHandDist = 0.0000m`), with the blade extending along `+Z`. In Phase 20B's placeholder mesh, the blade rested at `y = 0.015` with `guardZ = 0.16`, whereas Phase 20C centers the hilt grip inside the fist at `[0,0,0]` (`pommel z=-0.12`, `hilt z=-0.11..0.06`, `guard z=0.08`, bevel blade `z=0.10..bladeLengthM`).
2. **Behind-Shoulder & Backward Blades (`4.2s` Pivot, `6.5s` Close Transition, End Guard):** Phase 20B accumulated `61` backward-pointing blade frames on Fighter A and `38` on Fighter B (`bladeVsOpp < -0.20`), plus `42` (A) and `32` (B) tip-behind-torso frames (`tipBack < -0.25m`), driven by unguided arm swings in `combat_pivot_turn_180_v2b` / `end_guard_b` and multi-pass `enforceWeaponBodyClearance` shoulder rollbacks.
3. **Stiff Horizontal Pose Around `2.9s` (`E2` @ `f=86`):** Phase 20B's `aOnlyOverhead` override lifted Fighter A's arm straight forward/horizontal without a true wind-up or follow-through sweep.
4. **Collapsed Forearm-to-Blade Wrist Angles:** Retargeted arm poses caused forearm-to-blade angles to collapse down to `2.3°` (A) and `3.9°` (B), stretching straight along the sword or bending awkwardly (`[2.3°..136.8°]` A, `[3.9°..125.3°]` B).

---

## 2. Trajectory-First Correction & Analytic Two-Bone Arm Solver

Authoring pipeline (`out/animstudio-lab/build_phase20c_sword_choreography.mjs`, outside git under AGPL isolation) exported `public/assets/voxel-models/duel-fighter-{a,b}-phase20c-v5.glb` and telemetry `src/threejs/animation/phase20cChoreography.ts`:

- **6-Stage Combat-Basis Blade Waypoints:** `Guard -> Wind-Up -> Attack -> Contact/Evade -> Follow-Through -> Recovery` authored in each fighter's live opponent-facing combat basis (`right, up, fwd`), coordinated with `Spine` / `Chest` twist & pitch and opposing off-hand counter-balance (`UpperArm_L` / `Forearm_L`).
- **Distinct Strike Geometry:**
  - `E1` (`f=21..35`): Dash-in diagonal slash with follow-through clearing sidestepping B (`0.3780m` min swept distance).
  - `C1` (`f=39..51`): High-right wind-up into downward diagonal cleave (`dY = -0.34m`) vs roof parry.
  - `C2` (`f=52..71`): Low right counter-coil into sweeping low riposte vs low diagonal parry.
  - `E2` (`f=77..97`, `2.9s` review): Overhead horizontal sweep (`yawSweep = 96.1°`, tip arc `2.03m`, `headClr@86 = +0.240m`) passing cleanly over ducking B.
  - `Pivot` (`f=108..134`, `4.2s` review): Tight front-center crossed guards maintained across the `180°` side switch (`min bVsOpp A=0.98, B=0.94`).
  - `C3` (`f=145..165`): High chambered (`chamberTipY = 3.33m`) ballistic aerial cleave vs braced roof parry.
  - `C4` (`f=173..194`) & `6.5s` Close Transition (`f=190..204`): Low-to-high rising slash (`dY = +1.11m`) vs mid parry, flowing directly into forward-facing close guard and cross-slash wind-up (`min bVsOpp A=0.89, B=0.53`).
  - `C5` (`f=202..224`): Cross slash vs block.
  - `C6` (`f=244..268`) & End Guard (`f=280..299`): Linear forward thrust (`wrist [49.6°..69.0°]`) vs heavy diagonal cleave (`dY = -0.90m`), recovering to aligned forward stances (`min bVsOpp A=0.99, B=0.99`).
- **Analytic Two-Bone Arm Chain + Ergonomic Swivel Search:** Replaced twist-prone IK on arms with an exact Law-of-Cosines analytic solver aligned to Rig V2's `+X=hinge, -Y=bone` convention, parallel-transported elbow swivel, and contact-hand search constraining wrists cleanly inside `[48°..122°]` (`[35°..75°]` thrust) while keeping exact `0.0000m` mid-steel clashes.

---

## 3. Quantitative Before vs After Verification (`validate-phase20c-sword-choreography.mjs`)

| Metric | Phase 20B (`phase20b-v4`) | Phase 20C (`phase20c-v5`) | Limit / Target | Status |
| :--- | :--- | :--- | :--- | :--- |
| Grip-to-Hand Max Drift | `0.0000m` / `0.0000m` | `A=0.0000m`, `B=0.0000m` | `<= 0.001m` | PASS |
| Backward Blade Frames (`bVsOpp < -0.20`) | `A=61`, `B=38` | `A=0/300`, `B=0/300` | `0` | PASS |
| Tip Behind Torso (`< -0.25m`) | `A=42`, `B=32` | `A=0/300`, `B=0/300` | `0` | PASS |
| Swing/Guard Wrist Range (A) | `[2.3°..136.8°]` | `[53.9°..113.8°]` | `[48°..122°]` | PASS |
| Swing/Guard Wrist Range (B) | `[3.9°..125.3°]` | `[49.7°..113.9°]` | `[48°..122°]` | PASS |
| Act 6 Thrust Wrist Range (A) | — | `[49.6°..69.0°]` | `[35°..75°]` | PASS |
| Max Joint Quat Jump / Frame | `A<=55.51°`, `B<=55.51°` | `A=48.59°`, `B=55.51°` | `<= 60°/f` | PASS |
| `2.9s` E2 Horizontal Sweep (`f=77..90`) | Flat horizontal hold | `yaw=96.1°`, `arc=2.03m`, `headClr=+0.240m` | `yaw>=90°`, `arc>=1.5m`, `clr>=0.14m` | PASS |
| `4.2s` Pivot Guard (`f=114..134`) | Behind-shoulder blades | `min bVsOpp A=0.98`, `B=0.94` | `>= 0.15` | PASS |
| `6.5s` Close Transition (`f=190..204`) | Backward blades | `min bVsOpp A=0.89`, `B=0.53` | `>= 0.10` | PASS |
| End Guard (`f=280..299`) | Rearward twist (`B`) | `min bVsOpp A=0.99`, `B=0.99` | `>= 0.50` | PASS |
| Global 8x-Subframe Body Clips | `0` (`minClr +0.111m`) | `0` (`minClr +0.126m`) | `0` (`>= +0.03m`) | PASS |

### 8x-Subframe Contact & Evasion Summary
- `[E1] f=30`: `swept=0.3780m @ f=34.00` (`tA=0.74, tB=1.00`), `clr=0.8994m` — PASS
- `[C1] f=45`: `swept=0.0000m @ f=45.00` (`tA=0.62, tB=0.50`), `clr=0.1420m`, `wrist=(61.8°, 76.1°)` — PASS
- `[C2] f=63`: `swept=0.0000m @ f=63.00` (`tA=0.66, tB=0.69`), `clr=0.5437m`, `wrist=(55.1°, 58.8°)` — PASS
- `[E2] f=86`: `swept=0.8701m @ f=89.00` (`tA=0.71, tB=0.73`), `clr=0.2279m`, `wrist=(85.3°, 113.0°)` — PASS
- `[C3] f=156`: `swept=0.0000m @ f=156.00` (`tA=0.84, tB=0.80`), `clr=0.2420m`, `wrist=(53.9°, 60.7°)` — PASS
- `[C4] f=188`: `swept=0.0000m @ f=188.00` (`tA=0.67, tB=0.65`), `clr=0.1813m`, `wrist=(64.5°, 53.6°)` — PASS
- `[C5] f=212`: `swept=0.0000m @ f=212.00` (`tA=0.65, tB=0.65`), `clr=0.1260m`, `wrist=(84.3°, 74.7°)` — PASS
- `[C6] f=258`: `swept=0.0000m @ f=258.00` (`tA=0.63, tB=0.72`), `clr=0.2409m`, `wrist=(49.6°, 56.9°)` — PASS

---

## 4. Sequential Remotion Renders, `ffprobe` & Visual Inspection

All 5 preview and inspection videos were rendered sequentially with `--concurrency=1 --gl=angle --is-production=false` into `out/phase20c-sword-correction/`:

| Artifact | Composition | Resolution / FPS / Frames | Duration | Size (`ffprobe`) | Render Time |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `phase20c-trajectory-debug-720p.mp4` | `MinecraftCombat20CTrajectoryDebug720p` | `1280x720`, `30/1 fps`, `300f`, `h264` | `10.00s` | `2.23 MB` | `48.3s` |
| `phase20c-vs-phase20b-ab-720p.mp4` | `Phase20CVsPhase20BAB720p` | `1280x720`, `30/1 fps`, `300f`, `h264` | `10.00s` | `4.58 MB` | `46.3s` |
| `phase20c-contact-inspect-720p.mp4` | `MinecraftCombat20CContactInspect720p` | `1280x720`, `30/1 fps`, `240f`, `h264` | `8.00s` | `3.86 MB` | `40.6s` |
| `phase20c-fixed-1080p.mp4` | `MinecraftCombat20CFixed1080p` | `1920x1080`, `30/1 fps`, `300f`, `h264` | `10.00s` | `2.98 MB` | `57.1s` |
| `phase20c-halfspeed-720p.mp4` | `MinecraftCombat20CHalfSpeed720p` | `1280x720`, `30/1 fps`, `600f`, `h264` | `20.00s` | `3.32 MB` | `75.3s` |

### Visual Inspection Summary (`41` Extracted PNGs Reviewed Across Stage A & Stage B)
- **Stage A (`30` PNGs):** Verified `ab-f081,084,087,090` (`2.9s` E2 wide overhead sweep replacing the stiff horizontal pose), `ab-f115,126` (`4.2s` pivot forward guards replacing behind-shoulder blades), `ab-f192,195,200` (`6.5s` close guards & cross wind-up replacing backward-pointing weapons), `ab-f294` (clean end guards framed within viewport), `traj-f028..258` (phase-colored windup/attack/followthrough ribbons + clash markers), and slow-mo close-ups `insp-{29s,42s,65s}` confirming centered hilt seating and natural elbow/wrist posture.
- **Stage B (`11` 1080p PNGs `hd-fix-f{028,045,063,086,126,156,188,195,212,258,294}.png`):** Confirmed clean silhouette readability across all 6 acts, clear ground shadow & foot planting, exact blade-to-blade clashes, and zero sword-body interpenetration.

---

## 5. Regression & AGPL Isolation Verification

All repository gates ran after the final export and exited `0`:
- `npm run check` (`tsc --noEmit`) — PASS
- `npm run check:production` — PASS
- `npm run check:assets` — PASS
- `npm run check:threejs-motion` — PASS (`900` frames, max ankle error `5.43e-16 m`, min sole `0.0130 m`)
- `node scripts/validate-tengen-duel.mjs` — PASS
- `node scripts/validate-tengen-duel-v2.mjs` — PASS
- `node scripts/validate-phase18-dual-motion.mjs` — PASS
- `node scripts/validate-phase19-library.mjs` — PASS
- `node scripts/validate-phase20-advanced-combat.mjs` — PASS
- `node scripts/validate-phase20b-combat-polish.mjs` — PASS
- `node scripts/validate-phase20c-sword-choreography.mjs` — PASS
- AGPL isolation (`git ls-files | Select-String -Pattern "animstudio-lab|src/core/|mcp/server|rig\.js|ik\.js|rootmotion\.js"`) — `0` matches.
