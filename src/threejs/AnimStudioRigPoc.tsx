/**
 * Phase 17 Optional Proof of Concept: Fixed-Camera Motion-Only Comparison
 *
 * Strictly zero PixelFX: evaluates pure body mechanics at normal 30 FPS playback speed
 * with simple flat unlit placeholder sword geometry and a fixed 3/4 full-body camera.
 *
 * Exports:
 *   - `AnimStudioSwordPoc1080p`       : 1920x1080, 90f @ 30 FPS (3.00s solo AnimStudio PoC)
 *   - `AnimStudioVsDuelV2AB`          : 1280x720, 90f @ 30 FPS (Left: Duel V2 Auto-Keyed vs Right: AnimStudio)
 *   - `AnimStudioPocContactSheet`     : 1920x1080, 1f still (8-frame temporal inspection strip)
 */
import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  ACESFilmicToneMapping,
  AnimationMixer,
  GridHelper,
  LoopOnce,
  NearestFilter,
  Object3D,
  SRGBColorSpace,
  type Group,
} from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {DUEL_V2_FRAMES} from './animation/tengenDuelV2Data';

const POC_GLB_PATH = 'assets/voxel-models/duel-fighter-a-animstudio-poc.glb';

type CachedGlbEntry = {
  gltf: GLTF | null;
  failed: boolean;
  readonly promise: Promise<GLTF | null>;
};

const glbCache = new Map<string, CachedGlbEntry>();

function getOrLoadGlb(relPath: string): CachedGlbEntry {
  const existing = glbCache.get(relPath);
  if (existing) return existing;

  let resolvePromise!: (g: GLTF | null) => void;
  const promise = new Promise<GLTF | null>((resolve) => {
    resolvePromise = resolve;
  });
  const entry: CachedGlbEntry = {gltf: null, failed: false, promise};
  glbCache.set(relPath, entry);

  new GLTFLoader().load(
    staticFile(relPath),
    (gltf) => {
      entry.gltf = gltf;
      resolvePromise(gltf);
    },
    undefined,
    () => {
      entry.failed = true;
      resolvePromise(null);
    },
  );
  return entry;
}

/** Simple neutral flat placeholder sword (zero PixelFX, no glossy metallic hero shader). */
const PlaceholderSword: React.FC<{rot?: readonly [number, number, number]}> = ({rot = [0, 0, 0]}) => (
  <group rotation={[rot[0], rot[1], rot[2]]}>
    <mesh position={[0, 0.015, 0.48]} castShadow>
      <boxGeometry args={[0.026, 0.105, 1.24]} />
      <meshStandardMaterial color="#4b5a73" roughness={0.75} metalness={0.1} />
    </mesh>
    <mesh position={[0, 0.06, 0.10]} castShadow>
      <boxGeometry args={[0.055, 0.13, 0.04]} />
      <meshStandardMaterial color="#c4943a" roughness={0.65} metalness={0.1} />
    </mesh>
  </group>
);

const StudioStage: React.FC<{camPos?: readonly [number, number, number]; camTarget?: readonly [number, number, number]}> = ({
  camPos = [1.85, 1.38, 3.65],
  camTarget = [0.0, 0.92, 0.25],
}) => {
  const {camera, advance} = useThree();
  const grid = useMemo(() => new GridHelper(12, 12, '#3a4663', '#232a3b'), []);

  useEffect(() => {
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(camTarget[0], camTarget[1], camTarget[2]);
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [camera, advance, camPos, camTarget]);

  return (
    <>
      <color attach="background" args={['#0d111a']} />
      <ambientLight intensity={0.68} />
      <directionalLight
        position={[3.5, 6.0, 4.5]}
        intensity={1.75}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3.0, 2.5, -2.5]} intensity={0.65} color="#a9c6ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#181d29" roughness={0.95} />
      </mesh>
      <primitive object={grid} position={[0, 0.002, 0]} />
    </>
  );
};

