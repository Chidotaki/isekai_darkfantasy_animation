import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  NEUTRAL_FACE_STATE,
  evaluateFaceState,
  type CharacterSpeechCue,
  type FacialCue,
  type ResolvedFaceState,
} from './animation/facialExpressions';
import type {Vec3} from './characterV1';

const PortraitStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
  const {camera} = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld();

  return (
    <>
      <color attach="background" args={['#262c36']} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#e4ecf7', '#353c48', 0.45]} />
      <directionalLight position={[2.2, 3.2, 3.8]} intensity={1.15} />
      <directionalLight position={[-2.2, 2.0, 2.0]} intensity={0.42} color="#c5d5eb" />
    </>
  );
};

type SheetPanel = {
  title: string;
  yuuState: ResolvedFaceState;
  classmateState: ResolvedFaceState;
};

const NINE_PANELS: readonly SheetPanel[] = [
  {
    title: '1. NEUTRAL (Locked V1)',
    yuuState: NEUTRAL_FACE_STATE,
    classmateState: NEUTRAL_FACE_STATE,
  },
  {
    title: '2. BLINK (Closed)',
    yuuState: {preset: 'neutral', gaze: 'center', blink: 'closed', mouth: 'closed'},
    classmateState: {preset: 'neutral', gaze: 'center', blink: 'closed', mouth: 'closed'},
  },
  {
    title: '3. ATTENTIVE (Gaze)',
    yuuState: {preset: 'attentive', gaze: 'right', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'attentive', gaze: 'left', blink: 'open', mouth: 'closed'},
  },
  {
    title: '4. SURPRISED',
    yuuState: {preset: 'surprised', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'surprised', gaze: 'center', blink: 'open', mouth: 'slightly_open'},
  },
  {
    title: '5. SUBTLE SMILE',
    yuuState: {preset: 'subtle_smile', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'subtle_smile', gaze: 'center', blink: 'open', mouth: 'closed'},
  },
  {
    title: '6. CONCERNED',
    yuuState: {preset: 'concerned', gaze: 'right', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'concerned', gaze: 'left', blink: 'open', mouth: 'closed'},
  },
  {
    title: '7. ANNOYED',
    yuuState: {preset: 'annoyed', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'annoyed', gaze: 'center', blink: 'open', mouth: 'closed'},
  },
  {
    title: '8. EYES CLOSED',
    yuuState: {preset: 'eyes_closed', gaze: 'center', blink: 'closed', mouth: 'closed'},
    classmateState: {preset: 'eyes_closed', gaze: 'center', blink: 'closed', mouth: 'closed'},
  },
  {
    title: '9. SPEAKING (Open)',
    yuuState: {preset: 'attentive', gaze: 'right', blink: 'open', mouth: 'slightly_open'},
    classmateState: {preset: 'attentive', gaze: 'left', blink: 'open', mouth: 'open'},
  },
];

