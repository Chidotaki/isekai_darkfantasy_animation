import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GridHelper,
  Group,
  Line,
  LineBasicMaterial,
  LoopOnce,
  NearestFilter,
  Object3D,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {PHASE20B_ACTORS} from './animation/phase20bChoreography';
import {
  PHASE20C_ACTORS,
  PHASE20C_CONTACT_AUDIT,
  PHASE20C_FPS,
  PHASE20C_FRAMES,
  PHASE20C_STORYBOARD_ACTS,
  PHASE20C_SWORD_METRICS,
  PHASE20C_TELEMETRY,
} from './animation/phase20cChoreography';

type ActorRole = 'A' | 'B';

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

function phaseRibbonColor(phase: string, role: ActorRole): string {
  if (phase === 'windup') return '#f59e0b';
  if (phase === 'attack' || phase === 'contact') return role === 'A' ? '#06b6d4' : '#f43f5e';
  if (phase === 'followthrough') return '#22c55e';
  return '#64748b';
}

const CorrectedSwordMesh: React.FC<{bladeLengthM: number; accentColor: string}> = ({bladeLengthM, accentColor}) => {
  const spineLen = Math.max(0.45, bladeLengthM - 0.18);
  return (
    <group>
      {/* Pommel behind fist (-Z) */}
      <mesh position={[0, 0, -0.12]} castShadow>
        <boxGeometry args={[0.044, 0.044, 0.036]} />
        <meshStandardMaterial color="#d4a84f" roughness={0.35} metalness={0.78} />
      </mesh>
      {/* Hilt grip centered inside Hand_R / Weapon_R origin [0, 0, 0] */}
      <mesh position={[0, 0, -0.025]} castShadow>
        <boxGeometry args={[0.032, 0.034, 0.17]} />
        <meshStandardMaterial color="#1e2430" roughness={0.65} metalness={0.2} />
      </mesh>
      {/* Crossguard at z = 0.08 */}
      <mesh position={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.15, 0.056, 0.036]} />
        <meshStandardMaterial color="#d4a84f" roughness={0.35} metalness={0.78} />
      </mesh>
      {/* Spine & glowing cutting edge aligned along +Z */}
      <mesh position={[0, 0, 0.1 + spineLen * 0.5]} castShadow>
        <boxGeometry args={[0.02, 0.056, spineLen]} />
        <meshStandardMaterial color="#dbe4f0" roughness={0.26} metalness={0.68} />
      </mesh>
      <mesh position={[0, 0.03, 0.1 + spineLen * 0.5]} castShadow>
        <boxGeometry args={[0.012, 0.016, spineLen]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.55} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, bladeLengthM - 0.04]} castShadow>
        <boxGeometry args={[0.016, 0.046, 0.08]} />
        <meshStandardMaterial color="#dbe4f0" roughness={0.26} metalness={0.68} />
      </mesh>
    </group>
  );
};

const Legacy20BSwordMesh: React.FC<{bladeLengthM: number; accentColor: string}> = ({bladeLengthM, accentColor}) => {
  const guardZ = 0.16;
  const bladeLen = Math.max(0.45, bladeLengthM - guardZ);
  return (
    <group>
      <mesh position={[0, 0.015, 0.04]} castShadow>
        <boxGeometry args={[0.034, 0.034, 0.22]} />
        <meshStandardMaterial color="#1f2937" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.015, guardZ]} castShadow>
        <boxGeometry args={[0.14, 0.046, 0.032]} />
        <meshStandardMaterial color="#b45309" roughness={0.4} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.015, guardZ + bladeLen * 0.5]} castShadow>
        <boxGeometry args={[0.02, 0.052, bladeLen]} />
        <meshStandardMaterial color="#d8e2ef" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.045, guardZ + bladeLen * 0.5]} castShadow>
        <boxGeometry args={[0.012, 0.012, bladeLen]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
};

