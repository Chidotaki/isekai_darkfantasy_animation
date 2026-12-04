import {useEffect, useRef, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  AnimationMixer,
  LoopOnce,
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  SRGBColorSpace,
  type AnimationClip,
  type Group,
} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {evaluateSteppingTurn90} from './animation/steppingTurnV5';
import type {Vec3} from './characterV1';

type LoadedGlb = {
  scene: Group;
  clip: AnimationClip;
};

const TurnOnlyGlbCharacter = ({
  timeSec,
  offset = [0, 0, 0],
  tag = 'main',
}: {
  timeSec: number;
  offset?: Vec3;
  tag?: string;
}) => {
  const [loaded, setLoaded] = useState<LoadedGlb | null>(null);
  const [handle] = useState(() => delayRender(`Load Blockbench Turn-Only GLB (${tag})`));
  const mixerRef = useRef<AnimationMixer | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      staticFile('assets/voxel-models/kairyu-turn-only.glb'),
      (gltf) => {
        if (cancelled) return;
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const mat = obj.material;
            if (mat instanceof MeshStandardMaterial && mat.map) {
              mat.map.colorSpace = SRGBColorSpace;
              mat.map.magFilter = NearestFilter;
              mat.map.minFilter = NearestFilter;
              mat.map.generateMipmaps = false;
              mat.map.needsUpdate = true;
            }
          }
        });
        const clip = gltf.animations[0];
        if (clip) {
          const mixer = new AnimationMixer(root);
          const action = mixer.clipAction(clip);
          action.setLoop(LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();
          mixerRef.current = mixer;
          setLoaded({scene: root, clip});
        }
        continueRender(handle);
      },
      undefined,
      (err) => {
        console.error('Failed to load Turn-Only GLB:', err);
        continueRender(handle);
      },
    );
    return () => {
      cancelled = true;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
    };
  }, [handle]);

  if (loaded && mixerRef.current) {
    const clampedT = Math.max(0, Math.min(loaded.clip.duration - 1e-4, timeSec));
    mixerRef.current.setTime(clampedT);
    loaded.scene.updateMatrixWorld(true);
  }

  if (!loaded) return null;
  return (
    <group position={[offset[0], offset[1], offset[2]]}>
      <primitive object={loaded.scene} />
    </group>
  );
};

const TurnStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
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
        position={[3.4, 5.5, 4.2]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={2.5}
        shadow-camera-bottom={-2.5}
      />
      <directionalLight position={[-3.0, 2.5, -2.5]} intensity={0.45} color="#b7c8df" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#3c4452" roughness={0.95} />
      </mesh>
      <gridHelper args={[10, 20, '#606d80', '#4d5768']} position={[0, 0.0005, 0]} />
    </>
  );
};

const DualAngleTurnView = ({timeSec, speedLabel}: {timeSec: number; speedLabel: string}) => {
  const {width, height} = useVideoConfig();
  const halfW = Math.floor(width / 2);

  // Left: Full-character 3/4 view
  const cam34: Vec3 = [1.55, 1.32, 3.05];
  const look34: Vec3 = [-0.02, 0.84, 0.02];

  // Right: Side profile view clearly showing knee angle, upright torso, and floor contact
  const camSide: Vec3 = [3.45, 0.88, 0.02];
  const lookSide: Vec3 = [0.0, 0.84, 0.02];

  return (
    <AbsoluteFill style={{backgroundColor: '#1f252e', display: 'flex', flexDirection: 'row'}}>
      <div style={{position: 'relative', width: halfW, height, borderRight: '2px solid #445063'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows
          camera={{position: [cam34[0], cam34[1], cam34[2]], fov: 32, near: 0.1, far: 30}}
        >
          <TurnStage camPos={cam34} lookAt={look34} />
          <TurnOnlyGlbCharacter timeSec={timeSec} tag="3q" />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 22,
            fontFamily: 'Consolas, monospace',
            fontSize: 16,
            color: '#eef3f8',
            background: 'rgba(18,23,31,0.78)',
            padding: '6px 12px',
            borderRadius: 6,
          }}
        >
          3/4 FULL-BODY VIEW · {speedLabel} · t={timeSec.toFixed(2)}s
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows
          camera={{position: [camSide[0], camSide[1], camSide[2]], fov: 32, near: 0.1, far: 30}}
        >
          <TurnStage camPos={camSide} lookAt={lookSide} />
          <TurnOnlyGlbCharacter timeSec={timeSec} tag="side" />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 22,
            fontFamily: 'Consolas, monospace',
            fontSize: 16,
            color: '#eef3f8',
            background: 'rgba(18,23,31,0.78)',
            padding: '6px 12px',
            borderRadius: 6,
          }}
        >
          SIDE PROFILE VIEW (KNEE &amp; GROUND CONTACT)
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 1. Normal-speed 2.6s Dual-Angle Turn Preview (1920x1080, 30fps, 78 frames). */
export const KairyuBlockbenchTurnNormal = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <DualAngleTurnView timeSec={frame / fps} speedLabel="1.0x" />;
};

/** 2. Half-speed 5.2s Dual-Angle Turn Preview (1280x720, 30fps, 156 frames). */
export const KairyuBlockbenchTurnHalfSpeed = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <DualAngleTurnView timeSec={frame / (fps * 2)} speedLabel="0.5x" />;
};

/** 3. Direct Turn-Only Comparison: V5 Baseline vs. Blockbench Corrected Turn GLB (2.6s, 78 frames). */
export const KairyuBlockbenchTurnVsV5 = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const v5 = evaluateSteppingTurn90('tachibana-kairyu', Math.min(2.5, t), [-0.66, 0, 0.0]);
  const camPos: Vec3 = [0.0, 1.36, 4.45];
  const lookAt: Vec3 = [0.0, 0.80, 0.02];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <TurnStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={v5.pose} />
        <TurnOnlyGlbCharacter timeSec={t} offset={[0.66, 0, 0.0]} tag="vs-v5" />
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
        <span>TURN-ONLY COMPARISON · V5 vs BLOCKBENCH V2 (UPRIGHT CONTROLLED TURN)</span>
        <span style={{color: '#9db0c7', fontSize: 15}}>t={t.toFixed(2)}s</span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: 120,
          right: 120,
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
        <span>V5 BASELINE</span>
        <span>BLOCKBENCH V2 (CONTROLLED UPRIGHT TURN)</span>
      </div>
    </AbsoluteFill>
  );
};
