import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {walkSegmentV1} from './animation/characterV1Motion';
import {getKairyuRetargetedPose} from './animation/quaterniusRetargetData';
import type {Vec3} from './characterV1';

const RetargetStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
  const {camera} = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld();

  return (
    <>
      <color attach="background" args={['#2a303a']} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={['#dce6f5', '#363c46', 0.45]} />
      <directionalLight
        position={[3.6, 5.8, 4.4]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[-3.0, 2.8, -2.5]} intensity={0.45} color="#b7c8df" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#3c4452" roughness={0.95} />
      </mesh>
      <gridHelper args={[12, 24, '#606d80', '#4d5768']} position={[0, 0.0005, 0]} />
    </>
  );
};

/**
 * 1. Standalone 3.0-second Retargeted Motion Test (1920x1080, 30 FPS, 90 frames).
 *    Source: Quaternius Universal Animation Library (CC0) Walk_Loop -> Idle_Loop.
 *    Fixed full-body 3/4 camera, synchronous Character V1 rendering (zero frame-0 pop-in).
 */
export const KairyuRetargetNormal = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {pose} = getKairyuRetargetedPose(frame, 0, 0);

  const camPos: Vec3 = [2.35, 1.55, 3.35];
  const lookAt: Vec3 = [0.0, 0.80, -0.18];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <RetargetStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * 2. Side-by-Side Comparison (1280x720, 30 FPS, 90 frames = 3.0s):
 *    Left:  Previous Procedural Walk (walkSegmentV1, same start/end Z & timing)
 *    Right: Automated Retargeted Quaternius CC0 (Walk_Loop -> Idle_Loop)
 */
export const KairyuRetargetVsProcedural = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const procPose = walkSegmentV1('tachibana-kairyu', t, {
    startPos: [-0.66, 0, -0.95],
    endPos: [-0.66, 0, 0.5266],
    startTime: 0,
    endTime: 2.45,
    yaw: 0,
    steps: 5,
  });

  const {pose: retargetPose, meta} = getKairyuRetargetedPose(frame, 0.66, 0);

  const camPos: Vec3 = [1.85, 1.62, 4.35];
  const lookAt: Vec3 = [0.0, 0.80, -0.15];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <RetargetStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={procPose} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={retargetPose} />
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 36,
          right: 36,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          fontSize: 18,
          fontWeight: 600,
          color: '#e8edf4',
          textShadow: '0 2px 6px rgba(0,0,0,0.75)',
        }}
      >
        <span>PROCEDURAL WALK vs QUATERNIUS CC0 RETARGETED MOTION (3.0s)</span>
        <span style={{color: '#9db0c7', fontSize: 15}}>
          t={t.toFixed(2)}s · {meta.phase}
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: 110,
          right: 110,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          textAlign: 'center',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          fontSize: 19,
          fontWeight: 600,
          color: '#e8edf4',
          textShadow: '0 2px 6px rgba(0,0,0,0.8)',
        }}
      >
        <span>PREVIOUS PROCEDURAL WALK</span>
        <span>QUATERNIUS CC0 RETARGETED (Walk_Loop → Idle_Loop)</span>
      </div>
    </AbsoluteFill>
  );
};