/** 1. Nine-Panel Expression Contact Sheet (1920x1080, 3x3 grid, Yuu left / Unnamed Classmate right). */
export const FacialExpressionSheet = () => {
  const camPos: Vec3 = [0, 1.44, 1.82];
  const lookAt: Vec3 = [0, 1.40, 0];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1b2028',
        padding: 16,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(3, 1fr)',
        gap: 12,
      }}
    >
      {NINE_PANELS.map((panel) => (
        <div
          key={panel.title}
          style={{
            position: 'relative',
            borderRadius: 6,
            overflow: 'hidden',
            border: '1px solid #3c4654',
            backgroundColor: '#262c36',
          }}
        >
          <ThreeCanvas
            width={620}
            height={341}
            camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 28, near: 0.1, far: 20}}
          >
            <PortraitStage camPos={camPos} lookAt={lookAt} />
            <MinecraftSkinCharacter
              character="asakura-yuu"
              position={[-0.30, 0, 0]}
              rotationY={0.12}
              faceState={panel.yuuState}
            />
            <MinecraftSkinCharacter
              character="unnamed-classmate"
              position={[0.30, 0, 0]}
              rotationY={-0.12}
              faceState={panel.classmateState}
            />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 10,
              right: 10,
              fontFamily: 'Consolas, monospace',
              fontSize: 13,
              fontWeight: 600,
              color: '#eef3f8',
              background: 'rgba(18,23,31,0.82)',
              padding: '4px 8px',
              borderRadius: 4,
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>{panel.title}</span>
            <span style={{color: '#9db2c9', fontWeight: 400}}>Yuu · Classmate</span>
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** 2. Neutral Before/After Verification Still (1280x720): Locked V1 (no faceState) vs. NEUTRAL_FACE_STATE. */
export const FacialNeutralComparison = () => {
  const {width, height} = useVideoConfig();
  const halfW = Math.floor(width / 2);
  const camPos: Vec3 = [0, 1.44, 1.95];
  const lookAt: Vec3 = [0, 1.40, 0];

  return (
    <AbsoluteFill style={{backgroundColor: '#1b2028', display: 'flex', flexDirection: 'row'}}>
      <div style={{position: 'relative', width: halfW, height, borderRight: '2px solid #445063'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 20}}
        >
          <PortraitStage camPos={camPos} lookAt={lookAt} />
          <MinecraftSkinCharacter character="asakura-yuu" position={[-0.30, 0, 0]} rotationY={0.1} />
          <MinecraftSkinCharacter character="unnamed-classmate" position={[0.30, 0, 0]} rotationY={-0.1} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: 18,
            fontFamily: 'Consolas, monospace',
            fontSize: 15,
            color: '#eef3f8',
            background: 'rgba(18,23,31,0.82)',
            padding: '6px 10px',
            borderRadius: 5,
          }}
        >
          BEFORE · ORIGINAL LOCKED V1 (faceState omitted)
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 20}}
        >
          <PortraitStage camPos={camPos} lookAt={lookAt} />
          <MinecraftSkinCharacter
            character="asakura-yuu"
            position={[-0.30, 0, 0]}
            rotationY={0.1}
            faceState={NEUTRAL_FACE_STATE}
          />
          <MinecraftSkinCharacter
            character="unnamed-classmate"
            position={[0.30, 0, 0]}
            rotationY={-0.1}
            faceState={NEUTRAL_FACE_STATE}
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: 18,
            fontFamily: 'Consolas, monospace',
            fontSize: 15,
            color: '#eef3f8',
            background: 'rgba(18,23,31,0.82)',
            padding: '6px 10px',
            borderRadius: 5,
          }}
        >
          AFTER · EXPRESSION PIPELINE (NEUTRAL_FACE_STATE)
        </div>
      </div>
    </AbsoluteFill>
  );
};

// === 6-SECOND DETERMINISTIC EXPRESSION TIMELINE (180 frames @ 30 FPS) ===
const YUU_DEMO_CUES: readonly FacialCue[] = [
  {fromFrame: 30, toFrame: 120, preset: 'attentive', gaze: 'right'},
  {fromFrame: 120, toFrame: 150, preset: 'concerned', gaze: 'right'},
];

const CLASSMATE_DEMO_CUES: readonly FacialCue[] = [
  {fromFrame: 70, toFrame: 90, preset: 'concerned', gaze: 'left'},
  {fromFrame: 90, toFrame: 125, preset: 'attentive', gaze: 'left'},
  {fromFrame: 125, toFrame: 150, preset: 'subtle_smile', gaze: 'left'},
];

/**
 * Clearly marked deterministic demonstration envelope (NOT real voice recording)
 * plus a narrator guard test cue confirming narrator NEVER moves any character's mouth.
 */
const DEMO_SPEECH_CUES: readonly CharacterSpeechCue[] = [
  {
    actor: 'narrator',
    fromFrame: 0,
    toFrame: 60,
    envelope: Array.from({length: 60}, () => 0.85), // Must NEVER animate Yuu or Classmate!
  },
  {
    actor: 'unnamed-classmate',
    fromFrame: 90,
    toFrame: 120,
    envelope: [
      0.0, 0.18, 0.42, 0.55, 0.28, 0.05, 0.22, 0.60, 0.48, 0.15,
      0.04, 0.35, 0.58, 0.40, 0.12, 0.0, 0.24, 0.52, 0.65, 0.38,
      0.16, 0.05, 0.30, 0.50, 0.32, 0.18, 0.10, 0.04, 0.0, 0.0,
    ],
  },
];

const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/**
 * 3. Six-Second Facial Expression Demo (1920x1080, 30 FPS, 180 frames, silent).
 *    00:00-00:01 Yuu neutral + natural blink
 *    00:01-00:02 Yuu looks toward classmate (attentive)
 *    00:02-00:03 Classmate blinks, then shows mild hesitation
 *    00:03-00:04 Classmate restrained speaking mouth animation (demo cue)
 *    00:04-00:05 Yuu mild concern & subtle reaction
 *    00:05-00:06 Both return naturally to neutral
 */
