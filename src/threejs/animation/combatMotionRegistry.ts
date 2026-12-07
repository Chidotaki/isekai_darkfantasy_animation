/**
 * Phase 19 Combat Motion Library V1 — Deterministic Motion Registry
 * Auto-generated from isolated AnimStudio pipeline verification (30 FPS, Rig V2).
 */
export type CombatMotionTag =
  | 'locomotion' | 'dash' | 'gap_closer' | 'evasion' | 'sidestep' | 'footwork'
  | 'attack' | 'slash' | 'horizontal' | 'upward' | 'rising' | 'reverse' | 'backhand'
  | 'thrust' | 'pierce' | 'linear' | 'combo' | 'two_hit' | 'spin' | 'heavy' | 'finisher' | 'light'
  | 'defense' | 'parry' | 'high_guard' | 'low_guard' | 'duck' | 'counter' | 'hit_react' | 'recoil' | 'recovery'
  | 'offensive' | 'defensive' | 'original';

export type CombatTransitionSpec = {
  readonly to: string;
  readonly blendFrames: number;
  readonly note: string;
};

export type CombatMotionEntry = {
  readonly id: CombatMotionId;
  readonly glbPath: string;
  readonly duration: number;
  readonly frames: number;
  readonly peakPreviewFrame: number;
  readonly source: string;
  readonly license: string;
  readonly authoringMethod: string;
  readonly rootDisp: readonly [number, number, number];
  readonly entryStance: string;
  readonly exitStance: string;
  readonly footIntervals: Readonly<{L: readonly (readonly [number, number])[]; R: readonly (readonly [number, number])[]}>;
  readonly tipRangeX: readonly [number, number];
  readonly tipRangeY: readonly [number, number];
  readonly tipMaxZ: number;
  readonly peakTipSpeed: number;
  readonly peakTipFrame: number;
  readonly tipArcSamples: readonly (readonly [number, number, number])[];
  readonly headDrop: number;
  readonly minHipsY: number;
  readonly yawSpanDeg: number;
  readonly minSoleY: number;
  readonly footSlideM: number;
  readonly footSinkM: number;
  readonly maxQuatJumpDeg: number;
  readonly attackActiveFrames: readonly [number, number];
  readonly suitableTransitions: readonly CombatTransitionSpec[];
  readonly tags: readonly CombatMotionTag[];
};

export type CombatMotionId =
  | 'combat_dash_forward'
  | 'combat_side_step'
  | 'combat_turn_attack'
  | 'sword_horizontal_slash'
  | 'sword_upward_slash'
  | 'sword_reverse_slash'
  | 'sword_forward_thrust'
  | 'sword_two_hit_combo'
  | 'defense_high_parry'
  | 'defense_low_parry'
  | 'dodge_duck_counter'
  | 'hit_recoil_recovery';

export const COMBAT_LIBRARY_FPS = 30 as const;
export const COMBAT_IDLE_GLB_PATH = 'assets/voxel-models/combat-v1/combat_idle.glb' as const;

