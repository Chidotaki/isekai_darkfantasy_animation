/**
 * Authors a controlled, upright 2.6-second 90-degree stepping turn for Tachibana Kairyu
 * (Character Design V1 locked) as an editable Blockbench 5.x project
 * (`assets/blockbench/kairyu-turn-only.bbmodel`) and compiles/verifies a binary glTF 2.0
 * export (`public/assets/voxel-models/kairyu-turn-only.glb`).
 *
 * Key motion corrections vs previous test:
 * - Upright posture (pelvis stays at 11.88..11.98 px; torso pitch <= 1.2 deg; NO crouch/hunch).
 * - Supporting leg stays nearly straight (~4..10 deg soft knee); only the lifted swing foot
 *   bends its knee cleanly (~20..25 deg) to step intentionally.
 * - Explicit pose sequence with rock-solid single-support and double-support foot anchors.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
if (typeof globalThis.createImageBitmap === 'undefined') {
  globalThis.createImageBitmap = async (blob) => {
    const ab = await blob.arrayBuffer();
    const buf = Buffer.from(ab);
    return {width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), byteLength: buf.length};
  };
}
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsDataURL(blob) {
      blob.arrayBuffer().then((ab) => {
        const b64 = Buffer.from(ab).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((ab) => {
        this.result = ab;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

const ROOT_DIR = process.cwd();
const SKIN_PATH = path.join(ROOT_DIR, 'public/assets/voxel-skins/tachibana-kairyu.png');
const BBMODEL_OUT = path.join(ROOT_DIR, 'assets/blockbench/kairyu-turn-only.bbmodel');
const GLB_OUT = path.join(ROOT_DIR, 'public/assets/voxel-models/kairyu-turn-only.glb');

const MC_PX = 0.052;
const KAIRYU_SCALE = 1.02;
const PX_TO_M = MC_PX * KAIRYU_SCALE; // 0.05304 m / px
const SEG_LEN_PX = 6.0;
const HIP_HALF_W_PX = 2.0;
const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

const uuid = (seed) => {
  const h = crypto.createHash('sha1').update(seed).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const round3 = (n) => Math.round(n * 1000) / 1000;

function mcBoxFaces(w, h, d, ox, oy) {
  return {
    east: {uv: [ox + d + w, oy + d, ox + d + w + d, oy + d + h], texture: 0},
    west: {uv: [ox, oy + d, ox + d, oy + d + h], texture: 0},
    up: {uv: [ox + d, oy, ox + d + w, oy + d], texture: 0},
    down: {uv: [ox + d + w, oy, ox + d + w + w, oy + d], texture: 0},
    south: {uv: [ox + d, oy + d, ox + d + w, oy + d + h], texture: 0},
    north: {uv: [ox + d + w + d, oy + d, ox + d + w + d + w, oy + d + h], texture: 0},
  };
}

function mcLegSegFaces(w, d, ox, oy, yStart, yEnd, bottomIsShoe) {
  const sideY = oy + d + yStart;
  const segH = yEnd - yStart;
  const downUv = bottomIsShoe
    ? [ox + d + w, oy, ox + d + w + w, oy + d]
    : [ox + d, oy, ox + d + w, oy + d];
  return {
    east: {uv: [ox + d + w, sideY, ox + d + w + d, sideY + segH], texture: 0},
    west: {uv: [ox, sideY, ox + d, sideY + segH], texture: 0},
    up: {uv: [ox + d, oy, ox + d + w, oy + d], texture: 0},
    down: {uv: downUv, texture: 0},
    south: {uv: [ox + d, sideY, ox + d + w, sideY + segH], texture: 0},
    north: {uv: [ox + d + w + d, sideY, ox + d + w + d + w, sideY + segH], texture: 0},
  };
}

function makeCube(name, from, to, origin, faces, inflate = 0) {
  return {
    name,
    box_uv: false,
    rescale: false,
    locked: false,
    render_order: 'default',
    allow_mirror_modeling: true,
    from,
    to,
    autouv: 0,
    color: 0,
    inflate,
    origin,
    faces,
    type: 'cube',
    uuid: uuid(`turn-cube:${name}`),
  };
}

/**
 * Authoring-time 2-bone leg IK in pixel units (baked into explicit Blockbench keyframes).
 * Uses a gentle knee limit so upright stances stay clean and natural with zero squat.
 */
