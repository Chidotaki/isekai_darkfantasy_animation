/**
 * Phase 16 (Combat Rework): Full Pixel-Art Weapons & Stylized Pixel Chain
 *
 * Implements Option A/C ("2.5D pixel weapon planes + stylized pixel chain"):
 *   - `DuelPixelCleaver`: Multi-plane anti-edge-vanish pixel notched cleavers with state swaps
 *     (`idle` / `swing` smear / `clash` rim flash) driven by baked tip velocity & hit-stop flags.
 *   - `DuelPixelSickle`: Multi-plane pixel mantis sickles (`idle` / `swing` smear / `clash` flash).
 *   - `DuelPixelChain`: 12-node camera-facing pixel chain sprites linked by slim dark-ink strokes,
 *     automatically swapping to spark-edged whip links during high whip velocity.
 *   - Also supports `mode="placeholder"` (flat unlit proxy bars) for Pass 1 Motion-Only evaluation.
 *
 * Uses per-WebGLRenderer Texture caching + Remotion `delayRender`/`continueRender` so multi-canvas
 * views (ReviewSheet / Side-by-Side A/B) render crisply on every frame with zero blank frames.
 */
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {continueRender, delayRender, staticFile} from 'remotion';
import {
  ClampToEdgeWrapping,
  DoubleSide,
  Group,
  NearestFilter,
  Quaternion,
  SRGBColorSpace,
  Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';
import {computeFlexibleChainLinks} from '../animation/tengenDuelKinematics';

export type DuelWeaponMode = 'placeholder' | 'pixel-v2' | 'pixel-final';

type CachedImageEntry = {
  image: HTMLImageElement | null;
  failed: boolean;
  readonly promise: Promise<HTMLImageElement | null>;
};

const imageCache = new Map<string, CachedImageEntry>();
const glTexCache = new WeakMap<WebGLRenderer, Map<string, Texture>>();

function getOrLoadPixelImage(imageFile: string): CachedImageEntry {
  const existing = imageCache.get(imageFile);
  if (existing) return existing;

  const url = staticFile(imageFile);
  let resolvePromise!: (img: HTMLImageElement | null) => void;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    resolvePromise = resolve;
  });
  const entry: CachedImageEntry = {image: null, failed: false, promise};
  imageCache.set(imageFile, entry);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    entry.image = img;
    resolvePromise(img);
  };
  img.onerror = () => {
    entry.failed = true;
    resolvePromise(null);
  };
  img.src = url;
  return entry;
}

function getPixelTexture(gl: WebGLRenderer, imageFile: string, img: HTMLImageElement): Texture {
  let ctxMap = glTexCache.get(gl);
  if (!ctxMap) {
    ctxMap = new Map<string, Texture>();
    glTexCache.set(gl, ctxMap);
  }
  const existing = ctxMap.get(imageFile);
  if (existing) return existing;

  const tex = new Texture(img);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.needsUpdate = true;
  ctxMap.set(imageFile, tex);
  return tex;
}

export function usePixelWeaponTexture(imageFile: string | null): {
  readonly texture: Texture | null;
  readonly aspect: number;
} {
  const {gl} = useThree();
  const entry = imageFile ? getOrLoadPixelImage(imageFile) : null;
  const readyImg = entry?.image ?? null;
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!imageFile) return;
    const e = getOrLoadPixelImage(imageFile);
    if (e.image || e.failed) return;

    let cancelled = false;
    const handle = delayRender(`Load pixel weapon sprite: ${imageFile}`);
    e.promise.then(() => {
      if (!cancelled) forceTick((v) => v + 1);
      continueRender(handle);
    });
    return () => {
      cancelled = true;
    };
  }, [imageFile]);

  return useMemo(() => {
    if (!imageFile || !readyImg) return {texture: null, aspect: 2.5};
    const tex = getPixelTexture(gl, imageFile, readyImg);
    return {
      texture: tex,
      aspect: readyImg.width / Math.max(1, readyImg.height),
    };
  }, [gl, imageFile, readyImg]);
}

const _qParent = new Quaternion();
const _vToCam = new Vector3();
const _vGripPos = new Vector3();

