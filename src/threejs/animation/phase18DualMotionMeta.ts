/**
 * Auto-generated Phase 18 Dual-Fighter Motion Metadata
 * Source tooling: isolated out/animstudio-lab (AGPL-3.0 kept strictly outside repo)
 */
export const PHASE18_FPS = 30 as const;
export const PHASE18_FRAMES = 150 as const;
export const PHASE18_BLADE_LEN = 1.12 as const;

export const PHASE18_ACTORS = {
  fighterA: {
    glbPath: 'assets/voxel-models/duel-fighter-a-phase18-duel.glb',
    startPos: [-1.2063, 0.0000, 0.0000] as readonly [number, number, number],
    startYaw: 1.570796,
    animStudioFootReport: {maxSlide: 0.0013, sink: 0.0000, floating: 0.0000},
  },
  fighterB: {
    glbPath: 'assets/voxel-models/duel-fighter-b-phase18-duel.glb',
    startPos: [1.2063, 0.0000, 0.0000] as readonly [number, number, number],
    startYaw: -1.570796,
    animStudioFootReport: {maxSlide: 0.0005, sink: 0.0000, floating: 0.0000},
  },
} as const;

export const PHASE18_BEATS = [
  {id: 'B1', startFrame: 0, endFrame: 35, label: '1 · Fighter A Accelerates & Attacks'},
  {id: 'B2', startFrame: 36, endFrame: 40, label: '2 · Fighter B Sidesteps & Parries'},
  {id: 'B3', startFrame: 41, endFrame: 56, label: '3 · Mutual Physical Recoil'},
  {id: 'B4', startFrame: 57, endFrame: 80, label: '4 · Fighter B Counterattacks · A Evades'},
  {id: 'B5', startFrame: 81, endFrame: 122, label: '5 · Fighter A Footing Shift & Final Attack'},
  {id: 'B6', startFrame: 123, endFrame: 149, label: '6 · Smooth Dual Recovery'},
] as const;

export const PHASE18_CONTACTS = [
  {id: 'P1', frame: 36, bladeDist: 0.0118, chestSep: 1.4738},
  {id: 'P2', frame: 108, bladeDist: 0.0266, chestSep: 1.087},
] as const;

export const PHASE18_EVADE_SAMPLE_FRAME = 69 as const;
export const PHASE18_MIN_CHEST_SEP = 0.9677 as const;
