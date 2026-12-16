import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const RECOVERY_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase33-recovery';
const BASELINE_DIR = 'D:/AnimationEngineProject/out/project-ekza-validation';
const THREE_DIR = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three';
const FFMPEG = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
const FFPROBE = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe';
const CHROME_EXE = 'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe';
const PW_PKG = 'D:/AnimationEngineProject/out/ekza-studio-lab/node_modules/playwright/index.mjs';

const TEST_IDS = [
  'testA_natural_guard',
  'testB_natural_approach',
  'testC_single_slash',
  'testD_single_clash',
  'testE_continuous_combo',
];

const BONE_PARENTS = [
  ['Root', null],
  ['Hips', 'Root'],
  ['Spine', 'Hips'],
  ['Chest', 'Spine'],
  ['Neck', 'Chest'],
  ['Head', 'Neck'],
  ['UpperArm_R', 'Chest'],
  ['Forearm_R', 'UpperArm_R'],
  ['Hand_R', 'Forearm_R'],
  ['Weapon_R', 'Hand_R'],
  ['UpperArm_L', 'Chest'],
  ['Forearm_L', 'UpperArm_L'],
  ['Hand_L', 'Forearm_L'],
  ['Weapon_L', 'Hand_L'],
  ['Thigh_R', 'Hips'],
  ['Calf_R', 'Thigh_R'],
  ['Foot_R', 'Calf_R'],
  ['Thigh_L', 'Hips'],
  ['Calf_L', 'Thigh_L'],
  ['Foot_L', 'Calf_L'],
];

const HTML_PAGE = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>body{margin:0;overflow:hidden;background:#0f172a;}</style>
<script type="importmap">
{
  "imports": {
    "three": "/three/build/three.module.js",
    "three/addons/": "/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<canvas id="comp" width="1280" height="720"></canvas>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BONE_PARENTS = ${JSON.stringify(BONE_PARENTS)};
const W = 1280, H = 720;
const comp = document.getElementById('comp');
const ctx = comp.getContext('2d');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

function buildDojoEnvironment(targetScene) {
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 256; floorCanvas.height = 256;
  const fctx = floorCanvas.getContext('2d');
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      fctx.fillStyle = (x + y) % 2 === 0 ? '#1e293b' : '#263449';
      fctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  fctx.strokeStyle = '#334155'; fctx.lineWidth = 2; fctx.strokeRect(0, 0, 256, 256);
  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.wrapS = THREE.RepeatWrapping; floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(12, 12);
  floorTex.magFilter = THREE.NearestFilter;
  const floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9, metalness: 0.05 }));
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  targetScene.add(floorMesh);

  const grid = new THREE.GridHelper(16, 16, 0x475569, 0x1e293b);
  grid.position.y = 0.002;
  targetScene.add(grid);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
  targetScene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.50);
  keyLight.position.set(4.5, 7.0, 3.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5; keyLight.shadow.camera.far = 20;
  const d = 3.5;
  keyLight.shadow.camera.left = -d; keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d; keyLight.shadow.camera.bottom = -d;
  targetScene.add(keyLight);

  const rimBlue = new THREE.DirectionalLight(0x38bdf8, 0.40);
  rimBlue.position.set(-4, 3, -3.5);
  targetScene.add(rimBlue);

  const rimRed = new THREE.DirectionalLight(0xf43f5e, 0.40);
  rimRed.position.set(-4, 3, 3.5);
  targetScene.add(rimRed);
  return { hemiLight, keyLight };
}

// Scene 1: Phase 33 Recovered Test Scene
const sceneAfter = new THREE.Scene();
sceneAfter.background = new THREE.Color(0x111827);
const lightsAfter = buildDojoEnvironment(sceneAfter);
const debugGroup = new THREE.Group();
sceneAfter.add(debugGroup);

// Scene 2: Phase 30 Legacy Baseline Scene (for Side-by-Side Before vs After!)
const sceneBefore = new THREE.Scene();
sceneBefore.background = new THREE.Color(0x131722);
buildDojoEnvironment(sceneBefore);

const cameraFull = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
const cameraHalf = new THREE.PerspectiveCamera(44, (W / 2) / H, 0.1, 100);

function prepModel(gltf, parentScene) {
  const root = gltf.scene;
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.map) {
          m.map.magFilter = THREE.NearestFilter;
          m.map.minFilter = THREE.NearestFilter;
          m.map.generateMipmaps = false;
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.needsUpdate = true;
        }
      }
      meshes.push(o);
    }
  });
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(gltf.animations[0]);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  parentScene.add(root);
  return { root, mixer, action, meshes, duration: gltf.animations[0].duration };
}