/** Renders the exported AnimStudio rigid-cuboid SkinnedMesh GLB at exact time `frame / fps`. */
const AnimStudioGlbActor: React.FC<{frame: number; fps?: number}> = ({frame, fps = 30}) => {
  const {advance} = useThree();
  const entry = getOrLoadGlb(POC_GLB_PATH);
  const [loaded, setLoaded] = useState<GLTF | null>(() => entry.gltf);
  const [failed, setFailed] = useState<boolean>(() => entry.failed);
  const handleRef = useRef<number | null>(null);

  if (handleRef.current === null && !entry.failed) {
    handleRef.current = delayRender('Load & pose AnimStudio PoC GLB');
  }

  useEffect(() => {
    return () => {
      if (handleRef.current !== null) {
        continueRender(handleRef.current);
        handleRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (entry.gltf) {
      setLoaded(entry.gltf);
      return;
    }
    if (entry.failed) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    entry.promise.then((g) => {
      if (cancelled) return;
      if (g) {
        setLoaded(g);
      } else {
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [entry]);

  const actor = useMemo(() => {
    if (!loaded) return null;
    const cloned = SkeletonUtils.clone(loaded.scene) as Group;
    let weaponRNode: Object3D | null = null;
    cloned.traverse((obj) => {
      if (obj.name === 'Weapon_R') weaponRNode = obj;
      const m = obj as unknown as {
        isMesh?: boolean;
        castShadow?: boolean;
        receiveShadow?: boolean;
        frustumCulled?: boolean;
        material?: {map?: {magFilter: number; minFilter: number; colorSpace: string; needsUpdate: boolean}};
      };
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        if (m.material?.map) {
          m.material.map.magFilter = NearestFilter;
          m.material.map.minFilter = NearestFilter;
          m.material.map.colorSpace = SRGBColorSpace;
          m.material.map.needsUpdate = true;
        }
      }
    });
    const mixer = new AnimationMixer(cloned);
    const clip = loaded.animations[0];
    if (clip) {
      const action = mixer.clipAction(clip);
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }
    return {cloned, mixer, weaponRNode, duration: clip?.duration ?? 3};
  }, [loaded]);

  useEffect(() => {
    if (failed) {
      if (handleRef.current !== null) {
        const h = handleRef.current;
        handleRef.current = null;
        continueRender(h);
      }
      return;
    }
    if (!actor) return;
    actor.mixer.setTime(Math.min(actor.duration, Math.max(0, frame / fps)));
    actor.cloned.updateMatrixWorld(true);
    advance(performance.now());
    if (handleRef.current !== null) {
      const h = handleRef.current;
      handleRef.current = null;
      requestAnimationFrame(() => continueRender(h));
    }
  }, [actor, failed, frame, fps, advance]);

  if (!actor) return null;

  const t = Math.min(actor.duration, Math.max(0, frame / fps));
  actor.mixer.setTime(t);
  actor.cloned.updateMatrixWorld(true);

  return (
    <>
      <primitive object={actor.cloned} />
      {actor.weaponRNode &&
        createPortal(<PlaceholderSword rot={[0.05, 0, 0]} />, actor.weaponRNode)}
    </>
  );
};

/** Renders Tengen Duel V2 Fighter A (solo opening dash & attack slice frames 18..107) centered for direct comparison. */
const DuelV2SoloActor: React.FC<{frame: number}> = ({frame}) => {
  const srcIdx = Math.min(DUEL_V2_FRAMES.length - 1, 18 + Math.max(0, frame));
  const cur = DUEL_V2_FRAMES[srcIdx];
  const baseX = DUEL_V2_FRAMES[18].fighterA.root[0];
  // Recenter Fighter A to start at [0, 0, -0.3] and rotate yaw from +X toward +Z so facing matches AnimStudio (+Z)
  const centeredPose = {
    ...cur.fighterA,
    root: [
      cur.fighterA.root[2],
      cur.fighterA.root[1],
      (cur.fighterA.root[0] - baseX) - 0.35,
    ] as const,
    yaw: cur.fighterA.yaw - Math.PI / 2,
  };

  return (
    <MinecraftSkinCharacter
      character="duel-fighter-a"
      pose={centeredPose}
      faceState={cur.faceA}
      rightHandSlot={<PlaceholderSword />}
      leftHandSlot={<PlaceholderSword />}
    />
  );
};

export const AnimStudioSwordPoc1080p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: '#0d111a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 42, near: 0.08, far: 80}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
      >
        <StudioStage camPos={[2.15, 1.38, 3.55]} camTarget={[0, 0.92, 0.25]} />
        <AnimStudioGlbActor frame={frame} fps={fps} />
      </ThreeCanvas>
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 20,
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(10, 14, 24, 0.85)',
          border: '1px solid rgba(160, 210, 255, 0.35)',
          color: '#e6f0ff',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        ANIMSTUDIO RETARGET + FOOT-PLANT IK · Rigid-Cuboid Skinned GLB · f={frame}/89 ({(frame / fps).toFixed(2)}s)
      </div>
    </AbsoluteFill>
  );
};

export const AnimStudioVsDuelV2AB: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const halfW = Math.floor(width / 2);

  return (
    <AbsoluteFill style={{backgroundColor: '#0d111a', display: 'flex', flexDirection: 'row'}}>
      <div style={{position: 'relative', width: halfW, height, overflow: 'hidden', borderRight: '2px solid #2b354b'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 44, near: 0.08, far: 80}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
        >
          <StudioStage camPos={[2.25, 1.38, 3.65]} camTarget={[0, 0.92, 0.25]} />
          <DuelV2SoloActor frame={frame} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.86)',
            border: '1px solid rgba(255, 175, 140, 0.45)',
            color: '#ffdbcc',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          TENGEN DUEL V2 · Procedural / Auto-Keyed (No VFX)
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height, overflow: 'hidden'}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 44, near: 0.08, far: 80}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
        >
          <StudioStage camPos={[2.25, 1.38, 3.65]} camTarget={[0, 0.92, 0.25]} />
          <AnimStudioGlbActor frame={frame} fps={fps} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.86)',
            border: '1px solid rgba(135, 225, 195, 0.45)',
            color: '#ccffed',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <span>ANIMSTUDIO PoC · Authored Mocap + Foot-Plant IK</span>
          <span style={{color: '#e6eefb'}}>f={frame}/89 ({(frame / fps).toFixed(2)}s)</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const AnimStudioPocContactSheet: React.FC = () => {
  const frames = [5, 18, 28, 36, 44, 52, 64, 82] as const;
  const cellW = 456;
  const cellH = 264;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070910',
        padding: '18px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 22, 34, 0.92)',
          border: '1px solid rgba(188, 208, 240, 0.35)',
        }}
      >
        <div style={{color: '#f0f5ff', fontSize: 16, fontWeight: 700}}>
          PHASE 17 · ANIMSTUDIO RIGID-SKINNED MINECRAFT SWORD ATTACK POC (NO VFX)
        </div>
        <div style={{color: '#9ee8cf', fontSize: 14, fontWeight: 600}}>
          Quaternius CC0 Sword_Attack_RM · 18/18 Bones Mapped · footSlide = 0.0011m
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, justifyItems: 'center'}}>
        {frames.map((f) => (
          <div key={f} style={{display: 'flex', flexDirection: 'column', gap: 4}}>
            <div style={{color: '#cbd8f0', fontSize: 12, fontWeight: 700}}>
              f={f} ({(f / 30).toFixed(2)}s)
            </div>
            <div
              style={{
                width: cellW,
                height: cellH,
                borderRadius: 5,
                overflow: 'hidden',
                border: '1px solid rgba(188, 208, 240, 0.3)',
              }}
            >
              <ThreeCanvas
                width={cellW}
                height={cellH}
                shadows="percentage"
                camera={{fov: 44, near: 0.08, far: 80}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05}}
              >
                <StudioStage camPos={[2.15, 1.38, 3.55]} camTarget={[0, 0.92, 0.25]} />
                <AnimStudioGlbActor frame={f} fps={30} />
              </ThreeCanvas>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '6px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 22, 34, 0.88)',
          border: '1px solid rgba(188, 208, 240, 0.25)',
          color: '#b6c4dc',
          fontSize: 12,
        }}
      >
        <span>20-Bone Rigid SkinnedMesh · Concealed Elbows & Knees · Weapon_R Socket</span>
        <span>headLevel = 0.75 · plantFeet = true · sink = 0.000m</span>
      </div>
    </AbsoluteFill>
  );
};
