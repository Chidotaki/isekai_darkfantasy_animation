import {acting,walking} from './cues.mjs';
import {chapterOneFaces} from '../../../src/visual/chapterOneFaces';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {attachFace} from '../../../src/threejs/animation/ekzaFace/surface.mjs';
import {expressions,expressionPose,evaluateFace} from '../../../src/threejs/animation/ekzaFace/performance.mjs';

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
const canvas=renderer.domElement;
document.querySelector('main').append(canvas);
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
const backdrop=document.createElement('canvas');backdrop.width=2;backdrop.height=512;
const env=backdrop.getContext('2d'),grad=env.createLinearGradient(0,0,0,512);
grad.addColorStop(0,'#253747');grad.addColorStop(.66,'#657d87');grad.addColorStop(1,'#80939c');
env.fillStyle=grad;env.fillRect(0,0,2,512);
scene.background=new T.CanvasTexture(backdrop);scene.background.colorSpace=T.SRGBColorSpace;
const ground=new T.GridHelper(32,64,0xa2b4bc,0x68818f);
ground.visible=false;scene.add(ground);
scene.add(new T.HemisphereLight(0xfffaf5,0xb7cfe7,1.93));
for(const [x,y,z,intensity,color] of [[-3,4,5,2.15,0xffeedc],[3,2,-4,2.5,0xafdaff],[2,0,3,.67,0xd8efff]]){
  const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
}
const models={},loader=new GLTFLoader();
async function load(id,buffer,walking=false){
  const actor=walking?'asakura-yuu':id;
  const gl=await loader.parseAsync(buffer,'');
  const root=gl.scene;
  root.traverse(o=>{
    if(o.isSkinnedMesh){
      o.frustumCulled=false;
      const m=o.material.map;m.minFilter=m.magFilter=T.NearestFilter;m.generateMipmaps=false;m.needsUpdate=true;
    }
    if(o.name.endsWith('PixelSword'))o.visible=false;
  });
  root.visible=false;scene.add(root);
  const face=attachFace(root,actor);
  const mixer=new T.AnimationMixer(root);
  if(walking)mixer.clipAction(gl.animations[0]).play();
  const body=root.getObjectByName(actor+'_Body');
  const head=root.getObjectByName('Head');
  models[id]={root,body,face,mixer,material:body.material,head,bind:head.quaternion.clone()};
}
function draw(id,cues,time=0,angle=0,w=640,h=540,original=false){
  for(const key in models)models[key].root.visible=key===id;
  const {root,body,material,face,head,bind,mixer}=models[id];
  const moving=id==='walk',wide=moving&&angle!==0;
  ground.visible=wide;
  if(moving){
    const period=29/30;
    root.position.z=Math.floor(time/period)*.9457342028617859;
    mixer.setTime(time%period);
  }else{
    head.quaternion.copy(bind);
    if(cues===acting){
      // Optional standalone head track, independent of gaze and never applied to M03.
      const keys=[[0,0,0],[1.25,0,0],[2,-.14,.01],[2.55,-.19,-.065],[4.3,-.15,.02],
        [5.8,-.08,.12],[6.6,-.06,.12],[8,-.04,-.035],[9.4,-.04,-.035],[10.5,0,.018],[12,0,0]];
      const i=keys.findIndex(k=>k[0]>=time);
      if(i>0){
        const [a,y,p]=keys[i-1],[b,y1,p1]=keys[i],t=(time-a)/(b-a),f=t*t*(3-2*t);
        head.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(p+(p1-p)*f,y+(y1-y)*f,0)));
      }
    }
  }
  if(original)body.material=material;
  else face.seek(cues,time);
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
  const focus=new T.Vector3(0,id==='tachibana-kairyu'?1.47:1.44,0);
  if(moving)focus.set(0,wide?.835:1.366,2.36);
  const half=wide ? 1.02 : moving ? .401 : cues===acting ? .394 : .343;
  Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
  camera.position.copy(focus).add(new T.Vector3(Math.sin(angle)*4,moving ? .04 : .22,Math.cos(angle)*4));
  camera.lookAt(focus);camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  return canvas;
}
window.ready=(async()=>{
  for(const [id,data] of Object.entries(window.models))await load(id,Uint8Array.from(atob(data),v=>v.charCodeAt(0)).buffer);
  initialize();
  window.review={acting,walking,shiori:chapterOneFaces['minase-shiori'],draw,load,models,expressions,evaluateFace,renderer,scene,camera};
})();

function initialize(){
  const $=id=>document.getElementById(id),value=id=>$(id).value;
  for(const id in models)$('actor').add(new Option(id==='asakura-yuu'?'Asakura Yuu':'Tachibana Kairyu',id));
  for(const [i,name] of Object.keys(expressions).entries())
    $('expression').add(new Option('E'+String(i+1).padStart(2,'0')+'   '+name.replaceAll('_',' '),name));
  let frame,controls={};
  const stop=()=>{cancelAnimationFrame(frame);$('play').textContent='Play acting study'};
  function show(trigger='',t=0){
    const id=value('actor'),cue={expression:value('expression'),intensity:value('intensity')/100,
      gaze:value('gaze'),mouth:value('mouth'),blink:trigger==='blink'};
    if(trigger==='preset'){
      controls={};
      const pose=expressionPose(id,cue);
      for(const key of ['eyeL','eyeR'])$(key).value=100*pose[key];
    }
    cue.controls=controls;
    for(const el of document.querySelectorAll('input'))el.previousElementSibling.value=el.value+'%';
    const playing=trigger==='play';
    draw(id,playing?acting:cue,t,+value('camera'),800,660);
    $('caption').textContent=$('actor').selectedOptions[0].text+'   /   '+(playing?'Acting study   '+t.toFixed(1)+' s':$('expression').selectedOptions[0].text);
  }
  document.querySelector('aside').oninput=e=>{
    if(['eyeL','eyeR'].includes(e.target.id))controls[e.target.id]=e.target.value/100;
    stop();show(['actor','expression','intensity'].includes(e.target.id)?'preset':'');
  };
  $('reset').onclick=()=>{stop();$('expression').selectedIndex=$('gaze').selectedIndex=$('mouth').selectedIndex=0;$('intensity').value=100;show('preset')};
  for(const id of ['play','blink'])$(id).onclick=()=>{
    const cancel=id==='play'&&$('play').textContent==='Stop';
    stop();if(cancel)return show();
    if(id==='play')$('play').textContent='Stop';
    const start=performance.now();
    function tick(){
      const t=(performance.now()-start)/1000;
      if(t>(id==='play'?12:.2)){stop();return show()}
      show(id,t);frame=requestAnimationFrame(tick);
    }
    tick();
  };
  show('preset');
}
