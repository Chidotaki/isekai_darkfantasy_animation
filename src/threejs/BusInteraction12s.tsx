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
  // Shot 1 (0.0s - 4.15s): Restrained aisle establishing shot — Yuu on phone by window + classmate approaching
  if (time < 4.15) {
    const u = clamp01(time / 4.15);
    return {
      pos: [lerp(0.94, 0.86, u), 1.18, lerp(2.82, 2.64, u)],
      target: [-0.08, 0.82, -0.15],
      fov: 42,
    };
  }
  // Shot 2 (4.15s - 7.95s): Balanced two-shot — Yuu on left with phone, empty seat center, classmate on right with full headroom
  if (time < 7.95) {
    const u = clamp01((time - 4.15) / 3.8);
    return {
      pos: [lerp(0.38, 0.34, u), 1.24, lerp(2.56, 2.48, u)],
      target: [-0.06, 1.04, 0.08],
      fov: 40,
    };
  }
  // Shot 3 (7.95s - 12.0s): Wide aisle hold — classmate departs toward other V1 students, Yuu returns to phone
  const u = clamp01((time - 7.95) / 4.05);
  return {
    pos: [lerp(0.90, 0.94, u), 1.18, lerp(2.74, 2.86, u)],
    target: [-0.08, 0.82, -0.25],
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

const BusInteractionScene = ({frameIndex, spec}: {frameIndex: number; spec: CameraSpec}) => {
  const yuuPose = getBus12sPose(YUU_BUS_12S_FRAMES, frameIndex);
  const classmatePose = getBus12sPose(CLASSMATE_BUS_12S_FRAMES, frameIndex);

  return (
    <>
      <BusLighting />
      <VoxelResources>
        <CleanCharacterMaterials>
          <BusInterior cinematic v1Mode />
        </CleanCharacterMaterials>
      </VoxelResources>
      <MinecraftSkinCharacter character="asakura-yuu" pose={yuuPose} heldProp="phone" />
      <MinecraftSkinCharacter character="unnamed-classmate" pose={classmatePose} />
      <Bus12sCameraRig spec={spec} />
    </>
  );
};

/** 12-second (360-frame, 30 FPS) Polished Bus Interaction Test. */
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
  {frame: 15, label: '0.50s · Shot 1 · Yuu on Phone, Classmate Approaches'},
  {frame: 95, label: '3.17s · Shot 1 · Slowing Beside Empty Seat'},
  {frame: 145, label: '4.83s · Shot 2 · Classmate Asks, Yuu Looks Up'},
  {frame: 200, label: '6.67s · Shot 2 · Glances Back at Other Students'},
  {frame: 250, label: '8.33s · Shot 3 · Walks Away Toward Students'},
  {frame: 330, label: '11.00s · Shot 3 · Yuu Returns to Phone Alone'},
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