export const COMBAT_MOTION_REGISTRY: readonly CombatMotionEntry[] = [
  {
    "id": "combat_dash_forward",
    "glbPath": "assets/voxel-models/combat-v1/combat_dash_forward.glb",
    "peakPreviewFrame": 12,
    "duration": 1.1,
    "frames": 33,
    "rootDisp": [
      0.151,
      0.046,
      2.931
    ],
    "tipRangeX": [
      -1.61,
      0.24
    ],
    "tipRangeY": [
      0.28,
      1.47
    ],
    "tipMaxZ": 4.06,
    "peakTipSpeed": 32.86,
    "peakTipFrame": 13,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        -0.17,
        1.46,
        0.8
      ],
      [
        -1.38,
        1.1,
        2.18
      ],
      [
        -1.61,
        0.78,
        2.75
      ],
      [
        -0.27,
        0.83,
        4.05
      ]
    ],
    "headDrop": 0.449,
    "minHipsY": 0.326,
    "yawSpanDeg": 82.8,
    "minSoleY": 0.0001,
    "footSlideM": 0.0027,
    "footSinkM": 0,
    "maxQuatJumpDeg": 32.64,
    "footIntervals": {
      "L": [
        [
          0,
          2
        ],
        [
          20,
          26
        ]
      ],
      "R": [
        [
          0,
          2
        ],
        [
          19,
          31
        ]
      ]
    },
    "source": "Quaternius Universal Animation Library 2 (Sword_Dash) + UAL1 Sword_Idle entry",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted + trimmed launch-to-brake curve (mid-flight feet free)",
    "entryStance": "low_combat_guard",
    "exitStance": "forward_lunge_ready",
    "attackActiveFrames": [
      8,
      22
    ],
    "suitableTransitions": [
      {
        "to": "sword_horizontal_slash",
        "blendFrames": 5,
        "note": "Carry forward torso twist into horizontal cleave"
      },
      {
        "to": "sword_forward_thrust",
        "blendFrames": 5,
        "note": "Channel forward momentum into lunging stab"
      },
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Decelerate planted brake step into guard"
      }
    ],
    "tags": [
      "locomotion",
      "dash",
      "gap_closer",
      "offensive"
    ]
  },
  {
    "id": "combat_side_step",
    "glbPath": "assets/voxel-models/combat-v1/combat_side_step.glb",
    "peakPreviewFrame": 11,
    "duration": 0.8,
    "frames": 24,
    "rootDisp": [
      0.837,
      0.021,
      0.001
    ],
    "tipRangeX": [
      -1.25,
      0.44
    ],
    "tipRangeY": [
      1.08,
      1.42
    ],
    "tipMaxZ": 1.01,
    "peakTipSpeed": 18.9,
    "peakTipFrame": 5,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.17,
        1.38,
        1.01
      ],
      [
        0.44,
        1.41,
        0.96
      ],
      [
        -0.37,
        1.12,
        0.18
      ],
      [
        -0.41,
        1.08,
        0.13
      ]
    ],
    "headDrop": 0,
    "minHipsY": 0.53,
    "yawSpanDeg": 49.7,
    "minSoleY": -0.0008,
    "footSlideM": 0.0016,
    "footSinkM": 0,
    "maxQuatJumpDeg": 36.2,
    "footIntervals": {
      "L": [
        [
          0,
          2
        ],
        [
          18,
          24
        ]
      ],
      "R": [
        [
          0,
          3
        ],
        [
          17,
          24
        ]
      ]
    },
    "source": "KayKit Character Animations 1.1 (Dodge_Left) + Quaternius UAL1 Sword_Idle",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted (KayKit bone-alias) + lifted step arc",
    "entryStance": "combat_guard",
    "exitStance": "flank_guard",
    "attackActiveFrames": [
      6,
      17
    ],
    "suitableTransitions": [
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Raise braced high guard directly out of sidestep"
      },
      {
        "to": "sword_reverse_slash",
        "blendFrames": 5,
        "note": "Spin counter backhand from flanked angle"
      },
      {
        "to": "combat_idle",
        "blendFrames": 6,
        "note": "Clean settle on newly planted lateral stance"
      }
    ],
    "tags": [
      "evasion",
      "sidestep",
      "footwork",
      "defensive"
    ]
  },
  {
    "id": "combat_turn_attack",
    "glbPath": "assets/voxel-models/combat-v1/combat_turn_attack.glb",
    "peakPreviewFrame": 22,
    "duration": 1.5,
    "frames": 45,
    "rootDisp": [
      0.008,
      0.089,
      1.087
    ],
    "tipRangeX": [
      -1.48,
      1.25
    ],
    "tipRangeY": [
      -0.13,
      1.83
    ],
    "tipMaxZ": 2.77,
    "peakTipSpeed": 74.95,
    "peakTipFrame": 20,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        0.83,
        1.04,
        1.78
      ],
      [
        1.11,
        0.1,
        2.02
      ],
      [
        0.55,
        0.05,
        2.46
      ],
      [
        -0.12,
        1.19,
        2.07
      ]
    ],
    "headDrop": 0.367,
    "minHipsY": 0.365,
    "yawSpanDeg": 344.3,
    "minSoleY": -0.0003,
    "footSlideM": 0.0003,
    "footSinkM": 0,
    "maxQuatJumpDeg": 55.7,
    "footIntervals": {
      "L": [
        [
          0,
          2
        ],
        [
          20,
          35
        ]
      ],
      "R": [
        [
          0,
          2
        ],
        [
          37,
          45
        ]
      ]
    },
    "source": "Quaternius UAL2 (Sword_Regular_C) + UAL1 Sword_Idle entry",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted + rotational momentum clamp + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      14,
      30
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Settle post-spin weight onto balanced guard"
      },
      {
        "to": "defense_low_parry",
        "blendFrames": 6,
        "note": "Drop low off follow-through into crouch parry"
      }
    ],
    "tags": [
      "attack",
      "spin",
      "heavy",
      "finisher"
    ]
  },
  {
    "id": "sword_horizontal_slash",
    "glbPath": "assets/voxel-models/combat-v1/sword_horizontal_slash.glb",
    "peakPreviewFrame": 15,
    "duration": 1.35,
    "frames": 41,
    "rootDisp": [
      0,
      0,
      0.42
    ],
    "tipRangeX": [
      -1.57,
      0.87
    ],
    "tipRangeY": [
      0.45,
      1.49
    ],
    "tipMaxZ": 1.63,
    "peakTipSpeed": 45.07,
    "peakTipFrame": 8,
    "tipArcSamples": [
      [
        -0.79,
        0.89,
        1.2
      ],
      [
        -1.4,
        0.85,
        1.47
      ],
      [
        -1.55,
        0.77,
        1.23
      ],
      [
        -0.86,
        0.89,
        1.59
      ],
      [
        -0.82,
        0.89,
        1.62
      ]
    ],
    "headDrop": 0.176,
    "minHipsY": 0.493,
    "yawSpanDeg": 65.2,
    "minSoleY": 0,
    "footSlideM": 0.0154,
    "footSinkM": 0,
    "maxQuatJumpDeg": 60.74,
    "footIntervals": {
      "L": [
        [
          27,
          41
        ]
      ],
      "R": [
        [
          0,
          2
        ],
        [
          29,
          41
        ]
      ]
    },
    "source": "KayKit Character Animations 1.1 (Melee_1H_Attack_Slice_Horizontal)",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted + authored forward step-in + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      8,
      18
    ],
    "suitableTransitions": [
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Quick elbow snap up into high block after follow-through"
      },
      {
        "to": "sword_reverse_slash",
        "blendFrames": 5,
        "note": "Reverse swing back across chest line"
      },
      {
        "to": "hit_recoil_recovery",
        "blendFrames": 3,
        "note": "Abrupt chest impact stagger"
      }
    ],
    "tags": [
      "attack",
      "slash",
      "horizontal",
      "light"
    ]
  },
  {
    "id": "sword_upward_slash",
    "glbPath": "assets/voxel-models/combat-v1/sword_upward_slash.glb",
    "peakPreviewFrame": 22,
    "duration": 1.15,
    "frames": 35,
    "rootDisp": [
      0,
      0,
      0.44
    ],
    "tipRangeX": [
      -1.5,
      -0.05
    ],
    "tipRangeY": [
      0.44,
      1.99
    ],
    "tipMaxZ": 0.6,
    "peakTipSpeed": 24.85,
    "peakTipFrame": 11,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -1.4,
        0.7,
        -0.89
      ],
      [
        -0.07,
        0.74,
        -0.46
      ],
      [
        -0.35,
        1.2,
        -0.63
      ],
      [
        -1.25,
        1.1,
        0.6
      ]
    ],
    "headDrop": 0.376,
    "minHipsY": 0.312,
    "yawSpanDeg": 116.1,
    "minSoleY": 0,
    "footSlideM": 0.0014,
    "footSinkM": 0,
    "maxQuatJumpDeg": 27.88,
    "footIntervals": {
      "L": [
        [
          0,
          1
        ],
        [
          33,
          35
        ]
      ],
      "R": [
        [
          34,
          35
        ]
      ]
    },
    "source": "Original Key-Pose Choreography (AnimStudio anatomicalLocal + plantFeet)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Key-posed upward rising cleave + lifted step + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      12,
      22
    ],
    "suitableTransitions": [
      {
        "to": "hit_recoil_recovery",
        "blendFrames": 3,
        "note": "Sharp mid-swing stun recoil break"
      },
      {
        "to": "sword_reverse_slash",
        "blendFrames": 5,
        "note": "Drop directly from high-left apex into reverse downward slash"
      },
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Lower sword cleanly to guard"
      }
    ],
    "tags": [
      "attack",
      "slash",
      "upward",
      "rising",
      "original"
    ]
  },
  {
    "id": "sword_reverse_slash",
    "glbPath": "assets/voxel-models/combat-v1/sword_reverse_slash.glb",
    "peakPreviewFrame": 12,
    "duration": 1.2,
    "frames": 36,
    "rootDisp": [
      0.071,
      0.032,
      0.134
    ],
    "tipRangeX": [
      -1.72,
      0.67
    ],
    "tipRangeY": [
      0.26,
      1.62
    ],
    "tipMaxZ": 1.54,
    "peakTipSpeed": 63.62,
    "peakTipFrame": 11,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.54,
        0.94,
        -0.46
      ],
      [
        -1.62,
        1.26,
        -0.35
      ],
      [
        -1.54,
        0.48,
        0.46
      ],
      [
        -0.28,
        0.75,
        1.23
      ]
    ],
    "headDrop": 0.49,
    "minHipsY": 0.309,
    "yawSpanDeg": 217.1,
    "minSoleY": -0.0001,
    "footSlideM": 0.0017,
    "footSinkM": 0,
    "maxQuatJumpDeg": 56.13,
    "footIntervals": {
      "L": [
        [
          0,
          2
        ],
        [
          13,
          24
        ]
      ],
      "R": [
        [
          0,
          2
        ],
        [
          11,
          36
        ]
      ]
    },
    "source": "Quaternius UAL2 (Sword_Regular_B + Sword_Regular_B_Rec) + UAL1 Sword_Idle",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted backhand sequence + foot-plant IK",
    "entryStance": "high_or_left_coiled",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      7,
      17
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 6,
        "note": "Natural backhand follow-through settle"
      },
      {
        "to": "defense_low_parry",
        "blendFrames": 5,
        "note": "Carry right-low exit straight into low parry"
      }
    ],
    "tags": [
      "attack",
      "slash",
      "reverse",
      "backhand"
    ]
  },
  {
    "id": "sword_forward_thrust",
    "glbPath": "assets/voxel-models/combat-v1/sword_forward_thrust.glb",
    "peakPreviewFrame": 16,
    "duration": 1.25,
    "frames": 38,
    "rootDisp": [
      0.001,
      -0.035,
      0.687
    ],
    "tipRangeX": [
      -0.82,
      -0.13
    ],
    "tipRangeY": [
      0.35,
      1.22
    ],
    "tipMaxZ": 2.54,
    "peakTipSpeed": 20.6,
    "peakTipFrame": 12,
    "tipArcSamples": [
      [
        -0.82,
        0.89,
        1.2
      ],
      [
        -0.46,
        0.81,
        1.12
      ],
      [
        -0.21,
        0.66,
        2.52
      ],
      [
        -0.61,
        1.21,
        2.06
      ],
      [
        -0.75,
        1.03,
        1.93
      ]
    ],
    "headDrop": 0.316,
    "minHipsY": 0.383,
    "yawSpanDeg": 51.7,
    "minSoleY": 0,
    "footSlideM": 0.0267,
    "footSinkM": 0,
    "maxQuatJumpDeg": 58.36,
    "footIntervals": {
      "L": [
        [
          18,
          20
        ],
        [
          28,
          38
        ]
      ],
      "R": [
        [
          0,
          4
        ],
        [
          29,
          38
        ]
      ]
    },
    "source": "KayKit Character Animations 1.1 (Melee_1H_Attack_Stab)",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted linear thrust + authored fencing lunge step + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "extended_lunge_guard",
    "attackActiveFrames": [
      10,
      20
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Recover front foot back to guard"
      },
      {
        "to": "hit_recoil_recovery",
        "blendFrames": 4,
        "note": "Parry-deflected chest recoil"
      }
    ],
    "tags": [
      "attack",
      "thrust",
      "pierce",
      "linear"
    ]
  },
  {
    "id": "sword_two_hit_combo",
    "glbPath": "assets/voxel-models/combat-v1/sword_two_hit_combo.glb",
    "peakPreviewFrame": 24,
    "duration": 1.6,
    "frames": 48,
    "rootDisp": [
      0.044,
      0.032,
      0.717
    ],
    "tipRangeX": [
      -1.74,
      0.71
    ],
    "tipRangeY": [
      0.13,
      2.14
    ],
    "tipMaxZ": 2.18,
    "peakTipSpeed": 68.14,
    "peakTipFrame": 22,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        0.49,
        1.03,
        2.18
      ],
      [
        -1.57,
        1.5,
        0.31
      ],
      [
        -1.71,
        0.71,
        0.78
      ],
      [
        -0.31,
        0.75,
        1.82
      ]
    ],
    "headDrop": 0.493,
    "minHipsY": 0.308,
    "yawSpanDeg": 244.2,
    "minSoleY": -0.0004,
    "footSlideM": 0.0006,
    "footSinkM": 0,
    "maxQuatJumpDeg": 53.1,
    "footIntervals": {
      "L": [
        [
          0,
          3
        ],
        [
          14,
          17
        ],
        [
          23,
          35
        ]
      ],
      "R": [
        [
          0,
          3
        ],
        [
          15,
          17
        ],
        [
          22,
          48
        ]
      ]
    },
    "source": "Quaternius UAL2 (Sword_Regular_A -> B -> B_Rec) + UAL1 Sword_Idle",
    "license": "CC0-1.0",
    "authoringMethod": "Continuous multi-hit retargeted combo + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      9,
      31
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Settle after second follow-through"
      },
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Pull arm up into defensive guard"
      }
    ],
    "tags": [
      "attack",
      "combo",
      "two_hit",
      "offensive"
    ]
  },
  {
    "id": "defense_high_parry",
    "glbPath": "assets/voxel-models/combat-v1/defense_high_parry.glb",
    "peakPreviewFrame": 11,
    "duration": 1,
    "frames": 30,
    "rootDisp": [
      -0.009,
      0.098,
      -0.002
    ],
    "tipRangeX": [
      -1.25,
      0.59
    ],
    "tipRangeY": [
      1.1,
      1.76
    ],
    "tipMaxZ": 0.9,
    "peakTipSpeed": 28.56,
    "peakTipFrame": 6,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        0.54,
        1.7,
        0.36
      ],
      [
        0.52,
        1.73,
        0.15
      ],
      [
        0.18,
        1.67,
        0.68
      ],
      [
        -0.3,
        1.34,
        0.9
      ]
    ],
    "headDrop": 0.101,
    "minHipsY": 0.449,
    "yawSpanDeg": 81.9,
    "minSoleY": 0,
    "footSlideM": 0,
    "footSinkM": 0,
    "maxQuatJumpDeg": 46.2,
    "footIntervals": {
      "L": [
        [
          0,
          30
        ]
      ],
      "R": [
        [
          0,
          30
        ]
      ]
    },
    "source": "Quaternius UAL2 (Sword_Block) + AnimStudio anatomical high-guard layer",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted block + high-diagonal wrist/arm parry elevation + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      6,
      19
    ],
    "suitableTransitions": [
      {
        "to": "sword_reverse_slash",
        "blendFrames": 4,
        "note": "Explode downward from high parry into backhand counter"
      },
      {
        "to": "sword_forward_thrust",
        "blendFrames": 5,
        "note": "Drop point straight into riposte thrust"
      },
      {
        "to": "combat_idle",
        "blendFrames": 6,
        "note": "Relax high guard back to stance"
      }
    ],
    "tags": [
      "defense",
      "parry",
      "high_guard"
    ]
  },
  {
    "id": "defense_low_parry",
    "glbPath": "assets/voxel-models/combat-v1/defense_low_parry.glb",
    "peakPreviewFrame": 13,
    "duration": 1,
    "frames": 30,
    "rootDisp": [
      0,
      0,
      -0.12
    ],
    "tipRangeX": [
      -1.42,
      -0.14
    ],
    "tipRangeY": [
      0.21,
      1.1
    ],
    "tipMaxZ": 1.3,
    "peakTipSpeed": 13.34,
    "peakTipFrame": 4,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.27,
        0.36,
        1.29
      ],
      [
        -1.37,
        0.31,
        0.56
      ],
      [
        -1.4,
        0.95,
        0.31
      ],
      [
        -1.25,
        1.1,
        0.04
      ]
    ],
    "headDrop": 0.375,
    "minHipsY": 0.29,
    "yawSpanDeg": 69.1,
    "minSoleY": 0,
    "footSlideM": 0.0007,
    "footSinkM": 0,
    "maxQuatJumpDeg": 16.63,
    "footIntervals": {
      "L": [
        [
          27,
          30
        ]
      ],
      "R": [
        [
          26,
          30
        ]
      ]
    },
    "source": "Original Key-Pose Choreography (AnimStudio anatomicalLocal + plantFeet)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Key-posed low shin-sweep guard + weight drop + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "low_combat_guard",
    "attackActiveFrames": [
      7,
      19
    ],
    "suitableTransitions": [
      {
        "to": "sword_upward_slash",
        "blendFrames": 5,
        "note": "Explode straight up from crouched low parry into rising cleave"
      },
      {
        "to": "hit_recoil_recovery",
        "blendFrames": 3,
        "note": "Guard break pushback"
      },
      {
        "to": "combat_idle",
        "blendFrames": 6,
        "note": "Rise cleanly back into neutral stance"
      }
    ],
    "tags": [
      "defense",
      "parry",
      "low_guard",
      "original"
    ]
  },
  {
    "id": "dodge_duck_counter",
    "glbPath": "assets/voxel-models/combat-v1/dodge_duck_counter.glb",
    "peakPreviewFrame": 11,
    "duration": 1.3,
    "frames": 39,
    "rootDisp": [
      0,
      0,
      0.5
    ],
    "tipRangeX": [
      -1.25,
      -0.15
    ],
    "tipRangeY": [
      0.26,
      1.9
    ],
    "tipMaxZ": 0.81,
    "peakTipSpeed": 15.09,
    "peakTipFrame": 20,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.76,
        0.26,
        0.57
      ],
      [
        -0.43,
        1.58,
        0.67
      ],
      [
        -0.41,
        1.5,
        -0.38
      ],
      [
        -1.25,
        1.1,
        0.66
      ]
    ],
    "headDrop": 0.53,
    "minHipsY": 0.231,
    "yawSpanDeg": 133.4,
    "minSoleY": -0.0001,
    "footSlideM": 0.0014,
    "footSinkM": 0,
    "maxQuatJumpDeg": 27.38,
    "footIntervals": {
      "L": [
        [
          0,
          1
        ],
        [
          38,
          39
        ]
      ],
      "R": [
        [
          37,
          39
        ]
      ]
    },
    "source": "Original Key-Pose Choreography (AnimStudio anatomicalLocal + plantFeet)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Key-posed deep head-duck evade + rising lunge riposte + foot-plant IK",
    "entryStance": "combat_guard",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      7,
      27
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 8,
        "note": "Unwind counter follow-through smoothly to neutral guard"
      },
      {
        "to": "sword_forward_thrust",
        "blendFrames": 5,
        "note": "Chain lunging thrust out of upright counter finish"
      }
    ],
    "tags": [
      "evasion",
      "duck",
      "counter",
      "original"
    ]
  },
  {
    "id": "hit_recoil_recovery",
    "glbPath": "assets/voxel-models/combat-v1/hit_recoil_recovery.glb",
    "peakPreviewFrame": 12,
    "duration": 1.2,
    "frames": 36,
    "rootDisp": [
      -0.023,
      -0.084,
      -0.382
    ],
    "tipRangeX": [
      -1.31,
      0.42
    ],
    "tipRangeY": [
      0.66,
      1.79
    ],
    "tipMaxZ": 0.78,
    "peakTipSpeed": 21.15,
    "peakTipFrame": 9,
    "tipArcSamples": [
      [
        -0.38,
        1.65,
        0.59
      ],
      [
        0.37,
        1.79,
        0.14
      ],
      [
        -0.23,
        1.36,
        0.56
      ],
      [
        -1.16,
        1,
        0.06
      ],
      [
        -1.31,
        1.07,
        -0.23
      ]
    ],
    "headDrop": 0.13,
    "minHipsY": 0.538,
    "yawSpanDeg": 82.7,
    "minSoleY": -0.0002,
    "footSlideM": 0.0005,
    "footSinkM": 0,
    "maxQuatJumpDeg": 24.69,
    "footIntervals": {
      "L": [
        [
          0,
          8
        ],
        [
          21,
          36
        ]
      ],
      "R": [
        [
          0,
          6
        ],
        [
          22,
          36
        ]
      ]
    },
    "source": "Quaternius UAL1 (Hit_Chest) + UAL2 (Idle_Shield_Break) + authored rear catch-step",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted recoil + lifted rear catch-step arc + recovery blend",
    "entryStance": "any_stagger",
    "exitStance": "combat_guard",
    "attackActiveFrames": [
      2,
      16
    ],
    "suitableTransitions": [
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Re-anchor chest & feet after backstep recovery"
      },
      {
        "to": "dodge_duck_counter",
        "blendFrames": 6,
        "note": "Sink directly from stagger into low defensive duck"
      }
    ],
    "tags": [
      "hit_react",
      "recoil",
      "recovery",
      "defensive"
    ]
  }
] as const;

