import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const session=process.argv[2];
if(!/^restricted-[a-z0-9_-]{8}$/.test(session))throw Error('Invalid session');
const dir='out/phase34-3/private/'+session+'/';
if(!fs.existsSync(dir+'metrics.json'))throw Error('Run transfer validation first');
import {studio} from './studio.mjs';
await studio(async({page,files,ffmpeg})=>{
  await page.evaluate(()=>{
    const {scene,T,canvas,ctx,camera,renderer,models:current}=window.stage;
    const panel=416,h=390,header=82;
    renderer.setSize(panel-2,h);
    window.draw=({id,name,old,steps,frames,speed,sheet})=>{
      const models=current();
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
});
