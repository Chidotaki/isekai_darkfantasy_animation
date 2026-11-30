import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DataTexture, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace} from 'three';
import {
  chairFrontStandPos,
  idleStandingV1,
  sitDownV1,
  sitIdleV1,
  standUpV1,
  stopAndTurnV1,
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
  tex.repeat.set(14, 10);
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

const CHAIR_POS: Vec3 = [1.22, 0, -0.14];
const CHAIR_YAW = -0.52;
const YUU_STAND_POS: Vec3 = chairFrontStandPos(CHAIR_POS, CHAIR_YAW);

const KAIRYU_START: Vec3 = [-1.45, 0, 0.18];
const KAIRYU_STOP: Vec3 = [-0.25, 0, 0.18];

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
      cycles: 2.0,
    });
  }
  if (t < 6.0) {
    return stopAndTurnV1('tachibana-kairyu', t, {
      pos: KAIRYU_STOP,
      startYaw: Math.PI / 2,
      endYaw: 0.15,
      startTime: 4.2,
      endTime: 6.0,
    });
  }
  return idleStandingV1('tachibana-kairyu', t, KAIRYU_STOP, 0.15);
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
  if (t < 9.45) {
    return standUpV1('asakura-yuu', t, {
      chairPos: CHAIR_POS,
      chairYaw: CHAIR_YAW,
      startTime: 8.05,
      endTime: 9.45,
    });
  }
  return idleStandingV1('asakura-yuu', t, YUU_STAND_POS, CHAIR_YAW);
}

/** Restrained full-body studio camera driven deterministically by timeline seconds. */
const MotionTestCameraAndStage = ({t}: {t: number}) => {
  const {camera} = useThree();
  const floorTex = useMemo(() => makeGridTexture(), []);
  useEffect(() => () => floorTex.dispose(), [floorTex]);

  // Smooth, restrained camera framing across the 5 beats (always full-body, zero shake)
  const toWalk = smoothstep((t - 1.8) / 0.7);
  const walkTrack = smoothstep((t - 2.0) / 2.4);
  const toChair = smoothstep((t - 5.6) / 0.8);

  const camX = lerp(lerp(-0.15, lerp(-0.95, -0.25, walkTrack), toWalk), 1.10, toChair);
  const camY = lerp(lerp(1.24, 1.14, toWalk), 1.12, toChair);
  const camZ = lerp(lerp(5.25, 4.35, toWalk), 3.95, toChair);

  const lookX = lerp(lerp(-0.15, lerp(-0.95, -0.25, walkTrack), toWalk), 1.18, toChair);
  const lookY = lerp(lerp(0.84, 0.82, toWalk), 0.74, toChair);
  const lookZ = lerp(lerp(0.05, 0.16, toWalk), -0.02, toChair);

  camera.position.set(camX, camY, camZ);
  camera.lookAt(lookX, lookY, lookZ);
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
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.0}
        shadow-camera-bottom={-2.0}
      />
      <directionalLight position={[-3.4, 3.0, -2.6]} intensity={0.58} color="#bed4ed" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.94} />
      </mesh>
    </>
  );
};

/**
 * 10-second (300 frames @ 30 FPS, 1920x1080) silent motion test for Character Design V1:
 *  0-2s: Standing idle (Yuu + Kairyu)
 *  2-4.2s: Walking (Kairyu)
 *  4.2-6s: Stop & Turn (Kairyu)
 *  6-8s: Sitting down + Seated hold (Yuu)
 *  8-10s: Standing up + Settle (Yuu)
 */
export const VoxelCharacterMotionTest = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const kairyuPose = evaluateKairyuPose(t);
  const yuuPose = evaluateYuuPose(t);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [-0.2, 1.22, 4.95], fov: 30, near: 0.1, far: 30}}
      >
        <MotionTestCameraAndStage t={t} />
        <TestChair position={CHAIR_POS} rotationY={CHAIR_YAW} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={kairyuPose} />
        <MinecraftSkinCharacter character="asakura-yuu" pose={yuuPose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