export const COMBAT_TRANSITION_METRICS = [
  {
    "from": "combat_idle",
    "to": "combat_dash_forward",
    "blendFrames": 7,
    "blendSec": 0.233,
    "seamFrame": 29,
    "maxSeamQuatJumpDegPerFrame": 28.03,
    "maxRootVelDeltaMps": 1.17,
    "maxFootHeightDeltaM": 0.1916,
    "maxWeaponTipStepM": 0.544,
    "rationale": "Slow ramp-in blend prevents instant forward hip snap"
  },
  {
    "from": "combat_dash_forward",
    "to": "sword_horizontal_slash",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 28,
    "maxSeamQuatJumpDegPerFrame": 31.7,
    "maxRootVelDeltaMps": 1.21,
    "maxFootHeightDeltaM": 0.0626,
    "maxWeaponTipStepM": 1.02,
    "rationale": "Tight momentum-preserving blend launches cleave from dash crouch"
  },
  {
    "from": "sword_horizontal_slash",
    "to": "defense_high_parry",
    "blendFrames": 5,
    "blendSec": 0.167,
    "seamFrame": 36,
    "maxSeamQuatJumpDegPerFrame": 34.78,
    "maxRootVelDeltaMps": 1.47,
    "maxFootHeightDeltaM": 0.0163,
    "maxWeaponTipStepM": 0.905,
    "rationale": "Fast shoulder-to-elbow elevation blend keeps blade visible"
  },
  {
    "from": "defense_high_parry",
    "to": "sword_reverse_slash",
    "blendFrames": 4,
    "blendSec": 0.133,
    "seamFrame": 26,
    "maxSeamQuatJumpDegPerFrame": 48.67,
    "maxRootVelDeltaMps": 0.76,
    "maxFootHeightDeltaM": 0.0088,
    "maxWeaponTipStepM": 1.608,
    "rationale": "Snappy offensive counter transition off braced parry"
  },
  {
    "from": "dodge_duck_counter",
    "to": "combat_idle",
    "blendFrames": 8,
    "blendSec": 0.267,
    "seamFrame": 31,
    "maxSeamQuatJumpDegPerFrame": 15.33,
    "maxRootVelDeltaMps": 0.04,
    "maxFootHeightDeltaM": 0.0261,
    "maxWeaponTipStepM": 0.343,
    "rationale": "Longer settle blend avoids upright pop after deep duck lunge"
  },
  {
    "from": "sword_upward_slash",
    "to": "hit_recoil_recovery",
    "blendFrames": 3,
    "blendSec": 0.1,
    "seamFrame": 31,
    "maxSeamQuatJumpDegPerFrame": 21.76,
    "maxRootVelDeltaMps": 1.12,
    "maxFootHeightDeltaM": 0.0204,
    "maxWeaponTipStepM": 0.518,
    "rationale": "Crisp 3-frame hit-stun break preserves sharp impact readability"
  }
] as const;

