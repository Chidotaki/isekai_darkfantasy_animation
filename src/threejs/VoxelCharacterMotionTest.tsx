import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DataTexture, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace} from 'three';
import {
  chairFrontStandPos,
  computeFootTelemetry,
  idleStandingV1,
  sitDownV1,
  sitIdleV1,
  standUpV1,
  stopAndTurnV1,
  turnFinalPos,
  walkSegmentV1,
} from './animation/characterV1Motion';
import {MC_SEAT_TOP_Y, type MinecraftCharacterPose, type Vec3} from './characterV1';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Subtle 0.5m metric floor grid texture so foot planting and stride are clearly readable. */
function makeGridTexture(): DataTexture {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const border = x < 2 || y < 2;
      const checker = ((x >> 5) ^ (y >> 5)) & 1;
      const r = border ? 86 : checker ? 70 : 64;
      const g = border ? 96 : checker ? 78 : 72;
      const b = border ? 110 : checker ? 90 : 84;
      const i = (y * size + x) * 4;
      bytes[i] = r;
      bytes[i + 1] = g;
      bytes[i + 2] = b;
      bytes[i + 3] = 255;
    }
  }
  const tex = new DataTexture(bytes, size, size, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(16, 12);
  tex.needsUpdate = true;
  return tex;
}

const TestChair = ({position, rotationY}: {position: Vec3; rotationY: number}) => {
  const cushionH = 0.065;
  const cushionTop = MC_SEAT_TOP_Y;
  const cushionCenterY = cushionTop - cushionH / 2;
  const legH = cushionTop - cushionH;

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {[
        [-0.22, legH / 2, -0.14],
        [0.22, legH / 2, -0.14],
        [-0.22, legH / 2, 0.14],
        [0.22, legH / 2, 0.14],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.045, legH, 0.045]} />
          <meshStandardMaterial color="#677482" roughness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, legH * 0.42, 0]} receiveShadow>
        <boxGeometry args={[0.44, 0.03, 0.28]} />
        <meshStandardMaterial color="#54606d" roughness={0.82} />
      </mesh>
      <mesh position={[0, cushionCenterY, 0.015]} castShadow receiveShadow>
        <boxGeometry args={[0.56, cushionH, 0.34]} />
        <meshStandardMaterial color="#34696d" roughness={0.9} />
      </mesh>
      <mesh position={[0, cushionTop + 0.35, -0.155]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.70, 0.08]} />
        <meshStandardMaterial color="#2d5b5e" roughness={0.9} />
      </mesh>
      <mesh position={[0, cushionTop + 0.60, -0.112]} receiveShadow>
        <boxGeometry args={[0.38, 0.16, 0.014]} />
        <meshStandardMaterial color="#dce2e6" roughness={0.95} />
      </mesh>
    </group>
  );
};

const StudioStageAndCamera = ({
  camPos,
  lookAt,
}: {
  camPos: Vec3;
  lookAt: Vec3;
}) => {
  const {camera} = useThree();
  const floorTex = useMemo(() => makeGridTexture(), []);
  useEffect(() => () => floorTex.dispose(), [floorTex]);

  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateProjectionMatrix();

  return (
    <>
      <color attach="background" args={['#2a303a']} />
      <hemisphereLight args={['#eef4fc', '#484c56', 1.05]} />
      <directionalLight
        position={[3.6, 5.8, 4.8]}
        intensity={1.35}
        castShadow
        shadow-bias={-0.0005}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-4.0}
        shadow-camera-right={4.0}
        shadow-camera-top={3.0}
        shadow-camera-bottom={-2.0}
      />
      <directionalLight position={[-3.4, 3.0, -2.6]} intensity={0.58} color="#bed4ed" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.94} />
      </mesh>
    </>
  );
};

// Calibrated spacing: Kairyu walks 1.40m in 4 steps (0.35m/step matching leg arc);
// Yuu + chair positioned cleanly on the right so Kairyu is never half-cropped during sit/stand.
const CHAIR_POS: Vec3 = [1.65, 0, -0.10];
const CHAIR_YAW = -0.62;
const YUU_STAND_POS: Vec3 = chairFrontStandPos(CHAIR_POS, CHAIR_YAW);

const KAIRYU_START: Vec3 = [-2.05, 0, 0.20];
const KAIRYU_STOP: Vec3 = [-0.65, 0, 0.20];