function solveLegIKPx(hipWorld, footTarget, yawRad) {
  const dx = footTarget[0] - hipWorld[0];
  const dy = footTarget[1] - hipWorld[1];
  const dz = footTarget[2] - hipWorld[2];

  const c = Math.cos(-yawRad);
  const s = Math.sin(-yawRad);
  const localX = dx * c + dz * s;
  const localY = dy;
  const localZ = -dx * s + dz * c;

  const distRaw = Math.hypot(localZ, localY);
  const maxReach = 2 * SEG_LEN_PX - 0.008;
  const dist = Math.max(4.0, Math.min(maxReach, distRaw));

  const cosKnee = Math.max(-1, Math.min(1, 1 - (dist * dist) / (2 * SEG_LEN_PX * SEG_LEN_PX)));
  const kneeRad = Math.PI - Math.acos(cosKnee);
  const targetAngle = Math.atan2(localZ, -localY);
  const legX = -targetAngle - kneeRad * 0.5;
  const legZ = Math.max(-0.16, Math.min(0.16, Math.atan2(localX, Math.max(3.5, -localY))));
  return {
    thighDeg: [round3(legX * RAD2DEG), 0, round3(legZ * RAD2DEG)],
    shinDeg: [round3(kneeRad * RAD2DEG), 0, 0],
  };
}

/**
 * Explicitly authored 2.6-second controlled 90-degree stepping turn (+X -> +Z):
 *
 *   0.00s - 0.25s : Calm upright stance facing +X (both feet grounded)
 *   0.25s - 0.60s : Head & shoulders lead toward +Z; subtle weight shift onto supporting Left foot
 *   0.60s - 1.10s : Free Right foot lifts cleanly and steps toward +Z (Left foot stays LOCKED)
 *   1.10s - 1.45s : Right foot plants firmly; smooth double-support weight transfer onto Right
 *   1.45s - 2.00s : Trailing Left foot lifts cleanly and repositions beside Right (Right LOCKED)
 *   2.00s - 2.60s : Controlled upright settle facing +Z (both feet grounded, natural arm follow-through)
 *
 * Notice pelvis Y stays strictly upright (11.90..11.98 px) and torso pitch stays <= 1.2 deg!
 */
