# BPS V4 to Ekza Studio

The marked rigs have 184 bones each. The hierarchy includes Root, Flip, Pelvis, Hip, Torso, Head, limb chains, Arm IK, Leg IK and pole controls on both sides. The sampled dependency graph accounts for the controls, stretch, IK, rotation limits, copy transforms and other constraints. Separate control Euler curves never enter the Ekza rig.

| Source | Target | Calibration |
|---|---|---|
| Root and Pelvis head | Root, Hips translation | Preserve root and resolve pelvis relative to root. Apply a common vertical clearance offset. |
| Hip | Hips | World rest delta. |
| Pelvis and Torso | Spine | Midpoint spherical interpolation to bridge different trunk pivot spacing. |
| Torso and Head | Chest and Head | Rest deltas. Neck inherits Chest. |
| Top Arm, Bottom Arm, Hand | UpperArm, Forearm, Hand | Match sides R and L. Preserve hand rotation relative to forearm. |
| Top Leg, Bottom Leg, Fancy Feet | Thigh, Calf, Foot | Preserve evaluated lower segment and foot rotation. |
| Hand.R child mesh | Weapon_R under Hand_R | One rigid calibration at the first sample, checked against every source orientation. |

The proper rotation B maps Blender (x,y,z) to (x,z,−y). Right maps to negative X. The evaluated rest hip height yields 0.832 m per world unit for all three actions, mapping to 0.624 m. Source upper and lower leg lengths are about 0.312 m and 0.312 m. Upper and lower arms measure about 0.208 m and 0.312 m. Ekza places its distal pivots 0.078 m before those endpoints. The terminal hand and foot geometry remains Ekza's.

For each mapped bone compute B × evaluated world rotation × inverse rest world rotation × inverse B. Remove the target parent's world rotation to obtain a target local quaternion. Resolve antipodal signs against the previous key. The body stays at its original bind dimensions. Stretch and translation from source constraints are reflected in the landmark residuals. The one vertical fit matches the lowest evaluated source sole when airborne and clips negative source minima to floor level. It moves the entire rig, without altering limb rotations. See the [numerical results](LOCOMOTION_RETARGET_REPORT.md).
