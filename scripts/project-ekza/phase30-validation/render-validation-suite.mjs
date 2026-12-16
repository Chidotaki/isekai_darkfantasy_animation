import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-validation';
const THREE_DIR = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three';
const FFMPEG = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
const FFPROBE = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe';
const CHROME_EXE = 'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe';
const PW_PKG = 'D:/AnimationEngineProject/out/ekza-studio-lab/node_modules/playwright/index.mjs';
const V12_VIDEO = 'D:/AnimationEngineProject/out/phase20-reference-duel-v1-2/phase20-v1-2-720p.mp4';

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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111827);

const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);

// Studio + Dojo Floor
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
scene.add(floorMesh);

const grid = new THREE.GridHelper(16, 16, 0x475569, 0x1e293b);
grid.position.y = 0.002;
scene.add(grid);

// Lighting rigs
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
keyLight.position.set(4.5, 7.0, 3.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5; keyLight.shadow.camera.far = 20;
const d = 3.5;
keyLight.shadow.camera.left = -d; keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d; keyLight.shadow.camera.bottom = -d;
scene.add(keyLight);

const rimBlue = new THREE.DirectionalLight(0x38bdf8, 0.45);
rimBlue.position.set(-4, 3, -3.5);
scene.add(rimBlue);

const rimRed = new THREE.DirectionalLight(0xf43f5e, 0.45);
rimRed.position.set(-4, 3, 3.5);
scene.add(rimRed);

// Debug visual helpers
const debugGroup = new THREE.Group();
scene.add(debugGroup);

function prepModel(gltf) {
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
  scene.add(root);
  return { root, mixer, meshes };
}

const loader = new GLTFLoader();
const [gltfYuu, gltfKai, telemetry] = await Promise.all([
  loader.loadAsync('/validation/yuu_combat_60fps.glb'),
  loader.loadAsync('/validation/kairyu_combat_60fps.glb'),
  fetch('/validation/debug-telemetry.json').then((r) => r.json()),
]);

const yuu = prepModel(gltfYuu);
const kai = prepModel(gltfKai);

// Reusable line geometries for Debug Mode
const skelMatY = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
const skelMatK = new THREE.LineBasicMaterial({ color: 0xf43f5e });
const supMat = new THREE.LineBasicMaterial({ color: 0x22c55e });
const comMat = new THREE.LineBasicMaterial({ color: 0xfacc15 });
const clashSphereGeo = new THREE.SphereGeometry(0.055, 12, 12);
const clashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
const comGeo = new THREE.SphereGeometry(0.045, 10, 10);
const comSphereMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

const smoothstep = (e0, e1, x) => {
  const u = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-4, e1 - e0)));
  return u * u * (3 - 2 * u);
};

function updateCinematicCamera(t) {
  // Smooth camera choreography framing all 5 exchanges cleanly without shaky-cam
  let pos = [3.6, 1.52, 0.0];
  let tgt = [0.0, 0.92, 0.0];
  if (t < 2.4) {
    const u = smoothstep(0, 2.4, t);
    pos = [4.0 - 0.8 * u, 1.65 - 0.25 * u, -0.8 + 0.8 * u];
    tgt = [0, 0.95, 0];
  } else if (t < 6.5) {
    const u = smoothstep(2.4, 6.5, t);
    pos = [2.85 + 0.35 * Math.sin(u * Math.PI), 1.38, -0.3 + 0.65 * u];
    tgt = [0, 0.95, 0.05];
  } else if (t < 13.5) {
    const u = smoothstep(6.5, 13.5, t);
    const ang = -0.35 + 1.05 * u;
    const rad = 2.95;
    pos = [Math.cos(ang) * rad, 1.32 + 0.16 * Math.sin(u * Math.PI), Math.sin(ang) * rad];
    tgt = [0, 0.96, 0];
  } else if (t < 20.5) {
    const u = smoothstep(13.5, 20.5, t);
    const ang = 0.70 - 1.15 * u;
    const rad = 2.80;
    pos = [Math.cos(ang) * rad, 1.42, Math.sin(ang) * rad];
    tgt = [0, 0.95, 0];
  } else {
    const u = smoothstep(20.5, 24.0, t);
    pos = [2.9 + 1.1 * u, 1.42 + 0.25 * u, -0.6 + 0.6 * u];
    tgt = [0, 0.92, 0];
  }
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
}