function evaluateKairyuPose(t: number): MinecraftCharacterPose {
  if (t < 2.0) {
    return idleStandingV1('tachibana-kairyu', t, KAIRYU_START, Math.PI / 2);
  }
  if (t < 4.2) {
    return walkSegmentV1('tachibana-kairyu', t, {
      startPos: KAIRYU_START,
      endPos: KAIRYU_STOP,
      startTime: 2.0,
      endTime: 4.2,
      yaw: Math.PI / 2,
      steps: 4,
    });
  }
  if (t < 6.0) {
    return stopAndTurnV1('tachibana-kairyu', t, {
      pos: KAIRYU_STOP,
      startYaw: Math.PI / 2,
      endYaw: 0.18,
      startTime: 4.2,
      endTime: 6.0,
    });
  }
  const finalPos = turnFinalPos('tachibana-kairyu', KAIRYU_STOP, Math.PI / 2, 0.18);
  return idleStandingV1('tachibana-kairyu', t, finalPos, 0.18);
}

function evaluateYuuPose(t: number): MinecraftCharacterPose {
  if (t < 6.0) {
    return idleStandingV1('asakura-yuu', t, YUU_STAND_POS, CHAIR_YAW);
  }
  if (t < 7.45) {
    return sitDownV1('asakura-yuu', t, {
      chairPos: CHAIR_POS,
      chairYaw: CHAIR_YAW,
      startTime: 6.0,
      endTime: 7.45,
    });
  }
  if (t < 8.05) {
    return sitIdleV1('asakura-yuu', t, CHAIR_POS, CHAIR_YAW);
  }
  if (t < 9.5) {
    return standUpV1('asakura-yuu', t, {
      chairPos: CHAIR_POS,
      chairYaw: CHAIR_YAW,
      startTime: 8.05,
      endTime: 9.5,
    });
  }
  return idleStandingV1('asakura-yuu', t, YUU_STAND_POS, CHAIR_YAW);
}

/**
 * Revised 10-second (300 frames @ 30 FPS, 1920x1080) silent motion test for Character Design V1.
 * Keeps moving characters cleanly in full-body frame with zero edge cropping.
 */
export const VoxelCharacterMotionTest = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const toWalk = smoothstep((t - 1.7) / 0.7);
  const walkTrack = smoothstep((t - 2.0) / 2.3);
  const toChair = smoothstep((t - 5.65) / 0.75);

  const camPos: Vec3 = [
    lerp(lerp(-0.20, lerp(-1.45, -0.65, walkTrack), toWalk), 1.65, toChair),
    lerp(lerp(1.28, 1.14, toWalk), 1.14, toChair),
    lerp(lerp(6.35, 4.35, toWalk), 4.10, toChair),
  ];
  const lookAt: Vec3 = [
    lerp(lerp(-0.20, lerp(-1.45, -0.65, walkTrack), toWalk), 1.65, toChair),
    lerp(lerp(0.84, 0.82, toWalk), 0.82, toChair),
    lerp(lerp(0.05, 0.18, toWalk), -0.02, toChair),
  ];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <StudioStageAndCamera camPos={camPos} lookAt={lookAt} />
        <TestChair position={CHAIR_POS} rotationY={CHAIR_YAW} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={evaluateKairyuPose(t)} />
        <MinecraftSkinCharacter character="asakura-yuu" pose={evaluateYuuPose(t)} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

function evaluateKairyuWalkTurn4s(t: number): MinecraftCharacterPose {
  const startPos: Vec3 = [-0.80, 0, 0.0];
  const stopPos: Vec3 = [0.60, 0, 0.0]; // 1.40m across 5 restrained steps = 0.28m/step
  const endYaw = 0.22;
  const finalPos = turnFinalPos('tachibana-kairyu', stopPos, Math.PI / 2, endYaw);

  if (t < 0.18) return idleStandingV1('tachibana-kairyu', t, startPos, Math.PI / 2);
  if (t < 2.40) {
    return walkSegmentV1('tachibana-kairyu', t, {
      startPos,
      endPos: stopPos,
      startTime: 0.18,
      endTime: 2.40,
      yaw: Math.PI / 2,
      steps: 5,
    });
  }
  if (t < 3.80) {
    return stopAndTurnV1('tachibana-kairyu', t, {
      pos: stopPos,
      startYaw: Math.PI / 2,
      endYaw,
      startTime: 2.40,
      endTime: 3.80,
    });
  }
  return idleStandingV1('tachibana-kairyu', t, finalPos, endYaw);
}

