import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {threeRoot} from '../seamless/fixtures.mjs';

const session=process.argv[2];
if(!/^restricted-[a-z0-9_-]{8}$/.test(session))throw Error('Invalid session');
const dir='out/phase34-3/private/'+session+'/';
if(!fs.existsSync(dir+'metrics.json'))throw Error('Run transfer validation first');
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
    const panel=416,h=390,header=82;
    renderer.setSize(panel-2,h);
    window.load=async ({id,topology})=>{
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
      for(const suffix of ['prev','next']){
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
          if(suffix==='prev'&&id!=='M14')m.scene.position.z=-m.scene.getObjectByName('Root').position.z;
        }});
      }
      scene.add(...models.map(m=>m.scene));
    };
    window.draw=({id,name,old,steps,frames,speed,sheet})=>{
      const prop=id==='M14',run=id==='M04';
      canvas.width=panel*3;canvas.height=header+h*frames.length;
      ctx.fillStyle='#101c2c';ctx.fillRect(0,0,canvas.width,canvas.height);
      const text=(s,x,y,color='#e3ecf7',size=16)=>{
        ctx.font='bold '+size+'px Arial';ctx.fillStyle=color;ctx.fillText(s,x,y);
      };
      text('EKZA    /    34.3',18,31,'#74d6c3',17);
      text(id+'    '+name,210,32,'#ffffff',22);
      text(sheet?'POSE STUDY     /     30 FPS SOURCE':speed+'×     /     30 FPS',940,31,'#bdd0e7');
      ['A    Woodplank   /   evaluated mesh','B    Ekza 34.2   /   '+old,'C    Ekza 34.3   /   retarget'].forEach((s,i)=>text(s,i*panel+18,65,i===2?'#74d6c3':'#cdd9ec'));
      for(const [row,frame] of frames.entries()){
        const angle=(prop?(sheet?-60:-22):(sheet?-82:-51))*Math.PI/180;
        const half=prop?(sheet?1.72:1.51):1.105;
        const target=new T.Vector3(prop?-.12:0,prop?1:.82,run?.20:0);
        const aspect=(panel-2)/h;
        camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
        camera.position.copy(target).add(new T.Vector3(5*Math.sin(angle),prop?1.6:.75,5*Math.cos(angle)));
        camera.lookAt(target);camera.updateProjectionMatrix();
        for(const [k,m] of models.entries()){
          const sample=k===1?frame:frame>steps?frame%steps:frame;
          models.forEach(o=>o.scene.visible=o===m);
          m.sample(sample);
          renderer.render(scene,camera);
          const x=k*panel,y=header+h*row;
          ctx.drawImage(renderer.domElement,x,y);
          ctx.fillStyle='#101c2c';ctx.fillRect(x+12,y+h-34,108,24);
          text((frame/60).toFixed(3)+' s',x+24,y+h-17,'#e3ecf7',14);
          ctx.fillStyle='#74d6c3';ctx.fillRect(x,y+h-3,(panel-2)*(frame/(prop?steps:steps*2)),3);
        }
      }
      return canvas.toDataURL(sheet?'image/png':'image/jpeg',.96).split(',')[1];
    };
  });
  const render=async opts=>Buffer.from(await page.evaluate(o=>window.draw(o),opts),'base64');
  for(const [id,name,old] of [['M03','Walk','L1'],['M04','Run','L2'],['M14','Isolated prop performance','S1']]){
    const {topology,rows}=JSON.parse(fs.readFileSync(dir+id+'.json'));
    const steps=rows.length-1;
    const n=steps*(id==='M14'?1:2);
    files.set('/'+id+'.bin',dir+id+'.bin');
    files.set('/'+id+'prev.glb','out/phase34-2/work/'+old+'-studio.glb');
    files.set('/'+id+'next.glb',dir+id+'.glb');
    await page.evaluate(d=>window.load(d),{id,topology});
    const common={id,name,old,steps};
    const frames=(id==='M14'?[0,20,30,36,40,46,60,88]:Array.from({length:6},(_,i)=>Math.round(i*steps/6)));
    fs.writeFileSync(dir+id+'.png',await render({...common,sheet:true,frames}));
    if(process.argv.includes('--sheets'))continue;
    for(const speed of [1,.5]){
      const file=dir+id+(speed===1?'':'-slow')+'.mp4';
      const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']});
      const done=once(proc,'exit');
      for(let i=0;i<n;i+=2*speed){
        const frame=await render({...common,frames:[i],speed});
        if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
      }
      proc.stdin.end();if((await done)[0]!==0)throw Error('Encoder failed');
      console.log(file);
    }
  }
}finally{await browser.close();}
