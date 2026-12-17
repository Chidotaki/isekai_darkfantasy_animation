import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {threeRoot} from '../seamless/fixtures.mjs';

export async function studio(work){
const {chromium}=await import(pathToFileURL(process.env.EKZA_PLAYWRIGHT??path.resolve('../ekza-studio-lab/node_modules/playwright/index.mjs')));
const ffmpeg=process.env.EKZA_FFMPEG??path.resolve(threeRoot,'../@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const browser=await chromium.launch({executablePath:process.env.EKZA_CHROME??path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1223/chrome-win64/chrome.exe'),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  const files=new Map();
  for(const name of ['three.module.js','three.core.js']) files.set('/'+name,path.join(threeRoot,'build',name));
  files.set('/GLTFLoader.js',path.join(threeRoot,'examples/jsm/loaders/GLTFLoader.js'));
  files.set('/utils/BufferGeometryUtils.js',path.join(threeRoot,'examples/jsm/utils/BufferGeometryUtils.js'));
  files.set('/utils/SkeletonUtils.js',path.join(threeRoot,'examples/jsm/utils/SkeletonUtils.js'));
  await page.route('**/*',r=>{
    const key=new URL(r.request().url()).pathname;
    if(key==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">'+JSON.stringify({imports:{three:'/three.module.js'}})+'</script>'});
    if(!files.has(key))return r.abort();
    return r.fulfill({path:files.get(key),contentType:key.endsWith('.js')?'application/javascript':'model/gltf-binary'});
  });
  await page.goto('http://ekza.test/');
  await page.evaluate(async()=>{
    const T=await import('three'),{GLTFLoader}=await import('/GLTFLoader.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const scene=new T.Scene();
    scene.background=new T.Color(0x495969);
    scene.add(new T.HemisphereLight(0xfffaff,0xb7cce1,1.85));
    for(const [x,y,z,power,color] of [[4,7,4,2.25,0xffeedc],[-3,3,-5,2,0x9ecfff]]){
      const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
    }
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
    const grid=new T.GridHelper(12,48,0x60788e,0x31465a);
    scene.add(grid);
    const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x0a1220,transparent:true,opacity:.6}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.001;shadow.scale.set(.32,.24,1);scene.add(shadow);
    let models=[];
    window.stage={scene,T,GLTFLoader,canvas,ctx,camera,renderer,grid,shadow,models:()=>models};
    window.load=async ({id,topology,variants=['prev','next'],centerPrevious=true})=>{
      for(const m of models)scene.remove(m.scene);
      const clay=new T.Group();
      const colors=[0xffdbac,0x338391,0x69c4be,0x69c4be,0x32425f,0x32425f,0xffdbac,0xffc36e];
      for(const [i,[n,index]] of topology.entries()){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
        g.setIndex(index);
        const m=new T.Mesh(g,new T.MeshStandardMaterial({color:colors[i],flatShading:true,side:T.DoubleSide}));
        m.frustumCulled=false;clay.add(m);
      }
      const raw=new Float32Array(await (await fetch('/'+id+'.bin')).arrayBuffer());
      const stride=topology.reduce((sum,[n])=>sum+3*n,0);
      const ref={scene:clay,sample:i=>{
        let start=i*stride;
        for(const m of clay.children){
          const a=m.geometry.attributes.position;
          a.array.set(raw.subarray(start,start+a.array.length));a.needsUpdate=true;
          start+=a.array.length;
        }
      }};
      models=[ref];
      for(const suffix of variants){
        const m=await new GLTFLoader().loadAsync('/'+id+suffix+'.glb');
        const mixer=new T.AnimationMixer(m.scene);
        const action=mixer.clipAction(m.animations[0]);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
        m.scene.traverse(o=>{
          if(o.isSkinnedMesh){
            if(!o.material.map)throw Error('Missing skin');
            o.material.map.minFilter=o.material.map.magFilter=T.NearestFilter;
            o.frustumCulled=false;
          }
          if(o.name.endsWith('PixelSword'))o.visible=id==='M14';
        });
        models.push({scene:m.scene,sample:i=>{
          action.reset().play();mixer.setTime(i/60);
          if(centerPrevious&&suffix==='prev'&&id!=='M14')m.scene.position.z=-m.scene.getObjectByName('Root').position.z;
        }});
      }
      scene.add(...models.map(m=>m.scene));
    };
  });
  await work({page,files,ffmpeg});
 }finally{await browser.close();}
}
