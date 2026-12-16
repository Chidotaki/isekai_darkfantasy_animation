/**
 * Phase 15: Tengen vs Gyutaro Minecraft Combat Benchmark Scene
 *
 * Composition variants:
 *   - `MinecraftTengenDuelMotionOnly720p` : 1280x720, 300f @ 30 FPS (Motion-Only Gate, basic lighting, VFX off)
 *   - `MinecraftTengenDuelDiagnostic720p` : 1280x720, 300f @ 30 FPS (Fixed elevated side camera + event HUD)
 *   - `MinecraftTengenDuelReviewSheet`    : 1920x1080, 1f (8-beat inspection grid)
 *   - `MinecraftTengenStyleDuelTest720p`  : 1280x720, 300f @ 30 FPS (Stage D VFX preview)
 *   - `MinecraftTengenStyleDuelTest`      : 1920x1080, 300f @ 30 FPS (Final PixelFX Hybrid combat MP4)
 */
import {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera, Vector3} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {DuelArenaNight} from './vfx/DuelArenaNight';
import {DuelCombatVfx} from './vfx/DuelCombatVfx';
import {
  DuelCleaverSword,
  DuelCurvedSickle,
  FighterAConnectingChain,
} from './vfx/DuelWeaponsAndChain';
import {evalFighterWorldKinematics} from './animation/tengenDuelKinematics';
import {
  DUEL_COMBAT_EVENTS,
  DUEL_FRAMES,
  type TengenDuelFrameData,
} from './animation/tengenDuelData';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, f: number) => {
  const u = clamp01((f - a) / Math.max(1, b - a));
  return u * u * (3 - 2 * u);
};

type CameraSpec = {
  readonly pos: [number, number, number];
  readonly target: [number, number, number];
  readonly fov: number;
  readonly roll: number;
};

function getPhaseLabel(frame: number): string {
  if (frame < 36) return 'Phase 1 · Standoff & Coil';
  if (frame < 72) return 'Phase 2 · First High-Speed Clash';
  if (frame < 129) return 'Phase 3 · Rapid Blade Exchange';
  if (frame < 186) return 'Phase 4 · Crimson Slashes & Dash';
  if (frame < 255) return 'Phase 5 · Musical Score Barrage';
  return 'Phase 6 · Final Clash & Separation';
}

/**
 * 6-shot readable combat camera language inspired by our Ep 10 reference study.
 * Never obscures poor animation or uses erratic jitter; impulse recoil triggers only on real contact beats.
 */
function getDuelCamera(frame: number, cur: TengenDuelFrameData, fixedDiagnostic: boolean): CameraSpec {
  if (fixedDiagnostic) {
    return {
      pos: [0, 2.25, -7.15],
      target: [0, 1.05, 0],
      fov: 44,
      roll: 0,
    };
  }

  const midX = (cur.fighterA.root[0] + cur.fighterB.root[0]) * 0.5;
  const midZ = (cur.fighterA.root[2] + cur.fighterB.root[2]) * 0.5;

  // Controlled contact punch-shake damped rapidly (only 3 frames on actual contact beats)
  let shakeAmp = 0;
  for (const evt of DUEL_COMBAT_EVENTS) {
    if (evt.kind === 'duck_evade') continue;
    const dt = frame - evt.contactFrame;
    if (dt >= 0 && dt <= 3) {
      shakeAmp = Math.max(shakeAmp, (evt.kind === 'final_clash' ? 0.085 : 0.045) * (1 - dt / 4));
    }
  }
  const sx = Math.sin(frame * 2.7) * shakeAmp;
  const sy = Math.cos(frame * 3.3) * shakeAmp * 0.6;

  // Shot 1 (0..35): Low-angle wide establishing standoff tracking Fighter A coil
  if (frame < 36) {
    const u = smooth(0, 35, frame);
    return {
      pos: [lerp(-0.25, -0.55, u), lerp(1.18, 0.96, u), lerp(-5.4, -4.6, u)],
      target: [lerp(0.0, -0.15, u), lerp(1.02, 0.96, u), 0.0],
      fov: lerp(46, 44, u),
      roll: 0,
    };
  }

  // Shot 2 (36..71): Dynamic side tracking into first clash & B's back-arch duck evade
  if (frame < 72) {
    const u = smooth(36, 71, frame);
    return {
      pos: [midX + lerp(-0.35, 0.15, u) + sx, lerp(1.06, 0.88, u) + sy, lerp(-3.9, -3.15, u)],
      target: [midX + sx * 0.4, lerp(1.05, 0.94, u) + sy * 0.4, midZ],
      fov: lerp(46, 48, u),
      roll: frame >= 56 && frame <= 66 ? -0.05 : 0,
    };
  }

  // Shot 3 (72..128): Medium two-character orbit tracking Z-plane blade exchanges & separation breath
  if (frame < 129) {
    const u = smooth(72, 128, frame);
    const pullBack = smooth(104, 128, frame);
    return {
      pos: [
        midX + lerp(0.55, -0.35, u) + sx,
        lerp(1.42, 1.24, u) + sy,
        lerp(-3.55, -4.35 - pullBack * 0.65, u),
      ],
      target: [midX + sx * 0.4, 0.98 + sy * 0.4, midZ],
      fov: 46,
      roll: 0,
    };
  }

  // Shot 4 (129..185): Rear-3/4 behind-A rush deflecting P1 & ducking under P2 into point-blank counter
  if (frame < 186) {
    const u = smooth(129, 185, frame);
    return {
      pos: [
        cur.fighterA.root[0] - lerp(1.85, 1.45, u) + sx,
        lerp(1.52, 1.22, u) + sy,
        lerp(-2.65, -2.95, u),
      ],
      target: [lerp(cur.fighterB.root[0] * 0.4, midX + 0.25, u), lerp(1.12, 0.96, u), midZ],
      fov: lerp(48, 45, u),
      roll: 0,
    };
  }

  // Shot 5 (186..254): Intense Musical Score alternating low-Dutch angle & tight contact framing
  if (frame < 255) {
    const u = smooth(186, 254, frame);
    const orbitX = Math.sin(u * Math.PI * 1.4) * 1.15;
    const isDoubleLock = frame >= 246 && frame <= 253;
    return {
      pos: [
        midX + orbitX + sx,
        (isDoubleLock ? 0.88 : lerp(0.95, 1.18, u)) + sy,
        isDoubleLock ? -2.75 : lerp(-3.15, -2.85, u),
      ],
      target: [midX + sx * 0.35, isDoubleLock ? 0.92 : 0.96 + sy * 0.35, midZ],
      fov: isDoubleLock ? 42 : 47,
      roll: frame >= 205 && frame <= 220 ? 0.06 : 0,
    };
  }

  // Shot 6 (255..299): Wide explosive converging clash & shockwave separation
  const u = smooth(255, 299, frame);
  const impactZoom = smooth(255, 265, frame) * (1 - smooth(268, 286, frame));
  return {
    pos: [midX + sx, lerp(1.15, 1.38, u) - impactZoom * 0.22 + sy, lerp(-4.35, -5.65, u) + impactZoom * 1.15],
    target: [midX + sx * 0.4, lerp(0.98, 1.02, u), midZ],
    fov: 48 - impactZoom * 4,
    roll: frame >= 265 && frame <= 270 ? -0.05 : 0,
  };
}

