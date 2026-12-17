# M14 · Isolated prop comparison

Woodplank's marked collection includes an actual hand-parented prop. The action runs from 0 to 44 at 30 fps. Blender reported no independent prop action, NLA strip, driver or constraint. Inspection of the 36 local mesh vertices verified a long +Z direction and transverse X span. The guard is symmetric. The sign about the long axis is ambiguous by 180°. We chose +X for Ekza's +Y transverse axis. A fixed bind conversion from the first evaluated frame is applied through Weapon_R. No independently keyed prop trajectory, target, impact or second actor is involved.

| Check | Result across 89 samples |
|---|---:|
| Maximum forearm orientation deviation | 0.000043° |
| Maximum relative wrist angle | 0.000115° |
| Maximum prop orientation deviation after calibration | 0.000167° |
| Maximum hand-socket separation | below 0.001 mm |
| Largest target grip distance from source prop centerline | 53.5 mm |
| Samples with guard or blade box intersections against skinned triangles | 0 |
| Landmark RMS / worst | 20.2 / 41.9 mm |
| Peak vertical fit | 28.7 mm |
| Per-foot contact differences below 10 mm threshold | 33 / 178 |

The near-zero wrist angle is present in the source. Independent wrist expressiveness remains untested. Forward extension dominates the previous S1 at 0.6 s. The authored performance instead changes the torso and prop silhouette together across 0.6–0.7 s. The new pose follows that change, with a visibly shorter prop and occasional foreshortening. The centerline discrepancy measures source agreement, distinct from socket stability. The intersection test uses proxy boxes and sampled geometry, with no guarantee between samples. Ground contact differs when the source legs dip below the plane. Keep M14 for review, with no production approval.