export const PHASE19_DEMO_META = {
  fps: 30,
  frames: 180,
  duration: 6,
  fighterA: {
    glbPath: 'assets/voxel-models/duel-fighter-a-phase19-demo.glb',
    startPos: [-2.0965, 0, 0] as readonly [number, number, number],
    startYaw: 1.570796,
    footSlideM: 0.0012,
  },
  fighterB: {
    glbPath: 'assets/voxel-models/duel-fighter-b-phase19-demo.glb',
    startPos: [2.0965, 0, 0] as readonly [number, number, number],
    startYaw: -1.570796,
    footSlideM: 0.0011,
  },
  contacts: [
    {id: 'D1', frame: 44, label: 'Dash Slash vs Sidestep High Parry', bladeDist: 0.0129, chestSep: 1.6483},
    {id: 'D2', frame: 138, label: 'Forward Thrust vs Low Parry', bladeDist: 0.0246, chestSep: 1.3246},
  ],
  duckEvadeSample: {frame: 92, bladeDist: 1.0053, chestSep: 1.4529},
  minChestSep: 1.1987,
} as const;

const REGISTRY_BY_ID = new Map<string, CombatMotionEntry>(
  COMBAT_MOTION_REGISTRY.map((entry) => [entry.id, entry]),
);

/** Deterministic lookup by motion ID (never selects randomly). */
export function getCombatMotion(id: CombatMotionId): CombatMotionEntry {
  const found = REGISTRY_BY_ID.get(id);
  if (!found) throw new Error(`Unknown combat motion ID: ${id}`);
  return found;
}

