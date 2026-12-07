/**
 * Phase 20B — Combat Motion Realism & Contact Polish
 *
 * Strictly motion-only deliverables + separate collision-debug & before/after A/B views:
 *   1. `MinecraftCombatPolish20BFixed1080p`      (1920x1080, 300f, fixed diagnostic full-body camera, motion-only)
 *   2. `MinecraftCombatPolish20BCinematic1080p`  (1920x1080, 300f, cinematic tracking camera, NO shake/blur/VFX)
 *   3. `MinecraftCombatPolish20BHalfSpeed720p`   (1280x720,  600f, 0.5x half-speed subframe contact inspection)
 *   4. `MinecraftCombatPolish20BDebug720p`       (1280x720,  300f, separate collision proxies + trajectories + stance rings)
 *   5. `Phase20BVsPhase20AAB720p`               (1280x720,  300f, Before [Phase 20A] vs After [Phase 20B] split-screen)
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {createPortal, useThree} from '@react-three/fiber';
import {
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GridHelper,
  Group,
  LineBasicMaterial,
  LineSegments,
  LoopOnce,
  NearestFilter,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  PHASE20_ACTORS,
} from './animation/phase20Choreography';
import {
  PHASE20B_ACTORS,
  PHASE20B_CONTACT_AUDIT,
  PHASE20B_FOOTWORK_METRICS,
  PHASE20B_FPS,
  PHASE20B_STORYBOARD_ACTS,
  PHASE20B_TELEMETRY,
} from './animation/phase20bChoreography';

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

const Phase20BActor: React.FC<{
  glbPath: string;
  startPos: readonly [number, number, number];
  startYaw: number;
  timeSec: number;
  role: 'A' | 'B';
}> = ({glbPath, startPos, startYaw, timeSec, role}) => {
  const {advance} = useThree();
  const entry = useMemo(() => getOrLoadGlb(glbPath), [glbPath]);
  const [loaded, setLoaded] = useState<GLTF | null>(entry.gltf);
  const [failed, setFailed] = useState(entry.failed);
  const handleRef = useRef<number | null>(null);
  const paintedRef = useRef(false);

  if (!loaded && !failed && handleRef.current === null) {
    handleRef.current = delayRender(`Load Phase 20B ${glbPath}`);
  }

  useEffect(() => {
    if (entry.gltf) {
      if (!loaded) setLoaded(entry.gltf);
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
  }, [entry, loaded]);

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
      {actor.weaponRNode &&
        createPortal(
          <PlaceholderSword
            bladeColor={role === 'A' ? '#6b85ab' : '#9c4c59'}
            guardColor={role === 'A' ? '#d9a43d' : '#c95c38'}
            bladeLen={role === 'A' ? 1.12 : 0.90}
          />,
          actor.weaponRNode,
        )}
    </group>
  );
};

/** Helper to draw a wireframe cylinder oriented cleanly from `p0` to `p1`. */
const ProxySegmentCapsule: React.FC<{
  p0: readonly [number, number, number];
  p1: readonly [number, number, number];
  radius: number;
  color: string;
  opacity?: number;
}> = ({p0, p1, radius, color, opacity = 0.65}) => {
  const {mid, quat, len} = useMemo(() => {
    const a = new Vector3(...p0);
    const b = new Vector3(...p1);
    const dir = b.clone().sub(a);
    const length = Math.max(0.01, dir.length());
    const midpoint = a.clone().lerp(b, 0.5);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    return {mid: midpoint, quat: q, len: length};
  }, [p0, p1]);

  return (
    <mesh position={mid} quaternion={quat} renderOrder={7}>
      <cylinderGeometry args={[radius, radius, len, 10, 1, true]} />
      <meshBasicMaterial color={color} wireframe transparent opacity={opacity} />
    </mesh>
  );
};

