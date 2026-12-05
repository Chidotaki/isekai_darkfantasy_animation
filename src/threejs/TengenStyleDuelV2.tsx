/**
 * Phase 16 (Combat Rework): Softer Organic Motion + Full Pixel-Weapon Presentation
 *
 * Exports:
 *   - `MinecraftTengenDuelV2MotionOnly720p` : Pass 1 (organic body motion + flat placeholders, zero VFX)
 *   - `MinecraftTengenDuelV2Diagnostic720p` : Pass 1 Fixed Elevated Side Camera + Biomechanical Telemetry HUD
 *   - `MinecraftTengenDuelV2PixelPass720p`  : Pass 2 (pixel weapons, pixel chain, pixel trails & hit sparks)
 *   - `MinecraftTengenDuelV2Final1080p`     : Pass 3 Final Hybrid 1080p (pixel smears, pixel shockwave & tile shards)
 *   - `MinecraftTengenDuelV1vsV2AB`        : Side-by-side 720p comparison (Phase 15 V1 vs Phase 16 Reworked V2)
 *   - `MinecraftTengenDuelV2ReviewSheet`    : 1920x1080 8-Beat Contact Sheet
 */
import {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera, Vector3} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {DuelArenaNight} from './vfx/DuelArenaNight';
import {DuelCombatVfxV2} from './vfx/DuelCombatVfxV2';
import {
  DuelPixelChain,
  DuelPixelCleaver,
  DuelPixelSickle,
  type DuelWeaponMode,
} from './vfx/DuelPixelWeapons';
import {evalFighterWorldKinematics} from './animation/tengenDuelKinematics';
import {
  DUEL_V2_EVENTS,
  DUEL_V2_FRAMES,
  type TengenDuelV2FrameData,
} from './animation/tengenDuelV2Data';
import {TengenStyleDuelScene} from './TengenStyleDuel';

export type DuelVfxStage = 'none' | 'pass2' | 'final';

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

function getPhaseLabelV2(frame: number): string {
  if (frame < 38) return '1 · Coiled Standoff & Launch';
  if (frame < 103) return '2 · Heavy Clash, Duck & Riposte';
  if (frame < 146) return '3 · Flank Step Parry & Pause';
  if (frame < 185) return '4 · Crimson Wave Deflect & Evade';
  if (frame < 238) return '5 · Chain-Whip Tempo Exchange';
  return '6 · Climax Coil, Clash & Recoil';
}

/**
 * Reworked 5-shot readable camera grammar:
 *   - Wider tracking during exchanges so both fighters and pixel weapon silhouettes read cleanly.
 *   - Fewer camera cuts.
 *   - Subtle shake ONLY on the 3 heaviest confirmed clashes (B1, B5b, B6).
 */