/**
 * Clean 4.0s diagnostic test (120 frames @ 30 FPS):
 * FIXED 3/4 camera — NO debug markers. Full body stays in frame throughout.
 */
export const KairyuWalkTurnClip = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const pose = evaluateKairyuWalkTurn4s(frame / fps);

  const camPos: Vec3 = [0.95, 1.38, 4.55];
  const lookAt: Vec3 = [-0.05, 0.80, 0.0];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <StudioStageAndCamera camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * Separate DEBUG preview (not the final video): overlays ground foot-contact markers
 * (green = planted Right foot, cyan = planted Left foot, dim gray = swing) and root trajectory.
 */
export const KairyuWalkTurnDebugClip = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const pose = evaluateKairyuWalkTurn4s(t);
  const foot = computeFootTelemetry('tachibana-kairyu', pose);

  const camPos: Vec3 = [0.95, 1.38, 4.55];
  const lookAt: Vec3 = [-0.05, 0.80, 0.0];

  const rPlanted = foot.planted === 'both' || foot.planted === 'right';
  const lPlanted = foot.planted === 'both' || foot.planted === 'left';

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <StudioStageAndCamera camPos={camPos} lookAt={lookAt} />
        {/* Root path line on floor */}
        <mesh position={[-0.10, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.45, 0.018]} />
          <meshBasicMaterial color="#e6b84c" />
        </mesh>
        {/* Root ground projection dot */}
        <mesh position={[pose.root[0], 0.005, pose.root[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.045, 16]} />
          <meshBasicMaterial color="#ffcf4d" />
        </mesh>
        {/* Right foot contact marker */}
        <mesh position={[foot.footR[0], 0.006, foot.footR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.065, 0.105, 20]} />
          <meshBasicMaterial color={rPlanted ? '#3be37a' : '#5e6b78'} />
        </mesh>
        {/* Left foot contact marker */}
        <mesh position={[foot.footL[0], 0.006, foot.footL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.065, 0.105, 20]} />
          <meshBasicMaterial color={lPlanted ? '#38d9f5' : '#5e6b78'} />
        </mesh>
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 28,
          fontFamily: 'Consolas, monospace',
          fontSize: 16,
          color: '#dce5f0',
          background: 'rgba(20,25,33,0.72)',
          padding: '6px 12px',
          borderRadius: 6,
        }}
      >
        DEBUG · t={t.toFixed(2)}s · planted={foot.planted} · yaw={(pose.yaw * 57.3).toFixed(0)}°
      </div>
    </AbsoluteFill>
  );
};

/**
 * Focused 4.0s diagnostic test (120 frames @ 30 FPS):
 * FIXED 3/4 camera — Yuu sits down onto chair, holds approved seated pose, and stands up.
 * Zero camera movement; entire character, chair, and floor contact visible throughout.
 */
export const YuuSitStandClip = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const chairPos: Vec3 = [0.0, 0, -0.08];
  const chairYaw = -0.35;
  const standPos = chairFrontStandPos(chairPos, chairYaw);

  const pose =
    t < 0.25
      ? idleStandingV1('asakura-yuu', t, standPos, chairYaw)
      : t < 1.65
        ? sitDownV1('asakura-yuu', t, {
            chairPos,
            chairYaw,
            startTime: 0.25,
            endTime: 1.65,
          })
        : t < 2.20
          ? sitIdleV1('asakura-yuu', t, chairPos, chairYaw)
          : t < 3.65
            ? standUpV1('asakura-yuu', t, {
                chairPos,
                chairYaw,
                startTime: 2.20,
                endTime: 3.65,
              })
            : idleStandingV1('asakura-yuu', t, standPos, chairYaw);

  // FIXED 3/4 diagnostic camera showing clear side/3-4 profile of hips, knees, chair & feet
  const camPos: Vec3 = [1.55, 1.24, 3.85];
  const lookAt: Vec3 = [0.0, 0.78, 0.02];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <StudioStageAndCamera camPos={camPos} lookAt={lookAt} />
        <TestChair position={chairPos} rotationY={chairYaw} />
        <MinecraftSkinCharacter character="asakura-yuu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