/** Separate Collision, Trajectory, Intended/Measured Contact & Stance Debug Visualization. */
const Phase20BDebugOverlayLayer: React.FC<{frameIdx: number}> = ({frameIdx}) => {
  const s = PHASE20B_TELEMETRY[Math.min(PHASE20B_TELEMETRY.length - 1, Math.max(0, frameIdx))];

  const ribbonGeomA = useMemo(() => {
    const f0 = Math.max(0, frameIdx - 5);
    const pts: number[] = [];
    const idx: number[] = [];
    let count = 0;
    for (let f = f0; f <= frameIdx; f++) {
      const sp = PHASE20B_TELEMETRY[f];
      pts.push(sp.guardA[0], sp.guardA[1], sp.guardA[2], sp.tipA[0], sp.tipA[1], sp.tipA[2]);
      if (count > 0) {
        const b = (count - 1) * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      count++;
    }
    if (idx.length === 0) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    g.setIndex(idx);
    return g;
  }, [frameIdx]);

  const ribbonGeomB = useMemo(() => {
    const f0 = Math.max(0, frameIdx - 5);
    const pts: number[] = [];
    const idx: number[] = [];
    let count = 0;
    for (let f = f0; f <= frameIdx; f++) {
      const sp = PHASE20B_TELEMETRY[f];
      pts.push(sp.guardB[0], sp.guardB[1], sp.guardB[2], sp.tipB[0], sp.tipB[1], sp.tipB[2]);
      if (count > 0) {
        const b = (count - 1) * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      count++;
    }
    if (idx.length === 0) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    g.setIndex(idx);
    return g;
  }, [frameIdx]);

  // Ground XZ root path history lines
  const rootLines = useMemo(() => {
    const vertsA: number[] = [];
    const vertsB: number[] = [];
    for (let f = 1; f <= frameIdx; f++) {
      const p0 = PHASE20B_TELEMETRY[f - 1];
      const p1 = PHASE20B_TELEMETRY[f];
      vertsA.push(p0.hipsA[0], 0.015, p0.hipsA[2], p1.hipsA[0], 0.015, p1.hipsA[2]);
      vertsB.push(p0.hipsB[0], 0.015, p0.hipsB[2], p1.hipsB[0], 0.015, p1.hipsB[2]);
    }
    const gA = new BufferGeometry();
    gA.setAttribute('position', new BufferAttribute(new Float32Array(vertsA), 3));
    const gB = new BufferGeometry();
    gB.setAttribute('position', new BufferAttribute(new Float32Array(vertsB), 3));
    return {
      lineA: new LineSegments(gA, new LineBasicMaterial({color: '#60a5fa'})),
      lineB: new LineSegments(gB, new LineBasicMaterial({color: '#f87171'})),
    };
  }, [frameIdx]);

  const activeContacts = PHASE20B_CONTACT_AUDIT.filter((ev) => Math.abs(frameIdx - ev.intendedFrame) <= 5);

  return (
    <group>
      {/* Head sphere proxies (r = 0.22 m) & Torso capsule proxies (r = 0.18 m) */}
      <mesh position={[s.headCtrA[0], s.headCtrA[1], s.headCtrA[2]]} renderOrder={6}>
        <sphereGeometry args={[0.22, 12, 8]} />
        <meshBasicMaterial color="#60a5fa" wireframe transparent opacity={0.45} />
      </mesh>
      <mesh position={[s.headCtrB[0], s.headCtrB[1], s.headCtrB[2]]} renderOrder={6}>
        <sphereGeometry args={[0.22, 12, 8]} />
        <meshBasicMaterial color="#f87171" wireframe transparent opacity={0.45} />
      </mesh>
      <ProxySegmentCapsule p0={s.torA0} p1={s.torA1} radius={0.18} color="#60a5fa" opacity={0.42} />
      <ProxySegmentCapsule p0={s.torB0} p1={s.torB1} radius={0.18} color="#f87171" opacity={0.42} />

      {/* Weapon collision proxies (guard -> tip) */}
      <ProxySegmentCapsule p0={s.guardA} p1={s.tipA} radius={0.035} color={s.isClash ? '#facc15' : '#38bdf8'} opacity={0.82} />
      <ProxySegmentCapsule p0={s.guardB} p1={s.tipB} radius={0.030} color={s.isClash ? '#facc15' : '#fb7185'} opacity={0.82} />

      {/* Swept weapon trajectory ribbons */}
      {ribbonGeomA && (
        <mesh geometry={ribbonGeomA} renderOrder={5}>
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.34} side={DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {ribbonGeomB && (
        <mesh geometry={ribbonGeomB} renderOrder={5}>
          <meshBasicMaterial color="#fb7185" transparent opacity={0.34} side={DoubleSide} depthWrite={false} />
        </mesh>
      )}

      {/* Ground root paths */}
      {frameIdx > 0 && <primitive object={rootLines.lineA} />}
      {frameIdx > 0 && <primitive object={rootLines.lineB} />}

      {/* Foot stance rings (bright when sole <= 0.035m & grounded; dim when lifted/airborne) */}
      {[
        {pos: s.footLA, gnd: s.footGroundedA[0], col: '#60a5fa'},
        {pos: s.footRA, gnd: s.footGroundedA[1], col: '#60a5fa'},
        {pos: s.footLB, gnd: s.footGroundedB[0], col: '#f87171'},
        {pos: s.footRB, gnd: s.footGroundedB[1], col: '#f87171'},
      ].map((ft, idx) => (
        <mesh key={idx} position={[ft.pos[0], 0.012, ft.pos[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <ringGeometry args={[0.10, 0.14, 18]} />
          <meshBasicMaterial color={ft.gnd ? ft.col : '#475569'} transparent opacity={ft.gnd ? 0.92 : 0.25} side={DoubleSide} />
        </mesh>
      ))}

      {/* Intended (amber wireframe) vs Measured closest-approach (emerald solid) contact markers */}
      {activeContacts.map((ev) => (
        <group key={ev.id}>
          <mesh position={[ev.intendedPoint[0], ev.intendedPoint[1], ev.intendedPoint[2]]} renderOrder={8}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#f59e0b" wireframe />
          </mesh>
          <mesh position={[ev.measuredPoint[0], ev.measuredPoint[1], ev.measuredPoint[2]]} renderOrder={9}>
            <sphereGeometry args={[0.055, 12, 10]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Smooth 180-deg-rule-safe camera framing on the +Z side (NO shake, NO motion blur). */
function computePolishCamera(frameFloat: number): {
  pos: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  shotLabel: string;
} {
  const idx0 = Math.min(PHASE20B_TELEMETRY.length - 1, Math.max(0, Math.floor(frameFloat)));
  const idx1 = Math.min(PHASE20B_TELEMETRY.length - 1, idx0 + 1);
  const frac = Math.max(0, Math.min(1, frameFloat - idx0));
  const s0 = PHASE20B_TELEMETRY[idx0];
  const s1 = PHASE20B_TELEMETRY[idx1];

  const lerp3 = (a: readonly [number, number, number], b: readonly [number, number, number]) => [
    a[0] + (b[0] - a[0]) * frac,
    a[1] + (b[1] - a[1]) * frac,
    a[2] + (b[2] - a[2]) * frac,
  ];
  const hA = lerp3(s0.hipsA, s1.hipsA);
  const hB = lerp3(s0.hipsB, s1.hipsB);
  const midX = (hA[0] + hB[0]) * 0.5;
  const midY = (hA[1] + hB[1]) * 0.5 + 0.44;
  const midZ = (hA[2] + hB[2]) * 0.5;
  const span = Math.max(1.75, Math.hypot(hA[0] - hB[0], hA[2] - hB[2]));

  let dx = 0.65, dy = 1.25, dz = Math.max(4.45, span * 1.12), fov = 44;
  let shotLabel = 'Shot 1 · Engagement Approach';

  if (frameFloat < 36) {
    dx = -0.35 + (frameFloat / 36) * 0.85;
    dy = 1.18;
    dz = 4.65;
    shotLabel = 'Shot 1 · Motivated Dash & Sidestep';
  } else if (frameFloat < 84) {
    dx = 0.72;
    dy = 0.92;
    dz = 3.65;
    fov = 40;
    shotLabel = 'Shot 2 · Causal Three-Beat Exchange';
  } else if (frameFloat < 126) {
    dx = -0.42;
    dy = 1.52;
    dz = 4.95;
    fov = 45;
    shotLabel = 'Shot 3 · Low Duck & Stepping Switch';
  } else if (frameFloat < 189) {
    const u = (frameFloat - 126) / 63;
    dx = -0.50 + u * 1.15;
    dy = 0.62 + Math.sin(u * Math.PI) * 0.25;
    dz = 4.40;
    fov = 46;
    shotLabel = 'Shot 4 · Ballistic Aerial Cleave & Squat';
  } else if (frameFloat < 252) {
    dx = 0.45;
    dy = 1.05;
    dz = 3.55;
    fov = 40;
    shotLabel = 'Shot 5 · Clean Counter Combination';
  } else {
    dx = 0.25;
    dy = 0.88;
    dz = 3.70 + Math.max(0, (frameFloat - 262) / 37) * 0.85;
    fov = 41;
    shotLabel = 'Shot 6 · Causal Clash & Recoil Stances';
  }

  return {
    pos: [midX + dx, Math.max(1.05, midY + dy * 0.7), midZ + dz],
    target: [midX, Math.max(0.75, midY), midZ + 0.15],
    fov,
    shotLabel,
  };
}

const HudBar: React.FC<{
  frameIdx: number;
  modeTag: string;
  shotLabel: string;
  showContactBadge?: boolean;
  showDebugStats?: boolean;
}> = ({frameIdx, modeTag, shotLabel, showContactBadge = true, showDebugStats = false}) => {
  const act =
    PHASE20B_STORYBOARD_ACTS.find((a) => frameIdx >= a.startFrame && frameIdx <= a.endFrame) ??
    PHASE20B_STORYBOARD_ACTS[PHASE20B_STORYBOARD_ACTS.length - 1];
  const nearEv = PHASE20B_CONTACT_AUDIT.find((ev) => Math.abs(frameIdx - ev.intendedFrame) <= 3);

  return (
    <div style={{position: 'absolute', top: 14, left: 18, right: 18, display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'none', fontFamily: 'Inter, system-ui, sans-serif'}}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(10, 15, 24, 0.72)',
          border: '1px solid rgba(110, 165, 255, 0.28)',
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
          {showContactBadge && nearEv && (
            <span style={{marginLeft: 12, color: nearEv.pass ? '#86efac' : '#fca5a5', fontSize: 12}}>
              [{nearEv.id} swept={nearEv.sweptBladeDistM}m @ f={nearEv.sweptClosestFrame} clr=+{nearEv.minWeaponToBodyClearanceM}m]
            </span>
          )}
        </div>
        <div style={{color: '#93a7c4', fontSize: 12}}>
          {shotLabel} · f={frameIdx}/299 ({(frameIdx / PHASE20B_FPS).toFixed(2)}s)
        </div>
      </div>

      {showDebugStats && (
        <div
          style={{
            display: 'flex',
            gap: 14,
            background: 'rgba(10, 15, 24, 0.78)',
            border: '1px solid rgba(52, 211, 153, 0.28)',
            borderRadius: 6,
            padding: '5px 12px',
            color: '#cbd5e1',
            fontSize: 11,
          }}
        >
          <span>GlobalBodyPen: {PHASE20B_FOOTWORK_METRICS.globalBodyPenetrationFramesA + PHASE20B_FOOTWORK_METRICS.globalBodyPenetrationFramesB}</span>
          <span>MinBodyClr: +{Math.min(PHASE20B_FOOTWORK_METRICS.minGlobalBodyClearanceA_M, PHASE20B_FOOTWORK_METRICS.minGlobalBodyClearanceB_M).toFixed(3)}m</span>
          <span>RootAccelXZ: A={PHASE20B_FOOTWORK_METRICS.maxRootAccelXZA_Mps2} B={PHASE20B_FOOTWORK_METRICS.maxRootAccelXZB_Mps2} m/s²</span>
          <span>MaxKnee: A={PHASE20B_FOOTWORK_METRICS.kneeAngleRangeA_Deg[1]}° B={PHASE20B_FOOTWORK_METRICS.kneeAngleRangeB_Deg[1]}°</span>
          <span>GroundedSoleMax: A={PHASE20B_FOOTWORK_METRICS.maxGroundedSoleA_M}m B={PHASE20B_FOOTWORK_METRICS.maxGroundedSoleB_M}m</span>
          <span>AerialVxSpread: {PHASE20B_FOOTWORK_METRICS.aerialPreContactVxSpread_Mps} m/s</span>
        </div>
      )}
    </div>
  );
};

const BasePhase20BScene: React.FC<{
  cameraMode: 'fixed' | 'cinematic';
  speedScale?: number;
  showDebug?: boolean;
  modeTag: string;
}> = ({cameraMode, speedScale = 1, showDebug = false, modeTag}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const frameFloat = Math.min(299, frame * speedScale);
  const frameIdx = Math.min(299, Math.round(frameFloat));
  const timeSec = frameFloat / PHASE20B_FPS;

  const cam =
    cameraMode === 'fixed'
      ? {
          pos: [0, 2.38, 6.35] as const,
          target: [0, 0.96, 0.35] as const,
          fov: 45,
          shotLabel: 'Fixed Full-Body Camera',
        }
      : computePolishCamera(frameFloat);

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a'}}>
      <ThreeCanvas width={width} height={height} shadows dpr={1}>
        <CombatArenaStage camPos={cam.pos} camTarget={cam.target} fov={cam.fov} />
        <Phase20BActor
          glbPath={PHASE20B_ACTORS.fighterA.glbPath}
          startPos={PHASE20B_ACTORS.fighterA.startPos}
          startYaw={PHASE20B_ACTORS.fighterA.startYaw}
          timeSec={timeSec}
          role="A"
        />
        <Phase20BActor
          glbPath={PHASE20B_ACTORS.fighterB.glbPath}
          startPos={PHASE20B_ACTORS.fighterB.startPos}
          startYaw={PHASE20B_ACTORS.fighterB.startYaw}
          timeSec={timeSec}
          role="B"
        />
        {showDebug && <Phase20BDebugOverlayLayer frameIdx={frameIdx} />}
      </ThreeCanvas>
      <HudBar frameIdx={frameIdx} modeTag={modeTag} shotLabel={cam.shotLabel} showDebugStats={showDebug} />
    </AbsoluteFill>
  );
};

export const MinecraftCombatPolish20BFixed1080p: React.FC = () => (
  <BasePhase20BScene cameraMode="fixed" modeTag="PHASE 20B · FIXED FULL-BODY MOTION-ONLY" />
);

export const MinecraftCombatPolish20BCinematic1080p: React.FC = () => (
  <BasePhase20BScene cameraMode="cinematic" modeTag="PHASE 20B · CINEMATIC MOTION-ONLY" />
);

export const MinecraftCombatPolish20BHalfSpeed720p: React.FC = () => (
  <BasePhase20BScene cameraMode="fixed" speedScale={0.5} modeTag="PHASE 20B · 0.5x HALF-SPEED REVIEW" />
);

export const MinecraftCombatPolish20BDebug720p: React.FC = () => (
  <BasePhase20BScene cameraMode="fixed" showDebug modeTag="PHASE 20B · COLLISION & STANCE DEBUG" />
);

export const Phase20BVsPhase20AAB720p: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const halfW = Math.floor(width / 2);
  const f = Math.min(299, frame);
  const tSec = f / PHASE20B_FPS;
  const nearEv = PHASE20B_CONTACT_AUDIT.find((ev) => Math.abs(f - ev.intendedFrame) <= 3);

  return (
    <AbsoluteFill style={{backgroundColor: '#0d121a', flexDirection: 'row', display: 'flex'}}>
      <div style={{width: halfW, height, position: 'relative', borderRight: '2px solid #26344a'}}>
        <ThreeCanvas width={halfW} height={height} shadows dpr={1}>
          <CombatArenaStage camPos={[0, 2.38, 6.20]} camTarget={[0, 0.96, 0.30]} fov={46} />
          <Phase20BActor
            glbPath={PHASE20_ACTORS.fighterA.glbPath}
            startPos={PHASE20_ACTORS.fighterA.startPos}
            startYaw={PHASE20_ACTORS.fighterA.startYaw}
            timeSec={tSec}
            role="A"
          />
          <Phase20BActor
            glbPath={PHASE20_ACTORS.fighterB.glbPath}
            startPos={PHASE20_ACTORS.fighterB.startPos}
            startYaw={PHASE20_ACTORS.fighterB.startYaw}
            timeSec={tSec}
            role="B"
          />
        </ThreeCanvas>
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            background: 'rgba(10,15,24,0.78)',
            border: '1px solid rgba(255,180,80,0.4)',
            borderRadius: 6,
            padding: '5px 10px',
            color: '#ffd089',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          BEFORE · PHASE 20A BASELINE (f={f})
        </div>
      </div>

      <div style={{width: halfW, height, position: 'relative'}}>
        <ThreeCanvas width={halfW} height={height} shadows dpr={1}>
          <CombatArenaStage camPos={[0, 2.38, 6.35]} camTarget={[0, 0.96, 0.35]} fov={46} />
          <Phase20BActor
            glbPath={PHASE20B_ACTORS.fighterA.glbPath}
            startPos={PHASE20B_ACTORS.fighterA.startPos}
            startYaw={PHASE20B_ACTORS.fighterA.startYaw}
            timeSec={tSec}
            role="A"
          />
          <Phase20BActor
            glbPath={PHASE20B_ACTORS.fighterB.glbPath}
            startPos={PHASE20B_ACTORS.fighterB.startPos}
            startYaw={PHASE20B_ACTORS.fighterB.startYaw}
            timeSec={tSec}
            role="B"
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
            border: '1px solid rgba(80,220,160,0.45)',
            borderRadius: 6,
            padding: '5px 10px',
            color: '#86efac',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          <span>AFTER · PHASE 20B POLISHED {nearEv ? `[${nearEv.id} clr=+${nearEv.minWeaponToBodyClearanceM}m]` : ''}</span>
          <span>
            f={f}/299 ({tSec.toFixed(2)}s)
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
