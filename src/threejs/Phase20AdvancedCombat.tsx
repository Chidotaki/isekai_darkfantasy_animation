/**
 * Phase 20 — Advanced Cinematic Combat Motion (`MinecraftAdvancedDualCombatV3`)
 *
 * Implements the 10.00s (300 frames @ 30 FPS) two-fighter choreography:
 *   - Fixed wide diagnostic (`1280x720` & `1920x1080`, motion-only)
 *   - Intentional 180-deg-rule-safe cinematic camera (`1280x720` & final `1920x1080`, motion-only)
 *   - 0.5x half-speed diagnostic (`1280x720`, `600` frames / `20.00s` @ `30 FPS`, motion-only)
 *   - Phase 20 vs Phase 19 split-screen A/B (`1280x720`, `180` frames / `6.00s`, motion-only)
 *   - Optional restrained PixelFX cinematic pass (`1920x1080`, `300` frames):
 *       Pixel weapons on `Weapon_R` sockets, socket-derived ribbon trails,
 *       contact-triggered sparks on C1..C6, grounded foot dust, & subtle 2-frame air/dash echoes.
 */
import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GridHelper,
  LoopOnce,
  MeshBasicMaterial,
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
  PHASE20_ACTORS,
  PHASE20_FOOT_DUST_EVENTS,
  PHASE20_FPS,
  PHASE20_INTERACTION_EVENTS,
  PHASE20_STORYBOARD_ACTS,
  PHASE20_TELEMETRY,
} from './animation/phase20Choreography';
import {PHASE19_DEMO_META} from './animation/combatMotionRegistry';
import {DuelPixelCleaver, DuelPixelSickle} from './vfx/DuelPixelWeapons';
import {PixelFxSprite} from './vfx/PixelFxSprite';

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

const PlaceholderSword: React.FC<{bladeColor?: string; guardColor?: string; bladeLen?: number}> = ({
  bladeColor = '#62789a',
  guardColor = '#d8a23d',
  bladeLen = 1.12,
}) => (
  <group>
    <mesh position={[0, 0.015, bladeLen * 0.5]} castShadow>
      <boxGeometry args={[0.024, 0.09, bladeLen]} />
      <meshStandardMaterial color={bladeColor} roughness={0.72} metalness={0.12} />
    </mesh>
    <mesh position={[0, 0.015, 0.04]} castShadow>
      <boxGeometry args={[0.055, 0.145, 0.042]} />
      <meshStandardMaterial color={guardColor} roughness={0.62} metalness={0.12} />
    </mesh>
  </group>
);