const DuelCameraRig: React.FC<{
  frame: number;
  cur: TengenDuelFrameData;
  fixedDiagnostic: boolean;
}> = ({frame, cur, fixedDiagnostic}) => {
  const {camera, advance} = useThree();
  const cam = useMemo(
    () => getDuelCamera(frame, cur, fixedDiagnostic),
    [frame, cur, fixedDiagnostic],
  );

  useEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    if (camera instanceof PerspectiveCamera) {
      if (camera.fov !== cam.fov) {
        camera.fov = cam.fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    if (cam.roll !== 0) {
      const fwd = new Vector3(
        cam.target[0] - cam.pos[0],
        cam.target[1] - cam.pos[1],
        cam.target[2] - cam.pos[2],
      ).normalize();
      camera.rotateOnWorldAxis(fwd, cam.roll);
    }
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [camera, cam, advance]);

  useFrame(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
  });

  return null;
};

export type TengenStyleDuelSceneProps = {
  readonly frameIndex: number;
  readonly enableVfx: boolean;
  readonly fixedDiagnostic?: boolean;
};

export const TengenStyleDuelScene: React.FC<TengenStyleDuelSceneProps> = ({
  frameIndex,
  enableVfx,
  fixedDiagnostic = false,
}) => {
  const f = Math.max(0, Math.min(DUEL_FRAMES.length - 1, Math.round(frameIndex)));
  const cur = DUEL_FRAMES[f];
  const prev = DUEL_FRAMES[Math.max(0, f - 1)];

  const kA = useMemo(() => evalFighterWorldKinematics(cur.fighterA, 'A'), [cur]);

  return (
    <>
      <DuelCameraRig frame={f} cur={cur} fixedDiagnostic={fixedDiagnostic} />
      <DuelArenaNight frame={f} events={DUEL_COMBAT_EVENTS} enableVfx={enableVfx} />

      {/* Fighter A: Dual-Blade Swordsman + Articulated Connecting Chain */}
      <MinecraftSkinCharacter
        character="duel-fighter-a"
        pose={cur.fighterA}
        faceState={cur.faceA}
        rightHandSlot={<DuelCleaverSword side="R" />}
        leftHandSlot={<DuelCleaverSword side="L" />}
      />
      <FighterAConnectingChain
        anchorR={cur.anchorAR}
        anchorL={cur.anchorAL}
        prevAnchorR={prev.anchorAR}
        prevAnchorL={prev.anchorAL}
        torsoCenter={[kA.torsoCenter.x, kA.torsoCenter.y, kA.torsoCenter.z]}
        headCenter={[kA.headCenter.x, kA.headCenter.y, kA.headCenter.z]}
      />

      {/* Fighter B: Dual-Sickle Opponent */}
      <MinecraftSkinCharacter
        character="duel-fighter-b"
        pose={cur.fighterB}
        faceState={cur.faceB}
        rightHandSlot={<DuelCurvedSickle side="R" />}
        leftHandSlot={<DuelCurvedSickle side="L" />}
      />

      {enableVfx && <DuelCombatVfx frame={f} fps={30} />}
    </>
  );
};

