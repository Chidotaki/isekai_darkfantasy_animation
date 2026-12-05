import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {KhaslanaAttachments, type KhaslanaGearStyle} from './KhaslanaAttachments';
import {
  getKhaslanaMotionFrame,
  getKhaslanaPose,
  getStardeathEnemyPoses,
} from './animation/phainonStardeathData';
import {evaluateFaceState, type FacialCue} from './animation/facialExpressions';
import type {Vec3} from './characterV1';
import {StardeathMeteorSystem} from './vfx/StardeathMeteorSystem';
import {ApocalypticSkyAndImpact} from './vfx/ApocalypticSkyAndImpact';
import {HybridMeteorSystemV3} from './vfx/HybridMeteorSystemV3';
import {HybridSkyAndImpactV3} from './vfx/HybridSkyAndImpactV3';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const KHASLANA_FACIAL_CUES: readonly FacialCue[] = [
  {fromFrame: 0, toFrame: 39, preset: 'attentive', gaze: 'center'},
  {fromFrame: 39, toFrame: 59, preset: 'annoyed', gaze: 'right'},
  {fromFrame: 59, toFrame: 75, preset: 'attentive', gaze: 'center'},
  {fromFrame: 75, toFrame: 167, preset: 'annoyed', gaze: 'up'},
  {fromFrame: 167, toFrame: 204, preset: 'attentive', gaze: 'center'},
];

const KHASLANA_SPEECH_CUES = [
  // "With this newborn sun, tear open the sky!" spans Shots 2..4 (f=46..98)
  {
    actor: 'khaslana-test',
    fromFrame: 46,
    toFrame: 98,
    envelope: Array.from({length: 52}, (_, i) => {
      const wave = 0.25 + 0.42 * Math.abs(Math.sin(i * 0.42));
      return i > 38 ? wave * (1 - (i - 38) / 14) : wave;
    }),
  },
] as const;

/**
 * Impact-synchronized camera recoil impulse (no random continuous shaking).
 */
function getImpactShake(frame: number): readonly [number, number, number] {
  // Shot 5 vertical beam + barrage bursts
  const minorHits = [113, 126, 129, 135, 141];
  let dx = 0;
  let dy = 0;
  for (const hf of minorHits) {
    const dt = frame - hf;
    if (dt >= 0 && dt < 6) {
      const amp = Math.exp(-dt * 0.55) * 0.08;
      dx += Math.sin(dt * 2.8) * amp;
      dy += Math.cos(dt * 3.4) * amp;
    }
  }
  // Shot 6 colossal hero meteor impact heavy punch
  if (frame >= 156 && frame < 170) {
    const dt = frame - 156;
    const amp = Math.exp(-dt * 0.24) * 0.34;
    dx += Math.sin(dt * 3.1) * amp;
    dy += Math.cos(dt * 3.9) * amp * 1.25;
  }
  return [dx, dy, 0];
}

/**
 * 7-Shot Reference-Matched Camera Choreography for Phainon (Khaslana) `Foundation: Stardeath Verdict`.
 * Fixed diagnostic orbits smoothly for full-body motion verification (`PhainonMotionOnly`).
 */
