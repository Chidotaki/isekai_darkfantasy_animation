/**
 * AUTO-GENERATED Reusable Quaternius CC0 Retargeted Animation Library
 * Source: assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf (CC0 1.0 Universal)
 * Generator: scripts/retarget-quaternius.mjs
 *
 * Sequences:
 *   - kairyuWalkStop : Tachibana Kairyu (Walk_Loop -> Idle_Loop, 3.0s, 90 frames)
 *   - yuuSitStand    : Asakura Yuu (Sitting_Enter -> Sitting_Idle_Loop -> Sitting_Exit, 4.0s, 120 frames)
 *   - kairyuJogStop  : Tachibana Kairyu (Jog_Fwd_Loop -> Idle_Loop, 3.0s, 90 frames)
 */
import type {CharacterV1Id, MinecraftCharacterPose} from '../characterV1';

export type RetargetLibraryFrame = {
  readonly frame: number;
  readonly time: number;
  readonly phase: string;
  readonly rootZ: number;
  readonly pelvisOffsetY: number;
  readonly pelvisOffsetX: number;
  readonly pelvisYaw: number;
  readonly torso: readonly [number, number, number];
  readonly head: readonly [number, number, number];
  readonly armR: readonly [number, number, number];
  readonly armL: readonly [number, number, number];
  readonly thighR: readonly [number, number, number];
  readonly thighL: readonly [number, number, number];
  readonly kneeR: number;
  readonly kneeL: number;
};

export type RetargetSequence = {
  readonly id: string;
  readonly character: CharacterV1Id;
  readonly clipsUsed: readonly string[];
  readonly fps: number;
  readonly totalFrames: number;
  readonly metrics: Readonly<Record<string, number>>;
  readonly frames: readonly RetargetLibraryFrame[];
};

export const QUATERNIUS_LIBRARY_PROVENANCE = {
  pack: 'Quaternius Universal Animation Library (Standard Free Edition)',
  url: 'https://quaternius.com/packs/universalanimationlibrary.html',
  license: 'CC0 1.0 Universal (Public Domain)',
  sourceFile: 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf',
} as const;