const CombatArenaStage: React.FC<{
  camPos: readonly [number, number, number];
  camTarget: readonly [number, number, number];
  fov?: number;
}> = ({camPos, camTarget, fov = 45}) => {
  const {camera, advance} = useThree();
  const camKey = `${camPos[0].toFixed(3)},${camPos[1].toFixed(3)},${camPos[2].toFixed(3)}_${camTarget[0].toFixed(3)},${camTarget[1].toFixed(3)},${camTarget[2].toFixed(3)}_${fov}`;

  useEffect(() => {
    const pCam = camera as PerspectiveCamera;
    pCam.position.set(camPos[0], camPos[1], camPos[2]);
    if (Math.abs(pCam.fov - fov) > 0.01) {
      pCam.fov = fov;
      pCam.updateProjectionMatrix();
    }
    pCam.lookAt(camTarget[0], camTarget[1], camTarget[2]);
    pCam.updateMatrixWorld();
    advance(performance.now());
  }, [camera, camKey, advance, camPos, camTarget, fov]);

  const pCam = camera as PerspectiveCamera;
  pCam.position.set(camPos[0], camPos[1], camPos[2]);
  if (Math.abs(pCam.fov - fov) > 0.01) {
    pCam.fov = fov;
    pCam.updateProjectionMatrix();
  }
  pCam.lookAt(camTarget[0], camTarget[1], camTarget[2]);
  pCam.updateMatrixWorld();

  const grid = useMemo(() => {
    const g = new GridHelper(16, 16, 0x3b4d6b, 0x222c3c);
    g.position.set(0, 0.002, 0.4);
    return g;
  }, []);

  return (
    <>
      <color attach="background" args={['#0d121a']} />
      <fog attach="fog" args={['#0d121a', 14, 30]} />
      <ambientLight intensity={0.78} />
      <hemisphereLight args={['#a9c2e8', '#1f2836', 0.65]} />
      <directionalLight
        position={[4.5, 9.5, 6.0]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-camera-near={1}
        shadow-camera-far={22}
      />
      <directionalLight position={[-4.5, 4.0, -4.5]} intensity={0.48} color="#9bc1ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#141b26" roughness={0.94} />
      </mesh>
      <primitive object={grid} />
    </>
  );
};

const Phase20CombatActor: React.FC<{
  glbPath: string;
  startPos: readonly [number, number, number];
  startYaw: number;
  timeSec: number;
  role: 'A' | 'B';
  weaponMode?: 'placeholder' | 'pixelfx' | 'none';
  tipSpeed?: number;
  isClash?: boolean;
  ghostOpacity?: number;
}> = ({
  glbPath,
  startPos,
  startYaw,
  timeSec,
  role,
  weaponMode = 'placeholder',
  tipSpeed = 0,
  isClash = false,
  ghostOpacity,
}) => {
  const {advance} = useThree();
  const entry = useMemo(() => getOrLoadGlb(glbPath), [glbPath]);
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
        material?: {
          clone: () => unknown;
          map?: {magFilter: number; minFilter: number; colorSpace: string; needsUpdate: boolean};
          transparent?: boolean;
          opacity?: number;
          color?: {setHex: (c: number) => void};
        };
      };
      if (m.isMesh) {
        m.castShadow = ghostOpacity === undefined;
        m.receiveShadow = ghostOpacity === undefined;
        m.frustumCulled = false;
        if (ghostOpacity !== undefined && m.material) {
          const mat = m.material.clone() as typeof m.material;
          mat.transparent = true;
          mat.opacity = ghostOpacity;
          if (mat.color) mat.color.setHex(role === 'A' ? 0x6ca9ff : 0xff7070);
          m.material = mat;
        } else if (m.material?.map) {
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
  }, [loaded, ghostOpacity, role]);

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
    const t = Math.min(actor.duration, Math.max(0, timeSec));
    actor.mixer.setTime(t);
    actor.cloned.updateMatrixWorld(true);
    advance(performance.now());
    paintedRef.current = true;
    if (handleRef.current !== null) {
      const h = handleRef.current;
      handleRef.current = null;
      requestAnimationFrame(() => continueRender(h));
    }
  }, [actor, failed, timeSec, advance]);

  if (!actor) return null;

  const t = Math.min(actor.duration, Math.max(0, timeSec));
  actor.mixer.setTime(t);
  actor.cloned.updateMatrixWorld(true);

  return (
    <group position={[startPos[0], startPos[1], startPos[2]]} rotation={[0, startYaw, 0]}>
      <primitive object={actor.cloned} />
      {actor.weaponRNode && weaponMode === 'placeholder' &&
        createPortal(
          <PlaceholderSword
            bladeColor={role === 'A' ? '#6b85ab' : '#9c4c59'}
            guardColor={role === 'A' ? '#d9a43d' : '#c95c38'}
            bladeLen={role === 'A' ? 1.12 : 0.90}
          />,
          actor.weaponRNode,
        )}
      {actor.weaponRNode && weaponMode === 'pixelfx' &&
        createPortal(
          role === 'A' ? (
            <DuelPixelCleaver side="R" mode="pixel-final" tipSpeed={tipSpeed * 0.04} isHitStop={isClash} />
          ) : (
            <DuelPixelSickle side="R" mode="pixel-final" tipSpeed={tipSpeed * 0.04} isHitStop={isClash} />
          ),
          actor.weaponRNode,
        )}
    </group>
  );
};

