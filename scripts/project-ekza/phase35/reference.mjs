// Local flat-shaded review of numeric geometry only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {studio} from '../phase34-3/studio.mjs';
const session=process.argv[2];
assert(/^restricted-[a-z0-9_-]{8}$/.test(session));
const dir='out/phase34-3/private/'+session+'/';
const read=k=>JSON.parse(fs.readFileSync(dir+k+'.json'));
const inv=read('inventory');
assert(inv.background&&!inv.autoexec&&!inv.autoexecFail&&!inv.online&&inv.sha256==='8aeee72c8ad67f69ef5dd9b02f6fd52608367dfb71225eee3720d403ac5fe8f6');
await studio(async({page})=>{
 const image=await page.evaluate(frames=>{
   const {canvas,ctx,T,camera,renderer}=window.stage;
   canvas.width=1080;canvas.height=180;
   renderer.setSize(180,180);camera.position.set(0,2.8,3);
   Object.assign(camera,{left:-.45,right:.45,top:.45,bottom:-.45});camera.updateProjectionMatrix();
   const skin=0xdda577,ink=0x271c26;
   const palette=[[skin],[skin,0x6f2937],[skin],[0xffffff],[0xffffff],[ink],[skin,0x703343,0xfff7de],[ink,0x417c92],[ink,0x417c92],[ink]];
   frames.forEach(({pieces},j)=>{
     const scene=new T.Scene();scene.background=new T.Color(0x364861);
     pieces.forEach(({xyz,tri},i)=>{
       for(const m of new Set(tri.map(a=>a[0]))){
         const geom=new T.BufferGeometry();
         geom.setAttribute('position',new T.Float32BufferAttribute(xyz.flat(),3));
         geom.setIndex(tri.filter(t=>t[0]===m).flatMap(t=>t.slice(1)));
         scene.add(new T.Mesh(geom,new T.MeshBasicMaterial({color:palette[i][m]??palette[i][0],side:T.DoubleSide})));
       }
     });
     renderer.render(scene,camera);ctx.drawImage(renderer.domElement,j*180,0);
   });
   return canvas.toDataURL().split(',')[1];
 },read('poses').frames);
 fs.writeFileSync(dir+'source.png',Buffer.from(image,'base64'));
});
