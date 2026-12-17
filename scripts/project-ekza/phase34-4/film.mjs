import fs from 'node:fs';
import {studio} from '../phase34-3/studio.mjs';
const correction=process.argv.includes('--correct');
const dir=correction?'out/phase34-4/corrected/':'out/phase34-4/review/';
const demo=JSON.parse(fs.readFileSync(dir+'demo.json'));
const draft=process.argv.includes('--draft');
await studio(async({page,files})=>{
 files.set('/yuu.glb',dir+'Yuu.glb');
 await page.evaluate(async({distance})=>{
  const {T,GLTFLoader,renderer,grid,shadow,scene,canvas,ctx}=window.stage;
  grid.visible=shadow.visible=false;
  scene.background=new T.Color(0xa4c2ce);
  scene.fog=new T.FogExp2(0xa4c2ce,.018);
  const gltf=await new GLTFLoader().loadAsync('/yuu.glb');
  const model=gltf.scene;
  model.traverse(o=>{
   if(o.isSkinnedMesh){
    o.frustumCulled=false;
    if(!o.material.map)throw Error('Missing skin');
    o.material.map.minFilter=o.material.map.magFilter=T.NearestFilter;
   }
   if(o.isMesh)o.castShadow=true;
  });
  const mixer=new T.AnimationMixer(model),action=mixer.clipAction(gltf.animations[0]);
  action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
  scene.add(model);
  const camera=new T.PerspectiveCamera(33,2,.1,150);
  const plane=new T.PlaneGeometry(1,1);
  function tile(x,z,w,h,color,y){
   const m=new T.Mesh(plane,new T.MeshStandardMaterial({color,roughness:1}));
   m.rotation.x=-Math.PI/2;m.scale.set(w,h,1);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);
  }
  tile(0,0,150,150,0x68828b,-.006);
  for(let i=-15;i<33;i++){
   tile(0,i,3.1,.992,i%2?0x91a2a9:0x94a5ac,-.003);
   for(const sign of [-1,1]){
    tile(sign*1.57,i,.032,1,0xffcf83,-.002);
    tile(sign*1.7,i-.5,.16,.024,0xffe4ad,-.001);
   }
  }
  renderer.shadowMap.enabled=true;
  const sun=scene.children.find(o=>o.isDirectionalLight);
  sun.position.set(4,9,6);sun.target.position.set(0,0,0);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-2.8,right:2.8,top:2.8,bottom:-2.8,near:1,far:22});
  sun.shadow.normalBias=.009;sun.shadow.bias=-.0003;
  scene.add(sun.target);
  const root=model.getObjectByName('Root');
  window.draw=({frames,view,detail})=>{
   const w=detail?320:1280,h=detail?232:640;
   const cols=detail?4:1;
   renderer.setSize(w,h);
   canvas.width=w*cols;canvas.height=h*Math.ceil(frames.length/cols);
   for(const [i,t] of frames.entries()){
    action.reset().play();mixer.setTime(t/60);model.updateMatrixWorld(true);
    const z=root.position.z;
    sun.position.z=z+6;sun.target.position.z=z;
    camera.aspect=w/h;
    if(detail){
     camera.fov=29;camera.position.set(-4,1.25,z+2.1);camera.lookAt(0,.84,z);
    }else{
     const mid=distance*.5;
     const alt=view==='side';
     camera.fov=alt?33:30;
     camera.position.set(alt?-18.5:-5.6,alt?3.5:2.9,alt?mid+.3:distance+5.9);
     camera.lookAt(0,.9,alt?mid+.38:mid+3.8);
    }
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const x=(i%cols)*w,y=Math.floor(i/cols)*h;
    ctx.drawImage(renderer.domElement,x,y);
    if(detail){ctx.fillStyle='#17273c';ctx.font='bold 14px Arial';ctx.fillText((t/60).toFixed(3),x+7,y+21);}
   }
   return canvas.toDataURL(detail?'image/png':'image/jpeg',.965).split(',')[1];
  };
 },{distance:demo.z});
 const draw=async data=>Buffer.from(await page.evaluate(x=>window.draw(x),data),'base64');
 const windows=demo.windows.filter(w=>w.blend);
 const frames=windows.flatMap(w=>[0,.33,.67,1].map(u=>Math.round(w.start+w.blend*u)));
 fs.writeFileSync(dir+(draft?'draft':'final')+'-joins.png',await draw({frames,detail:true}));
 for(const view of ['wide','side']){
  fs.mkdirSync(dir+view,{recursive:true});
  for(const t of [0,Math.floor(demo.seconds*30),demo.windows.at(-2).start+39]){
   fs.writeFileSync(dir+view+'-'+t+'.jpg',await draw({frames:[t],view}));
  }
  if(!draft&&!process.argv.includes('--check')){
   const fps=correction?60:30;
   for(let frame=0;frame<Math.round(demo.seconds*fps);frame++)
    fs.writeFileSync(dir+view+'/'+frame+'.jpg',await draw({frames:[frame*60/fps],view}));
   console.log(view,'complete');
  }
 }
});