function getStardeathCamera(
  frame: number,
  fps: number,
  fixedDiagnostic: boolean,
  refinedShot2Framing = false,
  v3CameraPolish = false,
): {pos: Vec3; target: Vec3; fov: number; roll: number} {
  if (fixedDiagnostic) {
    const u = clamp01(frame / 203);
    const orbitAngle = lerp(-0.58, 0.58, u);
    const radius = 5.05;
    return {
      pos: [Math.sin(orbitAngle) * radius, 2.55, Math.cos(orbitAngle) * radius],
      target: [0, 2.38, 0],
      fov: 44,
      roll: 0,
    };
  }

  const [sx, sy] = getImpactShake(frame);

  // Shot 1 (0..38, 0.00-1.30s): High back-left 3/4 behind hovering Khaslana looking toward enemies
  if (frame < 39) {
    const u = clamp01(frame / 38);
    return {
      pos: [lerp(-2.05, -1.85, u), lerp(3.08, 2.94, u), lerp(-3.45, -3.10, u)],
      target: [lerp(0.65, 0.50, u), lerp(1.98, 2.08, u), lerp(3.4, 3.8, u)],
      fov: lerp(49, 47, u),
      roll: -0.05,
    };
  }

  // Shot 2 (39..58, 1.30-1.95s): Close-up past golden right gauntlet looking at sharp 3/4 profile
  if (frame < 59) {
    const u = clamp01((frame - 39) / 19);
    if (v3CameraPolish) {
      return {
        pos: [lerp(-1.62, -1.48, u), lerp(2.44, 2.52, u), lerp(2.62, 2.40, u)],
        target: [lerp(-0.28, -0.24, u), lerp(2.58, 2.64, u), 0.08],
        fov: lerp(43, 40, u),
        roll: 0.05,
      };
    }
    if (refinedShot2Framing) {
      return {
        pos: [lerp(-1.56, -1.40, u), lerp(2.44, 2.52, u), lerp(2.48, 2.24, u)],
        target: [lerp(-0.26, -0.22, u), lerp(2.58, 2.64, u), 0.08],
        fov: lerp(42, 39, u),
        roll: 0.05,
      };
    }
    return {
      pos: [lerp(-1.28, -1.12, u), lerp(2.44, 2.54, u), lerp(1.88, 1.68, u)],
      target: [lerp(0.05, 0.02, u), lerp(2.68, 2.74, u), 0.04],
      fov: lerp(36, 33, u),
      roll: 0.07,
    };
  }

  // Shot 3 (59..74, 1.95-2.50s): Heroic front-facing sun-halo spread
  if (frame < 75) {
    const u = clamp01((frame - 59) / 15);
    return {
      pos: [lerp(0.18, 0.04, u), lerp(2.88, 2.84, u), lerp(3.65, 3.92, u)],
      target: [0, lerp(2.84, 2.80, u), -0.05],
      fov: lerp(44, 46, u),
      roll: 0,
    };
  }

  // Shot 4 (75..112, 2.50-3.75s): Wide upward sky vortex & emerging newborn sun above tiny Khaslana
  if (frame < 113) {
    const u = clamp01((frame - 75) / 37);
    if (v3CameraPolish) {
      return {
        pos: [0, lerp(0.55, 0.45, u), lerp(-3.8, -4.3, u)],
        target: [0, lerp(12.2, 15.0, u), lerp(6.8, 7.6, u)],
        fov: lerp(65, 69, u),
        roll: 0,
      };
    }
    return {
      pos: [0, lerp(0.55, 0.45, u), lerp(-3.7, -4.15, u)],
      target: [0, lerp(11.8, 14.2, u), lerp(6.8, 7.6, u)],
      fov: lerp(64, 68, u),
      roll: 0,
    };
  }

  // Shot 5 (113..145, 3.75-4.85s): Panoramic horizon view — massive sky portal raining meteors onto arena
  if (frame < 146) {
    const u = clamp01((frame - 113) / 32);
    return {
      pos: [lerp(2.75, 2.45, u) + sx, lerp(1.90, 1.80, u) + sy, lerp(-8.8, -9.1, u)],
      target: [lerp(-0.45, -0.25, u) + sx * 0.4, lerp(8.75, 8.35, u) + sy * 0.4, 9.0],
      fov: 60,
      roll: 0,
    };
  }

  // Shot 6 (146..166, 4.85-5.55s): Dramatic low-angle plunge of the colossal hero meteor & physical impact
  if (frame < 167) {
    const u = clamp01((frame - 146) / 20);
    if (v3CameraPolish) {
      return {
        pos: [lerp(4.6, 5.4, u) + sx, lerp(2.1, 1.9, u) + sy, lerp(-2.8, -4.6, u)],
        target: [sx * 0.4, lerp(8.8, 3.8, u) + sy * 0.4, 9.0],
        fov: lerp(60, 64, u),
        roll: frame >= 156 ? -0.03 : 0,
      };
    }
    return {
      pos: [lerp(2.8, 3.1, u) + sx, lerp(1.28, 1.10, u) + sy, lerp(0.4, -0.8, u)],
      target: [sx * 0.5, lerp(6.2, 4.0, u) + sy * 0.5, 8.8],
      fov: lerp(58, 64, u),
      roll: frame >= 156 ? -0.04 : 0,
    };
  }

  // Shot 7 (167..203, 5.55-6.80s): High wide pull-back revealing volcanic aftermath & crater rim
  const u = clamp01((frame - 167) / (36 * (fps / 30)));
  if (v3CameraPolish) {
    return {
      pos: [lerp(-2.8, -3.8, u) + sx * 0.5, lerp(4.9, 5.9, u) + sy * 0.5, lerp(-4.4, -6.4, u)],
      target: [0, lerp(4.2, 3.8, u), 8.8],
      fov: 62,
      roll: 0,
    };
  }
  return {
    pos: [lerp(-2.4, -3.2, u) + sx * 0.5, lerp(4.8, 5.7, u) + sy * 0.5, lerp(-3.4, -5.4, u)],
    target: [0, lerp(3.4, 2.9, u), 8.8],
    fov: 58,
    roll: 0,
  };
}