function scrubActor(act, timeSec) {
  // CRITICAL FIX: LoopOnce + clampWhenFinished sets action.paused = true when reaching t >= duration!
  // Always unpause and clamp slightly below duration (or evaluate exact clip track time) so multi-pass renders never freeze!
  act.action.paused = false;
  act.action.enabled = true;
  const clampedT = Math.max(0, Math.min(act.duration - 1e-5, timeSec));
  act.mixer.setTime(clampedT);
  act.root.updateMatrixWorld(true);
}

const loader = new GLTFLoader();
const [baseYuuGltf, baseKaiGltf] = await Promise.all([
  loader.loadAsync('/baseline/yuu_combat_60fps.glb'),
  loader.loadAsync('/baseline/kairyu_combat_60fps.glb'),
]);
const baseYuu = prepModel(baseYuuGltf, sceneBefore);
const baseKai = prepModel(baseKaiGltf, sceneBefore);

let activeActors = {};
let telemetry = null;

const skelMatY = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
const skelMatK = new THREE.LineBasicMaterial({ color: 0xf43f5e });
const supMat = new THREE.LineBasicMaterial({ color: 0x22c55e });
const comMat = new THREE.LineBasicMaterial({ color: 0xfacc15 });
const weapMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
const clashSphereGeo = new THREE.SphereGeometry(0.052, 12, 12);
const clashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
const comGeo = new THREE.SphereGeometry(0.044, 10, 10);
const comSphereMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

function setOpacity(meshes, op) {
  for (const m of meshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      mat.transparent = op < 1;
      mat.opacity = op;
    }
  }
}

function clearDebug() {
  while (debugGroup.children.length > 0) {
    const c = debugGroup.children.pop();
    if (c.geometry && c.geometry !== clashSphereGeo && c.geometry !== comGeo) c.geometry.dispose();
  }
}

window.loadTestSuite = async (testId) => {
  for (const act of Object.values(activeActors)) {
    sceneAfter.remove(act.root);
  }
  activeActors = {};
  clearDebug();

  telemetry = await fetch('/recovery/' + testId + '/debug-telemetry.json').then((r) => r.json());
  const charIds = Object.keys(telemetry.frames[0].characters);
  for (const cid of charIds) {
    const gltf = await loader.loadAsync('/recovery/' + testId + '/' + cid + '.glb');
    activeActors[cid] = prepModel(gltf, sceneAfter);
  }
  baseKai.root.visible = charIds.includes('kairyu');
  return {
    frameCount: telemetry.frameCount,
    fps: telemetry.fps,
    title: telemetry.title,
  };
};

