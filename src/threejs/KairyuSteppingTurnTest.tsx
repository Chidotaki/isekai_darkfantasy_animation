import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DataTexture, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace} from 'three';
import {stopAndTurnV1} from './animation/characterV1Motion';
import {
  computeActualWorldFeet,
  evaluateSteppingTurn90,
} from './animation/steppingTurnV5';
import type {Vec3} from './characterV1';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';

function makeGridTexture(): DataTexture {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const border = x < 2 || y < 2;
      const checker = ((x >> 5) ^ (y >> 5)) & 1;
      const r = border ? 92 : checker ? 72 : 66;
      const g = border ? 102 : checker ? 80 : 74;
      const b = border ? 116 : checker ? 92 : 86;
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

const FixedTurnStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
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
        position={[3.4, 5.6, 4.6]}
        intensity={1.35}
        castShadow
        shadow-bias={-0.0005}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3.2, 3.0, -2.4]} intensity={0.58} color="#bed4ed" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.94} />
      </mesh>
    </>
  );
};

const FIXED_CAM: Vec3 = [1.35, 1.32, 3.75];
const FIXED_LOOK: Vec3 = [0.0, 0.80, 0.08];

/** 1. Clean 2.5s normal-speed 90-degree stepping turn (NO debug markers). */
export const KairyuTurnNormal = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const {pose} = evaluateSteppingTurn90('tachibana-kairyu', frame / fps, [0, 0, 0]);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [FIXED_CAM[0], FIXED_CAM[1], FIXED_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedTurnStage camPos={FIXED_CAM} lookAt={FIXED_LOOK} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 2. Clean 5.0s half-speed (0.5x) review version of the exact same 2.5s stepping turn. */
export const KairyuTurnHalfSpeed = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const {pose} = evaluateSteppingTurn90('tachibana-kairyu', (frame / fps) * 0.5, [0, 0, 0]);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [FIXED_CAM[0], FIXED_CAM[1], FIXED_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedTurnStage camPos={FIXED_CAM} lookAt={FIXED_LOOK} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * 3. Debug diagnostic version showing:
 *    - Actual 3D FK world-space foot positions (green = Right foot, cyan = Left foot)
 *    - Fixed world-space planted-foot anchors (outer rings)
 *    - Root ground movement breadcrumbs (gold dots)
 *    - Live contact state & measured planted-foot drift in mm
 */
export const KairyuTurnDebug = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const evalTurn = evaluateSteppingTurn90('tachibana-kairyu', t, [0, 0, 0]);
  const {pose, contact, phaseLabel, actualFeet, anchorL, anchorR} = evalTurn;

  // Compute root breadcrumbs up to current time
  const trail = useMemo(() => {
    const pts: Vec3[] = [];
    for (let s = 0; s <= 2.5; s += 0.1) {
      pts.push(evaluateSteppingTurn90('tachibana-kairyu', s, [0, 0, 0]).pose.root);
    }
    return pts;
  }, []);

  // Measure actual planted-foot drift against its fixed world anchor (in millimeters)
  const driftMm =
    contact === 'left' || (contact === 'both' && t < 1.14)
      ? Math.hypot(actualFeet.footL[0] - anchorL[0], actualFeet.footL[2] - anchorL[1]) * 1000
      : Math.hypot(actualFeet.footR[0] - anchorR[0], actualFeet.footR[2] - anchorR[1]) * 1000;

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [FIXED_CAM[0], FIXED_CAM[1], FIXED_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedTurnStage camPos={FIXED_CAM} lookAt={FIXED_LOOK} />

        {/* Fixed world-space planted anchors (outer rings) */}
        <mesh position={[anchorL[0], 0.004, anchorL[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.095, 0.12, 24]} />
          <meshBasicMaterial color={t < 1.24 ? '#38d9f5' : '#556474'} />
        </mesh>
        <mesh position={[anchorR[0], 0.004, anchorR[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.095, 0.12, 24]} />
          <meshBasicMaterial color={t >= 1.14 ? '#3be37a' : '#556474'} />
        </mesh>

        {/* Actual 3D FK world-space foot positions (solid discs projected on floor + height stem) */}
        <mesh position={[actualFeet.footL[0], 0.007, actualFeet.footL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.06, 20]} />
          <meshBasicMaterial color="#38d9f5" />
        </mesh>
        <mesh position={[actualFeet.footR[0], 0.007, actualFeet.footR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.06, 20]} />
          <meshBasicMaterial color="#3be37a" />
        </mesh>

        {/* Root ground trajectory breadcrumbs */}
        {trail.map((pt, i) => (
          <mesh key={i} position={[pt[0], 0.006, pt[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.016, 12]} />
            <meshBasicMaterial color="#f5c642" />
          </mesh>
        ))}
        <mesh position={[pose.root[0], 0.008, pose.root[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.04, 16]} />
          <meshBasicMaterial color="#ffda55" />
        </mesh>

        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 24,
          right: 24,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'Consolas, monospace',
          fontSize: 15,
          color: '#e6edf5',
          background: 'rgba(18,23,31,0.82)',
          padding: '8px 14px',
          borderRadius: 6,
        }}
      >
        <span>
          t={t.toFixed(2)}s · {phaseLabel}
        </span>
        <span>
          contact={contact.toUpperCase()} · plantedDrift={driftMm.toFixed(2)}mm · footR_y={actualFeet.footR[1].toFixed(3)}m · footL_y={actualFeet.footL[1].toFixed(3)}m
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** 4. Direct side-by-side comparison: V4 Turn (left) vs. New Authored 7-Pose Stepping Turn (right). */
export const KairyuTurnV4vsV5 = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const v4Pose = stopAndTurnV1('tachibana-kairyu', t, {
    pos: [-0.62, 0, 0],
    startYaw: Math.PI / 2,
    endYaw: 0,
    startTime: 0.1,
    endTime: 2.3,
  });
  const v5Eval = evaluateSteppingTurn90('tachibana-kairyu', t, [0.62, 0, 0]);
  const v4Feet = computeActualWorldFeet('tachibana-kairyu', v4Pose);

  const camPos: Vec3 = [0.0, 1.32, 4.45];
  const lookAt: Vec3 = [0.0, 0.80, 0.08];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedTurnStage camPos={camPos} lookAt={lookAt} />
        {/* V4 actual foot dots for visual comparison */}
        <mesh position={[v4Feet.footR[0], 0.006, v4Feet.footR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshBasicMaterial color="#e86f51" />
        </mesh>
        <mesh position={[v4Feet.footL[0], 0.006, v4Feet.footL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshBasicMaterial color="#f4a261" />
        </mesh>
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={v4Pose} />

        {/* V5 actual foot dots */}
        <mesh position={[v5Eval.actualFeet.footR[0], 0.006, v5Eval.actualFeet.footR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshBasicMaterial color="#3be37a" />
        </mesh>
        <mesh position={[v5Eval.actualFeet.footL[0], 0.006, v5Eval.actualFeet.footL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshBasicMaterial color="#38d9f5" />
        </mesh>
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={v5Eval.pose} />
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          bottom: 26,
          left: 160,
          right: 160,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          textAlign: 'center',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          fontSize: 20,
          fontWeight: 600,
          color: '#e8edf4',
          textShadow: '0 2px 6px rgba(0,0,0,0.8)',
        }}
      >
        <span>V4 TURN (PREVIOUS)</span>
        <span>V5 AUTHORED 7-POSE STEPPING TURN</span>
      </div>
    </AbsoluteFill>
  );
};
