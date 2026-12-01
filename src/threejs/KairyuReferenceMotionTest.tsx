import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DataTexture, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace} from 'three';
import {
  evaluateKairyuReferenceMotion,
  KAIRYU_REFERENCE_STORYBOARD,
} from './animation/kairyuReferenceMotion';
import {evaluateSteppingTurn90} from './animation/steppingTurnV5';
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
  tex.repeat.set(16, 12);
  tex.needsUpdate = true;
  return tex;
}

const FixedRefStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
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
        position={[3.8, 6.0, 4.8]}
        intensity={1.35}
        castShadow
        shadow-bias={-0.0005}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.0}
        shadow-camera-bottom={-2.5}
      />
      <directionalLight position={[-3.4, 3.0, -2.6]} intensity={0.58} color="#bed4ed" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.94} />
      </mesh>
    </>
  );
};

// Fixed 3/4 diagnostic camera framing the entire L-shaped 6s walk + 90-deg turn path
const REF_CAM: Vec3 = [1.85, 1.80, 4.55];
const REF_LOOK: Vec3 = [-0.20, 0.72, 0.20];

/**
 * 1. Primary 6.0-second Reference-Driven Motion Test (1920x1080, 30 FPS, 180 frames, silent).
 *    One continuous fixed 3/4 shot, zero debug markers, full body & path always in frame.
 */