/**
 * Single crisp pixel weapon plane anchored at wrist grip `[0,0,0]` -> `+Z`,
 * rolling strictly around the blade `+Z` axis toward the camera so it never vanishes edge-on
 * and never splits into double-plane "clamshell" silhouettes.
 */
const AxialPixelBlade: React.FC<{
  readonly centerZ: number;
  readonly yOffset?: number;
  readonly length: number;
  readonly height: number;
  readonly texture: Texture | null;
  readonly smearTexture?: Texture | null;
  readonly renderOrder?: number;
}> = ({
  centerZ,
  yOffset = 0,
  length,
  height,
  texture,
  smearTexture = null,
  renderOrder = 3,
}) => {
  const grpRef = useRef<Group | null>(null);
  const {camera} = useThree();

  const updateAxialRoll = (cam: {position: Vector3}) => {
    const grp = grpRef.current;
    const parent = grp?.parent;
    if (!grp || !parent) return;
    parent.updateWorldMatrix(true, false);
    parent.getWorldQuaternion(_qParent);
    parent.getWorldPosition(_vGripPos);
    _vToCam.subVectors(cam.position, _vGripPos).applyQuaternion(_qParent.invert());
    const cx = _vToCam.x;
    const cy = _vToCam.y;
    if (cx * cx + cy * cy > 1e-6) {
      const roll = Math.atan2(cx >= 0 ? cy : -cy, Math.abs(cx));
      grp.rotation.set(0, 0, roll);
    }
  };

  useLayoutEffect(() => {
    updateAxialRoll(camera);
  });

  useFrame(({camera: activeCam}) => {
    updateAxialRoll(activeCam);
  });

  if (!texture) return null;
  return (
    <group ref={grpRef}>
      <mesh position={[0, yOffset, centerZ]} rotation={[0, -Math.PI / 2, 0]} renderOrder={renderOrder}>
        <planeGeometry args={[length, height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.35}
          side={DoubleSide}
        />
      </mesh>
      {smearTexture && (
        <group rotation={[-0.12, 0, 0]}>
          <mesh
            position={[0, yOffset - 0.03, centerZ]}
            rotation={[0, -Math.PI / 2, 0]}
            renderOrder={renderOrder - 1}
          >
            <planeGeometry args={[length * 1.05, height * 1.06]} />
            <meshBasicMaterial
              map={smearTexture}
              transparent
              opacity={0.36}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

const WEAPON_PATHS = {
  cleaverIdle: 'assets/pixel-weapons/pixel-cleaver-idle.png',
  cleaverSwing: 'assets/pixel-weapons/pixel-cleaver-swing.png',
  cleaverClash: 'assets/pixel-weapons/pixel-cleaver-clash.png',
  sickleIdle: 'assets/pixel-weapons/pixel-sickle-idle.png',
  sickleSwing: 'assets/pixel-weapons/pixel-sickle-swing.png',
  sickleClash: 'assets/pixel-weapons/pixel-sickle-clash.png',
  chainLink: 'assets/pixel-weapons/pixel-chain-link.png',
  chainWhip: 'assets/pixel-weapons/pixel-chain-whip.png',
} as const;

export type DuelPixelWeaponProps = {
  readonly side: 'R' | 'L';
  readonly mode: DuelWeaponMode;
  readonly tipSpeed: number;
  readonly isHitStop: boolean;
};

/**
 * 2.5D Pixel Notched Cleaver (`z = -0.18..+1.14`, exact CLEAVER_LOCAL alignment).
 * Uses 3 angular cross-planes around the `+Z` blade axis so the outlined pixel silhouette
 * never vanishes edge-on from top, side, or 3/4 cameras.
 */
export const DuelPixelCleaver: React.FC<DuelPixelWeaponProps> = ({
  side,
  mode,
  tipSpeed,
  isHitStop,
}) => {
  const isSwing = !isHitStop && tipSpeed > 0.23;
  const spriteKey =
    mode === 'placeholder'
      ? null
      : isHitStop
        ? WEAPON_PATHS.cleaverClash
        : isSwing
          ? WEAPON_PATHS.cleaverSwing
          : WEAPON_PATHS.cleaverIdle;

  const texMain = usePixelWeaponTexture(spriteKey);
  const texSmear = usePixelWeaponTexture(
    mode === 'pixel-final' && isSwing ? WEAPON_PATHS.cleaverSwing : null,
  );

  if (mode === 'placeholder') {
    return (
      <group name={`placeholder-cleaver-${side}`}>
        <mesh position={[0, 0.015, 0.48]}>
          <boxGeometry args={[0.026, 0.105, 1.24]} />
          <meshBasicMaterial color="#445269" />
        </mesh>
        <mesh position={[0, 0.06, 0.10]}>
          <boxGeometry args={[0.055, 0.13, 0.04]} />
          <meshBasicMaterial color="#c4943a" />
        </mesh>
      </group>
    );
  }

  const length = isSwing && mode === 'pixel-final' ? 1.40 : 1.32;
  const height = length / Math.max(0.5, texMain.aspect);

  return (
    <group name={`pixel-cleaver-${side}`}>
      <AxialPixelBlade
        centerZ={0.48}
        yOffset={0}
        length={length}
        height={height}
        texture={texMain.texture}
        smearTexture={mode === 'pixel-final' && isSwing ? texSmear.texture : null}
        renderOrder={3}
      />
    </group>
  );
};

/**
 * 2.5D Pixel Hooked Blood-Sickle (`z = -0.10..+0.84`, matching SICKLE_LOCAL reach).
 */
export const DuelPixelSickle: React.FC<DuelPixelWeaponProps> = ({
  side,
  mode,
  tipSpeed,
  isHitStop,
}) => {
  const isSwing = !isHitStop && tipSpeed > 0.19;
  const spriteKey =
    mode === 'placeholder'
      ? null
      : isHitStop
        ? WEAPON_PATHS.sickleClash
        : isSwing
          ? WEAPON_PATHS.sickleSwing
          : WEAPON_PATHS.sickleIdle;

  const texMain = usePixelWeaponTexture(spriteKey);
  const texSmear = usePixelWeaponTexture(
    mode === 'pixel-final' && isSwing ? WEAPON_PATHS.sickleSwing : null,
  );

  if (mode === 'placeholder') {
    return (
      <group name={`placeholder-sickle-${side}`}>
        <mesh position={[0, 0.05, 0.28]} rotation={[-0.20, 0, 0]}>
          <boxGeometry args={[0.024, 0.06, 0.42]} />
          <meshBasicMaterial color="#581a28" />
        </mesh>
        <mesh position={[0, 0.07, 0.64]} rotation={[0.42, 0, 0]}>
          <boxGeometry args={[0.022, 0.05, 0.34]} />
          <meshBasicMaterial color="#b82442" />
        </mesh>
      </group>
    );
  }

  const length = isSwing && mode === 'pixel-final' ? 1.02 : 0.94;
  const height = length / Math.max(0.5, texMain.aspect);
  const yOffset = isSwing ? 0.09 : 0.04;

  return (
    <group name={`pixel-sickle-${side}`}>
      <AxialPixelBlade
        centerZ={0.37}
        yOffset={yOffset}
        length={length}
        height={height}
        texture={texMain.texture}
        smearTexture={mode === 'pixel-final' && isSwing ? texSmear.texture : null}
        renderOrder={3}
      />
    </group>
  );
};

export type BillboardPixelPlaneProps = {
  readonly position: readonly [number, number, number];
  readonly width: number;
  readonly height: number;
  readonly texture: Texture | null;
  readonly spinZ?: number;
  readonly flipX?: boolean;
  readonly opacity?: number;
  readonly alphaTest?: number;
  readonly renderOrder?: number;
};

/**
 * Camera-facing pixel sprite plane updating in both `useLayoutEffect` and `useFrame`
 * so billboards never lag on shot cuts or single-frame stills (`ReviewSheet`).
 */
export const BillboardPixelPlane: React.FC<BillboardPixelPlaneProps> = ({
  position,
  width,
  height,
  texture,
  spinZ = 0,
  flipX = false,
  opacity = 1,
  alphaTest = 0.35,
  renderOrder = 4,
}) => {
  const grpRef = useRef<Group | null>(null);
  const {camera} = useThree();

  const syncOrientation = (cam: {quaternion: Quaternion}) => {
    const grp = grpRef.current;
    if (!grp) return;
    grp.quaternion.copy(cam.quaternion);
    if (spinZ !== 0) grp.rotateZ(spinZ);
  };

  useLayoutEffect(() => {
    syncOrientation(camera);
  });

  useFrame(({camera: activeCam}) => {
    syncOrientation(activeCam);
  });

  if (!texture) return null;
  return (
    <group ref={grpRef} position={[position[0], position[1], position[2]]}>
      <mesh scale={[flipX ? -1 : 1, 1, 1]} renderOrder={renderOrder}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={opacity}
          alphaTest={alphaTest}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};

export type DuelPixelChainProps = {
  readonly anchorR: readonly [number, number, number];
  readonly anchorL: readonly [number, number, number];
  readonly prevAnchorR: readonly [number, number, number];
  readonly prevAnchorL: readonly [number, number, number];
  readonly torsoCenter: readonly [number, number, number];
  readonly headCenter: readonly [number, number, number];
  readonly mode: DuelWeaponMode;
  readonly whipActive: boolean;
};

const UP_Y = new Vector3(0, 1, 0);

/**
 * Stylized 12-node pixel-art chain connecting Fighter A's cleaver pommels.
 * Renders thin flat proxy bars in Pass 1 (`placeholder`), and camera-facing pixel rings + slim dark ink links in Pass 2/Final.
 */
export const DuelPixelChain: React.FC<DuelPixelChainProps> = ({
  anchorR,
  anchorL,
  prevAnchorR,
  prevAnchorL,
  torsoCenter,
  headCenter,
  mode,
  whipActive,
}) => {
  const linkCount = 12;
  const texLink = usePixelWeaponTexture(
    mode === 'placeholder' ? null : whipActive ? WEAPON_PATHS.chainWhip : WEAPON_PATHS.chainLink,
  );

  const sol = useMemo(
    () =>
      computeFlexibleChainLinks(
        new Vector3(...anchorR),
        new Vector3(...anchorL),
        new Vector3(...prevAnchorR),
        new Vector3(...prevAnchorL),
        new Vector3(...torsoCenter),
        new Vector3(...headCenter),
        linkCount,
        2.00,
      ),
    [anchorR, anchorL, prevAnchorR, prevAnchorL, torsoCenter, headCenter],
  );

  const nodeSize = whipActive && mode === 'pixel-final' ? 0.135 : 0.115;

  return (
    <group name="pixel-connecting-chain">
      {sol.points.slice(0, linkCount).map((a, i) => {
        const b = sol.points[i + 1];
        const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
        const dir = new Vector3().subVectors(b, a);
        const len = Math.max(0.02, dir.length());
        dir.multiplyScalar(1 / len);
        const qSeg = new Quaternion().setFromUnitVectors(UP_Y, dir);

        if (mode === 'placeholder') {
          return (
            <mesh key={i} position={[mid.x, mid.y, mid.z]} quaternion={qSeg}>
              <boxGeometry args={[0.022, len * 1.05, 0.022]} />
              <meshBasicMaterial color="#68768c" />
            </mesh>
          );
        }

        return (
          <group key={i}>
            {/* Dark ink connector backbone linking adjacent pixel chain rings */}
            <mesh position={[mid.x, mid.y, mid.z]} quaternion={qSeg}>
              <boxGeometry args={[0.020, len * 0.96, 0.020]} />
              <meshBasicMaterial color={whipActive ? '#4a2e16' : '#1b202e'} />
            </mesh>
            <BillboardPixelPlane
              position={[mid.x, mid.y, mid.z]}
              width={nodeSize}
              height={nodeSize}
              texture={texLink.texture}
              spinZ={(i % 2) * 0.35}
              renderOrder={4}
            />
          </group>
        );
      })}
    </group>
  );
};
