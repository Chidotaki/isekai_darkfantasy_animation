import { pathToFileURL } from 'node:url';

const ekza = await import(pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href);
const MC_PX = ekza.MC_PX;

for (const preset of [
  'neutral_relaxed_stance',
  'relaxed_weapon_hold',
  'natural_combat_guard_yuu',
  'natural_combat_guard_kairyu',
]) {
  const rig = preset.includes('kairyu') ? ekza.createKairyuVoxelRig() : ekza.createYuuVoxelRig();
  const pose = new ekza.PoseBuffer(rig);
  const mc = ekza.buildCalibratedStaticPose(preset, 'L');
  const setR = (bn, e) => pose.setLocalQuat(pose.indexOf(bn), ekza.quatFromEuler(e[0], e[1], e[2], 'ZYX'));
  pose.setLocalPos(pose.indexOf('Hips'), [mc.hipsPos[0], 12 * MC_PX * rig.metadata.scale + mc.hipsPos[1], mc.hipsPos[2]]);
  setR('Hips', mc.hipsRot);
  setR('Spine', mc.spineRot);
  setR('Chest', mc.chestRot);
  setR('Head', mc.headRot);
  setR('UpperArm_R', mc.armR);
  setR('Forearm_R', mc.forearmR);
  setR('Hand_R', mc.handR);
  setR('UpperArm_L', mc.armL);
  setR('Forearm_L', mc.forearmL);
  setR('Thigh_R', mc.thighR);
  setR('Calf_R', mc.calfR);
  setR('Thigh_L', mc.thighL);
  setR('Calf_L', mc.calfL);
  pose.evaluateFK(true);

  const com = ekza.analyzeCenterOfMassAndBalance(pose, 0);
  const soleGeom = ekza.evaluateGroundSupportGeometry(pose, [com.comWorld[0], com.comWorld[2]], 0);
  const grip = ekza.evaluateWeaponGripDiagnostics(pose, ekza.buildWeaponGripContract(rig, rig.weapons[0]));
  const kneeL = +((ekza.quatToEuler(pose.getLocalQuat(pose.indexOf('Calf_L')))[0] * 180) / Math.PI).toFixed(1);
  const kneeR = +((ekza.quatToEuler(pose.getLocalQuat(pose.indexOf('Calf_R')))[0] * 180) / Math.PI).toFixed(1);
  console.log(
    preset.padEnd(28),
    `knee=${kneeL}/${kneeR}deg`,
    `soleMinY=${soleGeom.left.minCornerY.toFixed(4)}/${soleGeom.right.minCornerY.toFixed(4)}`,
    `tilt=${soleGeom.left.soleTiltDeg}/${soleGeom.right.soleTiltDeg}deg`,
    `region=${soleGeom.left.contactRegion}/${soleGeom.right.contactRegion}`,
    `margin=${soleGeom.trueSupportMarginM}m`,
    `buried=${grip.crossguardBuriedInFist}`,
    `headClear=${grip.minBladeToHeadPlusHairBoxCm}cm`,
    `wristDeg=${grip.wristRelativeToFistDeg}`,
  );
}

const duelSpec = {
  schemaVersion: 'ekza-scene/v1',
  id: 'unit_clash_canonical_order',
  fps: 60,
  durationSec: 2.6,
  floorY: 0,
  characters: [
    { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.88], startYawRad: 0 },
    { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.86], startYawRad: Math.PI },
  ],
  actions: [
    { id: 'y_coil', characterId: 'yuu', primitive: 'anticipation', startTime: 0.0, duration: 0.55 },
    { id: 'y_slash', characterId: 'yuu', primitive: 'diagonalSlash', startTime: 0.55, duration: 1.15 },
    { id: 'y_rec', characterId: 'yuu', primitive: 'recovery', startTime: 1.70, duration: 0.90 },
    { id: 'k_grd', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 0.65 },
    { id: 'k_par', characterId: 'kairyu', primitive: 'highParry', startTime: 0.65, duration: 1.10 },
    { id: 'k_rec', characterId: 'kairyu', primitive: 'recovery', startTime: 1.75, duration: 0.85 },
  ],
  interactions: [
    {
      id: 'unit_clash_1',
      kind: 'clash',
      attackerId: 'yuu',
      defenderId: 'kairyu',
      contactTime: 1.12,
      leadInSec: 0.16,
      holdDurationSec: 0.14,
      releaseSec: 0.24,
      targetZone: 'high',
      impulseStrength: 0.85,
    },
  ],
};
const rep = ekza.refineCompiledScene(ekza.compileScene(duelSpec)).afterReport;
console.log(
  '\nunit_clash_canonical_order failed categories:',
  JSON.stringify(
    Object.fromEntries(
      Object.entries(rep.categories)
        .filter(([, v]) => v.status !== 'PASS')
        .map(([k, v]) => [k, { status: v.status, score: v.score, metrics: v.metrics }]),
    ),
    null,
    2,
  ),
);