function setCharacterOpacity(meshes, opacity) {
  for (const m of meshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      mat.transparent = opacity < 1 || mat.name.includes('overlay');
      mat.opacity = opacity;
    }
  }
}

function clearDebugGroup() {
  while (debugGroup.children.length > 0) {
    const c = debugGroup.children.pop();
    if (c.geometry && c.geometry !== clashSphereGeo && c.geometry !== comGeo) c.geometry.dispose();
  }
}

window.renderModeFrame = (mode, fi) => {
  const fData = telemetry.frames[fi];
  const t = fData.t;

  yuu.mixer.setTime(t);
  kai.mixer.setTime(t);
  yuu.root.updateMatrixWorld(true);
  kai.root.updateMatrixWorld(true);

  clearDebugGroup();

  if (mode === 'diagnostic') {
    scene.background.setHex(0x111827);
    hemiLight.intensity = 0.95;
    keyLight.intensity = 1.45;
    rimBlue.intensity = 0.35;
    rimRed.intensity = 0.35;
    setCharacterOpacity(yuu.meshes, 1.0);
    setCharacterOpacity(kai.meshes, 1.0);
    camera.position.set(3.55, 1.46, 0.0);
    camera.lookAt(0, 0.92, 0);
  } else if (mode === 'debug') {
    scene.background.setHex(0x090d16);
    hemiLight.intensity = 0.7;
    keyLight.intensity = 0.95;
    setCharacterOpacity(yuu.meshes, 0.42);
    setCharacterOpacity(kai.meshes, 0.42);
    camera.position.set(3.35, 1.55, 0.45);
    camera.lookAt(0, 0.90, 0);

    // Build 20-bone skeletons + CoM drop + foot support polygon + 18-frame blade trail + active clash marker
    const addLinePairs = (pts, mat) => {
      if (pts.length < 2) return;
      const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      debugGroup.add(new THREE.LineSegments(geo, mat));
    };

    for (const [entry, mat, trailCol] of [[fData.yuu, skelMatY, 0x38bdf8], [fData.kairyu, skelMatK, 0xf43f5e]]) {
      const pts = [];
      for (const b of entry.bones) {
        if (b.parent >= 0) {
          pts.push(entry.bones[b.parent].pos, b.pos);
        }
      }
      addLinePairs(pts, mat);

      // CoM marker & support segment
      const com = entry.com;
      const cm = new THREE.Mesh(comGeo, comSphereMat);
      cm.position.set(com.comWorld[0], com.comWorld[1], com.comWorld[2]);
      debugGroup.add(cm);
      addLinePairs([com.comWorld, com.comGroundXZ], comMat);
      addLinePairs([[com.leftFootWorld[0], 0.015, com.leftFootWorld[2]], [com.rightFootWorld[0], 0.015, com.rightFootWorld[2]]], supMat);
    }

    // 18-frame weapon tip motion paths
    for (const key of ['yuu', 'kairyu']) {
      const trailPts = [];
      const startTrail = Math.max(0, fi - 20);
      for (let j = startTrail; j <= fi; j++) {
        const b = telemetry.frames[j][key].weapon.b;
        trailPts.push(new THREE.Vector3(b[0], b[1], b[2]));
      }
      if (trailPts.length >= 2) {
        const tGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
        debugGroup.add(new THREE.Line(tGeo, new THREE.LineBasicMaterial({ color: key === 'yuu' ? 0x38bdf8 : 0xf43f5e })));
      }
    }

    // Active clash point & normal arrow
    for (const inter of fData.interactions) {
      if (inter.kind !== 'evasion' && inter.activeWeight > 0.35) {
        const cp = inter.contactPointWorld;
        const n = inter.contactNormal;
        const sph = new THREE.Mesh(clashSphereGeo, clashMat);
        sph.position.set(cp[0], cp[1], cp[2]);
        debugGroup.add(sph);
        addLinePairs([cp, [cp[0] + n[0] * 0.32, cp[1] + n[1] * 0.32, cp[2] + n[2] * 0.32]], comMat);
      }
    }
  } else {
    // Cinematic lighting & camera
    scene.background.setHex(0x0b0f1c);
    hemiLight.intensity = 0.65;
    keyLight.intensity = 1.75;
    rimBlue.intensity = 0.95;
    rimRed.intensity = 0.95;
    setCharacterOpacity(yuu.meshes, 1.0);
    setCharacterOpacity(kai.meshes, 1.0);
    updateCinematicCamera(t);
  }

  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0);

  // HUD
  if (mode !== 'cinematic') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    const actY = (fData.yuu.active[0] || '').replace(/^yuu_\\d+_/, '');
    const actK = (fData.kairyu.active[0] || '').replace(/^kairyu_\\d+_/, '');
    const clashTxt = fData.interactions.map((x) => \`\${x.eventId}(gap:\${(x.bladeSurfaceGapM*100).toFixed(1)}cm)\`).join(' ');
    const label = mode === 'debug' ? 'SKELETON + CoM + PATH DEBUG (30FPS)' : 'EKZA ENGINE DIAGNOSTIC (60FPS FIXED CAM)';
    ctx.fillText(\`\${label} | f\${fi} t=\${t.toFixed(2)}s | Yuu:\${actY} vs Kairyu:\${actK} \${clashTxt}\`, 14, 24);
  }

  return comp.toDataURL('image/jpeg', 0.90);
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
    if (u.startsWith('/validation/')) fsPath = path.join(OUT_DIR, u.slice('/validation/'.length));
    else if (u.startsWith('/three/')) fsPath = path.join(THREE_DIR, u.slice('/three/'.length));

    if (!fsPath || !fs.existsSync(fsPath)) {
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(fsPath).toLowerCase();
    const mime =
      ext === '.js' || ext === '.mjs' ? 'application/javascript' :
      ext === '.json' ? 'application/json' :
      ext === '.glb' ? 'model/gltf-binary' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(fsPath).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

function encodePipe(mode, page, frameIndices, fps, outMp4) {
  return new Promise(async (resolve, reject) => {
    const args = [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart',
      outMp4,
    ];
    const ff = spawn(FFMPEG, args, { stdio: ['pipe', 'inherit', 'pipe'] });
    let errBuf = '';
    ff.stderr.on('data', (d) => { errBuf += d.toString(); });
    ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${outMp4} exit ${code}: ${errBuf}`))));

    for (let i = 0; i < frameIndices.length; i++) {
      const fi = frameIndices[i];
      const dataUrl = await page.evaluate(([m, f]) => window.renderModeFrame(m, f), [mode, fi]);
      const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
      const ok = ff.stdin.write(buf);
      if (!ok) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 240 === 0) console.log(`  [${mode}] ${i + 1}/${frameIndices.length} frames...`);
    }
    ff.stdin.end();
  });
}

