import {read} from './common.mjs';

// Draw in projection space after rendering. Never used by the clean cameras.
function overlay(ctx,camera,T,d,x,y,w,h){
 const project=a=>{
  const p=new T.Vector3(...a).project(camera);
  return [x+(p.x+1)*w/2,y+(1-p.y)*h/2];
 };
 const sum=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
 const path=(a,color,width=2,dash=[])=>{
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
  ctx.beginPath();a.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...project(p)));ctx.stroke();ctx.setLineDash([]);
 };
 const dot=(p,c,r=4)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(...project(p),r,0,2*Math.PI);ctx.fill()};
 const arrow=(p,b,c,l=.32)=>{
  const dest=sum(p,b,l);path([p,dest],c,3);
  const [ax,ay]=project(p),[bx,by]=project(dest);
  const ang=Math.atan2(by-ay,bx-ax);
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(bx,by);
  for(const k of [-1,1])ctx.lineTo(bx-9*Math.cos(ang+.42*k),by-9*Math.sin(ang+.42*k));
  ctx.fill();
 };
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 const {frame:r,plane,trail}=d;
 if(plane){
  const o=plane.origin,a=plane.direction,b=plane.depth;
  for(let i=-3;i<=3;i++){
   const f=sum(o,a,.36*i),g=sum(o,b,.36*i);
   path([sum(f,b,-1.08),sum(f,b,1.08)],'#ddd6fe75',1);
   path([sum(g,a,-1.08),sum(g,a,1.08)],'#ddd6fe75',1);
  }
  arrow(sum(o,a,-.85),a,'#d8b4fe',.45);
 }
 path(trail.map(f=>f.tip),'#54e5ff',3);
 path(trail.map(f=>f.grip),'#ffc260',2);
 for(const key of ['grip','tip'])path(trail.map(f=>f.target[key]),'#f8fafc',1.5,[5,6]);
 for(const f of trail.filter((_,i)=>i%10===0))dot(f.tip,'#8cecff',2.7);
 const arm=['Chest','UpperArm_R','Forearm_R','Hand_R'].map(n=>r.bones[n].p);
 path(arm,'#d1d5db',1.4);arm.forEach(p=>dot(p,'#e2e8f0',3));
 path([r.grip,r.tip],'#112233',4);
 path([r.target.grip,r.target.tip],'white',2,[4,4]);
 path([r.target.tip,r.tip],'#ff3355',3);
 arrow(r.mid,r.long,'#54e5ff');arrow(r.mid,r.edge,'#fb7185');arrow(r.mid,r.face,'#8affad');
 dot(r.grip,'#ffc260',5);dot(r.base,'white');dot(r.mid,'white');dot(r.tip,'#54e5ff',5);
 ctx.fillStyle='#111827';ctx.fillRect(x+8,y+7,115,23);
 ctx.font='bold 14px Arial';ctx.fillStyle='white';ctx.fillText(d.label,x+16,y+23);
 ctx.restore();
}
export function planeFor(id){
 const plane=read(id).plane;if(!plane)return null;
 const {direction,normal}=plane;
 return {origin:[id==='S3'?-.27:0,id==='S4'?1.17:1,.39],direction,normal,depth:[0,0,1]};
}
export async function renderDebug({page,load,clip,pathOf}){
 await page.evaluate(fn=>{window.overlay=eval('('+fn+')')},overlay.toString());
 for(const id of ['S0','S1','S2','S3','S4']){
  const d=read(id),frames=d.results.studio.rows,plane=planeFor(id);
  await load([pathOf(id)]);
  const trail=frames.map(({tip,grip,target})=>({tip,grip,target}));
  await clip(id+'-debug',frames.length,i=>{
   const frame=frames[i];
   const rows=[['Front','Side'],['Top','Three-quarter']].map((labels,j)=>({
    full:true,focus:'Hand_R',indices:[0,0],views:j?[0,-40]:[0,-90],top:[!!j,false],time:frame.time,half:1.42,showProp:true,
    debug:{frame,trail,plane,labels},caption:''}));
   return {title:id+'    /    '+String(i).padStart(2,'0')+'    /    '+(100*i/(frames.length-1)).toFixed(0)+'%     ·     tip error '+(1000*frame.delta).toFixed(4)+' mm     ·     orientation '+frame.rollError.toFixed(4)+'°',
    labels:['Gold grip     /     Cyan tip + length     /     White base + middle','Rose edge    /    Green face    /    Purple plane    /    Dashed target'],rows,width:560,height:320};
  });
 }
}