/** Returns all library motions containing `tag` in canonical deterministic order. */
export function listCombatMotionsByTag(tag: CombatMotionTag): readonly CombatMotionEntry[] {
  return COMBAT_MOTION_REGISTRY.filter((entry) => entry.tags.includes(tag));
}

/** Resolves the adaptive crossfade blend window between two motions (never blindly constant). */
export function getRecommendedBlendFrames(fromId: CombatMotionId | 'combat_idle', toId: CombatMotionId | 'combat_idle'): number {
  const recorded = COMBAT_TRANSITION_METRICS.find((tr) => tr.from === fromId && tr.to === toId);
  if (recorded) return recorded.blendFrames;
  if (fromId !== 'combat_idle') {
    const src = REGISTRY_BY_ID.get(fromId);
    const match = src?.suitableTransitions.find((t) => t.to === toId);
    if (match) return match.blendFrames;
  }
  return toId === 'hit_recoil_recovery' ? 3 : 6;
}

/** Deterministically validates and assembles a choreography cue sheet from motion IDs. */
export function selectDeterministicSequence(ids: readonly CombatMotionId[]): ReadonlyArray<{
  readonly motion: CombatMotionEntry;
  readonly startFrame: number;
  readonly blendInFrames: number;
}> {
  let cursorFrame = 0;
  return ids.map((id, idx) => {
    const motion = getCombatMotion(id);
    const blendIn = idx === 0 ? 0 : getRecommendedBlendFrames(ids[idx - 1], id);
    const startFrame = Math.max(0, cursorFrame - blendIn);
    cursorFrame = startFrame + motion.frames;
    return {motion, startFrame, blendInFrames: blendIn};
  });
}















// === PHASE 20 MOTION LIBRARY V2 ADDITIONS ===
export type CombatMotionV2Id =
  | 'combat_dash_brake_pivot'
  | 'sword_diagonal_cleave'
  | 'parry_rip_counter'
  | 'dodge_duck_pass_step'
  | 'combat_pivot_turn_180'
  | 'aerial_jump_cleave';

export type CombatMotionV2Tag = CombatMotionTag | 'pivot' | 'aerial' | 'jump';

export type CombatMotionV2Entry = Omit<CombatMotionEntry, 'id' | 'tags'> & {
  readonly id: CombatMotionV2Id;
  readonly tags: readonly CombatMotionV2Tag[];
  readonly maxHipsY: number;
};