window.renderTestFrame = (mode, fi) => {
  const fData = telemetry.frames[fi];
  const t = fData.time;
  const camPos = telemetry.meta.cameraPos;
  const camLook = telemetry.meta.cameraLookAt;

  for (const act of Object.values(activeActors)) {
    scrubActor(act, t);
  }
  clearDebug();

  if (mode === 'diagnostic' || mode === 'debug') {
    const isDbg = mode === 'debug';
    sceneAfter.background.setHex(isDbg ? 0x090d16 : 0x111827);
    lightsAfter.hemiLight.intensity = isDbg ? 0.72 : 0.94;
    lightsAfter.keyLight.intensity = isDbg ? 1.05 : 1.50;
    for (const act of Object.values(activeActors)) setOpacity(act.meshes, isDbg ? 0.38 : 1.0);

    cameraFull.position.set(camPos[0], camPos[1], camPos[2]);
    cameraFull.lookAt(camLook[0], camLook[1], camLook[2]);

    if (isDbg) {
      const addSegs = (pts, mat) => {
        if (pts.length < 2) return;
        const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
        debugGroup.add(new THREE.LineSegments(geo, mat));
      };
      for (const [cid, cData] of Object.entries(fData.characters)) {
        const sMat = cid === 'yuu' ? skelMatY : skelMatK;
        const pts = [];
        for (const [bn, pn] of BONE_PARENTS) {
          if (pn && pn !== 'Root' && cData.bones[bn] && cData.bones[pn]) {
            pts.push(cData.bones[pn], cData.bones[bn]);
          }
        }
        addSegs(pts, sMat);
        addSegs([cData.weaponGrip, cData.weaponTip], weapMat);

        const cm = new THREE.Mesh(comGeo, comSphereMat);
        cm.position.set(cData.com[0], cData.com[1], cData.com[2]);
        debugGroup.add(cm);
        addSegs([cData.com, [cData.com[0], 0.005, cData.com[2]]], comMat);
        if (cData.bones.Foot_L && cData.bones.Foot_R) {
          addSegs([[cData.bones.Foot_L[0], 0.015, cData.bones.Foot_L[2]], [cData.bones.Foot_R[0], 0.015, cData.bones.Foot_R[2]]], supMat);
        }

        const trail = [];
        for (let j = Math.max(0, fi - 22); j <= fi; j++) {
          const tip = telemetry.frames[j].characters[cid].weaponTip;
          trail.push(new THREE.Vector3(tip[0], tip[1], tip[2]));
        }
        if (trail.length >= 2) {
          const tGeo = new THREE.BufferGeometry().setFromPoints(trail);
          debugGroup.add(new THREE.Line(tGeo, new THREE.LineBasicMaterial({ color: cid === 'yuu' ? 0x38bdf8 : 0xf43f5e })));
        }
      }
      for (const inter of fData.interactions) {
        if (inter.kind !== 'evasion' && inter.weight > 0.35) {
          const sph = new THREE.Mesh(clashSphereGeo, clashMat);
          sph.position.set(inter.point[0], inter.point[1], inter.point[2]);
          debugGroup.add(sph);
        }
      }
    }

    renderer.setViewport(0, 0, W, H);
    renderer.setScissorTest(false);
    renderer.render(sceneAfter, cameraFull);
    ctx.drawImage(renderer.domElement, 0, 0);

    // Clean top diagnostic bar (no visual clutter, exact frame/time/state telemetry)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fillRect(0, 0, W, 36);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    const states = Object.entries(fData.characters)
      .map(([cid, cd]) => cid + ':' + (cd.activeActions[0] || '') + '[' + (cd.guardLine || '') + ']')
      .join(' | ');
    const interTxt = fData.interactions.map((x) => x.eventId + '(gap:' + (x.gapM * 100).toFixed(1) + 'cm)').join(' ');
    const tag = isDbg ? 'SKELETON + CoM + SUPPORT + PATH DEBUG' : 'FIXED-CAM DIAGNOSTIC (60FPS, ZERO BLUR/VFX)';
    ctx.fillText(telemetry.title + ' | ' + tag + ' | f' + fi + ' t=' + t.toFixed(2) + 's | ' + states + ' ' + interTxt, 12, 23);
  } else if (mode === 'ab') {
    // Side-by-side split viewport: LEFT = Phase 30 Baseline, RIGHT = Phase 33 Recovered
    for (const act of Object.values(activeActors)) setOpacity(act.meshes, 1.0);
    sceneAfter.background.setHex(0x111827);
    lightsAfter.hemiLight.intensity = 0.94;
    lightsAfter.keyLight.intensity = 1.50;

    const baseT = Math.min(baseYuu.duration - 0.02, telemetry.meta.baselineVideoStartSec + t);
    scrubActor(baseYuu, baseT);
    scrubActor(baseKai, baseT);

    // Center camera on each scene's fighter centroid so framing matches fairly
    let afterCenterZ = 0;
    const cList = Object.values(fData.characters);
    for (const cd of cList) afterCenterZ += cd.bones.Hips[2] / cList.length;

    const bPosY = new THREE.Vector3();
    baseYuu.root.getObjectByName('Hips').getWorldPosition(bPosY);
    let beforeCenterZ = bPosY.z;
    if (baseKai.root.visible) {
      const bPosK = new THREE.Vector3();
      baseKai.root.getObjectByName('Hips').getWorldPosition(bPosK);
      beforeCenterZ = (bPosY.z + bPosK.z) * 0.5;
    }

    renderer.setScissorTest(true);
    renderer.autoClear = false;
    renderer.clear();

    // Left viewport: Phase 30 Baseline
    cameraHalf.position.set(camPos[0] * 1.08, camPos[1], camPos[2] + beforeCenterZ);
    cameraHalf.lookAt(camLook[0], camLook[1], camLook[2] + beforeCenterZ);
    renderer.setViewport(0, 0, W / 2, H);
    renderer.setScissor(0, 0, W / 2, H);
    renderer.render(sceneBefore, cameraHalf);

    // Right viewport: Phase 33 Recovered
    cameraHalf.position.set(camPos[0] * 1.08, camPos[1], camPos[2] + afterCenterZ);
    cameraHalf.lookAt(camLook[0], camLook[1], camLook[2] + afterCenterZ);
    renderer.setViewport(W / 2, 0, W / 2, H);
    renderer.setScissor(W / 2, 0, W / 2, H);
    renderer.render(sceneAfter, cameraHalf);

    renderer.autoClear = true;
    renderer.setScissorTest(false);

    ctx.drawImage(renderer.domElement, 0, 0);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, W, 38);
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#f87171';
    ctx.fillText('BEFORE: PHASE 30 BASELINE (t=' + baseT.toFixed(2) + 's)', 16, 24);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('AFTER: PHASE 33 RECOVERY — ' + telemetry.title + ' (t=' + t.toFixed(2) + 's)', W / 2 + 16, 24);
  }

  return comp.toDataURL('image/jpeg', 0.91);
};

