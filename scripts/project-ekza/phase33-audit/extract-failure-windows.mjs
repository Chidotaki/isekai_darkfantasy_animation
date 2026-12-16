import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-validation';
const AUDIT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase33-audit';
const FFMPEG = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
const CHROME_EXE = 'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe';
const PW_PKG = 'D:/AnimationEngineProject/out/ekza-studio-lab/node_modules/playwright/index.mjs';

const WINDOWS = [
  { id: 'W1', title: 'W1 (0.0-1.5s): Rigid Guard & Approach', times: [0.10, 0.50, 0.90, 1.15, 1.35, 1.50] },
  { id: 'W2', title: 'W2 (2.5-3.5s): Unnatural Strike / Contact / Recovery', times: [2.50, 2.72, 2.88, 3.02, 3.20, 3.48] },
  { id: 'W3', title: 'W3 (4.0-9.0s): Repetitive Guard Resets', times: [4.20, 5.20, 6.25, 7.05, 8.25, 8.95] },
  { id: 'W4', title: 'W4 (10.0-11.0s): Close Spacing & Weak Evasion', times: [10.05, 10.25, 10.45, 10.65, 10.85, 11.00] },
  { id: 'W5', title: 'W5 (11.7-12.7s): Crowded Weapon & Arm Positioning', times: [11.70, 11.90, 12.05, 12.22, 12.42, 12.68] },
  { id: 'W6', title: 'W6 (13.0-14.5s): Insufficient Natural Movement', times: [13.05, 13.35, 13.65, 13.95, 14.25, 14.50] },
  { id: 'W7', title: 'W7 (15.0-17.5s): Excessive Upper-Body Dependence', times: [15.10, 15.60, 16.05, 16.30, 16.85, 17.40] },
  { id: 'W8', title: 'W8 (19.1-20.1s): Crowded Clash & Awkward Silhouette', times: [19.10, 19.25, 19.38, 19.52, 19.80, 20.10] },
  { id: 'W9', title: 'W9 (21.5-24.0s): Mechanical Return to Guard', times: [21.55, 22.00, 22.50, 23.00, 23.50, 23.95] },
];

async function main() {
  fs.mkdirSync(AUDIT_DIR, { recursive: true });
  const tmpDir = path.join(AUDIT_DIR, '_frames');
  fs.mkdirSync(tmpDir, { recursive: true });

  const diagMp4 = path.join(OUT_DIR, 'yuu-vs-kairyu-diagnostic-60fps.mp4');
  const debugMp4 = path.join(OUT_DIR, 'yuu-vs-kairyu-skeleton-debug-30fps.mp4');

  // Extract frames from actual rendered MP4s
  const extracted = new Map();
  for (const w of WINDOWS) {
    const items = [];
    for (const t of w.times) {
      const fDiag = path.join(tmpDir, `${w.id}_diag_${t.toFixed(2)}.jpg`);
      const fDbg = path.join(tmpDir, `${w.id}_dbg_${t.toFixed(2)}.jpg`);
      spawnSync(FFMPEG, ['-y', '-ss', t.toFixed(3), '-i', diagMp4, '-vframes', '1', fDiag]);
      spawnSync(FFMPEG, ['-y', '-ss', t.toFixed(3), '-i', debugMp4, '-vframes', '1', fDbg]);
      items.push({
        t,
        diagUrl: 'data:image/jpeg;base64,' + fs.readFileSync(fDiag).toString('base64'),
        dbgUrl: 'data:image/jpeg;base64,' + fs.readFileSync(fDbg).toString('base64'),
      });
    }
    extracted.set(w.id, items);
  }

  const { chromium } = await import(pathToFileURL(PW_PKG).href);
  const browser = await chromium.launch({ executablePath: CHROME_EXE, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1800, height: 1120 } });

    const groups = [
      { out: 'audit-windows-1-to-3.png', wins: WINDOWS.slice(0, 3) },
      { out: 'audit-windows-4-to-6.png', wins: WINDOWS.slice(3, 6) },
      { out: 'audit-windows-7-to-9.png', wins: WINDOWS.slice(6, 9) },
    ];

    for (const grp of groups) {
      const payload = grp.wins.map((w) => ({ title: w.title, frames: extracted.get(w.id) }));
      const pngDataUrl = await page.evaluate(async (rows) => {
        const c = document.createElement('canvas');
        c.width = 1800;
        c.height = 1080;
        const cx = c.getContext('2d');
        cx.fillStyle = '#090d16';
        cx.fillRect(0, 0, c.width, c.height);

        const loadImg = (src) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => res(im);
            im.src = src;
          });

        for (let r = 0; r < rows.length; r++) {
          const row = rows[r];
          const yBase = 12 + r * 356;
          cx.fillStyle = '#f8fafc';
          cx.font = 'bold 18px monospace';
          cx.fillText(row.title, 16, yBase + 20);

          for (let i = 0; i < row.frames.length; i++) {
            const fr = row.frames[i];
            const x = 16 + i * 295;
            const [imDiag, imDbg] = await Promise.all([loadImg(fr.diagUrl), loadImg(fr.dbgUrl)]);
            // Crop center combat area (x=280..1000, y=60..680 -> 720x620) so postures & limbs are large and unmistakable
            cx.drawImage(imDiag, 260, 50, 760, 620, x, yBase + 30, 286, 148);
            cx.drawImage(imDbg, 260, 50, 760, 620, x, yBase + 180, 286, 148);
            cx.fillStyle = 'rgba(15,23,42,0.88)';
            cx.fillRect(x, yBase + 328, 286, 22);
            cx.fillStyle = '#38bdf8';
            cx.font = 'bold 13px monospace';
            cx.fillText(`t=${fr.t.toFixed(2)}s (f60=${Math.round(fr.t * 60)})`, x + 8, yBase + 344);
          }
        }
        return c.toDataURL('image/png');
      }, payload);

      fs.writeFileSync(path.join(AUDIT_DIR, grp.out), Buffer.from(pngDataUrl.split(',')[1], 'base64'));
      console.log('Wrote', grp.out);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