function getDuelCameraV2(
  frame: number,
  cur: TengenDuelV2FrameData,
  fixedDiagnostic: boolean,
): CameraSpec {
  if (fixedDiagnostic) {
    return {
      pos: [0, 2.15, -7.25],
      target: [0, 1.02, 0],
      fov: 44,
      roll: 0,
    };
  }

  const midX = (cur.fighterA.root[0] + cur.fighterB.root[0]) * 0.5;
  const midZ = (cur.fighterA.root[2] + cur.fighterB.root[2]) * 0.5;

  // Limited shake ONLY on major heavy clashes (B1 f=46, B5b f=212, B6 f=262)
  let shakeAmp = 0;
  for (const evt of DUEL_V2_EVENTS) {
    if (evt.vfx !== 'parry_heavy' && evt.vfx !== 'final_burst') continue;
    const dt = frame - evt.contactFrame;
    if (dt >= 0 && dt <= 3) {
      shakeAmp = Math.max(shakeAmp, (evt.id === 'B6' ? 0.065 : 0.032) * (1 - dt / 4));
    }
  }
  const sx = Math.sin(frame * 2.5) * shakeAmp;
  const sy = Math.cos(frame * 3.1) * shakeAmp * 0.6;

  // Shot 1 (0..37): Establishing wide duel stance & anticipation coil
  if (frame < 38) {
    const u = smooth(0, 37, frame);
    return {
      pos: [lerp(-0.15, -0.35, u), lerp(1.25, 1.08, u), lerp(-5.65, -5.05, u)],
      target: [lerp(0.0, -0.10, u), lerp(1.02, 0.96, u), 0.0],
      fov: lerp(46, 44, u),
      roll: 0,
    };
  }

  // Shot 2 (38..102): Wide-medium side tracking across B1 clash, lean-first duck B2a, & riposte B2b
  if (frame < 103) {
    const u = smooth(38, 102, frame);
    return {
      pos: [midX + lerp(-0.25, 0.20, u) + sx, lerp(1.16, 1.02, u) + sy, lerp(-4.45, -4.15, u)],
      target: [midX + sx * 0.35, lerp(1.02, 0.96, u) + sy * 0.35, midZ],
      fov: 45,
      roll: 0,
    };
  }

  // Shot 3 (103..145): Elevated 3/4 medium orbit showing footwork step B3 & clean planted pause
  if (frame < 146) {
    const u = smooth(103, 145, frame);
    const sep = smooth(124, 144, frame);
    return {
      pos: [
        midX + lerp(0.55, -0.25, u) + sx,
        lerp(1.48, 1.32, u) + sy,
        lerp(-4.30, -4.95 - sep * 0.45, u),
      ],
      target: [midX, 0.98, midZ],
      fov: 46,
      roll: 0,
    };
  }

  // Shot 4 (146..237): Wide 3/4 combat arc framing P1/P2 crimson waves & Musical Score chain barrage
  if (frame < 238) {
    const u = smooth(146, 237, frame);
    const sweepX = lerp(-1.10, 0.45, u);
    return {
      pos: [midX + sweepX + sx, lerp(1.42, 1.24, u) + sy, lerp(-4.35, -4.05, u)],
      target: [midX + sx * 0.35, 1.00 + sy * 0.35, midZ],
      fov: 46,
      roll: frame >= 206 && frame <= 216 ? 0.04 : 0,
    };
  }

  // Shot 5 (238..299): Climax coil -> medium impact zoom on confirmed hit-stop B6 -> wide recoil pull-back
  const punch = smooth(254, 262, frame) * (1 - smooth(265, 282, frame));
  const pull = smooth(265, 296, frame);
  return {
    pos: [midX + sx, lerp(1.18, 1.44, pull) - punch * 0.16 + sy, lerp(-4.55, -5.85, pull) + punch * 1.15],
    target: [midX + sx * 0.35, lerp(0.98, 1.02, pull), midZ],
    fov: 46 - punch * 4,
    roll: frame >= 262 && frame <= 267 ? -0.04 : 0,
  };
}