const StardeathCameraRig = ({
  frame,
  fps,
  fixedDiagnostic,
  refinedShot2Framing = false,
  v3CameraPolish = false,
}: {
  frame: number;
  fps: number;
  fixedDiagnostic: boolean;
  refinedShot2Framing?: boolean;
  v3CameraPolish?: boolean;
}) => {
  const spec = getStardeathCamera(frame, fps, fixedDiagnostic, refinedShot2Framing, v3CameraPolish);
  const {camera} = useThree();
  camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
  camera.lookAt(spec.target[0], spec.target[1], spec.target[2]);
  if (spec.roll !== 0) {
    camera.rotateZ(spec.roll);
  }
  if (camera instanceof PerspectiveCamera && camera.fov !== spec.fov) {
    camera.fov = spec.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

const MotionDiagnosticStudio = () => (
  <>
    <color attach="background" args={['#1a1420']} />
    <ambientLight intensity={0.95} color="#fff2e6" />
    <hemisphereLight args={['#ffd9a6', '#2a2033', 0.85]} />
    <directionalLight position={[-3.5, 6.5, 4.5]} intensity={1.7} color="#fff0db" castShadow />
    <directionalLight position={[4.0, 3.5, -4.0]} intensity={0.9} color="#9ec2ff" />
    <gridHelper args={[14, 14, '#7a5a40', '#33283d']} position={[0, 0, 0]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
      <planeGeometry args={[18, 18]} />
      <meshStandardMaterial color="#1f1926" roughness={0.92} />
    </mesh>
  </>
);

export const PhainonStardeathScene = ({
  frameIndex,
  fps,
  mode,
  gearStyle = 'legacy-voxel',
  sceneVersion = 'legacy',
}: {
  frameIndex: number;
  fps: number;
  mode: 'motion-only' | 'blockout' | 'full-vfx';
  gearStyle?: KhaslanaGearStyle;
  sceneVersion?: 'legacy' | 'v3';
}) => {
  const motionFrame = getKhaslanaMotionFrame(frameIndex);
  const pose = getKhaslanaPose(frameIndex);
  const enemyPoses = getStardeathEnemyPoses(frameIndex);
  const faceState = evaluateFaceState({
    character: 'khaslana-test',
    frame: frameIndex,
    fps,
    cues: KHASLANA_FACIAL_CUES,
    speechCues: KHASLANA_SPEECH_CUES,
  });

  const isMotionOnly = mode === 'motion-only';
  const isBlockout = mode === 'blockout';
  const isV3 = sceneVersion === 'v3' && !isMotionOnly && !isBlockout;
  const activeGearStyle: KhaslanaGearStyle = isV3 ? 'pixel-hybrid-v2' : gearStyle;

  return (
    <>
      {/* Camera rig renders first so PixelFX billboards read current frame camera orientation */}
      <StardeathCameraRig
        frame={frameIndex}
        fps={fps}
        fixedDiagnostic={isMotionOnly}
        refinedShot2Framing={activeGearStyle === 'pixel-hybrid-v2'}
        v3CameraPolish={isV3}
      />

      {isMotionOnly ? (
        <MotionDiagnosticStudio />
      ) : isV3 ? (
        <HybridSkyAndImpactV3
          frame={frameIndex}
          fps={fps}
          enemyPoses={enemyPoses}
        />
      ) : (
        <ApocalypticSkyAndImpact
          frame={frameIndex}
          fps={fps}
          enemyPoses={enemyPoses}
          blockoutOnly={isBlockout}
        />
      )}

      <MinecraftSkinCharacter
        character="khaslana-test"
        pose={pose}
        faceState={faceState}
      />

      <KhaslanaAttachments
        pose={pose}
        frame={frameIndex}
        fps={fps}
        styleVariant={activeGearStyle}
        wingSpread={motionFrame.wingSpread}
        handGlow={motionFrame.handGlow}
        haloIntensity={motionFrame.haloIntensity}
        swordHoverY={motionFrame.swordHoverY}
        haloSpin={motionFrame.haloSpin}
        diagnosticMode={isMotionOnly}
      />

      {!isMotionOnly && (
        isV3 ? (
          <HybridMeteorSystemV3 frame={frameIndex} fps={fps} />
        ) : (
          <StardeathMeteorSystem
            frame={frameIndex}
            fps={fps}
            blockoutOnly={isBlockout}
          />
        )
      )}
    </>
  );
};

/** Stage C1: Motion-only diagnostic (1280x720, 204f @ 30 FPS). */
export const PhainonMotionOnly = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#1a1420'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 42, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="motion-only" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Stage B/C2: 3D rocky meteor & camera blockout (1280x720, 204f @ 30 FPS). */
export const PhainonMeteorBlockout = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#120408'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="blockout" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Stage D/E: Full-VFX Foundation: Stardeath Verdict Cinematic (1280x720 or 1920x1080, 204f @ 30 FPS, silent). */
export const PhainonStardeathCinematic = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#0e0206'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const SHEET_SHOTS = [
  {frame: 12, label: '0.40s (f=12) · Shot 1 Target Lock'},
  {frame: 48, label: '1.60s (f=48) · Shot 2 Gauntlet Close-Up'},
  {frame: 66, label: '2.20s (f=66) · Shot 3 Sun-Halo Spread'},
  {frame: 88, label: '2.93s (f=88) · Shot 4 Sky Vortex Tear'},
  {frame: 108, label: '3.60s (f=108) · Shot 4 Sun Meteor Core'},
  {frame: 128, label: '4.27s (f=128) · Shot 5 Meteor Barrage'},
  {frame: 152, label: '5.07s (f=152) · Shot 6 Colossal Plunge'},
  {frame: 160, label: '5.33s (f=160) · Shot 6 Shatter Contact'},
  {frame: 184, label: '6.13s (f=184) · Shot 7 Shockwave Dome'},
] as const;

/** Stage E: 9-Panel Representative 16:9 Contact Sheet (1920x1080). */
export const PhainonStardeathSheet = () => {
  const fps = 30;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0c0408',
        padding: 12,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 624px)',
        gridTemplateRows: 'repeat(3, 344px)',
        gap: 10,
        justifyContent: 'center',
        alignContent: 'center',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      {SHEET_SHOTS.map((s) => (
        <div
          key={s.frame}
          style={{
            position: 'relative',
            width: 624,
            height: 344,
            borderRadius: 6,
            overflow: 'hidden',
            border: '1px solid #4d261d',
            backgroundColor: '#120408',
          }}
        >
          <ThreeCanvas
            width={624}
            height={344}
            shadows="percentage"
            camera={{fov: 48, near: 0.08, far: 160}}
            gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
          >
            <PhainonStardeathScene frameIndex={s.frame} fps={fps} mode="full-vfx" />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              left: 8,
              top: 8,
              padding: '3px 8px',
              borderRadius: 4,
              backgroundColor: 'rgba(18, 6, 8, 0.85)',
              color: '#ffe8bd',
              fontSize: 12,
              fontWeight: 600,
              border: '1px solid rgba(255, 174, 56, 0.45)',
            }}
          >
            {s.label}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

function getShotLabel(frame: number): string {
  if (frame < 39) return 'Shot 1 · Wing Unfold & Target Lock';
  if (frame < 59) return 'Shot 2 · Sword Charge Close-Up';
  if (frame < 75) return 'Shot 3 · Sun-Halo Flare & Slash Arc';
  if (frame < 113) return 'Shot 4 · Upward Sky Vortex';
  if (frame < 146) return 'Shot 5 · Meteor Barrage';
  if (frame < 167) return 'Shot 6 · Colossal Meteor Plunge';
  return 'Shot 7 · Shockwave Follow-Through';
}

/** Phase 12: Upgraded Phainon Stardeath Verdict with PixelFX Hybrid Wings & Sword (1280x720, 204f @ 30 FPS). */
export const PhainonPixelGearPreview = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#0e0206'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" gearStyle="pixel-hybrid" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Phase 12: Side-by-Side True 16:9 A/B Comparison (Old Voxel Wings/Sword vs New PixelFX Hybrid, 1280x720, 204f). */
export const PhainonWingsSwordAB = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const paneW = 620;
  const paneH = 349;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090306',
        padding: '18px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      {/* Top Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffdf9e', fontSize: 16, fontWeight: 700, letterSpacing: 0.3}}>
          PHAINON · WINGS &amp; SWORD PIXELFX UPGRADE — A/B COMPARISON
        </div>
        <div style={{color: '#f5b864', fontSize: 14, fontWeight: 600}}>
          {getShotLabel(frame)} · f={frame}/203 ({(frame / fps).toFixed(2)}s)
        </div>
      </div>

      {/* Synchronized True-16:9 Panes (Prevents Horizontal Wingtip Cropping) */}
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        {(
          [
            {style: 'legacy-voxel', title: 'A · OLD: Rigid Voxel Block Wings & Sword', accent: '#9fa8c4'},
            {style: 'pixel-hybrid', title: 'B · NEW: PixelFX Hybrid Wings, Solar Blade & Slash', accent: '#ffd366'},
          ] as const
        ).map((pane) => (
          <div
            key={pane.style}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div
              style={{
                color: pane.accent,
                fontSize: 13,
                fontWeight: 700,
                paddingLeft: 4,
              }}
            >
              {pane.title}
            </div>
            <div
              style={{
                width: paneW,
                height: paneH,
                borderRadius: 6,
                overflow: 'hidden',
                border: `1.5px solid ${pane.style === 'pixel-hybrid' ? 'rgba(255, 198, 72, 0.65)' : 'rgba(140, 148, 178, 0.4)'}`,
                backgroundColor: '#120408',
              }}
            >
              <ThreeCanvas
                width={paneW}
                height={paneH}
                shadows="percentage"
                camera={{fov: 48, near: 0.08, far: 160}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
              >
                <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" gearStyle={pane.style} />
              </ThreeCanvas>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Legend */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(22, 8, 12, 0.88)',
          border: '1px solid rgba(255, 178, 60, 0.2)',
          color: '#d8c2b2',
          fontSize: 12,
        }}
      >
        <span>Preserved: Blocking, Camera Cuts, Meteors, Sky Vortex &amp; Khaslana Rig/Skin</span>
        <span>Upgraded: Multi-Layer 3D-Fanned Pixel Plumes + Crossed Solar Blade + Feather/Slash Bursts</span>
      </div>
    </AbsoluteFill>
  );
};

const AB_SHEET_FRAMES = [
  {frame: 18, label: 'Shot 1 · Wing Unfold (f=18 · 0.60s)'},
  {frame: 48, label: 'Shot 2 · Sword Charge (f=48 · 1.60s)'},
  {frame: 63, label: 'Shot 3 · Flare & Slash (f=63 · 2.10s)'},
  {frame: 88, label: 'Shot 4 · Wide Readability (f=88 · 2.93s)'},
] as const;

/** Phase 12: 4x2 Paired Old-vs-New Review Sheet (1920x1080, 1f). */
export const PhainonWingsSwordReviewSheet = () => {
  const fps = 30;
  const tileW = 462;
  const tileH = 260;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090306',
        padding: '24px 20px',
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
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffe2a6', fontSize: 18, fontWeight: 700}}>
          PHASE 12 A/B REVIEW SHEET · OLD VOXEL (TOP) vs NEW PIXELFX HYBRID (BOTTOM)
        </div>
        <div style={{color: '#e5b880', fontSize: 14, fontWeight: 600}}>
          16:9 Uncropped Framing · Key Wing &amp; Sword Beats
        </div>
      </div>

      {(
        [
          {style: 'legacy-voxel', rowTitle: 'ROW A · OLD (Rigid Block Wings & Voxel Greatsword)', color: '#a8b0c8'},
          {style: 'pixel-hybrid', rowTitle: 'ROW B · NEW (Layered PixelFX Plumes, Solar Blade & Slash Arc)', color: '#ffd366'},
        ] as const
      ).map((row) => (
        <div key={row.style} style={{display: 'flex', flexDirection: 'column', gap: 8}}>
          <div style={{color: row.color, fontSize: 14, fontWeight: 700, paddingLeft: 4}}>
            {row.rowTitle}
          </div>
          <div style={{display: 'grid', gridTemplateColumns: `repeat(4, ${tileW}px)`, gap: 10}}>
            {AB_SHEET_FRAMES.map((col) => (
              <div
                key={`${row.style}-${col.frame}`}
                style={{
                  position: 'relative',
                  width: tileW,
                  height: tileH,
                  borderRadius: 6,
                  overflow: 'hidden',
                  border: `1.5px solid ${row.style === 'pixel-hybrid' ? 'rgba(255, 198, 72, 0.6)' : 'rgba(130, 138, 168, 0.35)'}`,
                  backgroundColor: '#120408',
                }}
              >
                <ThreeCanvas
                  width={tileW}
                  height={tileH}
                  shadows="percentage"
                  camera={{fov: 48, near: 0.08, far: 160}}
                  gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
                >
                  <PhainonStardeathScene frameIndex={col.frame} fps={fps} mode="full-vfx" gearStyle={row.style} />
                </ThreeCanvas>
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    top: 8,
                    padding: '3px 8px',
                    borderRadius: 4,
                    backgroundColor: 'rgba(14, 5, 8, 0.86)',
                    color: '#ffe8bd',
                    fontSize: 11,
                    fontWeight: 600,
                    border: '1px solid rgba(255, 174, 56, 0.45)',
                  }}
                >
                  {col.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div style={{height: 6}} />
    </AbsoluteFill>
  );
};

/** Phase 13: Final Polished 1080p Phainon Stardeath Verdict Cinematic (1920x1080, 204f @ 30 FPS). */
export const PhainonPixelGearFinal1080p = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#0e0206'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" gearStyle="pixel-hybrid-v2" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Phase 13: Short A/B Comparison MP4 (Shots 1-4, 115f @ 30 FPS = 3.83s, PixelFX v1 vs Final Polished v2). */
export const PhainonPixelV1vsV2AB = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const paneW = 620;
  const paneH = 349;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090306',
        padding: '18px 16px',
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
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffdf9e', fontSize: 16, fontWeight: 700, letterSpacing: 0.3}}>
          PHAINON PIXELFX POLISH — V1 vs FINAL V2 A/B COMPARISON
        </div>
        <div style={{color: '#f5b864', fontSize: 14, fontWeight: 600}}>
          {getShotLabel(frame)} · f={frame}/114 ({(frame / fps).toFixed(2)}s)
        </div>
      </div>

      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        {(
          [
            {style: 'pixel-hybrid', title: 'A · CURRENT V1: PixelFX Hybrid Initial Pass', accent: '#9fb4d8'},
            {style: 'pixel-hybrid-v2', title: 'B · POLISHED V2: Clean Feathers, Full-Sword Framing & Trajectory Trail', accent: '#ffd366'},
          ] as const
        ).map((pane) => (
          <div key={pane.style} style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div style={{color: pane.accent, fontSize: 13, fontWeight: 700, paddingLeft: 4}}>
              {pane.title}
            </div>
            <div
              style={{
                width: paneW,
                height: paneH,
                borderRadius: 6,
                overflow: 'hidden',
                border: `1.5px solid ${pane.style === 'pixel-hybrid-v2' ? 'rgba(255, 198, 72, 0.7)' : 'rgba(140, 155, 188, 0.4)'}`,
                backgroundColor: '#120408',
              }}
            >
              <ThreeCanvas
                width={paneW}
                height={paneH}
                shadows="percentage"
                camera={{fov: 48, near: 0.08, far: 160}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
              >
                <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" gearStyle={pane.style} />
              </ThreeCanvas>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(22, 8, 12, 0.88)',
          border: '1px solid rgba(255, 178, 60, 0.2)',
          color: '#d8c2b2',
          fontSize: 12,
        }}
      >
        <span>Wings: Zero dither speckle, fewer embers, Shot 1 unfold + puffless feather shed</span>
        <span>Sword: No rogue vertical ghost blade, full Shot 2 view, trajectory-locked sweep trails</span>
      </div>
    </AbsoluteFill>
  );
};

const V1_VS_V2_SHEET_FRAMES = [
  {frame: 8, label: 'Shot 1 · Wing Unfold (f=8 · 0.27s)'},
  {frame: 48, label: 'Shot 2 · Full Sword Framing (f=48 · 1.60s)'},
  {frame: 61, label: 'Shot 3 · Trajectory Sweep Trail (f=61 · 2.03s)'},
  {frame: 90, label: 'Shot 4 · Wide Coherent Wings (f=90 · 3.00s)'},
] as const;

/** Phase 13: 4x2 Paired V1-vs-V2 Final Polish Contact Sheet (1920x1080, 1f). */
export const PhainonPixelV1vsV2Sheet = () => {
  const fps = 30;
  const tileW = 462;
  const tileH = 260;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090306',
        padding: '24px 20px',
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
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffe2a6', fontSize: 18, fontWeight: 700}}>
          PHASE 13 POLISH REVIEW · CURRENT PIXELFX V1 (TOP) vs FINAL POLISHED V2 (BOTTOM)
        </div>
        <div style={{color: '#e5b880', fontSize: 14, fontWeight: 600}}>
          16:9 Uncropped · Silhouette, Articulation &amp; Trajectory Verification
        </div>
      </div>

      {(
        [
          {style: 'pixel-hybrid', rowTitle: 'ROW A · CURRENT PIXELFX V1 (Dithered Feathers, Puff Clouds, Ghost Vertical Blade)', color: '#9fb4d8'},
          {style: 'pixel-hybrid-v2', rowTitle: 'ROW B · FINAL POLISHED V2 (Solid Layered Feathers, Full-Weapon Shot 2, Trajectory Trail)', color: '#ffd366'},
        ] as const
      ).map((row) => (
        <div key={row.style} style={{display: 'flex', flexDirection: 'column', gap: 8}}>
          <div style={{color: row.color, fontSize: 14, fontWeight: 700, paddingLeft: 4}}>
            {row.rowTitle}
          </div>
          <div style={{display: 'grid', gridTemplateColumns: `repeat(4, ${tileW}px)`, gap: 10}}>
            {V1_VS_V2_SHEET_FRAMES.map((col) => (
              <div
                key={`${row.style}-${col.frame}`}
                style={{
                  position: 'relative',
                  width: tileW,
                  height: tileH,
                  borderRadius: 6,
                  overflow: 'hidden',
                  border: `1.5px solid ${row.style === 'pixel-hybrid-v2' ? 'rgba(255, 198, 72, 0.65)' : 'rgba(130, 145, 178, 0.35)'}`,
                  backgroundColor: '#120408',
                }}
              >
                <ThreeCanvas
                  width={tileW}
                  height={tileH}
                  shadows="percentage"
                  camera={{fov: 48, near: 0.08, far: 160}}
                  gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
                >
                  <PhainonStardeathScene frameIndex={col.frame} fps={fps} mode="full-vfx" gearStyle={row.style} />
                </ThreeCanvas>
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    top: 8,
                    padding: '3px 8px',
                    borderRadius: 4,
                    backgroundColor: 'rgba(14, 5, 8, 0.86)',
                    color: '#ffe8bd',
                    fontSize: 11,
                    fontWeight: 600,
                    border: '1px solid rgba(255, 174, 56, 0.45)',
                  }}
                >
                  {col.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div style={{height: 6}} />
    </AbsoluteFill>
  );
};

/** Phase 14 Stage D: Full V3 720p Preview (1280x720, 204f @ 30 FPS). */
export const PhainonV3Preview720p = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#090205'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" sceneVersion="v3" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Phase 14 Stage E: Full V3 1080p Final Cinematic (1920x1080, 204f @ 30 FPS). */
export const PhainonV3Final1080p = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#090205'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.08, far: 160}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" sceneVersion="v3" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Phase 14: Side-by-Side Original Phainon vs V3 Full Rebuild A/B Comparison (1280x720, 204f @ 30 FPS). */
export const PhainonV3vsOriginalAB = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const paneW = 620;
  const paneH = 349;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#080205',
        padding: '18px 16px',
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
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffdf9e', fontSize: 16, fontWeight: 700, letterSpacing: 0.3}}>
          PHAINON · ORIGINAL (VOXEL/CONES) vs V3 PIXELFX HYBRID REBUILD — A/B
        </div>
        <div style={{color: '#f5b864', fontSize: 14, fontWeight: 600}}>
          {getShotLabel(frame)} · f={frame}/203 ({(frame / fps).toFixed(2)}s)
        </div>
      </div>

      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        {(
          [
            {
              ver: 'legacy' as const,
              title: 'A · ORIGINAL: Block Wings, Rigid Cones & Solid Dome',
              accent: '#9fa8c4',
              border: 'rgba(140, 148, 178, 0.4)',
            },
            {
              ver: 'v3' as const,
              title: 'B · V3 REBUILD: V2 Gear, Pixel Sky Portal, Locked Fire Tails & Layered Impact',
              accent: '#ffd366',
              border: 'rgba(255, 198, 72, 0.72)',
            },
          ]
        ).map((pane) => (
          <div key={pane.ver} style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div style={{color: pane.accent, fontSize: 13, fontWeight: 700, paddingLeft: 4}}>
              {pane.title}
            </div>
            <div
              style={{
                width: paneW,
                height: paneH,
                borderRadius: 6,
                overflow: 'hidden',
                border: `1.5px solid ${pane.border}`,
                backgroundColor: '#120408',
              }}
            >
              <ThreeCanvas
                width={paneW}
                height={paneH}
                shadows="percentage"
                camera={{fov: 48, near: 0.08, far: 160}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
              >
                <PhainonStardeathScene frameIndex={frame} fps={fps} mode="full-vfx" sceneVersion={pane.ver} />
              </ThreeCanvas>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(22, 8, 12, 0.88)',
          border: '1px solid rgba(255, 178, 60, 0.2)',
          color: '#d8c2b2',
          fontSize: 12,
        }}
      >
        <span>Upgraded: Sky Portal Rift, 3D Rocky Meteors + Trajectory Pixel Trails</span>
        <span>Upgraded: Physical Ground Collision + Multi-Layer Explosion & Permanent Crater</span>
      </div>
    </AbsoluteFill>
  );
};

const V3_SHEET_FRAMES = [
  {frame: 18, label: '1 · Shot 1 Wings & Sword (f=18)'},
  {frame: 48, label: '2 · Shot 2 Sword Showcase (f=48)'},
  {frame: 82, label: '3 · Shot 4 Sky Portal Rift (f=82)'},
  {frame: 104, label: '4 · Shot 4 Meteor Emergence (f=104)'},
  {frame: 128, label: '5 · Shot 5 Barrage Descent (f=128)'},
  {frame: 153, label: '6 · Shot 6 Colossal Plunge (f=153)'},
  {frame: 156, label: '7 · Shot 6 Physical Contact (f=156)'},
  {frame: 184, label: '8 · Shot 7 Destruction Aftermath (f=184)'},
] as const;

/** Phase 14: 4x2 Representative V3 Production Review Sheet (1920x1080, 1f). */
export const PhainonV3ReviewSheet = () => {
  const fps = 30;
  const tileW = 462;
  const tileH = 260;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090205',
        padding: '20px 20px',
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
          backgroundColor: 'rgba(28, 10, 14, 0.92)',
          border: '1px solid rgba(255, 178, 60, 0.35)',
        }}
      >
        <div style={{color: '#ffe2a6', fontSize: 18, fontWeight: 700}}>
          PHAINON V3 FULL METEOR CINEMATIC REBUILD — 8-BEAT VISUAL QA SHEET
        </div>
        <div style={{color: '#e5b880', fontSize: 14, fontWeight: 600}}>
          Wings/Sword V2 · Sky Portal · Locked Fire Trails · Ground Collision &amp; Crater
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: `repeat(4, ${tileW}px)`, gap: 10}}>
        {V3_SHEET_FRAMES.map((col) => (
          <div
            key={`v3-sheet-${col.frame}`}
            style={{
              position: 'relative',
              width: tileW,
              height: tileH,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1.5px solid rgba(255, 198, 72, 0.55)',
              backgroundColor: '#120408',
            }}
          >
            <ThreeCanvas
              width={tileW}
              height={tileH}
              shadows="percentage"
              camera={{fov: 48, near: 0.08, far: 160}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
            >
              <PhainonStardeathScene frameIndex={col.frame} fps={fps} mode="full-vfx" sceneVersion="v3" />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                left: 8,
                top: 8,
                padding: '3px 8px',
                borderRadius: 4,
                backgroundColor: 'rgba(14, 5, 8, 0.86)',
                color: '#ffe8bd',
                fontSize: 11,
                fontWeight: 600,
                border: '1px solid rgba(255, 174, 56, 0.45)',
              }}
            >
              {col.label}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(22, 8, 12, 0.88)',
          border: '1px solid rgba(255, 178, 60, 0.22)',
          color: '#d8c2b2',
          fontSize: 12,
        }}
      >
        <span>Stage B/C Audit: Velocity-Aligned Crossed Pixel Trails + 10.8m Volcanic Core + Portal Vortex</span>
        <span>Stage C/D Audit: Synchronized Contact Coordinates (f=156) + Ground Slam + Big Explosion + Permanent Crater</span>
      </div>
    </AbsoluteFill>
  );
};
