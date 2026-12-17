// Local visual evidence. No source mesh or motion data is copied into Git.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {studio} from '../phase34-3/studio.mjs';
import {clips,old,read} from './library.mjs';
const before='out/phase34-4/review/',dir='out/phase34-4/corrected/';
fs.mkdirSync(dir,{recursive:true});
const after=process.argv.includes('--after');
const moo=process.env.EKZA_WALK_SESSION??'restricted-ac78rq85';
assert(/^restricted-[a-z0-9_-]{8}$/.test(moo));
const path='out/phase34-3/private/'+moo+'/';
const inv=read(path+'inventory.json');
assert(inv.sha256==='d89ffd1f613f8075e8a378c06cb6ced835e844b8487997abfa8702ec2f231385'&&!inv.autoexec&&!inv.online&&!inv.autoexecFail);
const study=read(path+'study.json');
const buf=fs.readFileSync(path+'study.bin');
assert(study.rows.length===61&&study.topology.length===4);
for(const [n,index] of study.topology)assert([5594,454,652,484].includes(n)&&index.length<60000&&index.every(x=>Number.isInteger(x)&&x>=0&&x<n));
assert(buf.length===61*12*study.topology.reduce((a,b)=>a+b[0],0));
assert(new Float32Array(buf.buffer,buf.byteOffset,buf.length/4).every(x=>Number.isFinite(x)&&Math.abs(x)<8));
await studio(async({page,files})=>{
 await page.evaluate(()=>{
  const {T,renderer,camera,canvas,ctx,scene,models,shadow,grid}=window.stage;
  shadow.visible=false;grid.visible=false;
  const floor=new T.GridHelper(10,40,0x9eadbe,0x24364b);
  scene.add(floor);
  const stripe=new T.Mesh(new T.PlaneGeometry(.022,9),new T.MeshBasicMaterial({color:0xe8ca8a}));
  stripe.rotation.x=-Math.PI/2;stripe.rotation.z=Math.PI/2;
  for(let k=-4;k<=5;k++){
   const o=stripe.clone();o.position.set(0,0,k);scene.add(o);
  }
  window.draw=({id,panels,frames,w,h,zoom=false,video=false})=>{
   const ms=models(),walk=id!=='M14';
   const stacked=walk&&video;
   const cols=stacked?1:panels.length,rows=stacked?panels.length:frames.length;
   canvas.width=w*cols;canvas.height=h*rows;
   renderer.setSize(w-2,h-2);
   ctx.fillStyle='#102133';ctx.fillRect(0,0,canvas.width,canvas.height);
   for(const [row,t] of frames.entries()){
    const hand=new T.Vector3();
    if(zoom){
     ms[1].sample(t);
     ms[1].scene.getObjectByName('Hand_R').getWorldPosition(hand);
     hand.y+=.035;
    }
    for(const [col,[index,title]] of panels.entries()){
     const m=ms[index];
     ms.forEach(o=>o.scene.visible=o===m);
     const composed=index>=3;
     const offset=stacked?22:0;
     const tick=walk?(id==='moo'?t:(t+offset)%58):t;
     const i=composed?(walk?(stacked?135:171):728)+t:tick;
     m.scene.position.set(0,0,0);m.sample(i);
     if(composed&&!stacked)m.scene.position.z=-m.scene.getObjectByName('Root').position.z;
     if(composed&&stacked)m.scene.position.z=-m.origin;
     if(!index&&stacked){
      // Woodplank was authored in place. Show it on the old world path for comparison.
      ms[3].sample(135+t);
      m.scene.position.z=ms[3].scene.getObjectByName('Root').position.z-ms[3].origin;
     }
     if(id==='moo'){
      m.scene.scale.setScalar(.86);
      m.scene.position.set(0,-.014,(1.20154-1.58188*t/60)*.86);
     }
     const focus=zoom?hand:new T.Vector3(0,walk?.87:.99,stacked?1.72:0);
     const half=zoom?.37:walk?1.10:1.47;
     camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=-camera.left;
     camera.position.copy(focus).add(walk?new T.Vector3(-5,.31,0):new T.Vector3(-2.2,1.25,5));
     camera.lookAt(focus);camera.updateProjectionMatrix();
     renderer.render(scene,camera);
     const x=stacked?0:col*w,y=(stacked?col:row)*h;
     ctx.drawImage(renderer.domElement,x,y);
     ctx.fillStyle='#0c1b2b';ctx.font='bold '+(video?16:12)+'px Arial';
     const label=title+(video?'':'  '+t);
     ctx.fillRect(x,y,ctx.measureText(label).width+18,video?29:20);
     ctx.fillStyle='#d8f2fb';ctx.fillText(label,x+8,y+(video?20:14));
    }
   }
   return canvas.toDataURL(video?'image/jpeg':'image/png',.97).split(',')[1];
  };
 });
 for(const id of ['moo','M03','M14']){
  if((after&&id==='moo')||(process.argv.includes('--walk')&&id!=='M03'))continue;
  const wood=id!=='moo';
  files.set('/'+id+'.bin',wood?old+id+'.bin':path+'study.bin');
  const list=wood?[old+id+'.glb',before+id+'.glb',before+'Yuu.glb']:[];if(after)list.push(dir+'Yuu.glb');
  list.forEach((file,i)=>files.set('/'+id+i+'.glb',file));
  await page.evaluate(async opts=>{
   await window.load(opts);
   for(const [k,m] of window.stage.models().entries())if(k>=3){
    m.sample(135);m.origin=m.scene.getObjectByName('Root').position.z;
    m.scene.traverse(o=>{if(o.name.endsWith('PixelSword'))o.visible=true;});
   }
  },{id,variants:list.map((_,i)=>String(i)),centerPrevious:false,topology:wood?clips[id].topology:study.topology});
  const panels=wood?[[0,'A    Woodplank'],[1,'B    34.3'],[2,'C    34.4 isolated'],[3,'D    composed']]:[[0,'Moo-Ack']];
  if(after)panels.push([4,'E    revised']);
  const draw=async opts=>Buffer.from(await page.evaluate(x=>window.draw(x),{id,panels,...opts}),'base64');
  const save=async (name,frames,zoom=false)=>fs.writeFileSync(dir+name+(after?'-new':'')+'.png',await draw({frames,zoom,w:216,h:175}));
  if(id==='moo'){await save(id,[0,8,15,23,30,38,45,52]);continue;}
  if(after&&process.argv.includes('--frames')){
   const walk=id==='M03';
   const labels=[[0,walk?'A   Woodplank  /  previous travel':'A   Woodplank'],[3,'B   Previous composition'],[4,'C   Corrected composition']];
   for(const file of walk?['WALK_BEFORE_AFTER']:['M14_BEFORE_AFTER','M14_CLOSEUP_SLOW']){
    fs.mkdirSync(dir+file,{recursive:true});
    for(let i=0;i<(walk?174:88);i++){
     const data=await draw({panels:labels,frames:[i],video:true,zoom:file.endsWith('SLOW'),w:walk?864:456,h:walk?342:414});
     fs.writeFileSync(dir+file+'/'+i+'.jpg',data);
    }
   }
  }
  if(id==='M03')await save(id,[0,7,14,21,29,36,43,50]);
  else{
   await save('action',[0,14,26,34,36,38,40,52,70,86]);
   await save('grasp',[0,16,32,36,39,42,54,77,87],true);
  }
 }
});
