import {createContext, useContext, useEffect, useMemo, type ReactNode} from 'react';
import {BoxGeometry, Color, DataTexture, MeshStandardMaterial, NearestFilter, Quaternion, RepeatWrapping, RGBAFormat, SRGBColorSpace, Vector3} from 'three';

export type V3 = [number, number, number];
const colors = {
  skin: '#d8b395', skinShade: '#af8269', skinLight: '#dfbb9b',
  hair: '#171b22', hairEdge: '#272d35', eyes: '#424c52', white: '#dcded3',
  navy: '#293c53', lapel: '#374a60', trousers: '#353d45', shoes: '#20282c',
  sole: '#424747', tie: '#804748', brass: '#a99364', seat: '#456e6b',
  seatLight: '#547e78', piping: '#74928a', shell: '#243f40', cream: '#c6bd9e',
  trim: '#8c967e', steel: '#747e77', floor: '#424c4b', rubber: '#263536',
  curtain: '#a69873', phone: '#22323b', screen: '#9daeb0',
  brownHair: '#403229', darkHair: '#29282b', ceiling: '#b9b7a5', light: '#ead7b1',
  farPine: '#667f7a', mountain: '#91a9a6', field: '#8c9a70', road: '#6b7673',
  pine: '#536e58', leaf: '#738364', bark: '#655e4c', distant: '#94a594', hill: '#b1bbae',
};
export type Surface = keyof typeof colors;
type Resources = {geometry: BoxGeometry; materials: Record<Surface, MeshStandardMaterial>};
const Context = createContext<Resources | null>(null);

/** One tiny original, deterministic weave map; all meshes share geometry/materials. */
export const VoxelResources = ({children}: {children: ReactNode}) => {
  const resources = useMemo(() => {
    const bytes = new Uint8Array(16 * 16 * 4);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4;
      const value = 240 + ((x * 7 + y * 11 + (x % 3) * y) % 9);
      bytes.set([value, value, value, 255], i);
    }
    const texture = new DataTexture(bytes, 16, 16, RGBAFormat);
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = texture.minFilter = NearestFilter;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.needsUpdate = true;
    const materials = Object.fromEntries(Object.entries(colors).map(([id, color]) => [id,
      new MeshStandardMaterial({color: new Color(color), roughness: id === 'steel' ? .6 : .96,
        metalness: id === 'steel' || id === 'brass' ? .25 : 0,
        map: ['navy', 'lapel', 'trousers', 'seat', 'seatLight', 'floor', 'curtain'].includes(id) ? texture : null}),
    ])) as Resources['materials'];
    return {geometry: new BoxGeometry(1, 1, 1), materials, texture};
  }, []);
  useEffect(() => () => {
    resources.geometry.dispose();
    Object.values(resources.materials).forEach(material => material.dispose());
    resources.texture.dispose();
  }, [resources]);
  return <Context.Provider value={resources}>{children}</Context.Provider>;
};

export const Block = ({at, size, surface, rotate, shadow = true, quaternion}: {
  at: V3; size: V3; surface: Surface; rotate?: V3; shadow?: boolean; quaternion?: Quaternion;
}) => {
  const resources = useContext(Context)!;
  return <mesh geometry={resources.geometry} material={resources.materials[surface]} dispose={null}
    position={at} scale={size} rotation={rotate} quaternion={quaternion}
    castShadow={shadow} receiveShadow />;
};

/** Rigid segment in its parent's space: no frame integration, solver or physics. */
export const Segment = ({a, b, width, depth, surface}: {a: V3; b: V3; width: number; depth: number; surface: Surface}) => {
  const shape = useMemo(() => {
    const from = new Vector3(...a), to = new Vector3(...b);
    return {at: from.clone().add(to).multiplyScalar(.5).toArray() as V3,
      length: from.distanceTo(to), quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize())};
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <Block at={shape.at} size={[width, shape.length, depth]} surface={surface} quaternion={shape.quaternion}/>;
};