/** Socket-derived blade ribbon trail driven purely by baked Weapon_R grip/tip world coordinates. */
const SocketBladeTrail: React.FC<{
  frame: number;
  actor: 'A' | 'B';
  color: string;
}> = ({frame, actor, color}) => {
  const sampleIdx = Math.min(PHASE20_TELEMETRY.length - 1, Math.max(0, Math.round(frame)));
  const cur = PHASE20_TELEMETRY[sampleIdx];
  const spd = actor === 'A' ? cur.tipSpeedA : cur.tipSpeedB;
  const geom = useMemo(() => {
    if (spd < 6.8 || sampleIdx < 1) return null;
    const f0 = Math.max(0, sampleIdx - 3);
    const pts: number[] = [];
    const indices: number[] = [];
    let count = 0;
    for (let f = f0; f <= sampleIdx; f++) {
      const s = PHASE20_TELEMETRY[f];
      const g = actor === 'A' ? s.gripA : s.gripB;
      const tp = actor === 'A' ? s.tipA : s.tipB;
      // Start blade ribbon cleanly past guard (32% along blade) so hand never washes out
      const mx = g[0] + (tp[0] - g[0]) * 0.34;
      const my = g[1] + (tp[1] - g[1]) * 0.34;
      const mz = g[2] + (tp[2] - g[2]) * 0.34;
      pts.push(mx, my, mz, tp[0], tp[1], tp[2]);
      if (count > 0) {
        const b = (count - 1) * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      count++;
    }
    if (indices.length === 0) return null;
    const bg = new BufferGeometry();
    bg.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    bg.setIndex(indices);
    return bg;
  }, [actor, sampleIdx, spd]);

  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.42,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    [color],
  );

  if (!geom) return null;
  return <mesh geometry={geom} material={mat} renderOrder={4} />;
};

const Phase20RestrainedPixelFxLayer: React.FC<{frame: number}> = ({frame}) => {
  const fInt = Math.min(299, Math.max(0, Math.round(frame)));
  const activeContacts = PHASE20_INTERACTION_EVENTS.filter(
    (ev) => ev.type !== 'duck_evade' && fInt >= ev.frame && fInt <= ev.frame + 6,
  );
  const activeDust = PHASE20_FOOT_DUST_EVENTS.filter(
    (d) => fInt >= d.frame && fInt <= d.frame + 9,
  );

  // Subtle 2-frame translucent ghosts ONLY on fast dash (f=12..24) & aerial drop (f=148..164)
  const ghostFrames: Array<{role: 'A'; tSec: number; op: number}> = [];
  if (fInt >= 12 && fInt <= 24) {
    ghostFrames.push({role: 'A', tSec: Math.max(0, fInt - 2) / PHASE20_FPS, op: 0.22});
  } else if (fInt >= 148 && fInt <= 164) {
    ghostFrames.push({role: 'A', tSec: Math.max(0, fInt - 2) / PHASE20_FPS, op: 0.24});
  }

  return (
    <>
      <SocketBladeTrail frame={fInt} actor="A" color="#f5b83d" />
      <SocketBladeTrail frame={fInt} actor="B" color="#e84b68" />
      {ghostFrames.map((g, i) => (
        <Phase20CombatActor
          key={`ghost-${i}`}
          glbPath={PHASE20_ACTORS.fighterA.glbPath}
          startPos={PHASE20_ACTORS.fighterA.startPos}
          startYaw={PHASE20_ACTORS.fighterA.startYaw}
          timeSec={g.tSec}
          role="A"
          weaponMode="none"
          ghostOpacity={g.op}
        />
      ))}
      {activeContacts.map((ev) => {
        const parryH = ev.id === 'C6' ? 1.55 : 1.15;
        const sparkH = ev.id === 'C6' ? 1.35 : 0.95;
        return (
          <group key={ev.id} position={[ev.contactPoint[0], ev.contactPoint[1], ev.contactPoint[2]]}>
            <PixelFxSprite
              effectId="duel-blade-parry"
              frame={fInt}
              startFrame={ev.frame}
              fps={PHASE20_FPS}
              playbackSpeed={2}
              orientation="billboard"
              position={[0, -0.446 * parryH, 0]}
              worldHeight={parryH}
              additive
              renderOrder={8}
            />
            <PixelFxSprite
              effectId="duel-hit-spark"
              frame={fInt}
              startFrame={ev.frame}
              fps={PHASE20_FPS}
              playbackSpeed={2}
              orientation="billboard"
              position={[0, -0.35 * sparkH, 0]}
              worldHeight={sparkH}
              additive
              renderOrder={9}
            />
          </group>
        );
      })}
      {activeDust.map((d, i) => (
        <PixelFxSprite
          key={`dust-${d.frame}-${i}`}
          effectId="duel-foot-dust"
          frame={fInt}
          startFrame={d.frame}
          fps={PHASE20_FPS}
          playbackSpeed={2}
          position={[d.pos[0], d.pos[1], d.pos[2]]}
          worldHeight={0.55}
          renderOrder={3}
        />
      ))}
    </>
  );
};

