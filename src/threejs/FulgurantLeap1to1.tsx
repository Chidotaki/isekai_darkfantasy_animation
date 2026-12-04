import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera, Vector3} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  FULGURANT_LEAP_METRICS,
  FULGURANT_SEVEN_HITS,
  getFulgurantLeapFrame,
  getFulgurantLeapPose,
} from './animation/fulgurantLeap1to1Data';
import {
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import {ArticulatedWaterDragon} from './vfx/ArticulatedWaterDragon';
import {FulgurantLeapVfx} from './vfx/FulgurantLeapVfx';
import type {Vec3} from './characterV1';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

/** 7-hit damped target recoil synchronized strictly to FULGURANT_SEVEN_HITS timestamps. */
export function getFulgurantTargetRecoil(time: number): {
  tiltZ: number;
  pushX: number;
  flash: number;
  glowDecay: number;
} {
  let tiltZ = 0;
  let pushX = 0;
  let flash = 0;
  let glowDecay = 0;

  for (const h of FULGURANT_SEVEN_HITS) {
    const dt = time - h.time;
    if (dt < 0 || dt > 1.8) continue;
    const isFin = h.hit === 7;
    const atk = smoothstep(dt / 0.045);
    const decay = Math.exp(-dt * (isFin ? 3.2 : 6.4));
    const osc = Math.cos(dt * (isFin ? 18.0 : 24.0));
    tiltZ += -0.38 * h.weight * atk * decay * (0.62 + 0.38 * osc);
    pushX += 0.22 * h.weight * atk * Math.exp(-dt * (isFin ? 4.0 : 8.0));
    flash += h.weight * Math.exp(-dt * 11.5);
    glowDecay += h.weight * Math.exp(-dt * (isFin ? 1.8 : 4.2));
  }
  return {
    tiltZ: Math.max(-0.48, tiltZ),
    pushX: Math.min(0.28, pushX),
    flash: Math.min(1.4, flash),
    glowDecay: Math.min(1.2, glowDecay),
  };
}

/**
 * 1:1 Reference-Matched 7-Shot Camera Choreography for Dan Heng IL Fulgurant Leap.
 * fixedDiagnostic=true locks a full-body 3/4 view for honest Stage A motion verification.
 */
function getFulgurantCamera(
  time: number,
  fixedDiagnostic = false,
): {pos: Vec3; target: Vec3; fov: number; roll: number} {
  if (fixedDiagnostic) {
    return {
      pos: [-0.85, 1.38, 3.85],
      target: [-2.35, 1.12, 0.0],
      fov: 42,
      roll: 0,
    };
  }

  // Shot 1 (0.00 - 0.90s): Tight Dutch-tilted close-up portrait + cupped hands & black/gold orb
  if (time < 0.90) {
    const u = clamp01(time / 0.90);
    return {
      pos: [lerp(-1.42, -1.50, u), lerp(1.50, 1.46, u), lerp(1.38, 1.24, u)],
      target: [lerp(-2.32, -2.35, u), lerp(1.32, 1.28, u), 0.12],
      fov: lerp(34, 31, u),
      roll: lerp(-0.15, -0.18, u),
    };
  }

  // Shot 2 (0.90 - 1.50s): Rear 3/4 wide combat shot — water bursts + gold streaks
  if (time < 1.50) {
    const u = clamp01((time - 0.90) / 0.60);
    return {
      pos: [lerp(-4.05, -3.95, u), lerp(1.52, 1.48, u), lerp(2.65, 2.85, u)],
      target: [lerp(0.35, 0.55, u), 1.06, 0.0],
      fov: 46,
      roll: -0.04,
    };
  }

  // Shot 3 (1.50 - 2.35s): Side/3-4 wide framing — profile caster left, diving articulated dragon + pool center-right
  if (time < 2.35) {
    const u = clamp01((time - 1.50) / 0.85);
    return {
      pos: [lerp(-0.15, -0.05, u), lerp(1.34, 1.38, u), lerp(5.05, 5.20, u)],
      target: [lerp(0.20, 0.35, u), 1.12, 0.0],
      fov: 42,
      roll: 0.0,
    };
  }

  // Shot 4 (2.35 - 2.90s): Sudden symmetrical front-facing close-up — vertical palm seal + swirling petals
  if (time < 2.90) {
    const u = clamp01((time - 2.35) / 0.55);
    return {
      pos: [lerp(-2.24, -2.26, u), 1.45, lerp(1.62, 1.46, u)],
      target: [-2.34, 1.43, 0.0],
      fov: 30,
      roll: 0.0,
    };
  }

  // Shot 5 (2.90 - 3.55s): Fast low-angle wide whip — high leaping caster left, giant glowing lotus center/right
  if (time < 3.55) {
    const u = smoothstep((time - 2.90) / 0.65);
    return {
      pos: [lerp(-0.38, -0.22, u), lerp(0.70, 0.78, u), lerp(5.18, 5.42, u)],
      target: [0.42, lerp(1.38, 1.52, u), 0.0],
      fov: 48,
      roll: lerp(-0.08, 0.04, u),
    };
  }

  // Shot 6 (3.55 - 4.75s): Iconic low-angle hero shot — one-legged poise left, towering dragon vortex + twin gold rings
  if (time < 4.75) {
    const u = clamp01((time - 3.55) / 1.20);
    return {
      pos: [lerp(-0.08, 0.06, u), lerp(0.86, 0.94, u), lerp(5.55, 5.75, u)],
      target: [0.35, lerp(1.58, 1.70, u), 0.0],
      fov: 47,
      roll: 0.06,
    };
  }

  // Shot 7A (4.75 - 5.35s): Radial shatter explosion across arena
  if (time < 5.35) {
    const dtS = time - FULGURANT_LEAP_METRICS.totalFrames / 30 * (143 / 180);
    const amp = dtS >= 0 && dtS < 0.30 ? 0.055 * Math.exp(-dtS * 11) : 0;
    const sx = amp * Math.sin(dtS * 78);
    const sy = amp * 0.7 * Math.cos(dtS * 88);
    const u = clamp01((time - 4.75) / 0.60);
    return {
      pos: [lerp(0.25, 0.38, u) + sx, lerp(1.38, 1.44, u) + sy, lerp(4.85, 5.15, u)],
      target: [lerp(1.55, 1.35, u), 1.32, 0.0],
      fov: 46,
      roll: 0.0,
    };
  }

  // Shot 7B (5.35 - 6.00s): Settled balanced idle recovery with floating orb
  const u = smoothstep((time - 5.35) / 0.65);
  return {
    pos: [lerp(-0.20, -0.35, u), 1.38, lerp(4.85, 4.65, u)],
    target: [lerp(0.05, -0.25, u), 1.02, 0.0],
    fov: 41,
    roll: 0.0,
  };
}

const FulgurantCameraRig = ({time, fixedDiagnostic}: {time: number; fixedDiagnostic: boolean}) => {
  const spec = getFulgurantCamera(time, fixedDiagnostic);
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

const ArenaFloor = () => {
  const pillars: readonly [number, number, number][] = [
    [-4.5, 4.6, -3.6],
    [-1.5, 3.8, -3.9],
    [1.6, 4.1, -3.9],
    [4.6, 4.8, -3.6],
  ];
  return (
    <group name="Dark-fantasy arena platform">
      <mesh position={[0.2, -0.25, 0]} receiveShadow>
        <boxGeometry args={[11.2, 0.5, 6.2]} />
        <meshStandardMaterial color="#2a3342" roughness={0.9} metalness={0.08} />
      </mesh>
      <mesh position={[0.2, -0.58, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.36, 7.2]} />
        <meshStandardMaterial color="#1d2430" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.76, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color="#131922" roughness={0.98} />
      </mesh>
      {[-3.0, -1.5, 0.0, 1.5, 3.0].map((x, idx) => (
        <mesh key={x} position={[x, 0.004, 0]} receiveShadow>
          <boxGeometry args={[1.32, 0.008, 2.5]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#344052' : '#283140'} roughness={0.88} metalness={0.06} />
        </mesh>
      ))}
      <mesh position={[0.2, 0.009, 0]} receiveShadow>
        <boxGeometry args={[6.8, 0.006, 0.16]} />
        <meshStandardMaterial color="#243a48" roughness={0.82} />
      </mesh>
      <mesh position={[0.2, 0.42, -3.1]} castShadow receiveShadow>
        <boxGeometry args={[10.6, 0.84, 0.42]} />
        <meshStandardMaterial color="#232c3a" roughness={0.92} />
      </mesh>
      {pillars.map(([px, ph, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.56, 0.96]} />
            <meshStandardMaterial color="#293242" roughness={0.91} />
          </mesh>
          <mesh position={[0, ph / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.68, ph, 0.68]} />
            <meshStandardMaterial color="#202836" roughness={0.92} />
          </mesh>
          <mesh position={[0, ph + 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.28, 0.88]} />
            <meshStandardMaterial color="#2d3848" roughness={0.89} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const TrainingTargetFulgurant = ({time, enableVfx}: {time: number; enableVfx: boolean}) => {
  const {tiltZ, pushX, flash, glowDecay} = enableVfx
    ? getFulgurantTargetRecoil(time)
    : {tiltZ: 0, pushX: 0, flash: 0, glowDecay: 0};

  return (
    <group position={[FULGURANT_LEAP_METRICS.targetRoot[0] + pushX, 0, 0]}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.36, 0.88]} />
        <meshStandardMaterial color="#232a35" roughness={0.92} />
      </mesh>
      <group position={[0, 0.34, 0]} rotation={[0, 0, tiltZ]}>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.76, 0.24]} />
          <meshStandardMaterial color="#3c2f26" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.74, 0.62]} />
          <meshStandardMaterial color="#2e3745" roughness={0.88} metalness={0.08} />
        </mesh>
        <mesh position={[-0.315, 0.86, 0]}>
          <boxGeometry args={[0.02, 0.42, 0.42]} />
          <meshStandardMaterial
            color="#3d4b5e"
            emissive="#3ce0da"
            emissiveIntensity={0.08 + flash * 1.8 + glowDecay * 0.55}
            roughness={0.65}
          />
        </mesh>
        <mesh position={[-0.326, 0.86, 0]}>
          <boxGeometry args={[0.015, 0.20, 0.20]} />
          <meshStandardMaterial
            color="#68b5bc"
            emissive="#72fff8"
            emissiveIntensity={0.18 + flash * 2.6 + glowDecay * 0.85}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.50, 0.14, 0.50]} />
          <meshStandardMaterial color="#212833" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

const CASTER_FACIAL_CUES: readonly FacialCue[] = [
  {fromFrame: 0, toFrame: 27, preset: 'annoyed', gaze: 'left'},
  {fromFrame: 27, toFrame: 70, preset: 'annoyed', gaze: 'center'},
  {fromFrame: 70, toFrame: 88, preset: 'attentive', gaze: 'center'}, // symmetrical front hand seal gaze
  {fromFrame: 88, toFrame: 145, preset: 'annoyed', gaze: 'center'},
  {fromFrame: 145, toFrame: 180, preset: 'attentive', gaze: 'center'},
];

const FulgurantLighting = () => (
  <>
    <color attach="background" args={['#121924']} />
    <fog attach="fog" args={['#121924', 11, 30]} />
    <ambientLight intensity={0.65} color="#c2d6e8" />
    <hemisphereLight args={['#8cb2d6', '#1e2634', 0.68]} />
    <directionalLight
      position={[-3.2, 6.4, 5.4]}
      intensity={1.78}
      color="#e4eef8"
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={1}
      shadow-camera-far={22}
      shadow-camera-left={-7}
      shadow-camera-right={7}
      shadow-camera-top={6}
      shadow-camera-bottom={-3}
      shadow-bias={-0.0004}
    />
    <directionalLight position={[4.5, 4.4, -4.5]} intensity={0.98} color="#7fd2e0" />
  </>
);

export const FulgurantLeapScene = ({
  frameIndex,
  fps,
  enableVfx,
  fixedDiagnostic = false,
}: {
  frameIndex: number;
  fps: number;
  enableVfx: boolean;
  fixedDiagnostic?: boolean;
}) => {
  const time = frameIndex / fps;
  const pose = getFulgurantLeapPose(frameIndex);
  const fData = getFulgurantLeapFrame(frameIndex);
  const face = evaluateFaceState({
    character: 'combat-test-caster',
    frame: frameIndex,
    fps,
    cues: CASTER_FACIAL_CUES,
  });

  return (
    <>
      <FulgurantLighting />
      <ArenaFloor />
      <MinecraftSkinCharacter
        character="combat-test-caster"
        pose={pose}
        faceState={face}
      />
      <TrainingTargetFulgurant time={time} enableVfx={enableVfx} />
      {enableVfx && (
        <FulgurantLeapVfx
          time={time}
          casterRoot={fData.root}
          casterYaw={fData.yaw}
          palmLPos={fData.palmLWorldPos}
          orbPos={fData.orbWorldPos}
          targetRoot={FULGURANT_LEAP_METRICS.targetRoot}
        />
      )}
      <FulgurantCameraRig time={time} fixedDiagnostic={fixedDiagnostic} />
    </>
  );
};

/** 1. Standalone Dragon Model & Spline Flight Preview (3.0s, 90 frames @ 30 FPS). */
const DragonPreviewCamera = ({time}: {time: number}) => {
  const {camera} = useThree();
  // 0.0-1.2s: Close-up on sculpted dragon head, horns, open jaw, and animated whiskers
  // 1.2-3.0s: Full-body undulating figure-8 S-curve flight view
  const p = smoothstep((time - 1.15) / 0.55);
  const pos: Vec3 = [lerp(1.55, 0.0, p), lerp(1.85, 2.25, p), lerp(2.25, 5.45, p)];
  const tgt: Vec3 = [lerp(0.55, 0.0, p), lerp(1.55, 1.35, p), 0.0];
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  camera.updateMatrixWorld();
  return null;
};

export const MinecraftDragonPreview = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const time = frame / fps;
  const headU = lerp(0.18, 1.12, time / 3.0);

  return (
    <AbsoluteFill style={{backgroundColor: '#101622'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 40, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <FulgurantLighting />
        <ArenaFloor />
        <ArticulatedWaterDragon
          time={time}
          headU={headU}
          bodyLengthU={0.74}
          scale={1.15}
          opacity={1}
          visible
          evalPath={(u, out = new Vector3()) => {
            const x = lerp(-2.6, 2.9, u);
            const y = 1.45 + Math.sin(u * Math.PI * 2.0) * 0.62;
            const z = Math.cos(u * Math.PI * 2.4) * 0.85;
            return out.set(x, y, z);
          }}
        />
        <pointLight position={[0.5, 2.2, 1.2]} color="#4af2ea" intensity={3.2} distance={8} decay={2} />
        <DragonPreviewCamera time={time} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 2. Stage A Fixed-Camera Motion-Only Diagnostic (6.0s, 180 frames @ 30 FPS). */
export const FulgurantLeapMotionOnly = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#121924'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 42, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <FulgurantLeapScene frameIndex={frame} fps={fps} enableVfx={false} fixedDiagnostic />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 3. Stage B Full 1:1 Fulgurant Leap Recreation (6.0s, 180 frames @ 30 FPS, silent). */
export const FulgurantLeap1to1 = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#121924'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 42, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <FulgurantLeapScene frameIndex={frame} fps={fps} enableVfx />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const SHEET_SHOTS = [
  {frame: 10, label: '0.33s (f=10) · Shot 1 Orb & Mantle'},
  {frame: 32, label: '1.07s (f=32) · Shot 2 Water Burst'},
  {frame: 54, label: '1.80s (f=54) · Shot 3 Dragon Pool Dive'},
  {frame: 64, label: '2.13s (f=64) · Shot 3 Dragon Coil Up'},
  {frame: 78, label: '2.60s (f=78) · Shot 4 Front Hand Seal'},
  {frame: 98, label: '3.27s (f=98) · Shot 5 Leap & Lotus'},
  {frame: 122, label: '4.07s (f=122) · Shot 6 Vortex & Gold Rings'},
  {frame: 146, label: '4.87s (f=146) · Shot 7 Shatter Burst'},
  {frame: 174, label: '5.80s (f=174) · Shot 7 Orb Recovery'},
] as const;

/** 4. 9-Panel Reference-Matched Contact Sheet (1920x1080). */
export const FulgurantLeapStoryboardSheet = () => {
  const fps = 30;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0c1018',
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
            border: '1px solid #2b384a',
            backgroundColor: '#121924',
          }}
        >
          <ThreeCanvas
            width={624}
            height={344}
            shadows="percentage"
            camera={{fov: 42, near: 0.05, far: 60}}
            gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
          >
            <FulgurantLeapScene frameIndex={s.frame} fps={fps} enableVfx />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              left: 8,
              top: 8,
              padding: '3px 8px',
              borderRadius: 4,
              backgroundColor: 'rgba(10, 15, 22, 0.85)',
              color: '#e8fffd',
              fontSize: 12,
              fontWeight: 600,
              border: '1px solid rgba(72, 232, 224, 0.35)',
            }}
          >
            {s.label}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
