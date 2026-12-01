import {useEffect, useMemo, useRef, useState} from 'react';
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

/**
 * Loads the exported Blockbench -> glTF 2.0 binary (.glb) via Three.js GLTFLoader,
 * pauses Remotion rendering until geometry + embedded PNG texture + AnimationClip are ready,
 * and evaluates the clip deterministically at `timeSec` via THREE.AnimationMixer.
 */
const BlockbenchGlbCharacter = ({
  timeSec,
  offset = [0, 0, 0],
}: {
  timeSec: number;
  offset?: Vec3;
}) => {
  const [loaded, setLoaded] = useState<LoadedGlb | null>(null);
  const [handle] = useState(() => delayRender('Load Blockbench Kairyu GLB'));
  const mixerRef = useRef<AnimationMixer | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      staticFile('assets/voxel-models/kairyu-walk-turn.glb'),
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
        console.error('Failed to load Blockbench GLB:', err);
        continueRender(handle);
      },
    );
    return () => {
      cancelled = true;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
    };
  }, [handle]);

  // Deterministic frame-accurate AnimationMixer evaluation (zero procedural animation)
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

const FixedBlockbenchStage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
  const {camera} = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld();

  return (
    <>
      <color attach="background" args={['#2a303a']} />
      <ambientLight intensity={0.78} />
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
 * 1. Primary 5.6-second Blockbench GLB Preview (1920x1080, 30fps, 168 frames).
 *    Fixed full-body 3/4 camera playing back the exported GLB AnimationClip.
 */
export const KairyuBlockbenchPreview = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const camPos: Vec3 = [2.15, 2.05, 4.25];
  const lookAt: Vec3 = [-0.32, 0.78, 0.12];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedBlockbenchStage camPos={camPos} lookAt={lookAt} />
        <BlockbenchGlbCharacter timeSec={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * 2. Side-by-side comparison aligned by turning phase (2.5s = 75 frames):
 *    Left:  V5 Baseline (procedural single-foot FK turn, 0.00s -> 2.50s)
 *    Right: Blockbench GLB Export (authored timeline clip, 2.70s -> 5.20s)
 */
export const KairyuBlockbenchVsV5 = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const v5 = evaluateSteppingTurn90('tachibana-kairyu', t, [-0.68, 0, 0.0]);
  const bbTime = 2.7 + t;

  // Align Blockbench root position at t=2.70s (~[0.03, 0, -0.28]) to right comparison slot x=+0.68, z=0
  const bbOffset: Vec3 = useMemo(() => [0.65, 0, 0.28], []);
  const camPos: Vec3 = [0.0, 1.45, 4.95];
  const lookAt: Vec3 = [0.0, 0.78, 0.25];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <FixedBlockbenchStage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={v5.pose} />
        <BlockbenchGlbCharacter timeSec={bbTime} offset={bbOffset} />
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
        <span>BLOCKBENCH GLB vs V5 BASELINE (ALIGNED TURN · 2.5s)</span>
        <span style={{color: '#9db0c7', fontSize: 15}}>
          V5 t={t.toFixed(2)}s · BB-GLB t={bbTime.toFixed(2)}s
        </span>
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
        <span>V5 BASELINE (PROCEDURAL FK TURN)</span>
        <span>BLOCKBENCH .BBMODEL → GLB (ANIMATIONMIXER)</span>
      </div>
    </AbsoluteFill>
  );
};
