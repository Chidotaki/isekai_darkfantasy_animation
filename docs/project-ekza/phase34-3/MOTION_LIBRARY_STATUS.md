# Phase 34.3 · Review checkpoint

[Draft PR 14](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/14) continues [Phase 34.2](https://github.com/Chidotaki/isekai_darkfantasy_animation/commit/48a524d8476ec384e72972cdb75d3b2f595b69fb). The shareable ZIP includes its exact implementation SHA in CHECKPOINT.txt.

| ID | Private candidate | Disposition |
|---|---|---|
| M03 | Woodplank walk vs L1 | Retain for contact review. |
| M04 | Woodplank run vs L2 | Review high flight and the 105 mm raised-foot difference. |
| M14 | Woodplank isolated performance vs S1 | Review prop proportions, fixed wrist and contact differences. |

All three are RETARGETED and PENDING_HUMAN_REVIEW. The [candidate catalog](../../../references/ekza-motion-candidates.json) contains reusable IDs and metadata. Production selection is disabled. M01–02, M05–13 and M15 are BLOCKED_BY_REFERENCE for this checkpoint. No matching marked, reviewed source has been qualified for those tasks. Unmarked actions and unrelated social or acrobatic assets have not been repurposed.

## Independent gates

| Gate | Evidence |
|---|---|
| A · Authenticity | [Marked collections, original keys and controls](MINECRAFT_MOTION_ASSET_INVENTORY.md) loaded. User ZIP has no independent publisher digest. |
| B · Fidelity | [Calibrated rotations](SOURCE_TO_EKZA_RIG_MAPPING.md) within 0.00005° at samples. RMS landmark distances 16.5 to 28.0 mm. |
| C · Deformation | Finite skinned body minima and visual inspection of side views. Existing Studio skin and bind lengths retained. No exhaustive self-intersection or volume test. |
| D · Attachment | [M14 orientation and socket](WRIST_AND_PROP_VALIDATION.md) verified. Source centerline differs. |
| E · Ground | [Vertical fit and residuals](LOCOMOTION_RETARGET_REPORT.md) measured. In-place clips only. |
| F · Timing | Native 30 fps with true half-frames. Loop endpoints align in orientation. Cross-clip transitions remain untested. |
| G · Playback | 189 samples verified after GLB reload. Maximum positional replay difference below 0.0005 mm. Six 1248×472 MP4s decoded at 30 fps. Normal/slow frame counts 58/116, 40/80 and 44/88. |
| H · Human acceptance | Pending for every candidate. No automatic promotion. |

[Reproduction](BLENDER_MOTION_EXTRACTION_REPORT.md) · [References](REFERENCE_SOURCE_REGISTRY.md) · [Rights](LICENSE_AND_PROVENANCE_REPORT.md) · [Security](THIRD_PARTY_ASSET_SECURITY_AUDIT.md)

Regression suite ran 43 tests across 11 files, all passing. Three archive preflight tests passed. No engine, skin, rig or earlier baseline changes. The comparisons have no shake, motion blur, trails or effects. Distribution of converted motion remains unresolved.
