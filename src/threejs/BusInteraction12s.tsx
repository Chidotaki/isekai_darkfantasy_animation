import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {BusInterior} from './BusInterior';
import {BusLighting} from './BusLighting';
import {CleanCharacterMaterials} from './CleanVoxelCharacter';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {VoxelResources} from './voxel';
import {
  BUS_INTERACTION_METRICS,
  CLASSMATE_BUS_12S_FRAMES,
  YUU_BUS_12S_FRAMES,
  getBus12sPose,
} from './animation/busInteraction12sData';
import type {Vec3} from './characterV1';

type CameraSpec = {
  pos: Vec3;
  target: Vec3;
  fov: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function getBus12sCamera(time: number): CameraSpec {
  // Shot 1 (0.0s - 4.5s): Restrained aisle establishing shot — Yuu by window + classmate approaching
  if (time < 4.5) {
    const u = clamp01(time / 4.5);
    return {
      pos: [lerp(0.96, 0.88, u), 1.24, lerp(2.78, 2.58, u)],
      target: [-0.08, 0.92, -0.15],
      fov: 42,
    };
  }
  // Shot 2 (4.5s - 8.1s): Calm 2-shot medium close-up — Yuu looks up, classmate hesitates beside empty seat
  if (time < 8.1) {
    const u = clamp01((time - 4.5) / 3.6);
    return {
      pos: [lerp(0.84, 0.78, u), 1.36, lerp(2.16, 2.06, u)],
      target: [-0.08, 1.18, 0.14],
      fov: 42,
    };
  }
  // Shot 3 (8.1s - 12.0s): Wide aisle hold — classmate departs toward other students, Yuu sits alone
  const u = clamp01((time - 8.1) / 3.9);
  return {
    pos: [lerp(0.92, 0.95, u), 1.24, lerp(2.70, 2.82, u)],
    target: [-0.08, 0.92, -0.25],
    fov: 42,
  };
}

const Bus12sCameraRig = ({spec}: {spec: CameraSpec}) => {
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

/** Sleek cantilevered Japanese coach footrest bar mounted to the seat pedestal under Yuu's shoes. */
const CoachFootrest = () => {
  const topY = BUS_INTERACTION_METRICS.yuuShoeBottomY; // ~0.265m
  return (
    <group position={[-0.67, 0, 0.31]}>
      <mesh position={[0, topY - 0.015, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.028, 0.14]} />
        <meshStandardMaterial color="#363e4a" roughness={0.85} metalness={0.25} />
      </mesh>
      <mesh position={[0, topY - 0.03, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.028, 0.34]} />
        <meshStandardMaterial color="#272e38" roughness={0.85} metalness={0.35} />
      </mesh>
    </group>
  );
};

const BusInteractionScene = ({frameIndex, spec}: {frameIndex: number; spec: CameraSpec}) => {
  const yuuPose = getBus12sPose(YUU_BUS_12S_FRAMES, frameIndex);
  const classmatePose = getBus12sPose(CLASSMATE_BUS_12S_FRAMES, frameIndex);

  return (
    <>
      <BusLighting />
      <VoxelResources>
        <CleanCharacterMaterials>
          <BusInterior cinematic />
        </CleanCharacterMaterials>
      </VoxelResources>
      <CoachFootrest />
      <MinecraftSkinCharacter character="asakura-yuu" pose={yuuPose} />
      <MinecraftSkinCharacter character="unnamed-classmate" pose={classmatePose} />
      <Bus12sCameraRig spec={spec} />
    </>
  );
};

/** 12-second (360-frame, 30 FPS) Bus Interaction Test — used for both Low-Res Preview and 1080p Final. */
export const BusInteraction12s = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const time = frame / fps;
  const spec = getBus12sCamera(time);

  return (
    <AbsoluteFill style={{backgroundColor: '#b3c8ca'}}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        shadows="percentage"
        camera={{fov: spec.fov, near: 0.05, far: 90, position: [spec.pos[0], spec.pos[1], spec.pos[2]]}}
        gl={{antialias: true, alpha: false, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15}}
      >
        <BusInteractionScene frameIndex={frame} spec={spec} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const SHEET_BEATS = [
  {frame: 15, label: '0.50s · Shot 1 · Classmate Approaches Down Aisle'},
  {frame: 95, label: '3.17s · Shot 1 · Slowing Beside Empty Seat'},
  {frame: 150, label: '5.00s · Shot 2 · Yuu Notices & Looks Up'},
  {frame: 185, label: '6.17s · Shot 2 · Classmate Hesitates'},
  {frame: 255, label: '8.50s · Shot 3 · Turns Away Toward Students'},
  {frame: 330, label: '11.00s · Shot 3 · Walks Away, Yuu Alone'},
] as const;

/** 6-frame Representative Preview Sheet (1920x1080, 3x2 grid). */
export const BusInteraction12sSheet = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1b2028',
        padding: 18,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(2, 1fr)',
        gap: 14,
      }}
    >
      {SHEET_BEATS.map((beat) => {
        const spec = getBus12sCamera(beat.frame / 30);
        return (
          <div
            key={beat.frame}
            style={{
              position: 'relative',
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid #3c4654',
              backgroundColor: '#b3c8ca',
            }}
          >
            <ThreeCanvas
              width={618}
              height={515}
              dpr={1}
              shadows="percentage"
              camera={{fov: spec.fov, near: 0.05, far: 90, position: [spec.pos[0], spec.pos[1], spec.pos[2]]}}
              gl={{antialias: true, alpha: false, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15}}
            >
              <BusInteractionScene frameIndex={beat.frame} spec={spec} />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: 10,
                right: 10,
                fontFamily: 'Consolas, monospace',
                fontSize: 12,
                color: '#eef3f8',
                background: 'rgba(18,23,31,0.82)',
                padding: '5px 8px',
                borderRadius: 4,
              }}
            >
              {beat.label}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
