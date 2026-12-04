import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {KhaslanaAttachments} from './KhaslanaAttachments';
import {
  getKhaslanaMotionFrame,
  getKhaslanaPose,
  getStardeathEnemyPoses,
} from './animation/phainonStardeathData';
import {evaluateFaceState, type FacialCue} from './animation/facialExpressions';
import type {Vec3} from './characterV1';
import {StardeathMeteorSystem} from './vfx/StardeathMeteorSystem';
import {ApocalypticSkyAndImpact} from './vfx/ApocalypticSkyAndImpact';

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

  // Shot 2 (39..58, 1.30-1.95s): Tight close-up past golden right gauntlet looking at sharp 3/4 profile
  if (frame < 59) {
    const u = clamp01((frame - 39) / 19);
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
    return {
      pos: [0, lerp(0.55, 0.45, u), lerp(-3.7, -4.15, u)],
      target: [0, lerp(11.8, 14.2, u), lerp(6.8, 7.6, u)],
      fov: lerp(64, 68, u),
      roll: 0,
    };
  }

  // Shot 5 (113..145, 3.75-4.85s): Panoramic horizon view — massive sky cloud ring raining 14 meteors onto arena
  if (frame < 146) {
    const u = clamp01((frame - 113) / 32);
    return {
      pos: [lerp(2.75, 2.45, u) + sx, lerp(1.90, 1.80, u) + sy, lerp(-8.8, -9.1, u)],
      target: [lerp(-0.45, -0.25, u) + sx * 0.4, lerp(8.75, 8.35, u) + sy * 0.4, 9.0],
      fov: 60,
      roll: 0,
    };
  }

  // Shot 6 (146..166, 4.85-5.55s): Dramatic low-angle plunge of the 9.2m colossal hero meteor & shatter
  if (frame < 167) {
    const u = clamp01((frame - 146) / 20);
    return {
      pos: [lerp(2.8, 3.1, u) + sx, lerp(1.28, 1.10, u) + sy, lerp(0.4, -0.8, u)],
      target: [sx * 0.5, lerp(6.2, 4.0, u) + sy * 0.5, 8.8],
      fov: lerp(58, 64, u),
      roll: frame >= 156 ? -0.04 : 0,
    };
  }

  // Shot 7 (167..203, 5.55-6.80s): High wide pull-back revealing radial shockwave dome & ruined crater aftermath
  const u = clamp01((frame - 167) / (36 * (fps / 30)));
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
}: {
  frame: number;
  fps: number;
  fixedDiagnostic: boolean;
}) => {
  const spec = getStardeathCamera(frame, fps, fixedDiagnostic);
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
}: {
  frameIndex: number;
  fps: number;
  mode: 'motion-only' | 'blockout' | 'full-vfx';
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

  return (
    <>
      {isMotionOnly ? (
        <MotionDiagnosticStudio />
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
        wingSpread={motionFrame.wingSpread}
        handGlow={motionFrame.handGlow}
        haloIntensity={motionFrame.haloIntensity}
        swordHoverY={motionFrame.swordHoverY}
        haloSpin={motionFrame.haloSpin}
        diagnosticMode={isMotionOnly}
      />

      {!isMotionOnly && (
        <StardeathMeteorSystem
          frame={frameIndex}
          fps={fps}
          blockoutOnly={isBlockout}
        />
      )}

      <StardeathCameraRig
        frame={frameIndex}
        fps={fps}
        fixedDiagnostic={isMotionOnly}
      />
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