export const KairyuReferenceMotionTest = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const {pose} = evaluateKairyuReferenceMotion(frame / fps);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [REF_CAM[0], REF_CAM[1], REF_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedRefStage camPos={REF_CAM} lookAt={REF_LOOK} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 2. Half-speed (0.5x) review version (12.0s = 360 frames @ 30 FPS, 1280x720, no debug markers). */
export const KairyuReferenceMotionHalfSpeed = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const {pose} = evaluateKairyuReferenceMotion((frame / fps) * 0.5);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [REF_CAM[0], REF_CAM[1], REF_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedRefStage camPos={REF_CAM} lookAt={REF_LOOK} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * 3. Debug diagnostic pass (6.0s = 180 frames):
 *    Shows planted-foot anchors (rings), actual 3D FK foot positions (solid discs),
 *    root trajectory breadcrumbs (gold), support phase, and live measured drift in mm.
 */
export const KairyuReferenceMotionDebug = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const ev = evaluateKairyuReferenceMotion(t);

  const rootTrail = useMemo(() => {
    const pts: Vec3[] = [];
    for (let s = 0; s <= 6.0; s += 0.15) {
      pts.push(evaluateKairyuReferenceMotion(s).pose.root);
    }
    return pts;
  }, []);

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [REF_CAM[0], REF_CAM[1], REF_CAM[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedRefStage camPos={REF_CAM} lookAt={REF_LOOK} />

        {/* Root ground trajectory */}
        {rootTrail.map((pt, i) => (
          <mesh key={i} position={[pt[0], 0.004, pt[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.018, 12]} />
            <meshBasicMaterial color="#e6b84c" />
          </mesh>
        ))}

        {/* Planted foot target anchor rings */}
        <mesh position={[ev.targetFootR[0], 0.005, ev.targetFootR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.085, 0.115, 20]} />
          <meshBasicMaterial color={ev.plantedR ? '#3be37a' : '#566473'} />
        </mesh>
        <mesh position={[ev.targetFootL[0], 0.005, ev.targetFootL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.085, 0.115, 20]} />
          <meshBasicMaterial color={ev.plantedL ? '#38d9f5' : '#566473'} />
        </mesh>

        {/* Actual 3D FK world-space foot positions */}
        <mesh position={[ev.actualFeet.footR[0], 0.007, ev.actualFeet.footR[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 18]} />
          <meshBasicMaterial color="#3be37a" />
        </mesh>
        <mesh position={[ev.actualFeet.footL[0], 0.007, ev.actualFeet.footL[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 18]} />
          <meshBasicMaterial color="#38d9f5" />
        </mesh>

        <MinecraftSkinCharacter character="tachibana-kairyu" pose={ev.pose} />
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 18,
          left: 22,
          right: 22,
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
          t={t.toFixed(2)}s · {ev.phase} · {ev.label}
        </span>
        <span>
          support={ev.support.toUpperCase()} · driftR={ev.driftRMm.toFixed(2)}mm · driftL={ev.driftLMm.toFixed(2)}mm
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** 4. Key-pose storyboard contact sheet (8 representative poses rendered in 1920x1080). */
const CONTACT_IDS = ['P01', 'P03', 'P05', 'P07', 'P08', 'P09', 'P10', 'P13'] as const;

export const KairyuReferenceContactSheet = () => {
  const samples = useMemo(
    () =>
      CONTACT_IDS.map((id) => {
        const key = KAIRYU_REFERENCE_STORYBOARD.find((k) => k.id === id)!;
        const ev = evaluateKairyuReferenceMotion(key.time);
        return {key, ev};
      }),
    [],
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1f252e',
        padding: 24,
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gridTemplateRows: 'repeat(2, 1fr)',
        gap: 16,
      }}
    >
      {samples.map(({key, ev}) => {
        const rx = ev.pose.root[0];
        const rz = ev.pose.root[2];
        const camPos: Vec3 = [rx + 1.48, 1.42, rz + 3.55];
        const lookAt: Vec3 = [rx, 0.88, rz];
        return (
          <div
            key={key.id}
            style={{
              position: 'relative',
              borderRadius: 8,
              overflow: 'hidden',
              border: '1px solid #3c4654',
              backgroundColor: '#2a303a',
            }}
          >
            <ThreeCanvas
              width={456}
              height={506}
              shadows
              camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 32, near: 0.1, far: 30}}
            >
              <FixedRefStage camPos={camPos} lookAt={lookAt} />
              <MinecraftSkinCharacter character="tachibana-kairyu" pose={ev.pose} />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: 10,
                right: 10,
                fontFamily: 'Consolas, monospace',
                fontSize: 13,
                color: '#eef3f8',
                background: 'rgba(18,23,31,0.82)',
                padding: '5px 8px',
                borderRadius: 4,
              }}
            >
              <strong>
                {key.id} ({key.time.toFixed(2)}s)
              </strong>{' '}
              · {key.phase}
              <div style={{fontSize: 11, color: '#9eb2c7', marginTop: 2}}>{key.label}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * 5. Side-by-side comparison aligned by TURNING PHASE (2.5s = 75 frames):
 *    Left: V5 Stepping Turn (0.00s -> 2.50s)
 *    Right: Reference-Driven 2-Bone IK Turn (2.25s -> 4.75s, translated to display origin)
 */
export const KairyuReferenceVsV5 = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  // Left: V5 baseline turn
  const v5 = evaluateSteppingTurn90('tachibana-kairyu', t, [-0.68, 0, 0.0]);

  // Right: Reference-driven turn phase aligned (2.25s -> 4.75s) and centered at x = +0.68
  const ref = evaluateKairyuReferenceMotion(2.25 + t);
  const refStart = evaluateKairyuReferenceMotion(2.25).pose.root;
  const shiftedRefPose = {
    ...ref.pose,
    root: [
      ref.pose.root[0] - refStart[0] + 0.68,
      ref.pose.root[1],
      ref.pose.root[2] - refStart[2],
    ] as Vec3,
  };

  const camPos: Vec3 = [0.0, 1.38, 4.75];
  const lookAt: Vec3 = [0.0, 0.78, 0.25];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedRefStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={v5.pose} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={shiftedRefPose} />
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
        <span>ALIGNED TURNING PHASE COMPARISON (2.5s)</span>
        <span style={{color: '#9db0c7', fontSize: 15}}>
          V5 t={t.toFixed(2)}s · REF t={(2.25 + t).toFixed(2)}s
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: 140,
          right: 140,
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
        <span>V5 BASELINE (SINGLE-FOOT FK TURN)</span>
        <span>REFERENCE-DRIVEN (DUAL-FOOT IK TURN → WALK)</span>
      </div>
    </AbsoluteFill>
  );
};