// Helper to composite an 8-column x 3-row visual review contact sheet directly in Canvas
window.buildContactSheetPng = (title, diagUrls, dbgUrls, abUrls) => {
  const cols = diagUrls.length;
  const thumbW = 300;
  const thumbH = 169;
  const headerH = 44;
  const rowLabelH = 24;
  const sheet = document.createElement('canvas');
  sheet.width = cols * thumbW;
  sheet.height = headerH + 3 * (thumbH + rowLabelH);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#0b1120';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  sctx.fillStyle = '#f8fafc';
  sctx.font = 'bold 18px monospace';
  sctx.fillText('PHASE 33 VISUAL AUDIT CONTACT SHEET — ' + title, 16, 28);

  const loadImg = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = u; });
  return Promise.all([
    Promise.all(diagUrls.map(loadImg)),
    Promise.all(dbgUrls.map(loadImg)),
    Promise.all(abUrls.map(loadImg)),
  ]).then(([r0, r1, r2]) => {
    const rows = [
      { label: 'ROW 1: FIXED-CAMERA DIAGNOSTIC (60 FPS, ZERO BLUR / ZERO VFX)', imgs: r0, color: '#38bdf8' },
      { label: 'ROW 2: 20-BONE SKELETON + CoM + FOOT SUPPORT + BLADE TRAJECTORY DEBUG', imgs: r1, color: '#facc15' },
      { label: 'ROW 3: SIDE-BY-SIDE COMPARISON (LEFT = PHASE 30 BASELINE | RIGHT = PHASE 33 RECOVERY)', imgs: r2, color: '#4ade80' },
    ];
    rows.forEach((row, ri) => {
      const yTop = headerH + ri * (thumbH + rowLabelH);
      sctx.fillStyle = '#1e293b';
      sctx.fillRect(0, yTop, sheet.width, rowLabelH);
      sctx.fillStyle = row.color;
      sctx.font = 'bold 13px monospace';
      sctx.fillText(row.label, 12, yTop + 16);
      row.imgs.forEach((im, ci) => {
        sctx.drawImage(im, ci * thumbW, yTop + rowLabelH, thumbW, thumbH);
        sctx.strokeStyle = '#334155';
        sctx.strokeRect(ci * thumbW, yTop + rowLabelH, thumbW, thumbH);
      });
    });
    return sheet.toDataURL('image/png');
  });
};

window.__READY__ = true;
</script>
</body>
</html>`;

function startServer() {
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/render.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(HTML_PAGE);
      return;
    }
    let fsPath = null;
    if (u.startsWith('/recovery/')) fsPath = path.join(RECOVERY_DIR, u.slice('/recovery/'.length));
    else if (u.startsWith('/baseline/')) fsPath = path.join(BASELINE_DIR, u.slice('/baseline/'.length));
    else if (u.startsWith('/three/')) fsPath = path.join(THREE_DIR, u.slice('/three/'.length));

    if (!fsPath || !fs.existsSync(fsPath)) {
      res.writeHead(404); res.end('Not found: ' + u); return;
    }
    const ext = path.extname(fsPath).toLowerCase();
    const mime =
      ext === '.js' || ext === '.mjs' ? 'application/javascript' :
      ext === '.json' ? 'application/json' :
      ext === '.glb' ? 'model/gltf-binary' :
      ext === '.png' ? 'image/png' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(fsPath).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function encodeMjpegStream(outPath, fps) {
  const proc = spawn(
    FFMPEG,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(fps),
      '-i', '-',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'fast',
      '-crf', '18',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );
  let errTxt = '';
  proc.stderr.on('data', (d) => { errTxt += d.toString(); });
  const done = new Promise((resolve, reject) => {
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${errTxt.slice(-400)}`))));
  });
  return { proc, done };
}

