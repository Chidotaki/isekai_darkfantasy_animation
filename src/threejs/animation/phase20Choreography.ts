/**
 * Phase 20 Advanced Cinematic Combat Motion — Deterministic Timeline & Socket Telemetry
 * Auto-generated from isolated AnimStudio authoring (300 frames @ 30 FPS, Rig V2).
 */
export const PHASE20_FPS = 30 as const;
export const PHASE20_FRAMES = 300 as const;
export const PHASE20_DURATION = 10 as const;

export const PHASE20_ACTORS = {
  fighterA: {
    glbPath: 'assets/voxel-models/duel-fighter-a-phase20-v3.glb',
    startPos: [-2.565291, 0, 0] as readonly [number, number, number],
    startYaw: 1.570796,
    footSlideM: 0.0222,
    minSoleM: 0,
    maxHipsYM: 2.107,
    landingSquatDepthM: 0.355,
    turnLiftFootM: 0.3587,
    flightFrameWindow: [140,165] as readonly [number, number],
  },
  fighterB: {
    glbPath: 'assets/voxel-models/duel-fighter-b-phase20-v3.glb',
    startPos: [2.565291, 0, 0] as readonly [number, number, number],
    startYaw: -1.570796,
    footSlideM: 0.0361,
    minSoleM: 0,
  },
  sideSwitchCheck: {
    xA_f0: -2.665,
    xB_f0: 2.665,
    xA_f126: 0.688,
    xB_f126: -1.435,
  },
  minChestSep: 0.9372,
} as const;

export const PHASE20_STORYBOARD_ACTS = [
  {id: 'ACT1', title: '1 · Fast Engagement & Brake', startFrame: 0, endFrame: 36},
  {id: 'ACT2', title: '2 · Three-Beat Exchange', startFrame: 36, endFrame: 84},
  {id: 'ACT3', title: '3 · Low Duck & Position Switch', startFrame: 84, endFrame: 126},
  {id: 'ACT4', title: '4 · Aerial Jump Cleave & Landing', startFrame: 126, endFrame: 189},
  {id: 'ACT5', title: '5 · Rapid Counter Combination', startFrame: 189, endFrame: 252},
  {id: 'ACT6', title: '6 · Decisive Final Clash', startFrame: 252, endFrame: 299},
] as const;

export const PHASE20_INTERACTION_EVENTS = [
  {
    "id": "E1",
    "frame": 30,
    "type": "sidestep_evade",
    "label": "Act 1: Sidestep Under Dash Strike",
    "bladeDist": 2.5075,
    "chestSep": 2.946,
    "aBladeToBHead": 2.1692,
    "contactPoint": [
      -0.37,
      1.1,
      0.2
    ]
  },
  {
    "id": "C1",
    "frame": 45,
    "type": "parry",
    "label": "Act 2 Beat 1: High Diagonal vs Parry",
    "attacker": "A",
    "defender": "B",
    "attackDir": "high_diagonal",
    "contactPoint": [
      1.248,
      1.28,
      0.357
    ],
    "bladeDist": 0.0175,
    "chestSep": 1.7319,
    "aBladeToBHead": 0.4762
  },
  {
    "id": "C2",
    "frame": 63,
    "type": "parry",
    "label": "Act 2 Beat 2: Riposte vs Low Parry",
    "attacker": "B",
    "defender": "A",
    "attackDir": "mid_riposte",
    "contactPoint": [
      1.171,
      0.88,
      0.322
    ],
    "bladeDist": 0.0191,
    "chestSep": 2.0021,
    "aBladeToBHead": 0.4731
  },
  {
    "id": "E2",
    "frame": 86,
    "type": "duck_evade",
    "label": "Act 3: B Ducks Under Overhead Sweep",
    "attacker": "A",
    "defender": "B",
    "attackDir": "overhead_horizontal",
    "contactPoint": [
      1.364,
      1.54,
      0.705
    ],
    "bladeDist": 1.0718,
    "chestSep": 1.4406,
    "aBladeToBHead": 0.8115
  },
  {
    "id": "C3",
    "frame": 156,
    "type": "aerial_parry",
    "label": "Act 4: Aerial Cleave vs Braced High Guard",
    "attacker": "A",
    "defender": "B",
    "attackDir": "aerial_downward_cleave",
    "contactPoint": [
      -0.822,
      1.48,
      0.41
    ],
    "bladeDist": 0.0173,
    "chestSep": 1.7946,
    "aBladeToBHead": 0.2218
  },
  {
    "id": "C4",
    "frame": 188,
    "type": "parry",
    "label": "Act 5 Beat 1: Rising Slash vs Parry",
    "attacker": "A",
    "defender": "B",
    "attackDir": "rising_upward_cleave",
    "contactPoint": [
      -0.909,
      1.24,
      0.439
    ],
    "bladeDist": 0.006,
    "chestSep": 1.2874,
    "aBladeToBHead": 0.2028
  },
  {
    "id": "C5",
    "frame": 212,
    "type": "clash",
    "label": "Act 5 Beat 2: Cross Clash + Recoil",
    "attacker": "B",
    "defender": "A",
    "attackDir": "reverse_cross_slash",
    "contactPoint": [
      -1.004,
      1.12,
      0.329
    ],
    "bladeDist": 0.0094,
    "chestSep": 1.0752,
    "aBladeToBHead": 0.6744
  },
  {
    "id": "C6",
    "frame": 258,
    "type": "final_clash",
    "label": "Act 6: Decisive Final Clash",
    "attacker": "both",
    "defender": "both",
    "attackDir": "heavy_lunge_cross",
    "contactPoint": [
      -1.083,
      1.18,
      0.425
    ],
    "bladeDist": 0.0215,
    "chestSep": 1.512,
    "aBladeToBHead": 0.2782
  }
] as const;

export const PHASE20_TRANSITIONS_V2 = {
  fighterA: [
  {
    "from": "combat_dash_brake_pivot",
    "to": "sword_diagonal_cleave",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 33,
    "maxSeamQuatJumpDegPerFrame": 47.87,
    "maxRootVelDeltaMps": 2.09,
    "maxFootHeightDeltaM": 0.0975,
    "maxWeaponTipStepM": 0.678,
    "rationale": "combat_dash_brake_pivot -> sword_diagonal_cleave"
  },
  {
    "from": "sword_diagonal_cleave",
    "to": "defense_low_parry",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 55,
    "maxSeamQuatJumpDegPerFrame": 31.24,
    "maxRootVelDeltaMps": 1.74,
    "maxFootHeightDeltaM": 0.0664,
    "maxWeaponTipStepM": 0.378,
    "rationale": "sword_diagonal_cleave -> defense_low_parry"
  },
  {
    "from": "defense_low_parry",
    "to": "sword_horizontal_slash",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 72,
    "maxSeamQuatJumpDegPerFrame": 41.09,
    "maxRootVelDeltaMps": 1.65,
    "maxFootHeightDeltaM": 0.1801,
    "maxWeaponTipStepM": 1.273,
    "rationale": "defense_low_parry -> sword_horizontal_slash"
  },
  {
    "from": "sword_horizontal_slash",
    "to": "combat_pivot_turn_180",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 99,
    "maxSeamQuatJumpDegPerFrame": 20.45,
    "maxRootVelDeltaMps": 0.47,
    "maxFootHeightDeltaM": 0.0772,
    "maxWeaponTipStepM": 0.463,
    "rationale": "sword_horizontal_slash -> combat_pivot_turn_180"
  },
  {
    "from": "combat_pivot_turn_180",
    "to": "aerial_jump_cleave",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 127,
    "maxSeamQuatJumpDegPerFrame": 31.8,
    "maxRootVelDeltaMps": 1.22,
    "maxFootHeightDeltaM": 0.1611,
    "maxWeaponTipStepM": 0.85,
    "rationale": "combat_pivot_turn_180 -> aerial_jump_cleave"
  },
  {
    "from": "aerial_jump_cleave",
    "to": "sword_upward_slash",
    "blendFrames": 7,
    "blendSec": 0.233,
    "seamFrame": 177,
    "maxSeamQuatJumpDegPerFrame": 48.03,
    "maxRootVelDeltaMps": 1.88,
    "maxFootHeightDeltaM": 0.0593,
    "maxWeaponTipStepM": 1.056,
    "rationale": "aerial_jump_cleave -> sword_upward_slash"
  },
  {
    "from": "sword_upward_slash",
    "to": "sword_reverse_slash",
    "blendFrames": 7,
    "blendSec": 0.233,
    "seamFrame": 199,
    "maxSeamQuatJumpDegPerFrame": 52,
    "maxRootVelDeltaMps": 1.15,
    "maxFootHeightDeltaM": 0.0415,
    "maxWeaponTipStepM": 1.434,
    "rationale": "sword_upward_slash -> sword_reverse_slash"
  },
  {
    "from": "sword_reverse_slash",
    "to": "hit_recoil_recovery",
    "blendFrames": 7,
    "blendSec": 0.233,
    "seamFrame": 221,
    "maxSeamQuatJumpDegPerFrame": 39.48,
    "maxRootVelDeltaMps": 0.81,
    "maxFootHeightDeltaM": 0.0342,
    "maxWeaponTipStepM": 0.729,
    "rationale": "sword_reverse_slash -> hit_recoil_recovery"
  },
  {
    "from": "hit_recoil_recovery",
    "to": "sword_forward_thrust",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 237,
    "maxSeamQuatJumpDegPerFrame": 45.81,
    "maxRootVelDeltaMps": 1.96,
    "maxFootHeightDeltaM": 0.1174,
    "maxWeaponTipStepM": 0.552,
    "rationale": "hit_recoil_recovery -> sword_forward_thrust"
  },
  {
    "from": "sword_forward_thrust",
    "to": "hit_recoil_recovery_end",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 263,
    "maxSeamQuatJumpDegPerFrame": 36.38,
    "maxRootVelDeltaMps": 0.84,
    "maxFootHeightDeltaM": 0.0362,
    "maxWeaponTipStepM": 0.63,
    "rationale": "sword_forward_thrust -> hit_recoil_recovery_end"
  },
  {
    "from": "hit_recoil_recovery_end",
    "to": "end_guard_a",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 279,
    "maxSeamQuatJumpDegPerFrame": 14.23,
    "maxRootVelDeltaMps": 0.35,
    "maxFootHeightDeltaM": 0.0352,
    "maxWeaponTipStepM": 0.538,
    "rationale": "hit_recoil_recovery_end -> end_guard_a"
  }
],
  fighterB: [
  {
    "from": "combat_idle_open",
    "to": "combat_side_step",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 11,
    "maxSeamQuatJumpDegPerFrame": 30.74,
    "maxRootVelDeltaMps": 0.86,
    "maxFootHeightDeltaM": 0.1394,
    "maxWeaponTipStepM": 0.555,
    "rationale": "combat_idle_open -> combat_side_step"
  },
  {
    "from": "combat_side_step",
    "to": "defense_high_parry",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 32,
    "maxSeamQuatJumpDegPerFrame": 37.49,
    "maxRootVelDeltaMps": 0.58,
    "maxFootHeightDeltaM": 0.0369,
    "maxWeaponTipStepM": 0.987,
    "rationale": "combat_side_step -> defense_high_parry"
  },
  {
    "from": "defense_high_parry",
    "to": "parry_rip_counter",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 52,
    "maxSeamQuatJumpDegPerFrame": 26.6,
    "maxRootVelDeltaMps": 0.4,
    "maxFootHeightDeltaM": 0.0238,
    "maxWeaponTipStepM": 0.349,
    "rationale": "defense_high_parry -> parry_rip_counter"
  },
  {
    "from": "parry_rip_counter",
    "to": "dodge_duck_pass_step",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 74,
    "maxSeamQuatJumpDegPerFrame": 25.45,
    "maxRootVelDeltaMps": 1.17,
    "maxFootHeightDeltaM": 0.1291,
    "maxWeaponTipStepM": 0.222,
    "rationale": "parry_rip_counter -> dodge_duck_pass_step"
  },
  {
    "from": "dodge_duck_pass_step",
    "to": "defense_high_parry_air",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 116,
    "maxSeamQuatJumpDegPerFrame": 13.5,
    "maxRootVelDeltaMps": 0.82,
    "maxFootHeightDeltaM": 0.0375,
    "maxWeaponTipStepM": 0.433,
    "rationale": "dodge_duck_pass_step -> defense_high_parry_air"
  },
  {
    "from": "defense_high_parry_air",
    "to": "defense_high_parry_c4",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 166,
    "maxSeamQuatJumpDegPerFrame": 37.52,
    "maxRootVelDeltaMps": 0.59,
    "maxFootHeightDeltaM": 0.0077,
    "maxWeaponTipStepM": 0.751,
    "rationale": "defense_high_parry_air -> defense_high_parry_c4"
  },
  {
    "from": "defense_high_parry_c4",
    "to": "sword_two_hit_combo",
    "blendFrames": 8,
    "blendSec": 0.267,
    "seamFrame": 188,
    "maxSeamQuatJumpDegPerFrame": 42.86,
    "maxRootVelDeltaMps": 0.92,
    "maxFootHeightDeltaM": 0.0251,
    "maxWeaponTipStepM": 1.729,
    "rationale": "defense_high_parry_c4 -> sword_two_hit_combo"
  },
  {
    "from": "sword_two_hit_combo",
    "to": "hit_recoil_recovery",
    "blendFrames": 8,
    "blendSec": 0.267,
    "seamFrame": 215,
    "maxSeamQuatJumpDegPerFrame": 45.41,
    "maxRootVelDeltaMps": 0.78,
    "maxFootHeightDeltaM": 0.0322,
    "maxWeaponTipStepM": 1.549,
    "rationale": "sword_two_hit_combo -> hit_recoil_recovery"
  },
  {
    "from": "hit_recoil_recovery",
    "to": "sword_diagonal_cleave",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 232,
    "maxSeamQuatJumpDegPerFrame": 17.67,
    "maxRootVelDeltaMps": 0.22,
    "maxFootHeightDeltaM": 0.0791,
    "maxWeaponTipStepM": 0.415,
    "rationale": "hit_recoil_recovery -> sword_diagonal_cleave"
  },
  {
    "from": "sword_diagonal_cleave",
    "to": "hit_recoil_recovery_end",
    "blendFrames": 6,
    "blendSec": 0.2,
    "seamFrame": 259,
    "maxSeamQuatJumpDegPerFrame": 23.51,
    "maxRootVelDeltaMps": 0.89,
    "maxFootHeightDeltaM": 0.0537,
    "maxWeaponTipStepM": 0.656,
    "rationale": "sword_diagonal_cleave -> hit_recoil_recovery_end"
  },
  {
    "from": "hit_recoil_recovery_end",
    "to": "end_guard_b",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 277,
    "maxSeamQuatJumpDegPerFrame": 13.55,
    "maxRootVelDeltaMps": 0.32,
    "maxFootHeightDeltaM": 0.0319,
    "maxWeaponTipStepM": 0.481,
    "rationale": "hit_recoil_recovery_end -> end_guard_b"
  }
],
} as const;

export const PHASE20_FOOT_DUST_EVENTS = [{"frame":21,"pos":[-0.863,0.02,-0.115],"actor":"A"},{"frame":22,"pos":[2.408,0.02,0.463],"actor":"B"},{"frame":135,"pos":[0.479,0.02,-0.102],"actor":"A"},{"frame":164,"pos":[-1.459,0.02,0.792],"actor":"B"},{"frame":173,"pos":[-0.323,0.02,-0.068],"actor":"A"},{"frame":274,"pos":[-0.019,0.02,0.001],"actor":"A"},{"frame":274,"pos":[-2.126,0.02,0.801],"actor":"B"}] as const;

export type Phase20FrameSample = {
  readonly f: number;
  readonly hipsA: readonly [number, number, number];
  readonly hipsB: readonly [number, number, number];
  readonly gripA: readonly [number, number, number];
  readonly tipA: readonly [number, number, number];
  readonly tipSpeedA: number;
  readonly gripB: readonly [number, number, number];
  readonly tipB: readonly [number, number, number];
  readonly tipSpeedB: number;
  readonly isClash: boolean;
  readonly clashPos: readonly [number, number, number] | null;
};