/** Computes 180-deg-rule-safe camera framing on the +Z side preserving side-switch & aerial clarity. */
function computeCinematicCamera(frameFloat: number): {
  pos: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  shotLabel: string;
} {
  const idx0 = Math.min(PHASE20_TELEMETRY.length - 1, Math.max(0, Math.floor(frameFloat)));
  const idx1 = Math.min(PHASE20_TELEMETRY.length - 1, idx0 + 1);
  const alpha = frameFloat - idx0;
  const s0 = PHASE20_TELEMETRY[idx0];
  const s1 = PHASE20_TELEMETRY[idx1];
  const mx = ((s0.hipsA[0] + s0.hipsB[0]) * (1 - alpha) + (s1.hipsA[0] + s1.hipsB[0]) * alpha) * 0.5;
  const mz = ((s0.hipsA[2] + s0.hipsB[2]) * (1 - alpha) + (s1.hipsA[2] + s1.hipsB[2]) * alpha) * 0.5;
  const hipsAY = s0.hipsA[1] * (1 - alpha) + s1.hipsA[1] * alpha;

  // Shot 1 (0..36): Low engagement tracking A's dash & B's sidestep
  if (frameFloat < 36) {
    return {
      pos: [mx - 0.35, 1.85, mz + 5.75],
      target: [mx, 0.92, mz + 0.10],
      fov: 44,
      shotLabel: 'Shot 1 · Engagement Track',
    };
  }
  // Shot 2 (36..84): Tighter mid-close duel frame for Three-Beat Exchange
  if (frameFloat < 84) {
    return {
      pos: [mx + 0.25, 1.72, mz + 4.35],
      target: [mx, 0.96, mz + 0.12],
      fov: 42,
      shotLabel: 'Shot 2 · Three-Beat Close',
    };
  }
  // Shot 3 (84..126): Wide top-angle preserving lateral duck-pass & 180-deg footwork switch
  if (frameFloat < 126) {
    return {
      pos: [mx, 2.55, mz + 5.45],
      target: [mx, 0.88, mz + 0.35],
      fov: 46,
      shotLabel: 'Shot 3 · Side-Switch Overview',
    };
  }
  // Shot 4 (126..189): Wide elevated aerial frame following Fighter A jump apex without top clipping
  if (frameFloat < 189) {
    const airBoost = Math.max(0, hipsAY - 0.85) * 0.42;
    return {
      pos: [mx - 0.20, 1.85 + airBoost * 0.65, mz + 5.25 + airBoost * 0.85],
      target: [mx, 1.05 + airBoost, mz + 0.10],
      fov: 47,
      shotLabel: 'Shot 4 · Aerial Exchange Arc',
    };
  }
  // Shot 5 (189..299): Dynamic counter combo + dramatic final clash pull
  const finalPull = frameFloat >= 258 ? Math.min(1, (frameFloat - 258) / 20) * 0.65 : 0;
  return {
    pos: [mx + 0.15, 1.68 + finalPull * 0.25, mz + 4.45 + finalPull * 1.15],
    target: [mx, 0.94, mz + 0.15],
    fov: 43,
    shotLabel: frameFloat < 252 ? 'Shot 5 · Counter Combination' : 'Shot 6 · Decisive Clash & Recoil',
  };
}

function getActLabel(frameFloat: number): string {
  const act = PHASE20_STORYBOARD_ACTS.find((a) => frameFloat >= a.startFrame && frameFloat <= a.endFrame);
  return act ? act.title : PHASE20_STORYBOARD_ACTS[PHASE20_STORYBOARD_ACTS.length - 1].title;
}

