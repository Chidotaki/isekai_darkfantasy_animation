import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, staticFile} from 'remotion';
import {
  AdditiveBlending,
  ClampToEdgeWrapping,
  DoubleSide,
  Euler,
  Group,
  NearestFilter,
  NormalBlending,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';

const _parentQuat = new Quaternion();
const _targetQuat = new Quaternion();
const _euler = new Euler();
const _worldPos = new Vector3();
import {PIXELFX_MANIFEST, type PixelFxId} from './pixelFxManifest';

type CachedImageEntry = {
  image: HTMLImageElement | null;
  failed: boolean;
  readonly promise: Promise<HTMLImageElement | null>;
};

const sheetImageCache = new Map<string, CachedImageEntry>();
const rendererTextureCache = new WeakMap<WebGLRenderer, Map<string, Texture>>();

function getOrLoadSheetImage(imageFile: string): CachedImageEntry {
  const existing = sheetImageCache.get(imageFile);
  if (existing) return existing;

  const url = staticFile(imageFile);
  let resolvePromise!: (img: HTMLImageElement | null) => void;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    resolvePromise = resolve;
  });

  const entry: CachedImageEntry = {
    image: null,
    failed: false,
    promise,
  };
  sheetImageCache.set(imageFile, entry);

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

function getPerContextTexture(
  gl: WebGLRenderer,
  imageFile: string,
  img: HTMLImageElement,
): Texture {
  let ctxMap = rendererTextureCache.get(gl);
  if (!ctxMap) {
    ctxMap = new Map<string, Texture>();
    rendererTextureCache.set(gl, ctxMap);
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

export type PixelFxOrientation = 'billboard' | 'cylindrical-billboard' | 'world';

export type PixelFxSpriteProps = {
  /** Verified PixelFX sprite sheet key from `PIXELFX_MANIFEST`. */
  readonly effectId: PixelFxId;
  /** Current absolute Remotion frame. */
  readonly frame: number;
  /** Composition FPS (default 30). */
  readonly fps?: number;
  /** Frame index when this effect starts playing (default 0). */
  readonly startFrame?: number;
  /** Playback speed multiplier relative to authored sheet fps (default 1). */
  readonly playbackSpeed?: number;
  /** Override manifest loop behavior (defaults to `meta.loop`). */
  readonly loop?: boolean;
  /** Hold final frame instead of hiding after a one-shot ends (default false). */
  readonly holdLastFrame?: boolean;
  /** Target world-space height in meters; width preserves aspect ratio automatically. */
  readonly worldHeight?: number;
  /** World-space origin position matching the sprite's authored PixelFX pivot. */
  readonly position?: readonly [number, number, number];
  /** World Euler rotation [x, y, z] used when orientation='world', or offset tilt. */
  readonly rotation?: readonly [number, number, number];
  /** Optional non-uniform scale around the sprite's authored pivot. */
  readonly scale?: number | readonly [number, number, number];
  /** Orientation behavior in 3D space (default 'cylindrical-billboard'). */
  readonly orientation?: PixelFxOrientation;
  /** Mirror horizontally around the authored pivot X. */
  readonly flipX?: boolean;
  /** Material opacity [0..1] (default 1). */
  readonly opacity?: number;
  /** Additive glow mode vs crisp normal alpha composite (default false). */
  readonly additive?: boolean;
  /** Optional tint multiplier (default '#ffffff'). */
  readonly tint?: string;
  /** Render order bias if needed around intersecting water/floor planes. */
  readonly renderOrder?: number;
};

/**
 * Deterministic, frame-accurate PixelFX sprite-sheet renderer for Three.js / R3F / Remotion.
 *
 * Key engineering invariants:
 * - Decodes each sprite-sheet PNG once globally and caches one `NearestFilter` `Texture`
 *   per WebGLRenderer context (`WeakMap`) so multi-viewport comparisons never conflict.
 * - Registers Remotion `delayRender` synchronously in `useState` until the image decodes,
 *   then triggers `advance(performance.now())` inside `useLayoutEffect` before calling
 *   `continueRender()` so Remotion's `frameloop="never"` snapshots the populated sprite.
 * - Updates only the 4 UV coordinates of its own local `PlaneGeometry` in `useLayoutEffect`.
 * - Offsets geometry vertices from `meta.pivot` so world `position` lands on exact contact origin.
 */
export const PixelFxSprite: React.FC<PixelFxSpriteProps> = ({
  effectId,
  frame,
  fps = 30,
  startFrame = 0,
  playbackSpeed = 1,
  loop,
  holdLastFrame = false,
  worldHeight = 2.6,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  orientation = 'cylindrical-billboard',
  flipX = false,
  opacity = 1,
  additive = false,
  tint = '#ffffff',
  renderOrder = 2,
}) => {
  const meta = PIXELFX_MANIFEST[effectId];
  const entry = useMemo(() => getOrLoadSheetImage(meta.imageFile), [meta.imageFile]);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(() => entry.image);
  const [loadFailed, setLoadFailed] = useState<boolean>(() => entry.failed);
  const [delayHandle] = useState<number | null>(() =>
    entry.image || entry.failed ? null : delayRender(`PixelFX:${effectId}`),
  );
  const resolvedRef = useRef(false);

  const {camera, gl, advance} = useThree();

  useEffect(() => {
    let cancelled = false;
    if (entry.image) {
      if (!loadedImg) setLoadedImg(entry.image);
      return;
    }
    if (entry.failed) {
      if (!loadFailed) setLoadFailed(true);
      if (delayHandle !== null && !resolvedRef.current) {
        resolvedRef.current = true;
        continueRender(delayHandle);
      }
      return;
    }

    entry.promise.then((img) => {
      if (cancelled) return;
      if (img) {
        setLoadedImg(img);
      } else {
        setLoadFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [entry, delayHandle, loadedImg, loadFailed]);

  const tex = useMemo(
    () => (loadedImg ? getPerContextTexture(gl, meta.imageFile, loadedImg) : null),
    [gl, meta.imageFile, loadedImg],
  );

  const shouldLoop = loop ?? meta.loop;
  const localTimeSec = ((frame - startFrame) / fps) * playbackSpeed;
  const rawSpriteIdx = Math.floor(localTimeSec * meta.fps);

  let visible = true;
  let spriteFrameIdx = rawSpriteIdx;
  if (rawSpriteIdx < 0) {
    visible = false;
    spriteFrameIdx = 0;
  } else if (shouldLoop) {
    spriteFrameIdx = ((rawSpriteIdx % meta.frameCount) + meta.frameCount) % meta.frameCount;
  } else if (rawSpriteIdx >= meta.frameCount) {
    if (holdLastFrame) {
      spriteFrameIdx = meta.frameCount - 1;
    } else {
      visible = false;
      spriteFrameIdx = meta.frameCount - 1;
    }
  }

  const [fw, fh] = meta.frameSize;
  const [sw, sh] = meta.sheetSize;
  const [ox, oy] = meta.pivot;
  const worldW = worldHeight * (fw / fh);
  const worldH = worldHeight;

  const pivotOffsetX = ((fw * 0.5 - ox) / fw) * worldW;
  const centerX = flipX ? -pivotOffsetX : pivotOffsetX;
  const centerY = ((oy - fh * 0.5) / fh) * worldH;

  const geometry = useMemo(() => new PlaneGeometry(worldW, worldH), [worldW, worldH]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const groupRef = useRef<Group | null>(null);

  useLayoutEffect(() => {
    const [fx, fy, cellW, cellH] = meta.frames[spriteFrameIdx];
    const epsU = 0.05 / sw;
    const epsV = 0.05 / sh;
    const u0 = fx / sw + epsU;
    const u1 = (fx + cellW) / sw - epsU;
    const vTop = 1 - fy / sh - epsV;
    const vBot = 1 - (fy + cellH) / sh + epsV;

    const leftU = flipX ? u1 : u0;
    const rightU = flipX ? u0 : u1;

    const uv = geometry.attributes.uv;
    uv.setXY(0, leftU, vTop);
    uv.setXY(1, rightU, vTop);
    uv.setXY(2, leftU, vBot);
    uv.setXY(3, rightU, vBot);
    uv.needsUpdate = true;

    const grp = groupRef.current;
    if (grp) {
      if (orientation === 'billboard') {
        if (grp.parent) {
          grp.parent.updateWorldMatrix(true, false);
          grp.parent.getWorldQuaternion(_parentQuat);
          grp.quaternion.copy(_parentQuat).invert().multiply(camera.quaternion);
        } else {
          grp.quaternion.copy(camera.quaternion);
        }
      } else if (orientation === 'cylindrical-billboard') {
        if (grp.parent) {
          grp.parent.updateWorldMatrix(true, false);
          grp.updateMatrixWorld(true);
          grp.getWorldPosition(_worldPos);
          const dx = camera.position.x - _worldPos.x;
          const dz = camera.position.z - _worldPos.z;
          _euler.set(rotation[0], Math.atan2(dx, dz), rotation[2]);
          _targetQuat.setFromEuler(_euler);
          grp.parent.getWorldQuaternion(_parentQuat);
          grp.quaternion.copy(_parentQuat).invert().multiply(_targetQuat);
        } else {
          const dx = camera.position.x - position[0];
          const dz = camera.position.z - position[2];
          grp.rotation.set(rotation[0], Math.atan2(dx, dz), rotation[2]);
        }
      } else {
        grp.rotation.set(rotation[0], rotation[1], rotation[2]);
      }
    }

    if ((tex || loadFailed) && delayHandle !== null && !resolvedRef.current) {
      // Force Remotion's frameloop="never" R3F renderer to draw the newly mounted sprite before screenshot capture
      if (tex) {
        advance(performance.now());
      }
      resolvedRef.current = true;
      continueRender(delayHandle);
    }
  }, [
    tex,
    loadFailed,
    delayHandle,
    advance,
    frame,
    spriteFrameIdx,
    flipX,
    geometry,
    meta.frames,
    sw,
    sh,
    orientation,
    camera.position.x,
    camera.position.y,
    camera.position.z,
    camera.quaternion.x,
    camera.quaternion.y,
    camera.quaternion.z,
    camera.quaternion.w,
    position[0],
    position[1],
    position[2],
    rotation[0],
    rotation[1],
    rotation[2],
  ]);

  if (!tex || !visible || opacity <= 0.005) return null;

  const scaleVec: readonly [number, number, number] =
    typeof scale === 'number' ? [scale, scale, scale] : scale;

  return (
    <group
      ref={groupRef}
      name={`pixelfx-${effectId}`}
      position={[position[0], position[1], position[2]]}
      scale={scaleVec}
    >
      <mesh
        position={[centerX, centerY, 0]}
        geometry={geometry}
        renderOrder={renderOrder}
      >
        <meshBasicMaterial
          map={tex}
          color={tint}
          transparent
          opacity={opacity}
          alphaTest={0.015}
          depthTest
          depthWrite={false}
          side={DoubleSide}
          blending={additive ? AdditiveBlending : NormalBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

export const PIXELFX_DEFAULT_UP = new Vector3(0, 1, 0);