const TURN_BEATS = [
  // 1. Calm upright stance facing +X (yaw = 90 deg)
  {
    t: 0.0,
    pelvisPx: [0.0, 11.98, 0.0],
    yawDeg: 90,
    torsoDeg: [0.0, 0.0, 0.0],
    headDeg: [0.5, 0.0, 0.0],
    armRDeg: [2.0, 0.0, 3.2],
    armLDeg: [2.0, 0.0, -3.2],
    footRPx: [0.0, 0.0, 2.0],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: true,
    plantedL: true,
  },
  {
    t: 0.25,
    pelvisPx: [0.0, 11.97, -0.2],
    yawDeg: 90,
    torsoDeg: [0.2, -3.0, 0.3],
    headDeg: [0.8, -12.0, 0.0],
    armRDeg: [2.5, 0.0, 3.2],
    armLDeg: [1.8, 0.0, -3.2],
    footRPx: [0.0, 0.0, 2.0],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: true,
    plantedL: true,
  },
  // 2. Head & shoulders lead; subtle weight shift onto supporting Left foot
  {
    t: 0.55,
    pelvisPx: [0.0, 11.95, -1.0],
    yawDeg: 86,
    torsoDeg: [0.8, -10.0, 1.0],
    headDeg: [1.0, -28.0, 0.0],
    armRDeg: [4.0, 0.0, 3.8],
    armLDeg: [-2.0, 0.0, -3.6],
    footRPx: [0.0, 0.0, 2.0],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: true,
    plantedL: true,
  },
  // 3. Free Right foot lifts cleanly and steps out toward +Z (Left foot LOCKED at [0, 0, -2.0])
  {
    t: 0.78,
    pelvisPx: [-0.2, 11.96, -0.7],
    yawDeg: 74,
    torsoDeg: [0.8, -14.0, 1.0],
    headDeg: [0.6, -32.0, 0.0],
    armRDeg: [-4.0, 0.0, 4.0],
    armLDeg: [5.0, 0.0, -3.8],
    footRPx: [-0.8, 0.72, 1.5],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: false,
    plantedL: true,
  },
  {
    t: 0.98,
    pelvisPx: [-0.5, 11.96, -0.25],
    yawDeg: 58,
    torsoDeg: [0.8, -12.0, 0.7],
    headDeg: [0.5, -26.0, 0.0],
    armRDeg: [-6.5, 0.0, 3.8],
    armLDeg: [7.0, 0.0, -3.6],
    footRPx: [-1.5, 0.38, 1.2],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: false,
    plantedL: true,
  },
  // 4. Right foot plants intentionally at [-1.9, 0, +1.0]; double-support weight transfer
  {
    t: 1.15,
    pelvisPx: [-0.7, 11.95, 0.15],
    yawDeg: 44,
    torsoDeg: [0.6, -9.0, 0.2],
    headDeg: [0.5, -18.0, 0.0],
    armRDeg: [-5.5, 0.0, 3.5],
    armLDeg: [6.0, 0.0, -3.4],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: true,
    plantedL: true,
  },
  {
    t: 1.38,
    pelvisPx: [-0.75, 11.96, 0.65],
    yawDeg: 28,
    torsoDeg: [0.6, -6.0, -0.6],
    headDeg: [0.5, -10.0, 0.0],
    armRDeg: [-3.0, 0.0, 3.4],
    armLDeg: [4.0, 0.0, -3.4],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [0.0, 0.0, -2.0],
    plantedR: true,
    plantedL: true,
  },
  // 5. Trailing Left foot lifts cleanly & repositions beside Right (Right LOCKED at [-1.9, 0, +1.0])
  {
    t: 1.62,
    pelvisPx: [-0.45, 11.97, 0.92],
    yawDeg: 14,
    torsoDeg: [0.6, -3.0, -1.0],
    headDeg: [0.5, -4.0, 0.0],
    armRDeg: [2.5, 0.0, 3.5],
    armLDeg: [-2.5, 0.0, -3.5],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [1.3, 0.68, -0.5],
    plantedR: true,
    plantedL: false,
  },
  {
    t: 1.86,
    pelvisPx: [-0.12, 11.97, 1.0],
    yawDeg: 4,
    torsoDeg: [0.4, -1.0, -0.5],
    headDeg: [0.5, -1.0, 0.0],
    armRDeg: [4.0, 0.0, 3.3],
    armLDeg: [-1.8, 0.0, -3.3],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [1.9, 0.28, 0.55],
    plantedR: true,
    plantedL: false,
  },
  // 6. Left foot plants squarely beside Right; calm upright settle facing +Z (yaw = 0 deg)
  {
    t: 2.08,
    pelvisPx: [0.0, 11.96, 1.0],
    yawDeg: 0,
    torsoDeg: [0.3, 1.0, 0.2],
    headDeg: [0.5, 0.8, 0.0],
    armRDeg: [3.0, 0.0, 3.2],
    armLDeg: [1.0, 0.0, -3.2],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [2.0, 0.0, 1.0],
    plantedR: true,
    plantedL: true,
  },
  {
    t: 2.35,
    pelvisPx: [0.05, 11.97, 1.0],
    yawDeg: 0,
    torsoDeg: [0.1, 0.3, 0.0],
    headDeg: [0.5, 0.2, 0.0],
    armRDeg: [2.2, 0.0, 3.2],
    armLDeg: [1.8, 0.0, -3.2],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [2.0, 0.0, 1.0],
    plantedR: true,
    plantedL: true,
  },
  {
    t: 2.6,
    pelvisPx: [0.05, 11.98, 1.0],
    yawDeg: 0,
    torsoDeg: [0.0, 0.0, 0.0],
    headDeg: [0.5, 0.0, 0.0],
    armRDeg: [2.0, 0.0, 3.2],
    armLDeg: [2.0, 0.0, -3.2],
    footRPx: [-1.9, 0.0, 1.0],
    footLPx: [2.0, 0.0, 1.0],
    plantedR: true,
    plantedL: true,
  },
];