export const COMBAT_MOTION_REGISTRY_V2: readonly CombatMotionV2Entry[] = [
  {
    "id": "combat_dash_brake_pivot",
    "glbPath": "assets/voxel-models/combat-v2/combat_dash_brake_pivot.glb",
    "peakPreviewFrame": 26,
    "duration": 1.2,
    "frames": 36,
    "rootDisp": [
      0.069,
      -0.041,
      2.693
    ],
    "tipRangeX": [
      -1.67,
      1.13
    ],
    "tipRangeY": [
      0.39,
      1.54
    ],
    "tipMaxZ": 3.12,
    "peakTipSpeed": 65.12,
    "peakTipFrame": 9,
    "tipArcSamples": [
      [
        -1.24,
        1.11,
        0.16
      ],
      [
        -0.59,
        0.39,
        2.9
      ],
      [
        -1.62,
        0.77,
        1.72
      ],
      [
        0.75,
        0.75,
        2.11
      ],
      [
        0.01,
        1.54,
        2.6
      ]
    ],
    "headDrop": 0.703,
    "minHipsY": -0.083,
    "maxHipsY": 0.533,
    "yawSpanDeg": 56.7,
    "minSoleY": 0,
    "footSlideM": 0.0448,
    "footSinkM": 0,
    "maxQuatJumpDeg": 61.74,
    "footIntervals": {
      "L": [
        [
          12,
          16
        ]
      ],
      "R": [
        [
          12,
          16
        ],
        [
          27,
          28
        ]
      ]
    },
    "source": "Quaternius UAL2 (Sword_Dash + Slide_Start + Slide_Exit) + UAL1 Sword_Idle",
    "license": "CC0-1.0",
    "authoringMethod": "Sprint dash chained into heel-plant brake slide & coiled hip redirect",
    "entryStance": "combat_guard",
    "exitStance": "braked_coiled_lunge",
    "attackActiveFrames": [
      12,
      26
    ],
    "suitableTransitions": [
      {
        "to": "sword_diagonal_cleave",
        "blendFrames": 4,
        "note": "Launch upward-diagonal cleave straight from braked hip coil"
      },
      {
        "to": "sword_horizontal_slash",
        "blendFrames": 5,
        "note": "Explode laterally across from low brake stance"
      }
    ],
    "tags": [
      "locomotion",
      "dash",
      "footwork",
      "offensive"
    ]
  },
  {
    "id": "sword_diagonal_cleave",
    "glbPath": "assets/voxel-models/combat-v2/sword_diagonal_cleave.glb",
    "peakPreviewFrame": 13,
    "duration": 1,
    "frames": 30,
    "rootDisp": [
      0,
      0,
      0.46
    ],
    "tipRangeX": [
      -1.33,
      0.79
    ],
    "tipRangeY": [
      0.11,
      1.72
    ],
    "tipMaxZ": 1.8,
    "peakTipSpeed": 40.84,
    "peakTipFrame": 13,
    "tipArcSamples": [
      [
        -0.8,
        0.91,
        1.21
      ],
      [
        0.7,
        1.35,
        0.1
      ],
      [
        -1.33,
        0.11,
        1.34
      ],
      [
        -1.18,
        0.32,
        1.34
      ],
      [
        -0.82,
        0.89,
        1.66
      ]
    ],
    "headDrop": 0.18,
    "minHipsY": 0.492,
    "maxHipsY": 0.642,
    "yawSpanDeg": 63.8,
    "minSoleY": 0.0012,
    "footSlideM": 0.0132,
    "footSinkM": 0,
    "maxQuatJumpDeg": 51.45,
    "footIntervals": {
      "L": [
        [
          29,
          30
        ]
      ],
      "R": [
        [
          0,
          2
        ],
        [
          28,
          30
        ]
      ]
    },
    "source": "KayKit Character Animations 1.1 (Melee_1H_Attack_Slice_Diagonal)",
    "license": "CC0-1.0",
    "authoringMethod": "Retargeted diagonal cleave + athletic step lunge + floor clamp",
    "entryStance": "combat_guard",
    "exitStance": "forward_lunge_guard",
    "attackActiveFrames": [
      8,
      19
    ],
    "suitableTransitions": [
      {
        "to": "defense_low_parry",
        "blendFrames": 5,
        "note": "Drop weight down off diagonal finish into low brace"
      },
      {
        "to": "hit_recoil_recovery",
        "blendFrames": 3,
        "note": "Deflected heavy clash recoil"
      }
    ],
    "tags": [
      "attack",
      "slash",
      "heavy",
      "offensive"
    ]
  },
  {
    "id": "parry_rip_counter",
    "glbPath": "assets/voxel-models/combat-v2/parry_rip_counter.glb",
    "peakPreviewFrame": 20,
    "duration": 1.07,
    "frames": 32,
    "rootDisp": [
      0,
      0,
      0.379
    ],
    "tipRangeX": [
      -1.2,
      -0.19
    ],
    "tipRangeY": [
      0.48,
      1.07
    ],
    "tipMaxZ": 1.51,
    "peakTipSpeed": 12.62,
    "peakTipFrame": 1,
    "tipArcSamples": [
      [
        -0.8,
        1.06,
        1.04
      ],
      [
        -0.82,
        1.07,
        0.91
      ],
      [
        -0.23,
        0.77,
        1.3
      ],
      [
        -0.71,
        0.73,
        1.51
      ],
      [
        -0.8,
        1.06,
        1.42
      ]
    ],
    "headDrop": 0.232,
    "minHipsY": 0.432,
    "maxHipsY": 0.624,
    "yawSpanDeg": 0,
    "minSoleY": 0.0014,
    "footSlideM": 0.0316,
    "footSinkM": 0,
    "maxQuatJumpDeg": 50.34,
    "footIntervals": {
      "L": [
        [
          2,
          4
        ],
        [
          27,
          33
        ]
      ],
      "R": [
        [
          2,
          4
        ],
        [
          10,
          12
        ],
        [
          30,
          33
        ]
      ]
    },
    "source": "KayKit Character Animations 1.1 (Melee_Block_Hit -> Melee_Block_Attack)",
    "license": "CC0-1.0",
    "authoringMethod": "Chained block recoil straight into forward riposte cleave",
    "entryStance": "high_parry_guard",
    "exitStance": "forward_riposte_guard",
    "attackActiveFrames": [
      14,
      24
    ],
    "suitableTransitions": [
      {
        "to": "dodge_duck_pass_step",
        "blendFrames": 5,
        "note": "Sink from riposte follow-through directly under counter strike"
      },
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Snap guard back high after riposte extension"
      }
    ],
    "tags": [
      "defense",
      "parry",
      "counter",
      "offensive"
    ]
  },
  {
    "id": "dodge_duck_pass_step",
    "glbPath": "assets/voxel-models/combat-v2/dodge_duck_pass_step.glb",
    "peakPreviewFrame": 10,
    "duration": 1.4,
    "frames": 42,
    "rootDisp": [
      0.12,
      -0.06,
      2.86
    ],
    "tipRangeX": [
      -1.25,
      0.66
    ],
    "tipRangeY": [
      0.2,
      1.95
    ],
    "tipMaxZ": 3.04,
    "peakTipSpeed": 7.24,
    "peakTipFrame": 4,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.41,
        0.22,
        0.66
      ],
      [
        0.45,
        0.55,
        1.44
      ],
      [
        0.65,
        1.55,
        2.08
      ],
      [
        0.28,
        1.95,
        3.04
      ]
    ],
    "headDrop": 0.542,
    "minHipsY": 0.221,
    "maxHipsY": 0.53,
    "yawSpanDeg": 352.1,
    "minSoleY": 0,
    "footSlideM": 0.0239,
    "footSinkM": 0,
    "maxQuatJumpDeg": 16.03,
    "footIntervals": {
      "L": [
        [
          0,
          3
        ]
      ],
      "R": []
    },
    "source": "Original Key-Pose Choreography (AnimStudio anatomicalLocal + lifted pass steps)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Key-posed deep head duck + lateral flank surge + 180-deg pivot step",
    "entryStance": "combat_guard",
    "exitStance": "turned_combat_guard",
    "attackActiveFrames": [
      5,
      36
    ],
    "suitableTransitions": [
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Brace upward parry immediately upon completing 180-deg flank turn"
      },
      {
        "to": "sword_reverse_slash",
        "blendFrames": 5,
        "note": "Counter-cut back across newly switched side"
      }
    ],
    "tags": [
      "evasion",
      "duck",
      "sidestep",
      "footwork",
      "original"
    ]
  },
  {
    "id": "combat_pivot_turn_180",
    "glbPath": "assets/voxel-models/combat-v2/combat_pivot_turn_180.glb",
    "peakPreviewFrame": 22,
    "duration": 1.3,
    "frames": 39,
    "rootDisp": [
      -0.04,
      -0.08,
      0.12
    ],
    "tipRangeX": [
      -1.25,
      0.28
    ],
    "tipRangeY": [
      1.1,
      2
    ],
    "tipMaxZ": 0.81,
    "peakTipSpeed": 11.71,
    "peakTipFrame": 4,
    "tipArcSamples": [
      [
        -1.25,
        1.1,
        0.16
      ],
      [
        -0.05,
        1.97,
        0.27
      ],
      [
        -0.17,
        1.99,
        0.43
      ],
      [
        0.16,
        1.99,
        0.34
      ],
      [
        0.28,
        1.96,
        0
      ]
    ],
    "headDrop": 0.088,
    "minHipsY": 0.45,
    "maxHipsY": 0.53,
    "yawSpanDeg": 179.1,
    "minSoleY": 0,
    "footSlideM": 0.005,
    "footSinkM": 0,
    "maxQuatJumpDeg": 16.09,
    "footIntervals": {
      "L": [
        [
          0,
          1
        ]
      ],
      "R": [
        [
          0,
          1
        ]
      ]
    },
    "source": "Original Key-Pose Choreography (AnimStudio 2-step pivot footwork)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Chest-led 180-deg pivot with alternating lifted R/L feet",
    "entryStance": "combat_guard",
    "exitStance": "turned_combat_guard",
    "attackActiveFrames": [
      6,
      34
    ],
    "suitableTransitions": [
      {
        "to": "aerial_jump_cleave",
        "blendFrames": 5,
        "note": "Sink straight from turn foot-plant into explosive jump takeoff"
      },
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Raise high guard immediately after facing threat"
      }
    ],
    "tags": [
      "locomotion",
      "footwork",
      "pivot",
      "original"
    ]
  },
  {
    "id": "aerial_jump_cleave",
    "glbPath": "assets/voxel-models/combat-v2/aerial_jump_cleave.glb",
    "peakPreviewFrame": 28,
    "duration": 1.8,
    "frames": 54,
    "rootDisp": [
      -0.003,
      0.009,
      2.103
    ],
    "tipRangeX": [
      -1.25,
      -0.09
    ],
    "tipRangeY": [
      0.08,
      3.53
    ],
    "tipMaxZ": 3.58,
    "peakTipSpeed": 24.99,
    "peakTipFrame": 50,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        -0.49,
        1.53,
        1.87
      ],
      [
        -0.6,
        3.34,
        2.26
      ],
      [
        -0.11,
        0.49,
        3.11
      ],
      [
        -1.22,
        1.13,
        2.28
      ]
    ],
    "headDrop": 0.358,
    "minHipsY": 0.454,
    "maxHipsY": 2.118,
    "yawSpanDeg": 44.4,
    "minSoleY": 0.0002,
    "footSlideM": 0.0006,
    "footSinkM": 0,
    "maxQuatJumpDeg": 59.17,
    "footIntervals": {
      "L": [
        [
          0,
          1
        ],
        [
          52,
          54
        ]
      ],
      "R": [
        [
          0,
          1
        ],
        [
          52,
          54
        ]
      ]
    },
    "source": "Quaternius UAL2 (NinjaJump_Start/Land) + KayKit (Melee_1H_Attack_Jump_Chop)",
    "license": "CC0-1.0",
    "authoringMethod": "Ballistic leap with airborne foot-unlock, aerial cleave, & landing squat compression",
    "entryStance": "coiled_takeoff",
    "exitStance": "compressed_landing_ready",
    "attackActiveFrames": [
      16,
      36
    ],
    "suitableTransitions": [
      {
        "to": "sword_upward_slash",
        "blendFrames": 5,
        "note": "Explode straight up from landing squat compression into rising cleave"
      },
      {
        "to": "combat_idle",
        "blendFrames": 7,
        "note": "Recover posture cleanly from landing brace"
      }
    ],
    "tags": [
      "attack",
      "aerial",
      "jump",
      "heavy",
      "offensive"
    ]
  }
] as const;

