import {renderDebug} from './debug.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {threeRoot} from '../seamless/fixtures.mjs';
import {out,rigs,cases,file,read} from './common.mjs';
import {studies} from './studies.mjs';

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
        const m=models[item.indices?.[col]??col];
        models.forEach(other=>other.scene.visible=other===m);
        m.action.reset().play();m.mixer.setTime(time);m.scene.updateMatrixWorld(true);
        const joint=m.scene.getObjectByName(focus);
        const target=full?new T.Vector3(0,video?1.06:.86,0):joint.getWorldPosition(new T.Vector3());
        if(video){
          const root=m.scene.getObjectByName('Root');
          target.x=0;target.z=0;target.y=item.y??1;
          shadow.position.x=root.position.x;shadow.position.z=root.position.z;
          shadow.material.opacity=.55/(1+Math.max(root.position.y,0)*6);
        }
        const arm=/Hand|Forearm/.test(focus), leg=/Foot|Calf/.test(focus);
        const half=item.half??(full?1.19:arm||leg?.335:.56);
        const aspect=(width-gap)/(height-gap);
        camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
        const a=(item.views?.[col]??angle)*Math.PI/180;
        camera.position.copy(target).add(new T.Vector3(5*Math.sin(a),item.top?.[col]?150:item.high && col===1?4.4:video?.86:.22,5*Math.cos(a)));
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
        text(item.captions?.[col]??caption,x+12,y+height-15,video?16:14,'#ecf4fa',true);
        if(item.debug)window.overlay(ctx,camera,T,{...item.debug,label:item.debug.labels[col]},x,y,width-gap,height-gap);
      }
      return canvas.toDataURL(video?'image/jpeg':'image/png',.96).split(',')[1];
    };
  });
  const paint=async options=>Buffer.from(await page.evaluate(opts=>window.paint(opts),options),'base64');
  async function load(paths){
    const ids=paths.map((file,i)=>{const id='model'+i;files.set('/'+id+'.glb',file);return id;});
    await page.evaluate(names=>window.load(names),ids);
  }
const mode=process.argv[2]??'films';
  const log={};
  const pathOf=(id,style='studio')=>out+'/work/'+id+'-'+style+'.glb';
  const clip=async(name,n,options)=>{
    const start=performance.now();
    const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',out+'/films/'+name+'.mp4'],{stdio:['pipe','inherit','inherit']});
    const done=once(proc,'exit');
    for(let i=0;i<n;i++){
      const frame=await paint({...options(i),video:true});
      if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
    }
    proc.stdin.end();if((await done)[0]!==0)throw Error('ffmpeg failed');
    log[name]={frames:n,seconds:(performance.now()-start)/1000};console.log(name,log[name]);
  };
  if(mode==='stress'){
    for(const r of rigs){
      const id=r.metadata.id;
      await load(['rigid','bevel','studio'].map(style=>file(r,style)));
      for(const [time,c] of cases.entries()){
        const rows=[0,-90,180,-42].map((angle,i)=>({angle,time,focus:c.joint,full:time===0||c.joint==='Hips',caption:['Front','Side','Rear','Three-quarter'][i],showProp:c.joint.startsWith('Hand')}));
        fs.writeFileSync(out+'/sheets/'+id+'-'+String(time).padStart(2,'0')+'.png',await paint({title:id+'    /    '+c.title+'    /    matched controls',labels:['Rigid V1','34.1   Bevel','34.2   Studio'],rows,width:320,height:260}));
      }
    }
  }
  if(mode==='films'||mode==='sheets'){
    for(const s of studies){
      if(s.id==='old'||(process.argv.length>3&&!process.argv.slice(3).includes(s.id)))continue;
      await load([pathOf(s.id)]);
      const run=/^L[12]$/.test(s.id),swing=/^S/.test(s.id);
      const angles=run?[-84,-42]:s.id==='S3'?[-18,-74]:swing?[0,-43]:[-28,-89];
      const opts={full:true,focus:'Hips',showProp:s.prop,indices:[0,0],views:angles,
       high:s.id==="S1"&&mode==="films",half:run?1.71:swing?1.26:s.id==='L4'?1.22:1.08,y:run?.83:swing?1.05:.91,caption:''};
      if(mode==='sheets'){
        const rows=[0,.27,.4,.5,.59,.7,1].map(u=>({...opts,time:u*s.duration,caption:Math.round(u*100)+'%',indices:[0,0,0],views:[0,-42,-85],top:[false,false,false]}));
        fs.writeFileSync(out+'/sheets/'+s.id+'.png',await paint({rows,width:358,height:282,labels:['Front','Three-quarter','Side'],title:s.id+'    /    '+s.name}));
        continue;
      }
      for(const slow of swing&&s.id!=='S6'&&s.id!=='S0'?[false,true]:[false]){
        await clip(s.id+(slow?'-slow':''),Math.round(s.duration*(slow?60:30)),i=>({
          title:'EKZA     /     '+s.id+'     '+s.name+'      /      '+(slow?'0.5×':'1×')+'      /      '+String(i).padStart(3,'0'),
          rows:[{...opts,time:i/(slow?60:30)}],labels:angles.map((a,k)=>'Yuu     /     '+(opts.high&&k===1?"Elevated    ":"")+(a===0?'Front':a+'°')),width:604,height:514
        }));
      }
    }
  }
  if(mode==='compare'){
   for(const id of ['old','S1','L2','D4']){
    const data=read(id);
    await load(['rigid','bevel','studio','rigid-fit','bevel-fit','studio-fit'].map(k=>pathOf(id,k)));
    await clip('contact-'+id,Math.round(data.duration*30),i=>({
      title:'EKZA     /     '+data.name+'     /     Support comparison     /     '+String(i).padStart(3,'0'),
      labels:['Rigid V1','34.1   Bevel','34.2   Studio'],width:414,height:316,
      rows:[[0,1,2],[3,4,5]].map((indices,j)=>({indices,full:true,time:i/30,angle:id==='L2'?-74:-31,
       half:id==='L2'?1.65:1.26,caption:j?'Independent floor fit':'Matched controls',showProp:id==='S1'||id==='old'}))
    }));
   }
   await load(['old-bevel','old-studio','S1-bevel','S1-studio'].map(f=>out+'/work/'+f+'.glb'));
   for(const speed of [30,60])await clip(speed===30?'ABCD':'ABCD-slow',speed*1.6,i=>({
    title:'EKZA     /     Matched controls     /     '+(speed===30?'1×':'0.5×')+'     /     '+String(i).padStart(3,'0'),
    labels:['34.1   Bevel','34.2   Studio'],width:518,height:320,
    rows:[[0,1],[2,3]].map((indices,j)=>({indices,time:i/speed,angle:-22,half:1.27,full:true,showProp:true,
     captions:j?['C    New motion','D    New motion']:['A    Old motion','B    Old motion']}))
   }));
  }
  if(mode==='debug')await renderDebug({page,load,clip,pathOf});
  if(Object.keys(log).length){
    const path=out+'/data/render-'+mode+'.json';
    const previous=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{};
    fs.writeFileSync(path,JSON.stringify({...previous,...log}));
  }
}finally{await browser.close();}