async function main() {
  const { chromium } = await import(pathToFileURL(PW_PKG).href);
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://127.0.0.1:${port}/render.html`);
    await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 30000 });

    const diagIndices = Array.from({ length: 1440 }, (_, i) => i);
    const halfIndices = Array.from({ length: 720 }, (_, i) => i * 2);

    const outDiag = path.join(OUT_DIR, 'yuu-vs-kairyu-diagnostic-60fps.mp4');
    const outDebug = path.join(OUT_DIR, 'yuu-vs-kairyu-skeleton-debug-30fps.mp4');
    const outCin = path.join(OUT_DIR, 'yuu-vs-kairyu-cinematic-30fps.mp4');
    const outAb = path.join(OUT_DIR, 'yuu-vs-kairyu-vs-v1-2-ab.mp4');

    console.log('Rendering Render 1: Diagnostic 60 FPS (1440 frames)...');
    await encodePipe('diagnostic', page, diagIndices, 60, outDiag);

    console.log('Rendering Render 2: Skeleton + CoM + Contact Debug 30 FPS (720 frames)...');
    await encodePipe('debug', page, halfIndices, 30, outDebug);

    console.log('Rendering Render 3: Cinematic 30 FPS (720 frames)...');
    await encodePipe('cinematic', page, halfIndices, 30, outCin);

    console.log('Compositing Render 4: Side-by-Side A/B vs Phase 20 V1.2...');
    const abRes = spawnSync(
      FFMPEG,
      [
        '-y',
        '-i', V12_VIDEO,
        '-ss', '2.2', '-t', '7.0', '-i', outDiag,
        '-filter_complex',
        '[0:v]fps=30,scale=640:720:force_original_aspect_ratio=decrease,pad=640:720:(ow-iw)/2:(oh-ih)/2:black[l];[1:v]fps=30,scale=640:720:force_original_aspect_ratio=decrease,pad=640:720:(ow-iw)/2:(oh-ih)/2:black[r];[l][r]hstack=inputs=2',
        '-t', '7.0', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
        outAb,
      ],
      { encoding: 'utf8' },
    );
    if (abRes.status !== 0) throw new Error(`A/B hstack failed: ${abRes.stderr}`);

    // Build Contact Sheet 1 (Diagnostic key moments: Approach, Clash 1, Evasion 1, Clash 2, Dodge 2, Clash 3, Clash 4, Clash 5)
    const sheetMoments = [
      { label: 'Approach (1.2s)', mode: 'diagnostic', fi: 72 },
      { label: 'Clash 1 (2.90s)', mode: 'diagnostic', fi: 174 },
      { label: 'Evasion 1 (6.02s)', mode: 'diagnostic', fi: 361 },
      { label: 'Clash 2 (7.66s)', mode: 'diagnostic', fi: 460 },
      { label: 'Dodge 2 (10.65s)', mode: 'diagnostic', fi: 639 },
      { label: 'Clash 3 (12.10s)', mode: 'diagnostic', fi: 726 },
      { label: 'Clash 4 (16.12s)', mode: 'diagnostic', fi: 967 },
      { label: 'Clash 5 (19.40s)', mode: 'diagnostic', fi: 1164 },
    ];
    const sheetImages = [];
    for (const m of sheetMoments) {
      const d = await page.evaluate(([md, f]) => window.renderModeFrame(md, f), [m.mode, m.fi]);
      sheetImages.push({ label: m.label, dataUrl: d });
    }
    const sheet1Png = await page.evaluate(async (items) => {
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 580;
      const cx = c.getContext('2d');
      cx.fillStyle = '#0f172a'; cx.fillRect(0, 0, 1600, 580);
      cx.fillStyle = '#f8fafc'; cx.font = 'bold 20px monospace';
      cx.fillText('PROJECT EKZA — DIAGNOSTIC 60FPS KEY MOMENT SHEET (YUU VS KAIRYU)', 20, 32);
      for (let i = 0; i < items.length; i++) {
        const col = i % 4, row = Math.floor(i / 4);
        const img = new Image();
        img.src = items[i].dataUrl;
        await new Promise((r) => (img.onload = r));
        const x = 16 + col * 396, y = 52 + row * 260;
        cx.drawImage(img, x, y, 384, 216);
        cx.fillStyle = '#1e293b'; cx.fillRect(x, y + 216, 384, 30);
        cx.fillStyle = '#38bdf8'; cx.font = 'bold 14px monospace';
        cx.fillText(items[i].label, x + 10, y + 236);
      }
      return c.toDataURL('image/png');
    }, sheetImages);
    fs.writeFileSync(path.join(OUT_DIR, 'contact-sheet-diagnostic.png'), Buffer.from(sheet1Png.split(',')[1], 'base64'));

    // Build Contact Sheet 2 (Debug Overlay + Cinematic views + A/B Frame)
    const sheet2Specs = [
      { label: 'Debug Skel/CoM — Clash 1', mode: 'debug', fi: 174 },
      { label: 'Debug Skel/CoM — Clash 3', mode: 'debug', fi: 726 },
      { label: 'Debug Skel/CoM — Clash 4', mode: 'debug', fi: 967 },
      { label: 'Cinematic — Clash 1', mode: 'cinematic', fi: 174 },
      { label: 'Cinematic — Evasion 1', mode: 'cinematic', fi: 361 },
      { label: 'Cinematic — Clash 4', mode: 'cinematic', fi: 967 },
    ];
    const sheet2Imgs = [];
    for (const m of sheet2Specs) {
      const d = await page.evaluate(([md, f]) => window.renderModeFrame(md, f), [m.mode, m.fi]);
      sheet2Imgs.push({ label: m.label, dataUrl: d });
    }
    // Extract 2 frames from A/B MP4 as PNG data URLs to include in Sheet 2
    const abTmp1 = path.join(OUT_DIR, '_tmp_ab1.png');
    const abTmp2 = path.join(OUT_DIR, '_tmp_ab2.png');
    spawnSync(FFMPEG, ['-y', '-ss', '0.8', '-i', outAb, '-vframes', '1', abTmp1]);
    spawnSync(FFMPEG, ['-y', '-ss', '5.5', '-i', outAb, '-vframes', '1', abTmp2]);
    sheet2Imgs.push({ label: 'A/B vs V1.2 (0.8s)', dataUrl: 'data:image/png;base64,' + fs.readFileSync(abTmp1).toString('base64') });
    sheet2Imgs.push({ label: 'A/B vs V1.2 (5.5s)', dataUrl: 'data:image/png;base64,' + fs.readFileSync(abTmp2).toString('base64') });
    fs.unlinkSync(abTmp1); fs.unlinkSync(abTmp2);

    const sheet2Png = await page.evaluate(async (items) => {
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 580;
      const cx = c.getContext('2d');
      cx.fillStyle = '#090d16'; cx.fillRect(0, 0, 1600, 580);
      cx.fillStyle = '#f8fafc'; cx.font = 'bold 20px monospace';
      cx.fillText('PROJECT EKZA — SKELETON DEBUG, CINEMATIC & A/B COMPARISON SHEET', 20, 32);
      for (let i = 0; i < items.length; i++) {
        const col = i % 4, row = Math.floor(i / 4);
        const img = new Image();
        img.src = items[i].dataUrl;
        await new Promise((r) => (img.onload = r));
        const x = 16 + col * 396, y = 52 + row * 260;
        cx.drawImage(img, x, y, 384, 216);
        cx.fillStyle = '#1e293b'; cx.fillRect(x, y + 216, 384, 30);
        cx.fillStyle = '#facc15'; cx.font = 'bold 14px monospace';
        cx.fillText(items[i].label, x + 8, y + 236);
      }
      return c.toDataURL('image/png');
    }, sheet2Imgs);
    fs.writeFileSync(path.join(OUT_DIR, 'contact-sheet-debug-cinematic-ab.png'), Buffer.from(sheet2Png.split(',')[1], 'base64'));

    // FFprobe check all 4 MP4s
    const probeSummary = {};
    for (const f of [outDiag, outDebug, outCin, outAb]) {
      const pr = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', f], { encoding: 'utf8' });
      probeSummary[path.basename(f)] = { bytes: fs.statSync(f).size, stream: JSON.parse(pr.stdout).streams[0] };
    }
    fs.writeFileSync(path.join(OUT_DIR, 'ffprobe-renders.json'), JSON.stringify(probeSummary, null, 2));
    console.log('ALL 4 RENDERS VERIFIED:', JSON.stringify(probeSummary, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
