import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  COMBAT_VFX_6S_METRICS,
  getCombatCasterPose,
  getCombatPalmWorldPos,
} from './animation/combatVfx6sData';
import {
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import {AquaSpellVfx} from './vfx/AquaSpellVfx';
import type {Vec3} from './characterV1';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

export const IMPACT_TIME_SEC = COMBAT_VFX_6S_METRICS.impactFrame / COMBAT_VFX_6S_METRICS.fps; // 3.533s
export const RELEASE_TIME_SEC = COMBAT_VFX_6S_METRICS.releaseFrame / COMBAT_VFX_6S_METRICS.fps; // 2.200s
export const TARGET_STRIKE_POS: Vec3 = [2.62, 1.18, 0.0];

/** Deterministic damped target recoil after impact (zero physics simulation). */
export function getTargetRecoil(time: number): {tiltZ: number; pushX: number; flash: number} {
  const dt = time - IMPACT_TIME_SEC;
  if (dt <= 0 || dt > 1.25) return {tiltZ: 0, pushX: 0, flash: 0};
  const attack = smoothstep(dt / 0.06);
  const decay = Math.exp(-dt * 4.8);
  const osc = Math.cos(dt * 18.0);
  const tiltZ = -0.22 * attack * decay * (0.65 + 0.35 * osc);
  const pushX = 0.09 * attack * Math.exp(-dt * 6.0);
  const flash = Math.exp(-dt * 9.5);
  return {tiltZ, pushX, flash};
}

/**
 * Coherent single-shot + subtle push/pan camera choreography across the 6.00s combat sequence.
 * Keeps caster on the left, target on the right, and the full energy trajectory clearly readable.
 */
function getCombatCamera(time: number): {pos: Vec3; target: Vec3; fov: number} {
  // 0.00 - 2.00s: Clear 3/4 medium-wide preparation & energy gather (favors caster, target visible right)
  // 2.00 - 3.60s: Smooth cinematic pan & slight pull-wide tracking the release & curved trajectory to target
  // 3.60 - 4.60s: Strong impact hold with subtle micro-shake (restrained, never excessive)
  // 4.60 - 6.00s: Stabilized recovery framing both caster and dissipating energy at target
  const pTrack = smoothstep((time - 1.85) / 1.55);
  const pRecover = smoothstep((time - 4.55) / 1.25);

  const baseX = lerp(-0.65, 0.42, pTrack) - 0.18 * pRecover;
  const baseY = lerp(1.56, 1.66, pTrack) - 0.04 * pRecover;
  const baseZ = lerp(5.15, 5.75, pTrack) + 0.15 * pRecover;

  const tgtX = lerp(-0.35, 0.55, pTrack) - 0.12 * pRecover;
  const tgtY = lerp(1.06, 1.08, pTrack);
  const tgtZ = 0.0;

  // Very subtle damped impact micro-impulse (max ~0.04m, lasts ~0.25s)
  const dtImp = time - IMPACT_TIME_SEC;
  let shakeX = 0;
  let shakeY = 0;
  if (dtImp > 0 && dtImp < 0.30) {
    const amp = 0.042 * Math.exp(-dtImp * 12.0);
    shakeX = amp * Math.sin(dtImp * 72.0);
    shakeY = amp * 0.75 * Math.cos(dtImp * 85.0);
  }

  return {
    pos: [baseX + shakeX, baseY + shakeY, baseZ],
    target: [tgtX, tgtY, tgtZ],
    fov: lerp(39, 41, pTrack),
  };
}

const CombatCameraRig = ({time}: {time: number}) => {
  const spec = getCombatCamera(time);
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

/** Simple dark-fantasy Minecraft-block stone training platform with restrained monolith backdrop. */
const StoneTrainingArena = () => {
  const pillars: readonly [number, number, number][] = [
    [-4.2, 4.4, -3.4],
    [-1.4, 3.6, -3.7],
    [1.6, 3.9, -3.7],
    [4.4, 4.6, -3.4],
  ];

  return (
    <group name="Dark-fantasy stone training platform">
      {/* Main platform deck (top flush at y = 0.000m) */}
      <mesh position={[0.15, -0.25, 0]} receiveShadow>
        <boxGeometry args={[10.4, 0.5, 5.4]} />
        <meshStandardMaterial color="#2f3846" roughness={0.9} metalness={0.08} />
      </mesh>
      {/* Stepped outer stone border */}
      <mesh position={[0.15, -0.58, 0]} receiveShadow>
        <boxGeometry args={[11.6, 0.36, 6.4]} />
        <meshStandardMaterial color="#212834" roughness={0.94} />
      </mesh>
      {/* Distant dark ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.76, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#151c26" roughness={0.98} />
      </mesh>

      {/* Subtle carved Minecraft-grid floor inlay slabs */}
      {[-3.0, -1.5, 0.0, 1.5, 3.0].map((x, idx) => (
        <mesh key={x} position={[x, 0.004, 0]} receiveShadow>
          <boxGeometry args={[1.32, 0.008, 2.2]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#394557' : '#2c3544'}
            roughness={0.88}
            metalness={0.06}
          />
        </mesh>
      ))}
      {/* Subtle center axis line between caster and target */}
      <mesh position={[0.15, 0.009, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.006, 0.16]} />
        <meshStandardMaterial color="#263c4a" roughness={0.82} />
      </mesh>

      {/* Restrained background stone monoliths & broken low wall */}
      <mesh position={[0.15, 0.42, -2.9]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 0.84, 0.42]} />
        <meshStandardMaterial color="#27303e" roughness={0.92} />
      </mesh>
      {pillars.map(([px, ph, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          {/* Plinth */}
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.56, 0.96]} />
            <meshStandardMaterial color="#2c3645" roughness={0.91} />
          </mesh>
          {/* Shaft */}
          <mesh position={[0, ph / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.68, ph, 0.68]} />
            <meshStandardMaterial color="#242d3b" roughness={0.92} />
          </mesh>
          {/* Cap */}
          <mesh position={[0, ph + 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.28, 0.88]} />
            <meshStandardMaterial color="#313c4d" roughness={0.89} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Simple Minecraft block-shaped dark-stone & timber training target with damped impact recoil. */
const TrainingTarget = ({time, enableVfx}: {time: number; enableVfx: boolean}) => {
  const {tiltZ, pushX, flash} = enableVfx
    ? getTargetRecoil(time)
    : {tiltZ: 0, pushX: 0, flash: 0};

  return (
    <group position={[2.9 + pushX, 0, 0]}>
      {/* Anchored stone base block */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.36, 0.88]} />
        <meshStandardMaterial color="#232a35" roughness={0.92} />
      </mesh>
      {/* Articulated upper target post (pivots from base on impact) */}
      <group position={[0, 0.34, 0]} rotation={[0, 0, tiltZ]}>
        {/* Timber post */}
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.76, 0.24]} />
          <meshStandardMaterial color="#3c2f26" roughness={0.92} />
        </mesh>
        {/* Main carved target block */}
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.74, 0.62]} />
          <meshStandardMaterial color="#2e3745" roughness={0.88} metalness={0.08} />
        </mesh>
        {/* Left-facing bullseye emblem facing caster (-X) */}
        <mesh position={[-0.315, 0.86, 0]}>
          <boxGeometry args={[0.02, 0.42, 0.42]} />
          <meshStandardMaterial
            color="#3d4b5e"
            emissive="#45e3e0"
            emissiveIntensity={0.08 + flash * 2.2}
            roughness={0.65}
          />
        </mesh>
        <mesh position={[-0.326, 0.86, 0]}>
          <boxGeometry args={[0.015, 0.20, 0.20]} />
          <meshStandardMaterial
            color="#68b5bc"
            emissive="#72fff8"
            emissiveIntensity={0.18 + flash * 3.4}
            roughness={0.4}
          />
        </mesh>
        {/* Crown cap block */}
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.50, 0.14, 0.50]} />
          <meshStandardMaterial color="#212833" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

const CASTER_FACIAL_CUES: readonly FacialCue[] = [
  {fromFrame: 15, toFrame: 56, preset: 'attentive', gaze: 'center'},
  {fromFrame: 56, toFrame: 118, preset: 'annoyed', gaze: 'center'}, // focused combat determination
  {fromFrame: 118, toFrame: 155, preset: 'attentive', gaze: 'center'},
];

const CombatArenaLighting = () => (
  <>
    <color attach="background" args={['#141c29']} />
    <fog attach="fog" args={['#141c29', 10.5, 28]} />
    <ambientLight intensity={0.62} color="#c2d6e8" />
    <hemisphereLight args={['#8cb2d6', '#1e2634', 0.65]} />
    {/* Key directional light from front-left-top for crisp silhouette & readable face */}
    <directionalLight
      position={[-3.2, 6.2, 5.4]}
      intensity={1.72}
      color="#e4eef8"
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={1}
      shadow-camera-far={20}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={5}
      shadow-camera-bottom={-3}
      shadow-bias={-0.0004}
    />
    {/* Cool moonlight rim from rear-right to separate dark tunic from monoliths */}
    <directionalLight position={[4.5, 4.2, -4.5]} intensity={0.95} color="#7fd2e0" />
  </>
);

const RELEASE_PALM_POS = getCombatPalmWorldPos(COMBAT_VFX_6S_METRICS.releaseFrame);

export const CombatVfxScene = ({
  frameIndex,
  fps,
  enableVfx,
}: {
  frameIndex: number;
  fps: number;
  enableVfx: boolean;
}) => {
  const time = frameIndex / fps;
  const casterPose = getCombatCasterPose(frameIndex);
  const palmPos = getCombatPalmWorldPos(frameIndex);
  const casterFace = evaluateFaceState({
    character: 'combat-test-caster',
    frame: frameIndex,
    fps,
    cues: CASTER_FACIAL_CUES,
  });

  return (
    <>
      <CombatArenaLighting />
      <StoneTrainingArena />
      <MinecraftSkinCharacter
        character="combat-test-caster"
        pose={casterPose}
        faceState={casterFace}
      />
      <TrainingTarget time={time} enableVfx={enableVfx} />
      {enableVfx && (
        <AquaSpellVfx
          time={time}
          palmPos={palmPos}
          releasePalmPos={RELEASE_PALM_POS}
          strikePos={TARGET_STRIKE_POS}
          releaseTime={RELEASE_TIME_SEC}
          impactTime={IMPACT_TIME_SEC}
        />
      )}
      <CombatCameraRig time={time} />
    </>
  );
};

/** Stage A (Motion-Only Preview): 6s (180 frames @ 30 FPS) without VFX. */
export const MinecraftCombatMotionOnly = () => {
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
        <CombatVfxScene frameIndex={frame} fps={fps} enableVfx={false} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Stage B (Full Cinematic VFX): 6s (180 frames @ 30 FPS, silent). */
export const MinecraftCombatVfxTest = () => {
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
        <CombatVfxScene frameIndex={frame} fps={fps} enableVfx />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const COMBAT_SHEET_FRAMES = [
  {frame: 12, label: '0.40s (f=12) · Preparation'},
  {frame: 48, label: '1.60s (f=48) · Energy Formation'},
  {frame: 72, label: '2.40s (f=72) · Energy Release'},
  {frame: 92, label: '3.07s (f=92) · Serpent Current Arc'},
  {frame: 109, label: '3.63s (f=109) · Impact & Recoil'},
  {frame: 158, label: '5.27s (f=158) · Recovery & Dissipation'},
] as const;

/** Six-frame cinematic contact sheet (1920x1080, 3x2 16:9 grid matching full-frame composition). */
export const MinecraftCombatVfxSheet = () => {
  const fps = 30;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0e131c',
        padding: '24px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 16,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '0 4px 8px',
          borderBottom: '1px solid #263344',
        }}
      >
        <span style={{color: '#e8fffd', fontSize: 22, fontWeight: 700, letterSpacing: 0.4}}>
          PHASE 7 — MINECRAFT CINEMATIC COMBAT VFX EXPERIMENT (6-FRAME STORYBOARD)
        </span>
        <span style={{color: '#8aa4bc', fontSize: 14}}>
          Quaternius CC0 Spell_Simple_* Retargeting · Deterministic Aqua-Energy VFX · 1920×1080 @ 30 FPS
        </span>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 620px)',
          gridTemplateRows: 'repeat(2, 349px)',
          gap: 12,
          justifyContent: 'center',
        }}
      >
        {COMBAT_SHEET_FRAMES.map((s) => (
          <div
            key={s.frame}
            style={{
              position: 'relative',
              backgroundColor: '#141c29',
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid #2b384a',
              width: 620,
              height: 349,
            }}
          >
            <ThreeCanvas
              width={620}
              height={349}
              shadows="percentage"
              camera={{fov: 40, near: 0.05, far: 60}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
            >
              <CombatVfxScene frameIndex={s.frame} fps={fps} enableVfx />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                left: 10,
                top: 10,
                padding: '4px 10px',
                borderRadius: 4,
                backgroundColor: 'rgba(10, 15, 22, 0.84)',
                color: '#e6fffd',
                fontSize: 13,
                fontWeight: 600,
                border: '1px solid rgba(72, 232, 224, 0.35)',
              }}
            >
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
