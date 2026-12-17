import fs from 'node:fs';
import {studio} from '../phase34-3/studio.mjs';
import {dir,raw,clips,pathOf,ids} from './library.mjs';
await studio(async({page,files})=>{
 await page.evaluate(()=>{
  const {T,renderer,camera,canvas,ctx,scene,models,shadow}=window.stage;
  window.panel=({id,frames,zoom,video})=>{
   const ms=models(),w=video?408:278,h=video?390:228;
   canvas.width=w*ms.length;canvas.height=h*frames.length+34;
   ctx.fillStyle='#121e2c';ctx.fillRect(0,0,canvas.width,canvas.height);
   renderer.setSize(w-2,h-2);
   const title=(t,x,y)=>{ctx.fillStyle='#e8f1f9';ctx.font='bold 14px Arial';ctx.fillText(t,x,y);};
   ms.forEach((m,k)=>title([id+'   /   Source','First transfer','34.4'][k],k*w+10,23));
   for(const [row,i] of frames.entries()){
    const prop=id==='M14';
    const target=new T.Vector3(0,id==='M19'?1.15:.82,id==='M04'?.22:id==='M18'?-.63:id==='M17'?.25:0);
    const a=(prop?-32:id==='M03'||id==='M04'?-72:id==='M11'||id==='M16'?-20:-52)*Math.PI/180;
    let half=id==='M19'?1.48:prop?1.55:1.07;
    for(const m of ms)m.sample(i);
    if(zoom){
      if(prop){
       ms[1].scene.getObjectByName('Hand_R').getWorldPosition(target);
       half=.32;
      }else{half=.68;target.y=.43;}
    }
    camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=-camera.left;
    camera.position.copy(target).add(new T.Vector3(5*Math.sin(a),prop?1.6:.65,5*Math.cos(a)));
    camera.lookAt(target);camera.updateProjectionMatrix();
    shadow.visible=false;
    for(const [k,m] of ms.entries()){
     ms.forEach(other=>other.scene.visible=other===m);
     renderer.render(scene,camera);
     ctx.drawImage(renderer.domElement,w*k,34+row*h);
     title((i/60).toFixed(3)+' s',w*k+10,34+(row+1)*h-12);
    }
   }
   return canvas.toDataURL(video?'image/jpeg':'image/png',.96).split(',')[1];
  };
 });
 for(const [id,c] of Object.entries(clips)){
  const end=ids[id]*2;
  files.set('/'+id+'.bin',pathOf(id)+id+'.bin');
  files.set('/'+id+'prev.glb','out/phase34-4/first/'+id+'.glb');
  files.set('/'+id+'next.glb',dir+id+'.glb');
  await page.evaluate(x=>window.load(x),{id,topology:c.topology,variants:raw?['prev']:['prev','next'],centerPrevious:false});
  const draw=async x=>Buffer.from(await page.evaluate(p=>window.panel(p),{id,...x}),'base64');
  const frames=id==='M14'?[0,20,36,41,62]:[0,.25,.5,.75,1].map(t=>Math.round(end*t));
  fs.writeFileSync(dir+id+'.png',await draw({frames}));
  if(['M03','M04','M14'].includes(id)){
   fs.writeFileSync(dir+id+'-detail.png',await draw({frames:id==='M04'?[0,12,22,37,38]:frames,zoom:true}));
   if(!raw){
    fs.mkdirSync(dir+id,{recursive:true});
    for(let i=0;i<end;i+=2)fs.writeFileSync(dir+id+'/'+i/2+'.jpg',await draw({frames:[i],video:true,zoom:true}));
   }
  }
 }
});
