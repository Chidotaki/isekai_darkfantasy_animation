# Rig research and deformation

## Evidence from external rigs

I checked the [Squared Media Pro Rig](https://github.com/Squared-Media/squared-media-rig-ui) and its [chain snapping operator](https://github.com/Squared-Media/squared-media-rig-ui/blob/2bd70fddeb7013c366a31560d40fab3368847f79/operators/OBJECT_OT_FK_to_IK_snapper.py). The latter offers distinct snapping modes and explicit pole controls. The published project distinguishes animator controls from deformation mechanisms. Our [previous Blender data inventory](../phase34-1/REFERENCES.md) documents actual stored mesh and modifier counts for Squared and Timy. Those counts cannot tell us which mechanisms a particular shot used.

[Timy](https://github.com/TimyAnimations/timy-minecraft-rig) documents selectable bend modes and limitations with layers. [Pickzz](https://pickzz.gumroad.com/l/gefvcg) describes spline controls, lattices, bend options, twist and FK/IK switching. The latter is a feature description only. The [Minevo3D implementation](https://github.com/DryanFTH/Minevo3D/blob/5fb4c02097718eced92a20601718d1d04d8ba802/src/character/rig.ts) exposes a configurable blend width and separate bend channels. I checked its source directly. The transferable choices are an uninterrupted skin, controls distinct from the deformation samples and pose-dependent compensation. No third-party rig, asset or script is incorporated.

For Ekza, a pure two-weight blend at mid-hinge retains cos(θ/2) of the section depth, just 50% at 120°. Increasing subdivisions alone samples the same contraction. Bendy bone splines can distribute curvature, but a generic smooth path makes the outline rounder. Dual quaternion blending would require different runtime evaluation or a bake and leaves the rectangular inner clearance problem. Morph corrections could address isolated collapse but need combination handling for other axes. These last alternatives are engineering assessments, without performance measurements. The selected design keeps ordinary glTF linear skinning, nearly rigid shafts and procedural section transforms.

## Root cause and measured changes

The full 4 px depth leaves only 3.5 − 2 tan(60°) ≈ 0.036 px of straight inner tangent in the 34.1 shape. Moving only the corner cannot restore that missing spacing. The studio profile relieves the inside at both ends of the bend above 72°, reaching a 22% radius inset at 120°. The 13 section joints per limb now include the endpoints. There are 22 height spans instead of 24, with UVs corrected for the nonuniform rows. Slight lateral expansion peaks at 7.5% in the center at 120°. The new profile retains the same 20 controls and 52 generated helpers. The inner sleeve shares chest influence, the thigh shares hip influence, and the boot begins following ankle rotation before the original cuff could hit the floor.

![120 degree elbow](evidence/elbow.png)

| Isolated angle | Bevel shortest edge | Studio shortest edge | Studio arm volume | Studio leg volume |
|---|---:|---:|---:|---:|
| 0° | 100% | 100% | 100% | 100% |
| 30° | 82.5% | 82.6% | 99.5% | 99.5% |
| 60° | 60.3% | 60.7% | 98.2% | 98.2% |
| 90° | 33.6% | 35.6% | 96.0% | 96.0% |
| 120° | 4.14% | 15.06% | 93.8% | 93.9% |

Results use Yuu, relative to each limb's neutral geometry. The other actor has the same normalized shape. [Raw values](evidence/surface.json) include each region. The shortest edge is a local minimum. Whole-limb signed triangle volume at 120° was 92.1% for the bevel arm and 92.0% for its leg. Maximum edge stretch at 120° remains substantial at 1.93×. The inner recess is visible at close range. Clothing texels can still distort. Volume includes overlapping material and cannot rule out self-intersection.

## Scope of the envelope

- Isolated elbow and knee flexion through 120° showed no reversal on lateral triangles. The 135° elbow and 143° knee probes still reverse triangles. Retain the 120° limit. The probes are failure demonstrations. The signed normal check only applies to single-axis tests.
- Wrist tests include pitch and roll ±28°, yaw ±55° and compound rotation. Ankle tests cover pitch ±28°, roll ±22° and compound rotation. These are sampled poses, without certification of arbitrary simultaneous extrema. The default rigid skin has no independent distal surface response.
- The stress set includes 130° shoulder elevation, axial and cross-body poses, 40° torso bend, 60° twist, combined and mirrored chains. A proximal triangle intersection test found shoulder contact on both models for all 33 poses. The largest minimum sampled sleeve vertex distance to trunk triangles dropped from 5.70 to 2.77 mm on Yuu. This distance is a sampling diagnostic, not an air gap measurement. Overlap is intentional at sockets. The 130° lift stretches individual sleeve edges up to 2.14×. Check [shoulder](evidence/shoulder.png) and [knee](evidence/knee.png) before adoption.
- Welded geometric edges have two incident triangles per closed region. Coincident body vertices stayed within 1 µm, overlay seams coincided in the tested poses. The torso uses the earlier continuous weight bands. The head and jacket keep their existing overlay geometry. No new clothing layers were synthesized. The system does not detect every inter-limb intersection or measure visibility through transparent texels.
- Static stress scenes carry a prop. Non-prop studies hide it and do not qualify as prop clearance tests. Failures with a visible prop on unrelated stress poses remain in the telemetry.