const server = await startServer();
const port = server.address().port;
const { chromium } = await import(pathToFileURL(PW_PKG).href);
const browser = await chromium.launch({
  executablePath: CHROME_EXE,
  headless: true,
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const renderMetrics = [];

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.error('PAGE ERROR:', e));
  await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 30000 });

  for (const testId of TEST_IDS) {
    const tStart = performance.now();
    const info = await page.evaluate((id) => window.loadTestSuite(id), testId);
    const testDir = path.join(RECOVERY_DIR, testId);

    const diagMp4 = path.join(testDir, `${testId}-diagnostic-60fps.mp4`);
    const dbgMp4 = path.join(testDir, `${testId}-skeleton-debug-30fps.mp4`);
    const abMp4 = path.join(testDir, `${testId}-before-after-ab-30fps.mp4`);
    const sheetPng = path.join(RECOVERY_DIR, `${testId}-contact-sheet.png`);

    const cols = 8;
    const sampleIndices = Array.from({ length: cols }, (_, k) =>
      Math.min(info.frameCount - 1, Math.round((k / (cols - 1)) * (info.frameCount - 1))),
    );
    const sampleSet = new Set(sampleIndices.map((v) => (v % 2 === 1 && v < info.frameCount - 1 ? v - 1 : v)));
    // Use exact sampleIndices for all 3 rows!
    const diagSamples = [];
    const dbgSamples = [];
    const abSamples = [];
    const sampleLookup = new Set(sampleIndices);

    // 1. Diagnostic 60 FPS
    {
      const enc = encodeMjpegStream(diagMp4, 60);
      for (let fi = 0; fi < info.frameCount; fi++) {
        const dataUrl = await page.evaluate((idx) => window.renderTestFrame('diagnostic', idx), fi);
        if (sampleLookup.has(fi)) diagSamples.push(dataUrl);
        const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
        enc.proc.stdin.write(Buffer.from(b64, 'base64'));
      }
      enc.proc.stdin.end();
      await enc.done;
    }

    // 2. Skeleton-Debug 30 FPS (every 2nd frame + capture exact sampleIndices)
    {
      const enc = encodeMjpegStream(dbgMp4, 30);
      for (let fi = 0; fi < info.frameCount; fi += 2) {
        const dataUrl = await page.evaluate((idx) => window.renderTestFrame('debug', idx), fi);
        enc.proc.stdin.write(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end();
      await enc.done;
      for (const sIdx of sampleIndices) {
        dbgSamples.push(await page.evaluate((idx) => window.renderTestFrame('debug', idx), sIdx));
      }
    }

    // 3. Before vs After Side-by-Side 30 FPS
    {
      const enc = encodeMjpegStream(abMp4, 30);
      for (let fi = 0; fi < info.frameCount; fi += 2) {
        const dataUrl = await page.evaluate((idx) => window.renderTestFrame('ab', idx), fi);
        enc.proc.stdin.write(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end();
      await enc.done;
      for (const sIdx of sampleIndices) {
        abSamples.push(await page.evaluate((idx) => window.renderTestFrame('ab', idx), sIdx));
      }
    }

    // 4. Contact Sheet PNG
    const sheetUrl = await page.evaluate(
      ({ title, d0, d1, d2 }) => window.buildContactSheetPng(title, d0, d1, d2),
      { title: info.title, d0: diagSamples, d1: dbgSamples, d2: abSamples },
    );
    fs.writeFileSync(sheetPng, Buffer.from(sheetUrl.slice(sheetUrl.indexOf(',') + 1), 'base64'));

    // Verify all 3 MP4s with ffprobe
    const probeVideo = (p) => {
      const pr = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,nb_frames,r_frame_rate,duration', '-of', 'json', p], { encoding: 'utf8' });
      return JSON.parse(pr.stdout).streams[0];
    };

    const renderSec = Number(((performance.now() - tStart) / 1000).toFixed(2));
    const rec = {
      testId,
      renderTotalSec: renderSec,
      diagnosticMp4: { path: diagMp4, probe: probeVideo(diagMp4) },
      skeletonDebugMp4: { path: dbgMp4, probe: probeVideo(dbgMp4) },
      beforeAfterMp4: { path: abMp4, probe: probeVideo(abMp4) },
      contactSheetPng: sheetPng,
    };
    void sampleSet;
    renderMetrics.push(rec);
    console.log(`[RENDERED ${testId}] in ${renderSec}s -> diag=${rec.diagnosticMp4.probe.nb_frames}f, dbg=${rec.skeletonDebugMp4.probe.nb_frames}f, ab=${rec.beforeAfterMp4.probe.nb_frames}f`);
  }
} finally {
  await browser.close();
  server.close();
}

fs.writeFileSync(path.join(RECOVERY_DIR, 'render-metrics.json'), JSON.stringify(renderMetrics, null, 2));
console.log('All 15 isolated validation MP4s + 5 contact sheets rendered and verified!');
