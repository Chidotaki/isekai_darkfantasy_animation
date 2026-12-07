/**
 * Phase 19 Combat Motion Library V1 — Showcase, Contact Sheets, Two-Fighter Preview & A/B Comparison
 *
 * Strictly zero PixelFX: uses the locked Rig V2 rigid-cuboid skeleton and thin placeholder blades
 * mounted on `Weapon_R` sockets (`Weapon_L` kept intact). Driven deterministically by `COMBAT_MOTION_REGISTRY`.
 *
 * Exports:
 *   - `Phase19MotionShowcase720p`    : 1280x720, fixed full-body 3/4 camera playing all 12 motions sequentially
 *   - `Phase19ContactSheetPart1`     : 1920x1080 still, Clips #1-#6 peak action frames
 *   - `Phase19ContactSheetPart2`     : 1920x1080 still, Clips #7-#12 peak action frames
 *   - `Phase19DualPreview720p`       : 1280x720, 180f (6.00s) fixed diagnostic two-fighter preview
 *   - `Phase19DualPreview1080p`      : 1920x1080, 180f (6.00s) smooth cinematic tracking two-fighter preview
 *   - `Phase19VsPhase18AB720p`       : 1280x720, 150f (5.00s) Left: Phase 18 vs Right: Phase 19 motion-only A/B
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
  COMBAT_LIBRARY_FPS,
  COMBAT_MOTION_REGISTRY,
  PHASE19_DEMO_META,
  type CombatMotionEntry,
} from './animation/combatMotionRegistry';
import {PHASE18_ACTORS} from './animation/phase18DualMotionMeta';

const SHOWCASE_PAD_FRAMES = 6;
export const PHASE19_SHOWCASE_FRAMES = COMBAT_MOTION_REGISTRY.reduce(
  (sum, entry) => sum + entry.frames + SHOWCASE_PAD_FRAMES,
  0,
);

type CachedGlb = {
  gltf: GLTF | null;
  failed: boolean;
  promise: Promise<GLTF | null>;
};

const glbCache = new Map<string, CachedGlb>();

function getOrLoadGlb(relPath: string): CachedGlb {
  const existing = glbCache.get(relPath);
  if (existing) return existing;
  const entry: CachedGlb = {gltf: null, failed: false, promise: Promise.resolve(null)};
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
  bladeColor = '#62789a',
  guardColor = '#d8a23d',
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

const CombatStudioStage: React.FC<{
  camPos: readonly [number, number, number];
  camTarget: readonly [number, number, number];
  fov?: number;
}> = ({camPos, camTarget, fov = 45}) => {
  const {camera, advance} = useThree();
  const grid = useMemo(() => new GridHelper(18, 18, '#3f4f72', '#222b3e'), []);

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
      <ambientLight intensity={0.74} />
      <directionalLight position={[4.5, 8.5, 6.0]} intensity={1.75} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4.5, 4.0, -5.0]} intensity={0.62} color="#9fb7e8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#181d29" roughness={0.95} />
      </mesh>
      <primitive object={grid} position={[0, 0.002, 0]} />
    </>
  );
};

const GlbCombatActor: React.FC<{
  glbPath: string;
  startPos: readonly [number, number, number];
  startYaw: number;
  frame: number;
  bladeColor?: string;
  guardColor?: string;
}> = ({glbPath, startPos, startYaw, frame, bladeColor = '#62789a', guardColor = '#d8a23d'}) => {
  const {advance} = useThree();
  const entry = getOrLoadGlb(glbPath);
  const [loaded, setLoaded] = useState<GLTF | null>(() => entry.gltf);
  const [failed, setFailed] = useState<boolean>(() => entry.failed);
  const handleRef = useRef<number | null>(null);
  const paintedRef = useRef<boolean>(false);

  if (!paintedRef.current && handleRef.current === null && !entry.failed) {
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
    return {cloned, mixer, weaponRNode, duration: clip?.duration ?? 1};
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
    const t = Math.min(actor.duration, Math.max(0, frame / COMBAT_LIBRARY_FPS));
    actor.mixer.setTime(t);
    actor.cloned.updateMatrixWorld(true);
    advance(performance.now());
    paintedRef.current = true;
    if (handleRef.current !== null) {
      const h = handleRef.current;
      handleRef.current = null;
      requestAnimationFrame(() => continueRender(h));
    }
  }, [actor, failed, frame, advance]);

  if (!actor) return null;

  const t = Math.min(actor.duration, Math.max(0, frame / COMBAT_LIBRARY_FPS));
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

function resolveShowcaseSlice(globalFrame: number): {
  index: number;
  entry: CombatMotionEntry;
  localFrame: number;
  inPad: boolean;
} {
  let cursor = 0;
  for (let i = 0; i < COMBAT_MOTION_REGISTRY.length; i++) {
    const entry = COMBAT_MOTION_REGISTRY[i];
    const sliceLen = entry.frames + SHOWCASE_PAD_FRAMES;
    if (globalFrame < cursor + sliceLen || i === COMBAT_MOTION_REGISTRY.length - 1) {
      const offset = Math.max(0, globalFrame - cursor);
      return {
        index: i,
        entry,
        localFrame: Math.min(entry.frames - 1, offset),
        inPad: offset >= entry.frames,
      };
    }
    cursor += sliceLen;
  }
  const last = COMBAT_MOTION_REGISTRY[COMBAT_MOTION_REGISTRY.length - 1];
  return {index: COMBAT_MOTION_REGISTRY.length - 1, entry: last, localFrame: last.frames - 1, inPad: true};
}

export const Phase19MotionShowcase720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const f = Math.max(0, Math.min(PHASE19_SHOWCASE_FRAMES - 1, frame));
  const {index, entry, localFrame, inPad} = resolveShowcaseSlice(f);
  const startPos: readonly [number, number, number] =
    entry.id === 'combat_dash_forward' ? [-1.15, 0, 0] : entry.id === 'combat_side_step' ? [0, 0, 0.35] : [-0.35, 0, 0];

  return (
    <AbsoluteFill style={{backgroundColor: '#090c14'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 46, near: 0.08, far: 80}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <CombatStudioStage camPos={[0.35, 1.85, 4.95]} camTarget={[0.25, 0.96, 0.0]} fov={46} />
        <GlbCombatActor key={entry.glbPath} glbPath={entry.glbPath} startPos={startPos} startYaw={Math.PI * 0.38} frame={localFrame} />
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
          padding: '8px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(10, 13, 22, 0.86)',
          border: '1px solid rgba(135, 225, 195, 0.42)',
          color: '#d4ffee',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <span>
          CLIP {index + 1}/12 · {entry.id} ({entry.license})
        </span>
        <span style={{color: '#b7c9e5', fontWeight: 600}}>
          dXZ=[{entry.rootDisp[0].toFixed(2)}, {entry.rootDisp[2].toFixed(2)}]m · tipY=[{entry.tipRangeY[0].toFixed(2)}..
          {entry.tipRangeY[1].toFixed(2)}]m
        </span>
        <span style={{color: '#e6eefb'}}>
          f={localFrame}/{entry.frames - 1} {inPad ? '(HOLD)' : ''}
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          padding: '6px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(10, 13, 22, 0.82)',
          border: '1px solid rgba(188, 208, 240, 0.25)',
          color: '#c2d1e8',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: 12,
        }}
      >
        <span>Source: {entry.source}</span>
        <span>Method: {entry.authoringMethod}</span>
      </div>
    </AbsoluteFill>
  );
};

const ContactSheetHalf: React.FC<{title: string; entries: readonly CombatMotionEntry[]; offsetIdx: number}> = ({
  title,
  entries,
  offsetIdx,
}) => {
  const cellW = 612;
  const cellH = 428;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070910',
        padding: '18px 20px',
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
        <div style={{color: '#f0f5ff', fontSize: 16, fontWeight: 700}}>{title}</div>
        <div style={{color: '#9ee8cf', fontSize: 13, fontWeight: 600}}>
          Rig V2 (20 Bones · No PixelFX) · Peak Action Frame Inspection
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, justifyItems: 'center'}}>
        {entries.map((entry, idx) => (
          <div key={entry.id} style={{display: 'flex', flexDirection: 'column', gap: 4}}>
            <div style={{display: 'flex', justifyContent: 'space-between', color: '#cbd8f0', fontSize: 12, fontWeight: 700}}>
              <span>
                #{offsetIdx + idx + 1} · {entry.id}
              </span>
              <span style={{color: '#9ee8cf'}}>
                f={entry.peakPreviewFrame}/{entry.frames - 1} · dZ={entry.rootDisp[2].toFixed(2)}m
              </span>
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
                camera={{fov: 45, near: 0.08, far: 80}}
                gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
              >
                <CombatStudioStage camPos={[0.35, 1.78, 4.15]} camTarget={[0.20, 0.98, 0.0]} fov={45} />
                <GlbCombatActor
                  glbPath={entry.glbPath}
                  startPos={[entry.id === 'combat_dash_forward' ? -0.95 : -0.25, 0, 0]}
                  startYaw={Math.PI * 0.38}
                  frame={entry.peakPreviewFrame}
                />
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
        <span>Clips {offsetIdx + 1}–{offsetIdx + entries.length} · Isolated AnimStudio Workflow + Foot-Plant IK</span>
        <span>30 FPS · Deterministic Combat Motion Library V1</span>
      </div>
    </AbsoluteFill>
  );
};

export const Phase19ContactSheetPart1: React.FC = () => (
  <ContactSheetHalf
    title="PHASE 19 · COMBAT MOTION LIBRARY V1 CONTACT SHEET (PART 1 · CLIPS 1–6)"
    entries={COMBAT_MOTION_REGISTRY.slice(0, 6)}
    offsetIdx={0}
  />
);

export const Phase19ContactSheetPart2: React.FC = () => (
  <ContactSheetHalf
    title="PHASE 19 · COMBAT MOTION LIBRARY V1 CONTACT SHEET (PART 2 · CLIPS 7–12)"
    entries={COMBAT_MOTION_REGISTRY.slice(6, 12)}
    offsetIdx={6}
  />
);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, f: number) => {
  const u = clamp01((f - a) / Math.max(1, b - a));
  return u * u * (3 - 2 * u);
};

function getDemoCinematicCam(frame: number): {
  pos: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
} {
  if (frame < 60) {
    const u = smooth(0, 59, frame);
    return {
      pos: [lerp(-0.35, 0.25, u), lerp(1.58, 1.32, u), lerp(4.85, 3.80, u)],
      target: [lerp(0.0, 0.15, u), 1.00, 0.08],
      fov: lerp(45, 42, u),
    };
  }
  if (frame < 115) {
    const u = smooth(60, 114, frame);
    return {
      pos: [lerp(0.25, -0.70, u), lerp(1.32, 1.48, u), lerp(3.80, 4.10, u)],
      target: [lerp(0.15, 0.05, u), 0.94, lerp(0.08, 0.24, u)],
      fov: 43,
    };
  }
  const u = smooth(115, 179, frame);
  return {
    pos: [lerp(-0.70, 0.35, u), lerp(1.48, 1.35, u), lerp(4.10, 4.55, u)],
    target: [lerp(0.05, 0.10, u), 0.92, lerp(0.24, 0.08, u)],
    fov: lerp(43, 44, u),
  };
}

function getDemoPhaseLabel(frame: number): string {
  if (frame < 40) return '1 · Dash Gap Close & Horizontal Cleave Setup';
  if (frame < 56) return '2 · D1 High Parry Contact + Rebound Step';
  if (frame < 105) return '3 · B Reverse Slash vs A Deep Duck Counter';
  if (frame < 150) return '4 · D2 Forward Thrust vs Low Parry';
  return '5 · Guard Recoil & Smooth Stance Recovery';
}

const Phase19DemoActors: React.FC<{frame: number}> = ({frame}) => (
  <>
    <GlbCombatActor
      glbPath={PHASE19_DEMO_META.fighterA.glbPath}
      startPos={PHASE19_DEMO_META.fighterA.startPos}
      startYaw={PHASE19_DEMO_META.fighterA.startYaw}
      frame={frame}
      bladeColor="#62789a"
      guardColor="#d8a23d"
    />
    <GlbCombatActor
      glbPath={PHASE19_DEMO_META.fighterB.glbPath}
      startPos={PHASE19_DEMO_META.fighterB.startPos}
      startYaw={PHASE19_DEMO_META.fighterB.startYaw}
      frame={frame}
      bladeColor="#7e5b68"
      guardColor="#8cc4b0"
    />
  </>
);

const Phase19DualStageBase: React.FC<{cinematic: boolean}> = ({cinematic}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const f = Math.max(0, Math.min(PHASE19_DEMO_META.frames - 1, frame));
  const cam = cinematic
    ? getDemoCinematicCam(f)
    : {pos: [0.08, 1.88, 5.15] as const, target: [0.08, 0.94, 0.12] as const, fov: 44};

  return (
    <AbsoluteFill style={{backgroundColor: '#090c14'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: cam.fov, near: 0.08, far: 80}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <CombatStudioStage camPos={cam.pos} camTarget={cam.target} fov={cam.fov} />
        <Phase19DemoActors frame={f} />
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
          backgroundColor: 'rgba(10, 13, 22, 0.85)',
          border: '1px solid rgba(135, 225, 195, 0.40)',
          color: '#d4ffee',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <span>
          PHASE 19 LIBRARY PREVIEW ({cinematic ? 'CINEMATIC' : 'FIXED DIAGNOSTIC'} · NO PIXELFX) · {getDemoPhaseLabel(f)}
        </span>
        <span style={{color: '#e6eefb'}}>
          f={f}/{PHASE19_DEMO_META.frames - 1} ({(f / COMBAT_LIBRARY_FPS).toFixed(2)}s)
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const Phase19DualPreview720p: React.FC = () => <Phase19DualStageBase cinematic={false} />;
export const Phase19DualPreview1080p: React.FC = () => <Phase19DualStageBase cinematic={true} />;

export const Phase19VsPhase18AB720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const f = Math.max(0, Math.min(149, frame));
  const halfW = Math.floor(width / 2);

  return (
    <AbsoluteFill style={{backgroundColor: '#05070c', display: 'flex', flexDirection: 'row'}}>
      <div style={{position: 'relative', width: halfW, height, overflow: 'hidden', borderRight: '2px solid #2b354b'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 44, near: 0.08, far: 80}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
        >
          <CombatStudioStage camPos={[0.08, 1.92, 5.20]} camTarget={[0.08, 0.94, 0.12]} fov={44} />
          <GlbCombatActor
            glbPath={PHASE18_ACTORS.fighterA.glbPath}
            startPos={PHASE18_ACTORS.fighterA.startPos}
            startYaw={PHASE18_ACTORS.fighterA.startYaw}
            frame={f}
            bladeColor="#62789a"
            guardColor="#d8a23d"
          />
          <GlbCombatActor
            glbPath={PHASE18_ACTORS.fighterB.glbPath}
            startPos={PHASE18_ACTORS.fighterB.startPos}
            startYaw={PHASE18_ACTORS.fighterB.startYaw}
            frame={f}
            bladeColor="#7e5b68"
            guardColor="#8cc4b0"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            padding: '6px 10px',
            borderRadius: 5,
            backgroundColor: 'rgba(10, 12, 20, 0.86)',
            border: '1px solid rgba(255, 185, 130, 0.45)',
            color: '#ffe2c4',
            fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          PHASE 18 · Initial Dual Test (UAL1/KayKit)
        </div>
      </div>

      <div style={{position: 'relative', width: width - halfW, height, overflow: 'hidden'}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows="percentage"
          camera={{fov: 48, near: 0.08, far: 80}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
        >
          <CombatStudioStage camPos={[0.38, 2.08, 6.25]} camTarget={[0.38, 0.94, 0.12]} fov={48} />
          <Phase19DemoActors frame={f} />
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
          <span>PHASE 19 · Combat Library V1 (High/Low Parry + Duck Counter)</span>
          <span style={{color: '#e6eefb'}}>
            f={f}/149 ({(f / COMBAT_LIBRARY_FPS).toFixed(2)}s)
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
