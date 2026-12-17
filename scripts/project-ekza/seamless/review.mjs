import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {out,assets,rigs,threeRoot,stress} from './fixtures.mjs';
import {sequences} from './motion.mjs';

const {chromium}=await import(pathToFileURL(process.env.EKZA_PLAYWRIGHT??path.resolve('../ekza-studio-lab/node_modules/playwright/index.mjs')));
const ffmpeg=process.env.EKZA_FFMPEG??path.resolve(threeRoot,'../@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const browser=await chromium.launch({executablePath:process.env.EKZA_CHROME??'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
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
    scene.background=new T.Color(0x435566);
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
    window.load=async names=>{
      for(const m of models){scene.remove(m.scene);m.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});}
      models=await Promise.all(names.map(async name=>{
        const m=await new GLTFLoader().loadAsync('/'+name+'.glb');
        const mixer=new T.AnimationMixer(m.scene);
        const action=mixer.clipAction(m.animations[0]);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
        m.scene.traverse(o=>{
          if(o.isSkinnedMesh){
            if(!o.material.map)throw Error('Missing PNG');
            o.material.map.minFilter=o.material.map.magFilter=T.NearestFilter;
            o.frustumCulled=false;
            o.userData.index=o.geometry.index;
          }
        });
        scene.add(m.scene);return {...m,action,mixer};
      }));
    };
    const text=(str,x,y,size,color='#e9f3ff',bold=false)=>{
      ctx.fillStyle=color;ctx.font=(bold?'600 ':'')+size+'px Arial';ctx.fillText(str,x,y);
    };
    window.paint=({rows,title,labels,width,height,video=false})=>{
      const head=video?78:76,gap=3;
      canvas.width=width*labels.length;canvas.height=height*rows.length+head;
      ctx.fillStyle='#0e1722';ctx.fillRect(0,0,canvas.width,canvas.height);
      text(title,18,28,20,'#f4f7fd',true);
      labels.forEach((label,i)=>text(label,i*width+18,57,16,i?'#73e0cf':'#c0cede',true));
      renderer.setSize(width-gap,height-gap);
      grid.visible=shadow.visible=video;
      for(const [row,item] of rows.entries())for(const [col,label] of labels.entries()){
        const {time,angle,focus,caption,full,showProp}=item;
        const m=models[col];
        models.forEach(other=>other.scene.visible=other===m);
        m.action.reset().play();m.mixer.setTime(time);m.scene.updateMatrixWorld(true);
        const joint=m.scene.getObjectByName(focus);
        const target=full?new T.Vector3(0,video?1.06:.86,0):joint.getWorldPosition(new T.Vector3());
        if(video){
          const root=m.scene.getObjectByName('Root');
          target.x=root.position.x;target.z=root.position.z;
          shadow.position.x=root.position.x;shadow.position.z=root.position.z;
          shadow.material.opacity=.55/(1+Math.max(root.position.y,0)*6);
        }
        const arm=/Hand|Forearm/.test(focus), leg=/Foot|Calf/.test(focus);
        const half=full?(video?1.31:1.02):arm||leg?.325:.535;
        const aspect=(width-gap)/(height-gap);
        camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
        const a=angle*Math.PI/180;
        camera.position.copy(target).add(new T.Vector3(5*Math.sin(a),video?.86:.22,5*Math.cos(a)));
        camera.lookAt(target);camera.updateProjectionMatrix();
        m.scene.traverse(o=>{
          if(o.name.endsWith('PixelSword'))o.visible=!!showProp;
          if(!o.isSkinnedMesh)return;
          o.visible=true;
          const g=o.geometry,idx=o.userData.index;
          if(!full&&(arm||leg)){
            // Isolate the continuous skin island so the opposite limb cannot obscure it.
            const side=focus.slice(-1),allowed=(arm?['UpperArm','Forearm','Hand']:['Thigh','Calf','Foot']).map(b=>b+'_'+side);
            const list=[];
            for(let k=0;k<idx.count;k+=3){
              const id=g.attributes.skinIndex.getX(idx.getX(k));
              const name=o.skeleton.bones[id].name;
              if(allowed.includes(name)||allowed.some(b=>name.startsWith('Bend_'+b+'_')))list.push(idx.getX(k),idx.getX(k+1),idx.getX(k+2));
            }
            o.visible=!!list.length;g.setIndex(list);
          }else g.setIndex(idx);
        });
        renderer.render(scene,camera);
        const x=col*width,y=head+row*height;
        ctx.drawImage(renderer.domElement,x,y);
        text(caption,x+12,y+height-15,video?17:14,'#ecf4fa',true);
      }
      return canvas.toDataURL(video?'image/jpeg':'image/png',.96).split(',')[1];
    };
  });
  const paint=async options=>Buffer.from(await page.evaluate(opts=>window.paint(opts),options),'base64');
  async function load(paths){
    const ids=paths.map((file,i)=>{const id='model'+i;files.set('/'+id+'.glb',file);return id;});
    await page.evaluate(names=>window.load(names),ids);
  }
  const views=[['Front',0],['Right side',-90],['Rear',180],['Three-quarter',-42]];
  const labels=['01    Rigid V1','02    Sharp','03    Bevel  /  V2','04    Smooth'];
  if(process.argv[2]!=='dynamic'){
    for(const {metadata:{id}} of rigs){
      await load(['rigid','sharp','bevel','smooth'].map(k=>k==='bevel'?assets+'/'+id+'.glb':out+'/'+id+'-'+k+'.glb'));
      const dir=out+'/'+id;fs.mkdirSync(dir,{recursive:true});
      for(const [time,test] of stress.entries()){
        const rows=views.map(([caption,angle])=>({time,angle,focus:test.joint,caption,showProp:test.joint.startsWith('Hand')}));
        const img=await paint({rows,title:id+'    /    '+test.title+'    /    identical FK controls',labels,width:340,height:250});
        fs.writeFileSync(dir+'/'+String(time).padStart(2,'0')+'-'+test.joint+'.png',img);
      }
      for(const [time,title] of [[0,'Bind silhouette'],[26,'Compound pose'],[27,'Left chain']]){
        const rows=views.map(([caption,angle])=>({time,angle,caption,full:true,focus:'Hips'}));
        fs.writeFileSync(dir+'/'+title+'.png',await paint({rows,title:id+'    /    '+title,labels,width:340,height:360}));
      }
      console.log('Reviewed fixture set rendered:',id);
    }
  }else{
    for(const seq of sequences){
      await load(['rigid','bevel'].map(k=>out+'/'+seq.id+'-'+k+'.glb'));
      const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',out+'/'+seq.id+'.mp4'],{stdio:['pipe','inherit','inherit']});
      const done=once(proc,'exit');
      for(let i=0;i<seq.frames;i++){
        const frame=await paint({rows:[{time:i/30,angle:seq.angle,caption:seq.caption(i),full:true,focus:'Hips',showProp:seq.prop}],title:'EKZA     /     '+seq.title+'      •      '+seq.actor+'      /      '+String(i).padStart(3,'0'),labels:['01    Rigid V1','02    Seamless V2   /   bevel'],width:640,height:642,video:true});
        if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
      }
      proc.stdin.end();if((await done)[0]!==0)throw Error('ffmpeg failed');
      console.log('Encoded',seq.id);
    }
  }
}finally{await browser.close();}
