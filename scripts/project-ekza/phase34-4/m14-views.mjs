// Private M14 review. Use only the approved evaluated mesh cache and local GLBs.
import fs from 'node:fs';
import {studio} from '../phase34-3/studio.mjs';
import {clips,old} from './library.mjs';

const dir='out/phase34-4/m14-experiment/';
fs.mkdirSync(dir,{recursive:true});
const baseline=process.argv.includes('--baseline');
const views=['Front','Side','Top','Three-quarter'];
await studio(async({page,files})=>{
  files.set('/M14.bin',old+'M14.bin');
  files.set('/M14B.glb','out/phase34-4/corrected/M14.glb');
  if(!baseline)files.set('/M14C.glb',dir+'M14-cinematic.glb');
  await page.evaluate(data=>window.load(data),{id:'M14',topology:clips.M14.topology,variants:baseline?['B']:['B','C']});
  await page.evaluate(()=>{
    const {scene,T,renderer,camera,grid,shadow,ctx,canvas,models}=window.stage;
    scene.background=new T.Color(0x91a5b9);
    grid.visible=false;
    shadow.material.opacity=.24;
    const draw=(m,i,view,x,y,w,h)=>{
      models().forEach(o=>o.scene.visible=o===m);
      m.sample(i);
      const top=view==='Top',front=view==='Front';
      const half=top?1.74:front?1.19:1.36;
      camera.up.set(0,top?0:1,top?-1:0);
      const target=new T.Vector3(0,1.01,(top||view==='Side') ? .19 : 0);
      camera.position.copy(target).add(new T.Vector3(...({
        Front:[0,0,6],Side:[-6,0,0],Top:[0,6,0],'Three-quarter':[-3,1.45,5.2]
      })[view]));
      camera.lookAt(target);
      Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
      camera.updateProjectionMatrix();
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,x,y);
    };
    window.sheet=({view,indices})=>{
      const w=204,h=160;
      canvas.width=w*indices.length;canvas.height=h*models().length;
      models().forEach((m,k)=>indices.forEach((i,j)=>{
        draw(m,i,view,j*w,k*h,w,h);
        ctx.fillStyle='#122238';ctx.font='bold 12px Arial';ctx.fillText('ABC'[k]+' '+i/2,j*w+5,k*h+15);
      }));
      return canvas.toDataURL().split(',')[1];
    };
    window.panel=draw;
  });
  const save=async(name,fn,arg)=>fs.writeFileSync(dir+name,Buffer.from(await page.evaluate(fn,arg),'base64'));
  for(const view of views)await save((baseline?'AB-':'ABC-')+view+'.png',args=>window.sheet(args),
    {view,indices:[34,38,42,48,54,62,68,74]});
  if(baseline||process.argv.includes('--sheets'))return;
  const motion=JSON.parse(fs.readFileSync(dir+'motion.json')).frames;
  await page.evaluate(frames=>{
    const {ctx,canvas,camera,T,models}=window.stage;
    const ink='#112237',tip='#ffbf58',hand='#53f2dc';
    function label(text,x,y,color='#e4edf6',size=15){
      ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.fillText(text,x,y);
    }
    function overlay(k,x,y,w,h){
      const project=p=>{
        const a=new T.Vector3(...p).project(camera);
        return [x+w*(1+a.x)/2,y+h*(1-a.y)/2];
      };
      ctx.save();
      ctx.setLineDash([4,5]);ctx.strokeStyle='#16334b88';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w/2,y+h);ctx.stroke();
      ctx.setLineDash([]);
      for(const [point,color] of [['hand',hand],['tip',tip]]){
        const trace=frames.slice(36,55).map(f=>project(f['ABC'[k]][point]));
        ctx.beginPath();
        trace.forEach(([a,b])=>ctx.lineTo(a,b));
        ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
        for(const i of [0,2,4,6,8,10,18]){
          const [a,b]=trace[i];
          ctx.beginPath();ctx.arc(a,b,i===18?6:i===0?4:2.4,0,Math.PI*2);
          ctx.fillStyle=i===0?ink:color;ctx.fill();
          ctx.strokeStyle=i===0?color:ink;ctx.lineWidth=1.5;ctx.stroke();
        }
      }
      ctx.restore();
    }
    window.movie=({i,mode})=>{
      const clean=mode==='clean',trace=mode==='trace';
      const views=trace?['Front','Top']:mode==='axes'?['Top','Side']:[mode];
      const w=clean?800:420,h=clean?640:332,offset=clean?0:40;
      canvas.width=clean?w:w*3;canvas.height=offset+views.length*h+(trace?46:0);
      ctx.fillStyle=ink;ctx.fillRect(0,0,canvas.width,canvas.height);
      if(clean)window.panel(models()[2],i,'Three-quarter',0,0,w,h);
      else{
        ['A    Woodplank','B    Ekza M14','C    Cinematic'].forEach((name,k)=>{
          const x=k*w;
          label(name,x+16,26,k===2?hand:'#e4edf6',17);
          views.forEach((view,j)=>{
            const y=offset+j*h;
            window.panel(models()[k],i,view,x+1,y,w-2,h-2);
            if(trace)overlay(k,x+1,y,w-2,h-2);
            label(view.toUpperCase(),x+14,y+23,ink,12);
          });
        });
        if(trace){
          const y=canvas.height-17;
          label('M14     /     FORWARD PASS',18,y);
          label('BLADE TIP',270,y,tip);label('HAND',394,y,hand);
          label('Frame 18 to 27     /     Large dots mark the finish at frame 27.     /     Dashed line at X = 0',530,y);
        }
      }
      return (trace?canvas.toDataURL():canvas.toDataURL('image/jpeg',.98)).split(',')[1];
    };
  },motion);
  await save('M14-trajectory.png',args=>window.movie(args),{mode:'trace',i:54});
  for(const mode of ['Front','Three-quarter','axes','clean']){
    fs.mkdirSync(dir+mode,{recursive:true});
    for(let i=0;i<88;i+=mode==='clean'?2:1)
      await save(mode+'/'+(mode==='clean'?i/2:i)+'.jpg',args=>window.movie(args),{i,mode});
    console.log(mode);
  }
});