function computeBeatTransforms(beat) {
  const yawRad = beat.yawDeg * DEG2RAD;
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  const hipRWorld = [
    beat.pelvisPx[0] + -HIP_HALF_W_PX * c,
    beat.pelvisPx[1],
    beat.pelvisPx[2] - -HIP_HALF_W_PX * s,
  ];
  const hipLWorld = [
    beat.pelvisPx[0] + HIP_HALF_W_PX * c,
    beat.pelvisPx[1],
    beat.pelvisPx[2] - HIP_HALF_W_PX * s,
  ];

  const legR = solveLegIKPx(hipRWorld, beat.footRPx, yawRad);
  const legL = solveLegIKPx(hipLWorld, beat.footLPx, yawRad);

  return {
    t: beat.t,
    rootPos: [round3(beat.pelvisPx[0]), round3(beat.pelvisPx[1] - 12.0), round3(beat.pelvisPx[2])],
    rootRot: [0, round3(beat.yawDeg), 0],
    torsoRot: beat.torsoDeg,
    headRot: beat.headDeg,
    armRRot: beat.armRDeg,
    armLRot: beat.armLDeg,
    thighRRot: legR.thighDeg,
    shinRRot: legR.shinDeg,
    thighLRot: legL.thighDeg,
    shinLRot: legL.shinDeg,
  };
}

function makeKeyframe(channel, time, vec, interpolation = 'catmullrom') {
  return {
    channel,
    data_points: [{x: String(vec[0]), y: String(vec[1]), z: String(vec[2])}],
    uuid: uuid(`turn-kf:${channel}:${time}:${vec.join(',')}`),
    time,
    color: -1,
    interpolation,
  };
}