const DuelActor: React.FC<{
  glbPath: string;
  startPos: readonly [number, number, number];
  startYaw: number;
  timeSec: number;
  role: ActorRole;
  bladeLengthM: number;
  swordMode: 'corrected' | 'legacy20b';
}> = ({glbPath, startPos, startYaw, timeSec, role, bladeLengthM, swordMode}) => {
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
          map?: {magFilter: number; minFilter: number; colorSpace: string; needsUpdate: boolean};
        };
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
  const accentColor = role === 'A' ? '#38bdf8' : '#fb7185';

  return (
    <group position={[startPos[0], startPos[1], startPos[2]]} rotation={[0, startYaw, 0]}>
      <primitive object={actor.cloned} />
      {actor.weaponRNode &&
        createPortal(
          swordMode === 'corrected' ? (
            <CorrectedSwordMesh bladeLengthM={bladeLengthM} accentColor={accentColor} />
          ) : (
            <Legacy20BSwordMesh bladeLengthM={bladeLengthM} accentColor={accentColor} />
          ),
          actor.weaponRNode,
        )}
    </group>
  );
};

const CombatArenaStage: React.FC<{
  camPos: readonly [number, number, number];
  camTarget: readonly [number, number, number];
  fov: number;
}> = ({camPos, camTarget, fov}) => {
  const {camera, advance} = useThree();
  const camKey = `${camPos.join(',')}|${camTarget.join(',')}|${fov}`;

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
    const g = new GridHelper(18, 18, 0x364b6e, 0x243248);
    g.position.set(0, 0.002, 0.3);
    return g;
  }, []);

  return (
    <>
      <color attach="background" args={['#0d121a']} />
      <fog attach="fog" args={['#0d121a', 15, 34]} />
      <ambientLight intensity={0.76} />
      <hemisphereLight args={['#a9c8ff', '#1b2333', 0.62]} />
      <directionalLight
        position={[4.5, 8.5, 6.2]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={5}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[-4.5, 4.2, -5.0]} intensity={0.68} color="#8ab4f8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#171f2e" roughness={0.9} metalness={0.08} />
      </mesh>
      <primitive object={grid} />
    </>
  );
};

