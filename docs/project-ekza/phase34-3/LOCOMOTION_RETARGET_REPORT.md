# Walk and run · Source agreement

All clips use the same target rig and locked skin. Panel A uses the actual evaluated source geometry with neutral materials. B uses the prior Studio GLB. C uses the retargeted GLB. The source is in place. For comparison B's forward root translation is removed from the display only. The grid, orthographic camera, scale, view and elapsed clock match. The prior gait has a different cadence, so equal elapsed times do not guarantee identical stride phases. There is no time warping.

| Measurement | M03 walk | M04 run |
|---|---:|---:|
| Authored interval | 0–29 | 0–20 |
| Samples including both endpoints | 59 | 41 |
| One cycle | 0.967 s | 0.667 s |
| Landmark RMS / worst | 16.5 / 35.3 mm | 28.0 / 62.6 mm |
| Source lowest sole | −26.1 mm | −36.0 mm |
| Maximum absolute vertical fit | 34.3 mm | 61.3 mm |
| Highest lower sole | 13.9 mm | 281.8 mm |
| Largest individual sole-height discrepancy | 38.0 mm | 104.7 mm |
| Contact disagreements at 10 mm threshold | 12 / 118 | 0 / 82 |

Landmark RMS pools distances at the head, shoulders, elbows, hands, thighs, knees and feet with the distal pivot correction in the mapping. Sole height is the minimum Y of the respective source leg mesh versus skinned target sole vertices. These are different surfaces. Each side counts once per half-frame. The largest run difference occurs at 18.5 frames on the raised leg. Floor clearance alone would miss it. Body minima remained within 0.001 mm of the floor at the lowest samples.

The walk retains a stronger shoulder swing than L1. M04 shows much more lean, compression and flight than L2. The run's high airborne foot and the walk's contact mismatches need review. These in-place loops have no measured travel speed or world-space foot-lock guarantee. Start and end bone orientations match within 0.00004° for both. Velocity continuity and transitions into other actions are untested. Retain both as private candidates. Do not promote them automatically.