function buildBbmodel(skinPngBuffer) {
  const skinB64 = skinPngBuffer.toString('base64');

  const cubes = {
    headBase: makeCube('head_base', [-4, 24, -4], [4, 32, 4], [0, 23.92, 0], mcBoxFaces(8, 8, 8, 0, 0)),
    headOverlay: makeCube('head_overlay', [-4, 24, -4], [4, 32, 4], [0, 23.92, 0], mcBoxFaces(8, 8, 8, 32, 0), 0.45),
    torsoBase: makeCube('torso_base', [-4, 12, -2], [4, 24, 2], [0, 12, 0], mcBoxFaces(8, 12, 4, 16, 16)),
    torsoOverlay: makeCube('torso_overlay', [-4, 12, -2], [4, 24, 2], [0, 12, 0], mcBoxFaces(8, 12, 4, 16, 32), 0.28),
    armRBase: makeCube('arm_r_base', [-8, 12, -2], [-4, 24, 2], [-6, 22, 0], mcBoxFaces(4, 12, 4, 40, 16)),
    armROverlay: makeCube('arm_r_overlay', [-8, 12, -2], [-4, 24, 2], [-6, 22, 0], mcBoxFaces(4, 12, 4, 40, 32), 0.28),
    armLBase: makeCube('arm_l_base', [4, 12, -2], [8, 24, 2], [6, 22, 0], mcBoxFaces(4, 12, 4, 32, 48)),
    armLOverlay: makeCube('arm_l_overlay', [4, 12, -2], [8, 24, 2], [6, 22, 0], mcBoxFaces(4, 12, 4, 48, 48), 0.28),
    thighR: makeCube('thigh_r_geo', [-3.98, 5.2, -1.98], [-0.02, 12, 1.98], [-2, 12, 0], mcLegSegFaces(4, 4, 0, 16, 0, 6.8, false)),
    shinR: makeCube('shin_r_geo', [-4, 0, -2], [0, 7.6, 2], [-2, 6, 0], mcLegSegFaces(4, 4, 0, 16, 4.4, 12, true)),
    thighL: makeCube('thigh_l_geo', [0.02, 5.2, -1.98], [3.98, 12, 1.98], [2, 12, 0], mcLegSegFaces(4, 4, 16, 48, 0, 6.8, false)),
    shinL: makeCube('shin_l_geo', [0, 0, -2], [4, 7.6, 2], [2, 6, 0], mcLegSegFaces(4, 4, 16, 48, 4.4, 12, true)),
  };

  const groupIds = {
    root: uuid('turn-group:root'),
    torso: uuid('turn-group:torso'),
    head: uuid('turn-group:head'),
    arm_r: uuid('turn-group:arm_r'),
    arm_l: uuid('turn-group:arm_l'),
    thigh_r: uuid('turn-group:thigh_r'),
    shin_r: uuid('turn-group:shin_r'),
    thigh_l: uuid('turn-group:thigh_l'),
    shin_l: uuid('turn-group:shin_l'),
  };

  const makeGroup = (name, origin, children) => ({
    name,
    origin,
    color: 0,
    uuid: groupIds[name],
    export: true,
    mirror_uv: false,
    isOpen: true,
    locked: false,
    visibility: true,
    autouv: 0,
    children,
  });

  const outliner = [
    makeGroup('root', [0, 0, 0], [
      makeGroup('torso', [0, 12, 0], [
        cubes.torsoBase.uuid,
        cubes.torsoOverlay.uuid,
        makeGroup('head', [0, 23.92, 0], [cubes.headBase.uuid, cubes.headOverlay.uuid]),
        makeGroup('arm_r', [-6, 22, 0], [cubes.armRBase.uuid, cubes.armROverlay.uuid]),
        makeGroup('arm_l', [6, 22, 0], [cubes.armLBase.uuid, cubes.armLOverlay.uuid]),
      ]),
      makeGroup('thigh_r', [-2, 12, 0], [
        cubes.thighR.uuid,
        makeGroup('shin_r', [-2, 6, 0], [cubes.shinR.uuid]),
      ]),
      makeGroup('thigh_l', [2, 12, 0], [
        cubes.thighL.uuid,
        makeGroup('shin_l', [2, 6, 0], [cubes.shinL.uuid]),
      ]),
    ]),
  ];

  const beats = TURN_BEATS.map(computeBeatTransforms);
  const animators = {
    [groupIds.root]: {
      name: 'root',
      type: 'bone',
      keyframes: [
        ...beats.map((b) => makeKeyframe('position', b.t, b.rootPos, 'catmullrom')),
        ...beats.map((b) => makeKeyframe('rotation', b.t, b.rootRot, 'catmullrom')),
      ],
    },
    [groupIds.torso]: {
      name: 'torso',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.torsoRot, 'catmullrom')),
    },
    [groupIds.head]: {
      name: 'head',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.headRot, 'catmullrom')),
    },
    [groupIds.arm_r]: {
      name: 'arm_r',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.armRRot, 'catmullrom')),
    },
    [groupIds.arm_l]: {
      name: 'arm_l',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.armLRot, 'catmullrom')),
    },
    [groupIds.thigh_r]: {
      name: 'thigh_r',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.thighRRot, 'catmullrom')),
    },
    [groupIds.shin_r]: {
      name: 'shin_r',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.shinRRot, 'catmullrom')),
    },
    [groupIds.thigh_l]: {
      name: 'thigh_l',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.thighLRot, 'catmullrom')),
    },
    [groupIds.shin_l]: {
      name: 'shin_l',
      type: 'bone',
      keyframes: beats.map((b) => makeKeyframe('rotation', b.t, b.shinLRot, 'catmullrom')),
    },
  };

  return {
    meta: {format_version: '4.10', model_format: 'free', box_uv: false},
    name: 'tachibana_kairyu_turn_only_v2',
    model_identifier: 'tachibana_kairyu_turn_only_v2',
    visible_box: [1, 1, 0],
    variable_placeholders: '',
    variable_placeholder_buttons: [],
    timeline_setups: [],
    unhandled_root_fields: {},
    resolution: {width: 64, height: 64},
    elements: Object.values(cubes),
    outliner,
    textures: [
      {
        path: 'tachibana-kairyu.png',
        name: 'tachibana-kairyu.png',
        folder: '',
        namespace: '',
        id: '0',
        group: '',
        width: 64,
        height: 64,
        uv_width: 64,
        uv_height: 64,
        particle: false,
        use_as_default: true,
        layers_enabled: false,
        sync_to_project: '',
        render_mode: 'default',
        render_sides: 'auto',
        frame_time: 1,
        frame_order_type: 'loop',
        frame_order: '',
        frame_interpolate: false,
        visible: true,
        internal: true,
        saved: true,
        uuid: uuid('turn-tex:tachibana-kairyu'),
        relative_path: '../../public/assets/voxel-skins/tachibana-kairyu.png',
        source: `data:image/png;base64,${skinB64}`,
      },
    ],
    animations: [
      {
        uuid: uuid('turn-anim:kairyu_stepping_turn_90'),
        name: 'kairyu_stepping_turn_90',
        loop: 'once',
        override: false,
        length: 2.6,
        snapping: 30,
        selected: true,
        saved: true,
        path: '',
        anim_time_update: '',
        blend_weight: '',
        start_delay: '',
        loop_delay: '',
        animators,
      },
    ],
  };
}