const DuelCameraRigV2: React.FC<{
  frame: number;
  cur: TengenDuelV2FrameData;
  fixedDiagnostic: boolean;
}> = ({frame, cur, fixedDiagnostic}) => {
  const {camera, advance} = useThree();
  const cam = useMemo(
    () => getDuelCameraV2(frame, cur, fixedDiagnostic),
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

export type TengenStyleDuelV2SceneProps = {
  readonly frameIndex: number;
  readonly weaponMode: DuelWeaponMode;
  readonly vfxStage: DuelVfxStage;
  readonly fixedDiagnostic?: boolean;
};

export const TengenStyleDuelV2Scene: React.FC<TengenStyleDuelV2SceneProps> = ({
  frameIndex,
  weaponMode,
  vfxStage,
  fixedDiagnostic = false,
}) => {
  const f = Math.max(0, Math.min(DUEL_V2_FRAMES.length - 1, Math.round(frameIndex)));
  const cur = DUEL_V2_FRAMES[f];
  const prev = DUEL_V2_FRAMES[Math.max(0, f - 1)];

  const kA = useMemo(() => evalFighterWorldKinematics(cur.fighterA, 'A'), [cur]);
  const whipActive = cur.tipSpeedAR > 0.24 || cur.tipSpeedAL > 0.24;

  return (
    <>
      <DuelCameraRigV2 frame={f} cur={cur} fixedDiagnostic={fixedDiagnostic} />
      <DuelArenaNight
        frame={f}
        events={DUEL_V2_EVENTS}
        enableVfx={vfxStage !== 'none'}
      />

      {/* Fighter A + Pixel Cleavers + Pixel Chain */}
      <MinecraftSkinCharacter
        character="duel-fighter-a"
        pose={cur.fighterA}
        faceState={cur.faceA}
        rightHandSlot={
          <DuelPixelCleaver
            side="R"
            mode={weaponMode}
            tipSpeed={cur.tipSpeedAR}
            isHitStop={cur.isHitStop}
          />
        }
        leftHandSlot={
          <DuelPixelCleaver
            side="L"
            mode={weaponMode}
            tipSpeed={cur.tipSpeedAL}
            isHitStop={cur.isHitStop}
          />
        }
      />
      <DuelPixelChain
        anchorR={cur.anchorAR}
        anchorL={cur.anchorAL}
        prevAnchorR={prev.anchorAR}
        prevAnchorL={prev.anchorAL}
        torsoCenter={[kA.torsoCenter.x, kA.torsoCenter.y, kA.torsoCenter.z]}
        headCenter={[kA.headCenter.x, kA.headCenter.y, kA.headCenter.z]}
        mode={weaponMode}
        whipActive={whipActive}
      />

      {/* Fighter B + Pixel Sickles */}
      <MinecraftSkinCharacter
        character="duel-fighter-b"
        pose={cur.fighterB}
        faceState={cur.faceB}
        rightHandSlot={
          <DuelPixelSickle
            side="R"
            mode={weaponMode}
            tipSpeed={cur.tipSpeedBR}
            isHitStop={cur.isHitStop}
          />
        }
        leftHandSlot={
          <DuelPixelSickle
            side="L"
            mode={weaponMode}
            tipSpeed={cur.tipSpeedBL}
            isHitStop={cur.isHitStop}
          />
        }
      />

      {vfxStage !== 'none' && <DuelCombatVfxV2 frame={f} fps={30} vfxStage={vfxStage} />}
    </>
  );
};

export const TengenDuelV2Composition: React.FC<{
  weaponMode: DuelWeaponMode;
  vfxStage: DuelVfxStage;
  fixedDiagnostic?: boolean;
}> = ({weaponMode, vfxStage, fixedDiagnostic = false}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const f = Math.max(0, Math.min(DUEL_V2_FRAMES.length - 1, frame));
  const cur = DUEL_V2_FRAMES[f];

  const activeEvt = DUEL_V2_EVENTS.find(
    (e) => f >= e.contactFrame - 1 && f <= e.holdEndFrame + 3,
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
        <TengenStyleDuelV2Scene
          frameIndex={f}
          weaponMode={weaponMode}
          vfxStage={vfxStage}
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
            backgroundColor: 'rgba(10, 12, 20, 0.86)',
            border: '1px solid rgba(180, 205, 245, 0.35)',
            color: '#e6eefb',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <span>PASS 1 DIAGNOSTIC (NO VFX) · {getPhaseLabelV2(f)}</span>
          <span>
            {cur.isHitStop ? 'HIT-STOP HOLD · ' : ''}
            {activeEvt
              ? `BEAT ${activeEvt.id} (${activeEvt.kind}) · dist=${activeEvt.measuredBladeDistM.toFixed(4)}m`
              : `HipShift A=${(cur.fighterA.pelvisOffsetX ?? 0).toFixed(2)}m B=${(cur.fighterB.pelvisOffsetX ?? 0).toFixed(2)}m`}
          </span>
          <span>
            f={f}/299 ({(f / fps).toFixed(2)}s)
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const MinecraftTengenDuelV2MotionOnly720p: React.FC = () => (
  <TengenDuelV2Composition weaponMode="placeholder" vfxStage="none" fixedDiagnostic={false} />
);

export const MinecraftTengenDuelV2Diagnostic720p: React.FC = () => (
  <TengenDuelV2Composition weaponMode="placeholder" vfxStage="none" fixedDiagnostic={true} />
);

export const MinecraftTengenDuelV2PixelPass720p: React.FC = () => (
  <TengenDuelV2Composition weaponMode="pixel-v2" vfxStage="pass2" fixedDiagnostic={false} />
);

export const MinecraftTengenDuelV2Final1080p: React.FC = () => (
  <TengenDuelV2Composition weaponMode="pixel-final" vfxStage="final" fixedDiagnostic={false} />
);

/** Side-by-side 1280x720 A/B Comparison: Phase 15 Original (Left) vs Phase 16 Reworked (Right). */
export const MinecraftTengenDuelV1vsV2AB: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const f = Math.max(0, Math.min(299, frame));
  const halfW = Math.floor(width / 2);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#05060c',
        display: 'flex',
        flexDirection: 'row',
      }}
    >
      <div style={{position: 'relative', width: halfW, height, overflow: 'hidden', borderRight: '2px solid #2b354b'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 46, near: 0.08, far: 140}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
        >
          <TengenStyleDuelScene frameIndex={f} enableVfx={true} fixedDiagnostic={false} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.85)',
            border: '1px solid rgba(255, 165, 140, 0.45)',
            color: '#ffd5c4',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          OLD (Phase 15) · 3D Weapons + Original Motion
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height, overflow: 'hidden'}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 46, near: 0.08, far: 140}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
        >
          <TengenStyleDuelV2Scene
            frameIndex={f}
            weaponMode="pixel-final"
            vfxStage="final"
            fixedDiagnostic={false}
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.85)',
            border: '1px solid rgba(140, 225, 195, 0.45)',
            color: '#c9ffeb',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <span>REWORKED (Phase 16) · Organic Motion + Pixel Weapons</span>
          <span style={{color: '#e6eefb'}}>f={f} ({(f / fps).toFixed(2)}s)</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MinecraftTengenDuelV2ReviewSheet: React.FC = () => {
  const beats = [
    {f: 28,  label: '1 · Anticipation Coil (f=28)'},
    {f: 46,  label: '2 · Clash Hit-Stop B1 (f=46)'},
    {f: 53,  label: '3 · Force Absorption & Recoil (f=53)'},
    {f: 76,  label: '4 · Lean-First Duck B2a (f=76)'},
    {f: 160, label: '5 · Pixel Wave Deflect B4a (f=160)'},
    {f: 212, label: '6 · Pixel Chain Whip B5b (f=212)'},
    {f: 253, label: '7 · Climax Double Coil (f=253)'},
    {f: 263, label: '8 · Final Pixel Shockwave B6 (f=263)'},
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
          PHASE 16 · COMBAT REWORK CONTACT SHEET — ORGANIC MOTION + PIXEL WEAPONS
        </div>
        <div style={{color: '#ffc670', fontSize: 14, fontWeight: 600}}>
          300f @ 30 FPS (10.00s) · 8 Spaced Beats · Hip Twist & Hit-Stop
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
                <TengenStyleDuelV2Scene
                  frameIndex={b.f}
                  weaponMode="pixel-final"
                  vfxStage="final"
                  fixedDiagnostic={false}
                />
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
        <span>2.5D Pixel Cleavers, Sickles & 12-Node Pixel Chain · Overlapping Action & Hit-Stop Hold</span>
        <span>Pixel-First VFX · maxBladeContactDist = 0.0004m · minSoleY = -0.0001m</span>
      </div>
    </AbsoluteFill>
  );
};
