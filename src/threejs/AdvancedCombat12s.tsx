import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  ADVANCED_COMBAT_STRIKES,
  getAdvancedCombatFrame,
  getAdvancedCombatPose,
} from './animation/advancedCombat12sData';
import {
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import {AdvancedAquaCombatVfx} from './vfx/AdvancedAquaCombatVfx';
import type {Vec3} from './characterV1';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

export const ADV_TARGET_STRIKE_POS: Vec3 = [2.72, 1.18, 0.0];

/** Deterministic multi-hit target recoil summing damped kicks across all 7 strikes. */
export function getMultiHitTargetRecoil(time: number): {
  tiltZ: number;
  pushX: number;
  flash: number;
  glowDecay: number;
} {
  let tiltZ = 0;
  let pushX = 0;
  let flash = 0;
  let glowDecay = 0;

  for (const s of ADVANCED_COMBAT_STRIKES) {
    const dt = time - s.impactTime;
    if (dt < 0 || dt > 2.2) continue;
    const isFin = s.phase === 'finisher';
    const isBlast = s.phase === 'blast';
    const atk = smoothstep(dt / 0.045);
    const decay = Math.exp(-dt * (isFin ? 3.2 : 6.8));
    const osc = Math.cos(dt * (isFin ? 18.0 : 24.0));
    const magTilt = isFin ? -0.42 : isBlast ? -0.18 : -0.11;
    const magPush = isFin ? 0.22 : isBlast ? 0.075 : 0.045;
    tiltZ += magTilt * atk * decay * (0.62 + 0.38 * osc);
    pushX += magPush * atk * Math.exp(-dt * (isFin ? 4.0 : 8.5));
    flash += (isFin ? 1.0 : isBlast ? 0.65 : 0.45) * Math.exp(-dt * 12.0);
    glowDecay += (isFin ? 1.0 : 0.35) * Math.exp(-dt * (isFin ? 1.6 : 4.5));
  }
  return {
    tiltZ: Math.max(-0.48, tiltZ),
    pushX: Math.min(0.28, pushX),
    flash: Math.min(1.4, flash),
    glowDecay: Math.min(1.2, glowDecay),
  };
}

/**
 * Deliberate 12-second camera choreography (continuous left-to-right spatial geography).
 * fixedDiagnostic=true locks a full-body 3/4 camera for honest Stage A motion evaluation.
 */
function getAdvancedCombatCamera(
  time: number,
  fixedDiagnostic = false,
): {pos: Vec3; target: Vec3; fov: number} {
  if (fixedDiagnostic) {
    return {
      pos: [-0.95, 1.34, 3.55],
      target: [-2.28, 0.96, 0.0],
      fov: 39,
    };
  }

  // Shot 1 (0.00 - 1.50s): Composed 3/4 medium establishing shot
  if (time < 1.50) {
    const u = clamp01(time / 1.50);
    return {
      pos: [lerp(-0.95, -1.18, u), lerp(1.42, 1.38, u), lerp(2.95, 2.52, u)],
      target: [lerp(-2.35, -2.30, u), 1.10, 0.0],
      fov: 38,
    };
  }

  // Shot 2 (1.50 - 2.65s): Closer hand/face activation angle (Empowered Activation)
  if (time < 2.65) {
    const u = clamp01((time - 1.50) / 1.15);
    return {
      pos: [lerp(-1.26, -1.42, u), lerp(1.36, 1.40, u), lerp(2.15, 2.28, u)],
      target: [lerp(-2.35, -2.20, u), lerp(1.16, 1.24, u), -0.06],
      fov: 35,
    };
  }

  // Shot 3 (2.65 - 5.10s): Dynamic medium-wide opening combo (Hits 1-3)
  if (time < 5.10) {
    const u = smoothstep((time - 2.65) / 2.45);
    return {
      pos: [lerp(-0.35, 0.35, u), lerp(1.48, 1.54, u), lerp(4.85, 5.15, u)],
      target: [lerp(-0.15, 0.35, u), 1.08, 0.0],
      fov: 41,
    };
  }

  // Shot 4 (5.10 - 7.60s): Dynamic sweeping combo angle (Accelerating Blast Hits 4-6)
  if (time < 7.60) {
    const u = smoothstep((time - 5.10) / 2.50);
    return {
      pos: [lerp(-0.55, 0.45, u), lerp(1.36, 1.52, u), lerp(4.35, 4.95, u)],
      target: [lerp(-0.45, 0.55, u), 1.10, 0.0],
      fov: 40,
    };
  }

  // Shot 5 (7.60 - 9.12s): Dramatic Finisher anticipation coil -> explosive lunge & serpent release
  if (time < 9.12) {
    const uCoil = clamp01((time - 7.60) / 0.65);
    const uRelease = smoothstep((time - 8.22) / 0.85);
    return {
      pos: [lerp(-1.05, 0.55, uRelease) - 0.15 * uCoil, lerp(1.26, 1.56, uRelease), lerp(2.95, 5.10, uRelease)],
      target: [lerp(-2.10, 0.85, uRelease), lerp(1.06, 1.14, uRelease), 0.0],
      fov: lerp(37, 42, uRelease),
    };
  }

  // Shot 6 (9.12 - 10.35s): Target-focused Finisher Blast Impact angle (Hit 7 at 9.533s)
  if (time < 10.35) {
    const u = clamp01((time - 9.12) / 1.23);
    const dtFin = time - ADVANCED_COMBAT_STRIKES[6].impactTime;
    let shakeX = 0;
    let shakeY = 0;
    if (dtFin >= 0 && dtFin < 0.32) {
      const amp = 0.055 * Math.exp(-dtFin * 11.5);
      shakeX = amp * Math.sin(dtFin * 78.0);
      shakeY = amp * 0.72 * Math.cos(dtFin * 90.0);
    }
    return {
      pos: [lerp(1.28, 1.48, u) + shakeX, lerp(1.38, 1.42, u) + shakeY, lerp(2.98, 3.28, u)],
      target: [2.62, 1.14, 0.0],
      fov: 38,
    };
  }

  // Shot 7 (10.35 - 12.00s): Stabilized wide aftermath & recovery composition
  return {
    pos: [0.24, 1.54, 5.65],
    target: [0.22, 1.06, 0.0],
    fov: 41,
  };
}

const AdvCameraRig = ({time, fixedDiagnostic}: {time: number; fixedDiagnostic: boolean}) => {
  const spec = getAdvancedCombatCamera(time, fixedDiagnostic);
  const {camera} = useThree();
  camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
  camera.lookAt(spec.target[0], spec.target[1], spec.target[2]);
  if (camera instanceof PerspectiveCamera && camera.fov !== spec.fov) {
    camera.fov = spec.fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

const AdvancedArena = () => {
  const pillars: readonly [number, number, number][] = [
    [-4.3, 4.5, -3.5],
    [-1.4, 3.7, -3.8],
    [1.6, 4.0, -3.8],
    [4.5, 4.7, -3.5],
  ];
  return (
    <group name="Dark-fantasy stone training platform">
      <mesh position={[0.18, -0.25, 0]} receiveShadow>
        <boxGeometry args={[10.8, 0.5, 5.6]} />
        <meshStandardMaterial color="#2f3846" roughness={0.9} metalness={0.08} />
      </mesh>
      <mesh position={[0.18, -0.58, 0]} receiveShadow>
        <boxGeometry args={[12.0, 0.36, 6.6]} />
        <meshStandardMaterial color="#212834" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.76, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#151c26" roughness={0.98} />
      </mesh>
      {[-3.0, -1.5, 0.0, 1.5, 3.0].map((x, idx) => (
        <mesh key={x} position={[x, 0.004, 0]} receiveShadow>
          <boxGeometry args={[1.32, 0.008, 2.4]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#394557' : '#2c3544'} roughness={0.88} metalness={0.06} />
        </mesh>
      ))}
      <mesh position={[0.18, 0.009, 0]} receiveShadow>
        <boxGeometry args={[6.6, 0.006, 0.16]} />
        <meshStandardMaterial color="#263c4a" roughness={0.82} />
      </mesh>
      <mesh position={[0.18, 0.42, -3.0]} castShadow receiveShadow>
        <boxGeometry args={[10.2, 0.84, 0.42]} />
        <meshStandardMaterial color="#27303e" roughness={0.92} />
      </mesh>
      {pillars.map(([px, ph, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.56, 0.96]} />
            <meshStandardMaterial color="#2c3645" roughness={0.91} />
          </mesh>
          <mesh position={[0, ph / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.68, ph, 0.68]} />
            <meshStandardMaterial color="#242d3b" roughness={0.92} />
          </mesh>
          <mesh position={[0, ph + 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.28, 0.88]} />
            <meshStandardMaterial color="#313c4d" roughness={0.89} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const MultiHitTarget = ({time, enableVfx}: {time: number; enableVfx: boolean}) => {
  const {tiltZ, pushX, flash, glowDecay} = enableVfx
    ? getMultiHitTargetRecoil(time)
    : {tiltZ: 0, pushX: 0, flash: 0, glowDecay: 0};

  return (
    <group position={[3.0 + pushX, 0, 0]}>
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

const ADV_FACIAL_CUES: readonly FacialCue[] = [
  {fromFrame: 12, toFrame: 46, preset: 'attentive', gaze: 'center'},
  {fromFrame: 46, toFrame: 76, preset: 'annoyed', gaze: 'center'}, // focused empowered activation
  {fromFrame: 76, toFrame: 295, preset: 'annoyed', gaze: 'center'}, // combat intensity across all 7 hits
  {fromFrame: 295, toFrame: 335, preset: 'attentive', gaze: 'center'},
];

const AdvLighting = () => (
  <>
    <color attach="background" args={['#141c29']} />
    <fog attach="fog" args={['#141c29', 10.5, 29]} />
    <ambientLight intensity={0.64} color="#c2d6e8" />
    <hemisphereLight args={['#8cb2d6', '#1e2634', 0.66]} />
    <directionalLight
      position={[-3.2, 6.2, 5.4]}
      intensity={1.74}
      color="#e4eef8"
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={1}
      shadow-camera-far={22}
      shadow-camera-left={-6.5}
      shadow-camera-right={6.5}
      shadow-camera-top={5}
      shadow-camera-bottom={-3}
      shadow-bias={-0.0004}
    />
    <directionalLight position={[4.5, 4.2, -4.5]} intensity={0.96} color="#7fd2e0" />
  </>
);

export const AdvancedCombat12sScene = ({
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
  const pose = getAdvancedCombatPose(frameIndex);
  const fData = getAdvancedCombatFrame(frameIndex);
  const face = evaluateFaceState({
    character: 'combat-test-caster',
    frame: frameIndex,
    fps,
    cues: ADV_FACIAL_CUES,
  });

  return (
    <>
      <AdvLighting />
      <AdvancedArena />
      <MinecraftSkinCharacter
        character="combat-test-caster"
        pose={pose}
        faceState={face}
      />
      <MultiHitTarget time={time} enableVfx={enableVfx} />
      {enableVfx && (
        <AdvancedAquaCombatVfx
          time={time}
          casterRoot={fData.root}
          palmLPos={fData.palmLWorldPos}
          palmRPos={fData.palmRWorldPos}
          strikePos={ADV_TARGET_STRIKE_POS}
          strikes={ADVANCED_COMBAT_STRIKES}
        />
      )}
      <AdvCameraRig time={time} fixedDiagnostic={fixedDiagnostic} />
    </>
  );
};

/** Stage A (Fixed Full-Body Motion-Only Diagnostic): 12s (360 frames @ 30 FPS) without VFX. */
export const MinecraftAdvancedCombatMotionOnly = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: '#141c29'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 39, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <AdvancedCombat12sScene frameIndex={frame} fps={fps} enableVfx={false} fixedDiagnostic />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Stage B (Full 12-Second Advanced Combat Cinematic): 1920x1080 @ 30 FPS, 360 frames, silent. */
export const MinecraftAdvancedCombatReferenceTest = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: '#141c29'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 40, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <AdvancedCombat12sScene frameIndex={frame} fps={fps} enableVfx />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const ADV_SHEET_FRAMES = [
  {frame: 15, label: '0.50s (f=15) · Establishing Focus'},
  {frame: 62, label: '2.07s (f=62) · Empowered Activation'},
  {frame: 93, label: '3.10s (f=93) · Hit 1 Diagonal Sweep'},
  {frame: 122, label: '4.07s (f=122) · Hit 2 Cross-Thrust'},
  {frame: 170, label: '5.67s (f=170) · Hits 4-5 Wide Blast'},
  {frame: 206, label: '6.87s (f=206) · Hit 6 Overhead Dive'},
  {frame: 245, label: '8.17s (f=245) · Finisher Deep Coil'},
  {frame: 282, label: '9.40s (f=282) · Hit 7 Serpent Current'},
  {frame: 289, label: '9.63s (f=289) · Finisher Blast Impact'},
] as const;

/** 9-Panel Cinematic Contact Sheet across all 7 hits & 5 silhouettes (1920x1080). */
export const MinecraftAdvancedCombatSheet = () => {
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
      {ADV_SHEET_FRAMES.map((s) => (
        <div
          key={s.frame}
          style={{
            position: 'relative',
            width: 624,
            height: 344,
            borderRadius: 6,
            overflow: 'hidden',
            border: '1px solid #2b384a',
            backgroundColor: '#141c29',
          }}
        >
          <ThreeCanvas
            width={624}
            height={344}
            shadows="percentage"
            camera={{fov: 40, near: 0.05, far: 60}}
            gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
          >
            <AdvancedCombat12sScene frameIndex={s.frame} fps={fps} enableVfx />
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