function compileBbmodelToThree(bbmodel) {
  const resW = bbmodel.resolution.width;
  const resH = bbmodel.resolution.height;
  const elemMap = new Map(bbmodel.elements.map((e) => [e.uuid, e]));

  const baseMat = new THREE.MeshStandardMaterial({
    name: 'kairyu_skin_base',
    roughness: 0.92,
    metalness: 0.0,
  });
  const overlayMat = new THREE.MeshStandardMaterial({
    name: 'kairyu_skin_overlay',
    roughness: 0.92,
    metalness: 0.0,
    transparent: false,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  function buildCubeMesh(cube, parentOrigin) {
    const inf = cube.inflate || 0;
    const w = cube.to[0] - cube.from[0] + inf * 2;
    const h = cube.to[1] - cube.from[1] + inf * 2;
    const d = cube.to[2] - cube.from[2] + inf * 2;
    const geom = new THREE.BoxGeometry(w, h, d);

    const faceOrder = ['east', 'west', 'up', 'down', 'south', 'north'];
    const uvAttr = geom.attributes.uv;
    faceOrder.forEach((faceKey, faceIdx) => {
      const [x1, y1, x2, y2] = cube.faces[faceKey].uv;
      const u0 = x1 / resW;
      const u1 = x2 / resW;
      // glTF 2.0 top-left UV origin (flipY = false)
      const vTop = y1 / resH;
      const vBot = y2 / resH;
      const base = faceIdx * 4;
      uvAttr.setXY(base + 0, u0, vTop);
      uvAttr.setXY(base + 1, u1, vTop);
      uvAttr.setXY(base + 2, u0, vBot);
      uvAttr.setXY(base + 3, u1, vBot);
    });
    uvAttr.needsUpdate = true;

    const mesh = new THREE.Mesh(geom, inf > 0 ? overlayMat : baseMat);
    mesh.name = cube.name;
    const cx = (cube.from[0] + cube.to[0]) * 0.5;
    const cy = (cube.from[1] + cube.to[1]) * 0.5;
    const cz = (cube.from[2] + cube.to[2]) * 0.5;
    mesh.position.set(cx - parentOrigin[0], cy - parentOrigin[1], cz - parentOrigin[2]);
    return mesh;
  }

  const groupNodes = new Map();
  function buildGroup(node, parentOrigin) {
    const g = new THREE.Group();
    g.name = node.name;
    const orig = node.origin || [0, 0, 0];
    g.position.set(orig[0] - parentOrigin[0], orig[1] - parentOrigin[1], orig[2] - parentOrigin[2]);
    groupNodes.set(node.uuid, g);
    for (const child of node.children || []) {
      if (typeof child === 'string') {
        const cube = elemMap.get(child);
        if (cube) g.add(buildCubeMesh(cube, orig));
      } else {
        g.add(buildGroup(child, orig));
      }
    }
    return g;
  }

  const scaleRoot = new THREE.Group();
  scaleRoot.name = 'kairyu_v1_scale';
  scaleRoot.scale.set(PX_TO_M, PX_TO_M, PX_TO_M);
  for (const topNode of bbmodel.outliner) {
    scaleRoot.add(buildGroup(topNode, [0, 0, 0]));
  }

  const bbAnim = bbmodel.animations[0];
  const tracks = [];
  for (const [boneUuid, animator] of Object.entries(bbAnim.animators)) {
    const node = groupNodes.get(boneUuid);
    if (!node) continue;
    const basePos = node.position.clone();
    const posKfs = animator.keyframes.filter((k) => k.channel === 'position').sort((a, b) => a.time - b.time);
    const rotKfs = animator.keyframes.filter((k) => k.channel === 'rotation').sort((a, b) => a.time - b.time);

    if (posKfs.length > 0) {
      const times = [];
      const values = [];
      for (const kf of posKfs) {
        const dp = kf.data_points[0];
        times.push(kf.time);
        values.push(basePos.x + Number(dp.x), basePos.y + Number(dp.y), basePos.z + Number(dp.z));
      }
      tracks.push(new THREE.VectorKeyframeTrack(`${node.name}.position`, times, values));
    }
    if (rotKfs.length > 0) {
      const times = [];
      const values = [];
      const euler = new THREE.Euler(0, 0, 0, 'XYZ');
      const quat = new THREE.Quaternion();
      for (const kf of rotKfs) {
        const dp = kf.data_points[0];
        euler.set(Number(dp.x) * DEG2RAD, Number(dp.y) * DEG2RAD, Number(dp.z) * DEG2RAD, 'XYZ');
        quat.setFromEuler(euler);
        times.push(kf.time);
        values.push(quat.x, quat.y, quat.z, quat.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values));
    }
  }

  const clip = new THREE.AnimationClip(bbAnim.name, bbAnim.length, tracks);
  return {sceneRoot: scaleRoot, clip};
}

async function exportGlbWithEmbeddedPng(sceneRoot, clip, pngBuffer) {
  const exporter = new GLTFExporter();
  const gltfJson = await new Promise((resolve, reject) => {
    exporter.parse(sceneRoot, resolve, reject, {binary: false, animations: [clip], onlyVisible: true});
  });

  const origBin = Buffer.from(gltfJson.buffers[0].uri.split(',')[1], 'base64');
  const pad4 = (n) => (4 - (n % 4)) % 4;
  const origPad = pad4(origBin.length);
  const pngOffset = origBin.length + origPad;
  const pngPad = pad4(pngBuffer.length);
  const combinedBin = Buffer.concat([origBin, Buffer.alloc(origPad, 0), pngBuffer, Buffer.alloc(pngPad, 0)]);

  delete gltfJson.buffers[0].uri;
  gltfJson.buffers[0].byteLength = combinedBin.length;

  const pngBufferViewIdx = gltfJson.bufferViews.length;
  gltfJson.bufferViews.push({buffer: 0, byteOffset: pngOffset, byteLength: pngBuffer.length});
  gltfJson.images = [{bufferView: pngBufferViewIdx, mimeType: 'image/png', name: 'tachibana-kairyu'}];
  gltfJson.samplers = [{magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071}];
  gltfJson.textures = [{sampler: 0, source: 0, name: 'tachibana-kairyu'}];

  for (const mat of gltfJson.materials || []) {
    mat.pbrMetallicRoughness = mat.pbrMetallicRoughness || {};
    mat.pbrMetallicRoughness.baseColorTexture = {index: 0};
    if (mat.name === 'kairyu_skin_overlay') {
      mat.alphaMode = 'MASK';
      mat.alphaCutoff = 0.5;
      mat.doubleSided = true;
    }
  }

  const jsonBytes = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonPad = pad4(jsonBytes.length);
  const jsonChunk = Buffer.concat([jsonBytes, Buffer.alloc(jsonPad, 0x20)]);

  const totalLength = 12 + 8 + jsonChunk.length + 8 + combinedBin.length;
  const glb = Buffer.alloc(totalLength);
  let offset = 0;
  glb.writeUInt32LE(0x46546c67, offset); offset += 4;
  glb.writeUInt32LE(2, offset); offset += 4;
  glb.writeUInt32LE(totalLength, offset); offset += 4;
  glb.writeUInt32LE(jsonChunk.length, offset); offset += 4;
  glb.writeUInt32LE(0x4e4f534a, offset); offset += 4;
  jsonChunk.copy(glb, offset); offset += jsonChunk.length;
  glb.writeUInt32LE(combinedBin.length, offset); offset += 4;
  glb.writeUInt32LE(0x004e4942, offset); offset += 4;
  combinedBin.copy(glb, offset);
  return glb;
}

async function verifyTurnGlb(glbBuffer) {
  const loader = new GLTFLoader();
  const ab = glbBuffer.buffer.slice(glbBuffer.byteOffset, glbBuffer.byteOffset + glbBuffer.byteLength);
  const parsed = await new Promise((resolve, reject) => loader.parse(ab, '', resolve, reject));
  const clip = parsed.animations[0];
  const mixer = new THREE.AnimationMixer(parsed.scene);
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();

  const shinR = parsed.scene.getObjectByName('shin_r');
  const shinL = parsed.scene.getObjectByName('shin_l');
  const torso = parsed.scene.getObjectByName('torso');
  let maxKneeStanceDeg = 0;
  let maxKneeSwingDeg = 0;
  let maxTorsoPitchDeg = 0;
  let minFootYmm = Infinity;

  const soleLocal = new THREE.Vector3(0, -6.0, 0);
  const tmp = new THREE.Vector3();
  const euler = new THREE.Euler();

  for (let f = 0; f < 78; f++) {
    const t = f / 30;
    mixer.setTime(t);
    parsed.scene.updateMatrixWorld(true);

    euler.setFromQuaternion(torso.quaternion, 'XYZ');
    maxTorsoPitchDeg = Math.max(maxTorsoPitchDeg, Math.abs(euler.x * RAD2DEG));

    euler.setFromQuaternion(shinR.quaternion, 'XYZ');
    const kneeRDeg = Math.abs(euler.x * RAD2DEG);
    euler.setFromQuaternion(shinL.quaternion, 'XYZ');
    const kneeLDeg = Math.abs(euler.x * RAD2DEG);

    // During R swing (0.60..1.10), L is stance; during L swing (1.45..2.00), R is stance
    if (t >= 0.6 && t <= 1.1) {
      maxKneeStanceDeg = Math.max(maxKneeStanceDeg, kneeLDeg);
      maxKneeSwingDeg = Math.max(maxKneeSwingDeg, kneeRDeg);
    } else if (t >= 1.45 && t <= 2.0) {
      maxKneeStanceDeg = Math.max(maxKneeStanceDeg, kneeRDeg);
      maxKneeSwingDeg = Math.max(maxKneeSwingDeg, kneeLDeg);
    } else {
      maxKneeStanceDeg = Math.max(maxKneeStanceDeg, kneeRDeg, kneeLDeg);
    }

    tmp.copy(soleLocal).applyMatrix4(shinR.matrixWorld);
    minFootYmm = Math.min(minFootYmm, tmp.y * 1000);
    tmp.copy(soleLocal).applyMatrix4(shinL.matrixWorld);
    minFootYmm = Math.min(minFootYmm, tmp.y * 1000);
  }

  return {
    glbBytes: glbBuffer.length,
    clipName: clip.name,
    clipDurationSec: round3(clip.duration),
    trackCount: clip.tracks.length,
    maxStanceKneeDeg: round3(maxKneeStanceDeg),
    maxSwingKneeDeg: round3(maxKneeSwingDeg),
    maxTorsoPitchDeg: round3(maxTorsoPitchDeg),
    minFootYmm: round3(minFootYmm),
  };
}

async function main() {
  const skinPng = fs.readFileSync(SKIN_PATH);
  const bbmodel = buildBbmodel(skinPng);

  fs.mkdirSync(path.dirname(BBMODEL_OUT), {recursive: true});
  fs.writeFileSync(BBMODEL_OUT, JSON.stringify(bbmodel, null, 2), 'utf8');

  const loaded = JSON.parse(fs.readFileSync(BBMODEL_OUT, 'utf8'));
  const {sceneRoot, clip} = compileBbmodelToThree(loaded);
  const glbBuffer = await exportGlbWithEmbeddedPng(sceneRoot, clip, skinPng);

  fs.mkdirSync(path.dirname(GLB_OUT), {recursive: true});
  fs.writeFileSync(GLB_OUT, glbBuffer);

  const verification = await verifyTurnGlb(glbBuffer);
  console.log(JSON.stringify({bbmodelPath: BBMODEL_OUT, glbPath: GLB_OUT, verification}, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
