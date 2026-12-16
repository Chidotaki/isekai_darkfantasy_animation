# Minecraft motion assets

## Woodplank · Free package

The primary file has 14 armatures and 21 actions. The eight assets are tagged on collections. None of the action datablocks themselves carry asset tags. The marked rigs use direct actions without NLA strips. Times below use the actual 30 fps scene and inclusive authored frames.

| Collection | Action | Frames | Curves | Keys |
|---|---|---:|---:|---:|
| Walk cycle 2 (L) | Walk cycle 2 (L).001 | 0–29 | 63 | 311 |
| Run cycle 1 (L) | Run cycle 1 (L) | 0–20 | 63 | 477 |
| Sword swing horizontal (L) | Sword swing horizontal (L).001 | 0–44 | 70 | 372 |
| Backflip (L) | Backflip (L) | 0–47 | 76 | 508 |
| Cheer/Yay (L) | Cheer.001 | 0–60 | 56 | 220 |
| Collapse on knees | Collapse on knees.001 | 0–75 | 70 | 323 |
| Fall on back | Fall on back | 0–55 | 48 | 192 |
| Waving (L) | Waving (L) | 0–60 | 70 | 554 |

The [registry](../../../references/minecraft-motion-registry.json) lists all 21 action ranges. Incidental actions such as Jump, Turn, Breathing idle and additional runs were excluded from transfer. Only the first three rows were sampled. M14 includes a mesh named sword reference.007 parented to Hand.R.

## Moo-Ack · Independent projects

All projects use 24 fps, a 153-bone Player.arma and a 12-bone auxiliary rig. These are source key extents, irrespective of the 1–250 scene playback range.

| Project | Player.armaAction | Other findings |
|---|---|---|
| walk_cycle_loop_animated_root.blend | 1–21, 321 keys | NLA strip 1–97, repeat 4. Active .001 spans 1–97 with 20 keys. |
| walk_cycle_root_static.blend | 1–94, 860 keys | Direct action. |
| run_cycle_loop_animated_root.blend | 1–21, 497 keys | File note mentions muted MAIN. No assumption about effective travel. |
| run_cycle_loop_static_root.blend | 1–21, 480 keys | This is the available filename for the requested static run. |

The 20-frame keyed run interval here lasts 0.833 s versus Woodplank's 0.667 s. Their differing timing is a reason to preserve each source clock. No tracks were blended across authors.
