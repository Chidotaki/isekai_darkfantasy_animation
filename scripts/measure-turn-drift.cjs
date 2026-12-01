// Measures actual 3D FK planted-foot drift (mm) across all 75 frames (2.5s @ 30 FPS) for V4 vs V5 turn.
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true},
  }).outputText;
  m._compile(code, filename);
};

const {stopAndTurnV1} = require('../src/threejs/animation/characterV1Motion.ts');
const {computeActualWorldFeet, evaluateSteppingTurn90} = require('../src/threejs/animation/steppingTurnV5.ts');

const distXZ = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]) * 1000; // mm

// Measure V5 planted-foot drift (actual 3D FK sole vs fixed world anchor)
let v5MaxDriftL = 0;
let v5MaxDriftR = 0;
let v5MaxFloorErr = 0;
for (let f = 0; f < 75; f++) {
  const t = f / 30;
  const ev = evaluateSteppingTurn90('tachibana-kairyu', t, [0, 0, 0]);
  if (ev.contact === 'left' || (ev.contact === 'both' && t < 1.14)) {
    const d = distXZ(ev.actualFeet.footL, [ev.anchorL[0], 0, ev.anchorL[1]]);
    v5MaxDriftL = Math.max(v5MaxDriftL, d);
    v5MaxFloorErr = Math.max(v5MaxFloorErr, Math.abs(ev.actualFeet.footL[1]) * 1000);
  }
  if (ev.contact === 'right' || (ev.contact === 'both' && t >= 1.14)) {
    const d = distXZ(ev.actualFeet.footR, [ev.anchorR[0], 0, ev.anchorR[1]]);
    v5MaxDriftR = Math.max(v5MaxDriftR, d);
    v5MaxFloorErr = Math.max(v5MaxFloorErr, Math.abs(ev.actualFeet.footR[1]) * 1000);
  }
}

// Measure V4 planted-foot drift during its declared support phases (Step 1: Right foot planted, Step 2: Left foot planted)
const v4Start = stopAndTurnV1('tachibana-kairyu', 0.1, {pos: [0, 0, 0], startYaw: Math.PI / 2, endYaw: 0, startTime: 0.1, endTime: 2.3});
const v4AnchorR = computeActualWorldFeet('tachibana-kairyu', v4Start).footR;
const v4Mid = stopAndTurnV1('tachibana-kairyu', 0.1 + 2.2 * 0.64, {pos: [0, 0, 0], startYaw: Math.PI / 2, endYaw: 0, startTime: 0.1, endTime: 2.3});
const v4AnchorL = computeActualWorldFeet('tachibana-kairyu', v4Mid).footL;

let v4MaxDriftR = 0;
let v4MaxDriftL = 0;
for (let f = 0; f < 75; f++) {
  const t = f / 30;
  const u = (t - 0.1) / 2.2;
  const p = stopAndTurnV1('tachibana-kairyu', t, {pos: [0, 0, 0], startYaw: Math.PI / 2, endYaw: 0, startTime: 0.1, endTime: 2.3});
  const feet = computeActualWorldFeet('tachibana-kairyu', p);
  if (u >= 0 && u < 0.64) {
    v4MaxDriftR = Math.max(v4MaxDriftR, distXZ(feet.footR, v4AnchorR));
  } else if (u >= 0.64 && u <= 1.0) {
    v4MaxDriftL = Math.max(v4MaxDriftL, distXZ(feet.footL, v4AnchorL));
  }
}

console.log(JSON.stringify({
  v5: {
    maxPlantedDriftLeftMm: Number(v5MaxDriftL.toFixed(3)),
    maxPlantedDriftRightMm: Number(v5MaxDriftR.toFixed(3)),
    maxPlantedFloorHeightErrorMm: Number(v5MaxFloorErr.toFixed(3)),
  },
  v4: {
    maxPlantedDriftRightMm: Number(v4MaxDriftR.toFixed(3)),
    maxPlantedDriftLeftMm: Number(v4MaxDriftL.toFixed(3)),
  },
}, null, 2));
