/**
 * Phase 18 Dual-Fighter Cinematic Motion Test (5.0s, 150 frames @ 30 FPS, No PixelFX)
 *
 * Uses the upgraded rigid-cuboid v2 20-bone SkinnedMesh GLBs exported from isolated AnimStudio
 * (CC0 Quaternius UAL1/UAL2 + KayKit Combat/Move clips + AnimStudio foot-plant IK +
 *  dual-actor synchronized parry IK). Strictly zero PixelFX; crisp thin placeholder blades.
 *
 * Exports:
 *   - `Phase18DualMotionFixed720p`      : 1280x720, 150f, fixed diagnostic 3/4 side camera
 *   - `Phase18DualMotionCinematic720p`  : 1280x720, 150f, smooth multi-beat camera tracking
 *   - `Phase18VsDuelV2AB720p`           : 1280x720, 150f, side-by-side Duel V2 (No VFX) vs Phase 18
 *   - `Phase18DualMotionContactSheet`   : 1920x1080, 1f still (8 beats + close-up elbow flex check)
 *   - `Phase18DualMotionFixed1080p`     : 1920x1080, 150f (render only after 720p passes visual QA)
 *   - `Phase18DualMotionCinematic1080p` : 1920x1080, 150f (render only after 720p passes visual QA)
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
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  type Group,
} from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  PHASE18_ACTORS,
  PHASE18_BEATS,
  PHASE18_CONTACTS,
  PHASE18_FPS,
  PHASE18_FRAMES,
} from './animation/phase18DualMotionMeta';
import {TengenStyleDuelV2Scene} from './TengenStyleDuelV2';

type CachedGlb = {
  gltf: GLTF | null;
  failed: boolean;
  promise: Promise<GLTF | null>;
};

const glbCache = new Map<string, CachedGlb>();

function getOrLoadGlb(relPath: string): CachedGlb {
  const existing = glbCache.get(relPath);
  if (existing) return existing;
  const entry: CachedGlb = {
    gltf: null,
    failed: false,
    promise: Promise.resolve(null),
  };
  glbCache.set(relPath, entry);

  const loader = new GLTFLoader();
  entry.promise = new Promise<GLTF | null>((resolve) => {
    loader.load(
      staticFile(relPath),
      (gltf) => {
        entry.gltf = gltf;
        resolve(gltf);
      },
      undefined,
      () => {
        entry.failed = true;
        resolve(null);
      },
    );
  });
  return entry;
}

const PlaceholderSword: React.FC<{bladeColor?: string; guardColor?: string}> = ({
  bladeColor = '#5b6c88',
  guardColor = '#d29d38',
}) => (
  <group>
    <mesh position={[0, 0.015, 0.56]} castShadow>
      <boxGeometry args={[0.024, 0.09, 1.12]} />
      <meshStandardMaterial color={bladeColor} roughness={0.72} metalness={0.12} />
    </mesh>
    <mesh position={[0, 0.015, 0.04]} castShadow>
      <boxGeometry args={[0.055, 0.145, 0.042]} />
      <meshStandardMaterial color={guardColor} roughness={0.62} metalness={0.12} />
    </mesh>
  </group>
);

const DualStudioStage: React.FC<{
  camPos: readonly [number, number, number];
  camTarget: readonly [number, number, number];
  fov?: number;
}> = ({camPos, camTarget, fov = 44}) => {
  const {camera, advance} = useThree();
  const grid = useMemo(() => new GridHelper(16, 16, '#3e4d6d', '#222a3d'), []);

  useEffect(() => {
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(new Vector3(camTarget[0], camTarget[1], camTarget[2]));
    camera.updateMatrixWorld();
    advance(performance.now());
  }, [camera, advance, camPos, camTarget, fov]);

  return (
    <>
      <color attach="background" args={['#0d111a']} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[4.5, 8.5, 6.0]} intensity={1.75} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4.5, 4.0, -5.0]} intensity={0.62} color="#9fb7e8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#181d29" roughness={0.95} />
      </mesh>
      <primitive object={grid} position={[0, 0.002, 0]} />
    </>
  );
};

const Phase18GlbActor: React.FC<{
  glbPath: string;
  startPos: readonly [number, number, number];
  startYaw: number;
  frame: number;
  bladeColor: string;
  guardColor: string;
}> = ({glbPath, startPos, startYaw, frame, bladeColor, guardColor}) => {
  const {advance} = useThree();
  const entry = getOrLoadGlb(glbPath);
  const [loaded, setLoaded] = useState<GLTF | null>(() => entry.gltf);
  const [failed, setFailed] = useState<boolean>(() => entry.failed);
  const handleRef = useRef<number | null>(null);

  if (handleRef.current === null && !entry.failed) {
    handleRef.current = delayRender(`Load & pose ${glbPath}`);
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
      if (g) setLoaded(g);
      else setFailed(true);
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
    return {cloned, mixer, weaponRNode, duration: clip?.duration ?? 5};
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
    const t = Math.min(actor.duration, Math.max(0, frame / PHASE18_FPS));
    actor.mixer.setTime(t);
    actor.cloned.updateMatrixWorld(true);
    advance(performance.now());
    if (handleRef.current !== null) {
      const h = handleRef.current;
      handleRef.current = null;
      requestAnimationFrame(() => continueRender(h));
    }
  }, [actor, failed, frame, advance]);

  if (!actor) return null;

  const t = Math.min(actor.duration, Math.max(0, frame / PHASE18_FPS));
  actor.mixer.setTime(t);
  actor.cloned.updateMatrixWorld(true);

  return (
    <group position={[startPos[0], startPos[1], startPos[2]]} rotation={[0, startYaw, 0]}>
      <primitive object={actor.cloned} />
      {actor.weaponRNode &&
        createPortal(<PlaceholderSword bladeColor={bladeColor} guardColor={guardColor} />, actor.weaponRNode)}
    </group>
  );
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, f: number) => {
  const u = clamp01((f - a) / Math.max(1, b - a));
  return u * u * (3 - 2 * u);
};

function getCinematicCamera(frame: number): {
  pos: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
} {
  // Smooth continuous tracking across all 6 combat beats without camera shake
  if (frame < 50) {
    const u = smooth(0, 49, frame);
    return {
      pos: [lerp(-0.45, 0.25, u), lerp(1.52, 1.24, u), lerp(4.75, 3.65, u)],
      target: [lerp(0.0, 0.15, u), 0.96, 0.10],
      fov: lerp(45, 42, u),
    };
  }
  if (frame < 95) {
    const u = smooth(50, 94, frame);
    return {
      pos: [lerp(0.25, -0.85, u), lerp(1.24, 1.44, u), lerp(3.65, 4.15, u)],
      target: [lerp(0.15, 0.05, u), 0.96, lerp(0.10, 0.28, u)],
      fov: 43,
    };
  }
  const u = smooth(95, 149, frame);
  return {
    pos: [lerp(-0.85, 0.30, u), lerp(1.44, 1.38, u), lerp(4.15, 4.55, u)],
    target: [lerp(0.05, 0.12, u), 0.96, lerp(0.28, 0.10, u)],
    fov: lerp(43, 44, u),
  };
}

function getActiveBeatLabel(frame: number): string {
  for (const b of PHASE18_BEATS) {
    if (frame >= b.startFrame && frame <= b.endFrame) return b.label;
  }
  return PHASE18_BEATS[PHASE18_BEATS.length - 1].label;
}

const DualFightersWorld: React.FC<{frame: number}> = ({frame}) => (
  <>
    <Phase18GlbActor
      glbPath={PHASE18_ACTORS.fighterA.glbPath}
      startPos={PHASE18_ACTORS.fighterA.startPos}
      startYaw={PHASE18_ACTORS.fighterA.startYaw}
      frame={frame}
      bladeColor="#62789a"
      guardColor="#d8a23d"
    />
    <Phase18GlbActor
      glbPath={PHASE18_ACTORS.fighterB.glbPath}
      startPos={PHASE18_ACTORS.fighterB.startPos}
      startYaw={PHASE18_ACTORS.fighterB.startYaw}
      frame={frame}
      bladeColor="#7e5b68"
      guardColor="#8cc4b0"
    />
  </>
);

const DualMotionStageBase: React.FC<{cinematic: boolean}> = ({cinematic}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const f = Math.max(0, Math.min(PHASE18_FRAMES - 1, frame));
  const cam = cinematic
    ? getCinematicCamera(f)
    : {pos: [0.08, 1.88, 5.10] as const, target: [0.08, 0.95, 0.12] as const, fov: 44};

  return (
    <AbsoluteFill style={{backgroundColor: '#090c14'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: cam.fov, near: 0.08, far: 80}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <DualStudioStage camPos={cam.pos} camTarget={cam.target} fov={cam.fov} />
        <DualFightersWorld frame={f} />
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '7px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(10, 13, 22, 0.84)',
          border: '1px solid rgba(135, 225, 195, 0.38)',
          color: '#d4ffee',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <span>
          PHASE 18 ({cinematic ? 'CINEMATIC TRACKING' : 'FIXED DIAGNOSTIC'} · NO PIXELFX) · {getActiveBeatLabel(f)}
        </span>
        <span style={{color: '#e6eefb'}}>
          f={f}/{PHASE18_FRAMES - 1} ({(f / PHASE18_FPS).toFixed(2)}s)
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const Phase18DualMotionFixed720p: React.FC = () => <DualMotionStageBase cinematic={false} />;
export const Phase18DualMotionFixed1080p: React.FC = () => <DualMotionStageBase cinematic={false} />;
export const Phase18DualMotionCinematic720p: React.FC = () => <DualMotionStageBase cinematic={true} />;
export const Phase18DualMotionCinematic1080p: React.FC = () => <DualMotionStageBase cinematic={true} />;

export const Phase18VsDuelV2AB720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const f = Math.max(0, Math.min(PHASE18_FRAMES - 1, frame));
  const halfW = Math.floor(width / 2);

  return (
    <AbsoluteFill style={{backgroundColor: '#05070c', display: 'flex', flexDirection: 'row'}}>
      <div style={{position: 'relative', width: halfW, height, overflow: 'hidden', borderRight: '2px solid #2b354b'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 44, near: 0.08, far: 120}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
        >
          <TengenStyleDuelV2Scene frameIndex={f} weaponMode="placeholder" vfxStage="none" fixedDiagnostic={true} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.86)',
            border: '1px solid rgba(255, 165, 140, 0.45)',
            color: '#ffd5c4',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          DUEL V2 · Procedural Curves (No VFX)
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height, overflow: 'hidden'}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 44, near: 0.08, far: 80}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
        >
          <DualStudioStage camPos={[0.08, 1.95, 5.25]} camTarget={[0.08, 0.95, 0.12]} fov={44} />
          <DualFightersWorld frame={f} />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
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
          <span>PHASE 18 · Authored Mocap + Foot-Plant IK + Parry IK</span>
          <span style={{color: '#e6eefb'}}>
            f={f}/149 ({(f / PHASE18_FPS).toFixed(2)}s)
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Phase18DualMotionContactSheet: React.FC = () => {
  const panels = [
    {f: 12, label: 'f=12 (0.40s) · A Rush Surge'},
    {f: 28, label: 'f=28 (0.93s) · B Sidestep + Coiled Lunge'},
    {f: 36, label: 'f=36 (1.20s) · Contact #1 Parry'},
    {f: 48, label: 'f=48 (1.60s) · Mutual Recoil'},
    {f: 69, label: 'f=69 (2.30s) · B Counter / A Evade'},
    {f: 92, label: 'f=92 (3.07s) · A Footing Shift & Windup'},
    {f: 108, label: 'f=108 (3.60s) · Contact #2 Guard Parry'},
    {f: 144, label: 'f=144 (4.80s) · Dual Guard Recovery'},
  ] as const;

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
          PHASE 18 · DUAL-FIGHTER MOTION-ONLY CHOREOGRAPHY (NO PIXELFX)
        </div>
        <div style={{color: '#9ee8cf', fontSize: 14, fontWeight: 600}}>
          P1={PHASE18_CONTACTS[0].bladeDist.toFixed(4)}m · P2={PHASE18_CONTACTS[1].bladeDist.toFixed(4)}m · slide A=
          {PHASE18_ACTORS.fighterA.animStudioFootReport.maxSlide.toFixed(4)}m / B=
          {PHASE18_ACTORS.fighterB.animStudioFootReport.maxSlide.toFixed(4)}m
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, justifyItems: 'center'}}>
        {panels.map((p) => (
          <div key={p.f} style={{display: 'flex', flexDirection: 'column', gap: 4}}>
            <div style={{color: '#cbd8f0', fontSize: 12, fontWeight: 700}}>{p.label}</div>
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
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
              >
                <DualStudioStage camPos={[0.08, 1.88, 5.10]} camTarget={[0.08, 0.95, 0.12]} fov={44} />
                <DualFightersWorld frame={p.f} />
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
        <span>Rigid-Cuboid V2 Skeleton (20 Bones · Clip-Free Elbows & Knees · Weapon_R Sockets)</span>
        <span>UAL1 + UAL2 + KayKit CC0 · 5.00s (150f @ 30 FPS)</span>
      </div>
    </AbsoluteFill>
  );
};