const FIXED_CAM_POS: readonly [number, number, number] = [-0.25, 2.45, 7.80];
const FIXED_CAM_TARGET: readonly [number, number, number] = [-0.25, 1.05, 0.25];
const FIXED_CAM_FOV = 46;

const Phase20DuelSceneBase: React.FC<{
  mode: 'fixed' | 'cinematic' | 'halfspeed' | 'pixelfx';
}> = ({mode}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const frameFloat = mode === 'halfspeed' ? Math.min(299.5, frame * 0.5) : Math.min(299, frame);
  const fIdx = Math.min(PHASE20_TELEMETRY.length - 1, Math.round(frameFloat));
  const timeSec = frameFloat / PHASE20_FPS;
  const sample = PHASE20_TELEMETRY[fIdx];

  const cam = mode === 'cinematic' || mode === 'pixelfx'
    ? computeCinematicCamera(frameFloat)
    : {pos: FIXED_CAM_POS, target: FIXED_CAM_TARGET, fov: FIXED_CAM_FOV, shotLabel: 'Fixed Diagnostic'};

  const actTitle = getActLabel(frameFloat);
  const badgeText =
    mode === 'fixed'
      ? 'FIXED DIAGNOSTIC · NO PIXELFX'
      : mode === 'halfspeed'
        ? '0.5x HALF-SPEED DIAGNOSTIC · NO PIXELFX'
        : mode === 'pixelfx'
          ? 'CINEMATIC · RESTRAINED PIXELFX'
          : 'CINEMATIC MOTION-ONLY · NO PIXELFX';

  const activeClash = PHASE20_INTERACTION_EVENTS.find(
    (e) => e.type !== 'duck_evade' && Math.abs(frameFloat - e.frame) <= 2,
  );

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={[1, 1]}
        camera={{fov: cam.fov, near: 0.1, far: 60, position: [cam.pos[0], cam.pos[1], cam.pos[2]]}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
      >
        <CombatArenaStage camPos={cam.pos} camTarget={cam.target} fov={cam.fov} />
        <Phase20CombatActor
          glbPath={PHASE20_ACTORS.fighterA.glbPath}
          startPos={PHASE20_ACTORS.fighterA.startPos}
          startYaw={PHASE20_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
          weaponMode={mode === 'pixelfx' ? 'pixelfx' : 'placeholder'}
          tipSpeed={sample.tipSpeedA}
          isClash={sample.isClash}
        />
        <Phase20CombatActor
          glbPath={PHASE20_ACTORS.fighterB.glbPath}
          startPos={PHASE20_ACTORS.fighterB.startPos}
          startYaw={PHASE20_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
          weaponMode={mode === 'pixelfx' ? 'pixelfx' : 'placeholder'}
          tipSpeed={sample.tipSpeedB}
          isClash={sample.isClash}
        />
        {mode === 'pixelfx' && <Phase20RestrainedPixelFxLayer frame={fIdx} />}
      </ThreeCanvas>

      {/* Top HUD */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 20,
          right: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'system-ui, sans-serif',
          fontSize: Math.round(height * 0.019),
          color: '#e5edf7',
          background: 'rgba(13, 18, 26, 0.78)',
          border: '1px solid rgba(110, 148, 200, 0.28)',
          borderRadius: 8,
          padding: '8px 14px',
        }}
      >
        <div>
          <strong style={{color: '#93c5fd'}}>PHASE 20 · {badgeText}</strong>
          <span style={{marginLeft: 12, color: '#cbd5e1'}}>{actTitle}</span>
          {activeClash && (
            <span style={{marginLeft: 12, color: '#fbbf24', fontWeight: 700}}>
              [{activeClash.id} d={activeClash.bladeDist.toFixed(3)}m]
            </span>
          )}
        </div>
        <div style={{fontVariantNumeric: 'tabular-nums', color: '#94a3b8'}}>
          {cam.shotLabel} · f={frameFloat.toFixed(mode === 'halfspeed' ? 1 : 0)}/299 ({timeSec.toFixed(2)}s)
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MinecraftAdvancedDualCombatV3Fixed720p: React.FC = () => <Phase20DuelSceneBase mode="fixed" />;
export const MinecraftAdvancedDualCombatV3Fixed1080p: React.FC = () => <Phase20DuelSceneBase mode="fixed" />;
export const MinecraftAdvancedDualCombatV3Cinematic720p: React.FC = () => <Phase20DuelSceneBase mode="cinematic" />;
export const MinecraftAdvancedDualCombatV3: React.FC = () => <Phase20DuelSceneBase mode="cinematic" />;
export const MinecraftAdvancedDualCombatV3HalfSpeed720p: React.FC = () => <Phase20DuelSceneBase mode="halfspeed" />;
export const MinecraftAdvancedDualCombatV3PixelFx1080p: React.FC = () => <Phase20DuelSceneBase mode="pixelfx" />;

/** Split-screen Motion-Only A/B: Left = Phase 19 Dual Preview (6.00s) | Right = Phase 20 Acts 2–4 (f=36..215) */
export const Phase20VsPhase19AB720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const halfW = Math.floor(width / 2);
  const p20Frame = Math.min(299, frame + 36);
  const p20Time = p20Frame / PHASE20_FPS;
  const p19Time = Math.min(179, frame) / PHASE20_FPS;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a', flexDirection: 'row'}}>
      <div style={{width: halfW, height, position: 'relative', borderRight: '2px solid #334155'}}>
        <ThreeCanvas
          width={halfW}
          height={height}
          shadows
          dpr={[1, 1]}
          camera={{fov: 48, near: 0.1, far: 60, position: [0.35, 2.15, 6.25]}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
        >
          <CombatArenaStage camPos={[0.35, 2.15, 6.25]} camTarget={[0.35, 0.94, 0.12]} fov={48} />
          <Phase20CombatActor
            glbPath={PHASE19_DEMO_META.fighterA.glbPath}
            startPos={PHASE19_DEMO_META.fighterA.startPos}
            startYaw={PHASE19_DEMO_META.fighterA.startYaw}
            timeSec={p19Time}
            role="A"
          />
          <Phase20CombatActor
            glbPath={PHASE19_DEMO_META.fighterB.glbPath}
            startPos={PHASE19_DEMO_META.fighterB.startPos}
            startYaw={PHASE19_DEMO_META.fighterB.startYaw}
            timeSec={p19Time}
            role="B"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            fontFamily: 'system-ui, sans-serif',
            fontSize: 13,
            color: '#f8fafc',
            background: 'rgba(13, 18, 26, 0.80)',
            border: '1px solid #f59e0b55',
            borderRadius: 6,
            padding: '6px 10px',
          }}
        >
          PHASE 19 BASELINE · Simple 2-Parry Exchange (f={Math.min(179, frame)})
        </div>
      </div>

      <div style={{width: width - halfW, height, position: 'relative'}}>
        <ThreeCanvas
          width={width - halfW}
          height={height}
          shadows
          dpr={[1, 1]}
          camera={{fov: 48, near: 0.1, far: 60, position: [-0.20, 2.35, 7.60]}}
          gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08}}
        >
          <CombatArenaStage camPos={[-0.20, 2.35, 7.60]} camTarget={[-0.20, 1.05, 0.25]} fov={48} />
          <Phase20CombatActor
            glbPath={PHASE20_ACTORS.fighterA.glbPath}
            startPos={PHASE20_ACTORS.fighterA.startPos}
            startYaw={PHASE20_ACTORS.fighterA.startYaw}
            timeSec={p20Time}
            role="A"
          />
          <Phase20CombatActor
            glbPath={PHASE20_ACTORS.fighterB.glbPath}
            startPos={PHASE20_ACTORS.fighterB.startPos}
            startYaw={PHASE20_ACTORS.fighterB.startYaw}
            timeSec={p20Time}
            role="B"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            right: 14,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'system-ui, sans-serif',
            fontSize: 13,
            color: '#e5edf7',
            background: 'rgba(13, 18, 26, 0.80)',
            border: '1px solid #38bdf855',
            borderRadius: 6,
            padding: '6px 10px',
          }}
        >
          <span>PHASE 20 V3 · Multi-Beat, Side-Switch &amp; Aerial Exchange</span>
          <span>f={p20Frame}/299 ({p20Time.toFixed(2)}s)</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