export const TengenDuelComposition: React.FC<{
  enableVfx?: boolean;
  fixedDiagnostic?: boolean;
}> = ({enableVfx = true, fixedDiagnostic = false}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const f = Math.max(0, Math.min(DUEL_FRAMES.length - 1, frame));

  const activeEvt = DUEL_COMBAT_EVENTS.find(
    (e) => f >= e.contactFrame - 1 && f <= e.holdEndFrame + 2,
  );

  return (
    <AbsoluteFill style={{backgroundColor: '#05060c'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 46, near: 0.08, far: 140}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <TengenStyleDuelScene
          frameIndex={f}
          enableVfx={enableVfx}
          fixedDiagnostic={fixedDiagnostic}
        />
      </ThreeCanvas>

      {fixedDiagnostic && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 16,
            right: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 14px',
            borderRadius: 6,
            backgroundColor: 'rgba(10, 12, 20, 0.84)',
            border: '1px solid rgba(180, 205, 245, 0.35)',
            color: '#e6eefb',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span>DIAGNOSTIC FIXED CAMERA (NO VFX) · {getPhaseLabel(f)}</span>
          <span>
            {activeEvt
              ? `EVENT ${activeEvt.id} (${activeEvt.kind}) · bladeDist=${activeEvt.measuredBladeDistM.toFixed(4)}m`
              : 'Motion / Contact / Chain Validation'}
          </span>
          <span>
            f={f}/299 ({(f / fps).toFixed(2)}s)
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const MinecraftTengenDuelMotionOnly720p: React.FC = () => (
  <TengenDuelComposition enableVfx={false} fixedDiagnostic={false} />
);

export const MinecraftTengenDuelDiagnostic720p: React.FC = () => (
  <TengenDuelComposition enableVfx={false} fixedDiagnostic={true} />
);

export const MinecraftTengenStyleDuelTest720p: React.FC = () => (
  <TengenDuelComposition enableVfx={true} fixedDiagnostic={false} />
);

export const MinecraftTengenStyleDuelTest: React.FC = () => (
  <TengenDuelComposition enableVfx={true} fixedDiagnostic={false} />
);

export const MinecraftTengenDuelReviewSheet: React.FC = () => {
  const beats = [
    {f: 12,  label: '1 · Standoff & Chain (f=12)'},
    {f: 45,  label: '2 · First Clash E1 (f=45)'},
    {f: 60,  label: '3 · Duck Evade E2a (f=60)'},
    {f: 81,  label: '4 · Exchange Parry E3 (f=81)'},
    {f: 148, label: '5 · Slash Deflect E5a (f=148)'},
    {f: 213, label: '6 · Chain Whip E8 (f=213)'},
    {f: 248, label: '7 · Double Lock E10 (f=248)'},
    {f: 265, label: '8 · Final Clash E11 (f=265)'},
  ] as const;

  const cellW = 456;
  const cellH = 264;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070910',
        padding: '18px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 22, 34, 0.92)',
          border: '1px solid rgba(188, 208, 240, 0.35)',
        }}
      >
        <div style={{color: '#f0f5ff', fontSize: 16, fontWeight: 700}}>
          PHASE 15 · TENGEN VS GYUTARO MINECRAFT DUEL BENCHMARK — 8-BEAT CONTACT SHEET
        </div>
        <div style={{color: '#ffc670', fontSize: 14, fontWeight: 600}}>
          300f @ 30 FPS (10.00s) · Shared Contact Solver & Dynamic Chain
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 14,
          justifyItems: 'center',
        }}
      >
        {beats.map((b) => (
          <div key={b.f} style={{display: 'flex', flexDirection: 'column', gap: 4}}>
            <div style={{color: '#cbd8f0', fontSize: 12, fontWeight: 700}}>{b.label}</div>
            <div
              style={{
                width: cellW,
                height: cellH,
                borderRadius: 5,
                overflow: 'hidden',
                border: '1px solid rgba(188, 208, 240, 0.3)',
              }}
            >
              <ThreeCanvas
                width={cellW}
                height={cellH}
                shadows="percentage"
                camera={{fov: 46, near: 0.08, far: 140}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
              >
                <TengenStyleDuelScene frameIndex={b.f} enableVfx={true} fixedDiagnostic={false} />
              </ThreeCanvas>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '6px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 22, 34, 0.88)',
          border: '1px solid rgba(188, 208, 240, 0.25)',
          color: '#b6c4dc',
          fontSize: 12,
        }}
      >
        <span>Fighter A: Dual Notched Cleavers + 16-Link Flexible Chain</span>
        <span>Fighter B: Dual Curved Crimson Sickles · maxBladeContactDist = 0.0397m</span>
      </div>
    </AbsoluteFill>
  );
};
