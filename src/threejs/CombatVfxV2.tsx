import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  COMBAT_VFX_V2_METRICS,
  getCombatCasterV2Pose,
  getCombatPalmV2WorldPos,
} from './animation/combatVfxV2Data';
import {
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import {AquaSpellVfxV2} from './vfx/AquaSpellVfxV2';
import {CombatVfxScene} from './CombatVfxTest';
import type {Vec3} from './characterV1';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

export const V2_RELEASE_TIME = COMBAT_VFX_V2_METRICS.releaseTimeSec; // 2.2667s (f=68)
export const V2_IMPACT_TIME = COMBAT_VFX_V2_METRICS.impactTimeSec;   // 3.5333s (f=106)
export const V2_TARGET_STRIKE_POS: Vec3 = [2.62, 1.18, 0.0];
const V2_RELEASE_PALM_POS = getCombatPalmV2WorldPos(COMBAT_VFX_V2_METRICS.releaseFrame);

/** Stronger, punchier damped target recoil synchronized strictly to V2_IMPACT_TIME (f=106). */
export function getTargetRecoilV2(time: number): {
  tiltZ: number;
  pushX: number;
  flash: number;
  glowDecay: number;
} {
  const dt = time - V2_IMPACT_TIME;
  if (dt < 0 || dt > 1.8) return {tiltZ: 0, pushX: 0, flash: 0, glowDecay: 0};
  const attack = smoothstep(dt / 0.055);
  const decay = Math.exp(-dt * 3.8);
  const osc = Math.cos(dt * 19.5);
  const tiltZ = -0.34 * attack * decay * (0.60 + 0.40 * osc);
  const pushX = 0.16 * attack * Math.exp(-dt * 4.8);
  const flash = Math.exp(-dt * 10.5);
  const glowDecay = Math.exp(-dt * 1.9);
  return {tiltZ, pushX, flash, glowDecay};
}

/**
 * Deliberate 4-shot V2 cinematic camera choreography:
 *   Shot 1 (0.00 - 2.04s): Closer 3/4 view during charging & start of anticipation coil
 *   Shot 2 (2.04 - 3.26s): Clear medium-wide during draw-back apex, decisive thrust, release & serpent arc
 *   Shot 3 (3.26 - 4.55s): Target-focused impact angle (target on right, preserving spatial continuity)
 *   Shot 4 (4.55 - 6.00s): Final stable recovery composition framing both caster and dissipating target
 */
export function getCombatCameraV2(
  time: number,
  fixedDiagnostic = false,
): {pos: Vec3; target: Vec3; fov: number} {
  if (fixedDiagnostic) {
    // Fixed full-body 3/4 view for honest Stage A evaluation of foot planting, weight shift & casting arc
    return {
      pos: [-1.10, 1.28, 3.15],
      target: [-2.32, 0.94, 0.0],
      fov: 38,
    };
  }

  // Shot 1 (0.00 - 2.04s): Closer 3/4 charging view
  if (time < 2.04) {
    const u = clamp01(time / 2.04);
    return {
      pos: [lerp(-1.12, -1.30, u), lerp(1.38, 1.35, u), lerp(2.58, 2.26, u)],
      target: [lerp(-2.26, -2.20, u), lerp(1.12, 1.15, u), -0.08],
      fov: 37,
    };
  }

  // Shot 2 (2.04 - 3.26s): Medium-wide release & fluid serpent trajectory
  if (time < 3.26) {
    const u = smoothstep((time - 2.04) / 1.22);
    return {
      pos: [lerp(-0.22, 0.62, u), lerp(1.50, 1.56, u), lerp(4.85, 5.05, u)],
      target: [lerp(-0.12, 0.85, u), 1.12, 0.0],
      fov: 40,
    };
  }

  // Shot 3 (3.26 - 4.55s): Target-focused impact angle with restrained damped micro-impulse
  if (time < 4.55) {
    const u = clamp01((time - 3.26) / 1.29);
    const dtImp = time - V2_IMPACT_TIME;
    let shakeX = 0;
    let shakeY = 0;
    if (dtImp >= 0 && dtImp < 0.28) {
      const amp = 0.048 * Math.exp(-dtImp * 12.5);
      shakeX = amp * Math.sin(dtImp * 76.0);
      shakeY = amp * 0.72 * Math.cos(dtImp * 88.0);
    }
    return {
      pos: [lerp(1.32, 1.46, u) + shakeX, lerp(1.38, 1.40, u) + shakeY, lerp(2.92, 3.16, u)],
      target: [2.56, 1.12, 0.0],
      fov: 38,
    };
  }

  // Shot 4 (4.55 - 6.00s): Final stabilized recovery composition
  return {
    pos: [0.22, 1.54, 5.42],
    target: [0.16, 1.06, 0.0],
    fov: 40,
  };
}

const CameraRigV2 = ({time, fixedDiagnostic}: {time: number; fixedDiagnostic: boolean}) => {
  const spec = getCombatCameraV2(time, fixedDiagnostic);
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

const StoneTrainingArenaV2 = () => {
  const pillars: readonly [number, number, number][] = [
    [-4.2, 4.4, -3.4],
    [-1.4, 3.6, -3.7],
    [1.6, 3.9, -3.7],
    [4.4, 4.6, -3.4],
  ];

  return (
    <group name="Dark-fantasy stone training platform">
      <mesh position={[0.15, -0.25, 0]} receiveShadow>
        <boxGeometry args={[10.4, 0.5, 5.4]} />
        <meshStandardMaterial color="#2f3846" roughness={0.9} metalness={0.08} />
      </mesh>
      <mesh position={[0.15, -0.58, 0]} receiveShadow>
        <boxGeometry args={[11.6, 0.36, 6.4]} />
        <meshStandardMaterial color="#212834" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.76, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#151c26" roughness={0.98} />
      </mesh>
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
      <mesh position={[0.15, 0.009, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.006, 0.16]} />
        <meshStandardMaterial color="#263c4a" roughness={0.82} />
      </mesh>
      <mesh position={[0.15, 0.42, -2.9]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 0.84, 0.42]} />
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

const TrainingTargetV2 = ({time, enableVfx}: {time: number; enableVfx: boolean}) => {
  const {tiltZ, pushX, flash, glowDecay} = enableVfx
    ? getTargetRecoilV2(time)
    : {tiltZ: 0, pushX: 0, flash: 0, glowDecay: 0};

  return (
    <group position={[2.9 + pushX, 0, 0]}>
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
            emissiveIntensity={0.08 + flash * 1.9 + glowDecay * 0.45}
            roughness={0.65}
          />
        </mesh>
        <mesh position={[-0.326, 0.86, 0]}>
          <boxGeometry args={[0.015, 0.20, 0.20]} />
          <meshStandardMaterial
            color="#68b5bc"
            emissive="#72fff8"
            emissiveIntensity={0.18 + flash * 2.8 + glowDecay * 0.75}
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

const CASTER_V2_FACIAL_CUES: readonly FacialCue[] = [
  {fromFrame: 15, toFrame: 52, preset: 'attentive', gaze: 'center'},
  {fromFrame: 52, toFrame: 120, preset: 'annoyed', gaze: 'center'},
  {fromFrame: 120, toFrame: 155, preset: 'attentive', gaze: 'center'},
];

const ArenaLightingV2 = () => (
  <>
    <color attach="background" args={['#141c29']} />
    <fog attach="fog" args={['#141c29', 10.5, 28]} />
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
      shadow-camera-far={20}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={5}
      shadow-camera-bottom={-3}
      shadow-bias={-0.0004}
    />
    <directionalLight position={[4.5, 4.2, -4.5]} intensity={0.96} color="#7fd2e0" />
  </>
);

export const CombatVfxV2Scene = ({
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
  const casterPose = getCombatCasterV2Pose(frameIndex);
  const palmPos = getCombatPalmV2WorldPos(frameIndex);
  const casterFace = evaluateFaceState({
    character: 'combat-test-caster',
    frame: frameIndex,
    fps,
    cues: CASTER_V2_FACIAL_CUES,
  });

  return (
    <>
      <ArenaLightingV2 />
      <StoneTrainingArenaV2 />
      <MinecraftSkinCharacter
        character="combat-test-caster"
        pose={casterPose}
        faceState={casterFace}
      />
      <TrainingTargetV2 time={time} enableVfx={enableVfx} />
      {enableVfx && (
        <AquaSpellVfxV2
          time={time}
          palmPos={palmPos}
          releasePalmPos={V2_RELEASE_PALM_POS}
          strikePos={V2_TARGET_STRIKE_POS}
          releaseTime={V2_RELEASE_TIME}
          impactTime={V2_IMPACT_TIME}
        />
      )}
      <CameraRigV2 time={time} fixedDiagnostic={fixedDiagnostic} />
    </>
  );
};

/** Stage A (Fixed Full-Body Motion-Only Diagnostic): 6s @ 30 FPS without VFX. */
export const MinecraftCombatMotionOnlyV2 = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: '#141c29'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 38, near: 0.05, far: 60}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <CombatVfxV2Scene frameIndex={frame} fps={fps} enableVfx={false} fixedDiagnostic />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Stage B (Full V2 Cinematic Combat VFX): 6s @ 30 FPS, silent. */
export const MinecraftCombatVfxV2 = () => {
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
        <CombatVfxV2Scene frameIndex={frame} fps={fps} enableVfx />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Side-by-side Before (V1) vs After (V2) comparison preserving exact 16:9 aspect ratio (1280x720, 6s @ 30 FPS). */
export const MinecraftCombatV1vsV2 = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame / fps).toFixed(2);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0c1018',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 10px',
        gap: 14,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '0 6px 6px',
          borderBottom: '1px solid #263344',
        }}
      >
        <span style={{color: '#e8fffd', fontSize: 18, fontWeight: 700}}>
          COMBAT CINEMATIC COMPARISON — BEFORE (V1) vs AFTER (V2)
        </span>
        <span style={{color: '#96fff9', fontSize: 15, fontWeight: 600}}>
          t = {t}s · frame {frame}/180
        </span>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: '624px 624px', gap: 12, justifyContent: 'center'}}>
        <div style={{position: 'relative', width: 624, height: 351, overflow: 'hidden', borderRadius: 6, border: '1px solid #2a3444'}}>
          <ThreeCanvas
            width={624}
            height={351}
            shadows="percentage"
            camera={{fov: 40, near: 0.05, far: 60}}
            gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
          >
            <CombatVfxScene frameIndex={frame} fps={fps} enableVfx />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              left: 10,
              top: 10,
              padding: '4px 10px',
              borderRadius: 4,
              backgroundColor: 'rgba(12, 16, 24, 0.84)',
              color: '#cbd5e1',
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            BEFORE (V1)
          </div>
        </div>

        <div style={{position: 'relative', width: 624, height: 351, overflow: 'hidden', borderRadius: 6, border: '1px solid #35d6ce'}}>
          <ThreeCanvas
            width={624}
            height={351}
            shadows="percentage"
            camera={{fov: 40, near: 0.05, far: 60}}
            gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
          >
            <CombatVfxV2Scene frameIndex={frame} fps={fps} enableVfx />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              left: 10,
              top: 10,
              padding: '4px 10px',
              borderRadius: 4,
              backgroundColor: 'rgba(10, 22, 28, 0.88)',
              color: '#96fff9',
              fontSize: 14,
              fontWeight: 700,
              border: '1px solid rgba(72, 232, 224, 0.4)',
            }}
          >
            AFTER (V2)
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 3-panel Impact Timing Verification Sheet (f=105 pre-contact, f=106 exact impact, f=109 peak recoil & burst). */
export const MinecraftCombatV2ImpactCheck = () => {
  const fps = 30;
  const panels = [
    {frame: 105, label: 'f=105 (3.500s) · 1 Frame Pre-Impact (0 Flash, 0 Recoil)'},
    {frame: 106, label: 'f=106 (3.533s) · Exact Contact Frame (Flash + Ring Start)'},
    {frame: 109, label: 'f=109 (3.633s) · +3 Frames (Target Recoil + Outward Burst)'},
  ] as const;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0e131c',
        padding: 18,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 14,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div style={{color: '#e8fffd', fontSize: 22, fontWeight: 700, borderBottom: '1px solid #263344', paddingBottom: 8}}>
        V2 IMPACT TIMING VERIFICATION — SYNCHRONIZED CONTACT & TARGET RECOIL (f=105 → f=106 → f=109)
      </div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 616px)', gap: 12, justifyContent: 'center'}}>
        {panels.map((p) => (
          <div
            key={p.frame}
            style={{
              position: 'relative',
              width: 616,
              height: 460,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid #2b384a',
              backgroundColor: '#141c29',
            }}
          >
            <ThreeCanvas
              width={616}
              height={460}
              shadows="percentage"
              camera={{fov: 38, near: 0.05, far: 60}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
            >
              <CombatVfxV2Scene frameIndex={p.frame} fps={fps} enableVfx />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                left: 10,
                top: 10,
                padding: '4px 10px',
                borderRadius: 4,
                backgroundColor: 'rgba(10, 15, 22, 0.86)',
                color: '#e6fffd',
                fontSize: 13,
                fontWeight: 600,
                border: '1px solid rgba(72, 232, 224, 0.35)',
              }}
            >
              {p.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