const ProxySegmentCapsule: React.FC<{
  p0: readonly [number, number, number];
  p1: readonly [number, number, number];
  radius: number;
  color: string;
  opacity?: number;
}> = ({p0, p1, radius, color, opacity = 0.75}) => {
  const {mid, len, dirQ} = useMemo(() => {
    const a = new Vector3(p0[0], p0[1], p0[2]);
    const b = new Vector3(p1[0], p1[1], p1[2]);
    const diff = b.clone().sub(a);
    const l = Math.max(0.001, diff.length());
    const m = a.clone().addScaledVector(diff, 0.5);
    const up = new Vector3(0, 1, 0);
    const dir = diff.normalize();
    const axis = new Vector3().crossVectors(up, dir);
    const dot = Math.max(-1, Math.min(1, up.dot(dir)));
    const q: [number, number, number, number] =
      axis.lengthSq() > 1e-6
        ? (() => {
            axis.normalize();
            const ang = Math.acos(dot);
            const s = Math.sin(ang / 2);
            return [axis.x * s, axis.y * s, axis.z * s, Math.cos(ang / 2)];
          })()
        : dot < 0
          ? [1, 0, 0, 0]
          : [0, 0, 0, 1];
    return {mid: [m.x, m.y, m.z] as const, len: l, dirQ: q};
  }, [p0, p1]);

  return (
    <mesh position={[mid[0], mid[1], mid[2]]} quaternion={dirQ} renderOrder={7}>
      <cylinderGeometry args={[radius, radius, len, 10]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

function buildPhaseRibbonMesh(
  frameIdx: number,
  who: ActorRole,
  trailFrames = 12,
): Array<{geom: BufferGeometry; color: string}> {
  const fStart = Math.max(1, frameIdx - trailFrames + 1);
  const segs: Array<{geom: BufferGeometry; color: string}> = [];
  for (let f = fStart; f <= frameIdx; f++) {
    const p0 = PHASE20C_TELEMETRY[f - 1];
    const p1 = PHASE20C_TELEMETRY[f];
    const g0 = who === 'A' ? p0.guardA : p0.guardB;
    const t0 = who === 'A' ? p0.tipA : p0.tipB;
    const g1 = who === 'A' ? p1.guardA : p1.guardB;
    const t1 = who === 'A' ? p1.tipA : p1.tipB;
    const phase = who === 'A' ? p1.phaseA : p1.phaseB;

    const verts = new Float32Array([
      g0[0], g0[1], g0[2],
      t0[0], t0[1], t0[2],
      g1[0], g1[1], g1[2],
      t1[0], t1[1], t1[2],
    ]);
    const geom = new BufferGeometry();
    geom.setAttribute('position', new BufferAttribute(verts, 3));
    geom.setIndex([0, 1, 2, 1, 3, 2]);
    segs.push({geom, color: phaseRibbonColor(phase, who)});
  }
  return segs;
}

const TrajectoryDebugOverlay: React.FC<{frameIdx: number}> = ({frameIdx}) => {
  const s = PHASE20C_TELEMETRY[Math.min(PHASE20C_TELEMETRY.length - 1, Math.max(0, frameIdx))];
  const ribbonsA = useMemo(() => buildPhaseRibbonMesh(frameIdx, 'A', 12), [frameIdx]);
  const ribbonsB = useMemo(() => buildPhaseRibbonMesh(frameIdx, 'B', 12), [frameIdx]);

  const tipLines = useMemo(() => {
    const f0 = Math.max(0, frameIdx - 24);
    const ptsA: number[] = [];
    const ptsB: number[] = [];
    for (let f = f0; f <= frameIdx; f++) {
      const sp = PHASE20C_TELEMETRY[f];
      ptsA.push(sp.tipA[0], sp.tipA[1], sp.tipA[2]);
      ptsB.push(sp.tipB[0], sp.tipB[1], sp.tipB[2]);
    }
    const gA = new BufferGeometry();
    gA.setAttribute('position', new BufferAttribute(new Float32Array(ptsA), 3));
    const gB = new BufferGeometry();
    gB.setAttribute('position', new BufferAttribute(new Float32Array(ptsB), 3));
    return {
      lineA: new Line(gA, new LineBasicMaterial({color: '#67e8f9'})),
      lineB: new Line(gB, new LineBasicMaterial({color: '#fda4af'})),
    };
  }, [frameIdx]);

  const activeContacts = PHASE20C_CONTACT_AUDIT.filter((ev) => Math.abs(frameIdx - ev.intendedFrame) <= 5);

  return (
    <group>
      <mesh position={[s.gripA[0], s.gripA[1], s.gripA[2]]} renderOrder={9}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[s.gripB[0], s.gripB[1], s.gripB[2]]} renderOrder={9}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <ProxySegmentCapsule p0={s.guardA} p1={s.tipA} radius={0.022} color="#38bdf8" opacity={0.78} />
      <ProxySegmentCapsule p0={s.guardB} p1={s.tipB} radius={0.022} color="#fb7185" opacity={0.78} />

      {ribbonsA.map((seg, i) => (
        <mesh key={`ra-${i}`} geometry={seg.geom} renderOrder={5}>
          <meshBasicMaterial color={seg.color} transparent opacity={0.16 + (i / Math.max(1, ribbonsA.length)) * 0.34} side={DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      {ribbonsB.map((seg, i) => (
        <mesh key={`rb-${i}`} geometry={seg.geom} renderOrder={5}>
          <meshBasicMaterial color={seg.color} transparent opacity={0.16 + (i / Math.max(1, ribbonsB.length)) * 0.34} side={DoubleSide} depthWrite={false} />
        </mesh>
      ))}

      {frameIdx > 0 && <primitive object={tipLines.lineA} />}
      {frameIdx > 0 && <primitive object={tipLines.lineB} />}

      {activeContacts.map((ev) => {
        const refPt = (ev as {intendedPoint?: readonly [number, number, number]}).intendedPoint ?? ev.measuredPoint;
        return (
          <group key={ev.id}>
            <mesh position={[refPt[0], refPt[1], refPt[2]]} renderOrder={8}>
              <octahedronGeometry args={[0.085, 0]} />
              <meshBasicMaterial color="#facc15" wireframe />
            </mesh>
            <mesh position={[ev.measuredPoint[0], ev.measuredPoint[1], ev.measuredPoint[2]]} renderOrder={10}>
              <sphereGeometry args={[0.05, 12, 10]} />
              <meshBasicMaterial color="#22c55e" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const Phase20CHud: React.FC<{
  frameFloat: number;
  modeTag: string;
  extraLabel?: string;
  showTrajectoryHud?: boolean;
}> = ({frameFloat, modeTag, extraLabel, showTrajectoryHud = false}) => {
  const frameIdx = Math.min(PHASE20C_TELEMETRY.length - 1, Math.max(0, Math.round(frameFloat)));
  const s = PHASE20C_TELEMETRY[frameIdx];
  const act =
    PHASE20C_STORYBOARD_ACTS.find((a) => frameIdx >= a.startFrame && frameIdx <= a.endFrame) ??
    PHASE20C_STORYBOARD_ACTS[PHASE20C_STORYBOARD_ACTS.length - 1];
  const nearEv = PHASE20C_CONTACT_AUDIT.find((ev) => Math.abs(frameIdx - ev.intendedFrame) <= 4);

  const reviewBanner =
    frameIdx >= 77 && frameIdx <= 92
      ? '2.9s REVIEW · E2 Wide Overhead Horizontal Sweep (No Head Clip)'
      : frameIdx >= 114 && frameIdx <= 134
        ? '4.2s REVIEW · Guarded 180° Pivot (No Behind-Shoulder Blade)'
        : frameIdx >= 190 && frameIdx <= 204
          ? '6.5s REVIEW · Close-Combat Forward Guard & Cross Windup'
          : null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        left: 18,
        right: 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        pointerEvents: 'none',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(10, 15, 24, 0.74)',
          border: '1px solid rgba(110, 165, 255, 0.3)',
          borderRadius: 8,
          padding: '7px 14px',
          color: '#e5eefb',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <div>
          <span style={{color: '#7ab8ff'}}>{modeTag}</span>
          <span style={{marginLeft: 10, color: '#cbd5e1'}}>{act.title}</span>
          {nearEv && (
            <span style={{marginLeft: 12, color: nearEv.pass ? '#86efac' : '#fca5a5', fontSize: 12}}>
              [{nearEv.id} swept={nearEv.sweptBladeDistM}m clr=+{nearEv.minWeaponToBodyClearanceM}m]
            </span>
          )}
        </div>
        <div style={{color: '#93a7c4', fontSize: 12}}>
          {extraLabel ? `${extraLabel} · ` : ''}f={frameIdx}/299 ({(frameFloat / PHASE20C_FPS).toFixed(2)}s)
        </div>
      </div>

      {showTrajectoryHud && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(10, 15, 24, 0.80)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: 6,
            padding: '6px 12px',
            color: '#dbeafe',
            fontSize: 11,
          }}
        >
          <span>
            Fighter A: <b>{s.strikeTypeA}</b> ({s.phaseA}) · Wrist={s.foreVsBladeDegA.toFixed(1)}° · OppDot={s.bladeVsOppA.toFixed(2)} · TipV={s.tipSpeedA.toFixed(1)}m/s
          </span>
          <span>
            Fighter B: <b>{s.strikeTypeB}</b> ({s.phaseB}) · Wrist={s.foreVsBladeDegB.toFixed(1)}° · OppDot={s.bladeVsOppB.toFixed(2)} · TipV={s.tipSpeedB.toFixed(1)}m/s
          </span>
        </div>
      )}

      {showTrajectoryHud && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(10, 15, 24, 0.72)',
            border: '1px solid rgba(52, 211, 153, 0.25)',
            borderRadius: 6,
            padding: '4px 12px',
            color: '#cbd5e1',
            fontSize: 11,
          }}
        >
          <span>
            Ribbon Key: <span style={{color: '#f59e0b'}}>Wind-Up</span> · <span style={{color: '#06b6d4'}}>Attack A</span> / <span style={{color: '#f43f5e'}}>Attack B</span> ·{' '}
            <span style={{color: '#22c55e'}}>Follow-Through</span> · <span style={{color: '#94a3b8'}}>Guard/Recovery</span>
          </span>
          <span>
            BackBlades: A={PHASE20C_SWORD_METRICS.backwardBladeFramesA} B={PHASE20C_SWORD_METRICS.backwardBladeFramesB} · Clips={PHASE20C_SWORD_METRICS.globalBodyPenetrationFramesA + PHASE20C_SWORD_METRICS.globalBodyPenetrationFramesB}
          </span>
        </div>
      )}

      {reviewBanner && (
        <div
          style={{
            alignSelf: 'center',
            background: 'rgba(20, 83, 45, 0.86)',
            border: '1px solid rgba(74, 222, 128, 0.55)',
            borderRadius: 6,
            padding: '4px 12px',
            color: '#bbf7d0',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {reviewBanner}
        </div>
      )}
    </div>
  );
};

export const MinecraftCombat20CFixed1080p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const frameFloat = Math.min(PHASE20C_FRAMES - 1, frame);
  const timeSec = frameFloat / PHASE20C_FPS;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas width={width} height={height} shadows dpr={1}>
        <CombatArenaStage camPos={[0, 2.38, 7.4]} camTarget={[-0.35, 0.96, 0.35]} fov={45} />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterA.glbPath}
          startPos={PHASE20C_ACTORS.fighterA.startPos}
          startYaw={PHASE20C_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
          bladeLengthM={PHASE20C_ACTORS.fighterA.bladeLengthM}
          swordMode="corrected"
        />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterB.glbPath}
          startPos={PHASE20C_ACTORS.fighterB.startPos}
          startYaw={PHASE20C_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
          bladeLengthM={PHASE20C_ACTORS.fighterB.bladeLengthM}
          swordMode="corrected"
        />
      </ThreeCanvas>
      <Phase20CHud frameFloat={frameFloat} modeTag="PHASE 20C · FIXED FULL-BODY MOTION-ONLY" extraLabel="1920x1080" />
    </AbsoluteFill>
  );
};

export const MinecraftCombat20CHalfSpeed720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const frameFloat = Math.min(PHASE20C_FRAMES - 1, frame * 0.5);
  const timeSec = frameFloat / PHASE20C_FPS;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas width={width} height={height} shadows dpr={1}>
        <CombatArenaStage camPos={[0, 2.38, 7.4]} camTarget={[-0.35, 0.96, 0.35]} fov={45} />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterA.glbPath}
          startPos={PHASE20C_ACTORS.fighterA.startPos}
          startYaw={PHASE20C_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
          bladeLengthM={PHASE20C_ACTORS.fighterA.bladeLengthM}
          swordMode="corrected"
        />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterB.glbPath}
          startPos={PHASE20C_ACTORS.fighterB.startPos}
          startYaw={PHASE20C_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
          bladeLengthM={PHASE20C_ACTORS.fighterB.bladeLengthM}
          swordMode="corrected"
        />
      </ThreeCanvas>
      <Phase20CHud frameFloat={frameFloat} modeTag="PHASE 20C · 0.5x HALF-SPEED SWORD REVIEW" />
    </AbsoluteFill>
  );
};

export const MinecraftCombat20CTrajectoryDebug720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const frameFloat = Math.min(PHASE20C_FRAMES - 1, frame);
  const frameIdx = Math.round(frameFloat);
  const timeSec = frameFloat / PHASE20C_FPS;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas width={width} height={height} shadows dpr={1}>
        <CombatArenaStage camPos={[0, 2.38, 7.4]} camTarget={[-0.35, 0.96, 0.35]} fov={45} />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterA.glbPath}
          startPos={PHASE20C_ACTORS.fighterA.startPos}
          startYaw={PHASE20C_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
          bladeLengthM={PHASE20C_ACTORS.fighterA.bladeLengthM}
          swordMode="corrected"
        />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterB.glbPath}
          startPos={PHASE20C_ACTORS.fighterB.startPos}
          startYaw={PHASE20C_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
          bladeLengthM={PHASE20C_ACTORS.fighterB.bladeLengthM}
          swordMode="corrected"
        />
        <TrajectoryDebugOverlay frameIdx={frameIdx} />
      </ThreeCanvas>
      <Phase20CHud frameFloat={frameFloat} modeTag="PHASE 20C · TRAJECTORY & WRIST DEBUG" showTrajectoryHud />
    </AbsoluteFill>
  );
};

export const Phase20CVsPhase20BAB720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const halfW = Math.floor(width / 2);
  const f = Math.min(PHASE20C_FRAMES - 1, frame);
  const tSec = f / PHASE20C_FPS;
  const s = PHASE20C_TELEMETRY[f];
  const midX = (s.hipsA[0] + s.hipsB[0]) * 0.5;
  const span = Math.hypot(s.hipsA[0] - s.hipsB[0], s.hipsA[2] - s.hipsB[2]);
  const camZ = Math.max(7.4, span * 1.45);
  const nearEv = PHASE20C_CONTACT_AUDIT.find((ev) => Math.abs(f - ev.intendedFrame) <= 4);

  const reviewBadge =
    f >= 77 && f <= 92
      ? '2.9s E2 Sweep'
      : f >= 114 && f <= 134
        ? '4.2s Pivot Guard'
        : f >= 190 && f <= 204
          ? '6.5s Close Guard'
          : nearEv
            ? `${nearEv.id} Clash`
            : '';

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a', flexDirection: 'row', display: 'flex'}}>
      <div style={{width: halfW, height, position: 'relative', borderRight: '2px solid #26344a'}}>
        <ThreeCanvas width={halfW} height={height} shadows dpr={1}>
          <CombatArenaStage camPos={[midX * 0.55, 2.38, camZ]} camTarget={[midX * 0.65, 0.96, 0.35]} fov={46} />
          <DuelActor
            glbPath={PHASE20B_ACTORS.fighterA.glbPath}
            startPos={PHASE20B_ACTORS.fighterA.startPos}
            startYaw={PHASE20B_ACTORS.fighterA.startYaw}
            timeSec={tSec}
            role="A"
            bladeLengthM={PHASE20B_ACTORS.fighterA.bladeLengthM}
            swordMode="legacy20b"
          />
          <DuelActor
            glbPath={PHASE20B_ACTORS.fighterB.glbPath}
            startPos={PHASE20B_ACTORS.fighterB.startPos}
            startYaw={PHASE20B_ACTORS.fighterB.startYaw}
            timeSec={tSec}
            role="B"
            bladeLengthM={PHASE20B_ACTORS.fighterB.bladeLengthM}
            swordMode="legacy20b"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            background: 'rgba(10,15,24,0.78)',
            border: '1px solid rgba(255,180,80,0.45)',
            borderRadius: 6,
            padding: '5px 10px',
            color: '#ffd089',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          BEFORE · PHASE 20B (f={f})
        </div>
      </div>

      <div style={{width: halfW, height, position: 'relative'}}>
        <ThreeCanvas width={halfW} height={height} shadows dpr={1}>
          <CombatArenaStage camPos={[midX * 0.55, 2.38, camZ]} camTarget={[midX * 0.65, 0.96, 0.35]} fov={46} />
          <DuelActor
            glbPath={PHASE20C_ACTORS.fighterA.glbPath}
            startPos={PHASE20C_ACTORS.fighterA.startPos}
            startYaw={PHASE20C_ACTORS.fighterA.startYaw}
            timeSec={tSec}
            role="A"
            bladeLengthM={PHASE20C_ACTORS.fighterA.bladeLengthM}
            swordMode="corrected"
          />
          <DuelActor
            glbPath={PHASE20C_ACTORS.fighterB.glbPath}
            startPos={PHASE20C_ACTORS.fighterB.startPos}
            startYaw={PHASE20C_ACTORS.fighterB.startYaw}
            timeSec={tSec}
            role="B"
            bladeLengthM={PHASE20C_ACTORS.fighterB.bladeLengthM}
            swordMode="corrected"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            background: 'rgba(10,15,24,0.78)',
            border: '1px solid rgba(80,220,160,0.48)',
            borderRadius: 6,
            padding: '5px 10px',
            color: '#86efac',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          <span>AFTER · PHASE 20C {reviewBadge ? `[${reviewBadge}]` : ''}</span>
          <span>
            f={f}/299 ({tSec.toFixed(2)}s)
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const INSPECT_WINDOWS = [
  {label: 'E1 · Dash Slash & Evade (0.25x)', fStart: 27, fEnd: 33, camOffset: [0.3, 1.35, 3.85] as const},
  {label: 'C1 · High Diagonal vs Parry (0.25x)', fStart: 42, fEnd: 48, camOffset: [0.45, 1.15, 3.6] as const},
  {label: 'C2 · Low Riposte vs Parry (0.25x)', fStart: 60, fEnd: 66, camOffset: [-0.35, 1.05, 3.55] as const},
  {label: '2.9s Review · E2 Horizontal Sweep (0.5x)', fStart: 78, fEnd: 90, camOffset: [0.2, 1.55, 4.15] as const},
  {label: '4.2s Review · 180° Pivot Guard', fStart: 115, fEnd: 131, camOffset: [-0.25, 1.35, 4.35] as const},
  {label: 'C3 · Aerial Overhead vs Roof Parry (0.25x)', fStart: 153, fEnd: 159, camOffset: [0.35, 1.3, 3.95] as const},
  {label: 'C4 · Rising Slash vs Mid Parry (0.25x)', fStart: 185, fEnd: 191, camOffset: [0.3, 1.05, 3.55] as const},
  {label: '6.5s Review · Close Guard & Cross Windup', fStart: 192, fEnd: 204, camOffset: [0.4, 1.15, 3.65] as const},
  {label: 'C5 · Cross Slash vs Block (0.25x)', fStart: 209, fEnd: 215, camOffset: [-0.3, 1.05, 3.55] as const},
  {label: 'C6 · Linear Thrust vs Cleave (0.25x)', fStart: 255, fEnd: 261, camOffset: [0.35, 1.1, 3.7] as const},
] as const;

export const MinecraftCombat20CContactInspect720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const winLen = 24;
  const winIdx = Math.min(INSPECT_WINDOWS.length - 1, Math.floor(frame / winLen));
  const localF = frame - winIdx * winLen;
  const win = INSPECT_WINDOWS[winIdx];
  const simFrame = win.fStart + (localF / (winLen - 1)) * (win.fEnd - win.fStart);
  const f0 = Math.min(PHASE20C_TELEMETRY.length - 1, Math.max(0, Math.floor(simFrame)));
  const s = PHASE20C_TELEMETRY[f0];
  const midX = (s.hipsA[0] + s.hipsB[0]) * 0.5;
  const midY = (s.hipsA[1] + s.hipsB[1]) * 0.5 + 0.55;
  const midZ = (s.hipsA[2] + s.hipsB[2]) * 0.5;
  const timeSec = simFrame / PHASE20C_FPS;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas width={width} height={height} shadows dpr={1}>
        <CombatArenaStage
          camPos={[midX + win.camOffset[0], midY + win.camOffset[1] * 0.55, midZ + win.camOffset[2]]}
          camTarget={[midX, midY, midZ + 0.1]}
          fov={42}
        />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterA.glbPath}
          startPos={PHASE20C_ACTORS.fighterA.startPos}
          startYaw={PHASE20C_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
          bladeLengthM={PHASE20C_ACTORS.fighterA.bladeLengthM}
          swordMode="corrected"
        />
        <DuelActor
          glbPath={PHASE20C_ACTORS.fighterB.glbPath}
          startPos={PHASE20C_ACTORS.fighterB.startPos}
          startYaw={PHASE20C_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
          bladeLengthM={PHASE20C_ACTORS.fighterB.bladeLengthM}
          swordMode="corrected"
        />
      </ThreeCanvas>
      <Phase20CHud frameFloat={simFrame} modeTag="PHASE 20C · SLOW-MO CONTACT INSPECT" extraLabel={win.label} showTrajectoryHud />
    </AbsoluteFill>
  );
};