export const PHASE20_TELEMETRY: readonly Phase20FrameSample[] = [{"f":0,"hipsA":[-2.608,0.533,-0.04],"hipsB":[2.609,0.532,0.04],"gripA":[-3.075,0.734,0.432],"tipA":[-2.402,1.111,1.244],"tipSpeedA":0,"gripB":[3.075,0.733,-0.431],"tipB":[2.536,1.033,-1.087],"tipSpeedB":0,"isClash":false,"clashPos":null},{"f":1,"hipsA":[-2.608,0.533,-0.04],"hipsB":[2.608,0.533,0.04],"gripA":[-3.074,0.735,0.433],"tipA":[-2.397,1.115,1.24],"tipSpeedA":0.21,"gripB":[3.074,0.735,-0.433],"tipB":[2.529,1.04,-1.081],"tipSpeedB":0.33,"isClash":false,"clashPos":null},{"f":2,"hipsA":[-2.608,0.531,-0.04],"hipsB":[2.608,0.534,0.04],"gripA":[-3.07,0.735,0.438],"tipA":[-2.379,1.119,1.231],"tipSpeedA":0.62,"gripB":[3.073,0.736,-0.433],"tipB":[2.524,1.045,-1.076],"tipSpeedB":0.28,"isClash":false,"clashPos":null},{"f":3,"hipsA":[-2.607,0.531,-0.039],"hipsB":[2.608,0.533,0.039],"gripA":[-3.037,0.746,0.475],"tipA":[-2.275,1.143,1.193],"tipSpeedA":3.39,"gripB":[3.073,0.736,-0.434],"tipB":[2.52,1.047,-1.072],"tipSpeedB":0.16,"isClash":false,"clashPos":null},{"f":4,"hipsA":[-2.597,0.53,-0.037],"hipsB":[2.608,0.535,0.038],"gripA":[-2.878,0.784,0.591],"tipA":[-1.916,1.192,0.992],"tipSpeedA":12.45,"gripB":[3.075,0.737,-0.434],"tipB":[2.519,1.049,-1.07],"tipSpeedB":0.11,"isClash":false,"clashPos":null},{"f":5,"hipsA":[-2.548,0.526,-0.035],"hipsB":[2.608,0.537,0.037],"gripA":[-2.381,0.829,0.671],"tipA":[-1.413,1.185,0.233],"tipSpeedA":27.31,"gripB":[3.077,0.739,-0.433],"tipB":[2.519,1.049,-1.068],"tipSpeedB":0.05,"isClash":false,"clashPos":null},{"f":6,"hipsA":[-2.402,0.513,-0.038],"hipsB":[2.608,0.539,0.035],"gripA":[-1.7,0.783,0.272],"tipA":[-1.726,1.093,-0.804],"tipSpeedA":32.62,"gripB":[3.08,0.74,-0.432],"tipB":[2.523,1.048,-1.069],"tipSpeedB":0.11,"isClash":false,"clashPos":null},{"f":7,"hipsA":[-2.131,0.481,-0.048],"hipsB":[2.608,0.544,0.033],"gripA":[-1.397,0.704,-0.195],"tipA":[-2.179,1.057,-0.915],"tipSpeedA":14.03,"gripB":[3.083,0.744,-0.431],"tipB":[2.528,1.046,-1.072],"tipSpeedB":0.18,"isClash":false,"clashPos":null},{"f":8,"hipsA":[-1.797,0.435,-0.064],"hipsB":[2.608,0.546,0.032],"gripA":[-0.99,0.635,-0.129],"tipA":[-1.478,0.788,-1.125],"tipSpeedA":23.39,"gripB":[3.087,0.745,-0.43],"tipB":[2.534,1.042,-1.075],"tipSpeedB":0.26,"isClash":false,"clashPos":null},{"f":9,"hipsA":[-1.498,0.382,-0.08],"hipsB":[2.608,0.546,0.03],"gripA":[-0.705,0.661,0.409],"tipA":[0.079,0.311,-0.31],"tipSpeedA":54.62,"gripB":[3.091,0.745,-0.429],"tipB":[2.542,1.035,-1.08],"tipSpeedB":0.32,"isClash":false,"clashPos":null},{"f":10,"hipsA":[-1.285,0.346,-0.092],"hipsB":[2.608,0.548,0.028],"gripA":[-0.99,0.892,0.69],"tipA":[-0.161,0.658,1.405],"tipSpeedA":53.01,"gripB":[3.095,0.746,-0.427],"tipB":[2.55,1.029,-1.085],"tipSpeedB":0.35,"isClash":false,"clashPos":null},{"f":11,"hipsA":[-1.151,0.336,-0.099],"hipsB":[2.608,0.55,0.025],"gripA":[-1.218,1.005,0.523],"tipA":[-1.171,1.081,1.639],"tipSpeedA":33.59,"gripB":[3.098,0.747,-0.427],"tipB":[2.558,1.024,-1.092],"tipSpeedB":0.35,"isClash":false,"clashPos":null},{"f":12,"hipsA":[-1.069,0.335,-0.103],"hipsB":[2.607,0.549,0.022],"gripA":[-1.247,1.014,0.387],"tipA":[-1.571,1.173,1.447],"tipSpeedA":13.6,"gripB":[3.097,0.745,-0.43],"tipB":[2.562,1.019,-1.1],"tipSpeedB":0.31,"isClash":false,"clashPos":null},{"f":13,"hipsA":[-1.014,0.335,-0.104],"hipsB":[2.604,0.547,0.018],"gripA":[-1.221,1.005,0.348],"tipA":[-1.636,1.167,1.376],"tipSpeedA":2.89,"gripB":[3.089,0.744,-0.439],"tipB":[2.553,1.024,-1.105],"tipSpeedB":0.35,"isClash":false,"clashPos":null},{"f":14,"hipsA":[-0.976,0.334,-0.106],"hipsB":[2.594,0.544,0.015],"gripA":[-1.19,0.995,0.352],"tipA":[-1.599,1.132,1.386],"tipSpeedA":1.56,"gripB":[3.064,0.745,-0.456],"tipB":[2.512,1.035,-1.105],"tipSpeedB":1.26,"isClash":false,"clashPos":null},{"f":15,"hipsA":[-0.948,0.332,-0.107],"hipsB":[2.577,0.556,0.022],"gripA":[-1.163,0.987,0.371],"tipA":[-1.534,1.088,1.423],"tipSpeedA":2.62,"gripB":[2.934,0.773,-0.532],"tipB":[2.263,1.066,-1.055],"tipSpeedB":7.68,"isClash":false,"clashPos":null},{"f":16,"hipsA":[-0.93,0.33,-0.108],"hipsB":[2.556,0.571,0.066],"gripA":[-1.142,0.983,0.396],"tipA":[-1.452,1.044,1.471],"tipSpeedA":3.13,"gripB":[2.702,0.829,-0.588],"tipB":[1.878,1.137,-0.782],"tipSpeedB":14.31,"isClash":false,"clashPos":null},{"f":17,"hipsA":[-0.919,0.332,-0.11],"hipsB":[2.536,0.572,0.136],"gripA":[-1.126,0.98,0.426],"tipA":[-1.35,0.992,1.523],"tipSpeedA":3.78,"gripB":[2.527,0.9,-0.551],"tipB":[1.703,1.246,-0.45],"tipSpeedB":11.73,"isClash":false,"clashPos":null},{"f":18,"hipsA":[-0.911,0.34,-0.111],"hipsB":[2.513,0.569,0.208],"gripA":[-1.108,0.971,0.472],"tipA":[-1.178,0.899,1.587],"tipSpeedA":6.18,"gripB":[2.455,0.946,-0.481],"tipB":[1.669,1.31,-0.235],"tipSpeedB":6.82,"isClash":false,"clashPos":null},{"f":19,"hipsA":[-0.903,0.365,-0.113],"hipsB":[2.489,0.568,0.277],"gripA":[-1.067,0.928,0.556],"tipA":[-0.806,0.703,1.622],"tipSpeedA":12.65,"gripB":[2.426,0.971,-0.416],"tipB":[1.658,1.332,-0.119],"tipSpeedB":3.56,"isClash":false,"clashPos":null},{"f":20,"hipsA":[-0.888,0.416,-0.114],"hipsB":[2.464,0.569,0.344],"gripA":[-0.918,0.816,0.669],"tipA":[-0.103,0.478,1.358],"tipSpeedA":23.52,"gripB":[2.403,0.988,-0.356],"tipB":[1.637,1.338,-0.04],"tipSpeedB":2.46,"isClash":false,"clashPos":null},{"f":21,"hipsA":[-0.863,0.451,-0.115],"hipsB":[2.437,0.569,0.406],"gripA":[-0.617,0.678,0.67],"tipA":[0.493,0.612,0.536],"tipSpeedA":30.71,"gripB":[2.378,1.001,-0.3],"tipB":[1.612,1.34,0.028],"tipSpeedB":2.16,"isClash":false,"clashPos":null},{"f":22,"hipsA":[-0.825,0.416,-0.115],"hipsB":[2.408,0.57,0.463],"gripA":[-0.309,0.591,0.488],"tipA":[0.374,1.013,-0.294],"tipSpeedA":27.9,"gripB":[2.353,1.011,-0.247],"tipB":[1.585,1.34,0.088],"tipSpeedB":1.97,"isClash":false,"clashPos":null},{"f":23,"hipsA":[-0.778,0.33,-0.115],"hipsB":[2.38,0.569,0.515],"gripA":[-0.141,0.56,0.251],"tipA":[-0.112,1.222,-0.653],"tipSpeedA":19.17,"gripB":[2.33,1.016,-0.198],"tipB":[1.559,1.339,0.138],"tipSpeedB":1.68,"isClash":false,"clashPos":null},{"f":24,"hipsA":[-0.724,0.27,-0.115],"hipsB":[2.35,0.568,0.562],"gripA":[-0.092,0.586,0.105],"tipA":[-0.455,1.225,-0.74],"tipSpeedA":10.61,"gripB":[2.323,1.008,-0.152],"tipB":[1.542,1.33,0.158],"tipSpeedB":0.85,"isClash":false,"clashPos":null},{"f":25,"hipsA":[-0.658,0.185,-0.115],"hipsB":[2.321,0.564,0.606],"gripA":[-0.083,0.588,0.081],"tipA":[-0.575,1.101,-0.785],"tipSpeedA":5.35,"gripB":[2.363,0.969,-0.103],"tipB":[1.553,1.302,0.107],"tipSpeedB":1.78,"isClash":false,"clashPos":null},{"f":26,"hipsA":[-0.575,0.091,-0.115],"hipsB":[2.292,0.557,0.643],"gripA":[-0.08,0.563,0.117],"tipA":[-0.57,0.955,-0.811],"tipSpeedA":4.47,"gripB":[2.457,0.897,-0.037],"tipB":[1.628,1.248,-0.033],"tipSpeedB":5.04,"isClash":false,"clashPos":null},{"f":27,"hipsA":[-0.486,0.006,-0.115],"hipsB":[2.264,0.548,0.665],"gripA":[-0.066,0.518,0.156],"tipA":[-0.552,0.846,-0.798],"tipSpeedA":3.33,"gripB":[2.565,0.82,0.053],"tipB":[1.781,1.175,-0.211],"tipSpeedB":7.36,"isClash":false,"clashPos":null},{"f":28,"hipsA":[-0.406,-0.05,-0.116],"hipsB":[2.236,0.541,0.674],"gripA":[-0.018,0.476,0.164],"tipA":[-0.573,0.772,-0.762],"tipSpeedA":2.55,"gripB":[2.636,0.769,0.137],"tipB":[1.955,1.108,-0.345],"tipSpeedB":6.91,"isClash":false,"clashPos":null},{"f":29,"hipsA":[-0.345,-0.075,-0.116],"hipsB":[2.21,0.54,0.676],"gripA":[0.067,0.446,0.127],"tipA":[-0.637,0.728,-0.698],"tipSpeedA":3.03,"gripB":[2.658,0.749,0.185],"tipB":[2.061,1.07,-0.406],"tipSpeedB":3.82,"isClash":false,"clashPos":null},{"f":30,"hipsA":[-0.301,-0.067,-0.116],"hipsB":[2.185,0.538,0.676],"gripA":[0.168,0.431,0.049],"tipA":[-0.712,0.741,-0.57],"tipSpeedA":4.47,"gripB":[2.651,0.741,0.203],"tipB":[2.087,1.052,-0.425],"tipSpeedB":1.1,"isClash":false,"clashPos":null},{"f":31,"hipsA":[-0.266,-0.021,-0.114],"hipsB":[2.163,0.542,0.675],"gripA":[0.26,0.432,-0.045],"tipA":[-0.738,0.824,-0.37],"tipSpeedA":6.54,"gripB":[2.635,0.743,0.207],"tipB":[2.078,1.049,-0.43],"tipSpeedB":0.31,"isClash":false,"clashPos":null},{"f":32,"hipsA":[-0.231,0.054,-0.112],"hipsB":[2.142,0.542,0.673],"gripA":[0.333,0.45,-0.126],"tipA":[-0.675,0.939,-0.147],"tipSpeedA":7.76,"gripB":[2.617,0.742,0.209],"tipB":[2.063,1.044,-0.433],"tipSpeedB":0.5,"isClash":false,"clashPos":null},{"f":33,"hipsA":[-0.19,0.151,-0.109],"hipsB":[2.122,0.544,0.672],"gripA":[0.408,0.491,-0.156],"tipA":[-0.539,1.075,-0.023],"tipSpeedA":6.86,"gripB":[2.598,0.744,0.208],"tipB":[2.046,1.043,-0.437],"tipSpeedB":0.51,"isClash":false,"clashPos":null},{"f":34,"hipsA":[-0.138,0.308,-0.108],"hipsB":[2.104,0.542,0.669],"gripA":[0.518,0.605,-0.045],"tipA":[-0.31,1.326,-0.265],"tipSpeedA":12.51,"gripB":[2.578,0.741,0.204],"tipB":[2.025,1.041,-0.439],"tipSpeedB":0.65,"isClash":false,"clashPos":null},{"f":35,"hipsA":[-0.097,0.472,-0.108],"hipsB":[2.095,0.542,0.665],"gripA":[0.541,0.798,0.148],"tipA":[0.012,1.474,-0.572],"tipSpeedA":14.07,"gripB":[2.515,0.742,0.16],"tipB":[1.894,1.078,-0.397],"tipSpeedB":4.26,"isClash":false,"clashPos":null},{"f":36,"hipsA":[-0.083,0.579,-0.109],"hipsB":[2.098,0.531,0.657],"gripA":[0.469,0.951,0.231],"tipA":[0.161,1.564,-0.655],"tipSpeedA":5.8,"gripB":[2.235,0.761,0.001],"tipB":[1.453,1.193,-0.111],"tipSpeedB":16.14,"isClash":false,"clashPos":null},{"f":37,"hipsA":[-0.09,0.616,-0.109],"hipsB":[2.111,0.502,0.647],"gripA":[0.439,0.987,0.217],"tipA":[0.16,1.57,-0.697],"tipSpeedA":1.28,"gripB":[1.63,0.795,0.089],"tipB":[1.222,1.336,0.68],"tipSpeedB":25.09,"isClash":false,"clashPos":null},{"f":38,"hipsA":[-0.103,0.611,-0.109],"hipsB":[2.12,0.476,0.642],"gripA":[0.477,0.976,0.176],"tipA":[0.108,1.486,-0.75],"tipSpeedA":3.36,"gripB":[1.379,0.844,0.432],"tipB":[1.533,1.481,1.049],"tipSpeedB":15.12,"isClash":false,"clashPos":null},{"f":39,"hipsA":[-0.109,0.593,-0.109],"hipsB":[2.122,0.465,0.641],"gripA":[0.546,0.957,0.14],"tipA":[0.181,1.422,-0.812],"tipSpeedA":3.46,"gripB":[1.372,0.868,0.466],"tipB":[1.562,1.57,0.996],"tipSpeedB":3.25,"isClash":false,"clashPos":null},{"f":40,"hipsA":[-0.106,0.573,-0.109],"hipsB":[2.122,0.457,0.641],"gripA":[0.624,0.953,0.125],"tipA":[0.502,1.429,-0.881],"tipSpeedA":9.86,"gripB":[1.381,0.878,0.454],"tipB":[1.465,1.657,0.896],"tipSpeedB":4.91,"isClash":false,"clashPos":null},{"f":41,"hipsA":[-0.089,0.552,-0.109],"hipsB":[2.122,0.452,0.641],"gripA":[0.69,0.972,0.135],"tipA":[1.009,1.477,-0.812],"tipSpeedA":15.42,"gripB":[1.402,0.892,0.432],"tipB":[1.338,1.726,0.765],"tipSpeedB":5.85,"isClash":false,"clashPos":null},{"f":42,"hipsA":[-0.031,0.532,-0.109],"hipsB":[2.122,0.45,0.641],"gripA":[0.76,1.009,0.192],"tipA":[1.567,1.478,-0.427],"tipSpeedA":20.35,"gripB":[1.432,0.905,0.403],"tipB":[1.204,1.749,0.615],"tipSpeedB":6.08,"isClash":false,"clashPos":null},{"f":43,"hipsA":[0.106,0.518,-0.109],"hipsB":[2.122,0.45,0.641],"gripA":[0.867,1.067,0.306],"tipA":[1.91,1.46,0.196],"tipSpeedA":21.34,"gripB":[1.462,0.909,0.378],"tipB":[1.085,1.721,0.474],"tipSpeedB":5.61,"isClash":true,"clashPos":[1.248,1.28,0.357]},{"f":44,"hipsA":[0.277,0.507,-0.109],"hipsB":[2.122,0.451,0.641],"gripA":[0.908,1.12,0.332],"tipA":[1.933,1.55,0.471],"tipSpeedA":8.72,"gripB":[1.485,0.909,0.361],"tipB":[1.009,1.673,0.371],"tipSpeedB":4.09,"isClash":true,"clashPos":[1.248,1.28,0.357]},{"f":45,"hipsA":[0.396,0.499,-0.109],"hipsB":[2.122,0.452,0.641],"gripA":[0.908,1.14,0.313],"tipA":[1.917,1.602,0.462],"tipSpeedA":1.66,"gripB":[1.493,0.909,0.356],"tipB":[0.984,1.651,0.333],"tipSpeedB":1.52,"isClash":true,"clashPos":[1.248,1.28,0.357]},{"f":46,"hipsA":[0.436,0.494,-0.109],"hipsB":[2.121,0.455,0.642],"gripA":[0.874,1.157,0.361],"tipA":[1.863,1.632,0.583],"tipSpeedA":4.07,"gripB":[1.52,0.96,0.327],"tipB":[1.097,1.755,0.335],"tipSpeedB":4.61,"isClash":true,"clashPos":[1.248,1.28,0.357]},{"f":47,"hipsA":[0.438,0.495,-0.109],"hipsB":[2.121,0.458,0.642],"gripA":[0.825,1.135,0.478],"tipA":[1.802,1.548,0.837],"tipSpeedA":8.22,"gripB":[1.529,0.997,0.31],"tipB":[1.237,1.84,0.426],"tipSpeedB":5.63,"isClash":true,"clashPos":[1.248,1.28,0.357]},{"f":48,"hipsA":[0.431,0.501,-0.109],"hipsB":[2.12,0.463,0.642],"gripA":[0.716,1.047,0.61],"tipA":[1.684,1.271,1.127],"tipSpeedA":12.55,"gripB":[1.517,1.007,0.301],"tipB":[1.367,1.851,0.572],"tipSpeedB":5.88,"isClash":false,"clashPos":null},{"f":49,"hipsA":[0.419,0.51,-0.109],"hipsB":[2.119,0.468,0.643],"gripA":[0.552,0.925,0.665],"tipA":[1.48,0.838,1.286],"tipSpeedA":15.11,"gripB":[1.489,0.98,0.288],"tipB":[1.455,1.777,0.705],"tipSpeedB":5.27,"isClash":false,"clashPos":null},{"f":50,"hipsA":[0.405,0.522,-0.109],"hipsB":[2.118,0.478,0.643],"gripA":[0.401,0.85,0.634],"tipA":[1.243,0.466,1.264],"tipSpeedA":13.25,"gripB":[1.465,0.904,0.258],"tipB":[1.464,1.653,0.757],"tipSpeedB":4.03,"isClash":false,"clashPos":null},{"f":51,"hipsA":[0.388,0.536,-0.109],"hipsB":[2.115,0.494,0.645],"gripA":[0.323,0.838,0.586],"tipA":[1.089,0.276,1.179],"tipSpeedA":7.78,"gripB":[1.488,0.784,0.219],"tipB":[1.392,1.526,0.718],"tipSpeedB":4.54,"isClash":false,"clashPos":null},{"f":52,"hipsA":[0.371,0.548,-0.109],"hipsB":[2.11,0.521,0.647],"gripA":[0.291,0.852,0.563],"tipA":[1.054,0.272,1.143],"tipSpeedA":1.5,"gripB":[1.593,0.744,0.161],"tipB":[1.334,1.481,0.607],"tipSpeedB":3.99,"isClash":false,"clashPos":null},{"f":53,"hipsA":[0.354,0.563,-0.109],"hipsB":[2.109,0.56,0.651],"gripA":[0.3,0.86,0.557],"tipA":[1.122,0.315,1.088],"tipSpeedA":2.92,"gripB":[1.743,0.76,0.116],"tipB":[1.25,1.437,0.445],"tipSpeedB":5.62,"isClash":false,"clashPos":null},{"f":54,"hipsA":[0.337,0.581,-0.109],"hipsB":[2.121,0.598,0.654],"gripA":[0.311,0.87,0.552],"tipA":[1.209,0.382,1.01],"tipSpeedA":4.05,"gripB":[1.947,0.813,0.061],"tipB":[1.205,1.301,0.211],"tipSpeedB":8.25,"isClash":false,"clashPos":null},{"f":55,"hipsA":[0.319,0.598,-0.109],"hipsB":[2.143,0.613,0.656],"gripA":[0.306,0.875,0.548],"tipA":[1.288,0.505,0.941],"tipSpeedA":4.84,"gripB":[2.142,0.872,0.024],"tipB":[1.287,1.151,-0.01],"tipSpeedB":8.36,"isClash":false,"clashPos":null},{"f":56,"hipsA":[0.298,0.591,-0.111],"hipsB":[2.163,0.618,0.657],"gripA":[0.271,0.858,0.544],"tipA":[1.316,0.699,0.915],"tipSpeedA":5.94,"gripB":[2.264,0.929,0.012],"tipB":[1.388,1.073,-0.14],"tipSpeedB":5.48,"isClash":false,"clashPos":null},{"f":57,"hipsA":[0.271,0.529,-0.114],"hipsB":[2.171,0.618,0.657],"gripA":[0.324,0.788,0.53],"tipA":[1.411,0.776,0.799],"tipSpeedA":5.06,"gripB":[2.286,0.946,0.006],"tipB":[1.408,1.035,-0.169],"tipSpeedB":1.55,"isClash":false,"clashPos":null},{"f":58,"hipsA":[0.241,0.427,-0.121],"hipsB":[2.167,0.617,0.657],"gripA":[0.507,0.709,0.456],"tipA":[1.625,0.676,0.505],"tipSpeedA":11.33,"gripB":[2.22,0.912,0.007],"tipB":[1.335,0.99,-0.137],"tipSpeedB":2.73,"isClash":false,"clashPos":null},{"f":59,"hipsA":[0.219,0.341,-0.127],"hipsB":[2.158,0.614,0.657],"gripA":[0.644,0.699,0.358],"tipA":[1.76,0.63,0.29],"tipSpeedA":7.74,"gripB":[2.095,0.866,0.038],"tipB":[1.205,0.941,-0.07],"tipSpeedB":4.64,"isClash":false,"clashPos":null},{"f":60,"hipsA":[0.211,0.31,-0.128],"hipsB":[2.149,0.603,0.657],"gripA":[0.673,0.757,0.323],"tipA":[1.792,0.706,0.308],"tipSpeedA":2.52,"gripB":[1.941,0.847,0.114],"tipB":[1.047,0.916,0.044],"tipSpeedB":5.88,"isClash":false,"clashPos":null},{"f":61,"hipsA":[0.209,0.306,-0.125],"hipsB":[2.146,0.582,0.657],"gripA":[0.659,0.816,0.31],"tipA":[1.776,0.797,0.391],"tipSpeedA":3.73,"gripB":[1.805,0.863,0.213],"tipB":[0.908,0.925,0.183],"tipSpeedB":5.92,"isClash":true,"clashPos":[1.171,0.88,0.322]},{"f":62,"hipsA":[0.206,0.301,-0.12],"hipsB":[2.148,0.546,0.657],"gripA":[0.649,0.858,0.295],"tipA":[1.764,0.867,0.407],"tipSpeedA":2.17,"gripB":[1.713,0.874,0.292],"tipB":[0.815,0.927,0.277],"tipSpeedB":3.97,"isClash":true,"clashPos":[1.171,0.88,0.322]},{"f":63,"hipsA":[0.204,0.296,-0.115],"hipsB":[2.143,0.506,0.657],"gripA":[0.648,0.878,0.286],"tipA":[1.763,0.899,0.389],"tipSpeedA":1.1,"gripB":[1.659,0.861,0.32],"tipB":[0.761,0.911,0.299],"tipSpeedB":1.81,"isClash":true,"clashPos":[1.171,0.88,0.322]},{"f":64,"hipsA":[0.202,0.292,-0.111],"hipsB":[2.12,0.482,0.657],"gripA":[0.606,0.896,0.311],"tipA":[1.705,0.955,0.518],"tipSpeedA":4.56,"gripB":[1.686,0.877,0.279],"tipB":[0.792,0.971,0.238],"tipSpeedB":2.73,"isClash":true,"clashPos":[1.171,0.88,0.322]},{"f":65,"hipsA":[0.2,0.294,-0.108],"hipsB":[2.069,0.472,0.657],"gripA":[0.557,0.854,0.366],"tipA":[1.611,0.915,0.739],"tipSpeedA":7.31,"gripB":[1.723,0.863,0.212],"tipB":[0.832,0.989,0.206],"tipSpeedB":1.65,"isClash":true,"clashPos":[1.171,0.88,0.322]},{"f":66,"hipsA":[0.199,0.305,-0.103],"hipsB":[1.99,0.47,0.657],"gripA":[0.472,0.768,0.439],"tipA":[1.443,0.83,0.994],"tipSpeedA":9.51,"gripB":[1.786,0.805,0.132],"tipB":[0.895,0.917,0.186],"tipSpeedB":2.93,"isClash":false,"clashPos":null},{"f":67,"hipsA":[0.196,0.324,-0.095],"hipsB":[1.91,0.453,0.657],"gripA":[0.333,0.682,0.497],"tipA":[1.199,0.779,1.202],"tipSpeedA":9.74,"gripB":[1.899,0.73,0.043],"tipB":[1.001,0.705,0.081],"tipSpeedB":7.77,"isClash":false,"clashPos":null},{"f":68,"hipsA":[0.193,0.344,-0.086],"hipsB":[1.867,0.436,0.657],"gripA":[0.197,0.628,0.529],"tipA":[0.982,0.796,1.31],"tipSpeedA":7.27,"gripB":[2.015,0.751,-0.014],"tipB":[1.151,0.536,-0.141],"tipSpeedB":9.51,"isClash":false,"clashPos":null},{"f":69,"hipsA":[0.191,0.357,-0.081],"hipsB":[1.875,0.436,0.657],"gripA":[0.122,0.605,0.54],"tipA":[0.892,0.811,1.327],"tipSpeedA":2.8,"gripB":[2.03,0.793,-0.049],"tipB":[1.199,0.523,-0.266],"tipSpeedB":4.05,"isClash":false,"clashPos":null},{"f":70,"hipsA":[0.192,0.366,-0.081],"hipsB":[1.919,0.442,0.657],"gripA":[0.074,0.617,0.543],"tipA":[0.815,0.866,1.345],"tipSpeedA":2.87,"gripB":[1.996,0.794,-0.05],"tipB":[1.151,0.56,-0.254],"tipSpeedB":1.87,"isClash":false,"clashPos":null},{"f":71,"hipsA":[0.195,0.382,-0.083],"hipsB":[1.966,0.452,0.657],"gripA":[0.04,0.632,0.544],"tipA":[0.776,0.902,1.343],"tipSpeedA":1.58,"gripB":[1.947,0.799,-0.022],"tipB":[1.077,0.615,-0.158],"tipSpeedB":3.99,"isClash":false,"clashPos":null},{"f":72,"hipsA":[0.199,0.408,-0.088],"hipsB":[1.987,0.467,0.657],"gripA":[-0.01,0.656,0.537],"tipA":[0.723,0.952,1.33],"tipSpeedA":2.25,"gripB":[1.938,0.821,-0.007],"tipB":[1.05,0.695,-0.081],"tipSpeedB":3.43,"isClash":false,"clashPos":null},{"f":73,"hipsA":[0.204,0.451,-0.094],"hipsB":[1.976,0.481,0.657],"gripA":[-0.032,0.7,0.521],"tipA":[0.756,1.034,1.243],"tipSpeedA":3.71,"gripB":[1.965,0.845,-0.012],"tipB":[1.068,0.774,-0.048],"tipSpeedB":2.61,"isClash":false,"clashPos":null},{"f":74,"hipsA":[0.206,0.515,-0.101],"hipsB":[1.951,0.496,0.657],"gripA":[0.077,0.784,0.515],"tipA":[1.053,1.18,0.895],"tipSpeedA":14.42,"gripB":[2.011,0.869,-0.018],"tipB":[1.112,0.841,-0.052],"tipSpeedB":2.43,"isClash":false,"clashPos":null},{"f":75,"hipsA":[0.199,0.573,-0.106],"hipsB":[1.932,0.519,0.657],"gripA":[0.366,0.891,0.442],"tipA":[1.287,1.327,-0.023],"tipSpeedA":28.75,"gripB":[2.073,0.887,-0.012],"tipB":[1.179,0.918,-0.103],"tipSpeedB":3.41,"isClash":false,"clashPos":null},{"f":76,"hipsA":[0.194,0.605,-0.109],"hipsB":[1.919,0.541,0.662],"gripA":[0.63,1.012,0.195],"tipA":[0.703,1.302,-0.884],"tipSpeedA":31.21,"gripB":[2.158,0.884,0.018],"tipB":[1.29,0.993,-0.193],"tipSpeedB":4.83,"isClash":false,"clashPos":null},{"f":77,"hipsA":[0.229,0.597,-0.109],"hipsB":[1.9,0.531,0.675],"gripA":[0.706,1.079,0.085],"tipA":[0.398,1.111,-0.992],"tipSpeedA":11.28,"gripB":[2.247,0.852,0.085],"tipB":[1.427,0.993,-0.257],"tipSpeedB":4.54,"isClash":false,"clashPos":null},{"f":78,"hipsA":[0.316,0.57,-0.109],"hipsB":[1.868,0.483,0.704],"gripA":[0.755,1.079,0.409],"tipA":[1.5,0.871,-0.401],"tipSpeedA":38.19,"gripB":[2.31,0.811,0.183],"tipB":[1.52,0.896,-0.241],"tipSpeedB":4.07,"isClash":false,"clashPos":null},{"f":79,"hipsA":[0.389,0.546,-0.109],"hipsB":[1.825,0.413,0.743],"gripA":[0.665,1.125,0.631],"tipA":[1.769,0.961,0.535],"tipSpeedA":29.35,"gripB":[2.33,0.787,0.285],"tipB":[1.543,0.742,-0.15],"tipSpeedB":5.39,"isClash":false,"clashPos":null},{"f":80,"hipsA":[0.414,0.531,-0.109],"hipsB":[1.785,0.355,0.781],"gripA":[0.668,1.156,0.706],"tipA":[1.663,1.081,1.215],"tipSpeedA":20.96,"gripB":[2.303,0.783,0.346],"tipB":[1.507,0.601,-0.033],"tipSpeedB":5.62,"isClash":false,"clashPos":null},{"f":81,"hipsA":[0.424,0.519,-0.109],"hipsB":[1.751,0.311,0.812],"gripA":[0.704,1.192,0.684],"tipA":[1.614,1.153,1.337],"tipSpeedA":4.5,"gripB":[2.26,0.781,0.378],"tipB":[1.466,0.495,0.067],"tipSpeedB":4.54,"isClash":false,"clashPos":null},{"f":82,"hipsA":[0.431,0.506,-0.109],"hipsB":[1.723,0.274,0.839],"gripA":[0.756,1.24,0.645],"tipA":[1.648,1.244,1.321],"tipSpeedA":2.94,"gripB":[2.221,0.77,0.403],"tipB":[1.438,0.412,0.141],"tipSpeedB":3.43,"isClash":false,"clashPos":null},{"f":83,"hipsA":[0.435,0.497,-0.109],"hipsB":[1.701,0.245,0.859],"gripA":[0.788,1.295,0.574],"tipA":[1.712,1.394,1.199],"tipSpeedA":6.12,"gripB":[2.192,0.756,0.421],"tipB":[1.421,0.355,0.188],"tipSpeedB":2.29,"isClash":false,"clashPos":null},{"f":84,"hipsA":[0.438,0.497,-0.109],"hipsB":[1.687,0.229,0.872],"gripA":[0.799,1.346,0.499],"tipA":[1.755,1.533,1.052],"tipSpeedA":6.19,"gripB":[2.174,0.745,0.433],"tipB":[1.411,0.322,0.213],"tipSpeedB":1.27,"isClash":false,"clashPos":null},{"f":85,"hipsA":[0.44,0.508,-0.109],"hipsB":[1.672,0.223,0.883],"gripA":[0.798,1.383,0.446],"tipA":[1.772,1.624,0.945],"tipSpeedA":4.27,"gripB":[2.159,0.741,0.446],"tipB":[1.399,0.312,0.227],"tipSpeedB":0.64,"isClash":false,"clashPos":null},{"f":86,"hipsA":[0.442,0.53,-0.109],"hipsB":[1.638,0.224,0.906],"gripA":[0.801,1.401,0.43],"tipA":[1.779,1.659,0.91],"tipSpeedA":1.49,"gripB":[2.131,0.744,0.477],"tipB":[1.374,0.316,0.247],"tipSpeedB":0.98,"isClash":false,"clashPos":null},{"f":87,"hipsA":[0.444,0.555,-0.109],"hipsB":[1.573,0.229,0.949],"gripA":[0.808,1.393,0.451],"tipA":[1.782,1.638,0.945],"tipSpeedA":1.25,"gripB":[2.078,0.752,0.537],"tipB":[1.325,0.329,0.284],"tipSpeedB":1.85,"isClash":false,"clashPos":null},{"f":88,"hipsA":[0.447,0.579,-0.109],"hipsB":[1.475,0.237,1.014],"gripA":[0.805,1.357,0.5],"tipA":[1.769,1.565,1.03],"tipSpeedA":3.37,"gripB":[1.998,0.763,0.629],"tipB":[1.253,0.348,0.339],"tipSpeedB":2.79,"isClash":false,"clashPos":null},{"f":89,"hipsA":[0.45,0.602,-0.109],"hipsB":[1.349,0.247,1.099],"gripA":[0.772,1.296,0.566],"tipA":[1.719,1.457,1.142],"tipSpeedA":4.9,"gripB":[1.892,0.777,0.748],"tipB":[1.161,0.374,0.412],"tipSpeedB":3.62,"isClash":false,"clashPos":null},{"f":90,"hipsA":[0.451,0.618,-0.109],"hipsB":[1.2,0.26,1.198],"gripA":[0.698,1.224,0.633],"tipA":[1.621,1.33,1.259],"tipSpeedA":5.95,"gripB":[1.766,0.793,0.889],"tipB":[1.053,0.404,0.501],"tipSpeedB":4.28,"isClash":false,"clashPos":null},{"f":91,"hipsA":[0.452,0.627,-0.109],"hipsB":[1.035,0.273,1.307],"gripA":[0.585,1.15,0.68],"tipA":[1.482,1.201,1.348],"tipSpeedA":6.28,"gripB":[1.624,0.809,1.047],"tipB":[0.936,0.437,0.602],"tipSpeedB":4.76,"isClash":false,"clashPos":null},{"f":92,"hipsA":[0.452,0.633,-0.109],"hipsB":[0.862,0.287,1.422],"gripA":[0.455,1.085,0.685],"tipA":[1.338,1.092,1.375],"tipSpeedA":5.49,"gripB":[1.471,0.824,1.213],"tipB":[0.812,0.47,0.712],"tipSpeedB":5.06,"isClash":false,"clashPos":null},{"f":93,"hipsA":[0.452,0.64,-0.109],"hipsB":[0.69,0.301,1.537],"gripA":[0.344,1.029,0.65],"tipA":[1.239,1.008,1.323],"tipSpeedA":4.17,"gripB":[1.315,0.838,1.379],"tipB":[0.69,0.503,0.825],"tipSpeedB":5.1,"isClash":false,"clashPos":null},{"f":94,"hipsA":[0.452,0.644,-0.109],"hipsB":[0.527,0.314,1.645],"gripA":[0.295,0.978,0.6],"tipA":[1.239,0.943,1.201],"tipSpeedA":4.14,"gripB":[1.165,0.85,1.539],"tipB":[0.575,0.534,0.936],"tipSpeedB":4.87,"isClash":false,"clashPos":null},{"f":95,"hipsA":[0.452,0.644,-0.109],"hipsB":[0.383,0.326,1.741],"gripA":[0.347,0.932,0.571],"tipA":[1.366,0.901,1.036],"tipSpeedA":6.38,"gripB":[1.028,0.859,1.68],"tipB":[0.473,0.562,1.037],"tipSpeedB":4.39,"isClash":false,"clashPos":null},{"f":96,"hipsA":[0.452,0.642,-0.109],"hipsB":[0.263,0.336,1.821],"gripA":[0.459,0.901,0.556],"tipA":[1.54,0.889,0.849],"tipSpeedA":7.68,"gripB":[0.913,0.867,1.798],"tipB":[0.389,0.584,1.123],"tipSpeedB":3.68,"isClash":false,"clashPos":null},{"f":97,"hipsA":[0.452,0.64,-0.109],"hipsB":[0.173,0.343,1.881],"gripA":[0.531,0.887,0.544],"tipA":[1.636,0.89,0.731],"tipSpeedA":4.54,"gripB":[0.826,0.871,1.885],"tipB":[0.325,0.601,1.188],"tipSpeedB":2.78,"isClash":false,"clashPos":null},{"f":98,"hipsA":[0.452,0.639,-0.109],"hipsB":[0.117,0.348,1.918],"gripA":[0.545,0.883,0.543],"tipA":[1.653,0.885,0.71],"tipSpeedA":0.83,"gripB":[0.77,0.874,1.94],"tipB":[0.285,0.611,1.229],"tipSpeedB":1.74,"isClash":false,"clashPos":null},{"f":99,"hipsA":[0.452,0.64,-0.109],"hipsB":[0.087,0.35,1.93],"gripA":[0.535,0.883,0.544],"tipA":[1.64,0.895,0.728],"tipSpeedA":0.72,"gripB":[0.741,0.874,1.964],"tipB":[0.266,0.619,1.244],"tipSpeedB":0.76,"isClash":false,"clashPos":null},{"f":100,"hipsA":[0.453,0.624,-0.108],"hipsB":[0.053,0.352,1.918],"gripA":[0.484,0.868,0.547],"tipA":[1.57,0.959,0.806],"tipSpeedA":3.7,"gripB":[0.705,0.865,1.977],"tipB":[0.25,0.634,1.236],"tipSpeedB":0.72,"isClash":false,"clashPos":null},{"f":101,"hipsA":[0.461,0.595,-0.104],"hipsB":[-0.014,0.356,1.881],"gripA":[0.431,0.841,0.548],"tipA":[1.467,1.13,0.861],"tipSpeedA":6.21,"gripB":[0.631,0.846,1.992],"tipB":[0.22,0.668,1.212],"tipSpeedB":1.55,"isClash":false,"clashPos":null},{"f":102,"hipsA":[0.482,0.556,-0.092],"hipsB":[-0.121,0.362,1.824],"gripA":[0.499,0.815,0.555],"tipA":[1.441,1.4,0.707],"tipSpeedA":9.36,"gripB":[0.504,0.816,2.011],"tipB":[0.173,0.725,1.18],"tipSpeedB":2.4,"isClash":false,"clashPos":null},{"f":103,"hipsA":[0.515,0.515,-0.073],"hipsB":[-0.261,0.37,1.749],"gripA":[0.713,0.811,0.535],"tipA":[1.389,1.684,0.345],"tipSpeedA":13.88,"gripB":[0.327,0.779,2.025],"tipB":[0.111,0.801,1.152],"tipSpeedB":3.07,"isClash":false,"clashPos":null},{"f":104,"hipsA":[0.546,0.491,-0.056],"hipsB":[-0.423,0.379,1.662],"gripA":[0.944,0.845,0.433],"tipA":[1.197,1.865,0.045],"tipSpeedA":12,"gripB":[0.108,0.739,2.024],"tipB":[0.032,0.893,1.141],"tipSpeedB":3.65,"isClash":false,"clashPos":null},{"f":105,"hipsA":[0.568,0.48,-0.043],"hipsB":[-0.598,0.389,1.568],"gripA":[1.083,0.888,0.299],"tipA":[0.989,1.944,-0.062],"tipSpeedA":7.41,"gripB":[-0.139,0.703,2.002],"tipB":[-0.068,0.994,1.154],"tipSpeedB":4.28,"isClash":false,"clashPos":null},{"f":106,"hipsA":[0.583,0.474,-0.034],"hipsB":[-0.774,0.399,1.474],"gripA":[1.142,0.919,0.2],"tipA":[0.841,1.968,-0.053],"tipSpeedA":4.49,"gripB":[-0.392,0.675,1.962],"tipB":[-0.193,1.095,1.191],"tipSpeedB":4.94,"isClash":false,"clashPos":null},{"f":107,"hipsA":[0.59,0.471,-0.03],"hipsB":[-0.941,0.408,1.384],"gripA":[1.16,0.933,0.153],"tipA":[0.779,1.971,-0.027],"tipSpeedA":2.03,"gripB":[-0.633,0.659,1.91],"tipB":[-0.341,1.189,1.244],"tipSpeedB":5.48,"isClash":false,"clashPos":null},{"f":108,"hipsA":[0.593,0.47,-0.028],"hipsB":[-1.086,0.417,1.306],"gripA":[1.169,0.937,0.132],"tipA":[0.768,1.972,-0.017],"tipSpeedA":0.44,"gripB":[-0.841,0.652,1.857],"tipB":[-0.497,1.266,1.295],"tipSpeedB":5.44,"isClash":false,"clashPos":null},{"f":109,"hipsA":[0.598,0.471,-0.025],"hipsB":[-1.2,0.423,1.245],"gripA":[1.184,0.939,0.099],"tipA":[0.771,1.974,-0.009],"tipSpeedA":0.28,"gripB":[-1.005,0.652,1.811],"tipB":[-0.639,1.323,1.334],"tipSpeedB":4.74,"isClash":false,"clashPos":null},{"f":110,"hipsA":[0.605,0.472,-0.019],"hipsB":[-1.276,0.427,1.204],"gripA":[1.203,0.942,0.043],"tipA":[0.778,1.978,0.006],"tipSpeedA":0.49,"gripB":[-1.114,0.655,1.778],"tipB":[-0.743,1.359,1.358],"tipSpeedB":3.39,"isClash":false,"clashPos":null},{"f":111,"hipsA":[0.615,0.473,-0.012],"hipsB":[-1.314,0.43,1.183],"gripA":[1.217,0.948,-0.03],"tipA":[0.79,1.982,0.025],"tipSpeedA":0.69,"gripB":[-1.167,0.657,1.76],"tipB":[-0.797,1.376,1.365],"tipSpeedB":1.69,"isClash":false,"clashPos":null},{"f":112,"hipsA":[0.625,0.474,-0.004],"hipsB":[-1.329,0.431,1.167],"gripA":[1.219,0.956,-0.114],"tipA":[0.809,1.986,0.046],"tipSpeedA":0.86,"gripB":[-1.184,0.663,1.745],"tipB":[-0.826,1.393,1.361],"tipSpeedB":1.04,"isClash":false,"clashPos":null},{"f":113,"hipsA":[0.637,0.476,0.004],"hipsB":[-1.338,0.433,1.144],"gripA":[1.205,0.966,-0.2],"tipA":[0.834,1.989,0.066],"tipSpeedA":0.97,"gripB":[-1.189,0.677,1.72],"tipB":[-0.863,1.429,1.347],"tipSpeedB":1.59,"isClash":false,"clashPos":null},{"f":114,"hipsA":[0.648,0.477,0.013],"hipsB":[-1.349,0.437,1.108],"gripA":[1.176,0.978,-0.276],"tipA":[0.862,1.992,0.082],"tipSpeedA":0.98,"gripB":[-1.193,0.702,1.681],"tipB":[-0.925,1.483,1.322],"tipSpeedB":2.56,"isClash":false,"clashPos":null},{"f":115,"hipsA":[0.657,0.478,0.02],"hipsB":[-1.365,0.442,1.06],"gripA":[1.139,0.989,-0.337],"tipA":[0.891,1.993,0.092],"tipSpeedA":0.91,"gripB":[-1.2,0.738,1.63],"tipB":[-1.012,1.548,1.286],"tipSpeedB":3.45,"isClash":false,"clashPos":null},{"f":116,"hipsA":[0.665,0.479,0.026],"hipsB":[-1.383,0.448,1.004],"gripA":[1.103,0.998,-0.379],"tipA":[0.914,1.994,0.097],"tipSpeedA":0.72,"gripB":[-1.215,0.782,1.573],"tipB":[-1.115,1.613,1.241],"tipSpeedB":3.9,"isClash":false,"clashPos":null},{"f":117,"hipsA":[0.669,0.48,0.029],"hipsB":[-1.405,0.458,0.938],"gripA":[1.078,1.004,-0.403],"tipA":[0.93,1.995,0.098],"tipSpeedA":0.46,"gripB":[-1.262,0.819,1.522],"tipB":[-1.183,1.658,1.208],"tipSpeedB":2.63,"isClash":false,"clashPos":null},{"f":118,"hipsA":[0.671,0.48,0.03],"hipsB":[-1.428,0.476,0.866],"gripA":[1.065,1.006,-0.414],"tipA":[0.936,1.995,0.096],"tipSpeedA":0.21,"gripB":[-1.383,0.817,1.49],"tipB":[-1.148,1.657,1.268],"tipSpeedB":2.09,"isClash":false,"clashPos":null},{"f":119,"hipsA":[0.669,0.479,0.028],"hipsB":[-1.446,0.498,0.811],"gripA":[1.051,1.004,-0.428],"tipA":[0.939,1.995,0.082],"tipSpeedA":0.44,"gripB":[-1.565,0.776,1.448],"tipB":[-1.102,1.547,1.477],"tipSpeedB":7.21,"isClash":false,"clashPos":null},{"f":120,"hipsA":[0.665,0.478,0.022],"hipsB":[-1.455,0.517,0.785],"gripA":[1.018,0.996,-0.456],"tipA":[0.942,1.994,0.047],"tipSpeedA":1.06,"gripB":[-1.759,0.737,1.365],"tipB":[-1.174,1.318,1.727],"tipSpeedB":10.4,"isClash":false,"clashPos":null},{"f":121,"hipsA":[0.658,0.476,0.012],"hipsB":[-1.457,0.531,0.779],"gripA":[0.965,0.986,-0.497],"tipA":[0.939,1.993,-0.008],"tipSpeedA":1.65,"gripB":[-1.889,0.733,1.278],"tipB":[-1.316,1.104,1.863],"tipSpeedB":8.7,"isClash":false,"clashPos":null},{"f":122,"hipsA":[0.649,0.473,0],"hipsB":[-1.457,0.536,0.78],"gripA":[0.894,0.973,-0.541],"tipA":[0.923,1.991,-0.077],"tipSpeedA":2.11,"gripB":[-1.907,0.736,1.26],"tipB":[-1.334,1.061,1.873],"tipSpeedB":1.43,"isClash":false,"clashPos":null},{"f":123,"hipsA":[0.639,0.469,-0.012],"hipsB":[-1.457,0.541,0.781],"gripA":[0.81,0.96,-0.58],"tipA":[0.89,1.99,-0.147],"tipSpeedA":2.33,"gripB":[-1.876,0.737,1.272],"tipB":[-1.267,1.087,1.834],"tipSpeedB":2.44,"isClash":false,"clashPos":null},{"f":124,"hipsA":[0.63,0.466,-0.025],"hipsB":[-1.458,0.541,0.784],"gripA":[0.727,0.948,-0.608],"tipA":[0.845,1.988,-0.209],"tipSpeedA":2.31,"gripB":[-1.788,0.74,1.333],"tipB":[-1.094,1.142,1.742],"tipSpeedB":6.14,"isClash":false,"clashPos":null},{"f":125,"hipsA":[0.622,0.464,-0.036],"hipsB":[-1.459,0.534,0.788],"gripA":[0.653,0.938,-0.624],"tipA":[0.796,1.986,-0.256],"tipSpeedA":2.04,"gripB":[-1.621,0.748,1.415],"tipB":[-0.858,1.207,1.547],"tipSpeedB":9.37,"isClash":false,"clashPos":null},{"f":126,"hipsA":[0.616,0.462,-0.044],"hipsB":[-1.46,0.519,0.792],"gripA":[0.598,0.931,-0.631],"tipA":[0.754,1.985,-0.285],"tipSpeedA":1.52,"gripB":[-1.336,0.765,1.466],"tipB":[-0.629,1.261,1.212],"tipSpeedB":12.28,"isClash":false,"clashPos":null},{"f":127,"hipsA":[0.612,0.461,-0.048],"hipsB":[-1.462,0.501,0.797],"gripA":[0.57,0.924,-0.635],"tipA":[0.719,1.984,-0.305],"tipSpeedA":1.22,"gripB":[-1.004,0.788,1.368],"tipB":[-0.569,1.323,0.79],"tipSpeedB":12.94,"isClash":false,"clashPos":null},{"f":128,"hipsA":[0.607,0.466,-0.052],"hipsB":[-1.463,0.487,0.8],"gripA":[0.577,0.893,-0.655],"tipA":[0.594,1.98,-0.383],"tipSpeedA":4.42,"gripB":[-0.812,0.811,1.188],"tipB":[-0.69,1.395,0.514],"tipSpeedB":9.28,"isClash":false,"clashPos":null},{"f":129,"hipsA":[0.595,0.479,-0.058],"hipsB":[-1.464,0.479,0.802],"gripA":[0.624,0.828,-0.686],"tipA":[0.352,1.909,-0.572],"tipSpeedA":9.44,"gripB":[-0.741,0.832,1.063],"tipB":[-0.819,1.454,0.416],"tipSpeedB":5.17,"isClash":false,"clashPos":null},{"f":130,"hipsA":[0.576,0.5,-0.068],"hipsB":[-1.464,0.471,0.802],"gripA":[0.692,0.742,-0.691],"tipA":[0.007,1.624,-0.778],"tipSpeedA":14.8,"gripB":[-0.716,0.851,0.989],"tipB":[-0.908,1.498,0.394],"tipSpeedB":3.05,"isClash":false,"clashPos":null},{"f":131,"hipsA":[0.551,0.53,-0.083],"hipsB":[-1.464,0.468,0.802],"gripA":[0.807,0.733,-0.709],"tipA":[-0.306,0.843,-0.659],"tipSpeedA":25.5,"gripB":[-0.712,0.861,0.977],"tipB":[-0.931,1.526,0.411],"tipSpeedB":1.22,"isClash":false,"clashPos":null},{"f":132,"hipsA":[0.525,0.557,-0.096],"hipsB":[-1.464,0.464,0.802],"gripA":[0.882,0.899,-0.772],"tipA":[-0.015,0.241,-0.638],"tipSpeedA":20.06,"gripB":[-0.71,0.866,0.968],"tipB":[-0.941,1.546,0.425],"tipSpeedB":0.78,"isClash":false,"clashPos":null},{"f":133,"hipsA":[0.506,0.566,-0.102],"hipsB":[-1.464,0.461,0.802],"gripA":[0.862,1.004,-0.797],"tipA":[0.162,0.131,-0.759],"tipSpeedA":7.23,"gripB":[-0.709,0.868,0.963],"tipB":[-0.943,1.559,0.436],"tipSpeedB":0.53,"isClash":false,"clashPos":null},{"f":134,"hipsA":[0.493,0.564,-0.103],"hipsB":[-1.464,0.459,0.802],"gripA":[0.832,1.018,-0.808],"tipA":[0.177,0.11,-0.82],"tipSpeedA":1.98,"gripB":[-0.709,0.872,0.956],"tipB":[-0.951,1.569,0.44],"tipSpeedB":0.39,"isClash":false,"clashPos":null},{"f":135,"hipsA":[0.479,0.559,-0.102],"hipsB":[-1.464,0.455,0.802],"gripA":[0.798,1.006,-0.817],"tipA":[0.156,0.089,-0.849],"tipSpeedA":1.25,"gripB":[-0.71,0.874,0.949],"tipB":[-0.962,1.574,0.442],"tipSpeedB":0.35,"isClash":false,"clashPos":null},{"f":136,"hipsA":[0.461,0.567,-0.102],"hipsB":[-1.464,0.452,0.802],"gripA":[0.728,0.986,-0.833],"tipA":[0.031,0.11,-0.869],"tipSpeedA":3.86,"gripB":[-0.712,0.879,0.942],"tipB":[-0.978,1.578,0.44],"tipSpeedB":0.51,"isClash":false,"clashPos":null},{"f":137,"hipsA":[0.433,0.622,-0.102],"hipsB":[-1.464,0.451,0.802],"gripA":[0.609,0.985,-0.833],"tipA":[-0.222,0.234,-0.828],"tipSpeedA":8.51,"gripB":[-0.714,0.886,0.934],"tipB":[-0.998,1.582,0.439],"tipSpeedB":0.61,"isClash":false,"clashPos":null},{"f":138,"hipsA":[0.396,0.741,-0.102],"hipsB":[-1.464,0.45,0.802],"gripA":[0.47,1.031,-0.802],"tipA":[-0.482,0.45,-0.694],"tipSpeedA":10.91,"gripB":[-0.718,0.895,0.927],"tipB":[-1.021,1.586,0.436],"tipSpeedB":0.7,"isClash":false,"clashPos":null},{"f":139,"hipsA":[0.353,0.915,-0.102],"hipsB":[-1.464,0.45,0.802],"gripA":[0.347,1.13,-0.773],"tipA":[-0.676,0.716,-0.579],"tipSpeedA":10.48,"gripB":[-0.721,0.903,0.921],"tipB":[-1.042,1.588,0.433],"tipSpeedB":0.66,"isClash":false,"clashPos":null},{"f":140,"hipsA":[0.315,1.115,-0.102],"hipsB":[-1.464,0.449,0.802],"gripA":[0.262,1.279,-0.758],"tipA":[-0.794,0.98,-0.538],"tipSpeedA":8.75,"gripB":[-0.724,0.91,0.916],"tipB":[-1.062,1.588,0.43],"tipSpeedB":0.61,"isClash":false,"clashPos":null},{"f":141,"hipsA":[0.285,1.306,-0.102],"hipsB":[-1.464,0.45,0.802],"gripA":[0.206,1.461,-0.761],"tipA":[-0.877,1.255,-0.56],"tipSpeedA":8.65,"gripB":[-0.727,0.915,0.913],"tipB":[-1.079,1.586,0.427],"tipSpeedB":0.51,"isClash":false,"clashPos":null},{"f":142,"hipsA":[0.259,1.489,-0.102],"hipsB":[-1.464,0.45,0.802],"gripA":[0.147,1.664,-0.771],"tipA":[-0.96,1.587,-0.615],"tipSpeedA":10.39,"gripB":[-0.73,0.92,0.913],"tipB":[-1.092,1.583,0.425],"tipSpeedB":0.4,"isClash":false,"clashPos":null},{"f":143,"hipsA":[0.234,1.665,-0.102],"hipsB":[-1.464,0.451,0.802],"gripA":[0.078,1.878,-0.782],"tipA":[-1.033,1.971,-0.676],"tipSpeedA":11.87,"gripB":[-0.731,0.923,0.915],"tipB":[-1.102,1.579,0.423],"tipSpeedB":0.32,"isClash":false,"clashPos":null},{"f":144,"hipsA":[0.209,1.821,-0.102],"hipsB":[-1.464,0.451,0.802],"gripA":[0.007,2.082,-0.79],"tipA":[-1.073,2.37,-0.731],"tipSpeedA":12.16,"gripB":[-0.733,0.925,0.92],"tipB":[-1.106,1.575,0.422],"tipSpeedB":0.21,"isClash":false,"clashPos":null},{"f":145,"hipsA":[0.185,1.946,-0.102],"hipsB":[-1.464,0.452,0.802],"gripA":[-0.059,2.253,-0.794],"tipA":[-1.068,2.739,-0.777],"tipSpeedA":11.14,"gripB":[-0.733,0.925,0.926],"tipB":[-1.107,1.569,0.421],"tipSpeedB":0.17,"isClash":false,"clashPos":null},{"f":146,"hipsA":[0.162,2.036,-0.102],"hipsB":[-1.464,0.453,0.802],"gripA":[-0.113,2.376,-0.794],"tipA":[-1.017,3.037,-0.814],"tipSpeedA":9.13,"gripB":[-0.733,0.924,0.934],"tipB":[-1.103,1.564,0.421],"tipSpeedB":0.19,"isClash":false,"clashPos":null},{"f":147,"hipsA":[0.138,2.088,-0.102],"hipsB":[-1.464,0.454,0.802],"gripA":[-0.152,2.447,-0.792],"tipA":[-0.932,3.249,-0.853],"tipSpeedA":6.97,"gripB":[-0.733,0.921,0.947],"tipB":[-1.093,1.558,0.423],"tipSpeedB":0.36,"isClash":false,"clashPos":null},{"f":148,"hipsA":[0.113,2.107,-0.102],"hipsB":[-1.464,0.456,0.802],"gripA":[-0.181,2.479,-0.791],"tipA":[-0.826,3.388,-0.898],"tipSpeedA":5.4,"gripB":[-0.732,0.917,0.96],"tipB":[-1.081,1.552,0.426],"tipSpeedB":0.42,"isClash":false,"clashPos":null},{"f":149,"hipsA":[0.086,2.093,-0.102],"hipsB":[-1.464,0.457,0.802],"gripA":[-0.216,2.466,-0.788],"tipA":[-0.772,3.427,-0.936],"tipSpeedA":2.32,"gripB":[-0.738,0.912,0.963],"tipB":[-1.05,1.558,0.419],"tipSpeedB":0.97,"isClash":false,"clashPos":null},{"f":150,"hipsA":[0.058,2.041,-0.102],"hipsB":[-1.464,0.459,0.801],"gripA":[-0.284,2.393,-0.778],"tipA":[-0.864,3.336,-0.942],"tipSpeedA":3.9,"gripB":[-0.758,0.912,0.943],"tipB":[-0.998,1.584,0.396],"tipSpeedB":1.88,"isClash":false,"clashPos":null},{"f":151,"hipsA":[0.026,1.95,-0.102],"hipsB":[-1.464,0.461,0.801],"gripA":[-0.407,2.266,-0.739],"tipA":[-1.158,3.087,-0.868],"tipSpeedA":11.77,"gripB":[-0.792,0.915,0.906],"tipB":[-0.934,1.621,0.366],"tipSpeedB":2.38,"isClash":false,"clashPos":null},{"f":152,"hipsA":[-0.009,1.832,-0.102],"hipsB":[-1.464,0.463,0.801],"gripA":[-0.577,2.108,-0.612],"tipA":[-1.566,2.621,-0.497],"tipSpeedA":21.67,"gripB":[-0.841,0.922,0.862],"tipB":[-0.871,1.654,0.34],"tipSpeedB":2.29,"isClash":false,"clashPos":null},{"f":153,"hipsA":[-0.048,1.714,-0.102],"hipsB":[-1.463,0.466,0.801],"gripA":[-0.687,1.964,-0.387],"tipA":[-1.659,2.034,0.164],"tipSpeedA":26.67,"gripB":[-0.9,0.931,0.823],"tipB":[-0.817,1.673,0.321],"tipSpeedB":1.81,"isClash":false,"clashPos":null},{"f":154,"hipsA":[-0.091,1.64,-0.102],"hipsB":[-1.463,0.468,0.801],"gripA":[-0.675,1.86,-0.185],"tipA":[-1.402,1.565,0.615],"tipSpeedA":20.99,"gripB":[-0.956,0.941,0.797],"tipB":[-0.777,1.676,0.309],"tipSpeedB":1.26,"isClash":true,"clashPos":[-0.822,1.48,0.41]},{"f":155,"hipsA":[-0.137,1.611,-0.102],"hipsB":[-1.463,0.471,0.801],"gripA":[-0.616,1.802,-0.075],"tipA":[-1.142,1.307,0.78],"tipSpeedA":12.04,"gripB":[-0.998,0.95,0.783],"tipB":[-0.756,1.672,0.302],"tipSpeedB":0.66,"isClash":true,"clashPos":[-0.822,1.48,0.41]},{"f":156,"hipsA":[-0.187,1.587,-0.102],"hipsB":[-1.463,0.476,0.8],"gripA":[-0.595,1.781,-0.037],"tipA":[-1.05,1.224,0.821],"tipSpeedA":3.9,"gripB":[-1.014,0.955,0.778],"tipB":[-0.752,1.671,0.3],"tipSpeedB":0.15,"isClash":true,"clashPos":[-0.822,1.48,0.41]},{"f":157,"hipsA":[-0.234,1.553,-0.102],"hipsB":[-1.463,0.482,0.8],"gripA":[-0.617,1.769,-0.06],"tipA":[-1.131,1.248,0.788],"tipSpeedA":2.7,"gripB":[-1.014,0.984,0.816],"tipB":[-0.785,1.705,0.328],"tipSpeedB":1.63,"isClash":true,"clashPos":[-0.822,1.48,0.41]},{"f":158,"hipsA":[-0.273,1.51,-0.102],"hipsB":[-1.463,0.49,0.799],"gripA":[-0.654,1.718,-0.101],"tipA":[-1.275,1.239,0.699],"tipSpeedA":5.08,"gripB":[-0.988,0.991,0.876],"tipB":[-0.797,1.712,0.373],"tipSpeedB":1.42,"isClash":true,"clashPos":[-0.822,1.48,0.41]},{"f":159,"hipsA":[-0.299,1.459,-0.102],"hipsB":[-1.462,0.501,0.798],"gripA":[-0.711,1.627,-0.149],"tipA":[-1.442,1.165,0.562],"tipSpeedA":6.86,"gripB":[-0.954,0.963,0.967],"tipB":[-0.775,1.681,0.454],"tipSpeedB":2.7,"isClash":false,"clashPos":null},{"f":160,"hipsA":[-0.314,1.399,-0.102],"hipsB":[-1.462,0.514,0.797],"gripA":[-0.786,1.524,-0.233],"tipA":[-1.65,1.107,0.345],"tipSpeedA":9.17,"gripB":[-0.935,0.899,1.07],"tipB":[-0.733,1.624,0.575],"tipSpeedB":4.22,"isClash":false,"clashPos":null},{"f":161,"hipsA":[-0.324,1.331,-0.102],"hipsB":[-1.461,0.529,0.796],"gripA":[-0.842,1.429,-0.359],"tipA":[-1.827,1.101,0.062],"tipSpeedA":10.02,"gripB":[-0.948,0.814,1.156],"tipB":[-0.687,1.552,0.711],"tipSpeedB":4.81,"isClash":false,"clashPos":null},{"f":162,"hipsA":[-0.329,1.256,-0.102],"hipsB":[-1.461,0.544,0.794],"gripA":[-0.847,1.347,-0.497],"tipA":[-1.908,1.118,-0.218],"tipSpeedA":8.77,"gripB":[-0.987,0.731,1.21],"tipB":[-0.636,1.461,0.818],"tipSpeedB":4.48,"isClash":false,"clashPos":null},{"f":163,"hipsA":[-0.331,1.176,-0.101],"hipsB":[-1.46,0.559,0.793],"gripA":[-0.809,1.267,-0.599],"tipA":[-1.902,1.107,-0.413],"tipSpeedA":5.85,"gripB":[-1.066,0.722,1.274],"tipB":[-0.646,1.44,0.931],"tipSpeedB":3.45,"isClash":false,"clashPos":null},{"f":164,"hipsA":[-0.328,1.09,-0.101],"hipsB":[-1.459,0.573,0.792],"gripA":[-0.749,1.185,-0.653],"tipA":[-1.85,1.032,-0.518],"tipSpeedA":4.18,"gripB":[-1.134,0.72,1.293],"tipB":[-0.649,1.414,0.988],"tipSpeedB":1.88,"isClash":false,"clashPos":null},{"f":165,"hipsA":[-0.319,1,-0.097],"hipsB":[-1.459,0.586,0.791],"gripA":[-0.638,1.092,-0.709],"tipA":[-1.718,0.815,-0.605],"tipSpeedA":8.04,"gripB":[-1.188,0.72,1.293],"tipB":[-0.649,1.386,1.017],"tipSpeedB":1.23,"isClash":false,"clashPos":null},{"f":166,"hipsA":[-0.305,0.907,-0.09],"hipsB":[-1.458,0.597,0.789],"gripA":[-0.491,1.007,-0.767],"tipA":[-1.509,0.564,-0.615],"tipSpeedA":9.82,"gripB":[-1.259,0.721,1.298],"tipB":[-0.652,1.346,1.072],"tipSpeedB":2.04,"isClash":false,"clashPos":null},{"f":167,"hipsA":[-0.295,0.811,-0.081],"hipsB":[-1.458,0.598,0.788],"gripA":[-0.39,0.921,-0.779],"tipA":[-1.335,0.416,-0.453],"tipSpeedA":8.39,"gripB":[-1.367,0.719,1.316],"tipB":[-0.671,1.277,1.201],"tipSpeedB":4.41,"isClash":false,"clashPos":null},{"f":168,"hipsA":[-0.294,0.727,-0.074],"hipsB":[-1.458,0.589,0.788],"gripA":[-0.355,0.826,-0.761],"tipA":[-1.292,0.418,-0.304],"tipSpeedA":4.64,"gripB":[-1.511,0.719,1.332],"tipB":[-0.747,1.191,1.399],"tipSpeedB":6.87,"isClash":false,"clashPos":null},{"f":169,"hipsA":[-0.298,0.675,-0.071],"hipsB":[-1.457,0.576,0.789],"gripA":[-0.376,0.75,-0.741],"tipA":[-1.345,0.48,-0.247],"tipSpeedA":2.97,"gripB":[-1.637,0.723,1.331],"tipB":[-0.873,1.136,1.568],"tipSpeedB":6.55,"isClash":false,"clashPos":null},{"f":170,"hipsA":[-0.304,0.636,-0.069],"hipsB":[-1.458,0.554,0.793],"gripA":[-0.431,0.667,-0.722],"tipA":[-1.42,0.503,-0.224],"tipSpeedA":2.48,"gripB":[-1.623,0.732,1.382],"tipB":[-0.851,1.165,1.551],"tipSpeedB":1.21,"isClash":false,"clashPos":null},{"f":171,"hipsA":[-0.311,0.581,-0.069],"hipsB":[-1.461,0.523,0.801],"gripA":[-0.486,0.558,-0.701],"tipA":[-1.489,0.478,-0.209],"tipSpeedA":2.23,"gripB":[-1.282,0.765,1.463],"tipB":[-0.608,1.266,1.141],"tipSpeedB":14.63,"isClash":false,"clashPos":null},{"f":172,"hipsA":[-0.317,0.528,-0.068],"hipsB":[-1.463,0.488,0.809],"gripA":[-0.531,0.455,-0.678],"tipA":[-1.546,0.449,-0.205],"tipSpeedA":1.93,"gripB":[-0.815,0.817,1.2],"tipB":[-0.694,1.402,0.527],"tipSpeedB":19.04,"isClash":false,"clashPos":null},{"f":173,"hipsA":[-0.323,0.488,-0.068],"hipsB":[-1.464,0.472,0.811],"gripA":[-0.566,0.374,-0.659],"tipA":[-1.592,0.433,-0.213],"tipSpeedA":1.47,"gripB":[-0.718,0.853,1.003],"tipB":[-0.905,1.496,0.402],"tipSpeedB":7.87,"isClash":false,"clashPos":null},{"f":174,"hipsA":[-0.328,0.464,-0.067],"hipsB":[-1.464,0.465,0.812],"gripA":[-0.586,0.325,-0.647],"tipA":[-1.619,0.421,-0.224],"tipSpeedA":0.94,"gripB":[-0.711,0.864,0.98],"tipB":[-0.939,1.541,0.432],"tipSpeedB":1.9,"isClash":false,"clashPos":null},{"f":175,"hipsA":[-0.333,0.458,-0.067],"hipsB":[-1.464,0.459,0.812],"gripA":[-0.595,0.311,-0.643],"tipA":[-1.632,0.425,-0.236],"tipSpeedA":0.57,"gripB":[-0.709,0.869,0.968],"tipB":[-0.948,1.563,0.447],"tipSpeedB":0.85,"isClash":false,"clashPos":null},{"f":176,"hipsA":[-0.338,0.472,-0.067],"hipsB":[-1.464,0.454,0.811],"gripA":[-0.597,0.334,-0.646],"tipA":[-1.639,0.458,-0.255],"tipSpeedA":1.17,"gripB":[-0.711,0.876,0.955],"tipB":[-0.969,1.575,0.45],"tipSpeedB":0.75,"isClash":false,"clashPos":null},{"f":177,"hipsA":[-0.342,0.503,-0.067],"hipsB":[-1.464,0.451,0.811],"gripA":[-0.596,0.391,-0.656],"tipA":[-1.643,0.53,-0.283],"tipSpeedA":2.32,"gripB":[-0.715,0.889,0.941],"tipB":[-1.004,1.583,0.447],"tipSpeedB":1.07,"isClash":false,"clashPos":null},{"f":178,"hipsA":[-0.346,0.548,-0.067],"hipsB":[-1.464,0.45,0.811],"gripA":[-0.551,0.511,-0.693],"tipA":[-1.624,0.656,-0.406],"tipSpeedA":5.31,"gripB":[-0.721,0.902,0.93],"tipB":[-1.042,1.587,0.442],"tipSpeedB":1.16,"isClash":false,"clashPos":null},{"f":179,"hipsA":[-0.349,0.588,-0.069],"hipsB":[-1.464,0.45,0.811],"gripA":[-0.344,0.71,-0.741],"tipA":[-1.455,0.842,-0.797],"tipSpeedA":13.96,"gripB":[-0.727,0.914,0.924],"tipB":[-1.075,1.586,0.437],"tipSpeedB":1,"isClash":false,"clashPos":null},{"f":180,"hipsA":[-0.35,0.566,-0.074],"hipsB":[-1.464,0.45,0.811],"gripA":[0.008,0.829,-0.649],"tipA":[-0.888,0.913,-1.316],"tipSpeedA":23.15,"gripB":[-0.731,0.922,0.925],"tipB":[-1.097,1.58,0.433],"tipSpeedB":0.69,"isClash":false,"clashPos":null},{"f":181,"hipsA":[-0.347,0.481,-0.084],"hipsB":[-1.464,0.452,0.811],"gripA":[0.207,0.821,-0.479],"tipA":[-0.148,0.742,-1.538],"tipSpeedA":23.72,"gripB":[-0.741,0.924,0.92],"tipB":[-1.092,1.58,0.414],"tipSpeedB":0.6,"isClash":false,"clashPos":null},{"f":182,"hipsA":[-0.342,0.401,-0.096],"hipsB":[-1.464,0.454,0.811],"gripA":[0.285,0.929,-0.258],"tipA":[0.836,0.63,-1.187],"tipSpeedA":31.53,"gripB":[-0.765,0.922,0.899],"tipB":[-1.048,1.592,0.369],"tipSpeedB":1.93,"isClash":false,"clashPos":null},{"f":183,"hipsA":[-0.337,0.343,-0.106],"hipsB":[-1.464,0.456,0.811],"gripA":[0.173,1.137,-0.128],"tipA":[1.253,1.218,-0.414],"tipSpeedA":31.69,"gripB":[-0.805,0.916,0.867],"tipB":[-0.974,1.604,0.312],"tipSpeedB":2.8,"isClash":false,"clashPos":null},{"f":184,"hipsA":[-0.337,0.319,-0.11],"hipsB":[-1.464,0.459,0.811],"gripA":[-0.021,1.212,-0.042],"tipA":[0.924,1.723,0.275],"tipSpeedA":27.46,"gripB":[-0.859,0.909,0.832],"tipB":[-0.893,1.603,0.259],"tipSpeedB":2.92,"isClash":false,"clashPos":null},{"f":185,"hipsA":[-0.348,0.333,-0.104],"hipsB":[-1.464,0.463,0.81],"gripA":[-0.249,1.23,0.008],"tipA":[0.254,1.947,0.706],"tipSpeedA":24.84,"gripB":[-0.921,0.908,0.801],"tipB":[-0.829,1.588,0.218],"tipSpeedB":2.33,"isClash":false,"clashPos":null},{"f":186,"hipsA":[-0.367,0.364,-0.093],"hipsB":[-1.464,0.468,0.81],"gripA":[-0.452,1.164,0.05],"tipA":[-0.436,1.711,1.027],"tipSpeedA":23.92,"gripB":[-0.982,0.912,0.778],"tipB":[-0.792,1.567,0.19],"tipSpeedB":1.53,"isClash":true,"clashPos":[-0.909,1.24,0.439]},{"f":187,"hipsA":[-0.39,0.402,-0.08],"hipsB":[-1.463,0.474,0.81],"gripA":[-0.505,1.18,0.027],"tipA":[-0.611,1.857,0.913],"tipSpeedA":7.63,"gripB":[-1.028,0.919,0.765],"tipB":[-0.778,1.55,0.174],"tipSpeedB":0.82,"isClash":true,"clashPos":[-0.909,1.24,0.439]},{"f":188,"hipsA":[-0.413,0.439,-0.067],"hipsB":[-1.463,0.485,0.809],"gripA":[-0.599,1.071,0.014],"tipA":[-1.202,1.419,0.892],"tipSpeedA":22.06,"gripB":[-1.046,0.925,0.76],"tipB":[-0.779,1.547,0.167],"tipSpeedB":0.23,"isClash":true,"clashPos":[-0.909,1.24,0.439]},{"f":189,"hipsA":[-0.43,0.466,-0.057],"hipsB":[-1.462,0.505,0.807],"gripA":[-0.622,1.073,-0.009],"tipA":[-1.398,1.42,0.721],"tipSpeedA":7.78,"gripB":[-1.037,0.936,0.794],"tipB":[-0.771,1.562,0.204],"tipSpeedB":1.21,"isClash":true,"clashPos":[-0.909,1.24,0.439]},{"f":190,"hipsA":[-0.438,0.478,-0.053],"hipsB":[-1.461,0.532,0.805],"gripA":[-0.689,1.1,-0.086],"tipA":[-1.71,1.511,0.125],"tipSpeedA":20.36,"gripB":[-1.016,0.909,0.875],"tipB":[-0.705,1.548,0.323],"tipSpeedB":4.1,"isClash":true,"clashPos":[-0.909,1.24,0.439]},{"f":191,"hipsA":[-0.442,0.483,-0.051],"hipsB":[-1.46,0.553,0.804],"gripA":[-0.751,1.141,-0.228],"tipA":[-1.602,1.56,-0.825],"tipSpeedA":28.73,"gripB":[-1.058,0.816,0.999],"tipB":[-0.585,1.471,0.603],"tipSpeedB":9.45,"isClash":false,"clashPos":null},{"f":192,"hipsA":[-0.447,0.487,-0.049],"hipsB":[-1.463,0.552,0.808],"gripA":[-0.749,1.183,-0.414],"tipA":[-0.807,1.414,-1.508],"tipSpeedA":31.75,"gripB":[-1.207,0.644,1.088],"tipB":[-0.512,1.034,1.505],"tipSpeedB":30.15,"isClash":false,"clashPos":null},{"f":193,"hipsA":[-0.454,0.493,-0.046],"hipsB":[-1.47,0.519,0.813],"gripA":[-0.678,1.2,-0.578],"tipA":[0.08,1.031,-1.385],"tipSpeedA":29.21,"gripB":[-1.451,0.496,1.105],"tipB":[-1.265,0.202,1.935],"tipSpeedB":36.06,"isClash":false,"clashPos":null},{"f":194,"hipsA":[-0.46,0.497,-0.044],"hipsB":[-1.483,0.469,0.818],"gripA":[-0.589,1.192,-0.675],"tipA":[0.394,0.666,-0.778],"tipSpeedA":23.25,"gripB":[-1.664,0.466,1.159],"tipB":[-2.146,0.172,1.86],"tipSpeedB":26.53,"isClash":false,"clashPos":null},{"f":195,"hipsA":[-0.463,0.5,-0.043],"hipsB":[-1.497,0.424,0.821],"gripA":[-0.488,1.182,-0.72],"tipA":[0.275,0.477,-0.302],"tipSpeedA":15.77,"gripB":[-1.662,0.438,1.337],"tipB":[-2.32,0.644,1.915],"tipSpeedB":15.19,"isClash":false,"clashPos":null},{"f":196,"hipsA":[-0.464,0.501,-0.043],"hipsB":[-1.511,0.41,0.82],"gripA":[-0.459,1.178,-0.73],"tipA":[0.227,0.476,-0.191],"tipSpeedA":3.64,"gripB":[-1.3,0.362,1.47],"tipB":[-1.948,0.443,2.09],"tipSpeedB":13.74,"isClash":false,"clashPos":null},{"f":197,"hipsA":[-0.464,0.503,-0.045],"hipsB":[-1.521,0.415,0.819],"gripA":[-0.476,1.176,-0.73],"tipA":[0.359,0.595,-0.261],"tipSpeedA":5.73,"gripB":[-0.747,0.483,1.113],"tipB":[-0.712,0.15,1.948],"tipSpeedB":38.36,"isClash":false,"clashPos":null},{"f":198,"hipsA":[-0.464,0.506,-0.048],"hipsB":[-1.529,0.42,0.819],"gripA":[-0.501,1.154,-0.732],"tipA":[0.507,0.842,-0.356],"tipSpeedA":9.08,"gripB":[-0.796,0.931,0.507],"tipB":[0.04,0.741,0.782],"tipSpeedB":45.25,"isClash":false,"clashPos":null},{"f":199,"hipsA":[-0.464,0.509,-0.051],"hipsB":[-1.535,0.42,0.818],"gripA":[-0.519,1.095,-0.735],"tipA":[0.562,1.208,-0.467],"tipSpeedA":11.61,"gripB":[-1.21,1.23,0.373],"tipB":[-0.393,1.589,0.258],"tipSpeedB":32.61,"isClash":false,"clashPos":null},{"f":200,"hipsA":[-0.464,0.514,-0.056],"hipsB":[-1.541,0.418,0.82],"gripA":[-0.498,0.976,-0.734],"tipA":[0.38,1.664,-0.638],"tipSpeedA":15.61,"gripB":[-1.445,1.291,0.411],"tipB":[-0.808,1.926,0.439],"tipSpeedB":16.93,"isClash":false,"clashPos":null},{"f":201,"hipsA":[-0.464,0.52,-0.062],"hipsB":[-1.545,0.414,0.827],"gripA":[-0.384,0.825,-0.708],"tipA":[-0.088,1.887,-0.905],"tipSpeedA":17.48,"gripB":[-1.568,1.248,0.414],"tipB":[-1.048,1.967,0.569],"tipSpeedB":8.29,"isClash":false,"clashPos":null},{"f":202,"hipsA":[-0.464,0.523,-0.068],"hipsB":[-1.546,0.41,0.844],"gripA":[-0.286,0.741,-0.678],"tipA":[-0.598,1.715,-1.134],"tipSpeedA":17.53,"gripB":[-1.628,1.123,0.382],"tipB":[-1.278,1.873,0.735],"tipSpeedB":8.95,"isClash":false,"clashPos":null},{"f":203,"hipsA":[-0.465,0.499,-0.081],"hipsB":[-1.544,0.397,0.864],"gripA":[-0.847,0.782,-0.646],"tipA":[-1.379,1.71,-0.314],"tipSpeedA":34.01,"gripB":[-1.616,0.956,0.362],"tipB":[-1.473,1.618,0.955],"tipSpeedB":11.68,"isClash":false,"clashPos":null},{"f":204,"hipsA":[-0.471,0.441,-0.11],"hipsB":[-1.541,0.381,0.879],"gripA":[-1.081,0.739,0.21],"tipA":[-0.444,1.59,0.561],"tipSpeedA":38.58,"gripB":[-1.554,0.824,0.38],"tipB":[-1.575,1.31,1.137],"tipSpeedB":11.17,"isClash":false,"clashPos":null},{"f":205,"hipsA":[-0.478,0.389,-0.133],"hipsB":[-1.539,0.356,0.882],"gripA":[-0.64,0.753,0.421],"tipA":[-0.163,1.497,-0.267],"tipSpeedA":26.4,"gripB":[-1.451,0.761,0.409],"tipB":[-1.663,1.171,1.182],"tipSpeedB":5.11,"isClash":false,"clashPos":null},{"f":206,"hipsA":[-0.482,0.341,-0.131],"hipsB":[-1.538,0.332,0.872],"gripA":[-0.676,0.656,0.354],"tipA":[-0.323,1.668,0.029],"tipSpeedA":11.35,"gripB":[-1.268,0.732,0.433],"tipB":[-1.906,1.224,0.835],"tipSpeedB":12.81,"isClash":false,"clashPos":null},{"f":207,"hipsA":[-0.481,0.315,-0.109],"hipsB":[-1.539,0.318,0.856],"gripA":[-0.951,0.612,0.237],"tipA":[-0.61,1.357,1.001],"tipSpeedA":31.8,"gripB":[-1.008,0.702,0.52],"tipB":[-1.616,1.05,-0.044],"tipSpeedB":28.26,"isClash":false,"clashPos":null},{"f":208,"hipsA":[-0.476,0.32,-0.086],"hipsB":[-1.541,0.319,0.84],"gripA":[-1.157,0.57,-0.037],"tipA":[-1.825,0.607,0.861],"tipSpeedA":43.03,"gripB":[-0.807,0.759,0.734],"tipB":[-0.554,0.921,-0.115],"tipSpeedB":32.15,"isClash":false,"clashPos":null},{"f":209,"hipsA":[-0.47,0.332,-0.074],"hipsB":[-1.543,0.327,0.828],"gripA":[-1.117,0.683,-0.095],"tipA":[-1.923,0.645,0.681],"tipSpeedA":6.24,"gripB":[-0.937,0.71,0.728],"tipB":[-0.55,0.564,-0.072],"tipSpeedB":10.79,"isClash":false,"clashPos":null},{"f":210,"hipsA":[-0.467,0.336,-0.068],"hipsB":[-1.545,0.335,0.821],"gripA":[-1.04,0.789,-0.043],"tipA":[-1.782,1.064,0.748],"tipSpeedA":13.41,"gripB":[-1.096,0.761,0.665],"tipB":[-0.988,0.781,-0.228],"tipSpeedB":15.37,"isClash":true,"clashPos":[-1.004,1.12,0.329]},{"f":211,"hipsA":[-0.467,0.337,-0.064],"hipsB":[-1.546,0.337,0.817],"gripA":[-0.976,0.86,-0.009],"tipA":[-1.6,1.303,0.808],"tipSpeedA":9.17,"gripB":[-1.156,0.912,0.639],"tipB":[-0.725,1.426,0.039],"tipSpeedB":22.37,"isClash":true,"clashPos":[-1.004,1.12,0.329]},{"f":212,"hipsA":[-0.468,0.335,-0.061],"hipsB":[-1.547,0.337,0.814],"gripA":[-0.865,0.916,0.056],"tipA":[-1.282,1.5,0.915],"tipSpeedA":11.67,"gripB":[-1.141,0.872,0.652],"tipB":[-0.854,1.367,-0.043],"tipSpeedB":4.91,"isClash":true,"clashPos":[-1.004,1.12,0.329]},{"f":213,"hipsA":[-0.47,0.333,-0.058],"hipsB":[-1.546,0.336,0.811],"gripA":[-0.826,0.936,0.099],"tipA":[-1.201,1.529,0.971],"tipSpeedA":3.1,"gripB":[-1.178,0.885,0.611],"tipB":[-0.939,1.382,-0.101],"tipSpeedB":3.11,"isClash":true,"clashPos":[-1.004,1.12,0.329]},{"f":214,"hipsA":[-0.472,0.33,-0.058],"hipsB":[-1.545,0.332,0.809],"gripA":[-0.976,0.762,-0.04],"tipA":[-1.848,0.964,0.633],"tipSpeedA":27.72,"gripB":[-1.284,0.938,0.549],"tipB":[-1.194,1.528,-0.124],"tipSpeedB":8.86,"isClash":true,"clashPos":[-1.004,1.12,0.329]},{"f":215,"hipsA":[-0.474,0.329,-0.057],"hipsB":[-1.545,0.331,0.807],"gripA":[-1.024,0.669,-0.295],"tipA":[-2.114,0.821,-0.083],"tipSpeedA":23.29,"gripB":[-1.472,1.028,0.539],"tipB":[-1.623,1.765,0.045],"tipSpeedB":15.55,"isClash":false,"clashPos":null},{"f":216,"hipsA":[-0.475,0.329,-0.057],"hipsB":[-1.544,0.342,0.806],"gripA":[-0.925,0.668,-0.603],"tipA":[-2.038,0.759,-0.694],"tipSpeedA":18.56,"gripB":[-1.773,1.007,0.691],"tipB":[-2.469,1.576,0.65],"tipSpeedB":31.72,"isClash":false,"clashPos":null},{"f":217,"hipsA":[-0.477,0.331,-0.056],"hipsB":[-1.543,0.374,0.806],"gripA":[-0.724,0.748,-0.794],"tipA":[-1.726,0.551,-1.256],"tipSpeedA":20.27,"gripB":[-1.944,0.878,0.969],"tipB":[-2.69,0.924,1.47],"tipSpeedB":32.12,"isClash":false,"clashPos":null},{"f":218,"hipsA":[-0.478,0.331,-0.056],"hipsB":[-1.543,0.424,0.805],"gripA":[-0.553,0.824,-0.837],"tipA":[-1.152,0.376,-1.67],"tipSpeedA":21.87,"gripB":[-1.81,0.684,1.349],"tipB":[-1.721,0.405,2.201],"tipSpeedB":39.59,"isClash":false,"clashPos":null},{"f":219,"hipsA":[-0.48,0.334,-0.054],"hipsB":[-1.545,0.482,0.805],"gripA":[-0.423,0.904,-0.795],"tipA":[-0.866,0.65,-1.792],"tipSpeedA":12.41,"gripB":[-1.761,0.714,1.428],"tipB":[-1.018,0.613,1.926],"tipSpeedB":23.48,"isClash":false,"clashPos":null},{"f":220,"hipsA":[-0.48,0.343,-0.049],"hipsB":[-1.548,0.542,0.805],"gripA":[-0.393,0.902,-0.779],"tipA":[-0.864,0.625,-1.756],"tipSpeedA":1.3,"gripB":[-1.694,0.703,1.404],"tipB":[-0.85,0.879,1.662],"tipSpeedB":12.34,"isClash":false,"clashPos":null},{"f":221,"hipsA":[-0.48,0.358,-0.043],"hipsB":[-1.552,0.594,0.804],"gripA":[-0.418,0.869,-0.792],"tipA":[-1.021,0.486,-1.655],"tipSpeedA":6.98,"gripB":[-1.628,0.712,1.342],"tipB":[-0.833,1.132,1.395],"tipSpeedB":11.02,"isClash":false,"clashPos":null},{"f":222,"hipsA":[-0.477,0.388,-0.035],"hipsB":[-1.562,0.626,0.804],"gripA":[-0.433,0.836,-0.792],"tipA":[-1.187,0.372,-1.479],"tipSpeedA":8.04,"gripB":[-1.599,0.734,1.3],"tipB":[-0.891,1.287,1.238],"tipSpeedB":6.84,"isClash":false,"clashPos":null},{"f":223,"hipsA":[-0.47,0.44,-0.024],"hipsB":[-1.589,0.632,0.803],"gripA":[-0.419,0.789,-0.759],"tipA":[-1.379,0.384,-1.169],"tipSpeedA":10.96,"gripB":[-1.571,0.758,1.299],"tipB":[-0.934,1.364,1.108],"tipSpeedB":4.72,"isClash":false,"clashPos":null},{"f":224,"hipsA":[-0.462,0.502,-0.015],"hipsB":[-1.641,0.619,0.802],"gripA":[-0.416,0.747,-0.695],"tipA":[-1.525,0.643,-0.815],"tipSpeedA":13.85,"gripB":[-1.495,0.828,1.3],"tipB":[-1.047,1.49,0.886],"tipSpeedB":8.37,"isClash":false,"clashPos":null},{"f":225,"hipsA":[-0.451,0.558,-0.007],"hipsB":[-1.708,0.604,0.801],"gripA":[-0.429,0.732,-0.614],"tipA":[-1.506,1.035,-0.55],"tipSpeedA":14.23,"gripB":[-1.428,0.966,1.221],"tipB":[-1.413,1.632,0.616],"tipSpeedB":14.3,"isClash":false,"clashPos":null},{"f":226,"hipsA":[-0.442,0.604,-0.003],"hipsB":[-1.766,0.596,0.8],"gripA":[-0.434,0.742,-0.541],"tipA":[-1.369,1.347,-0.421],"tipSpeedA":10.92,"gripB":[-1.447,1.065,1.135],"tipB":[-1.819,1.624,0.536],"tipSpeedB":12.42,"isClash":false,"clashPos":null},{"f":227,"hipsA":[-0.433,0.631,-0.002],"hipsB":[-1.806,0.592,0.8],"gripA":[-0.418,0.747,-0.493],"tipA":[-1.257,1.48,-0.383],"tipSpeedA":5.34,"gripB":[-1.49,1.073,1.125],"tipB":[-1.984,1.585,0.573],"tipSpeedB":5.19,"isClash":false,"clashPos":null},{"f":228,"hipsA":[-0.416,0.636,-0.001],"hipsB":[-1.841,0.592,0.799],"gripA":[-0.4,0.746,-0.484],"tipA":[-1.223,1.492,-0.338],"tipSpeedA":1.74,"gripB":[-1.533,1.048,1.149],"tipB":[-2.01,1.58,0.602],"tipSpeedB":1.18,"isClash":false,"clashPos":null},{"f":229,"hipsA":[-0.373,0.626,0],"hipsB":[-1.873,0.592,0.799],"gripA":[-0.45,0.785,-0.505],"tipA":[-1.159,1.567,-0.131],"tipSpeedA":6.86,"gripB":[-1.581,1.016,1.181],"tipB":[-1.976,1.593,0.614],"tipSpeedB":1.15,"isClash":false,"clashPos":null},{"f":230,"hipsA":[-0.303,0.608,0.001],"hipsB":[-1.901,0.594,0.799],"gripA":[-0.545,0.915,-0.455],"tipA":[-0.775,1.762,0.241],"tipSpeedA":17.08,"gripB":[-1.632,0.982,1.214],"tipB":[-1.898,1.611,0.628],"tipSpeedB":2.45,"isClash":false,"clashPos":null},{"f":231,"hipsA":[-0.235,0.595,0.002],"hipsB":[-1.921,0.593,0.799],"gripA":[-0.551,1.044,-0.351],"tipA":[-0.194,1.78,0.414],"tipSpeedA":18.19,"gripB":[-1.686,0.94,1.248],"tipB":[-1.773,1.613,0.657],"tipSpeedB":3.85,"isClash":false,"clashPos":null},{"f":232,"hipsA":[-0.188,0.592,0.003],"hipsB":[-1.937,0.596,0.8],"gripA":[-0.505,1.074,-0.321],"tipA":[0.092,1.717,0.375],"tipSpeedA":8.87,"gripB":[-1.749,0.898,1.283],"tipB":[-1.607,1.587,0.722],"tipSpeedB":5.39,"isClash":false,"clashPos":null},{"f":233,"hipsA":[-0.15,0.592,0.003],"hipsB":[-1.952,0.601,0.801],"gripA":[-0.459,1.05,-0.344],"tipA":[0.136,1.71,0.337],"tipSpeedA":1.73,"gripB":[-1.825,0.859,1.32],"tipB":[-1.4,1.509,0.865],"tipSpeedB":7.88,"isClash":false,"clashPos":null},{"f":234,"hipsA":[-0.115,0.592,0.003],"hipsB":[-1.967,0.611,0.802],"gripA":[-0.407,1.016,-0.378],"tipA":[0.084,1.734,0.327],"tipSpeedA":1.75,"gripB":[-1.877,0.845,1.348],"tipB":[-1.245,1.393,1.017],"tipSpeedB":7.4,"isClash":false,"clashPos":null},{"f":235,"hipsA":[-0.085,0.592,0.003],"hipsB":[-1.981,0.622,0.804],"gripA":[-0.352,0.976,-0.414],"tipA":[-0.036,1.764,0.316],"tipSpeedA":3.74,"gripB":[-1.851,0.862,1.357],"tipB":[-1.183,1.348,1],"tipSpeedB":2.35,"isClash":false,"clashPos":null},{"f":236,"hipsA":[-0.063,0.593,0.003],"hipsB":[-1.994,0.63,0.805],"gripA":[-0.292,0.933,-0.452],"tipA":[-0.225,1.776,0.282],"tipSpeedA":5.76,"gripB":[-1.737,0.902,1.328],"tipB":[-1.238,1.404,0.773],"tipSpeedB":7.21,"isClash":false,"clashPos":null},{"f":237,"hipsA":[-0.047,0.595,0.003],"hipsB":[-2.006,0.629,0.806],"gripA":[-0.221,0.885,-0.488],"tipA":[-0.47,1.739,0.193],"tipSpeedA":7.9,"gripB":[-1.598,0.949,1.249],"tipB":[-1.441,1.452,0.519],"tipSpeedB":9.86,"isClash":false,"clashPos":null},{"f":238,"hipsA":[-0.033,0.601,0.002],"hipsB":[-2.015,0.621,0.806],"gripA":[-0.132,0.844,-0.521],"tipA":[-0.734,1.621,0.016],"tipSpeedA":10.15,"gripB":[-1.496,0.978,1.15],"tipB":[-1.654,1.433,0.39],"tipSpeedB":7.51,"isClash":false,"clashPos":null},{"f":239,"hipsA":[-0.018,0.61,0],"hipsB":[-2.021,0.609,0.806],"gripA":[-0.018,0.829,-0.564],"tipA":[-0.946,1.39,-0.285],"tipSpeedA":13.06,"gripB":[-1.434,0.975,1.086],"tipB":[-1.744,1.375,0.342],"tipSpeedB":3.5,"isClash":false,"clashPos":null},{"f":240,"hipsA":[-0.002,0.622,-0.002],"hipsB":[-2.024,0.595,0.806],"gripA":[0.107,0.86,-0.61],"tipA":[-0.972,1.157,-0.561],"tipSpeedA":10.86,"gripB":[-1.388,0.958,1.052],"tipB":[-1.752,1.318,0.312],"tipSpeedB":1.97,"isClash":false,"clashPos":null},{"f":241,"hipsA":[0.012,0.631,-0.003],"hipsB":[-2.024,0.579,0.806],"gripA":[0.186,0.918,-0.645],"tipA":[-0.926,1.04,-0.7],"tipSpeedA":5.61,"gripB":[-1.346,0.938,1.023],"tipB":[-1.743,1.27,0.287],"tipSpeedB":1.62,"isClash":false,"clashPos":null},{"f":242,"hipsA":[0.02,0.634,-0.003],"hipsB":[-2.019,0.562,0.806],"gripA":[0.186,0.963,-0.662],"tipA":[-0.934,0.981,-0.674],"tipSpeedA":1.97,"gripB":[-1.307,0.916,1],"tipB":[-1.723,1.232,0.267],"tipSpeedB":1.43,"isClash":false,"clashPos":null},{"f":243,"hipsA":[0.019,0.636,-0.003],"hipsB":[-2.006,0.545,0.806],"gripA":[0.14,0.979,-0.661],"tipA":[-0.976,0.93,-0.58],"tipSpeedA":3.43,"gripB":[-1.268,0.893,0.996],"tipB":[-1.668,1.198,0.25],"tipSpeedB":2.01,"isClash":false,"clashPos":null},{"f":244,"hipsA":[0.009,0.637,-0.003],"hipsB":[-1.969,0.531,0.806],"gripA":[0.093,0.976,-0.661],"tipA":[-1.015,0.886,-0.524],"tipSpeedA":2.45,"gripB":[-1.225,0.863,1.05],"tipB":[-1.427,1.163,0.226],"tipSpeedB":7.34,"isClash":false,"clashPos":null},{"f":245,"hipsA":[-0.009,0.634,-0.003],"hipsB":[-1.904,0.519,0.806],"gripA":[0.037,0.962,-0.66],"tipA":[-1.062,0.839,-0.482],"tipSpeedA":2.36,"gripB":[-1.215,0.821,1.183],"tipB":[-0.867,1.019,0.377],"tipSpeedB":17.92,"isClash":false,"clashPos":null},{"f":246,"hipsA":[-0.051,0.589,-0.003],"hipsB":[-1.825,0.51,0.806],"gripA":[-0.123,0.891,-0.646],"tipA":[-1.205,0.732,-0.405],"tipSpeedA":5.83,"gripB":[-1.323,0.785,1.387],"tipB":[-0.494,0.656,1.06],"tipSpeedB":25.77,"isClash":false,"clashPos":null},{"f":247,"hipsA":[-0.133,0.493,-0.003],"hipsB":[-1.758,0.503,0.806],"gripA":[-0.522,0.726,-0.606],"tipA":[-1.589,0.387,-0.6],"tipSpeedA":16.56,"gripB":[-1.521,0.76,1.534],"tipB":[-0.741,0.356,1.732],"tipSpeedB":23.27,"isClash":false,"clashPos":null},{"f":248,"hipsA":[-0.22,0.415,-0.003],"hipsB":[-1.719,0.496,0.806],"gripA":[-0.958,0.653,-0.366],"tipA":[-2.012,0.575,0.007],"tipSpeedA":22.89,"gripB":[-1.687,0.757,1.586],"tipB":[-1.059,0.252,1.987],"tipSpeedB":12.63,"isClash":false,"clashPos":null},{"f":249,"hipsA":[-0.263,0.395,-0.003],"hipsB":[-1.705,0.493,0.806],"gripA":[-1.038,0.566,-0.379],"tipA":[-2.113,0.354,-0.147],"tipSpeedA":8.63,"gripB":[-1.77,0.768,1.591],"tipB":[-1.187,0.243,2.031],"tipSpeedB":4.05,"isClash":false,"clashPos":null},{"f":250,"hipsA":[-0.282,0.389,-0.003],"hipsB":[-1.704,0.495,0.806],"gripA":[-1.032,0.542,-0.379],"tipA":[-2.114,0.367,-0.149],"tipSpeedA":0.4,"gripB":[-1.809,0.78,1.58],"tipB":[-1.23,0.254,2.024],"tipSpeedB":1.35,"isClash":false,"clashPos":null},{"f":251,"hipsA":[-0.299,0.399,-0.003],"hipsB":[-1.707,0.499,0.806],"gripA":[-1.047,0.56,-0.342],"tipA":[-2.128,0.477,-0.06],"tipSpeedA":4.25,"gripB":[-1.797,0.723,1.525],"tipB":[-1.192,0.139,1.846],"tipSpeedB":6.45,"isClash":false,"clashPos":null},{"f":252,"hipsA":[-0.312,0.421,-0.003],"hipsB":[-1.712,0.505,0.806],"gripA":[-1.075,0.642,-0.232],"tipA":[-2.106,0.685,0.205],"tipSpeedA":10.14,"gripB":[-1.708,0.609,1.355],"tipB":[-1.04,0.006,1.326],"tipSpeedB":16.73,"isClash":false,"clashPos":null},{"f":253,"hipsA":[-0.321,0.435,-0.003],"hipsB":[-1.718,0.513,0.806],"gripA":[-1.057,0.768,-0.09],"tipA":[-1.967,0.931,0.543],"tipSpeedA":13.22,"gripB":[-1.565,0.609,1.105],"tipB":[-0.853,0.232,0.703],"tipSpeedB":20.66,"isClash":false,"clashPos":null},{"f":254,"hipsA":[-0.325,0.454,-0.003],"hipsB":[-1.725,0.523,0.806],"gripA":[-0.977,0.911,0.011],"tipA":[-1.727,1.166,0.802],"tipSpeedA":12.71,"gripB":[-1.445,0.763,0.913],"tipB":[-0.77,0.736,0.319],"tipSpeedB":19.2,"isClash":false,"clashPos":null},{"f":255,"hipsA":[-0.325,0.474,-0.003],"hipsB":[-1.733,0.534,0.806],"gripA":[-0.891,1.016,0.049],"tipA":[-1.52,1.328,0.922],"tipSpeedA":8.66,"gripB":[-1.402,0.934,0.83],"tipB":[-0.812,1.169,0.193],"tipSpeedB":13.57,"isClash":false,"clashPos":null},{"f":256,"hipsA":[-0.323,0.494,-0.003],"hipsB":[-1.741,0.544,0.806],"gripA":[-0.857,1.056,0.057],"tipA":[-1.444,1.385,0.952],"tipSpeedA":3,"gripB":[-1.4,1.001,0.809],"tipB":[-0.856,1.325,0.17],"tipSpeedB":4.92,"isClash":true,"clashPos":[-1.083,1.18,0.425]},{"f":257,"hipsA":[-0.321,0.513,-0.003],"hipsB":[-1.749,0.555,0.806],"gripA":[-0.857,1.056,0.057],"tipA":[-1.444,1.385,0.952],"tipSpeedA":0.02,"gripB":[-1.399,1,0.81],"tipB":[-0.855,1.325,0.171],"tipSpeedB":0.03,"isClash":true,"clashPos":[-1.083,1.18,0.425]},{"f":258,"hipsA":[-0.318,0.531,-0.003],"hipsB":[-1.757,0.568,0.806],"gripA":[-0.856,1.057,0.057],"tipA":[-1.444,1.386,0.952],"tipSpeedA":0.01,"gripB":[-1.398,0.999,0.81],"tipB":[-0.854,1.324,0.171],"tipSpeedB":0.04,"isClash":true,"clashPos":[-1.083,1.18,0.425]},{"f":259,"hipsA":[-0.316,0.549,-0.003],"hipsB":[-1.764,0.582,0.806],"gripA":[-0.841,1.095,0.012],"tipA":[-1.485,1.476,0.846],"tipSpeedA":4.36,"gripB":[-1.41,1.029,0.843],"tipB":[-0.836,1.395,0.254],"tipSpeedB":3.3,"isClash":true,"clashPos":[-1.083,1.18,0.425]},{"f":260,"hipsA":[-0.313,0.564,-0.003],"hipsB":[-1.773,0.601,0.806],"gripA":[-0.827,1.123,-0.025],"tipA":[-1.507,1.549,0.757],"tipSpeedA":3.52,"gripB":[-1.419,1.052,0.872],"tipB":[-0.83,1.458,0.325],"tipSpeedB":2.87,"isClash":true,"clashPos":[-1.083,1.18,0.425]},{"f":261,"hipsA":[-0.31,0.573,-0.003],"hipsB":[-1.782,0.62,0.806],"gripA":[-0.845,1.086,-0.076],"tipA":[-1.595,1.543,0.619],"tipSpeedA":4.92,"gripB":[-1.442,1.023,0.939],"tipB":[-0.788,1.423,0.468],"tipSpeedB":4.58,"isClash":false,"clashPos":null},{"f":262,"hipsA":[-0.306,0.577,-0.003],"hipsB":[-1.79,0.634,0.806],"gripA":[-0.866,0.945,-0.186],"tipA":[-1.762,1.401,0.308],"tipSpeedA":11.4,"gripB":[-1.493,0.926,1.045],"tipB":[-0.747,1.311,0.722],"tipSpeedB":8.43,"isClash":false,"clashPos":null},{"f":263,"hipsA":[-0.303,0.582,-0.003],"hipsB":[-1.797,0.641,0.806],"gripA":[-0.79,0.786,-0.344],"tipA":[-1.804,1.189,-0.093],"tipSpeedA":13.67,"gripB":[-1.581,0.828,1.144],"tipB":[-0.816,1.267,0.967],"tipSpeedB":7.73,"isClash":false,"clashPos":null},{"f":264,"hipsA":[-0.297,0.595,-0.003],"hipsB":[-1.803,0.642,0.806],"gripA":[-0.619,0.731,-0.482],"tipA":[-1.665,1.119,-0.377],"tipSpeedA":9.72,"gripB":[-1.676,0.766,1.21],"tipB":[-0.964,1.304,1.09],"tipSpeedB":5.9,"isClash":false,"clashPos":null},{"f":265,"hipsA":[-0.291,0.609,-0.003],"hipsB":[-1.808,0.642,0.806],"gripA":[-0.442,0.758,-0.555],"tipA":[-1.416,1.311,-0.548],"tipSpeedA":10.73,"gripB":[-1.778,0.751,1.258],"tipB":[-1.147,1.389,1.182],"tipSpeedB":6.65,"isClash":false,"clashPos":null},{"f":266,"hipsA":[-0.284,0.623,-0.004],"hipsB":[-1.815,0.642,0.806],"gripA":[-0.351,0.765,-0.542],"tipA":[-1.21,1.483,-0.527],"tipSpeedA":8.06,"gripB":[-1.837,0.747,1.276],"tipB":[-1.196,1.374,1.196],"tipSpeedB":1.59,"isClash":false,"clashPos":null},{"f":267,"hipsA":[-0.278,0.634,-0.004],"hipsB":[-1.833,0.634,0.805],"gripA":[-0.308,0.759,-0.502],"tipA":[-1.079,1.57,-0.448],"tipSpeedA":5.3,"gripB":[-1.845,0.748,1.295],"tipB":[-1.177,1.334,1.152],"tipSpeedB":1.87,"isClash":false,"clashPos":null},{"f":268,"hipsA":[-0.271,0.641,-0.004],"hipsB":[-1.881,0.62,0.804],"gripA":[-0.269,0.752,-0.477],"tipA":[-1.028,1.571,-0.393],"tipSpeedA":2.25,"gripB":[-1.762,0.809,1.31],"tipB":[-1.24,1.441,0.938],"tipSpeedB":7.39,"isClash":false,"clashPos":null},{"f":269,"hipsA":[-0.259,0.637,-0.003],"hipsB":[-1.947,0.604,0.803],"gripA":[-0.245,0.746,-0.48],"tipA":[-1.049,1.514,-0.346],"tipSpeedA":2.3,"gripB":[-1.667,0.963,1.225],"tipB":[-1.623,1.627,0.618],"tipSpeedB":15.98,"isClash":false,"clashPos":null},{"f":270,"hipsA":[-0.227,0.629,-0.002],"hipsB":[-2.002,0.596,0.802],"gripA":[-0.276,0.771,-0.504],"tipA":[-1.024,1.544,-0.192],"tipSpeedA":4.78,"gripB":[-1.682,1.068,1.135],"tipB":[-2.052,1.625,0.533],"tipSpeedB":13.14,"isClash":false,"clashPos":null},{"f":271,"hipsA":[-0.167,0.612,-0.001],"hipsB":[-2.039,0.592,0.802],"gripA":[-0.374,0.878,-0.479],"tipA":[-0.745,1.724,0.154],"tipSpeedA":14.39,"gripB":[-1.721,1.074,1.125],"tipB":[-2.213,1.586,0.572],"tipSpeedB":5.11,"isClash":false,"clashPos":null},{"f":272,"hipsA":[-0.102,0.599,0],"hipsB":[-2.07,0.592,0.801],"gripA":[-0.411,1.023,-0.374],"tipA":[-0.17,1.795,0.401],"tipSpeedA":18.9,"gripB":[-1.762,1.051,1.149],"tipB":[-2.242,1.58,0.602],"tipSpeedB":1.27,"isClash":false,"clashPos":null},{"f":273,"hipsA":[-0.053,0.592,0.001],"hipsB":[-2.1,0.592,0.801],"gripA":[-0.372,1.076,-0.321],"tipA":[0.205,1.725,0.386],"tipSpeedA":11.45,"gripB":[-1.806,1.019,1.18],"tipB":[-2.212,1.591,0.616],"tipSpeedB":1.07,"isClash":false,"clashPos":null},{"f":274,"hipsA":[-0.019,0.592,0.001],"hipsB":[-2.126,0.592,0.801],"gripA":[-0.329,1.057,-0.34],"tipA":[0.276,1.708,0.341],"tipSpeedA":2.57,"gripB":[-1.855,0.983,1.213],"tipB":[-2.136,1.607,0.628],"tipSpeedB":2.35,"isClash":false,"clashPos":null},{"f":275,"hipsA":[0.014,0.592,0.001],"hipsB":[-2.146,0.593,0.801],"gripA":[-0.282,1.023,-0.373],"tipA":[0.236,1.728,0.326],"tipSpeedA":1.4,"gripB":[-1.907,0.944,1.247],"tipB":[-2.015,1.613,0.655],"tipSpeedB":3.73,"isClash":false,"clashPos":null},{"f":276,"hipsA":[0.043,0.592,0.001],"hipsB":[-2.16,0.594,0.802],"gripA":[-0.23,0.985,-0.409],"tipA":[0.127,1.759,0.318],"tipSpeedA":3.42,"gripB":[-1.967,0.901,1.281],"tipB":[-1.854,1.59,0.714],"tipSpeedB":5.19,"isClash":false,"clashPos":null},{"f":277,"hipsA":[0.065,0.593,0.001],"hipsB":[-2.173,0.597,0.802],"gripA":[-0.173,0.942,-0.446],"tipA":[-0.05,1.777,0.29],"tipSpeedA":5.39,"gripB":[-2.057,0.853,1.319],"tipB":[-1.664,1.513,0.85],"tipSpeedB":7.36,"isClash":false,"clashPos":null},{"f":278,"hipsA":[0.08,0.594,0.001],"hipsB":[-2.187,0.588,0.804],"gripA":[-0.106,0.895,-0.483],"tipA":[-0.286,1.752,0.215],"tipSpeedA":7.49,"gripB":[-2.2,0.798,1.357],"tipB":[-1.525,1.348,1.132],"tipSpeedB":10.65,"isClash":false,"clashPos":null},{"f":279,"hipsA":[0.094,0.596,0],"hipsB":[-2.203,0.574,0.808],"gripA":[-0.001,0.842,-0.525],"tipA":[-0.564,1.643,0.018],"tipSpeedA":10.72,"gripB":[-2.363,0.763,1.373],"tipB":[-1.575,1.183,1.487],"tipSpeedB":11.84,"isClash":false,"clashPos":null},{"f":280,"hipsA":[0.11,0.584,-0.001],"hipsB":[-2.221,0.549,0.813],"gripA":[0.183,0.783,-0.559],"tipA":[-0.741,1.399,-0.412],"tipSpeedA":15.74,"gripB":[-2.458,0.745,1.389],"tipB":[-1.733,1.163,1.72],"tipSpeedB":8.47,"isClash":false,"clashPos":null},{"f":281,"hipsA":[0.127,0.564,-0.001],"hipsB":[-2.242,0.522,0.821],"gripA":[0.393,0.756,-0.546],"tipA":[-0.6,1.159,-0.872],"tipSpeedA":16.13,"gripB":[-2.45,0.748,1.432],"tipB":[-1.835,1.306,1.777],"tipSpeedB":5.55,"isClash":false,"clashPos":null},{"f":282,"hipsA":[0.146,0.532,0.003],"hipsB":[-2.263,0.503,0.83],"gripA":[0.555,0.748,-0.495],"tipA":[-0.326,1.056,-1.114],"tipSpeedA":11.4,"gripB":[-2.358,0.773,1.477],"tipB":[-1.851,1.484,1.693],"tipSpeedB":5.92,"isClash":false,"clashPos":null},{"f":283,"hipsA":[0.167,0.502,0.009],"hipsB":[-2.283,0.493,0.838],"gripA":[0.644,0.747,-0.448],"tipA":[-0.167,1.041,-1.163],"tipSpeedA":5.02,"gripB":[-2.247,0.809,1.493],"tipB":[-1.855,1.616,1.569],"tipSpeedB":5.43,"isClash":false,"clashPos":null},{"f":284,"hipsA":[0.187,0.483,0.015],"hipsB":[-2.303,0.483,0.846],"gripA":[0.682,0.746,-0.422],"tipA":[-0.145,1.018,-1.127],"tipSpeedA":1.41,"gripB":[-2.142,0.856,1.483],"tipB":[-1.912,1.725,1.443],"tipSpeedB":5.27,"isClash":false,"clashPos":null},{"f":285,"hipsA":[0.207,0.468,0.022],"hipsB":[-2.324,0.472,0.854],"gripA":[0.705,0.746,-0.402],"tipA":[-0.158,0.98,-1.077],"tipSpeedA":1.94,"gripB":[-2.056,0.907,1.45],"tipB":[-2.017,1.8,1.339],"tipSpeedB":4.98,"isClash":false,"clashPos":null},{"f":286,"hipsA":[0.227,0.452,0.028],"hipsB":[-2.343,0.462,0.862],"gripA":[0.726,0.743,-0.381],"tipA":[-0.167,0.941,-1.027],"tipSpeedA":1.93,"gripB":[-1.994,0.959,1.401],"tipB":[-2.153,1.835,1.274],"tipSpeedB":4.65,"isClash":false,"clashPos":null},{"f":287,"hipsA":[0.246,0.437,0.035],"hipsB":[-2.362,0.453,0.869],"gripA":[0.746,0.738,-0.358],"tipA":[-0.17,0.902,-0.982],"tipSpeedA":1.78,"gripB":[-1.959,1.004,1.348],"tipB":[-2.294,1.834,1.251],"tipSpeedB":4.28,"isClash":false,"clashPos":null},{"f":288,"hipsA":[0.264,0.423,0.041],"hipsB":[-2.377,0.445,0.875],"gripA":[0.763,0.731,-0.336],"tipA":[-0.167,0.868,-0.944],"tipSpeedA":1.52,"gripB":[-1.945,1.041,1.301],"tipB":[-2.418,1.805,1.263],"tipSpeedB":3.84,"isClash":false,"clashPos":null},{"f":289,"hipsA":[0.28,0.411,0.046],"hipsB":[-2.39,0.439,0.881],"gripA":[0.777,0.724,-0.316],"tipA":[-0.162,0.84,-0.915],"tipSpeedA":1.21,"gripB":[-1.944,1.067,1.264],"tipB":[-2.514,1.763,1.293],"tipSpeedB":3.25,"isClash":false,"clashPos":null},{"f":290,"hipsA":[0.292,0.402,0.05],"hipsB":[-2.4,0.434,0.884],"gripA":[0.788,0.717,-0.3],"tipA":[-0.155,0.82,-0.895],"tipSpeedA":0.89,"gripB":[-1.949,1.084,1.238],"tipB":[-2.577,1.722,1.325],"tipSpeedB":2.47,"isClash":false,"clashPos":null},{"f":291,"hipsA":[0.3,0.395,0.053],"hipsB":[-2.406,0.431,0.887],"gripA":[0.795,0.712,-0.288],"tipA":[-0.15,0.806,-0.883],"tipSpeedA":0.58,"gripB":[-1.954,1.093,1.223],"tipB":[-2.612,1.694,1.349],"tipSpeedB":1.51,"isClash":false,"clashPos":null},{"f":292,"hipsA":[0.305,0.391,0.055],"hipsB":[-2.408,0.43,0.888],"gripA":[0.799,0.709,-0.282],"tipA":[-0.146,0.8,-0.877],"tipSpeedA":0.29,"gripB":[-1.956,1.096,1.218],"tipB":[-2.624,1.682,1.36],"tipSpeedB":0.61,"isClash":false,"clashPos":null},{"f":293,"hipsA":[0.308,0.39,0.056],"hipsB":[-2.41,0.43,0.889],"gripA":[0.802,0.708,-0.279],"tipA":[-0.143,0.796,-0.875],"tipSpeedA":0.16,"gripB":[-1.957,1.096,1.216],"tipB":[-2.627,1.678,1.366],"tipSpeedB":0.23,"isClash":false,"clashPos":null},{"f":294,"hipsA":[0.311,0.388,0.057],"hipsB":[-2.415,0.428,0.891],"gripA":[0.807,0.709,-0.274],"tipA":[-0.136,0.787,-0.873],"tipSpeedA":0.32,"gripB":[-1.961,1.096,1.215],"tipB":[-2.633,1.674,1.375],"tipSpeedB":0.35,"isClash":false,"clashPos":null},{"f":295,"hipsA":[0.317,0.385,0.06],"hipsB":[-2.421,0.427,0.894],"gripA":[0.816,0.71,-0.267],"tipA":[-0.125,0.774,-0.87],"tipSpeedA":0.52,"gripB":[-1.965,1.097,1.212],"tipB":[-2.639,1.666,1.391],"tipSpeedB":0.56,"isClash":false,"clashPos":null},{"f":296,"hipsA":[0.324,0.381,0.064],"hipsB":[-2.429,0.425,0.898],"gripA":[0.828,0.711,-0.258],"tipA":[-0.112,0.759,-0.866],"tipSpeedA":0.64,"gripB":[-1.97,1.097,1.21],"tipB":[-2.646,1.658,1.407],"tipSpeedB":0.58,"isClash":false,"clashPos":null},{"f":297,"hipsA":[0.332,0.377,0.068],"hipsB":[-2.436,0.423,0.902],"gripA":[0.84,0.712,-0.249],"tipA":[-0.097,0.743,-0.861],"tipSpeedA":0.65,"gripB":[-1.976,1.096,1.208],"tipB":[-2.652,1.65,1.423],"tipSpeedB":0.58,"isClash":false,"clashPos":null},{"f":298,"hipsA":[0.339,0.374,0.071],"hipsB":[-2.442,0.422,0.905],"gripA":[0.85,0.713,-0.241],"tipA":[-0.085,0.729,-0.857],"tipSpeedA":0.58,"gripB":[-1.98,1.096,1.205],"tipB":[-2.656,1.642,1.438],"tipSpeedB":0.51,"isClash":false,"clashPos":null},{"f":299,"hipsA":[0.344,0.371,0.074],"hipsB":[-2.446,0.421,0.907],"gripA":[0.857,0.714,-0.236],"tipA":[-0.076,0.72,-0.854],"tipSpeedA":0.38,"gripB":[-1.983,1.096,1.204],"tipB":[-2.659,1.638,1.447],"tipSpeedB":0.32,"isClash":false,"clashPos":null}];
