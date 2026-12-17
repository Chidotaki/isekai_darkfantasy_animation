import fs from 'node:fs';
import {studio} from '../phase34-3/studio.mjs';
import {clips,old} from './library.mjs';
import {lockedMotion} from './motion-lock.mjs';
import {dir,distance} from './walk.mjs';
const jobs={
  isolate:[['A','B','C','D'],['In place','Reviewed','Even travel','Even travel + contact'],2,2],
  refine:[['D','normal'],['Even travel + contact','Normal'],2,1],
  trial:[['D','moo'],['Woodplank / D','Moo-Ack transfer'],2,1],
  WALK_CLEAN:[['normal'],[],5,1],
  WALK_BEFORE_AFTER:[['B','normal'],['Woodplank   /   In-place source on even travel','Ekza   /   Rejected','Ekza   /   Revised'],3,1],
  carry:[['normal','carry'],['Unarmed','Carry'],2,1]
};
await studio(async({page,files})=>{
  files.set('/M03.bin',old+'M03.bin');
  for(const job of process.argv.slice(3)){
    const [variants,labels,cycles,columns]=jobs[job];
    for(const name of variants)files.set('/M03'+name+'.glb',name==='normal'?lockedMotion('M03'):dir+name+'.glb');
    await page.evaluate(data=>window.load(data),{id:'M03',topology:clips.M03.topology,variants});
    const count=cycles*29;
    await page.evaluate(({job,variants,labels,cycles,columns,distance})=>{
      const {T,canvas,ctx,scene,camera,models,renderer,grid,shadow}=window.stage;
      const all=models(),ms=job==='WALK_BEFORE_AFTER'?all:all.slice(1);
      const clean=job==='WALK_CLEAN',w=clean?1440:columns===2?580:832;
      const h=clean?480:columns===2?328:job==='WALK_BEFORE_AFTER'?344:410;
      const span=cycles*distance,extra=job==='carry'?.48:0;
      const half=Math.max((span+1.55+extra)*.5,1.04*w/h);
      canvas.width=w*columns;canvas.height=h*ms.length/columns;
      renderer.setSize(w,h);
      Object.assign(camera,{left:-half,right:half,top:half*h/w,bottom:-half*h/w});
      const center=(span+extra)*.5;
      camera.position.set(-6,1.29,center);camera.lookAt(0,.86,center);camera.updateProjectionMatrix();
      scene.background.set(0xa5bac9);grid.visible=false;
      const floor=new T.Mesh(new T.PlaneGeometry(25,25),new T.MeshBasicMaterial({color:0x62788a}));
      floor.rotation.x=-Math.PI/2;floor.position.y=-.003;scene.add(floor);
      for(let i=-3;i<=3;i++){
        const line=new T.Mesh(new T.PlaneGeometry(.014,20),new T.MeshBasicMaterial({color:0x879cad}));
        line.rotation.x=-Math.PI/2;line.position.x=i;scene.add(line);
      }
      shadow.material.opacity=.31;shadow.scale.set(.22,.24,1);
      for(let i=-3;i<=8;i+=.25){
        const bar=new T.Mesh(new T.PlaneGeometry(20,.013),new T.MeshBasicMaterial({color:Number.isInteger(i)?0xe0debe:0x8096a7}));
        bar.rotation.x=-Math.PI/2;bar.position.set(0,.0002,i);scene.add(bar);
      }
      if(job==='carry')ms[1].scene.traverse(o=>{if(o.name.endsWith('PixelSword'))o.visible=true});
      window.frame=f=>{
        for(const [k,m] of ms.entries()){
          all.forEach(o=>o.scene.visible=o===m);
          const source=m===all[0],name=variants[all.indexOf(m)-1],n=name==='moo'?60:58;
          const t=2*f,travel=name==='moo'?1.16:distance;
          m.sample(t%n);
          m.scene.position.z=source?t/58*distance:name==='A'?0:Math.floor(t/n)*travel;
          shadow.position.z=m.scene.position.z+(source?0:m.scene.getObjectByName('Root').position.z);
          renderer.render(scene,camera);
          const x=k%columns*w,y=Math.floor(k/columns)*h;
          ctx.drawImage(renderer.domElement,x,y);
          if(!clean){
            ctx.fillStyle='#102439';ctx.fillRect(x,y,w,2);
            ctx.font='bold 14px Arial';ctx.fillText(labels[k],x+13,y+22);
          }
        }
        return canvas.toDataURL('image/jpeg',.97).split(',')[1];
      };
    },{job,variants,labels,cycles,columns,distance});
    fs.mkdirSync(dir+job,{recursive:true});
    for(let f=0;f<count;f++){
      const jpg=await page.evaluate(i=>window.frame(i),f);
      fs.writeFileSync(dir+job+'/'+f+'.jpg',Buffer.from(jpg,'base64'));
    }
    console.log(job,count);
  }
});
