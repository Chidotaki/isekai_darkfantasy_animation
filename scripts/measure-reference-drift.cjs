// Measures actual 3D FK foot drift (XZ + Y floor contact) across all 180 frames (6.0s @ 30 FPS)
// for KairyuReferenceMotionTest.
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true},
  }).outputText;
  m._compile(code, filename);
};

const {evaluateKairyuReferenceMotion} = require('../src/threejs/animation/kairyuReferenceMotion.ts');

let maxDriftR = 0;
let maxDriftL = 0;
let maxFloorErrR = 0;
let maxFloorErrL = 0;
let worstFrameR = -1;
let worstFrameL = -1;

for (let f = 0; f < 180; f++) {
  const t = f / 30;
  const ev = evaluateKairyuReferenceMotion(t);
  if (ev.plantedR) {
    if (ev.driftRMm > maxDriftR) {
      maxDriftR = ev.driftRMm;
      worstFrameR = f;
    }
    maxFloorErrR = Math.max(maxFloorErrR, Math.abs(ev.actualFeet.footR[1]) * 1000);
  }
  if (ev.plantedL) {
    if (ev.driftLMm > maxDriftL) {
      maxDriftL = ev.driftLMm;
      worstFrameL = f;
    }
    maxFloorErrL = Math.max(maxFloorErrL, Math.abs(ev.actualFeet.footL[1]) * 1000);
  }
}

console.log(JSON.stringify({
  framesChecked: 180,
  maxPlantedDriftRightMm: Number(maxDriftR.toFixed(3)),
  worstFrameRight: worstFrameR,
  maxPlantedDriftLeftMm: Number(maxDriftL.toFixed(3)),
  worstFrameLeft: worstFrameL,
  maxPlantedFloorErrRightMm: Number(maxFloorErrR.toFixed(3)),
  maxPlantedFloorErrLeftMm: Number(maxFloorErrL.toFixed(3)),
}, null, 2));