export const RETARGET_SEQUENCES = {
  kairyuWalkStop: {
  "id": "kairyu-walk-stop",
  "character": "tachibana-kairyu",
  "clipsUsed": [
    "Walk_Loop",
    "Idle_Loop"
  ],
  "fps": 30,
  "totalFrames": 90,
  "metrics": {
    "totalDistanceM": 1.177,
    "maxStanceDriftMm": 0.049,
    "minFootYmm": -0.051
  },
  "frames": [
    {
      "frame": 0,
      "time": 0,
      "phase": "Walk_Loop",
      "rootZ": -0.88,
      "pelvisOffsetY": -0.0322,
      "pelvisOffsetX": -0.0137,
      "pelvisYaw": 0.2248,
      "torso": [
        -0.0306,
        0.0622,
        -0.0107
      ],
      "head": [
        -0.0067,
        -0.1813,
        0.0004
      ],
      "armR": [
        -0.3946,
        0,
        -0.1794
      ],
      "armL": [
        0.0192,
        0,
        0.1108
      ],
      "thighR": [
        0.1993,
        0,
        0.0315
      ],
      "thighL": [
        -0.4667,
        0,
        -0.0221
      ],
      "kneeR": 0.21,
      "kneeL": 0.1567
    },
    {
      "frame": 1,
      "time": 0.0333,
      "phase": "Walk_Loop",
      "rootZ": -0.8647,
      "pelvisOffsetY": -0.0354,
      "pelvisOffsetX": -0.011,
      "pelvisYaw": 0.2244,
      "torso": [
        -0.0286,
        0.071,
        -0.0104
      ],
      "head": [
        -0.0072,
        -0.1889,
        -0.0001
      ],
      "armR": [
        -0.4156,
        0,
        -0.1854
      ],
      "armL": [
        0.0227,
        0,
        0.1115
      ],
      "thighR": [
        0.2544,
        0,
        0.0346
      ],
      "thighL": [
        -0.5125,
        0,
        -0.0277
      ],
      "kneeR": 0.149,
      "kneeL": 0.2761
    },
    {
      "frame": 2,
      "time": 0.0667,
      "phase": "Walk_Loop",
      "rootZ": -0.8599,
      "pelvisOffsetY": -0.0368,
      "pelvisOffsetX": -0.0082,
      "pelvisYaw": 0.2236,
      "torso": [
        -0.0256,
        0.0758,
        -0.0099
      ],
      "head": [
        -0.0077,
        -0.193,
        -0.0008
      ],
      "armR": [
        -0.4228,
        0,
        -0.1878
      ],
      "armL": [
        0.0231,
        0,
        0.1118
      ],
      "thighR": [
        0.2678,
        0,
        0.0342
      ],
      "thighL": [
        -0.5239,
        0,
        -0.0306
      ],
      "kneeR": 0.1377,
      "kneeL": 0.3467
    },
    {
      "frame": 3,
      "time": 0.1,
      "phase": "Walk_Loop",
      "rootZ": -0.8559,
      "pelvisOffsetY": -0.0364,
      "pelvisOffsetX": -0.0052,
      "pelvisYaw": 0.2224,
      "torso": [
        -0.0221,
        0.0768,
        -0.0092
      ],
      "head": [
        -0.0082,
        -0.1937,
        -0.0017
      ],
      "armR": [
        -0.4155,
        0,
        -0.1866
      ],
      "armL": [
        0.0189,
        0,
        0.1118
      ],
      "thighR": [
        0.2349,
        0,
        0.0297
      ],
      "thighL": [
        -0.5115,
        0,
        -0.0315
      ],
      "kneeR": 0.1889,
      "kneeL": 0.3842
    },
    {
      "frame": 4,
      "time": 0.1333,
      "phase": "Walk_Loop",
      "rootZ": -0.8525,
      "pelvisOffsetY": -0.0364,
      "pelvisOffsetX": -0.0021,
      "pelvisYaw": 0.2207,
      "torso": [
        -0.0181,
        0.0744,
        -0.0082
      ],
      "head": [
        -0.0088,
        -0.1915,
        -0.0028
      ],
      "armR": [
        -0.3934,
        0,
        -0.1815
      ],
      "armL": [
        0.0089,
        0,
        0.1114
      ],
      "thighR": [
        0.1559,
        0,
        0.0213
      ],
      "thighL": [
        -0.4827,
        0,
        -0.031
      ],
      "kneeR": 0.3043,
      "kneeL": 0.3988
    },
    {
      "frame": 5,
      "time": 0.1667,
      "phase": "Walk_Loop",
      "rootZ": -0.8496,
      "pelvisOffsetY": -0.0304,
      "pelvisOffsetX": 0.0009,
      "pelvisYaw": 0.2187,
      "torso": [
        -0.0142,
        0.069,
        -0.0071
      ],
      "head": [
        -0.0095,
        -0.1867,
        -0.0043
      ],
      "armR": [
        -0.357,
        0,
        -0.1725
      ],
      "armL": [
        -0.0073,
        0,
        0.1106
      ],
      "thighR": [
        0.0355,
        0,
        0.0095
      ],
      "thighL": [
        -0.4411,
        0,
        -0.0297
      ],
      "kneeR": 0.4746,
      "kneeL": 0.3954
    },
    {
      "frame": 6,
      "time": 0.2,
      "phase": "Walk_Loop",
      "rootZ": -0.8233,
      "pelvisOffsetY": -0.023,
      "pelvisOffsetX": 0.0039,
      "pelvisYaw": 0.2163,
      "torso": [
        -0.0112,
        0.0608,
        -0.0058
      ],
      "head": [
        -0.0105,
        -0.1795,
        -0.0062
      ],
      "armR": [
        -0.3051,
        0,
        -0.1608
      ],
      "armL": [
        -0.0316,
        0,
        0.109
      ],
      "thighR": [
        -0.0922,
        0,
        -0.0031
      ],
      "thighL": [
        -0.3843,
        0,
        -0.0274
      ],
      "kneeR": 0.6323,
      "kneeL": 0.3693
    },
    {
      "frame": 7,
      "time": 0.2333,
      "phase": "Walk_Loop",
      "rootZ": -0.7954,
      "pelvisOffsetY": -0.0159,
      "pelvisOffsetX": 0.0068,
      "pelvisYaw": 0.2136,
      "torso": [
        -0.0092,
        0.0518,
        -0.0045
      ],
      "head": [
        -0.0115,
        -0.1718,
        -0.0084
      ],
      "armR": [
        -0.2508,
        0,
        -0.1497
      ],
      "armL": [
        -0.0596,
        0,
        0.107
      ],
      "thighR": [
        -0.2079,
        0,
        -0.0152
      ],
      "thighL": [
        -0.3184,
        0,
        -0.0247
      ],
      "kneeR": 0.7577,
      "kneeL": 0.3292
    },
    {
      "frame": 8,
      "time": 0.2667,
      "phase": "Walk_Loop",
      "rootZ": -0.7666,
      "pelvisOffsetY": -0.0097,
      "pelvisOffsetX": 0.0095,
      "pelvisYaw": 0.2107,
      "torso": [
        -0.0086,
        0.0425,
        -0.0033
      ],
      "head": [
        -0.0122,
        -0.1636,
        -0.0106
      ],
      "armR": [
        -0.1971,
        0,
        -0.1395
      ],
      "armL": [
        -0.0904,
        0,
        0.1046
      ],
      "thighR": [
        -0.3163,
        0,
        -0.0273
      ],
      "thighL": [
        -0.2462,
        0,
        -0.0218
      ],
      "kneeR": 0.76,
      "kneeL": 0.2784
    },
    {
      "frame": 9,
      "time": 0.3,
      "phase": "Walk_Loop",
      "rootZ": -0.738,
      "pelvisOffsetY": -0.0052,
      "pelvisOffsetX": 0.0121,
      "pelvisYaw": 0.2076,
      "torso": [
        -0.0092,
        0.0328,
        -0.0022
      ],
      "head": [
        -0.0121,
        -0.1553,
        -0.0129
      ],
      "armR": [
        -0.1459,
        0,
        -0.1307
      ],
      "armL": [
        -0.1237,
        0,
        0.1019
      ],
      "thighR": [
        -0.4203,
        0,
        -0.0399
      ],
      "thighL": [
        -0.1737,
        0,
        -0.0192
      ],
      "kneeR": 0.76,
      "kneeL": 0.2249
    },
    {
      "frame": 10,
      "time": 0.3333,
      "phase": "Walk_Loop",
      "rootZ": -0.7114,
      "pelvisOffsetY": -0.0028,
      "pelvisOffsetX": 0.0145,
      "pelvisYaw": 0.2043,
      "torso": [
        -0.0112,
        0.023,
        -0.0013
      ],
      "head": [
        -0.0113,
        -0.1468,
        -0.0151
      ],
      "armR": [
        -0.0986,
        0,
        -0.1232
      ],
      "armL": [
        -0.1588,
        0,
        0.0989
      ],
      "thighR": [
        -0.5207,
        0,
        -0.0531
      ],
      "thighL": [
        -0.1098,
        0,
        -0.0173
      ],
      "kneeR": 0.76,
      "kneeL": 0.1815
    },
    {
      "frame": 11,
      "time": 0.3667,
      "phase": "Walk_Loop",
      "rootZ": -0.6908,
      "pelvisOffsetY": -0.0027,
      "pelvisOffsetX": 0.0164,
      "pelvisYaw": 0.201,
      "torso": [
        -0.0145,
        0.0132,
        -0.0007
      ],
      "head": [
        -0.0098,
        -0.1382,
        -0.0171
      ],
      "armR": [
        -0.0574,
        0,
        -0.1181
      ],
      "armL": [
        -0.1961,
        0,
        0.096
      ],
      "thighR": [
        -0.6082,
        0,
        -0.0659
      ],
      "thighL": [
        -0.0769,
        0,
        -0.0176
      ],
      "kneeR": 0.76,
      "kneeL": 0.1806
    },
    {
      "frame": 12,
      "time": 0.4,
      "phase": "Walk_Loop",
      "rootZ": -0.6739,
      "pelvisOffsetY": -0.0039,
      "pelvisOffsetX": 0.0179,
      "pelvisYaw": 0.1976,
      "torso": [
        -0.0184,
        0.0034,
        -0.0003
      ],
      "head": [
        -0.0079,
        -0.1297,
        -0.019
      ],
      "armR": [
        -0.0205,
        0,
        -0.1137
      ],
      "armL": [
        -0.2339,
        0,
        0.093
      ],
      "thighR": [
        -0.6783,
        0,
        -0.0775
      ],
      "thighL": [
        -0.0632,
        0,
        -0.019
      ],
      "kneeR": 0.76,
      "kneeL": 0.2068
    },
    {
      "frame": 13,
      "time": 0.4333,
      "phase": "Walk_Loop",
      "rootZ": -0.6594,
      "pelvisOffsetY": -0.0062,
      "pelvisOffsetX": 0.0189,
      "pelvisYaw": 0.1942,
      "torso": [
        -0.0225,
        -0.0062,
        0
      ],
      "head": [
        -0.0059,
        -0.1213,
        -0.0208
      ],
      "armR": [
        0.0123,
        0,
        -0.1101
      ],
      "armL": [
        -0.2721,
        0,
        0.0899
      ],
      "thighR": [
        -0.7258,
        0,
        -0.0866
      ],
      "thighL": [
        -0.0616,
        0,
        -0.0209
      ],
      "kneeR": 0.76,
      "kneeL": 0.2497
    },
    {
      "frame": 14,
      "time": 0.4667,
      "phase": "Walk_Loop",
      "rootZ": -0.6461,
      "pelvisOffsetY": -0.0094,
      "pelvisOffsetX": 0.0194,
      "pelvisYaw": 0.1908,
      "torso": [
        -0.0267,
        -0.0157,
        0.0001
      ],
      "head": [
        -0.0039,
        -0.113,
        -0.0224
      ],
      "armR": [
        0.0411,
        0,
        -0.1071
      ],
      "armL": [
        -0.3102,
        0,
        0.0869
      ],
      "thighR": [
        -0.7469,
        0,
        -0.09
      ],
      "thighL": [
        -0.0651,
        0,
        -0.0228
      ],
      "kneeR": 0.76,
      "kneeL": 0.2995
    },
    {
      "frame": 15,
      "time": 0.5,
      "phase": "Walk_Loop",
      "rootZ": -0.6329,
      "pelvisOffsetY": -0.013,
      "pelvisOffsetX": 0.0194,
      "pelvisYaw": 0.1876,
      "torso": [
        -0.0308,
        -0.025,
        0.0001
      ],
      "head": [
        -0.002,
        -0.1048,
        -0.0238
      ],
      "armR": [
        0.0662,
        0,
        -0.1047
      ],
      "armL": [
        -0.348,
        0,
        0.0839
      ],
      "thighR": [
        -0.7392,
        0,
        -0.09
      ],
      "thighL": [
        -0.0675,
        0,
        -0.0243
      ],
      "kneeR": 0.7279,
      "kneeL": 0.3472
    },
    {
      "frame": 16,
      "time": 0.5333,
      "phase": "Walk_Loop",
      "rootZ": -0.6182,
      "pelvisOffsetY": -0.0167,
      "pelvisOffsetX": 0.0187,
      "pelvisYaw": 0.1845,
      "torso": [
        -0.0339,
        -0.0338,
        0.0001
      ],
      "head": [
        -0.0008,
        -0.0971,
        -0.0249
      ],
      "armR": [
        0.0859,
        0,
        -0.103
      ],
      "armL": [
        -0.3843,
        0,
        0.0815
      ],
      "thighR": [
        -0.6907,
        0,
        -0.0835
      ],
      "thighL": [
        -0.0605,
        0,
        -0.0244
      ],
      "kneeR": 0.6045,
      "kneeL": 0.3812
    },
    {
      "frame": 17,
      "time": 0.5667,
      "phase": "Walk_Loop",
      "rootZ": -0.6017,
      "pelvisOffsetY": -0.0203,
      "pelvisOffsetX": 0.0176,
      "pelvisYaw": 0.1817,
      "torso": [
        -0.0362,
        -0.0421,
        0.0002
      ],
      "head": [
        -0.0002,
        -0.0897,
        -0.0259
      ],
      "armR": [
        0.1024,
        0,
        -0.1017
      ],
      "armL": [
        -0.4188,
        0,
        0.0795
      ],
      "thighR": [
        -0.6244,
        0,
        -0.074
      ],
      "thighL": [
        -0.0441,
        0,
        -0.0235
      ],
      "kneeR": 0.4682,
      "kneeL": 0.4024
    },
    {
      "frame": 18,
      "time": 0.6,
      "phase": "Walk_Loop",
      "rootZ": -0.583,
      "pelvisOffsetY": -0.0238,
      "pelvisOffsetX": 0.0161,
      "pelvisYaw": 0.1791,
      "torso": [
        -0.0373,
        -0.0498,
        0.0004
      ],
      "head": [
        -0.0005,
        -0.0828,
        -0.0267
      ],
      "armR": [
        0.1158,
        0,
        -0.1006
      ],
      "armL": [
        -0.451,
        0,
        0.0777
      ],
      "thighR": [
        -0.5458,
        0,
        -0.0639
      ],
      "thighL": [
        -0.0164,
        0,
        -0.0216
      ],
      "kneeR": 0.3238,
      "kneeL": 0.4082
    },
    {
      "frame": 19,
      "time": 0.6333,
      "phase": "Walk_Loop",
      "rootZ": -0.5615,
      "pelvisOffsetY": -0.0273,
      "pelvisOffsetX": 0.0142,
      "pelvisYaw": 0.1767,
      "torso": [
        -0.0371,
        -0.057,
        0.0007
      ],
      "head": [
        -0.0015,
        -0.0765,
        -0.0273
      ],
      "armR": [
        0.1262,
        0,
        -0.0998
      ],
      "armL": [
        -0.48,
        0,
        0.0764
      ],
      "thighR": [
        -0.4722,
        0,
        -0.0551
      ],
      "thighL": [
        0.0252,
        0,
        -0.0183
      ],
      "kneeR": 0.1946,
      "kneeL": 0.3948
    },
    {
      "frame": 20,
      "time": 0.6667,
      "phase": "Walk_Loop",
      "rootZ": -0.5367,
      "pelvisOffsetY": -0.031,
      "pelvisOffsetX": 0.0121,
      "pelvisYaw": 0.1747,
      "torso": [
        -0.0357,
        -0.0634,
        0.0012
      ],
      "head": [
        -0.0033,
        -0.0708,
        -0.0278
      ],
      "armR": [
        0.1338,
        0,
        -0.0992
      ],
      "armL": [
        -0.5052,
        0,
        0.0755
      ],
      "thighR": [
        -0.4319,
        0,
        -0.0498
      ],
      "thighL": [
        0.0839,
        0,
        -0.0136
      ],
      "kneeR": 0.1224,
      "kneeL": 0.3574
    },
    {
      "frame": 21,
      "time": 0.7,
      "phase": "Walk_Loop",
      "rootZ": -0.531,
      "pelvisOffsetY": -0.0321,
      "pelvisOffsetX": 0.0095,
      "pelvisYaw": 0.1733,
      "torso": [
        -0.0328,
        -0.0681,
        0.0018
      ],
      "head": [
        -0.006,
        -0.0666,
        -0.0278
      ],
      "armR": [
        0.1373,
        0,
        -0.0989
      ],
      "armL": [
        -0.5208,
        0,
        0.0754
      ],
      "thighR": [
        -0.4929,
        0,
        -0.0542
      ],
      "thighL": [
        0.0971,
        0,
        -0.0117
      ],
      "kneeR": 0.2653,
      "kneeL": 0.3494
    },
    {
      "frame": 22,
      "time": 0.7333,
      "phase": "Walk_Loop",
      "rootZ": -0.5204,
      "pelvisOffsetY": -0.0338,
      "pelvisOffsetX": 0.0067,
      "pelvisYaw": 0.1723,
      "torso": [
        -0.0293,
        -0.0712,
        0.0025
      ],
      "head": [
        -0.0089,
        -0.0637,
        -0.0276
      ],
      "armR": [
        0.138,
        0,
        -0.0989
      ],
      "armL": [
        -0.5264,
        0,
        0.0753
      ],
      "thighR": [
        -0.5108,
        0,
        -0.0541
      ],
      "thighL": [
        0.1254,
        0,
        -0.0087
      ],
      "kneeR": 0.3457,
      "kneeL": 0.3269
    },
    {
      "frame": 23,
      "time": 0.7667,
      "phase": "Walk_Loop",
      "rootZ": -0.5104,
      "pelvisOffsetY": -0.0368,
      "pelvisOffsetX": 0.0037,
      "pelvisYaw": 0.1718,
      "torso": [
        -0.0254,
        -0.0725,
        0.0031
      ],
      "head": [
        -0.0115,
        -0.0626,
        -0.027
      ],
      "armR": [
        0.1348,
        0,
        -0.0995
      ],
      "armL": [
        -0.5197,
        0,
        0.0753
      ],
      "thighR": [
        -0.5009,
        0,
        -0.051
      ],
      "thighL": [
        0.1423,
        0,
        -0.006
      ],
      "kneeR": 0.3869,
      "kneeL": 0.3265
    },
    {
      "frame": 24,
      "time": 0.8,
      "phase": "Walk_Loop",
      "rootZ": -0.5019,
      "pelvisOffsetY": -0.0356,
      "pelvisOffsetX": 0.0007,
      "pelvisYaw": 0.1721,
      "torso": [
        -0.0214,
        -0.0718,
        0.0035
      ],
      "head": [
        -0.0134,
        -0.0633,
        -0.0262
      ],
      "armR": [
        0.1271,
        0,
        -0.1009
      ],
      "armL": [
        -0.4994,
        0,
        0.075
      ],
      "thighR": [
        -0.4732,
        0,
        -0.0459
      ],
      "thighL": [
        0.1246,
        0,
        -0.0051
      ],
      "kneeR": 0.4031,
      "kneeL": 0.3763
    },
    {
      "frame": 25,
      "time": 0.8333,
      "phase": "Walk_Loop",
      "rootZ": -0.4781,
      "pelvisOffsetY": -0.0293,
      "pelvisOffsetX": -0.0024,
      "pelvisYaw": 0.1733,
      "torso": [
        -0.0174,
        -0.0692,
        0.0039
      ],
      "head": [
        -0.014,
        -0.0659,
        -0.0249
      ],
      "armR": [
        0.1146,
        0,
        -0.103
      ],
      "armL": [
        -0.4646,
        0,
        0.0742
      ],
      "thighR": [
        -0.4323,
        0,
        -0.0396
      ],
      "thighL": [
        0.0529,
        0,
        -0.0071
      ],
      "kneeR": 0.4004,
      "kneeL": 0.4965
    },
    {
      "frame": 26,
      "time": 0.8667,
      "phase": "Walk_Loop",
      "rootZ": -0.4521,
      "pelvisOffsetY": -0.022,
      "pelvisOffsetX": -0.0055,
      "pelvisYaw": 0.1757,
      "torso": [
        -0.0142,
        -0.0646,
        0.0038
      ],
      "head": [
        -0.0125,
        -0.0702,
        -0.0231
      ],
      "armR": [
        0.0954,
        0,
        -0.1061
      ],
      "armL": [
        -0.4136,
        0,
        0.0742
      ],
      "thighR": [
        -0.3755,
        0,
        -0.032
      ],
      "thighL": [
        -0.0611,
        0,
        -0.0113
      ],
      "kneeR": 0.3735,
      "kneeL": 0.6386
    },
    {
      "frame": 27,
      "time": 0.9,
      "phase": "Walk_Loop",
      "rootZ": -0.4246,
      "pelvisOffsetY": -0.0151,
      "pelvisOffsetX": -0.0085,
      "pelvisYaw": 0.1788,
      "torso": [
        -0.0119,
        -0.0591,
        0.0034
      ],
      "head": [
        -0.0103,
        -0.0753,
        -0.021
      ],
      "armR": [
        0.0726,
        0,
        -0.1095
      ],
      "armL": [
        -0.3594,
        0,
        0.0751
      ],
      "thighR": [
        -0.3094,
        0,
        -0.0239
      ],
      "thighL": [
        -0.1785,
        0,
        -0.0158
      ],
      "kneeR": 0.3316,
      "kneeL": 0.76
    },
    {
      "frame": 28,
      "time": 0.9333,
      "phase": "Walk_Loop",
      "rootZ": -0.3961,
      "pelvisOffsetY": -0.009,
      "pelvisOffsetX": -0.0113,
      "pelvisYaw": 0.1824,
      "torso": [
        -0.0107,
        -0.0529,
        0.0027
      ],
      "head": [
        -0.0076,
        -0.0809,
        -0.0187
      ],
      "armR": [
        0.0466,
        0,
        -0.1132
      ],
      "armL": [
        -0.3054,
        0,
        0.0767
      ],
      "thighR": [
        -0.236,
        0,
        -0.0155
      ],
      "thighL": [
        -0.2986,
        0,
        -0.0209
      ],
      "kneeR": 0.2771,
      "kneeL": 0.76
    },
    {
      "frame": 29,
      "time": 0.9667,
      "phase": "Walk_Loop",
      "rootZ": -0.3678,
      "pelvisOffsetY": -0.0045,
      "pelvisOffsetX": -0.014,
      "pelvisYaw": 0.1864,
      "torso": [
        -0.0107,
        -0.0459,
        0.0016
      ],
      "head": [
        -0.0049,
        -0.087,
        -0.0162
      ],
      "armR": [
        0.0177,
        0,
        -0.1171
      ],
      "armL": [
        -0.2538,
        0,
        0.079
      ],
      "thighR": [
        -0.1606,
        0,
        -0.0072
      ],
      "thighL": [
        -0.4196,
        0,
        -0.0269
      ],
      "kneeR": 0.217,
      "kneeL": 0.76
    },
    {
      "frame": 30,
      "time": 1,
      "phase": "Walk_Loop",
      "rootZ": -0.3409,
      "pelvisOffsetY": -0.0021,
      "pelvisOffsetX": -0.0163,
      "pelvisYaw": 0.1908,
      "torso": [
        -0.0117,
        -0.0383,
        0.0003
      ],
      "head": [
        -0.0027,
        -0.0935,
        -0.0138
      ],
      "armR": [
        -0.0138,
        0,
        -0.121
      ],
      "armL": [
        -0.2062,
        0,
        0.0819
      ],
      "thighR": [
        -0.0909,
        0,
        0.0005
      ],
      "thighL": [
        -0.5379,
        0,
        -0.0342
      ],
      "kneeR": 0.1626,
      "kneeL": 0.76
    },
    {
      "frame": 31,
      "time": 1.0333,
      "phase": "Walk_Loop",
      "rootZ": -0.3196,
      "pelvisOffsetY": -0.0019,
      "pelvisOffsetX": -0.0182,
      "pelvisYaw": 0.1955,
      "torso": [
        -0.0141,
        -0.0298,
        -0.0013
      ],
      "head": [
        -0.0016,
        -0.1006,
        -0.0114
      ],
      "armR": [
        -0.0485,
        0,
        -0.1254
      ],
      "armL": [
        -0.1657,
        0,
        0.0857
      ],
      "thighR": [
        -0.0495,
        0,
        0.006
      ],
      "thighL": [
        -0.6349,
        0,
        -0.0418
      ],
      "kneeR": 0.1471,
      "kneeL": 0.76
    },
    {
      "frame": 32,
      "time": 1.0667,
      "phase": "Walk_Loop",
      "rootZ": -0.3021,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0196,
      "pelvisYaw": 0.2002,
      "torso": [
        -0.0169,
        -0.0209,
        -0.003
      ],
      "head": [
        -0.001,
        -0.1081,
        -0.0086
      ],
      "armR": [
        -0.0849,
        0,
        -0.1299
      ],
      "armL": [
        -0.1294,
        0,
        0.0896
      ],
      "thighR": [
        -0.0306,
        0,
        0.0097
      ],
      "thighL": [
        -0.7087,
        0,
        -0.0487
      ],
      "kneeR": 0.1643,
      "kneeL": 0.76
    },
    {
      "frame": 33,
      "time": 1.1,
      "phase": "Walk_Loop",
      "rootZ": -0.2872,
      "pelvisOffsetY": -0.005,
      "pelvisOffsetX": -0.0206,
      "pelvisYaw": 0.2048,
      "torso": [
        -0.02,
        -0.0116,
        -0.0046
      ],
      "head": [
        -0.0007,
        -0.1161,
        -0.0061
      ],
      "armR": [
        -0.1228,
        0,
        -0.1346
      ],
      "armL": [
        -0.0973,
        0,
        0.0933
      ],
      "thighR": [
        -0.0257,
        0,
        0.0121
      ],
      "thighL": [
        -0.7564,
        0,
        -0.0536
      ],
      "kneeR": 0.2021,
      "kneeL": 0.76
    },
    {
      "frame": 34,
      "time": 1.1333,
      "phase": "Walk_Loop",
      "rootZ": -0.2731,
      "pelvisOffsetY": -0.0078,
      "pelvisOffsetX": -0.0211,
      "pelvisYaw": 0.2093,
      "torso": [
        -0.0232,
        -0.0018,
        -0.0061
      ],
      "head": [
        -0.0008,
        -0.1246,
        -0.0039
      ],
      "armR": [
        -0.162,
        0,
        -0.1394
      ],
      "armL": [
        -0.0692,
        0,
        0.0969
      ],
      "thighR": [
        -0.0266,
        0,
        0.0139
      ],
      "thighL": [
        -0.7759,
        0,
        -0.0553
      ],
      "kneeR": 0.2489,
      "kneeL": 0.76
    },
    {
      "frame": 35,
      "time": 1.1667,
      "phase": "Walk_Loop",
      "rootZ": -0.2587,
      "pelvisOffsetY": -0.0113,
      "pelvisOffsetX": -0.0211,
      "pelvisYaw": 0.2135,
      "torso": [
        -0.0262,
        0.0082,
        -0.0076
      ],
      "head": [
        -0.0011,
        -0.1334,
        -0.0022
      ],
      "armR": [
        -0.2022,
        0,
        -0.1444
      ],
      "armL": [
        -0.0448,
        0,
        0.1003
      ],
      "thighR": [
        -0.0255,
        0,
        0.0154
      ],
      "thighL": [
        -0.7664,
        0,
        -0.053
      ],
      "kneeR": 0.2934,
      "kneeL": 0.735
    },
    {
      "frame": 36,
      "time": 1.2,
      "phase": "Walk_Loop",
      "rootZ": -0.242,
      "pelvisOffsetY": -0.0149,
      "pelvisOffsetX": -0.0204,
      "pelvisYaw": 0.2171,
      "torso": [
        -0.0286,
        0.0187,
        -0.0087
      ],
      "head": [
        -0.002,
        -0.1427,
        -0.001
      ],
      "armR": [
        -0.2427,
        0,
        -0.1504
      ],
      "armL": [
        -0.026,
        0,
        0.1032
      ],
      "thighR": [
        -0.0124,
        0,
        0.0171
      ],
      "thighL": [
        -0.7171,
        0,
        -0.0458
      ],
      "kneeR": 0.3213,
      "kneeL": 0.613
    },
    {
      "frame": 37,
      "time": 1.2333,
      "phase": "Walk_Loop",
      "rootZ": -0.2231,
      "pelvisOffsetY": -0.0186,
      "pelvisOffsetX": -0.0193,
      "pelvisYaw": 0.2202,
      "torso": [
        -0.0302,
        0.0294,
        -0.0095
      ],
      "head": [
        -0.0032,
        -0.1522,
        -0.0001
      ],
      "armR": [
        -0.2829,
        0,
        -0.1568
      ],
      "armL": [
        -0.0104,
        0,
        0.1057
      ],
      "thighR": [
        0.0122,
        0,
        0.0192
      ],
      "thighL": [
        -0.6509,
        0,
        -0.0378
      ],
      "kneeR": 0.3335,
      "kneeL": 0.4796
    },
    {
      "frame": 38,
      "time": 1.2667,
      "phase": "Walk_Loop",
      "rootZ": -0.2014,
      "pelvisOffsetY": -0.0224,
      "pelvisOffsetX": -0.0178,
      "pelvisYaw": 0.2225,
      "torso": [
        -0.031,
        0.0402,
        -0.0101
      ],
      "head": [
        -0.0045,
        -0.1619,
        0.0004
      ],
      "armR": [
        -0.3222,
        0,
        -0.1637
      ],
      "armL": [
        0.0022,
        0,
        0.1078
      ],
      "thighR": [
        0.0515,
        0,
        0.0219
      ],
      "thighL": [
        -0.5741,
        0,
        -0.03
      ],
      "kneeR": 0.3253,
      "kneeL": 0.3411
    },
    {
      "frame": 39,
      "time": 1.3,
      "phase": "Walk_Loop",
      "rootZ": -0.1758,
      "pelvisOffsetY": -0.0267,
      "pelvisOffsetX": -0.0159,
      "pelvisYaw": 0.2241,
      "torso": [
        -0.0311,
        0.0512,
        -0.0105
      ],
      "head": [
        -0.0058,
        -0.1716,
        0.0005
      ],
      "armR": [
        -0.3598,
        0,
        -0.1713
      ],
      "armL": [
        0.012,
        0,
        0.1095
      ],
      "thighR": [
        0.1111,
        0,
        0.0258
      ],
      "thighL": [
        -0.5038,
        0,
        -0.0241
      ],
      "kneeR": 0.2884,
      "kneeL": 0.2203
    },
    {
      "frame": 40,
      "time": 1.3333,
      "phase": "Walk_Loop",
      "rootZ": -0.1452,
      "pelvisOffsetY": -0.0322,
      "pelvisOffsetX": -0.0137,
      "pelvisYaw": 0.2248,
      "torso": [
        -0.0306,
        0.0622,
        -0.0107
      ],
      "head": [
        -0.0067,
        -0.1813,
        0.0004
      ],
      "armR": [
        -0.3946,
        0,
        -0.1794
      ],
      "armL": [
        0.0192,
        0,
        0.1108
      ],
      "thighR": [
        0.1993,
        0,
        0.0315
      ],
      "thighL": [
        -0.4667,
        0,
        -0.0221
      ],
      "kneeR": 0.21,
      "kneeL": 0.1567
    },
    {
      "frame": 41,
      "time": 1.3667,
      "phase": "Walk_Loop",
      "rootZ": -0.1299,
      "pelvisOffsetY": -0.0354,
      "pelvisOffsetX": -0.011,
      "pelvisYaw": 0.2244,
      "torso": [
        -0.0286,
        0.071,
        -0.0104
      ],
      "head": [
        -0.0072,
        -0.1889,
        -0.0001
      ],
      "armR": [
        -0.4156,
        0,
        -0.1854
      ],
      "armL": [
        0.0227,
        0,
        0.1115
      ],
      "thighR": [
        0.2544,
        0,
        0.0346
      ],
      "thighL": [
        -0.5125,
        0,
        -0.0277
      ],
      "kneeR": 0.149,
      "kneeL": 0.2761
    },
    {
      "frame": 42,
      "time": 1.4,
      "phase": "Walk_Loop",
      "rootZ": -0.1252,
      "pelvisOffsetY": -0.0368,
      "pelvisOffsetX": -0.0082,
      "pelvisYaw": 0.2236,
      "torso": [
        -0.0256,
        0.0758,
        -0.0099
      ],
      "head": [
        -0.0077,
        -0.193,
        -0.0008
      ],
      "armR": [
        -0.4228,
        0,
        -0.1878
      ],
      "armL": [
        0.0231,
        0,
        0.1118
      ],
      "thighR": [
        0.2678,
        0,
        0.0342
      ],
      "thighL": [
        -0.5239,
        0,
        -0.0306
      ],
      "kneeR": 0.1377,
      "kneeL": 0.3467
    },
    {
      "frame": 43,
      "time": 1.4333,
      "phase": "Walk_Loop",
      "rootZ": -0.1212,
      "pelvisOffsetY": -0.0364,
      "pelvisOffsetX": -0.0052,
      "pelvisYaw": 0.2224,
      "torso": [
        -0.0221,
        0.0768,
        -0.0092
      ],
      "head": [
        -0.0082,
        -0.1937,
        -0.0017
      ],
      "armR": [
        -0.4155,
        0,
        -0.1866
      ],
      "armL": [
        0.0189,
        0,
        0.1118
      ],
      "thighR": [
        0.2349,
        0,
        0.0297
      ],
      "thighL": [
        -0.5115,
        0,
        -0.0315
      ],
      "kneeR": 0.1889,
      "kneeL": 0.3842
    },
    {
      "frame": 44,
      "time": 1.4667,
      "phase": "Walk_Loop",
      "rootZ": -0.1177,
      "pelvisOffsetY": -0.0364,
      "pelvisOffsetX": -0.0021,
      "pelvisYaw": 0.2207,
      "torso": [
        -0.0181,
        0.0744,
        -0.0082
      ],
      "head": [
        -0.0088,
        -0.1915,
        -0.0028
      ],
      "armR": [
        -0.3934,
        0,
        -0.1815
      ],
      "armL": [
        0.0089,
        0,
        0.1114
      ],
      "thighR": [
        0.1559,
        0,
        0.0213
      ],
      "thighL": [
        -0.4827,
        0,
        -0.031
      ],
      "kneeR": 0.3043,
      "kneeL": 0.3988
    },
    {
      "frame": 45,
      "time": 1.5,
      "phase": "Walk_Loop",
      "rootZ": -0.1148,
      "pelvisOffsetY": -0.0304,
      "pelvisOffsetX": 0.0009,
      "pelvisYaw": 0.2187,
      "torso": [
        -0.0142,
        0.069,
        -0.0071
      ],
      "head": [
        -0.0095,
        -0.1867,
        -0.0043
      ],
      "armR": [
        -0.357,
        0,
        -0.1725
      ],
      "armL": [
        -0.0073,
        0,
        0.1106
      ],
      "thighR": [
        0.0355,
        0,
        0.0095
      ],
      "thighL": [
        -0.4411,
        0,
        -0.0297
      ],
      "kneeR": 0.4746,
      "kneeL": 0.3954
    },
    {
      "frame": 46,
      "time": 1.5333,
      "phase": "Walk_Loop",
      "rootZ": -0.0885,
      "pelvisOffsetY": -0.023,
      "pelvisOffsetX": 0.0039,
      "pelvisYaw": 0.2163,
      "torso": [
        -0.0112,
        0.0608,
        -0.0058
      ],
      "head": [
        -0.0105,
        -0.1795,
        -0.0062
      ],
      "armR": [
        -0.3051,
        0,
        -0.1608
      ],
      "armL": [
        -0.0316,
        0,
        0.109
      ],
      "thighR": [
        -0.0922,
        0,
        -0.0031
      ],
      "thighL": [
        -0.3843,
        0,
        -0.0274
      ],
      "kneeR": 0.6323,
      "kneeL": 0.3693
    },
    {
      "frame": 47,
      "time": 1.5667,
      "phase": "Walk_Loop",
      "rootZ": -0.0607,
      "pelvisOffsetY": -0.0159,
      "pelvisOffsetX": 0.0068,
      "pelvisYaw": 0.2136,
      "torso": [
        -0.0092,
        0.0518,
        -0.0045
      ],
      "head": [
        -0.0115,
        -0.1718,
        -0.0084
      ],
      "armR": [
        -0.2508,
        0,
        -0.1497
      ],
      "armL": [
        -0.0596,
        0,
        0.107
      ],
      "thighR": [
        -0.2079,
        0,
        -0.0152
      ],
      "thighL": [
        -0.3184,
        0,
        -0.0247
      ],
      "kneeR": 0.7577,
      "kneeL": 0.3292
    },
    {
      "frame": 48,
      "time": 1.6,
      "phase": "Walk_Loop",
      "rootZ": -0.0318,
      "pelvisOffsetY": -0.0097,
      "pelvisOffsetX": 0.0095,
      "pelvisYaw": 0.2107,
      "torso": [
        -0.0086,
        0.0425,
        -0.0033
      ],
      "head": [
        -0.0122,
        -0.1636,
        -0.0106
      ],
      "armR": [
        -0.1971,
        0,
        -0.1395
      ],
      "armL": [
        -0.0904,
        0,
        0.1046
      ],
      "thighR": [
        -0.3163,
        0,
        -0.0273
      ],
      "thighL": [
        -0.2462,
        0,
        -0.0218
      ],
      "kneeR": 0.76,
      "kneeL": 0.2784
    },
    {
      "frame": 49,
      "time": 1.6333,
      "phase": "Walk_Loop",
      "rootZ": -0.0032,
      "pelvisOffsetY": -0.0052,
      "pelvisOffsetX": 0.0121,
      "pelvisYaw": 0.2076,
      "torso": [
        -0.0092,
        0.0328,
        -0.0022
      ],
      "head": [
        -0.0121,
        -0.1553,
        -0.0129
      ],
      "armR": [
        -0.1459,
        0,
        -0.1307
      ],
      "armL": [
        -0.1237,
        0,
        0.1019
      ],
      "thighR": [
        -0.4203,
        0,
        -0.0399
      ],
      "thighL": [
        -0.1737,
        0,
        -0.0192
      ],
      "kneeR": 0.76,
      "kneeL": 0.2249
    },
    {
      "frame": 50,
      "time": 1.6667,
      "phase": "Walk_Loop",
      "rootZ": 0.0234,
      "pelvisOffsetY": -0.0028,
      "pelvisOffsetX": 0.0145,
      "pelvisYaw": 0.2043,
      "torso": [
        -0.0112,
        0.023,
        -0.0013
      ],
      "head": [
        -0.0113,
        -0.1468,
        -0.0151
      ],
      "armR": [
        -0.0986,
        0,
        -0.1232
      ],
      "armL": [
        -0.1588,
        0,
        0.0989
      ],
      "thighR": [
        -0.5207,
        0,
        -0.0531
      ],
      "thighL": [
        -0.1098,
        0,
        -0.0173
      ],
      "kneeR": 0.76,
      "kneeL": 0.1815
    },
    {
      "frame": 51,
      "time": 1.7,
      "phase": "Walk_Loop",
      "rootZ": 0.044,
      "pelvisOffsetY": -0.0027,
      "pelvisOffsetX": 0.0164,
      "pelvisYaw": 0.201,
      "torso": [
        -0.0145,
        0.0132,
        -0.0007
      ],
      "head": [
        -0.0098,
        -0.1382,
        -0.0171
      ],
      "armR": [
        -0.0574,
        0,
        -0.1181
      ],
      "armL": [
        -0.1961,
        0,
        0.096
      ],
      "thighR": [
        -0.6082,
        0,
        -0.0659
      ],
      "thighL": [
        -0.0769,
        0,
        -0.0176
      ],
      "kneeR": 0.76,
      "kneeL": 0.1806
    },
    {
      "frame": 52,
      "time": 1.7333,
      "phase": "Walk_Loop",
      "rootZ": 0.0609,
      "pelvisOffsetY": -0.0039,
      "pelvisOffsetX": 0.0179,
      "pelvisYaw": 0.1976,
      "torso": [
        -0.0184,
        0.0034,
        -0.0003
      ],
      "head": [
        -0.0079,
        -0.1297,
        -0.019
      ],
      "armR": [
        -0.0205,
        0,
        -0.1137
      ],
      "armL": [
        -0.2339,
        0,
        0.093
      ],
      "thighR": [
        -0.6783,
        0,
        -0.0775
      ],
      "thighL": [
        -0.0632,
        0,
        -0.019
      ],
      "kneeR": 0.76,
      "kneeL": 0.2068
    },
    {
      "frame": 53,
      "time": 1.7667,
      "phase": "Walk_Loop",
      "rootZ": 0.0754,
      "pelvisOffsetY": -0.0062,
      "pelvisOffsetX": 0.0189,
      "pelvisYaw": 0.1942,
      "torso": [
        -0.0225,
        -0.0062,
        0
      ],
      "head": [
        -0.0059,
        -0.1213,
        -0.0208
      ],
      "armR": [
        0.0123,
        0,
        -0.1101
      ],
      "armL": [
        -0.2721,
        0,
        0.0899
      ],
      "thighR": [
        -0.7258,
        0,
        -0.0866
      ],
      "thighL": [
        -0.0616,
        0,
        -0.0209
      ],
      "kneeR": 0.76,
      "kneeL": 0.2497
    },
    {
      "frame": 54,
      "time": 1.8,
      "phase": "Walk_Loop",
      "rootZ": 0.0887,
      "pelvisOffsetY": -0.0094,
      "pelvisOffsetX": 0.0194,
      "pelvisYaw": 0.1908,
      "torso": [
        -0.0267,
        -0.0157,
        0.0001
      ],
      "head": [
        -0.0039,
        -0.113,
        -0.0224
      ],
      "armR": [
        0.0411,
        0,
        -0.1071
      ],
      "armL": [
        -0.3102,
        0,
        0.0869
      ],
      "thighR": [
        -0.7469,
        0,
        -0.09
      ],
      "thighL": [
        -0.0651,
        0,
        -0.0228
      ],
      "kneeR": 0.76,
      "kneeL": 0.2995
    },
    {
      "frame": 55,
      "time": 1.8333,
      "phase": "Walk_Loop",
      "rootZ": 0.1019,
      "pelvisOffsetY": -0.013,
      "pelvisOffsetX": 0.0194,
      "pelvisYaw": 0.1876,
      "torso": [
        -0.0308,
        -0.025,
        0.0001
      ],
      "head": [
        -0.002,
        -0.1048,
        -0.0238
      ],
      "armR": [
        0.0662,
        0,
        -0.1047
      ],
      "armL": [
        -0.348,
        0,
        0.0839
      ],
      "thighR": [
        -0.7392,
        0,
        -0.09
      ],
      "thighL": [
        -0.0675,
        0,
        -0.0243
      ],
      "kneeR": 0.7279,
      "kneeL": 0.3472
    },
    {
      "frame": 56,
      "time": 1.8667,
      "phase": "STOP_BLEND",
      "rootZ": 0.1162,
      "pelvisOffsetY": -0.0166,
      "pelvisOffsetX": 0.0187,
      "pelvisYaw": 0.1841,
      "torso": [
        -0.0338,
        -0.0337,
        0.0001
      ],
      "head": [
        -0.0008,
        -0.0969,
        -0.0248
      ],
      "armR": [
        0.0858,
        0,
        -0.103
      ],
      "armL": [
        -0.3837,
        0,
        0.0816
      ],
      "thighR": [
        -0.689,
        0,
        -0.0835
      ],
      "thighL": [
        -0.0607,
        0,
        -0.0243
      ],
      "kneeR": 0.6032,
      "kneeL": 0.3806
    },
    {
      "frame": 57,
      "time": 1.9,
      "phase": "STOP_BLEND",
      "rootZ": 0.1299,
      "pelvisOffsetY": -0.0194,
      "pelvisOffsetX": 0.0172,
      "pelvisYaw": 0.1781,
      "torso": [
        -0.0354,
        -0.0413,
        0.0002
      ],
      "head": [
        -0.0006,
        -0.088,
        -0.0254
      ],
      "armR": [
        0.1009,
        0,
        -0.1019
      ],
      "armL": [
        -0.4128,
        0,
        0.0805
      ],
      "thighR": [
        -0.6113,
        0,
        -0.0738
      ],
      "thighL": [
        -0.0464,
        0,
        -0.0223
      ],
      "kneeR": 0.46,
      "kneeL": 0.3968
    },
    {
      "frame": 58,
      "time": 1.9333,
      "phase": "STOP_BLEND",
      "rootZ": 0.1427,
      "pelvisOffsetY": -0.0212,
      "pelvisOffsetX": 0.0152,
      "pelvisYaw": 0.1697,
      "torso": [
        -0.0351,
        -0.0472,
        0.0004
      ],
      "head": [
        -0.0016,
        -0.0785,
        -0.0254
      ],
      "armR": [
        0.111,
        0,
        -0.1012
      ],
      "armL": [
        -0.4333,
        0,
        0.0804
      ],
      "thighR": [
        -0.5149,
        0,
        -0.064
      ],
      "thighL": [
        -0.0239,
        0,
        -0.0185
      ],
      "kneeR": 0.3096,
      "kneeL": 0.3931
    },
    {
      "frame": 59,
      "time": 1.9667,
      "phase": "STOP_BLEND",
      "rootZ": 0.1541,
      "pelvisOffsetY": -0.0217,
      "pelvisOffsetX": 0.0126,
      "pelvisYaw": 0.1593,
      "torso": [
        -0.0327,
        -0.0514,
        0.0008
      ],
      "head": [
        -0.0035,
        -0.0691,
        -0.0248
      ],
      "armR": [
        0.1161,
        0,
        -0.1011
      ],
      "armL": [
        -0.4438,
        0,
        0.0817
      ],
      "thighR": [
        -0.4214,
        0,
        -0.0561
      ],
      "thighL": [
        0.0069,
        0,
        -0.0127
      ],
      "kneeR": 0.1806,
      "kneeL": 0.3676
    },
    {
      "frame": 60,
      "time": 2,
      "phase": "STOP_BLEND",
      "rootZ": 0.164,
      "pelvisOffsetY": -0.021,
      "pelvisOffsetX": 0.01,
      "pelvisYaw": 0.1474,
      "torso": [
        -0.0286,
        -0.0535,
        0.0013
      ],
      "head": [
        -0.0061,
        -0.06,
        -0.0237
      ],
      "armR": [
        0.1168,
        0,
        -0.1014
      ],
      "armL": [
        -0.4439,
        0,
        0.084
      ],
      "thighR": [
        -0.3577,
        0,
        -0.0521
      ],
      "thighL": [
        0.0459,
        0,
        -0.0055
      ],
      "kneeR": 0.1115,
      "kneeL": 0.3201
    },
    {
      "frame": 61,
      "time": 2.0333,
      "phase": "STOP_BLEND",
      "rootZ": 0.1705,
      "pelvisOffsetY": -0.0179,
      "pelvisOffsetX": 0.0071,
      "pelvisYaw": 0.1347,
      "torso": [
        -0.023,
        -0.0529,
        0.0018
      ],
      "head": [
        -0.0092,
        -0.052,
        -0.022
      ],
      "armR": [
        0.1127,
        0,
        -0.1022
      ],
      "armL": [
        -0.4294,
        0,
        0.0876
      ],
      "thighR": [
        -0.3732,
        0,
        -0.0564
      ],
      "thighL": [
        0.0402,
        0,
        -0.0006
      ],
      "kneeR": 0.2177,
      "kneeL": 0.2977
    },
    {
      "frame": 62,
      "time": 2.0667,
      "phase": "STOP_BLEND",
      "rootZ": 0.1744,
      "pelvisOffsetY": -0.0148,
      "pelvisOffsetX": 0.0044,
      "pelvisYaw": 0.1212,
      "torso": [
        -0.0169,
        -0.05,
        0.0024
      ],
      "head": [
        -0.012,
        -0.045,
        -0.02
      ],
      "armR": [
        0.1061,
        0,
        -0.1036
      ],
      "armL": [
        -0.4022,
        0,
        0.0918
      ],
      "thighR": [
        -0.3458,
        0,
        -0.0569
      ],
      "thighL": [
        0.0415,
        0,
        0.0051
      ],
      "kneeR": 0.2581,
      "kneeL": 0.2644
    },
    {
      "frame": 63,
      "time": 2.1,
      "phase": "STOP_BLEND",
      "rootZ": 0.1765,
      "pelvisOffsetY": -0.0121,
      "pelvisOffsetX": 0.002,
      "pelvisYaw": 0.1072,
      "torso": [
        -0.0108,
        -0.0452,
        0.0028
      ],
      "head": [
        -0.014,
        -0.0393,
        -0.0176
      ],
      "armR": [
        0.0973,
        0,
        -0.1055
      ],
      "armL": [
        -0.3637,
        0,
        0.0965
      ],
      "thighR": [
        -0.2952,
        0,
        -0.0554
      ],
      "thighL": [
        0.0303,
        0,
        0.0105
      ],
      "kneeR": 0.2601,
      "kneeL": 0.247
    },
    {
      "frame": 64,
      "time": 2.1333,
      "phase": "STOP_BLEND",
      "rootZ": 0.1774,
      "pelvisOffsetY": -0.0094,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0.0932,
      "torso": [
        -0.0051,
        -0.0388,
        0.003
      ],
      "head": [
        -0.015,
        -0.0345,
        -0.0151
      ],
      "armR": [
        0.0875,
        0,
        -0.1081
      ],
      "armL": [
        -0.3168,
        0,
        0.1013
      ],
      "thighR": [
        -0.2347,
        0,
        -0.0531
      ],
      "thighL": [
        -0.003,
        0,
        0.0145
      ],
      "kneeR": 0.2406,
      "kneeL": 0.2558
    },
    {
      "frame": 65,
      "time": 2.1667,
      "phase": "STOP_BLEND",
      "rootZ": 0.2069,
      "pelvisOffsetY": -0.0056,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.0794,
      "torso": [
        -0.0002,
        -0.0317,
        0.0032
      ],
      "head": [
        -0.0146,
        -0.0304,
        -0.0124
      ],
      "armR": [
        0.078,
        0,
        -0.1109
      ],
      "armL": [
        -0.2653,
        0,
        0.1063
      ],
      "thighR": [
        -0.1718,
        0,
        -0.051
      ],
      "thighL": [
        -0.058,
        0,
        0.0171
      ],
      "kneeR": 0.209,
      "kneeL": 0.2881
    },
    {
      "frame": 66,
      "time": 2.2,
      "phase": "STOP_BLEND",
      "rootZ": 0.2333,
      "pelvisOffsetY": -0.0032,
      "pelvisOffsetX": -0.0024,
      "pelvisYaw": 0.0661,
      "torso": [
        0.0035,
        -0.0242,
        0.003
      ],
      "head": [
        -0.0129,
        -0.0265,
        -0.0098
      ],
      "armR": [
        0.0697,
        0,
        -0.114
      ],
      "armL": [
        -0.2128,
        0,
        0.1118
      ],
      "thighR": [
        -0.1098,
        0,
        -0.0491
      ],
      "thighL": [
        -0.1164,
        0,
        0.0191
      ],
      "kneeR": 0.1689,
      "kneeL": 0.3086
    },
    {
      "frame": 67,
      "time": 2.2333,
      "phase": "STOP_BLEND",
      "rootZ": 0.2554,
      "pelvisOffsetY": -0.0021,
      "pelvisOffsetX": -0.0028,
      "pelvisYaw": 0.0531,
      "torso": [
        0.0058,
        -0.0175,
        0.0027
      ],
      "head": [
        -0.0108,
        -0.0224,
        -0.0074
      ],
      "armR": [
        0.0649,
        0,
        -0.1169
      ],
      "armL": [
        -0.1676,
        0,
        0.1177
      ],
      "thighR": [
        -0.0553,
        0,
        -0.048
      ],
      "thighL": [
        -0.1568,
        0,
        0.0217
      ],
      "kneeR": 0.1295,
      "kneeL": 0.3014
    },
    {
      "frame": 68,
      "time": 2.2667,
      "phase": "STOP_BLEND",
      "rootZ": 0.2726,
      "pelvisOffsetY": -0.0018,
      "pelvisOffsetX": -0.0028,
      "pelvisYaw": 0.0407,
      "torso": [
        0.0071,
        -0.0117,
        0.0023
      ],
      "head": [
        -0.0085,
        -0.018,
        -0.0053
      ],
      "armR": [
        0.0642,
        0,
        -0.1194
      ],
      "armL": [
        -0.1311,
        0,
        0.1235
      ],
      "thighR": [
        -0.0108,
        0,
        -0.0477
      ],
      "thighL": [
        -0.1796,
        0,
        0.0244
      ],
      "kneeR": 0.0948,
      "kneeL": 0.2516
    },
    {
      "frame": 69,
      "time": 2.3,
      "phase": "STOP_BLEND",
      "rootZ": 0.285,
      "pelvisOffsetY": -0.0021,
      "pelvisOffsetX": -0.0024,
      "pelvisYaw": 0.0291,
      "torso": [
        0.0074,
        -0.0071,
        0.0019
      ],
      "head": [
        -0.0062,
        -0.0135,
        -0.0036
      ],
      "armR": [
        0.0678,
        0,
        -0.1216
      ],
      "armL": [
        -0.1034,
        0,
        0.1289
      ],
      "thighR": [
        0.0219,
        0,
        -0.048
      ],
      "thighL": [
        -0.1864,
        0,
        0.0274
      ],
      "kneeR": 0.0684,
      "kneeL": 0.2062
    },
    {
      "frame": 70,
      "time": 2.3333,
      "phase": "STOP_BLEND",
      "rootZ": 0.2929,
      "pelvisOffsetY": -0.0024,
      "pelvisOffsetX": -0.0017,
      "pelvisYaw": 0.0188,
      "torso": [
        0.007,
        -0.0037,
        0.0015
      ],
      "head": [
        -0.0041,
        -0.0091,
        -0.0023
      ],
      "armR": [
        0.0751,
        0,
        -0.1233
      ],
      "armL": [
        -0.0834,
        0,
        0.1338
      ],
      "thighR": [
        0.0428,
        0,
        -0.0488
      ],
      "thighL": [
        -0.1802,
        0,
        0.0303
      ],
      "kneeR": 0.0515,
      "kneeL": 0.1668
    },
    {
      "frame": 71,
      "time": 2.3667,
      "phase": "STOP_BLEND",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0027,
      "pelvisOffsetX": -0.0011,
      "pelvisYaw": 0.0103,
      "torso": [
        0.0058,
        -0.0016,
        0.0011
      ],
      "head": [
        -0.0024,
        -0.005,
        -0.0014
      ],
      "armR": [
        0.0846,
        0,
        -0.1246
      ],
      "armL": [
        -0.0698,
        0,
        0.1378
      ],
      "thighR": [
        0.0536,
        0,
        -0.0499
      ],
      "thighL": [
        -0.1649,
        0,
        0.0332
      ],
      "kneeR": 0.0435,
      "kneeL": 0.1347
    },
    {
      "frame": 72,
      "time": 2.4,
      "phase": "STOP_BLEND",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0028,
      "pelvisOffsetX": -0.0004,
      "pelvisYaw": 0.0039,
      "torso": [
        0.0043,
        -0.0004,
        0.0007
      ],
      "head": [
        -0.0006,
        -0.0018,
        -0.0007
      ],
      "armR": [
        0.0951,
        0,
        -0.1256
      ],
      "armL": [
        -0.0607,
        0,
        0.1409
      ],
      "thighR": [
        0.0592,
        0,
        -0.0506
      ],
      "thighL": [
        -0.1482,
        0,
        0.0357
      ],
      "kneeR": 0.039,
      "kneeL": 0.1113
    },
    {
      "frame": 73,
      "time": 2.4333,
      "phase": "STOP_BLEND",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0.0005,
      "torso": [
        0.0023,
        0,
        0.0004
      ],
      "head": [
        0.0008,
        0,
        -0.0002
      ],
      "armR": [
        0.1042,
        0,
        -0.1263
      ],
      "armL": [
        -0.0545,
        0,
        0.1429
      ],
      "thighR": [
        0.0623,
        0,
        -0.0506
      ],
      "thighL": [
        -0.1365,
        0,
        0.0372
      ],
      "kneeR": 0.0356,
      "kneeL": 0.0984
    },
    {
      "frame": 74,
      "time": 2.4667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        0,
        0,
        0
      ],
      "head": [
        0.002,
        0.0002,
        0.0001
      ],
      "armR": [
        0.1099,
        0,
        -0.1269
      ],
      "armL": [
        -0.0499,
        0,
        0.144
      ],
      "thighR": [
        0.0639,
        0,
        -0.0498
      ],
      "thighL": [
        -0.1336,
        0,
        0.0374
      ],
      "kneeR": 0.0342,
      "kneeL": 0.0957
    },
    {
      "frame": 75,
      "time": 2.5,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        0,
        0,
        0
      ],
      "head": [
        0,
        0,
        0
      ],
      "armR": [
        0.1112,
        0,
        -0.1274
      ],
      "armL": [
        -0.0435,
        0,
        0.1454
      ],
      "thighR": [
        0.0659,
        0,
        -0.0488
      ],
      "thighL": [
        -0.1315,
        0,
        0.0375
      ],
      "kneeR": 0.0331,
      "kneeL": 0.0945
    },
    {
      "frame": 76,
      "time": 2.5333,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        -0.0024,
        0,
        -0.0004
      ],
      "head": [
        0.0002,
        -0.0002,
        0.0002
      ],
      "armR": [
        0.114,
        0,
        -0.1273
      ],
      "armL": [
        -0.0423,
        0,
        0.1456
      ],
      "thighR": [
        0.0663,
        0,
        -0.0488
      ],
      "thighL": [
        -0.1312,
        0,
        0.0376
      ],
      "kneeR": 0.0332,
      "kneeL": 0.0947
    },
    {
      "frame": 77,
      "time": 2.5667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0,
      "torso": [
        -0.0047,
        0,
        -0.0008
      ],
      "head": [
        0.0003,
        -0.0003,
        0.0005
      ],
      "armR": [
        0.1156,
        0,
        -0.127
      ],
      "armL": [
        -0.0421,
        0,
        0.1456
      ],
      "thighR": [
        0.0664,
        0,
        -0.049
      ],
      "thighL": [
        -0.1312,
        0,
        0.0377
      ],
      "kneeR": 0.0336,
      "kneeL": 0.0952
    },
    {
      "frame": 78,
      "time": 2.6,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0,
      "torso": [
        -0.0069,
        0,
        -0.0012
      ],
      "head": [
        0.0001,
        -0.0005,
        0.0007
      ],
      "armR": [
        0.116,
        0,
        -0.1264
      ],
      "armL": [
        -0.0429,
        0,
        0.1453
      ],
      "thighR": [
        0.0662,
        0,
        -0.0495
      ],
      "thighL": [
        -0.1316,
        0,
        0.0378
      ],
      "kneeR": 0.0342,
      "kneeL": 0.0961
    },
    {
      "frame": 79,
      "time": 2.6333,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0002,
      "pelvisYaw": 0,
      "torso": [
        -0.0089,
        0,
        -0.0016
      ],
      "head": [
        -0.0003,
        -0.0008,
        0.0009
      ],
      "armR": [
        0.1151,
        0,
        -0.1257
      ],
      "armL": [
        -0.0445,
        0,
        0.1449
      ],
      "thighR": [
        0.0657,
        0,
        -0.0502
      ],
      "thighL": [
        -0.1322,
        0,
        0.0379
      ],
      "kneeR": 0.0352,
      "kneeL": 0.0972
    },
    {
      "frame": 80,
      "time": 2.6667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0002,
      "pelvisYaw": 0,
      "torso": [
        -0.0108,
        0,
        -0.0019
      ],
      "head": [
        -0.0009,
        -0.001,
        0.001
      ],
      "armR": [
        0.113,
        0,
        -0.1249
      ],
      "armL": [
        -0.0469,
        0,
        0.1443
      ],
      "thighR": [
        0.065,
        0,
        -0.0511
      ],
      "thighL": [
        -0.1332,
        0,
        0.038
      ],
      "kneeR": 0.0363,
      "kneeL": 0.0987
    },
    {
      "frame": 81,
      "time": 2.7,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0003,
      "pelvisYaw": 0,
      "torso": [
        -0.0122,
        0.0001,
        -0.0022
      ],
      "head": [
        -0.0019,
        -0.0012,
        0.0011
      ],
      "armR": [
        0.1092,
        0,
        -0.1238
      ],
      "armL": [
        -0.0503,
        0,
        0.1434
      ],
      "thighR": [
        0.0639,
        0,
        -0.0522
      ],
      "thighL": [
        -0.1347,
        0,
        0.0381
      ],
      "kneeR": 0.0377,
      "kneeL": 0.1004
    },
    {
      "frame": 82,
      "time": 2.7333,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0004,
      "pelvisYaw": 0,
      "torso": [
        -0.0133,
        0.0001,
        -0.0024
      ],
      "head": [
        -0.003,
        -0.0015,
        0.0012
      ],
      "armR": [
        0.1044,
        0,
        -0.1227
      ],
      "armL": [
        -0.0543,
        0,
        0.1424
      ],
      "thighR": [
        0.0625,
        0,
        -0.0534
      ],
      "thighL": [
        -0.1365,
        0,
        0.0382
      ],
      "kneeR": 0.0393,
      "kneeL": 0.1023
    },
    {
      "frame": 83,
      "time": 2.7667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0005,
      "pelvisYaw": 0,
      "torso": [
        -0.014,
        0.0001,
        -0.0025
      ],
      "head": [
        -0.0044,
        -0.0017,
        0.0012
      ],
      "armR": [
        0.0989,
        0,
        -0.1215
      ],
      "armL": [
        -0.0587,
        0,
        0.1413
      ],
      "thighR": [
        0.0608,
        0,
        -0.0547
      ],
      "thighL": [
        -0.1385,
        0,
        0.0382
      ],
      "kneeR": 0.0409,
      "kneeL": 0.1043
    },
    {
      "frame": 84,
      "time": 2.8,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0006,
      "pelvisYaw": 0,
      "torso": [
        -0.0143,
        0.0001,
        -0.0026
      ],
      "head": [
        -0.0059,
        -0.0019,
        0.0012
      ],
      "armR": [
        0.0928,
        0,
        -0.1203
      ],
      "armL": [
        -0.0636,
        0,
        0.1402
      ],
      "thighR": [
        0.059,
        0,
        -0.056
      ],
      "thighL": [
        -0.1407,
        0,
        0.0383
      ],
      "kneeR": 0.0425,
      "kneeL": 0.1063
    },
    {
      "frame": 85,
      "time": 2.8333,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0007,
      "pelvisYaw": 0,
      "torso": [
        -0.0142,
        0.0001,
        -0.0025
      ],
      "head": [
        -0.0077,
        -0.0021,
        0.0011
      ],
      "armR": [
        0.0862,
        0,
        -0.119
      ],
      "armL": [
        -0.0687,
        0,
        0.139
      ],
      "thighR": [
        0.0571,
        0,
        -0.0574
      ],
      "thighL": [
        -0.143,
        0,
        0.0383
      ],
      "kneeR": 0.0441,
      "kneeL": 0.1083
    },
    {
      "frame": 86,
      "time": 2.8667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0009,
      "pelvisYaw": 0,
      "torso": [
        -0.0134,
        0.0001,
        -0.0024
      ],
      "head": [
        -0.0096,
        -0.0023,
        0.001
      ],
      "armR": [
        0.079,
        0,
        -0.1178
      ],
      "armL": [
        -0.0742,
        0,
        0.1377
      ],
      "thighR": [
        0.0551,
        0,
        -0.0587
      ],
      "thighL": [
        -0.1455,
        0,
        0.0383
      ],
      "kneeR": 0.0457,
      "kneeL": 0.1104
    },
    {
      "frame": 87,
      "time": 2.9,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.001,
      "pelvisYaw": 0,
      "torso": [
        -0.0124,
        0.0001,
        -0.0022
      ],
      "head": [
        -0.0115,
        -0.0024,
        0.0008
      ],
      "armR": [
        0.0718,
        0,
        -0.1166
      ],
      "armL": [
        -0.0798,
        0,
        0.1365
      ],
      "thighR": [
        0.0531,
        0,
        -0.06
      ],
      "thighL": [
        -0.1479,
        0,
        0.0384
      ],
      "kneeR": 0.0472,
      "kneeL": 0.1123
    },
    {
      "frame": 88,
      "time": 2.9333,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0011,
      "pelvisYaw": 0,
      "torso": [
        -0.011,
        0,
        -0.002
      ],
      "head": [
        -0.0133,
        -0.0025,
        0.0006
      ],
      "armR": [
        0.0645,
        0,
        -0.1155
      ],
      "armL": [
        -0.0853,
        0,
        0.1353
      ],
      "thighR": [
        0.0511,
        0,
        -0.0611
      ],
      "thighL": [
        -0.1502,
        0,
        0.0384
      ],
      "kneeR": 0.0486,
      "kneeL": 0.1141
    },
    {
      "frame": 89,
      "time": 2.9667,
      "phase": "Idle_Loop",
      "rootZ": 0.2972,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0012,
      "pelvisYaw": 0,
      "torso": [
        -0.0094,
        0,
        -0.0017
      ],
      "head": [
        -0.0151,
        -0.0025,
        0.0004
      ],
      "armR": [
        0.0574,
        0,
        -0.1145
      ],
      "armL": [
        -0.0908,
        0,
        0.1341
      ],
      "thighR": [
        0.0492,
        0,
        -0.0622
      ],
      "thighL": [
        -0.1525,
        0,
        0.0384
      ],
      "kneeR": 0.05,
      "kneeL": 0.1157
    }
  ]
},
  yuuSitStand: {
  "id": "yuu-sit-stand",
  "character": "asakura-yuu",
  "clipsUsed": [
    "Sitting_Enter",
    "Sitting_Idle_Loop",
    "Sitting_Exit"
  ],
  "fps": 30,
  "totalFrames": 120,
  "metrics": {
    "seatedPelvisYM": 0.328,
    "seatedRootZM": -0.187,
    "chairCushionTopYM": 0.225,
    "minFootYmm": -0.047,
    "exitEndSec": 3.392
  },
  "frames": [
    {
      "frame": 0,
      "time": 0,
      "phase": "Sitting_Enter",
      "rootZ": 0.1597,
      "pelvisOffsetY": -0.0218,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        -0.0019,
        0,
        -0.0002
      ],
      "head": [
        0.0017,
        0,
        0.0002
      ],
      "armR": [
        0.0916,
        0,
        -0.1274
      ],
      "armL": [
        -0.0352,
        0,
        0.1453
      ],
      "thighR": [
        0.1878,
        0,
        -0.0488
      ],
      "thighL": [
        -0.376,
        0,
        0.0375
      ],
      "kneeR": 0.1298,
      "kneeL": 0.3705
    },
    {
      "frame": 1,
      "time": 0.0333,
      "phase": "Sitting_Enter",
      "rootZ": 0.152,
      "pelvisOffsetY": -0.0213,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0062,
      "torso": [
        0.0002,
        0,
        0
      ],
      "head": [
        0.0023,
        0,
        0.0003
      ],
      "armR": [
        0.0694,
        0,
        -0.1271
      ],
      "armL": [
        -0.049,
        0,
        0.1442
      ],
      "thighR": [
        0.1499,
        0,
        -0.0585
      ],
      "thighL": [
        -0.3914,
        0,
        0.0366
      ],
      "kneeR": 0.1796,
      "kneeL": 0.3766
    },
    {
      "frame": 2,
      "time": 0.0667,
      "phase": "Sitting_Enter",
      "rootZ": 0.1362,
      "pelvisOffsetY": -0.0206,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0192,
      "torso": [
        0.0046,
        0,
        0.0006
      ],
      "head": [
        0.0036,
        -0.0001,
        0.0005
      ],
      "armR": [
        0.0257,
        0,
        -0.1275
      ],
      "armL": [
        -0.0769,
        0,
        0.1418
      ],
      "thighR": [
        0.087,
        0,
        -0.0713
      ],
      "thighL": [
        -0.4235,
        0,
        0.0346
      ],
      "kneeR": 0.2528,
      "kneeL": 0.3899
    },
    {
      "frame": 3,
      "time": 0.1,
      "phase": "Sitting_Enter",
      "rootZ": 0.1133,
      "pelvisOffsetY": -0.0205,
      "pelvisOffsetX": 0.0002,
      "pelvisYaw": 0.0378,
      "torso": [
        0.0108,
        0,
        0.0014
      ],
      "head": [
        0.0053,
        -0.0002,
        0.0007
      ],
      "armR": [
        -0.0331,
        0,
        -0.1295
      ],
      "armL": [
        -0.1154,
        0,
        0.1382
      ],
      "thighR": [
        0.003,
        0,
        -0.0847
      ],
      "thighL": [
        -0.4696,
        0,
        0.0317
      ],
      "kneeR": 0.3416,
      "kneeL": 0.4094
    },
    {
      "frame": 4,
      "time": 0.1333,
      "phase": "Sitting_Enter",
      "rootZ": 0.0836,
      "pelvisOffsetY": -0.0221,
      "pelvisOffsetX": 0.0002,
      "pelvisYaw": 0.061,
      "torso": [
        0.0187,
        0.0001,
        0.0024
      ],
      "head": [
        0.0073,
        -0.0003,
        0.001
      ],
      "armR": [
        -0.1007,
        0,
        -0.1333
      ],
      "armL": [
        -0.1609,
        0,
        0.1334
      ],
      "thighR": [
        -0.1028,
        0,
        -0.09
      ],
      "thighL": [
        -0.5266,
        0,
        0.0282
      ],
      "kneeR": 0.4443,
      "kneeL": 0.4342
    },
    {
      "frame": 5,
      "time": 0.1667,
      "phase": "Sitting_Enter",
      "rootZ": 0.0473,
      "pelvisOffsetY": -0.0277,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0876,
      "torso": [
        0.0278,
        0.0002,
        0.0036
      ],
      "head": [
        0.0093,
        -0.0004,
        0.0013
      ],
      "armR": [
        -0.1706,
        0,
        -0.1398
      ],
      "armL": [
        -0.2102,
        0,
        0.1277
      ],
      "thighR": [
        -0.2364,
        0,
        -0.09
      ],
      "thighL": [
        -0.5917,
        0,
        0.0242
      ],
      "kneeR": 0.566,
      "kneeL": 0.4635
    },
    {
      "frame": 6,
      "time": 0.2,
      "phase": "Sitting_Enter",
      "rootZ": 0.0052,
      "pelvisOffsetY": -0.0391,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0.1159,
      "torso": [
        0.0384,
        0.0004,
        0.0049
      ],
      "head": [
        0.0108,
        -0.0004,
        0.0015
      ],
      "armR": [
        -0.2261,
        0,
        -0.1507
      ],
      "armL": [
        -0.2574,
        0,
        0.1218
      ],
      "thighR": [
        -0.3901,
        0,
        -0.09
      ],
      "thighL": [
        -0.6624,
        0,
        0.0199
      ],
      "kneeR": 0.6861,
      "kneeL": 0.4985
    },
    {
      "frame": 7,
      "time": 0.2333,
      "phase": "Sitting_Enter",
      "rootZ": -0.0365,
      "pelvisOffsetY": -0.0566,
      "pelvisOffsetX": -0.0004,
      "pelvisYaw": 0.1432,
      "torso": [
        0.0495,
        0.0007,
        0.0064
      ],
      "head": [
        0.0114,
        -0.0003,
        0.0016
      ],
      "armR": [
        -0.2608,
        0,
        -0.1604
      ],
      "armL": [
        -0.2973,
        0,
        0.1161
      ],
      "thighR": [
        -0.5445,
        0,
        -0.09
      ],
      "thighL": [
        -0.7326,
        0,
        0.0158
      ],
      "kneeR": 0.7934,
      "kneeL": 0.537
    },
    {
      "frame": 8,
      "time": 0.2667,
      "phase": "Sitting_Enter",
      "rootZ": -0.0751,
      "pelvisOffsetY": -0.0777,
      "pelvisOffsetX": -0.0007,
      "pelvisYaw": 0.1682,
      "torso": [
        0.061,
        0.001,
        0.0078
      ],
      "head": [
        0.0109,
        -0.0002,
        0.0016
      ],
      "armR": [
        -0.2743,
        0,
        -0.167
      ],
      "armL": [
        -0.328,
        0,
        0.1106
      ],
      "thighR": [
        -0.6862,
        0,
        -0.09
      ],
      "thighL": [
        -0.8001,
        0,
        0.0121
      ],
      "kneeR": 0.8745,
      "kneeL": 0.5792
    },
    {
      "frame": 9,
      "time": 0.3,
      "phase": "Sitting_Enter",
      "rootZ": -0.1088,
      "pelvisOffsetY": -0.0992,
      "pelvisOffsetX": -0.001,
      "pelvisYaw": 0.1893,
      "torso": [
        0.0725,
        0.0013,
        0.0093
      ],
      "head": [
        0.009,
        -0.0001,
        0.0013
      ],
      "armR": [
        -0.2728,
        0,
        -0.1696
      ],
      "armL": [
        -0.3488,
        0,
        0.1045
      ],
      "thighR": [
        -0.805,
        0,
        -0.09
      ],
      "thighL": [
        -0.8625,
        0,
        0.0089
      ],
      "kneeR": 0.9209,
      "kneeL": 0.6252
    },
    {
      "frame": 10,
      "time": 0.3333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1363,
      "pelvisOffsetY": -0.1181,
      "pelvisOffsetX": -0.0013,
      "pelvisYaw": 0.2049,
      "torso": [
        0.0839,
        0.0018,
        0.0108
      ],
      "head": [
        0.0054,
        0,
        0.0008
      ],
      "armR": [
        -0.2694,
        0,
        -0.1681
      ],
      "armL": [
        -0.3603,
        0,
        0.0966
      ],
      "thighR": [
        -0.894,
        0,
        -0.09
      ],
      "thighL": [
        -0.9177,
        0,
        0.0066
      ],
      "kneeR": 0.9314,
      "kneeL": 0.6755
    },
    {
      "frame": 11,
      "time": 0.3667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1519,
      "pelvisOffsetY": -0.129,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.209,
      "torso": [
        0.0942,
        0.0022,
        0.0121
      ],
      "head": [
        -0.0009,
        0,
        -0.0002
      ],
      "armR": [
        -0.2753,
        0,
        -0.1625
      ],
      "armL": [
        -0.358,
        0,
        0.086
      ],
      "thighR": [
        -0.9386,
        0,
        -0.09
      ],
      "thighL": [
        -0.9587,
        0,
        0.0066
      ],
      "kneeR": 0.9108,
      "kneeL": 0.7332
    },
    {
      "frame": 12,
      "time": 0.4,
      "phase": "Sitting_Enter",
      "rootZ": -0.1641,
      "pelvisOffsetY": -0.1395,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.103,
        0.0027,
        0.0132
      ],
      "head": [
        -0.0069,
        0.0001,
        -0.0011
      ],
      "armR": [
        -0.2868,
        0,
        -0.1561
      ],
      "armL": [
        -0.3532,
        0,
        0.0735
      ],
      "thighR": [
        -0.9766,
        0,
        -0.09
      ],
      "thighL": [
        -1.0032,
        0,
        0.0071
      ],
      "kneeR": 0.8966,
      "kneeL": 0.7984
    },
    {
      "frame": 13,
      "time": 0.4333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1741,
      "pelvisOffsetY": -0.1519,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1094,
        0.0032,
        0.0142
      ],
      "head": [
        -0.0115,
        0,
        -0.0019
      ],
      "armR": [
        -0.3021,
        0,
        -0.1496
      ],
      "armL": [
        -0.3476,
        0,
        0.07
      ],
      "thighR": [
        -1.0207,
        0,
        -0.09
      ],
      "thighL": [
        -1.0551,
        0,
        0.0078
      ],
      "kneeR": 0.9083,
      "kneeL": 0.8698
    },
    {
      "frame": 14,
      "time": 0.4667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1821,
      "pelvisOffsetY": -0.1676,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1131,
        0.0038,
        0.0151
      ],
      "head": [
        -0.0142,
        -0.0004,
        -0.0027
      ],
      "armR": [
        -0.3201,
        0,
        -0.1433
      ],
      "armL": [
        -0.342,
        0,
        0.07
      ],
      "thighR": [
        -1.0778,
        0,
        -0.09
      ],
      "thighL": [
        -1.1155,
        0,
        0.0085
      ],
      "kneeR": 0.9555,
      "kneeL": 0.9451
    },
    {
      "frame": 15,
      "time": 0.5,
      "phase": "Sitting_Enter",
      "rootZ": -0.1882,
      "pelvisOffsetY": -0.1869,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1144,
        0.0049,
        0.0164
      ],
      "head": [
        -0.0153,
        -0.0012,
        -0.0038
      ],
      "armR": [
        -0.3403,
        0,
        -0.1377
      ],
      "armL": [
        -0.3364,
        0,
        0.07
      ],
      "thighR": [
        -1.1487,
        0,
        -0.09
      ],
      "thighL": [
        -1.1824,
        0,
        0.0092
      ],
      "kneeR": 1.0369,
      "kneeL": 1.0213
    },
    {
      "frame": 16,
      "time": 0.5333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1963,
      "pelvisOffsetY": -0.209,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1144,
        0.0067,
        0.0185
      ],
      "head": [
        -0.0154,
        -0.0027,
        -0.0055
      ],
      "armR": [
        -0.364,
        0,
        -0.1338
      ],
      "armL": [
        -0.3325,
        0,
        0.07
      ],
      "thighR": [
        -1.2261,
        0,
        -0.09
      ],
      "thighL": [
        -1.2554,
        0,
        0.0097
      ],
      "kneeR": 1.1182,
      "kneeL": 1.0932
    },
    {
      "frame": 17,
      "time": 0.5667,
      "phase": "Sitting_Enter",
      "rootZ": -0.205,
      "pelvisOffsetY": -0.2323,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1139,
        0.0089,
        0.0209
      ],
      "head": [
        -0.0151,
        -0.0045,
        -0.0075
      ],
      "armR": [
        -0.3891,
        0,
        -0.1307
      ],
      "armL": [
        -0.3312,
        0,
        0.07
      ],
      "thighR": [
        -1.3046,
        0,
        -0.09
      ],
      "thighL": [
        -1.3299,
        0,
        0.0078
      ],
      "kneeR": 1.1925,
      "kneeL": 1.1597
    },
    {
      "frame": 18,
      "time": 0.6,
      "phase": "Sitting_Enter",
      "rootZ": -0.2144,
      "pelvisOffsetY": -0.2566,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.113,
        0.0113,
        0.0236
      ],
      "head": [
        -0.0146,
        -0.0066,
        -0.0098
      ],
      "armR": [
        -0.4148,
        0,
        -0.1285
      ],
      "armL": [
        -0.3334,
        0,
        0.07
      ],
      "thighR": [
        -1.3835,
        0,
        -0.09
      ],
      "thighL": [
        -1.4049,
        0,
        0.0053
      ],
      "kneeR": 1.2592,
      "kneeL": 1.2197
    },
    {
      "frame": 19,
      "time": 0.6333,
      "phase": "Sitting_Enter",
      "rootZ": -0.2239,
      "pelvisOffsetY": -0.2814,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1118,
        0.0139,
        0.0264
      ],
      "head": [
        -0.0139,
        -0.0089,
        -0.0122
      ],
      "armR": [
        -0.4404,
        0,
        -0.127
      ],
      "armL": [
        -0.3397,
        0,
        0.07
      ],
      "thighR": [
        -1.4616,
        0,
        -0.09
      ],
      "thighL": [
        -1.4791,
        0,
        0.0023
      ],
      "kneeR": 1.3179,
      "kneeL": 1.2727
    },
    {
      "frame": 20,
      "time": 0.6667,
      "phase": "Sitting_Enter",
      "rootZ": -0.2257,
      "pelvisOffsetY": -0.2998,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1103,
        0.0165,
        0.0294
      ],
      "head": [
        -0.013,
        -0.0113,
        -0.0147
      ],
      "armR": [
        -0.4653,
        0,
        -0.1263
      ],
      "armL": [
        -0.3509,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0011
      ],
      "kneeR": 1.3683,
      "kneeL": 1.3181
    },
    {
      "frame": 21,
      "time": 0.7,
      "phase": "Sitting_Enter",
      "rootZ": -0.2148,
      "pelvisOffsetY": -0.2983,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2099,
      "torso": [
        0.1085,
        0.019,
        0.0322
      ],
      "head": [
        -0.012,
        -0.0136,
        -0.017
      ],
      "armR": [
        -0.487,
        0,
        -0.1273
      ],
      "armL": [
        -0.3695,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0053
      ],
      "kneeR": 1.4056,
      "kneeL": 1.3517
    },
    {
      "frame": 22,
      "time": 0.7333,
      "phase": "Sitting_Enter",
      "rootZ": -0.2061,
      "pelvisOffsetY": -0.2974,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.209,
      "torso": [
        0.1067,
        0.0212,
        0.0348
      ],
      "head": [
        -0.0109,
        -0.0157,
        -0.0192
      ],
      "armR": [
        -0.5055,
        0,
        -0.129
      ],
      "armL": [
        -0.3898,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0093
      ],
      "kneeR": 1.4346,
      "kneeL": 1.3787
    },
    {
      "frame": 23,
      "time": 0.7667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1995,
      "pelvisOffsetY": -0.2969,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2074,
      "torso": [
        0.1048,
        0.0231,
        0.037
      ],
      "head": [
        -0.0097,
        -0.0176,
        -0.021
      ],
      "armR": [
        -0.5208,
        0,
        -0.1313
      ],
      "armL": [
        -0.4102,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0131
      ],
      "kneeR": 1.4563,
      "kneeL": 1.4001
    },
    {
      "frame": 24,
      "time": 0.8,
      "phase": "Sitting_Enter",
      "rootZ": -0.1946,
      "pelvisOffsetY": -0.2966,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2053,
      "torso": [
        0.1028,
        0.0246,
        0.0387
      ],
      "head": [
        -0.0085,
        -0.0191,
        -0.0225
      ],
      "armR": [
        -0.5327,
        0,
        -0.1337
      ],
      "armL": [
        -0.4295,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0169
      ],
      "kneeR": 1.4715,
      "kneeL": 1.4163
    },
    {
      "frame": 25,
      "time": 0.8333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1912,
      "pelvisOffsetY": -0.2965,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2031,
      "torso": [
        0.1007,
        0.0255,
        0.0399
      ],
      "head": [
        -0.0071,
        -0.0202,
        -0.0234
      ],
      "armR": [
        -0.5407,
        0,
        -0.1358
      ],
      "armL": [
        -0.4467,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0207
      ],
      "kneeR": 1.4813,
      "kneeL": 1.4283
    },
    {
      "frame": 26,
      "time": 0.8667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1895,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2011,
      "torso": [
        0.0969,
        0.0251,
        0.0398
      ],
      "head": [
        -0.0043,
        -0.0204,
        -0.0233
      ],
      "armR": [
        -0.5389,
        0,
        -0.1353
      ],
      "armL": [
        -0.456,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0244
      ],
      "kneeR": 1.485,
      "kneeL": 1.4356
    },
    {
      "frame": 27,
      "time": 0.9,
      "phase": "Sitting_Enter",
      "rootZ": -0.1884,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1996,
      "torso": [
        0.09,
        0.0236,
        0.0385
      ],
      "head": [
        0.0009,
        -0.02,
        -0.0221
      ],
      "armR": [
        -0.527,
        0,
        -0.1317
      ],
      "armL": [
        -0.4553,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0276
      ],
      "kneeR": 1.4862,
      "kneeL": 1.4409
    },
    {
      "frame": 28,
      "time": 0.9333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1879,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1987,
      "torso": [
        0.0809,
        0.0213,
        0.0362
      ],
      "head": [
        0.0068,
        -0.019,
        -0.0202
      ],
      "armR": [
        -0.5065,
        0,
        -0.1255
      ],
      "armL": [
        -0.4458,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0308
      ],
      "kneeR": 1.4857,
      "kneeL": 1.4446
    },
    {
      "frame": 29,
      "time": 0.9667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1877,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1983,
      "torso": [
        0.0701,
        0.0183,
        0.0331
      ],
      "head": [
        0.0117,
        -0.0172,
        -0.018
      ],
      "armR": [
        -0.4809,
        0,
        -0.1174
      ],
      "armL": [
        -0.4306,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0342
      ],
      "kneeR": 1.4849,
      "kneeL": 1.447
    },
    {
      "frame": 30,
      "time": 1,
      "phase": "Sitting_Enter",
      "rootZ": -0.1875,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1982,
      "torso": [
        0.0583,
        0.0151,
        0.0293
      ],
      "head": [
        0.0134,
        -0.0147,
        -0.0159
      ],
      "armR": [
        -0.4555,
        0,
        -0.1088
      ],
      "armL": [
        -0.415,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0377
      ],
      "kneeR": 1.4845,
      "kneeL": 1.4486
    },
    {
      "frame": 31,
      "time": 1.0333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1872,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1982,
      "torso": [
        0.0458,
        0.0119,
        0.0248
      ],
      "head": [
        0.0103,
        -0.0116,
        -0.0141
      ],
      "armR": [
        -0.4331,
        0,
        -0.1008
      ],
      "armL": [
        -0.4027,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0407
      ],
      "kneeR": 1.4845,
      "kneeL": 1.4498
    },
    {
      "frame": 32,
      "time": 1.0667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1871,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1982,
      "torso": [
        0.0334,
        0.009,
        0.0202
      ],
      "head": [
        0.0054,
        -0.0086,
        -0.0124
      ],
      "armR": [
        -0.4129,
        0,
        -0.0932
      ],
      "armL": [
        -0.3916,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0431
      ],
      "kneeR": 1.4846,
      "kneeL": 1.4507
    },
    {
      "frame": 33,
      "time": 1.1,
      "phase": "Sitting_Enter",
      "rootZ": -0.187,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1982,
      "torso": [
        0.0213,
        0.0064,
        0.0154
      ],
      "head": [
        -0.0005,
        -0.0059,
        -0.0107
      ],
      "armR": [
        -0.395,
        0,
        -0.086
      ],
      "armL": [
        -0.3813,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0447
      ],
      "kneeR": 1.4847,
      "kneeL": 1.4513
    },
    {
      "frame": 34,
      "time": 1.1333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1869,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1983,
      "torso": [
        0.0099,
        0.0043,
        0.0108
      ],
      "head": [
        -0.0066,
        -0.0036,
        -0.009
      ],
      "armR": [
        -0.3793,
        0,
        -0.0795
      ],
      "armL": [
        -0.3717,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0455
      ],
      "kneeR": 1.4849,
      "kneeL": 1.4515
    },
    {
      "frame": 35,
      "time": 1.1667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1869,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1983,
      "torso": [
        -0.0007,
        0.0026,
        0.0064
      ],
      "head": [
        -0.0121,
        -0.0019,
        -0.0073
      ],
      "armR": [
        -0.3658,
        0,
        -0.0737
      ],
      "armL": [
        -0.3629,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0458
      ],
      "kneeR": 1.4851,
      "kneeL": 1.4515
    },
    {
      "frame": 36,
      "time": 1.2,
      "phase": "Sitting_Enter",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1984,
      "torso": [
        -0.0092,
        0.0015,
        0.0028
      ],
      "head": [
        -0.0161,
        -0.0009,
        -0.0058
      ],
      "armR": [
        -0.3559,
        0,
        -0.07
      ],
      "armL": [
        -0.356,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0459
      ],
      "kneeR": 1.4853,
      "kneeL": 1.4515
    },
    {
      "frame": 37,
      "time": 1.2333,
      "phase": "Sitting_Enter",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1984,
      "torso": [
        -0.0158,
        0.0008,
        0
      ],
      "head": [
        -0.0189,
        -0.0003,
        -0.0045
      ],
      "armR": [
        -0.3485,
        0,
        -0.07
      ],
      "armL": [
        -0.3507,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.046
      ],
      "kneeR": 1.4854,
      "kneeL": 1.4514
    },
    {
      "frame": 38,
      "time": 1.2667,
      "phase": "Sitting_Enter",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        -0.0203,
        0.0004,
        -0.0019
      ],
      "head": [
        -0.0206,
        0.0001,
        -0.0037
      ],
      "armR": [
        -0.3437,
        0,
        -0.07
      ],
      "armL": [
        -0.3471,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.046
      ],
      "kneeR": 1.4855,
      "kneeL": 1.4514
    },
    {
      "frame": 39,
      "time": 1.3,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0013,
        0,
        0.0002
      ],
      "head": [
        -0.0545,
        0.0011,
        -0.0081
      ],
      "armR": [
        -0.3614,
        0,
        -0.07
      ],
      "armL": [
        -0.3667,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 40,
      "time": 1.3333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0015,
        0,
        0.0002
      ],
      "head": [
        -0.0549,
        0.0011,
        -0.0082
      ],
      "armR": [
        -0.3615,
        0,
        -0.07
      ],
      "armL": [
        -0.3668,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 41,
      "time": 1.3667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.002,
        0,
        0.0002
      ],
      "head": [
        -0.0559,
        0.0012,
        -0.0083
      ],
      "armR": [
        -0.3619,
        0,
        -0.07
      ],
      "armL": [
        -0.3673,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 42,
      "time": 1.4,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0026,
        0,
        0.0003
      ],
      "head": [
        -0.0571,
        0.0012,
        -0.0085
      ],
      "armR": [
        -0.3625,
        0,
        -0.07
      ],
      "armL": [
        -0.3679,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 43,
      "time": 1.4333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0034,
        0,
        0.0004
      ],
      "head": [
        -0.0586,
        0.0013,
        -0.0087
      ],
      "armR": [
        -0.3631,
        0,
        -0.07
      ],
      "armL": [
        -0.3686,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 44,
      "time": 1.4667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0043,
        0,
        0.0005
      ],
      "head": [
        -0.0602,
        0.0014,
        -0.0089
      ],
      "armR": [
        -0.3639,
        0,
        -0.07
      ],
      "armL": [
        -0.3694,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 45,
      "time": 1.5,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0053,
        0,
        0.0007
      ],
      "head": [
        -0.0621,
        0.0015,
        -0.0092
      ],
      "armR": [
        -0.3647,
        0,
        -0.07
      ],
      "armL": [
        -0.3703,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 46,
      "time": 1.5333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0064,
        0.0001,
        0.0008
      ],
      "head": [
        -0.0641,
        0.0016,
        -0.0095
      ],
      "armR": [
        -0.3657,
        0,
        -0.07
      ],
      "armL": [
        -0.3713,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 47,
      "time": 1.5667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0076,
        0.0001,
        0.001
      ],
      "head": [
        -0.0662,
        0.0017,
        -0.0098
      ],
      "armR": [
        -0.3667,
        0,
        -0.07
      ],
      "armL": [
        -0.3723,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 48,
      "time": 1.6,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0088,
        0.0001,
        0.0011
      ],
      "head": [
        -0.0683,
        0.0018,
        -0.0101
      ],
      "armR": [
        -0.3677,
        0,
        -0.07
      ],
      "armL": [
        -0.3734,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 49,
      "time": 1.6333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0101,
        0.0001,
        0.0013
      ],
      "head": [
        -0.0705,
        0.002,
        -0.0104
      ],
      "armR": [
        -0.3687,
        0,
        -0.07
      ],
      "armL": [
        -0.3745,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 50,
      "time": 1.6667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0114,
        0.0001,
        0.0015
      ],
      "head": [
        -0.0727,
        0.0021,
        -0.0108
      ],
      "armR": [
        -0.3698,
        0,
        -0.07
      ],
      "armL": [
        -0.3757,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 51,
      "time": 1.7,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0127,
        0.0001,
        0.0016
      ],
      "head": [
        -0.0749,
        0.0022,
        -0.0111
      ],
      "armR": [
        -0.371,
        0,
        -0.07
      ],
      "armL": [
        -0.3769,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 52,
      "time": 1.7333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0141,
        0.0001,
        0.0018
      ],
      "head": [
        -0.0771,
        0.0024,
        -0.0114
      ],
      "armR": [
        -0.3721,
        0,
        -0.07
      ],
      "armL": [
        -0.3781,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 53,
      "time": 1.7667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0154,
        0.0001,
        0.002
      ],
      "head": [
        -0.0792,
        0.0025,
        -0.0117
      ],
      "armR": [
        -0.3732,
        0,
        -0.07
      ],
      "armL": [
        -0.3793,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 54,
      "time": 1.8,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0168,
        0.0001,
        0.0021
      ],
      "head": [
        -0.0813,
        0.0027,
        -0.012
      ],
      "armR": [
        -0.3744,
        0,
        -0.07
      ],
      "armL": [
        -0.3805,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 55,
      "time": 1.8333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0181,
        0.0001,
        0.0023
      ],
      "head": [
        -0.0832,
        0.0028,
        -0.0123
      ],
      "armR": [
        -0.3755,
        0,
        -0.07
      ],
      "armL": [
        -0.3817,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 56,
      "time": 1.8667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0195,
        0.0001,
        0.0025
      ],
      "head": [
        -0.085,
        0.003,
        -0.0126
      ],
      "armR": [
        -0.3766,
        0,
        -0.07
      ],
      "armL": [
        -0.3829,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 57,
      "time": 1.9,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0208,
        0.0002,
        0.0027
      ],
      "head": [
        -0.0866,
        0.0031,
        -0.0128
      ],
      "armR": [
        -0.3777,
        0,
        -0.07
      ],
      "armL": [
        -0.3841,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 58,
      "time": 1.9333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0221,
        0.0002,
        0.0028
      ],
      "head": [
        -0.088,
        0.0032,
        -0.013
      ],
      "armR": [
        -0.3788,
        0,
        -0.07
      ],
      "armL": [
        -0.3852,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 59,
      "time": 1.9667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0233,
        0.0002,
        0.003
      ],
      "head": [
        -0.089,
        0.0033,
        -0.0131
      ],
      "armR": [
        -0.3799,
        0,
        -0.07
      ],
      "armL": [
        -0.3863,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 60,
      "time": 2,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0245,
        0.0002,
        0.0031
      ],
      "head": [
        -0.0894,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3809,
        0,
        -0.07
      ],
      "armL": [
        -0.3874,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 61,
      "time": 2.0333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0256,
        0.0002,
        0.0033
      ],
      "head": [
        -0.0896,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3818,
        0,
        -0.07
      ],
      "armL": [
        -0.3884,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 62,
      "time": 2.0667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0267,
        0.0002,
        0.0034
      ],
      "head": [
        -0.0897,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3827,
        0,
        -0.07
      ],
      "armL": [
        -0.3894,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 63,
      "time": 2.1,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0277,
        0.0002,
        0.0036
      ],
      "head": [
        -0.0898,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3835,
        0,
        -0.07
      ],
      "armL": [
        -0.3902,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 64,
      "time": 2.1333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0285,
        0.0002,
        0.0037
      ],
      "head": [
        -0.0897,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3842,
        0,
        -0.07
      ],
      "armL": [
        -0.391,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 65,
      "time": 2.1667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0292,
        0.0003,
        0.0038
      ],
      "head": [
        -0.0895,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3848,
        0,
        -0.0701
      ],
      "armL": [
        -0.3916,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 66,
      "time": 2.2,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0298,
        0.0003,
        0.0038
      ],
      "head": [
        -0.0892,
        0.0033,
        -0.0132
      ],
      "armR": [
        -0.3853,
        0,
        -0.0702
      ],
      "armL": [
        -0.3921,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 67,
      "time": 2.2333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0301,
        0.0003,
        0.0039
      ],
      "head": [
        -0.0887,
        0.0032,
        -0.0131
      ],
      "armR": [
        -0.3855,
        0,
        -0.0703
      ],
      "armL": [
        -0.3924,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 68,
      "time": 2.2667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0301,
        0.0003,
        0.0039
      ],
      "head": [
        -0.088,
        0.0032,
        -0.013
      ],
      "armR": [
        -0.3856,
        0,
        -0.0703
      ],
      "armL": [
        -0.3924,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 69,
      "time": 2.3,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0298,
        0.0003,
        0.0038
      ],
      "head": [
        -0.087,
        0.0031,
        -0.0128
      ],
      "armR": [
        -0.3853,
        0,
        -0.0702
      ],
      "armL": [
        -0.3921,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 70,
      "time": 2.3333,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.029,
        0.0003,
        0.0037
      ],
      "head": [
        -0.0857,
        0.003,
        -0.0127
      ],
      "armR": [
        -0.3847,
        0,
        -0.0701
      ],
      "armL": [
        -0.3914,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 71,
      "time": 2.3667,
      "phase": "Sitting_Idle_Loop",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1985,
      "torso": [
        0.0279,
        0.0002,
        0.0036
      ],
      "head": [
        -0.0842,
        0.0029,
        -0.0124
      ],
      "armR": [
        -0.3837,
        0,
        -0.07
      ],
      "armL": [
        -0.3904,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0461
      ],
      "kneeR": 1.4856,
      "kneeL": 1.4514
    },
    {
      "frame": 72,
      "time": 2.4,
      "phase": "Sitting_Exit",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1986,
      "torso": [
        -0.0203,
        0,
        -0.0024
      ],
      "head": [
        -0.0224,
        0.0003,
        -0.0035
      ],
      "armR": [
        -0.3444,
        0,
        -0.07
      ],
      "armL": [
        -0.3476,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0462
      ],
      "kneeR": 1.4858,
      "kneeL": 1.4512
    },
    {
      "frame": 73,
      "time": 2.4333,
      "phase": "Sitting_Exit",
      "rootZ": -0.1868,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.1989,
      "torso": [
        -0.0099,
        -0.0005,
        -0.0002
      ],
      "head": [
        -0.0261,
        0.0009,
        -0.0048
      ],
      "armR": [
        -0.3578,
        0,
        -0.07
      ],
      "armL": [
        -0.3573,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0468
      ],
      "kneeR": 1.4864,
      "kneeL": 1.4507
    },
    {
      "frame": 74,
      "time": 2.4667,
      "phase": "Sitting_Exit",
      "rootZ": -0.187,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2001,
      "torso": [
        0.0152,
        -0.0011,
        0.0053
      ],
      "head": [
        -0.0347,
        0.0022,
        -0.0079
      ],
      "armR": [
        -0.39,
        0,
        -0.0757
      ],
      "armL": [
        -0.3802,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0479
      ],
      "kneeR": 1.4871,
      "kneeL": 1.4487
    },
    {
      "frame": 75,
      "time": 2.5,
      "phase": "Sitting_Exit",
      "rootZ": -0.1877,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.202,
      "torso": [
        0.0483,
        -0.0007,
        0.0125
      ],
      "head": [
        -0.0457,
        0.0036,
        -0.012
      ],
      "armR": [
        -0.4319,
        0,
        -0.0879
      ],
      "armL": [
        -0.4091,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0488
      ],
      "kneeR": 1.4863,
      "kneeL": 1.445
    },
    {
      "frame": 76,
      "time": 2.5333,
      "phase": "Sitting_Exit",
      "rootZ": -0.189,
      "pelvisOffsetY": -0.2964,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2049,
      "torso": [
        0.0873,
        0.0014,
        0.021
      ],
      "head": [
        -0.0582,
        0.0048,
        -0.0167
      ],
      "armR": [
        -0.4806,
        0,
        -0.1025
      ],
      "armL": [
        -0.4408,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0491
      ],
      "kneeR": 1.4833,
      "kneeL": 1.4391
    },
    {
      "frame": 77,
      "time": 2.5667,
      "phase": "Sitting_Exit",
      "rootZ": -0.1913,
      "pelvisOffsetY": -0.2965,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2088,
      "torso": [
        0.1298,
        0.0057,
        0.0303
      ],
      "head": [
        -0.0717,
        0.0057,
        -0.0219
      ],
      "armR": [
        -0.5336,
        0,
        -0.1192
      ],
      "armL": [
        -0.4726,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0482
      ],
      "kneeR": 1.4773,
      "kneeL": 1.4305
    },
    {
      "frame": 78,
      "time": 2.6,
      "phase": "Sitting_Exit",
      "rootZ": -0.1946,
      "pelvisOffsetY": -0.2966,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2133,
      "torso": [
        0.1738,
        0.0125,
        0.0396
      ],
      "head": [
        -0.0862,
        0.0062,
        -0.0274
      ],
      "armR": [
        -0.5888,
        0,
        -0.1386
      ],
      "armL": [
        -0.5026,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0458
      ],
      "kneeR": 1.4681,
      "kneeL": 1.4187
    },
    {
      "frame": 79,
      "time": 2.6333,
      "phase": "Sitting_Exit",
      "rootZ": -0.1988,
      "pelvisOffsetY": -0.2969,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2174,
      "torso": [
        0.2145,
        0.0211,
        0.048
      ],
      "head": [
        -0.1021,
        0.0066,
        -0.0328
      ],
      "armR": [
        -0.6427,
        0,
        -0.1612
      ],
      "armL": [
        -0.53,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0424
      ],
      "kneeR": 1.4556,
      "kneeL": 1.4039
    },
    {
      "frame": 80,
      "time": 2.6667,
      "phase": "Sitting_Exit",
      "rootZ": -0.2036,
      "pelvisOffsetY": -0.2972,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2203,
      "torso": [
        0.22,
        0.03,
        0.0551
      ],
      "head": [
        -0.1194,
        0.0075,
        -0.0379
      ],
      "armR": [
        -0.6946,
        0,
        -0.1842
      ],
      "armL": [
        -0.5573,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0388
      ],
      "kneeR": 1.4412,
      "kneeL": 1.3876
    },
    {
      "frame": 81,
      "time": 2.7,
      "phase": "Sitting_Exit",
      "rootZ": -0.2084,
      "pelvisOffsetY": -0.2976,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.221,
      "torso": [
        0.22,
        0.0381,
        0.0604
      ],
      "head": [
        -0.1363,
        0.0091,
        -0.0425
      ],
      "armR": [
        -0.7396,
        0,
        -0.2053
      ],
      "armL": [
        -0.5833,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0351
      ],
      "kneeR": 1.4266,
      "kneeL": 1.3712
    },
    {
      "frame": 82,
      "time": 2.7333,
      "phase": "Sitting_Exit",
      "rootZ": -0.2131,
      "pelvisOffsetY": -0.298,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2195,
      "torso": [
        0.22,
        0.0437,
        0.0637
      ],
      "head": [
        -0.14,
        0.0108,
        -0.0456
      ],
      "armR": [
        -0.7692,
        0,
        -0.2208
      ],
      "armL": [
        -0.603,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0311
      ],
      "kneeR": 1.4123,
      "kneeL": 1.3557
    },
    {
      "frame": 83,
      "time": 2.7667,
      "phase": "Sitting_Exit",
      "rootZ": -0.2174,
      "pelvisOffsetY": -0.2986,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2163,
      "torso": [
        0.22,
        0.045,
        0.0643
      ],
      "head": [
        -0.14,
        0.0116,
        -0.0465
      ],
      "armR": [
        -0.7699,
        0,
        -0.2243
      ],
      "armL": [
        -0.6065,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0262
      ],
      "kneeR": 1.398,
      "kneeL": 1.3417
    },
    {
      "frame": 84,
      "time": 2.8,
      "phase": "Sitting_Exit",
      "rootZ": -0.2236,
      "pelvisOffsetY": -0.2994,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2131,
      "torso": [
        0.22,
        0.0399,
        0.0606
      ],
      "head": [
        -0.14,
        0.0108,
        -0.0433
      ],
      "armR": [
        -0.7366,
        0,
        -0.2092
      ],
      "armL": [
        -0.581,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0199
      ],
      "kneeR": 1.3771,
      "kneeL": 1.3228
    },
    {
      "frame": 85,
      "time": 2.8333,
      "phase": "Sitting_Exit",
      "rootZ": -0.232,
      "pelvisOffsetY": -0.3008,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2111,
      "torso": [
        0.22,
        0.0319,
        0.0541
      ],
      "head": [
        -0.1333,
        0.0091,
        -0.0376
      ],
      "armR": [
        -0.6959,
        0,
        -0.1874
      ],
      "armL": [
        -0.5383,
        0,
        0.07
      ],
      "thighR": [
        -1.52,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0132
      ],
      "kneeR": 1.3479,
      "kneeL": 1.2969
    },
    {
      "frame": 86,
      "time": 2.8667,
      "phase": "Sitting_Exit",
      "rootZ": -0.2412,
      "pelvisOffsetY": -0.299,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2102,
      "torso": [
        0.22,
        0.0227,
        0.0455
      ],
      "head": [
        -0.1148,
        0.0069,
        -0.0303
      ],
      "armR": [
        -0.6629,
        0,
        -0.1643
      ],
      "armL": [
        -0.4862,
        0,
        0.07
      ],
      "thighR": [
        -1.5089,
        0,
        -0.09
      ],
      "thighL": [
        -1.52,
        0,
        -0.0066
      ],
      "kneeR": 1.3098,
      "kneeL": 1.2628
    },
    {
      "frame": 87,
      "time": 2.9,
      "phase": "Sitting_Exit",
      "rootZ": -0.2288,
      "pelvisOffsetY": -0.2716,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.203,
        0.0144,
        0.0357
      ],
      "head": [
        -0.0932,
        0.0046,
        -0.0222
      ],
      "armR": [
        -0.639,
        0,
        -0.1439
      ],
      "armL": [
        -0.433,
        0,
        0.07
      ],
      "thighR": [
        -1.4266,
        0,
        -0.09
      ],
      "thighL": [
        -1.4453,
        0,
        -0.001
      ],
      "kneeR": 1.2619,
      "kneeL": 1.2195
    },
    {
      "frame": 88,
      "time": 2.9333,
      "phase": "Sitting_Exit",
      "rootZ": -0.2162,
      "pelvisOffsetY": -0.2445,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1667,
        0.0082,
        0.026
      ],
      "head": [
        -0.0706,
        0.0025,
        -0.0144
      ],
      "armR": [
        -0.612,
        0,
        -0.1256
      ],
      "armL": [
        -0.3891,
        0,
        0.07
      ],
      "thighR": [
        -1.3416,
        0,
        -0.09
      ],
      "thighL": [
        -1.3648,
        0,
        0.0036
      ],
      "kneeR": 1.2027,
      "kneeL": 1.1661
    },
    {
      "frame": 89,
      "time": 2.9667,
      "phase": "Sitting_Exit",
      "rootZ": -0.2045,
      "pelvisOffsetY": -0.2181,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1337,
        0.0048,
        0.0187
      ],
      "head": [
        -0.0507,
        0.001,
        -0.0089
      ],
      "armR": [
        -0.5489,
        0,
        -0.11
      ],
      "armL": [
        -0.3593,
        0,
        0.07
      ],
      "thighR": [
        -1.2551,
        0,
        -0.09
      ],
      "thighL": [
        -1.2829,
        0,
        0.0071
      ],
      "kneeR": 1.1311,
      "kneeL": 1.1009
    },
    {
      "frame": 90,
      "time": 3,
      "phase": "Sitting_Exit",
      "rootZ": -0.194,
      "pelvisOffsetY": -0.1934,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.1057,
        0.0029,
        0.0139
      ],
      "head": [
        -0.0348,
        0.0002,
        -0.0055
      ],
      "armR": [
        -0.481,
        0,
        -0.1036
      ],
      "armL": [
        -0.3357,
        0,
        0.07
      ],
      "thighR": [
        -1.1704,
        0,
        -0.09
      ],
      "thighL": [
        -1.2027,
        0,
        0.0081
      ],
      "kneeR": 1.0505,
      "kneeL": 1.0284
    },
    {
      "frame": 91,
      "time": 3.0333,
      "phase": "Sitting_Exit",
      "rootZ": -0.1851,
      "pelvisOffsetY": -0.1708,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.082,
        0.0017,
        0.0106
      ],
      "head": [
        -0.022,
        -0.0002,
        -0.0033
      ],
      "armR": [
        -0.4165,
        0,
        -0.1053
      ],
      "armL": [
        -0.3172,
        0,
        0.0902
      ],
      "thighR": [
        -1.0887,
        0,
        -0.09
      ],
      "thighL": [
        -1.126,
        0,
        0.0081
      ],
      "kneeR": 0.9623,
      "kneeL": 0.9503
    },
    {
      "frame": 92,
      "time": 3.0667,
      "phase": "Sitting_Exit",
      "rootZ": -0.177,
      "pelvisOffsetY": -0.1516,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.0622,
        0.001,
        0.008
      ],
      "head": [
        -0.0122,
        -0.0003,
        -0.0019
      ],
      "armR": [
        -0.3605,
        0,
        -0.1143
      ],
      "armL": [
        -0.3042,
        0,
        0.1015
      ],
      "thighR": [
        -1.0164,
        0,
        -0.09
      ],
      "thighL": [
        -1.0559,
        0,
        0.0077
      ],
      "kneeR": 0.8843,
      "kneeL": 0.8693
    },
    {
      "frame": 93,
      "time": 3.1,
      "phase": "Sitting_Exit",
      "rootZ": -0.1681,
      "pelvisOffsetY": -0.1375,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.2101,
      "torso": [
        0.0458,
        0.0006,
        0.0059
      ],
      "head": [
        -0.0049,
        -0.0004,
        -0.0008
      ],
      "armR": [
        -0.3153,
        0,
        -0.1284
      ],
      "armL": [
        -0.2992,
        0,
        0.1064
      ],
      "thighR": [
        -0.9648,
        0,
        -0.09
      ],
      "thighL": [
        -0.9958,
        0,
        0.007
      ],
      "kneeR": 0.8509,
      "kneeL": 0.7886
    },
    {
      "frame": 94,
      "time": 3.1333,
      "phase": "Sitting_Exit",
      "rootZ": -0.1533,
      "pelvisOffsetY": -0.1265,
      "pelvisOffsetX": -0.0014,
      "pelvisYaw": 0.207,
      "torso": [
        0.0331,
        0.0003,
        0.0043
      ],
      "head": [
        -0.0001,
        -0.0004,
        -0.0001
      ],
      "armR": [
        -0.2852,
        0,
        -0.143
      ],
      "armL": [
        -0.3008,
        0,
        0.1082
      ],
      "thighR": [
        -0.9278,
        0,
        -0.09
      ],
      "thighL": [
        -0.9454,
        0,
        0.0067
      ],
      "kneeR": 0.881,
      "kneeL": 0.7158
    },
    {
      "frame": 95,
      "time": 3.1667,
      "phase": "Sitting_Exit",
      "rootZ": -0.1286,
      "pelvisOffsetY": -0.1106,
      "pelvisOffsetX": -0.0011,
      "pelvisYaw": 0.1947,
      "torso": [
        0.0227,
        0.0001,
        0.0029
      ],
      "head": [
        0.0032,
        -0.0003,
        0.0004
      ],
      "armR": [
        -0.2649,
        0,
        -0.1534
      ],
      "armL": [
        -0.2969,
        0,
        0.1098
      ],
      "thighR": [
        -0.8625,
        0,
        -0.09
      ],
      "thighL": [
        -0.886,
        0,
        0.0082
      ],
      "kneeR": 0.9036,
      "kneeL": 0.65
    },
    {
      "frame": 96,
      "time": 3.2,
      "phase": "Sitting_Exit",
      "rootZ": -0.0936,
      "pelvisOffsetY": -0.0898,
      "pelvisOffsetX": -0.0008,
      "pelvisYaw": 0.1734,
      "torso": [
        0.0144,
        0.0001,
        0.0019
      ],
      "head": [
        0.0052,
        -0.0003,
        0.0007
      ],
      "armR": [
        -0.2527,
        0,
        -0.1576
      ],
      "armL": [
        -0.2854,
        0,
        0.1124
      ],
      "thighR": [
        -0.7578,
        0,
        -0.09
      ],
      "thighL": [
        -0.8156,
        0,
        0.0113
      ],
      "kneeR": 0.8948,
      "kneeL": 0.5907
    },
    {
      "frame": 97,
      "time": 3.2333,
      "phase": "Sitting_Exit",
      "rootZ": -0.0487,
      "pelvisOffsetY": -0.0659,
      "pelvisOffsetX": -0.0004,
      "pelvisYaw": 0.1444,
      "torso": [
        0.0081,
        0,
        0.001
      ],
      "head": [
        0.006,
        -0.0002,
        0.0008
      ],
      "armR": [
        -0.2377,
        0,
        -0.1546
      ],
      "armL": [
        -0.2634,
        0,
        0.1168
      ],
      "thighR": [
        -0.6092,
        0,
        -0.09
      ],
      "thighL": [
        -0.7351,
        0,
        0.0156
      ],
      "kneeR": 0.8362,
      "kneeL": 0.5377
    },
    {
      "frame": 98,
      "time": 3.2667,
      "phase": "Sitting_Exit",
      "rootZ": 0.0036,
      "pelvisOffsetY": -0.0429,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0.1105,
      "torso": [
        0.0037,
        0,
        0.0005
      ],
      "head": [
        0.0058,
        -0.0001,
        0.0008
      ],
      "armR": [
        -0.2014,
        0,
        -0.1442
      ],
      "armL": [
        -0.2268,
        0,
        0.1232
      ],
      "thighR": [
        -0.4212,
        0,
        -0.09
      ],
      "thighL": [
        -0.6487,
        0,
        0.0207
      ],
      "kneeR": 0.718,
      "kneeL": 0.4914
    },
    {
      "frame": 99,
      "time": 3.3,
      "phase": "Sitting_Exit",
      "rootZ": 0.0548,
      "pelvisOffsetY": -0.0273,
      "pelvisOffsetX": 0.0002,
      "pelvisYaw": 0.0765,
      "torso": [
        0.0011,
        0,
        0.0001
      ],
      "head": [
        0.0049,
        -0.0001,
        0.0007
      ],
      "armR": [
        -0.1303,
        0,
        -0.1353
      ],
      "armL": [
        -0.1767,
        0,
        0.1305
      ],
      "thighR": [
        -0.2276,
        0,
        -0.09
      ],
      "thighL": [
        -0.5651,
        0,
        0.0259
      ],
      "kneeR": 0.5593,
      "kneeL": 0.4519
    },
    {
      "frame": 100,
      "time": 3.3333,
      "phase": "Sitting_Exit",
      "rootZ": 0.0987,
      "pelvisOffsetY": -0.0213,
      "pelvisOffsetX": 0.0002,
      "pelvisYaw": 0.0462,
      "torso": [
        -0.0006,
        0,
        -0.0001
      ],
      "head": [
        0.0038,
        0,
        0.0005
      ],
      "armR": [
        -0.0526,
        0,
        -0.1299
      ],
      "armL": [
        -0.1256,
        0,
        0.1369
      ],
      "thighR": [
        -0.06,
        0,
        -0.09
      ],
      "thighL": [
        -0.4905,
        0,
        0.0304
      ],
      "kneeR": 0.4044,
      "kneeL": 0.4185
    },
    {
      "frame": 101,
      "time": 3.3667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1321,
      "pelvisOffsetY": -0.0205,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0218,
      "torso": [
        -0.0015,
        0,
        -0.0002
      ],
      "head": [
        0.0028,
        0,
        0.0004
      ],
      "armR": [
        0.0194,
        0,
        -0.1273
      ],
      "armL": [
        -0.0798,
        0,
        0.1415
      ],
      "thighR": [
        0.0684,
        0,
        -0.0744
      ],
      "thighL": [
        -0.4299,
        0,
        0.0342
      ],
      "kneeR": 0.2736,
      "kneeL": 0.3925
    },
    {
      "frame": 102,
      "time": 3.4,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 103,
      "time": 3.4333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 104,
      "time": 3.4667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 105,
      "time": 3.5,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 106,
      "time": 3.5333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 107,
      "time": 3.5667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 108,
      "time": 3.6,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 109,
      "time": 3.6333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 110,
      "time": 3.6667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 111,
      "time": 3.7,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 112,
      "time": 3.7333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 113,
      "time": 3.7667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 114,
      "time": 3.8,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 115,
      "time": 3.8333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 116,
      "time": 3.8667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 117,
      "time": 3.9,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 118,
      "time": 3.9333,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    },
    {
      "frame": 119,
      "time": 3.9667,
      "phase": "Sitting_Exit",
      "rootZ": 0.1511,
      "pelvisOffsetY": -0.0215,
      "pelvisOffsetX": 0.0001,
      "pelvisYaw": 0.0069,
      "torso": [
        -0.0018,
        0,
        -0.0002
      ],
      "head": [
        0.0021,
        0,
        0.0003
      ],
      "armR": [
        0.0674,
        0,
        -0.1267
      ],
      "armL": [
        -0.0499,
        0,
        0.1441
      ],
      "thighR": [
        0.1424,
        0,
        -0.0609
      ],
      "thighL": [
        -0.3928,
        0,
        0.0365
      ],
      "kneeR": 0.1914,
      "kneeL": 0.3771
    }
  ]
},
  kairyuJogStop: {
  "id": "kairyu-jog-stop",
  "character": "tachibana-kairyu",
  "clipsUsed": [
    "Jog_Fwd_Loop",
    "Idle_Loop"
  ],
  "fps": 30,
  "totalFrames": 90,
  "metrics": {
    "totalDistanceM": 2.971,
    "maxStanceDriftMm": 0.05,
    "minFootYmm": -0.046
  },
  "frames": [
    {
      "frame": 0,
      "time": 0,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -1.35,
      "pelvisOffsetY": -0.1302,
      "pelvisOffsetX": 0.0078,
      "pelvisYaw": 0.2072,
      "torso": [
        0.2119,
        0.32,
        -0.0012
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.1542,
        0,
        -0.34
      ],
      "armL": [
        -0.4511,
        0,
        0.2688
      ],
      "thighR": [
        0.4375,
        0,
        0.01
      ],
      "thighL": [
        -0.6544,
        0,
        -0.0893
      ],
      "kneeR": 0.5319,
      "kneeL": 0.0034
    },
    {
      "frame": 1,
      "time": 0.0333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -1.3108,
      "pelvisOffsetY": -0.1354,
      "pelvisOffsetX": 0.0069,
      "pelvisYaw": 0.2068,
      "torso": [
        0.1788,
        0.32,
        0.0057
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.0985,
        0,
        -0.34
      ],
      "armL": [
        -0.4664,
        0,
        0.2621
      ],
      "thighR": [
        0.2876,
        0,
        0.0001
      ],
      "thighL": [
        -0.9033,
        0,
        -0.09
      ],
      "kneeR": 0.7211,
      "kneeL": 0.5911
    },
    {
      "frame": 2,
      "time": 0.0667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -1.2261,
      "pelvisOffsetY": -0.1225,
      "pelvisOffsetX": 0.0051,
      "pelvisYaw": 0.2059,
      "torso": [
        0.1394,
        0.32,
        0.0095
      ],
      "head": [
        -0.1235,
        -0.32,
        -0.0756
      ],
      "armR": [
        -0.9927,
        0,
        -0.34
      ],
      "armL": [
        -0.5022,
        0,
        0.2539
      ],
      "thighR": [
        -0.0008,
        0,
        -0.0172
      ],
      "thighL": [
        -0.9121,
        0,
        -0.09
      ],
      "kneeR": 0.92,
      "kneeL": 0.8772
    },
    {
      "frame": 3,
      "time": 0.1,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -1.1541,
      "pelvisOffsetY": -0.0659,
      "pelvisOffsetX": 0.0026,
      "pelvisYaw": 0.2046,
      "torso": [
        0.1169,
        0.2086,
        0.0082
      ],
      "head": [
        -0.0948,
        -0.2756,
        -0.0477
      ],
      "armR": [
        -0.8572,
        0,
        -0.34
      ],
      "armL": [
        -0.5539,
        0,
        0.2462
      ],
      "thighR": [
        -0.4151,
        0,
        -0.0449
      ],
      "thighL": [
        -0.7469,
        0,
        -0.087
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 4,
      "time": 0.1333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -1.0928,
      "pelvisOffsetY": -0.0574,
      "pelvisOffsetX": -0.0002,
      "pelvisYaw": 0.203,
      "torso": [
        0.1208,
        0.0227,
        0.0086
      ],
      "head": [
        -0.0892,
        -0.134,
        -0.027
      ],
      "armR": [
        -0.7103,
        0,
        -0.34
      ],
      "armL": [
        -0.6171,
        0,
        0.2414
      ],
      "thighR": [
        -0.8873,
        0,
        -0.09
      ],
      "thighL": [
        -0.4571,
        0,
        -0.0429
      ],
      "kneeR": 0.92,
      "kneeL": 0.86
    },
    {
      "frame": 5,
      "time": 0.1667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.9476,
      "pelvisOffsetY": -0.0386,
      "pelvisOffsetX": -0.0031,
      "pelvisYaw": 0.2013,
      "torso": [
        0.156,
        -0.1483,
        0.0213
      ],
      "head": [
        -0.1052,
        0.0028,
        -0.0131
      ],
      "armR": [
        -0.5696,
        0,
        -0.34
      ],
      "armL": [
        -0.6891,
        0,
        0.2431
      ],
      "thighR": [
        -1.2768,
        0,
        -0.09
      ],
      "thighL": [
        -0.0697,
        0,
        -0.0049
      ],
      "kneeR": 0.92,
      "kneeL": 0.5674
    },
    {
      "frame": 6,
      "time": 0.2,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.8659,
      "pelvisOffsetY": -0.0579,
      "pelvisOffsetX": -0.0056,
      "pelvisYaw": 0.1996,
      "torso": [
        0.2108,
        -0.259,
        0.0504
      ],
      "head": [
        -0.1301,
        0.1043,
        -0.008
      ],
      "armR": [
        -0.4793,
        0,
        -0.34
      ],
      "armL": [
        -0.7723,
        0,
        0.2572
      ],
      "thighR": [
        -1.3056,
        0,
        -0.09
      ],
      "thighL": [
        0.0904,
        0,
        0.0125
      ],
      "kneeR": 0.92,
      "kneeL": 0.5214
    },
    {
      "frame": 7,
      "time": 0.2333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.8172,
      "pelvisOffsetY": -0.069,
      "pelvisOffsetX": -0.0077,
      "pelvisYaw": 0.1981,
      "torso": [
        0.22,
        -0.32,
        0.0805
      ],
      "head": [
        -0.14,
        0.1852,
        -0.0029
      ],
      "armR": [
        -0.4085,
        0,
        -0.34
      ],
      "armL": [
        -0.8591,
        0,
        0.2784
      ],
      "thighR": [
        -1.2772,
        0,
        -0.09
      ],
      "thighL": [
        0.227,
        0,
        0.0278
      ],
      "kneeR": 0.8975,
      "kneeL": 0.4075
    },
    {
      "frame": 8,
      "time": 0.2667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7885,
      "pelvisOffsetY": -0.0763,
      "pelvisOffsetX": -0.0095,
      "pelvisYaw": 0.1968,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.2465,
        0.0024
      ],
      "armR": [
        -0.348,
        0,
        -0.34
      ],
      "armL": [
        -0.947,
        0,
        0.307
      ],
      "thighR": [
        -1.2363,
        0,
        -0.09
      ],
      "thighL": [
        0.3278,
        0,
        0.0402
      ],
      "kneeR": 0.7806,
      "kneeL": 0.2986
    },
    {
      "frame": 9,
      "time": 0.3,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7726,
      "pelvisOffsetY": -0.0825,
      "pelvisOffsetX": -0.0109,
      "pelvisYaw": 0.1958,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.2902,
        0.0077
      ],
      "armR": [
        -0.2927,
        0,
        -0.34
      ],
      "armL": [
        -1.0336,
        0,
        0.34
      ],
      "thighR": [
        -1.2015,
        0,
        -0.09
      ],
      "thighL": [
        0.3796,
        0,
        0.0482
      ],
      "kneeR": 0.7009,
      "kneeL": 0.2488
    },
    {
      "frame": 10,
      "time": 0.3333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7674,
      "pelvisOffsetY": -0.0875,
      "pelvisOffsetX": -0.0119,
      "pelvisYaw": 0.195,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.3189,
        0.0127
      ],
      "armR": [
        -0.2423,
        0,
        -0.34
      ],
      "armL": [
        -1.1162,
        0,
        0.34
      ],
      "thighR": [
        -1.1656,
        0,
        -0.09
      ],
      "thighL": [
        0.3694,
        0,
        0.0495
      ],
      "kneeR": 0.6354,
      "kneeL": 0.2916
    },
    {
      "frame": 11,
      "time": 0.3667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7512,
      "pelvisOffsetY": -0.1005,
      "pelvisOffsetX": -0.0124,
      "pelvisYaw": 0.1946,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.32,
        0.0168
      ],
      "armR": [
        -0.2015,
        0,
        -0.34
      ],
      "armL": [
        -1.1846,
        0,
        0.34
      ],
      "thighR": [
        -1.0687,
        0,
        -0.09
      ],
      "thighL": [
        0.3709,
        0,
        0.0503
      ],
      "kneeR": 0.5126,
      "kneeL": 0.3546
    },
    {
      "frame": 12,
      "time": 0.4,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7305,
      "pelvisOffsetY": -0.1178,
      "pelvisOffsetX": -0.0127,
      "pelvisYaw": 0.1944,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.32,
        0.0202
      ],
      "armR": [
        -0.17,
        0,
        -0.3356
      ],
      "armL": [
        -1.2384,
        0,
        0.34
      ],
      "thighR": [
        -0.9392,
        0,
        -0.0781
      ],
      "thighL": [
        0.3833,
        0,
        0.0514
      ],
      "kneeR": 0.3477,
      "kneeL": 0.4159
    },
    {
      "frame": 13,
      "time": 0.4333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.7095,
      "pelvisOffsetY": -0.1378,
      "pelvisOffsetX": -0.0128,
      "pelvisYaw": 0.1943,
      "torso": [
        0.22,
        -0.32,
        0.0943
      ],
      "head": [
        -0.1369,
        0.32,
        0.0231
      ],
      "armR": [
        -0.1493,
        0,
        -0.3302
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.8039,
        0,
        -0.0484
      ],
      "thighL": [
        0.3981,
        0,
        0.0522
      ],
      "kneeR": 0.1711,
      "kneeL": 0.4796
    },
    {
      "frame": 14,
      "time": 0.4667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.6916,
      "pelvisOffsetY": -0.1398,
      "pelvisOffsetX": -0.0127,
      "pelvisYaw": 0.1944,
      "torso": [
        0.2194,
        -0.32,
        0.0789
      ],
      "head": [
        -0.1238,
        0.32,
        0.0229
      ],
      "armR": [
        -0.1418,
        0,
        -0.3262
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.7574,
        0,
        -0.0416
      ],
      "thighL": [
        0.3485,
        0,
        0.0467
      ],
      "kneeR": 0.1595,
      "kneeL": 0.5961
    },
    {
      "frame": 15,
      "time": 0.5,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.6764,
      "pelvisOffsetY": -0.138,
      "pelvisOffsetX": -0.0118,
      "pelvisYaw": 0.1951,
      "torso": [
        0.1761,
        -0.32,
        0.0619
      ],
      "head": [
        -0.1049,
        0.2815,
        0.0152
      ],
      "armR": [
        -0.1508,
        0,
        -0.3242
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.9632,
        0,
        -0.0885
      ],
      "thighL": [
        0.1118,
        0,
        0.0267
      ],
      "kneeR": 0.6358,
      "kneeL": 0.8593
    },
    {
      "frame": 16,
      "time": 0.5333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.6635,
      "pelvisOffsetY": -0.0662,
      "pelvisOffsetX": -0.0096,
      "pelvisYaw": 0.1968,
      "torso": [
        0.1247,
        -0.3113,
        0.0522
      ],
      "head": [
        -0.0817,
        0.1431,
        -0.0091
      ],
      "armR": [
        -0.1912,
        0,
        -0.3287
      ],
      "armL": [
        -1.1822,
        0,
        0.34
      ],
      "thighR": [
        -0.9314,
        0,
        -0.0888
      ],
      "thighL": [
        -0.391,
        0,
        -0.0143
      ],
      "kneeR": 0.874,
      "kneeL": 0.92
    },
    {
      "frame": 17,
      "time": 0.5667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.6525,
      "pelvisOffsetY": -0.0897,
      "pelvisOffsetX": -0.0073,
      "pelvisYaw": 0.1984,
      "torso": [
        0.0965,
        -0.1118,
        0.0527
      ],
      "head": [
        -0.0751,
        -0.0106,
        -0.0307
      ],
      "armR": [
        -0.2477,
        0,
        -0.3379
      ],
      "armL": [
        -1.0788,
        0,
        0.34
      ],
      "thighR": [
        -0.7551,
        0,
        -0.0599
      ],
      "thighL": [
        -0.8201,
        0,
        -0.0721
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 18,
      "time": 0.6,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.5076,
      "pelvisOffsetY": -0.0546,
      "pelvisOffsetX": -0.0052,
      "pelvisYaw": 0.1999,
      "torso": [
        0.0856,
        0.0712,
        0.0544
      ],
      "head": [
        -0.0816,
        -0.1505,
        -0.0489
      ],
      "armR": [
        -0.318,
        0,
        -0.34
      ],
      "armL": [
        -0.9663,
        0,
        0.3399
      ],
      "thighR": [
        -0.4542,
        0,
        -0.03
      ],
      "thighL": [
        -1.1162,
        0,
        -0.09
      ],
      "kneeR": 0.8382,
      "kneeL": 0.92
    },
    {
      "frame": 19,
      "time": 0.6333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.3685,
      "pelvisOffsetY": -0.0423,
      "pelvisOffsetX": -0.0031,
      "pelvisYaw": 0.2012,
      "torso": [
        0.0888,
        0.2205,
        0.0525
      ],
      "head": [
        -0.0963,
        -0.263,
        -0.0641
      ],
      "armR": [
        -0.3999,
        0,
        -0.34
      ],
      "armL": [
        -0.8563,
        0,
        0.3081
      ],
      "thighR": [
        -0.1175,
        0,
        -0.0083
      ],
      "thighL": [
        -1.2594,
        0,
        -0.09
      ],
      "kneeR": 0.6302,
      "kneeL": 0.92
    },
    {
      "frame": 20,
      "time": 0.6667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.2625,
      "pelvisOffsetY": -0.0646,
      "pelvisOffsetX": -0.001,
      "pelvisYaw": 0.2025,
      "torso": [
        0.1014,
        0.32,
        0.0471
      ],
      "head": [
        -0.1148,
        -0.32,
        -0.0781
      ],
      "armR": [
        -0.4919,
        0,
        -0.34
      ],
      "armL": [
        -0.7624,
        0,
        0.284
      ],
      "thighR": [
        0.1043,
        0,
        0.0024
      ],
      "thighL": [
        -1.2868,
        0,
        -0.09
      ],
      "kneeR": 0.5418,
      "kneeL": 0.92
    },
    {
      "frame": 21,
      "time": 0.7,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.2189,
      "pelvisOffsetY": -0.0718,
      "pelvisOffsetX": 0.0009,
      "pelvisYaw": 0.2037,
      "torso": [
        0.1197,
        0.32,
        0.0397
      ],
      "head": [
        -0.1334,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.5929,
        0,
        -0.34
      ],
      "armL": [
        -0.697,
        0,
        0.2686
      ],
      "thighR": [
        0.2458,
        0,
        0.0079
      ],
      "thighL": [
        -1.2615,
        0,
        -0.09
      ],
      "kneeR": 0.3977,
      "kneeL": 0.92
    },
    {
      "frame": 22,
      "time": 0.7333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.1889,
      "pelvisOffsetY": -0.0803,
      "pelvisOffsetX": 0.0027,
      "pelvisYaw": 0.2047,
      "torso": [
        0.1398,
        0.32,
        0.0312
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.6968,
        0,
        -0.34
      ],
      "armL": [
        -0.6381,
        0,
        0.2613
      ],
      "thighR": [
        0.3484,
        0,
        0.0115
      ],
      "thighL": [
        -1.2315,
        0,
        -0.09
      ],
      "kneeR": 0.2905,
      "kneeL": 0.8253
    },
    {
      "frame": 23,
      "time": 0.7667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.172,
      "pelvisOffsetY": -0.0877,
      "pelvisOffsetX": 0.0043,
      "pelvisYaw": 0.2055,
      "torso": [
        0.1599,
        0.32,
        0.0224
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.8018,
        0,
        -0.34
      ],
      "armL": [
        -0.5859,
        0,
        0.2595
      ],
      "thighR": [
        0.3967,
        0,
        0.0115
      ],
      "thighL": [
        -1.1966,
        0,
        -0.09
      ],
      "kneeR": 0.2524,
      "kneeL": 0.7233
    },
    {
      "frame": 24,
      "time": 0.8,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.1624,
      "pelvisOffsetY": -0.0947,
      "pelvisOffsetX": 0.0056,
      "pelvisYaw": 0.2062,
      "torso": [
        0.1784,
        0.32,
        0.0141
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.9051,
        0,
        -0.34
      ],
      "armL": [
        -0.5403,
        0,
        0.2611
      ],
      "thighR": [
        0.4007,
        0,
        0.0088
      ],
      "thighL": [
        -1.1449,
        0,
        -0.09
      ],
      "kneeR": 0.282,
      "kneeL": 0.6284
    },
    {
      "frame": 25,
      "time": 0.8333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.1497,
      "pelvisOffsetY": -0.106,
      "pelvisOffsetX": 0.0066,
      "pelvisYaw": 0.2067,
      "torso": [
        0.1939,
        0.32,
        0.007
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.0029,
        0,
        -0.34
      ],
      "armL": [
        -0.5013,
        0,
        0.2644
      ],
      "thighR": [
        0.3962,
        0,
        0.0064
      ],
      "thighL": [
        -1.0528,
        0,
        -0.09
      ],
      "kneeR": 0.3447,
      "kneeL": 0.5083
    },
    {
      "frame": 26,
      "time": 0.8667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.1286,
      "pelvisOffsetY": -0.1239,
      "pelvisOffsetX": 0.0072,
      "pelvisYaw": 0.2069,
      "torso": [
        0.2032,
        0.32,
        0.0028
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.0757,
        0,
        -0.34
      ],
      "armL": [
        -0.4738,
        0,
        0.267
      ],
      "thighR": [
        0.4112,
        0,
        0.007
      ],
      "thighL": [
        -0.8957,
        0,
        -0.09
      ],
      "kneeR": 0.4034,
      "kneeL": 0.3145
    },
    {
      "frame": 27,
      "time": 0.9,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.1083,
      "pelvisOffsetY": -0.1438,
      "pelvisOffsetX": 0.0076,
      "pelvisYaw": 0.2071,
      "torso": [
        0.2088,
        0.32,
        0.0002
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.1242,
        0,
        -0.34
      ],
      "armL": [
        -0.4546,
        0,
        0.2675
      ],
      "thighR": [
        0.4258,
        0,
        0.0083
      ],
      "thighL": [
        -0.7487,
        0,
        -0.09
      ],
      "kneeR": 0.4655,
      "kneeL": 0.1259
    },
    {
      "frame": 28,
      "time": 0.9333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.091,
      "pelvisOffsetY": -0.1267,
      "pelvisOffsetX": 0.0073,
      "pelvisYaw": 0.207,
      "torso": [
        0.1949,
        0.32,
        0.0026
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.1263,
        0,
        -0.34
      ],
      "armL": [
        -0.4588,
        0,
        0.2654
      ],
      "thighR": [
        0.3625,
        0,
        0.0049
      ],
      "thighL": [
        -0.7785,
        0,
        -0.09
      ],
      "kneeR": 0.6264,
      "kneeL": 0.2996
    },
    {
      "frame": 29,
      "time": 0.9667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": -0.0317,
      "pelvisOffsetY": -0.1355,
      "pelvisOffsetX": 0.0061,
      "pelvisYaw": 0.2064,
      "torso": [
        0.16,
        0.32,
        0.0082
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.054,
        0,
        -0.34
      ],
      "armL": [
        -0.4809,
        0,
        0.2583
      ],
      "thighR": [
        0.1666,
        0,
        -0.0073
      ],
      "thighL": [
        -0.9478,
        0,
        -0.09
      ],
      "kneeR": 0.8334,
      "kneeL": 0.7826
    },
    {
      "frame": 30,
      "time": 1,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.0188,
      "pelvisOffsetY": -0.0886,
      "pelvisOffsetX": 0.004,
      "pelvisYaw": 0.2053,
      "torso": [
        0.1203,
        0.3036,
        0.0095
      ],
      "head": [
        -0.1042,
        -0.32,
        -0.061
      ],
      "armR": [
        -0.9318,
        0,
        -0.34
      ],
      "armL": [
        -0.523,
        0,
        0.2494
      ],
      "thighR": [
        -0.1688,
        0,
        -0.0275
      ],
      "thighL": [
        -0.8766,
        0,
        -0.09
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 31,
      "time": 1.0333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.0616,
      "pelvisOffsetY": -0.0728,
      "pelvisOffsetX": 0.0012,
      "pelvisYaw": 0.2038,
      "torso": [
        0.1142,
        0.1135,
        0.0069
      ],
      "head": [
        -0.0883,
        -0.2044,
        -0.0358
      ],
      "armR": [
        -0.7824,
        0,
        -0.34
      ],
      "armL": [
        -0.5839,
        0,
        0.2428
      ],
      "thighR": [
        -0.6645,
        0,
        -0.0696
      ],
      "thighL": [
        -0.619,
        0,
        -0.0644
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 32,
      "time": 1.0667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.2075,
      "pelvisOffsetY": -0.042,
      "pelvisOffsetX": -0.0016,
      "pelvisYaw": 0.2022,
      "torso": [
        0.1374,
        -0.0632,
        0.0143
      ],
      "head": [
        -0.0966,
        -0.0653,
        -0.0203
      ],
      "armR": [
        -0.64,
        0,
        -0.34
      ],
      "armL": [
        -0.6535,
        0,
        0.2422
      ],
      "thighR": [
        -1.0818,
        0,
        -0.09
      ],
      "thighL": [
        -0.2623,
        0,
        -0.0225
      ],
      "kneeR": 0.92,
      "kneeL": 0.713
    },
    {
      "frame": 33,
      "time": 1.1,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.3222,
      "pelvisOffsetY": -0.0468,
      "pelvisOffsetX": -0.0043,
      "pelvisYaw": 0.2004,
      "torso": [
        0.1821,
        -0.2046,
        0.0351
      ],
      "head": [
        -0.1174,
        0.0537,
        -0.0109
      ],
      "armR": [
        -0.5244,
        0,
        -0.34
      ],
      "armL": [
        -0.731,
        0,
        0.2499
      ],
      "thighR": [
        -1.2912,
        0,
        -0.09
      ],
      "thighL": [
        0.0103,
        0,
        0.0038
      ],
      "kneeR": 0.92,
      "kneeL": 0.5443
    },
    {
      "frame": 34,
      "time": 1.1333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.3925,
      "pelvisOffsetY": -0.0657,
      "pelvisOffsetX": -0.0067,
      "pelvisYaw": 0.1988,
      "torso": [
        0.22,
        -0.3037,
        0.0657
      ],
      "head": [
        -0.14,
        0.148,
        -0.0052
      ],
      "armR": [
        -0.4406,
        0,
        -0.34
      ],
      "armL": [
        -0.8149,
        0,
        0.2667
      ],
      "thighR": [
        -1.3009,
        0,
        -0.09
      ],
      "thighL": [
        0.1626,
        0,
        0.0205
      ],
      "kneeR": 0.92,
      "kneeL": 0.476
    },
    {
      "frame": 35,
      "time": 1.1667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.4304,
      "pelvisOffsetY": -0.0735,
      "pelvisOffsetX": -0.0087,
      "pelvisYaw": 0.1974,
      "torso": [
        0.22,
        -0.32,
        0.0963
      ],
      "head": [
        -0.14,
        0.222,
        -0.0001
      ],
      "armR": [
        -0.3767,
        0,
        -0.34
      ],
      "armL": [
        -0.9028,
        0,
        0.291
      ],
      "thighR": [
        -1.2535,
        0,
        -0.09
      ],
      "thighL": [
        0.2917,
        0,
        0.0354
      ],
      "kneeR": 0.8229,
      "kneeL": 0.3388
    },
    {
      "frame": 36,
      "time": 1.2,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.4499,
      "pelvisOffsetY": -0.0795,
      "pelvisOffsetX": -0.0102,
      "pelvisYaw": 0.1963,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.2709,
        0.0051
      ],
      "armR": [
        -0.3196,
        0,
        -0.34
      ],
      "armL": [
        -0.991,
        0,
        0.3241
      ],
      "thighR": [
        -1.2191,
        0,
        -0.09
      ],
      "thighL": [
        0.364,
        0,
        0.0452
      ],
      "kneeR": 0.7384,
      "kneeL": 0.2583
    },
    {
      "frame": 37,
      "time": 1.2333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.4587,
      "pelvisOffsetY": -0.0849,
      "pelvisOffsetX": -0.0114,
      "pelvisYaw": 0.1954,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.3045,
        0.0102
      ],
      "armR": [
        -0.2673,
        0,
        -0.34
      ],
      "armL": [
        -1.0749,
        0,
        0.34
      ],
      "thighR": [
        -1.1835,
        0,
        -0.09
      ],
      "thighL": [
        0.3745,
        0,
        0.0488
      ],
      "kneeR": 0.6681,
      "kneeL": 0.2701
    },
    {
      "frame": 38,
      "time": 1.2667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.4695,
      "pelvisOffsetY": -0.0938,
      "pelvisOffsetX": -0.0121,
      "pelvisYaw": 0.1948,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.32,
        0.0147
      ],
      "armR": [
        -0.2218,
        0,
        -0.34
      ],
      "armL": [
        -1.1504,
        0,
        0.34
      ],
      "thighR": [
        -1.1171,
        0,
        -0.09
      ],
      "thighL": [
        0.3702,
        0,
        0.0499
      ],
      "kneeR": 0.5739,
      "kneeL": 0.323
    },
    {
      "frame": 39,
      "time": 1.3,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.4871,
      "pelvisOffsetY": -0.1085,
      "pelvisOffsetX": -0.0126,
      "pelvisYaw": 0.1945,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.32,
        0.0186
      ],
      "armR": [
        -0.1842,
        0,
        -0.3387
      ],
      "armL": [
        -1.214,
        0,
        0.34
      ],
      "thighR": [
        -1.0093,
        0,
        -0.09
      ],
      "thighL": [
        0.3753,
        0,
        0.0508
      ],
      "kneeR": 0.4372,
      "kneeL": 0.3856
    },
    {
      "frame": 40,
      "time": 1.3333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5088,
      "pelvisOffsetY": -0.1275,
      "pelvisOffsetX": -0.0128,
      "pelvisYaw": 0.1943,
      "torso": [
        0.22,
        -0.32,
        0.1
      ],
      "head": [
        -0.14,
        0.32,
        0.0219
      ],
      "armR": [
        -0.1558,
        0,
        -0.3325
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.8693,
        0,
        -0.0608
      ],
      "thighL": [
        0.3913,
        0,
        0.052
      ],
      "kneeR": 0.2584,
      "kneeL": 0.4462
    },
    {
      "frame": 41,
      "time": 1.3667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5273,
      "pelvisOffsetY": -0.1462,
      "pelvisOffsetX": -0.0129,
      "pelvisYaw": 0.1942,
      "torso": [
        0.22,
        -0.32,
        0.0872
      ],
      "head": [
        -0.1315,
        0.32,
        0.0244
      ],
      "armR": [
        -0.1427,
        0,
        -0.3279
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.7388,
        0,
        -0.0383
      ],
      "thighL": [
        0.4049,
        0,
        0.0524
      ],
      "kneeR": 0.084,
      "kneeL": 0.513
    },
    {
      "frame": 42,
      "time": 1.4,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5429,
      "pelvisOffsetY": -0.141,
      "pelvisOffsetX": -0.0122,
      "pelvisYaw": 0.1947,
      "torso": [
        0.1972,
        -0.32,
        0.0701
      ],
      "head": [
        -0.1142,
        0.3036,
        0.0189
      ],
      "armR": [
        -0.1463,
        0,
        -0.3252
      ],
      "armL": [
        -1.25,
        0,
        0.34
      ],
      "thighR": [
        -0.8599,
        0,
        -0.061
      ],
      "thighL": [
        0.2297,
        0,
        0.0362
      ],
      "kneeR": 0.3973,
      "kneeL": 0.7281
    },
    {
      "frame": 43,
      "time": 1.4333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5563,
      "pelvisOffsetY": -0.0933,
      "pelvisOffsetX": -0.0107,
      "pelvisYaw": 0.1959,
      "torso": [
        0.1488,
        -0.32,
        0.0558
      ],
      "head": [
        -0.0921,
        0.213,
        0.0024
      ],
      "armR": [
        -0.1711,
        0,
        -0.3264
      ],
      "armL": [
        -1.224,
        0,
        0.34
      ],
      "thighR": [
        -0.9473,
        0,
        -0.0886
      ],
      "thighL": [
        -0.1398,
        0,
        0.0069
      ],
      "kneeR": 0.7546,
      "kneeL": 0.92
    },
    {
      "frame": 44,
      "time": 1.4667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5676,
      "pelvisOffsetY": -0.0721,
      "pelvisOffsetX": -0.0085,
      "pelvisYaw": 0.1976,
      "torso": [
        0.1076,
        -0.2148,
        0.0514
      ],
      "head": [
        -0.0761,
        0.0684,
        -0.0199
      ],
      "armR": [
        -0.2167,
        0,
        -0.3325
      ],
      "armL": [
        -1.134,
        0,
        0.34
      ],
      "thighR": [
        -0.8672,
        0,
        -0.0773
      ],
      "thighL": [
        -0.6175,
        0,
        -0.0389
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 45,
      "time": 1.5,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.5772,
      "pelvisOffsetY": -0.0747,
      "pelvisOffsetX": -0.0062,
      "pelvisYaw": 0.1992,
      "torso": [
        0.086,
        -0.0088,
        0.055
      ],
      "head": [
        -0.0762,
        -0.0894,
        -0.0417
      ],
      "armR": [
        -0.2785,
        0,
        -0.34
      ],
      "armL": [
        -1.022,
        0,
        0.34
      ],
      "thighR": [
        -0.6434,
        0,
        -0.0472
      ],
      "thighL": [
        -1.0258,
        0,
        -0.09
      ],
      "kneeR": 0.92,
      "kneeL": 0.92
    },
    {
      "frame": 46,
      "time": 1.5333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.7348,
      "pelvisOffsetY": -0.0418,
      "pelvisOffsetX": -0.0041,
      "pelvisYaw": 0.2006,
      "torso": [
        0.0858,
        0.1513,
        0.0539
      ],
      "head": [
        -0.0884,
        -0.2111,
        -0.0568
      ],
      "armR": [
        -0.3574,
        0,
        -0.34
      ],
      "armL": [
        -0.9086,
        0,
        0.3227
      ],
      "thighR": [
        -0.2665,
        0,
        -0.0169
      ],
      "thighL": [
        -1.207,
        0,
        -0.09
      ],
      "kneeR": 0.714,
      "kneeL": 0.92
    },
    {
      "frame": 47,
      "time": 1.5667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.853,
      "pelvisOffsetY": -0.0509,
      "pelvisOffsetX": -0.002,
      "pelvisYaw": 0.2019,
      "torso": [
        0.0947,
        0.2788,
        0.05
      ],
      "head": [
        -0.105,
        -0.3063,
        -0.0707
      ],
      "armR": [
        -0.4458,
        0,
        -0.34
      ],
      "armL": [
        -0.81,
        0,
        0.2957
      ],
      "thighR": [
        -0.0066,
        0,
        -0.003
      ],
      "thighL": [
        -1.2731,
        0,
        -0.09
      ],
      "kneeR": 0.5859,
      "kneeL": 0.92
    },
    {
      "frame": 48,
      "time": 1.6,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.9276,
      "pelvisOffsetY": -0.0674,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0.2031,
      "torso": [
        0.1102,
        0.32,
        0.0436
      ],
      "head": [
        -0.1237,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.5419,
        0,
        -0.34
      ],
      "armL": [
        -0.7299,
        0,
        0.2761
      ],
      "thighR": [
        0.1751,
        0,
        0.0051
      ],
      "thighL": [
        -1.2741,
        0,
        -0.09
      ],
      "kneeR": 0.4696,
      "kneeL": 0.92
    },
    {
      "frame": 49,
      "time": 1.6333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.9665,
      "pelvisOffsetY": -0.0763,
      "pelvisOffsetX": 0.0019,
      "pelvisYaw": 0.2042,
      "torso": [
        0.1296,
        0.32,
        0.0356
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.6443,
        0,
        -0.34
      ],
      "armL": [
        -0.6664,
        0,
        0.2637
      ],
      "thighR": [
        0.3036,
        0,
        0.0101
      ],
      "thighL": [
        -1.2473,
        0,
        -0.09
      ],
      "kneeR": 0.338,
      "kneeL": 0.8839
    },
    {
      "frame": 50,
      "time": 1.6667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 0.9919,
      "pelvisOffsetY": -0.0849,
      "pelvisOffsetX": 0.0036,
      "pelvisYaw": 0.2051,
      "torso": [
        0.1505,
        0.32,
        0.0265
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.7506,
        0,
        -0.34
      ],
      "armL": [
        -0.6097,
        0,
        0.259
      ],
      "thighR": [
        0.3932,
        0,
        0.0129
      ],
      "thighL": [
        -1.2157,
        0,
        -0.09
      ],
      "kneeR": 0.2431,
      "kneeL": 0.7665
    },
    {
      "frame": 51,
      "time": 1.7,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 1.0004,
      "pelvisOffsetY": -0.0905,
      "pelvisOffsetX": 0.005,
      "pelvisYaw": 0.2059,
      "torso": [
        0.1696,
        0.32,
        0.018
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.8546,
        0,
        -0.34
      ],
      "armL": [
        -0.5619,
        0,
        0.26
      ],
      "thighR": [
        0.4001,
        0,
        0.0101
      ],
      "thighL": [
        -1.1775,
        0,
        -0.09
      ],
      "kneeR": 0.2617,
      "kneeL": 0.6801
    },
    {
      "frame": 52,
      "time": 1.7333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 1.0122,
      "pelvisOffsetY": -0.1002,
      "pelvisOffsetX": 0.0061,
      "pelvisYaw": 0.2064,
      "torso": [
        0.186,
        0.32,
        0.0106
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -0.9532,
        0,
        -0.34
      ],
      "armL": [
        -0.5209,
        0,
        0.2628
      ],
      "thighR": [
        0.3985,
        0,
        0.0076
      ],
      "thighL": [
        -1.0989,
        0,
        -0.09
      ],
      "kneeR": 0.3133,
      "kneeL": 0.5684
    },
    {
      "frame": 53,
      "time": 1.7667,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 1.0292,
      "pelvisOffsetY": -0.1148,
      "pelvisOffsetX": 0.0069,
      "pelvisYaw": 0.2068,
      "torso": [
        0.1985,
        0.32,
        0.0049
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.0388,
        0,
        -0.34
      ],
      "armL": [
        -0.4876,
        0,
        0.2657
      ],
      "thighR": [
        0.4037,
        0,
        0.0067
      ],
      "thighL": [
        -0.9742,
        0,
        -0.09
      ],
      "kneeR": 0.374,
      "kneeL": 0.4115
    },
    {
      "frame": 54,
      "time": 1.8,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 1.0498,
      "pelvisOffsetY": -0.1336,
      "pelvisOffsetX": 0.0074,
      "pelvisYaw": 0.2071,
      "torso": [
        0.2067,
        0.32,
        0.0012
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.1043,
        0,
        -0.34
      ],
      "armL": [
        -0.4627,
        0,
        0.2676
      ],
      "thighR": [
        0.4185,
        0,
        0.0075
      ],
      "thighL": [
        -0.8205,
        0,
        -0.09
      ],
      "kneeR": 0.4339,
      "kneeL": 0.2193
    },
    {
      "frame": 55,
      "time": 1.8333,
      "phase": "Jog_Fwd_Loop",
      "rootZ": 1.0673,
      "pelvisOffsetY": -0.1334,
      "pelvisOffsetX": 0.0077,
      "pelvisYaw": 0.2072,
      "torso": [
        0.2109,
        0.32,
        -0.0008
      ],
      "head": [
        -0.14,
        -0.32,
        -0.08
      ],
      "armR": [
        -1.1444,
        0,
        -0.34
      ],
      "armL": [
        -0.4464,
        0,
        0.2674
      ],
      "thighR": [
        0.4331,
        0,
        0.0092
      ],
      "thighL": [
        -0.6771,
        0,
        -0.09
      ],
      "kneeR": 0.4972,
      "kneeL": 0.0324
    },
    {
      "frame": 56,
      "time": 1.8667,
      "phase": "STOP_BLEND",
      "rootZ": 1.111,
      "pelvisOffsetY": -0.1349,
      "pelvisOffsetX": 0.0069,
      "pelvisYaw": 0.2063,
      "torso": [
        0.1784,
        0.3193,
        0.0057
      ],
      "head": [
        -0.1397,
        -0.3193,
        -0.0798
      ],
      "armR": [
        -1.0959,
        0,
        -0.3395
      ],
      "armL": [
        -0.4656,
        0,
        0.2618
      ],
      "thighR": [
        0.287,
        0,
        0
      ],
      "thighL": [
        -0.9016,
        0,
        -0.0897
      ],
      "kneeR": 0.7196,
      "kneeL": 0.59
    },
    {
      "frame": 57,
      "time": 1.9,
      "phase": "STOP_BLEND",
      "rootZ": 1.198,
      "pelvisOffsetY": -0.1188,
      "pelvisOffsetX": 0.005,
      "pelvisYaw": 0.2019,
      "torso": [
        0.1367,
        0.3137,
        0.0093
      ],
      "head": [
        -0.1215,
        -0.3137,
        -0.0741
      ],
      "armR": [
        -0.9726,
        0,
        -0.3355
      ],
      "armL": [
        -0.4946,
        0,
        0.2515
      ],
      "thighR": [
        0.0001,
        0,
        -0.0181
      ],
      "thighL": [
        -0.8973,
        0,
        -0.0875
      ],
      "kneeR": 0.903,
      "kneeL": 0.8623
    },
    {
      "frame": 58,
      "time": 1.9333,
      "phase": "STOP_BLEND",
      "rootZ": 1.2681,
      "pelvisOffsetY": -0.0598,
      "pelvisOffsetX": 0.0024,
      "pelvisYaw": 0.1939,
      "torso": [
        0.1111,
        0.1976,
        0.0078
      ],
      "head": [
        -0.091,
        -0.2612,
        -0.0453
      ],
      "armR": [
        -0.8108,
        0,
        -0.328
      ],
      "armL": [
        -0.531,
        0,
        0.2401
      ],
      "thighR": [
        -0.3911,
        0,
        -0.046
      ],
      "thighL": [
        -0.7161,
        0,
        -0.0804
      ],
      "kneeR": 0.8745,
      "kneeL": 0.878
    },
    {
      "frame": 59,
      "time": 1.9667,
      "phase": "STOP_BLEND",
      "rootZ": 1.3218,
      "pelvisOffsetY": -0.0483,
      "pelvisOffsetX": -0.0003,
      "pelvisYaw": 0.183,
      "torso": [
        0.1099,
        0.0205,
        0.0079
      ],
      "head": [
        -0.0825,
        -0.1209,
        -0.0245
      ],
      "armR": [
        -0.6377,
        0,
        -0.3175
      ],
      "armL": [
        -0.5679,
        0,
        0.2304
      ],
      "thighR": [
        -0.7955,
        0,
        -0.0876
      ],
      "thighL": [
        -0.4277,
        0,
        -0.0349
      ],
      "kneeR": 0.8344,
      "kneeL": 0.7869
    },
    {
      "frame": 60,
      "time": 2,
      "phase": "STOP_BLEND",
      "rootZ": 1.4431,
      "pelvisOffsetY": -0.0274,
      "pelvisOffsetX": -0.0028,
      "pelvisYaw": 0.1699,
      "torso": [
        0.1336,
        -0.1251,
        0.0183
      ],
      "head": [
        -0.0921,
        0.0022,
        -0.0113
      ],
      "armR": [
        -0.4766,
        0,
        -0.3045
      ],
      "armL": [
        -0.5999,
        0,
        0.2254
      ],
      "thighR": [
        -1.0706,
        0,
        -0.0861
      ],
      "thighL": [
        -0.0837,
        0,
        0.0018
      ],
      "kneeR": 0.7845,
      "kneeL": 0.4973
    },
    {
      "frame": 61,
      "time": 2.0333,
      "phase": "STOP_BLEND",
      "rootZ": 1.496,
      "pelvisOffsetY": -0.0336,
      "pelvisOffsetX": -0.0046,
      "pelvisYaw": 0.1551,
      "torso": [
        0.167,
        -0.2012,
        0.0396
      ],
      "head": [
        -0.1056,
        0.0808,
        -0.0066
      ],
      "armR": [
        -0.3661,
        0,
        -0.2895
      ],
      "armL": [
        -0.626,
        0,
        0.2289
      ],
      "thighR": [
        -1.0046,
        0,
        -0.0842
      ],
      "thighL": [
        0.035,
        0,
        0.0182
      ],
      "kneeR": 0.7264,
      "kneeL": 0.4314
    },
    {
      "frame": 62,
      "time": 2.0667,
      "phase": "STOP_BLEND",
      "rootZ": 1.5115,
      "pelvisOffsetY": -0.0312,
      "pelvisOffsetX": -0.0057,
      "pelvisYaw": 0.1393,
      "torso": [
        0.1595,
        -0.2249,
        0.0573
      ],
      "head": [
        -0.1042,
        0.1299,
        -0.0026
      ],
      "armR": [
        -0.2776,
        0,
        -0.2731
      ],
      "armL": [
        -0.6377,
        0,
        0.2346
      ],
      "thighR": [
        -0.8845,
        0,
        -0.0821
      ],
      "thighL": [
        0.113,
        0,
        0.0308
      ],
      "kneeR": 0.646,
      "kneeL": 0.3211
    },
    {
      "frame": 63,
      "time": 2.1,
      "phase": "STOP_BLEND",
      "rootZ": 1.5197,
      "pelvisOffsetY": -0.0255,
      "pelvisOffsetX": -0.0063,
      "pelvisYaw": 0.1228,
      "torso": [
        0.1439,
        -0.1996,
        0.0634
      ],
      "head": [
        -0.0942,
        0.1535,
        0.0007
      ],
      "armR": [
        -0.2032,
        0,
        -0.2556
      ],
      "armL": [
        -0.6322,
        0,
        0.241
      ],
      "thighR": [
        -0.754,
        0,
        -0.0797
      ],
      "thighL": [
        0.146,
        0,
        0.0393
      ],
      "kneeR": 0.5057,
      "kneeL": 0.2296
    },
    {
      "frame": 64,
      "time": 2.1333,
      "phase": "STOP_BLEND",
      "rootZ": 1.5235,
      "pelvisOffsetY": -0.0194,
      "pelvisOffsetX": -0.0063,
      "pelvisYaw": 0.106,
      "torso": [
        0.1276,
        -0.1733,
        0.0554
      ],
      "head": [
        -0.0835,
        0.157,
        0.0033
      ],
      "armR": [
        -0.1389,
        0,
        -0.2376
      ],
      "armL": [
        -0.6085,
        0,
        0.2448
      ],
      "thighR": [
        -0.6291,
        0,
        -0.077
      ],
      "thighL": [
        0.1351,
        0,
        0.0434
      ],
      "kneeR": 0.4019,
      "kneeL": 0.1868
    },
    {
      "frame": 65,
      "time": 2.1667,
      "phase": "STOP_BLEND",
      "rootZ": 1.5249,
      "pelvisOffsetY": -0.014,
      "pelvisOffsetX": -0.0058,
      "pelvisYaw": 0.0894,
      "torso": [
        0.1111,
        -0.1466,
        0.0474
      ],
      "head": [
        -0.0724,
        0.146,
        0.0048
      ],
      "armR": [
        -0.0843,
        0,
        -0.2195
      ],
      "armL": [
        -0.5667,
        0,
        0.2281
      ],
      "thighR": [
        -0.5079,
        0,
        -0.0741
      ],
      "thighL": [
        0.0871,
        0,
        0.0431
      ],
      "kneeR": 0.3168,
      "kneeL": 0.1942
    },
    {
      "frame": 66,
      "time": 2.2,
      "phase": "STOP_BLEND",
      "rootZ": 1.5254,
      "pelvisOffsetY": -0.0104,
      "pelvisOffsetX": -0.005,
      "pelvisYaw": 0.0732,
      "torso": [
        0.0942,
        -0.1203,
        0.0394
      ],
      "head": [
        -0.0608,
        0.1202,
        0.0052
      ],
      "armR": [
        -0.0403,
        0,
        -0.202
      ],
      "armL": [
        -0.5057,
        0,
        0.2118
      ],
      "thighR": [
        -0.3706,
        0,
        -0.0709
      ],
      "thighL": [
        0.0461,
        0,
        0.0423
      ],
      "kneeR": 0.2213,
      "kneeL": 0.2018
    },
    {
      "frame": 67,
      "time": 2.2333,
      "phase": "STOP_BLEND",
      "rootZ": 1.5255,
      "pelvisOffsetY": -0.0074,
      "pelvisOffsetX": -0.0041,
      "pelvisYaw": 0.0577,
      "torso": [
        0.0776,
        -0.095,
        0.0315
      ],
      "head": [
        -0.0493,
        0.095,
        0.0048
      ],
      "armR": [
        -0.0049,
        0,
        -0.184
      ],
      "armL": [
        -0.4317,
        0,
        0.1964
      ],
      "thighR": [
        -0.2423,
        0,
        -0.0641
      ],
      "thighL": [
        0.0101,
        0,
        0.0416
      ],
      "kneeR": 0.1343,
      "kneeL": 0.1992
    },
    {
      "frame": 68,
      "time": 2.2667,
      "phase": "STOP_BLEND",
      "rootZ": 1.5256,
      "pelvisOffsetY": -0.0046,
      "pelvisOffsetX": -0.0031,
      "pelvisYaw": 0.0433,
      "torso": [
        0.0614,
        -0.0713,
        0.0229
      ],
      "head": [
        -0.0374,
        0.0714,
        0.004
      ],
      "armR": [
        0.0233,
        0,
        -0.1678
      ],
      "armL": [
        -0.3449,
        0,
        0.1822
      ],
      "thighR": [
        -0.1374,
        0,
        -0.055
      ],
      "thighL": [
        -0.0242,
        0,
        0.0407
      ],
      "kneeR": 0.0712,
      "kneeL": 0.1891
    },
    {
      "frame": 69,
      "time": 2.3,
      "phase": "STOP_BLEND",
      "rootZ": 1.5637,
      "pelvisOffsetY": -0.0017,
      "pelvisOffsetX": -0.0022,
      "pelvisYaw": 0.0304,
      "torso": [
        0.0461,
        -0.0499,
        0.0141
      ],
      "head": [
        -0.0248,
        0.0501,
        0.0025
      ],
      "armR": [
        0.0461,
        0,
        -0.1542
      ],
      "armL": [
        -0.2622,
        0,
        0.1697
      ],
      "thighR": [
        -0.0713,
        0,
        -0.0534
      ],
      "thighL": [
        -0.0664,
        0,
        0.0389
      ],
      "kneeR": 0.0594,
      "kneeL": 0.1806
    },
    {
      "frame": 70,
      "time": 2.3333,
      "phase": "STOP_BLEND",
      "rootZ": 1.5938,
      "pelvisOffsetY": -0.0018,
      "pelvisOffsetX": -0.0013,
      "pelvisYaw": 0.0193,
      "torso": [
        0.028,
        -0.0315,
        0.0077
      ],
      "head": [
        -0.0142,
        0.028,
        0.0006
      ],
      "armR": [
        0.0653,
        0,
        -0.1433
      ],
      "armL": [
        -0.1896,
        0,
        0.1593
      ],
      "thighR": [
        -0.0433,
        0,
        -0.0576
      ],
      "thighL": [
        -0.116,
        0,
        0.0363
      ],
      "kneeR": 0.0982,
      "kneeL": 0.1766
    },
    {
      "frame": 71,
      "time": 2.3667,
      "phase": "STOP_BLEND",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0022,
      "pelvisOffsetX": -0.0006,
      "pelvisYaw": 0.0103,
      "torso": [
        0.0151,
        -0.0163,
        0.0041
      ],
      "head": [
        -0.0066,
        0.0078,
        -0.0012
      ],
      "armR": [
        0.0815,
        0,
        -0.1353
      ],
      "armL": [
        -0.1262,
        0,
        0.1512
      ],
      "thighR": [
        0.0073,
        0,
        -0.0549
      ],
      "thighL": [
        -0.1521,
        0,
        0.0347
      ],
      "kneeR": 0.0817,
      "kneeL": 0.1431
    },
    {
      "frame": 72,
      "time": 2.4,
      "phase": "STOP_BLEND",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0027,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0.0039,
      "torso": [
        0.0079,
        -0.0022,
        0.0019
      ],
      "head": [
        -0.0021,
        0.0001,
        -0.0011
      ],
      "armR": [
        0.0967,
        0,
        -0.1297
      ],
      "armL": [
        -0.0822,
        0,
        0.1458
      ],
      "thighR": [
        0.0449,
        0,
        -0.052
      ],
      "thighL": [
        -0.1503,
        0,
        0.0352
      ],
      "kneeR": 0.0539,
      "kneeL": 0.1145
    },
    {
      "frame": 73,
      "time": 2.4333,
      "phase": "STOP_BLEND",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0.0005,
      "torso": [
        0.0033,
        0.0002,
        0.0006
      ],
      "head": [
        0.0006,
        0,
        -0.0003
      ],
      "armR": [
        0.1089,
        0,
        -0.1268
      ],
      "armL": [
        -0.0592,
        0,
        0.1434
      ],
      "thighR": [
        0.0613,
        0,
        -0.0507
      ],
      "thighL": [
        -0.1373,
        0,
        0.0371
      ],
      "kneeR": 0.037,
      "kneeL": 0.0988
    },
    {
      "frame": 74,
      "time": 2.4667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        0,
        0,
        0
      ],
      "head": [
        0.002,
        0.0002,
        0.0001
      ],
      "armR": [
        0.1154,
        0,
        -0.1269
      ],
      "armL": [
        -0.0524,
        0,
        0.144
      ],
      "thighR": [
        0.0639,
        0,
        -0.0498
      ],
      "thighL": [
        -0.1336,
        0,
        0.0374
      ],
      "kneeR": 0.0342,
      "kneeL": 0.0957
    },
    {
      "frame": 75,
      "time": 2.5,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0029,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        0,
        0,
        0
      ],
      "head": [
        0,
        0,
        0
      ],
      "armR": [
        0.1167,
        0,
        -0.1274
      ],
      "armL": [
        -0.0457,
        0,
        0.1454
      ],
      "thighR": [
        0.0659,
        0,
        -0.0488
      ],
      "thighL": [
        -0.1315,
        0,
        0.0375
      ],
      "kneeR": 0.0331,
      "kneeL": 0.0945
    },
    {
      "frame": 76,
      "time": 2.5333,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": 0,
      "pelvisYaw": 0,
      "torso": [
        -0.0031,
        0,
        -0.0005
      ],
      "head": [
        0.0002,
        -0.0002,
        0.0002
      ],
      "armR": [
        0.1197,
        0,
        -0.1273
      ],
      "armL": [
        -0.0444,
        0,
        0.1456
      ],
      "thighR": [
        0.0663,
        0,
        -0.0488
      ],
      "thighL": [
        -0.1312,
        0,
        0.0376
      ],
      "kneeR": 0.0332,
      "kneeL": 0.0947
    },
    {
      "frame": 77,
      "time": 2.5667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0,
      "torso": [
        -0.0061,
        0,
        -0.0009
      ],
      "head": [
        0.0003,
        -0.0003,
        0.0005
      ],
      "armR": [
        0.1214,
        0,
        -0.127
      ],
      "armL": [
        -0.0442,
        0,
        0.1456
      ],
      "thighR": [
        0.0664,
        0,
        -0.049
      ],
      "thighL": [
        -0.1312,
        0,
        0.0377
      ],
      "kneeR": 0.0336,
      "kneeL": 0.0952
    },
    {
      "frame": 78,
      "time": 2.6,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0001,
      "pelvisYaw": 0,
      "torso": [
        -0.009,
        0,
        -0.0014
      ],
      "head": [
        0.0001,
        -0.0005,
        0.0007
      ],
      "armR": [
        0.1218,
        0,
        -0.1264
      ],
      "armL": [
        -0.045,
        0,
        0.1453
      ],
      "thighR": [
        0.0662,
        0,
        -0.0495
      ],
      "thighL": [
        -0.1316,
        0,
        0.0378
      ],
      "kneeR": 0.0342,
      "kneeL": 0.0961
    },
    {
      "frame": 79,
      "time": 2.6333,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.003,
      "pelvisOffsetX": -0.0002,
      "pelvisYaw": 0,
      "torso": [
        -0.0117,
        0,
        -0.0018
      ],
      "head": [
        -0.0003,
        -0.0007,
        0.0009
      ],
      "armR": [
        0.1209,
        0,
        -0.1257
      ],
      "armL": [
        -0.0467,
        0,
        0.1449
      ],
      "thighR": [
        0.0657,
        0,
        -0.0502
      ],
      "thighL": [
        -0.1322,
        0,
        0.0379
      ],
      "kneeR": 0.0352,
      "kneeL": 0.0972
    },
    {
      "frame": 80,
      "time": 2.6667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0002,
      "pelvisYaw": 0,
      "torso": [
        -0.0141,
        0,
        -0.0021
      ],
      "head": [
        -0.0009,
        -0.0009,
        0.001
      ],
      "armR": [
        0.1186,
        0,
        -0.1249
      ],
      "armL": [
        -0.0492,
        0,
        0.1443
      ],
      "thighR": [
        0.065,
        0,
        -0.0511
      ],
      "thighL": [
        -0.1332,
        0,
        0.038
      ],
      "kneeR": 0.0363,
      "kneeL": 0.0987
    },
    {
      "frame": 81,
      "time": 2.7,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0003,
      "pelvisYaw": 0,
      "torso": [
        -0.016,
        0.0001,
        -0.0024
      ],
      "head": [
        -0.0019,
        -0.0012,
        0.0011
      ],
      "armR": [
        0.1146,
        0,
        -0.1238
      ],
      "armL": [
        -0.0528,
        0,
        0.1434
      ],
      "thighR": [
        0.0639,
        0,
        -0.0522
      ],
      "thighL": [
        -0.1347,
        0,
        0.0381
      ],
      "kneeR": 0.0377,
      "kneeL": 0.1004
    },
    {
      "frame": 82,
      "time": 2.7333,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0004,
      "pelvisYaw": 0,
      "torso": [
        -0.0174,
        0.0001,
        -0.0026
      ],
      "head": [
        -0.003,
        -0.0014,
        0.0012
      ],
      "armR": [
        0.1097,
        0,
        -0.1227
      ],
      "armL": [
        -0.057,
        0,
        0.1424
      ],
      "thighR": [
        0.0625,
        0,
        -0.0534
      ],
      "thighL": [
        -0.1365,
        0,
        0.0382
      ],
      "kneeR": 0.0393,
      "kneeL": 0.1023
    },
    {
      "frame": 83,
      "time": 2.7667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0005,
      "pelvisYaw": 0,
      "torso": [
        -0.0183,
        0.0001,
        -0.0028
      ],
      "head": [
        -0.0044,
        -0.0016,
        0.0012
      ],
      "armR": [
        0.1039,
        0,
        -0.1215
      ],
      "armL": [
        -0.0617,
        0,
        0.1413
      ],
      "thighR": [
        0.0608,
        0,
        -0.0547
      ],
      "thighL": [
        -0.1385,
        0,
        0.0382
      ],
      "kneeR": 0.0409,
      "kneeL": 0.1043
    },
    {
      "frame": 84,
      "time": 2.8,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0006,
      "pelvisYaw": 0,
      "torso": [
        -0.0187,
        0.0001,
        -0.0028
      ],
      "head": [
        -0.0059,
        -0.0018,
        0.0012
      ],
      "armR": [
        0.0975,
        0,
        -0.1203
      ],
      "armL": [
        -0.0667,
        0,
        0.1402
      ],
      "thighR": [
        0.059,
        0,
        -0.056
      ],
      "thighL": [
        -0.1407,
        0,
        0.0383
      ],
      "kneeR": 0.0425,
      "kneeL": 0.1063
    },
    {
      "frame": 85,
      "time": 2.8333,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0007,
      "pelvisYaw": 0,
      "torso": [
        -0.0186,
        0.0001,
        -0.0028
      ],
      "head": [
        -0.0077,
        -0.002,
        0.0011
      ],
      "armR": [
        0.0905,
        0,
        -0.119
      ],
      "armL": [
        -0.0722,
        0,
        0.139
      ],
      "thighR": [
        0.0571,
        0,
        -0.0574
      ],
      "thighL": [
        -0.143,
        0,
        0.0383
      ],
      "kneeR": 0.0441,
      "kneeL": 0.1083
    },
    {
      "frame": 86,
      "time": 2.8667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0009,
      "pelvisYaw": 0,
      "torso": [
        -0.0176,
        0.0001,
        -0.0026
      ],
      "head": [
        -0.0096,
        -0.0022,
        0.001
      ],
      "armR": [
        0.083,
        0,
        -0.1178
      ],
      "armL": [
        -0.0779,
        0,
        0.1377
      ],
      "thighR": [
        0.0551,
        0,
        -0.0587
      ],
      "thighL": [
        -0.1455,
        0,
        0.0383
      ],
      "kneeR": 0.0457,
      "kneeL": 0.1104
    },
    {
      "frame": 87,
      "time": 2.9,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.001,
      "pelvisYaw": 0,
      "torso": [
        -0.0162,
        0.0001,
        -0.0024
      ],
      "head": [
        -0.0115,
        -0.0023,
        0.0008
      ],
      "armR": [
        0.0753,
        0,
        -0.1166
      ],
      "armL": [
        -0.0838,
        0,
        0.1365
      ],
      "thighR": [
        0.0531,
        0,
        -0.06
      ],
      "thighL": [
        -0.1479,
        0,
        0.0384
      ],
      "kneeR": 0.0472,
      "kneeL": 0.1123
    },
    {
      "frame": 88,
      "time": 2.9333,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0011,
      "pelvisYaw": 0,
      "torso": [
        -0.0144,
        0,
        -0.0022
      ],
      "head": [
        -0.0133,
        -0.0024,
        0.0006
      ],
      "armR": [
        0.0677,
        0,
        -0.1155
      ],
      "armL": [
        -0.0896,
        0,
        0.1353
      ],
      "thighR": [
        0.0511,
        0,
        -0.0611
      ],
      "thighL": [
        -0.1502,
        0,
        0.0384
      ],
      "kneeR": 0.0486,
      "kneeL": 0.1141
    },
    {
      "frame": 89,
      "time": 2.9667,
      "phase": "Idle_Loop",
      "rootZ": 1.6207,
      "pelvisOffsetY": -0.0031,
      "pelvisOffsetX": -0.0012,
      "pelvisYaw": 0,
      "torso": [
        -0.0123,
        0,
        -0.0019
      ],
      "head": [
        -0.0151,
        -0.0024,
        0.0004
      ],
      "armR": [
        0.0602,
        0,
        -0.1145
      ],
      "armL": [
        -0.0954,
        0,
        0.1341
      ],
      "thighR": [
        0.0492,
        0,
        -0.0622
      ],
      "thighL": [
        -0.1525,
        0,
        0.0384
      ],
      "kneeR": 0.05,
      "kneeL": 0.1157
    }
  ]
},
} as const satisfies Record<string, RetargetSequence>;

export type RetargetSequenceId = keyof typeof RETARGET_SEQUENCES;

export function evaluateRetargetSequence(
  seqId: RetargetSequenceId,
  frameIndex: number,
  offsetX = 0,
  offsetZ = 0,
  yaw = 0,
): {pose: MinecraftCharacterPose; meta: RetargetLibraryFrame} {
  const seq = RETARGET_SEQUENCES[seqId];
  const idx = Math.max(0, Math.min(seq.frames.length - 1, Math.round(frameIndex)));
  const f = seq.frames[idx];
  return {
    meta: f,
    pose: {
      root: [offsetX, 0, f.rootZ + offsetZ],
      yaw,
      sitBlend: 0,
      pelvisOffsetY: f.pelvisOffsetY,
      pelvisOffsetX: f.pelvisOffsetX,
      pelvisYaw: f.pelvisYaw,
      torso: f.torso,
      head: f.head,
      armR: f.armR,
      armL: f.armL,
      thighR: f.thighR,
      thighL: f.thighL,
      kneeR: f.kneeR,
      kneeL: f.kneeL,
    },
  };
}
