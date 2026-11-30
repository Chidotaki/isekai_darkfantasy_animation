import {createContext, useContext, useEffect, useMemo, type ReactNode} from 'react';
import {BoxGeometry, DataTexture, MeshStandardMaterial, NearestFilter, RGBAFormat, SRGBColorSpace} from 'three';
import {Block} from './voxel';

type Identity = 'yuu' | 'kairyu';
type Paint = (rect: (x: number, y: number, w: number, h: number, color: string) => void) => void;
const skin = '#d8b395', shade = '#b88e74', navy = '#293c53', white = '#dcded3';
const hair = {yuu: '#171b22', kairyu: '#403229'};

/** Original 32px color maps. Top-down paint coordinates, flipped once for box UVs.
 * Fine features live on the existing box faces, never on floating decal geometry. */
function painted(paint: Paint) {
  const bytes = new Uint8Array(32 * 32 * 4);
  paint((x, y, w, h, color) => {
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    for (let row = y; row < y+h; row++) for (let col = x; col < x+w; col++) {
      if (col >= 0 && col < 32 && row >= 0 && row < 32) bytes.set([...rgb, 255], ((31-row)*32+col)*4);
    }
  });
  const map = new DataTexture(bytes, 32, 32, RGBAFormat);
  map.colorSpace = SRGBColorSpace; map.magFilter = map.minFilter = NearestFilter; map.needsUpdate = true;
  return new MeshStandardMaterial({map, roughness: .96});
}

function face(identity: Identity, blink: number, gaze: number, mouth: number) {
  return painted(r => {
    r(0,0,32,32,skin);
    r(0,0,32,6,hair[identity]);
    // Asymmetrical black fringe / restrained brown side part, painted into one cube.
    const lengths = identity === 'yuu' ? [5,8,10,7,5,4,3,4] : [3,4,5,6,5,4,3,3];
    lengths.forEach((length,i) => r(i*4,4,4,length,hair[identity]));
    r(0,10,2,9,hair[identity]); r(30,8,2,11,hair[identity]);
    for (const x of [6,20]) {
      r(x,14,7,1,hair[identity]);
      if (blink === 2) r(x,18,7,1,hair[identity]);
      else {
        const height = blink === 1 ? 1 : 3;
        r(x,17,7,height,white);
        const pupil = x+2+gaze;
        r(pupil,17,2,height,identity === 'yuu' ? '#35444d' : '#52616a');
        r(pupil+1,17,1,height,'#20272d');
        if (!blink) r(pupil,17,1,1,'#c6cfd0');
      }
    }
    r(15,22,2,1,'#c59c7d');
    r(13,26,5,mouth ? mouth+1 : 1,mouth ? '#805b50' : shade);
  });
}

