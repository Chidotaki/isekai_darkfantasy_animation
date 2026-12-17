// Use only evaluated geometry caches from the offline restricted Blender sessions.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {studio} from '../phase34-3/studio.mjs';
import {read,old,clips} from './library.mjs';

const dir='out/phase34-4/final-walk/';
fs.mkdirSync(dir,{recursive:true});
const sources=[['Woodplank',old+'M03.bin',clips.M03.topology,58]];
for(const [name,session,n,hash] of [
  ['Moo-Ack / animated root','restricted-ac78rq85',60,'d89ffd1f613f8075e8a378c06cb6ced835e844b8487997abfa8702ec2f231385'],
  ['Moo-Ack / static root','restricted-lp7spn5d',93,'5a9a5f658512935fa78c38f33b189836b01ad1cb6a3c875e206cd7562a56ce81']
]){
  const base='out/phase34-3/private/',path=base+session+'/',inv=read(path+'inventory.json');
  const blend=n===60?'walk_cycle_loop_animated_root':'walk_cycle_root_static';
  assert.equal(createHash('sha256').update(fs.readFileSync(base+blend+'.blend')).digest('hex'),hash);
  assert(inv.sha256===hash&&inv.background&&!inv.online&&!inv.autoexec&&!inv.autoexecFail&&inv.fps===24);
  const {topology,rows}=read(path+'study.json'),bin=path+'study.bin';
  assert(rows.length===n+1&&topology.length===4);
  for(const [v,index] of topology)assert(v<=5600&&index.length<60000&&index.every(i=>Number.isInteger(i)&&i>=0&&i<v));
  assert.equal(fs.statSync(bin).size,(n+1)*12*topology.reduce((a,b)=>a+b[0],0));
  sources.push([name,bin,topology,n]);
}
await studio(async({page,files})=>{
  for(const [k,[name,file,topology,n]] of sources.entries()){
    files.set('/walk.bin',file);
    await page.evaluate(data=>window.load(data),{id:'walk',topology,variants:[]});
    const png=await page.evaluate(({name,k,n})=>{
      const {T,renderer,canvas,ctx,scene,camera,models,shadow}=window.stage;
      const m=models()[0],w=166,h=214;
      renderer.setSize(w,h);canvas.width=8*w;canvas.height=2*h+32;
      ctx.fillStyle='#132338';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='white';ctx.font='16px Arial';ctx.fillText(name,12,22);
      shadow.visible=false;scene.background.set(0x94a8b8);
      Object.assign(camera,{left:-w/h,right:w/h,top:1,bottom:-1});camera.updateProjectionMatrix();
      for(let j=0;j<16;j++){
        const i=Math.round(j*n/15);
        m.sample(i);
        // Recenter only these posture sheets by the evaluated head bounds.
        const g=m.scene.children[0].geometry;g.computeBoundingBox();
        m.scene.scale.setScalar(k?.832:1);
        m.scene.position.z=-g.boundingBox.getCenter(new T.Vector3()).z*m.scene.scale.x;
        camera.position.set(-5,.99,.35);camera.lookAt(0,.83,0);
        renderer.render(scene,camera);ctx.drawImage(renderer.domElement,j%8*w,32+Math.floor(j/8)*h);
      }
      return canvas.toDataURL().split(',')[1];
    },{name,k,n});
    fs.writeFileSync(dir+'source-'+k+'.png',Buffer.from(png,'base64'));
  }
});