export function getCombatMotionV2(id: CombatMotionV2Id): CombatMotionV2Entry {
  const found = COMBAT_MOTION_REGISTRY_V2.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown V2 combat motion ID: ${id}`);
  return found;
}









// === PHASE 20B REVISED MOTION LIBRARY V2B ADDITIONS ===
export type CombatMotionV2BId =
  | 'combat_dash_brake_pivot_v2b'
  | 'dodge_duck_pass_step_v2b'
  | 'combat_pivot_turn_180_v2b'
  | 'aerial_jump_cleave_v2b';

export type CombatMotionV2BEntry = Omit<CombatMotionV2Entry, 'id'> & {
  readonly id: CombatMotionV2BId;
  readonly maxKneeDeg: number;
};

export const COMBAT_MOTION_REGISTRY_V2B: readonly CombatMotionV2BEntry[] = [
  {
    "id": "combat_dash_brake_pivot_v2b",
    "glbPath": "assets/voxel-models/combat-v2b/combat_dash_brake_pivot_v2b.glb",
    "peakPreviewFrame": 26,
    "duration": 1.2,
    "frames": 36,
    "rootDisp": [
      0.053,
      -0.07,
      2.644
    ],
    "tipRangeX": [
      -1.62,
      0.95
    ],
    "tipRangeY": [
      0.39,
      1.48
    ],
    "tipMaxZ": 3.17,
    "peakTipSpeed": 71.3,
    "peakTipFrame": 10,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        0.95,
        0.52,
        2.06
      ],
      [
        -1.57,
        0.97,
        1.47
      ],
      [
        0.75,
        0.87,
        2.09
      ],
      [
        -0.04,
        1.48,
        2.54
      ]
    ],
    "headDrop": 0.642,
    "minHipsY": 0.005,
    "maxHipsY": 0.537,
    "yawSpanDeg": 85,
    "minSoleY": 0.002,
    "footSlideM": 0.0539,
    "footSinkM": 0,
    "maxKneeDeg": 126,
    "maxQuatJumpDeg": 58.25,
    "footIntervals": {
      "L": [
        [
          2,
          3
        ]
      ],
      "R": [
        [
          2,
          3
        ],
        [
          14,
          18
        ]
      ]
    },
    "source": "Phase 20B revised: Quaternius UAL2 (Sword_Dash + Slide_Start/Exit) + UAL1 Sword_Idle",
    "license": "CC0-1.0",
    "authoringMethod": "Acceleration-smoothed dash brake with clamped knee flexion (<=124deg) and seated support sole",
    "entryStance": "combat_guard",
    "exitStance": "braked_coiled_lunge",
    "attackActiveFrames": [
      12,
      26
    ],
    "suitableTransitions": [
      {
        "to": "sword_diagonal_cleave",
        "blendFrames": 5,
        "note": "Launch upward-diagonal cleave from grounded brake coil"
      }
    ],
    "tags": [
      "locomotion",
      "dash",
      "footwork",
      "offensive"
    ]
  },
  {
    "id": "dodge_duck_pass_step_v2b",
    "glbPath": "assets/voxel-models/combat-v2b/dodge_duck_pass_step_v2b.glb",
    "peakPreviewFrame": 10,
    "duration": 1.4,
    "frames": 42,
    "rootDisp": [
      0.12,
      -0.146,
      2.8
    ],
    "tipRangeX": [
      -1.25,
      0.61
    ],
    "tipRangeY": [
      0.34,
      1.86
    ],
    "tipMaxZ": 3.17,
    "peakTipSpeed": 15.24,
    "peakTipFrame": 36,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        -0.44,
        0.35,
        0.7
      ],
      [
        0.36,
        0.55,
        1.39
      ],
      [
        0.61,
        1.42,
        2.01
      ],
      [
        0.28,
        1.86,
        2.98
      ]
    ],
    "headDrop": 0.448,
    "minHipsY": 0.278,
    "maxHipsY": 0.532,
    "yawSpanDeg": 312.7,
    "minSoleY": 0.002,
    "footSlideM": 0.1803,
    "footSinkM": 0,
    "maxKneeDeg": 132.1,
    "maxQuatJumpDeg": 50.91,
    "footIntervals": {
      "L": [
        [
          0,
          11
        ],
        [
          20,
          24
        ],
        [
          32,
          34
        ]
      ],
      "R": []
    },
    "source": "Phase 20B revised: Original Key-Pose Choreography (AnimStudio anatomicalLocal)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Clamped knee flexion duck + lifted flank steps + seated pivot foot",
    "entryStance": "combat_guard",
    "exitStance": "turned_combat_guard",
    "attackActiveFrames": [
      5,
      36
    ],
    "suitableTransitions": [
      {
        "to": "defense_high_parry",
        "blendFrames": 5,
        "note": "Brace upward parry upon completing 180-deg flank pass"
      }
    ],
    "tags": [
      "evasion",
      "duck",
      "sidestep",
      "footwork",
      "original"
    ]
  },
  {
    "id": "combat_pivot_turn_180_v2b",
    "glbPath": "assets/voxel-models/combat-v2b/combat_pivot_turn_180_v2b.glb",
    "peakPreviewFrame": 22,
    "duration": 1.3,
    "frames": 39,
    "rootDisp": [
      -0.04,
      -0.143,
      0.12
    ],
    "tipRangeX": [
      -1.25,
      0.28
    ],
    "tipRangeY": [
      1.11,
      1.94
    ],
    "tipMaxZ": 0.79,
    "peakTipSpeed": 11.17,
    "peakTipFrame": 4,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        -0.05,
        1.87,
        0.27
      ],
      [
        -0.15,
        1.91,
        0.43
      ],
      [
        0.16,
        1.94,
        0.34
      ],
      [
        0.28,
        1.9,
        0
      ]
    ],
    "headDrop": 0.15,
    "minHipsY": 0.373,
    "maxHipsY": 0.532,
    "yawSpanDeg": 179.1,
    "minSoleY": 0.002,
    "footSlideM": 0.032,
    "footSinkM": 0,
    "maxKneeDeg": 125.4,
    "maxQuatJumpDeg": 13.57,
    "footIntervals": {
      "L": [
        [
          0,
          11
        ]
      ],
      "R": [
        [
          0,
          1
        ],
        [
          22,
          27
        ],
        [
          32,
          34
        ],
        [
          38,
          39
        ]
      ]
    },
    "source": "Phase 20B revised: Original Key-Pose Choreography (AnimStudio 2-step pivot footwork)",
    "license": "Internal/Project-Original",
    "authoringMethod": "Seated support pivot foot with lifted alternating R/L steps",
    "entryStance": "combat_guard",
    "exitStance": "turned_combat_guard",
    "attackActiveFrames": [
      6,
      34
    ],
    "suitableTransitions": [
      {
        "to": "aerial_jump_cleave_v2b",
        "blendFrames": 6,
        "note": "Compress straight into ballistic aerial jump takeoff"
      }
    ],
    "tags": [
      "locomotion",
      "footwork",
      "pivot",
      "original"
    ]
  },
  {
    "id": "aerial_jump_cleave_v2b",
    "glbPath": "assets/voxel-models/combat-v2b/aerial_jump_cleave_v2b.glb",
    "peakPreviewFrame": 28,
    "duration": 1.8,
    "frames": 54,
    "rootDisp": [
      -0.003,
      0.008,
      2.029
    ],
    "tipRangeX": [
      -1.25,
      0
    ],
    "tipRangeY": [
      -0.22,
      3.75
    ],
    "tipMaxZ": 3.26,
    "peakTipSpeed": 26,
    "peakTipFrame": 4,
    "tipArcSamples": [
      [
        -1.25,
        1.11,
        0.16
      ],
      [
        -0.48,
        1.3,
        1.71
      ],
      [
        -0.6,
        3.58,
        1.88
      ],
      [
        -0.01,
        0.06,
        3.02
      ],
      [
        -1.22,
        1.13,
        2.21
      ]
    ],
    "headDrop": 0.545,
    "minHipsY": 0.253,
    "maxHipsY": 1.961,
    "yawSpanDeg": 44.4,
    "minSoleY": 0.002,
    "footSlideM": 0.0337,
    "footSinkM": 0,
    "maxKneeDeg": 133,
    "maxQuatJumpDeg": 62.49,
    "footIntervals": {
      "L": [
        [
          0,
          1
        ],
        [
          51,
          54
        ]
      ],
      "R": [
        [
          0,
          1
        ],
        [
          51,
          54
        ]
      ]
    },
    "source": "Phase 20B revised: Quaternius UAL2 (NinjaJump_Start/Land) + KayKit (Melee_1H_Attack_Jump_Chop)",
    "license": "CC0-1.0",
    "authoringMethod": "Constant-horizontal ballistic leap with airborne foot unlock, parabolic apex, & seated landing squat",
    "entryStance": "coiled_takeoff",
    "exitStance": "compressed_landing_ready",
    "attackActiveFrames": [
      16,
      35
    ],
    "suitableTransitions": [
      {
        "to": "sword_upward_slash",
        "blendFrames": 6,
        "note": "Explode straight up from grounded landing compression into rising cleave"
      }
    ],
    "tags": [
      "attack",
      "aerial",
      "jump",
      "heavy",
      "offensive"
    ]
  }
] as const;

export function getCombatMotionV2B(id: CombatMotionV2BId): CombatMotionV2BEntry {
  const found = COMBAT_MOTION_REGISTRY_V2B.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown V2B combat motion ID: ${id}`);
  return found;
}