export const MinecraftFacialExpressionTest = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  // Explicit deterministic blinks timed cleanly to the 6s storyboard beats
  const yuuBase = evaluateFaceState({
    character: 'asakura-yuu',
    frame,
    fps,
    disableAutoBlink: true,
    cues: YUU_DEMO_CUES,
    speechCues: DEMO_SPEECH_CUES,
  });
  const yuuBlink =
    frame === 12 || frame === 15 ? 'half' : frame === 13 || frame === 14 ? 'closed' : 'open';
  const yuuFace: ResolvedFaceState = {...yuuBase, blink: yuuBlink};

  const cmBase = evaluateFaceState({
    character: 'unnamed-classmate',
    frame,
    fps,
    disableAutoBlink: true,
    cues: CLASSMATE_DEMO_CUES,
    speechCues: DEMO_SPEECH_CUES,
  });
  const cmBlink =
    frame === 62 || frame === 65 ? 'half' : frame === 63 || frame === 64 ? 'closed' : 'open';
  const cmFace: ResolvedFaceState = {...cmBase, blink: cmBlink};

  // Minimal restrained head turns so facial changes remain the clear focus
  const yuuLook = smooth((frame - 28) / 14) * (1 - smooth((frame - 148) / 16));
  const cmLook = smooth((frame - 66) / 14) * (1 - smooth((frame - 148) / 16));

  const camPos: Vec3 = [0, 1.44, 1.98];
  const lookAt: Vec3 = [0, 1.38, 0];

  return (
    <AbsoluteFill style={{backgroundColor: '#262c36'}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 28, near: 0.1, far: 20}}
      >
        <PortraitStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter
          character="asakura-yuu"
          position={[-0.36, 0, 0]}
          rotationY={0.14}
          pose={{head: [0.02 * (1 - yuuLook), 0.14 * yuuLook, 0]}}
          faceState={yuuFace}
        />
        <MinecraftSkinCharacter
          character="unnamed-classmate"
          position={[0.36, 0, 0]}
          rotationY={-0.14}
          pose={{head: [0.02 * cmLook, -0.14 * cmLook, 0]}}
          faceState={cmFace}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const BUS_DIST_PANELS: readonly SheetPanel[] = [
  {
    title: 'BUS DISTANCE · NEUTRAL vs SURPRISED',
    yuuState: {preset: 'surprised', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'surprised', gaze: 'center', blink: 'open', mouth: 'closed'},
  },
  {
    title: 'BUS DISTANCE · SUBTLE SMILE',
    yuuState: {preset: 'subtle_smile', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'subtle_smile', gaze: 'center', blink: 'open', mouth: 'closed'},
  },
  {
    title: 'BUS DISTANCE · CONCERNED',
    yuuState: {preset: 'concerned', gaze: 'right', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'concerned', gaze: 'left', blink: 'open', mouth: 'closed'},
  },
  {
    title: 'BUS DISTANCE · ANNOYED',
    yuuState: {preset: 'annoyed', gaze: 'center', blink: 'open', mouth: 'closed'},
    classmateState: {preset: 'annoyed', gaze: 'center', blink: 'open', mouth: 'closed'},
  },
];

/** 4. Bus-Camera Distance Readability Check (1280x720, 2x2 grid at Shot 2 bus distance z=2.52m, fov=40). */
export const FacialBusDistanceCheck = () => {
  const camPos: Vec3 = [0, 1.32, 2.52];
  const lookAt: Vec3 = [0, 1.24, 0];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1b2028',
        padding: 14,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gridTemplateRows: 'repeat(2, 1fr)',
        gap: 12,
      }}
    >
      {BUS_DIST_PANELS.map((panel) => (
        <div
          key={panel.title}
          style={{
            position: 'relative',
            borderRadius: 6,
            overflow: 'hidden',
            border: '1px solid #3c4654',
            backgroundColor: '#262c36',
          }}
        >
          <ThreeCanvas
            width={620}
            height={340}
            camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 40, near: 0.1, far: 20}}
          >
            <PortraitStage camPos={camPos} lookAt={lookAt} />
            <MinecraftSkinCharacter
              character="asakura-yuu"
              position={[-0.45, 0, 0]}
              rotationY={0.18}
              faceState={panel.yuuState}
            />
            <MinecraftSkinCharacter
              character="unnamed-classmate"
              position={[0.45, 0, 0]}
              rotationY={-0.18}
              faceState={panel.classmateState}
            />
          </ThreeCanvas>
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 10,
              right: 10,
              fontFamily: 'Consolas, monospace',
              fontSize: 13,
              fontWeight: 600,
              color: '#eef3f8',
              background: 'rgba(18,23,31,0.82)',
              padding: '4px 8px',
              borderRadius: 4,
            }}
          >
            {panel.title}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