function resources() {
  const heads = Object.fromEntries((['yuu','kairyu'] as const).map(identity => {
    const side = painted(r => {r(0,0,32,32,skin);r(0,0,32,12,hair[identity]);r(0,9,22,12,hair[identity]);r(16,20,5,5,shade);});
    const top = painted(r => {r(0,0,32,32,hair[identity]);r(8,3,2,23,identity==='yuu'?'#20252d':'#493a30');});
    const back = painted(r => {r(0,0,32,32,hair[identity]);r(3,28,26,4,skin);});
    const bottom = painted(r => r(0,0,32,32,skin));
    const faces = Array.from({length:45},(_,i) => face(identity,Math.floor(i/15),Math.floor(i/3)%5-2,i%3));
    return [identity,{side,top,back,bottom,faces}];
  })) as Record<Identity,{side:MeshStandardMaterial;top:MeshStandardMaterial;back:MeshStandardMaterial;bottom:MeshStandardMaterial;faces:MeshStandardMaterial[]}>;
  const jacket = painted(r => {
    r(0,0,32,32,navy);
    for(let y=0;y<15;y++) {const inset=9+Math.floor(y/3);r(inset,y,32-2*inset,1,white);}
    r(15,2,3,4,'#804748');r(15,6,2,13,'#804748');
    for(let y=2;y<19;y++) {const inset=8+Math.floor(y/4);r(inset,y,1,1,'#374a60');r(31-inset,y,1,1,'#374a60');}
    r(24,11,4,4,'#a99364');r(25,12,2,2,navy);
    r(16,21,1,1,'#a99364');r(16,27,1,1,'#a99364');
    r(4,26,6,1,'#374a60');r(23,26,6,1,'#374a60');
  });
  const plain = painted(r => r(0,0,32,32,navy));
  const collar = painted(r => {r(0,0,32,32,navy);r(10,8,12,16,white);r(12,10,8,12,skin);});
  const hand = painted(r => {r(0,0,32,32,skin);r(0,0,32,8,white);});
  const shoe = painted(r => {r(0,0,32,32,'#20282c');r(0,27,32,5,'#424747');});
  const geometry = new BoxGeometry(1,1,1);
  const materials = [jacket,plain,collar,hand,shoe,...Object.values(heads).flatMap(h=>[h.side,h.top,h.back,h.bottom,...h.faces])];
  return {geometry,heads,jacket:[plain,plain,collar,plain,jacket,plain],hand,shoe,dispose:()=>{
    geometry.dispose(); materials.forEach(m=>{m.map?.dispose();m.dispose();});
  }};
}
const Context = createContext<ReturnType<typeof resources> | null>(null);
export const CleanCharacterMaterials = ({children}:{children:ReactNode}) => {
  const shared = useMemo(resources,[]);
  useEffect(()=>()=>shared.dispose(),[shared]);
  return <Context.Provider value={shared}>{children}</Context.Provider>;
};

export const CleanHead = ({identity,blink=0,gaze=0,mouth=0}:{identity:Identity;blink?:number;gaze?:number;mouth?:number}) => {
  const shared = useContext(Context)!;
  const h = shared.heads[identity];
  const eye = blink>.75?2:blink>.25?1:0;
  const pupil = Math.max(-2,Math.min(2,Math.round(gaze*2)));
  const lips = mouth>.45?2:mouth>.12?1:0;
  // Box face order: +X,-X,+Y,-Y,+Z,-Z. Only the front color map changes.
  return <mesh geometry={shared.geometry} material={[h.side,h.side,h.top,h.bottom,h.faces[eye*15+(pupil+2)*3+lips],h.back]}
    position={[0,.17,0]} scale={[.37,.36,.34]} castShadow receiveShadow dispose={null}/>;
};
export const CleanJacket = () => {
  const shared = useContext(Context)!;
  return <mesh geometry={shared.geometry} material={shared.jacket} position={[0,.202,0]} scale={[.405,.421,.222]} castShadow receiveShadow dispose={null}/>;
};
export const CleanHand = () => {
  const shared = useContext(Context)!;
  return <mesh geometry={shared.geometry} material={shared.hand} position={[0,-.041,0]} scale={[.084,.11,.084]} castShadow receiveShadow dispose={null}/>;
};
export const CleanShoe = () => {
  const shared = useContext(Context)!;
  return <mesh geometry={shared.geometry} material={shared.shoe} position={[0,-.041,.036]} scale={[.163,.098,.245]} castShadow receiveShadow dispose={null}/>;
};
export const CleanPhoneGrip = ({thumb=0}:{thumb?:number}) => <>
  <Block at={[0,.012,.015]} size={[.065,.085,.061]} surface="skin"/>
  <Block at={[-.045,.065,.002]} size={[.104,.185,.019]} surface="phone"/>
  <Block at={[-.045,.065,-.010]} size={[.091,.158,.003]} surface="screen" shadow={false}/>
  <Block at={[-.020-thumb*.008,.049+thumb*.017,-.020]} size={[.022,.043,.021]} surface="skin"/>
</>;
