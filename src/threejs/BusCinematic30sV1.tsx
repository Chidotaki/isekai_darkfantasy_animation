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
  CLASSMATE_BUS_30S_FRAMES,
  YUU_BUS_30S_FRAMES,
  getBus30sPose,
} from './animation/busCinematic30sData';
import {
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import type {Vec3} from './characterV1';

type CameraSpec = {
  pos: Vec3;
  target: Vec3;
  fov: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Coherent 5-beat camera plan for the 30-second Chapter 1 excursion bus cinematic.
 * Maintains consistent bus geography, same side of interaction axis, and calm cinematic pacing.
 */
function getBus30sCamera(time: number): CameraSpec {
  // Shot 1 (0.00 - 6.50s): Cabin establishing wide aisle push-in — Yuu alone by window + 6 background NPCs
  if (time < 6.5) {
    const u = clamp01(time / 6.5);
    return {
      pos: [lerp(0.68, 0.58, u), lerp(1.46, 1.40, u), lerp(2.40, 2.08, u)],
      target: [lerp(0.16, 0.12, u), lerp(0.88, 0.88, u), lerp(-1.30, -1.10, u)],
      fov: 46,
    };
  }
  // Shot 2 (6.50 - 12.50s): Approach, deceleration, stop & two-step turn down the aisle
  if (time < 12.5) {
    const u = clamp01((time - 6.5) / 6.0);
    return {
      pos: [lerp(0.86, 0.78, u), lerp(1.26, 1.24, u), lerp(2.68, 2.54, u)],
      target: [lerp(-0.02, -0.06, u), lerp(0.90, 0.96, u), lerp(-0.35, -0.05, u)],
      fov: 43,
    };
  }
  // Shot 3 (12.50 - 16.80s): Balanced medium two-shot — classmate asks about the empty seat, Yuu looks up
  if (time < 16.8) {
    const u = clamp01((time - 12.5) / 4.3);
    return {
      pos: [lerp(0.38, 0.34, u), 1.26, lerp(2.58, 2.52, u)],
      target: [-0.06, 1.09, 0.06],
      fov: 41,
    };
  }
  // Shot 4A (16.80 - 19.60s): Reaction close-up on Yuu — calm reply nod & subtle glance to empty seat
  if (time < 19.6) {
    const u = clamp01((time - 16.8) / 2.8);
    return {
      pos: [lerp(0.06, 0.02, u), 1.20, lerp(1.58, 1.50, u)],
      target: [-0.58, 1.10, 0.02],
      fov: 34,
    };
  }
  // Shot 4B (19.60 - 22.50s): Return to balanced two-shot — classmate glances back at friends, hesitates & nods
  if (time < 22.5) {
    const u = clamp01((time - 19.6) / 2.9);
    return {
      pos: [lerp(0.36, 0.38, u), 1.26, lerp(2.56, 2.60, u)],
      target: [-0.06, 1.10, 0.06],
      fov: 41,
    };
  }
  // Shot 5A (22.50 - 26.80s): Wide aisle departure — classmate completes turn and walks back toward other students
  if (time < 26.8) {
    const u = clamp01((time - 22.5) / 4.3);
    return {
      pos: [lerp(0.86, 0.90, u), 1.26, lerp(2.64, 2.74, u)],
      target: [-0.06, 0.86, lerp(-0.20, -0.55, u)],
      fov: 43,
    };
  }
  // Shot 5B (26.80 - 30.00s): Quiet empty-seat hold — Yuu returns to phone beside the vacant seat
  const u = clamp01((time - 26.8) / 3.2);
  return {
    pos: [lerp(0.36, 0.32, u), 1.20, lerp(2.26, 2.20, u)],
    target: [-0.30, 0.94, 0.04],
    fov: 38,
  };
}

// Deterministic facial cues (no fabricated lip-sync; all silent physical acting)
const YUU_FACIAL_CUES: readonly FacialCue[] = [
  // Subtle glance toward window during early establishing shot
  {fromFrame: 105, toFrame: 168, preset: 'neutral', gaze: 'left'},
  // Notices classmate arriving and listens attentively
  {fromFrame: 342, toFrame: 510, preset: 'attentive', gaze: 'right'},
  // Calm brief response & glance toward empty seat
  {fromFrame: 510, toFrame: 570, preset: 'attentive', gaze: 'center'},
  // Watches classmate hesitate and turn away
  {fromFrame: 570, toFrame: 695, preset: 'attentive', gaze: 'right'},
  // Brief restrained quiet reaction as classmate departs
  {fromFrame: 695, toFrame: 760, preset: 'concerned', gaze: 'right'},
];

const CLASSMATE_FACIAL_CUES: readonly FacialCue[] = [
  // Approaching down aisle, noticing the empty seat
  {fromFrame: 270, toFrame: 365, preset: 'attentive', gaze: 'left'},
  // Politely asking about the empty adjacent seat
  {fromFrame: 365, toFrame: 465, preset: 'subtle_smile', gaze: 'left'},
  // Listening to Yuu's brief reply
  {fromFrame: 465, toFrame: 585, preset: 'attentive', gaze: 'left'},
  // Glancing back toward other students, brief hesitation
  {fromFrame: 585, toFrame: 642, preset: 'concerned', gaze: 'right'},
  // Polite apologetic nod before turning to leave
  {fromFrame: 642, toFrame: 670, preset: 'subtle_smile', gaze: 'left'},
];

const Bus30sCameraRig = ({spec}: {spec: CameraSpec}) => {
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

const BusCinematic30sScene = ({
  frameIndex,
  fps,
  spec,
}: {
  frameIndex: number;
  fps: number;
  spec: CameraSpec;
}) => {
  const yuuPose = getBus30sPose(YUU_BUS_30S_FRAMES, frameIndex);
  const classmatePose = getBus30sPose(CLASSMATE_BUS_30S_FRAMES, frameIndex);

  const yuuFace = evaluateFaceState({
    character: 'asakura-yuu',
    frame: frameIndex,
    fps,
    cues: YUU_FACIAL_CUES,
  });

  const classmateFace = evaluateFaceState({
    character: 'unnamed-classmate',
    frame: frameIndex,
    fps,
    cues: CLASSMATE_FACIAL_CUES,
  });

  return (
    <>
      <BusLighting />
      <VoxelResources>
        <CleanCharacterMaterials>
          <BusInterior cinematic v1Mode />
        </CleanCharacterMaterials>
      </VoxelResources>
      <MinecraftSkinCharacter
        character="asakura-yuu"
        pose={yuuPose}
        heldProp="phone"
        faceState={yuuFace}
      />
      <MinecraftSkinCharacter
        character="unnamed-classmate"
        pose={classmatePose}
        faceState={classmateFace}
      />
      <Bus30sCameraRig spec={spec} />
    </>
  );
};

/**
 * Phase 6: Canonical 30-Second Chapter 1 Excursion Bus Cinematic (900 frames @ 30 FPS, silent).
 * Integrates Character Design V1, Quaternius retargeting, Facial Expression V1, and NPC Library V1.
 */
export const BusCinematic30sV1 = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const spec = getBus30sCamera(frame / fps);

  return (
    <AbsoluteFill style={{backgroundColor: '#b3c8ca'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: spec.fov, near: 0.05, far: 120}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0}}
      >
        <BusCinematic30sScene frameIndex={frame} fps={fps} spec={spec} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const SHEET_SAMPLES = [
  {frame: 0, label: 'f=000 (0.0s) · Shot 1 Establishing'},
  {frame: 135, label: 'f=135 (4.5s) · Shot 1 Yuu & Cabin'},
  {frame: 255, label: 'f=255 (8.5s) · Shot 2 Approach Walk'},
  {frame: 345, label: 'f=345 (11.5s) · Shot 2 Stepped Turn'},
  {frame: 420, label: 'f=420 (14.0s) · Shot 3 Seat Ask'},
  {frame: 525, label: 'f=525 (17.5s) · Shot 4A Yuu Close-Up'},
  {frame: 615, label: 'f=615 (20.5s) · Shot 4B Hesitation'},
  {frame: 720, label: 'f=720 (24.0s) · Shot 5A Departure'},
  {frame: 860, label: 'f=860 (28.7s) · Shot 5B Empty Seat'},
] as const;

/** Representative 9-panel frame sheet across all 5 shots of BusCinematic30sV1 (1920x1080). */
export const BusCinematic30sV1Sheet = () => {
  const fps = 30;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#161b22',
        padding: 12,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(3, 1fr)',
        gap: 10,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      {SHEET_SAMPLES.map((s) => {
        const spec = getBus30sCamera(s.frame / fps);
        return (
          <div
            key={s.frame}
            style={{
              position: 'relative',
              backgroundColor: '#0f1318',
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid #2d3646',
            }}
          >
            <ThreeCanvas
              width={624}
              height={344}
              shadows="percentage"
              camera={{fov: spec.fov, near: 0.05, far: 120}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0}}
            >
              <BusCinematic30sScene frameIndex={s.frame} fps={fps} spec={spec} />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                left: 8,
                top: 8,
                padding: '3px 8px',
                borderRadius: 4,
                backgroundColor: 'rgba(15, 20, 28, 0.82)',
                color: '#f1f5f9',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {s.label}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
