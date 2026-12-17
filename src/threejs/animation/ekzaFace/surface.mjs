import {CanvasTexture,NearestFilter} from 'three';
import {getCharacterFaceProfile} from '../facialExpressions';
import {evaluateFace} from './performance.mjs';

const S=16;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const color=a=>'rgb('+a.join(',')+')';
const shade=(a,b,t)=>color(a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t))));
const box=(c,x,y,w,h,fill)=>{
  const u=Math.round(x*S),v=Math.round(y*S);
  c.fillStyle=fill;
  c.fillRect(u,v,Math.round((x+w)*S)-u,Math.round((y+h)*S)-v);
};
function paint(c,f,p){
  const skin=color(p.skinBase),ink=color(p.browColor),white=color(p.scleraColor);
  const d=1-(1-clamp(f.detail))**2,look=Math.max(Math.abs(f.x),Math.abs(f.y));
  for(const [s,side] of [[-1,'R'],[1,'L']]){
    const eye=clamp(f['eye'+side],0,1.5),lift=clamp(f['brow'+side],-.3,.4);
    const tilt=clamp(f['angle'+side],-.45,.45);
    const weight=clamp(Math.max(d,Math.abs(tilt)*3,Math.abs(lift)*3));
    const center=4+s*2,top=4.5-eye*.5;
    // Repaint only the original brow and eye cells, preserving bangs and cheek shading.
    box(c,center-1,3,2,2,skin);
    const pupilW=clamp(f.iris,.46,1.05)*(1-.15*d-.13*look);
    const pupilH=Math.min(eye*(1-.43*Math.abs(f.y)),Math.max(.68,f.iris+.18*d-.18*Math.abs(f.y)));
    const pupil=clamp(center-s*(.5-.27*d)*(1-.79*look)+f.x*.48,center-1+pupilW/2,center+1-pupilW/2);
    const pupilY=4.5-clamp(.42*d*(1-Math.abs(f.y))+f.y,-1,1)*(eye-pupilH)*.5;
    for(let i=0;i<2*S;i++){
      const u=(i+.5)/S-1,x=center-1+i/S;
      const inner=-s*u,arc=f.arch*(u*u-.5);
      const a=clamp(top+arc-inner*f.tension*.14*clamp(eye*3),3.56,4.84);
      const b=clamp(4.5+eye/2+arc,4.25,5.36);
      if(eye>.035&&b>a){
        box(c,x,a,1/S,b-a,white);
        if(x+0.5/S>=pupil-pupilW/2&&x+0.5/S<pupil+pupilW/2){
          const lo=Math.max(a,pupilY-pupilH/2+arc),hi=Math.min(b,pupilY+pupilH/2+arc);
          if(hi>lo){
            box(c,x,lo,1/S,hi-lo,color(p.irisColor));
            box(c,x,lo,1/S,(hi-lo)*.62,shade(p.irisColor,p.browColor,d*.84));
            if(x>pupil-.31&&x<pupil-.12&&hi-lo>.28)
              box(c,x,lo+.09,1/S,.15,shade(p.irisColor,p.scleraColor,d*.86*clamp((hi-lo-.28)/.22)));
          }
        }
      }
      const lid=Math.max(d,clamp((1-eye)*2));
      if(lid)box(c,x,a-.08*lid,1/S,.15*lid,ink);
      const browThickness=1-.80*weight+.055*f.tension;
      const y=clamp(3.5-lift-inner*tilt-.09*(1-u*u)*weight,3+.065*weight+browThickness*.5,Math.max(3+.065*weight+browThickness*.5,a-.12*weight-browThickness*.5));
      box(c,x,y-browThickness/2,1/S,browThickness,ink);
    }
    if(f.tear>0){
      const x=center+s*.71;
      const y=4.66+f.arch*.4;
      const height=(s>0?1.8:2.23)*f.tear;
      box(c,x-.16,y,.32,height,shade(p.skinHi,[116,177,202],f.tear));
      box(c,x-.11,y,.11,height*.85,shade(p.skinHi,[220,241,253],f.tear));
    }
  }
  const amount=clamp(Math.max(d,f.open*4,Math.abs(f.width-2)*2,Math.abs(f.cornerL)*4,Math.abs(f.cornerR)*4));
  if(!amount)return;
  box(c,3,6,2,1,skin);
  const w=clamp(f.width,.6,3.6),gap=clamp(f.open,0,1.23);
  const border=shade(p.mouthClosed,[68,34,39],amount*.82);
  for(let i=Math.round((4-w/2)*S);i<Math.round((4+w/2)*S);i++){
    const u=clamp(((i+.5)/S-4)*2/w,-1,1),x=i/S;
    const curve=(u<0?f.cornerR:f.cornerL)*u*u;
    const y=6.5-.17*amount-curve;
    const height=gap*(1-.35*u*u)*(1-f.round+f.round*Math.sqrt(1-u*u));
    const h=Math.max(1-.85*amount,height+.14*amount);
    const a=clamp(y-h*.54,5.47,6.87),b=Math.min(7.32,a+h);
    box(c,x,a,1/S,b-a,border);
    if(height>.12){
      box(c,x,a+.09,1/S,b-a-.18,color(p.mouthDeep));
      const teeth=clamp(f.teeth)*height;
      if(teeth>.02)box(c,x,a+.105,1/S,Math.min(teeth,b-a-.21),'#fff1dd');
      if(f.tongue)box(c,x,b-.085-f.tongue*height,1/S,f.tongue*height,'#bb6566');
    }
  }
}
// One texture and private material per performer. Never edit the source image,
// overlay, geometry, skeleton or AnimationMixer.
export function attachFace(scene,actor){
  const body=scene.getObjectByName(actor+'_Body'),original=body?.material,map=original?.map;
  if(map?.image?.width!==64||map.image.height!==64)throw Error('Expected approved 64px body atlas');
  const p=getCharacterFaceProfile(actor);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64*S;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(map.image,0,0,canvas.width,canvas.height);
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=map.colorSpace;texture.flipY=map.flipY;
  texture.minFilter=texture.magFilter=NearestFilter;texture.generateMipmaps=false;
  const mat=original.clone();mat.map=texture;
  return {
    seek(cues,seconds=0){
      const f=evaluateFace(actor,cues,seconds);
      ctx.save();ctx.translate(8*S,8*S);
      ctx.drawImage(map.image,8,8,8,8,0,0,8*S,8*S);
      paint(ctx,f,p);
      ctx.restore();texture.needsUpdate=true;body.material=mat;
      return f;
    },
    dispose(){body.material=original;texture.dispose();mat.dispose();}
  };
}
