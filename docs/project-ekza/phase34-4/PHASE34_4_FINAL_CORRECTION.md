# Phase 34.4 · Final walking correction

**M03 HUMAN_ACCEPTED** · **M04 PRESERVED** · **M14_cinematic HUMAN_ACCEPTED**

**Phase 34.4 isolated walking correction complete.** On 2026-12-18 the user approved the exact unarmed walk shown in `WALK_CLEAN.mp4`. The accepted GLB from the implementation below has SHA-256 `02ae40a658763416c7068f23ce0092f668d9e0e15eca9db8ab4b0e34fa44a00a`. The [motion lock](../../../scripts/project-ekza/phase34-4/motion-lock.json) records the evidence, previous revision and playback settings. Approval excludes future variants, carry overrides and transitions.

[Implementation b6df2a2f397671e18d57a16b9b09b35ae520e445](https://github.com/Chidotaki/isekai_darkfantasy_animation/commit/b6df2a2f397671e18d57a16b9b09b35ae520e445) · [Draft PR #14](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/14)

## What caused the pulse

The previous root followed each planted boot’s backward travel too closely. At handoffs it slowed sharply and then accelerated through midstance. The isolated rejected walk matched the existing composition’s steady root travel and hip height over two cycles within 0.001 mm. The original Woodplank root is stationary. I found no double translation, scale error, repeated frame, timing change or joint reset at the loop.

Four fixed-camera tests separated the effects. A, in place, retained an uneven hip dip. B reproduced the slowdown. C kept travel even but increased peak longitudinal contact slip to 18.44 mm per sample. D corrected the contact with local thigh rotation, exposing a sharper dip at the handoff. The final pass balanced the two authored leg performances, opened the loaded knee, adjusted heel arrival and toe roll, and relaxed the high elbow swing. Travel preserves cycle distance and 7% of the averaged step variation. Ground height follows deformed soles independently.

**Reference choice.** Woodplank Walk cycle 2 (L).001 retains its 29-frame cadence. Both Moo-Ack walks had a more upright stance. The static-root take carries travel below its stationary root. The animated-root transfer showed a 22.7° knee change in one 60 Hz interval and more fore-aft body sway. I retained Woodplank with the previous Moo-Ack stance calibration. No new source was acquired.

## Measured playback

Five cycles, 4.729 m in 4.833 s. Values below use 60 Hz playback. Contact means a deformed sole vertex below 10 mm, with longitudinal slip measured on the same material point across adjacent contact samples.

| Measurement | Rejected | Revised |
|---|---:|---:|
| Root speed, m/s | 0.353–1.446 | 0.938–1.004 |
| Peak absolute acceleration, m/s² | 8.76 | 0.57 |
| Peak absolute jerk, m/s³ | 230.1 | 13.9 |
| Consecutive half cycles, mm | 502 / 443 | 473 / 473 |
| Step duration, s | 0.467–0.500 | 0.483 |
| Right / left stride, m | 0.946 / 0.946 | 0.946 / 0.946 |
| Pelvis vertical span / peak speed | 28.1 mm / 0.442 m/s | 13.7 mm / 0.298 m/s |
| Knee / ankle local rotation | 20–82° / 7–25° | 15–79° / 7–25° |
| Mean / peak slip, mm per sample | 1.42 / 8.96 | 0.013 / 0.072 |

The 30 and 60 fps replays matched at common times. Peak revised slip at 30 fps was 0.141 mm per sample. Chest pitch remained 2.90–2.91°. The largest revised joint step across the seam was 4.08° at 60 Hz versus 6.91° elsewhere. The separate carry test retained shoulder positions, torso pitch, root and leg telemetry with no sampled prop intersections. Sixteen focused engine tests passed.

I reviewed rendered poses and decoded loop frames. Automated Chromium playback finished both delivery videos without dropped frames. The boot roll is still pronounced, and the arms retain a stylized swing. Starts, stops and transitions remain outside this isolated take. No full demo was regenerated.

## Motion lock and private review

The user approved only the exact `M14-clean.mp4` from revision `975344adae571257224a4c1983a7502eb99f7758`. The approved GLB SHA-256 is `c66899d1976424af27695435a4cb82f385967f0c6c9346fc00ac4aa280de23e5`. The lock records preview and motion hashes, provenance, calibrated Seamless Rig V2, timing and playback fingerprints. Separate versioned local copies protect `M14_cinematic` and `M14_original`. Experimental exports use a different directory. All 13 prior GLBs and videos, including M04 and the approved preview, were byte-identical after the work.

Local folder `D:\AnimationEngineProject\out\ekza-seamless-v2\out\phase34-4\final-walk\`

- `WALK_CLEAN.mp4` shows five unarmed cycles from a fixed side camera at 30 fps.
- `WALK_BEFORE_AFTER.mp4` aligns three cycles. The in-place Woodplank source is displayed on even travel above the rejected and revised unarmed walks.
- `WALK_ROOT_MOTION.png` plots baked root travel, speed, pelvis height and contact.
- `Ekza-34.4-final-walk-review.zip` contains these three files and this report. Private local review only. Redistribution rights remain unverified.

For read-only motion verification, run `node scripts/project-ekza/phase34-4/motion-lock.mjs`. The corrected composer removes baked Z only from working poses and integrates the original per-sample differences once. The five-cycle check compares root and pelvis travel against the locked GLB. The original review ZIP remains a historical snapshot.
