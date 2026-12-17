import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {lockedMotion,verifyLocks} from '../phase34-4/motion-lock.mjs';
import {studio} from '../phase34-3/studio.mjs';
const dir='out/phase35/';
await studio(async({page})=>{
  await page.unrouteAll();
  await page.goto(pathToFileURL(dir+'index.html').href);
  await page.evaluate(()=>window.ready);
  const save=async(file,arg)=>fs.writeFileSync(dir+file+'.png',Buffer.from(await page.evaluate(a=>window.sheet(a),arg),'base64'));
  await page.evaluate(()=>{
    const {draw}=window.review;
    window.sheet=({cells,cols,w=230,h=224,labels=true,id='asakura-yuu'})=>{
      const c=document.createElement('canvas'),ctx=c.getContext('2d'),pad=labels?31:0;
      c.width=cols*w;c.height=Math.ceil(cells.length/cols)*(h+pad);
      ctx.fillStyle='#111c29';ctx.fillRect(0,0,c.width,c.height);
      cells.forEach(({name,cues,t,angle,original,actor},i)=>{
        const x=i%cols*w,y=Math.floor(i/cols)*(h+pad);
        const frame=draw(actor??id,Array.isArray(cues)?window.review.acting:cues,t,angle,w-2,h-2,original);
        ctx.drawImage(frame,x+1,y+1);
        ctx.fillStyle='#e3eff8';ctx.font='bold 14px Arial';
        if(labels)ctx.fillText(name,x+14,y+h+20);
      });
      return c.toDataURL().split(',')[1];
    };
  });
  // Exercise the actual standalone controls, including a reset after a partial blink.
  await page.selectOption('#actor','tachibana-kairyu');
  await page.selectOption('#expression','worried');
  await page.selectOption('#camera','.56');
  await page.selectOption('#mouth','rounded');
  await page.selectOption('#gaze','left');
  await page.locator('#intensity').fill('71');
  await page.locator('#eyeR').fill('25');
  await page.click('#blink');
  await page.click('#reset');
  assert.equal(await page.inputValue('#expression'),'neutral');
  assert.equal(await page.inputValue('#eyeR'),'100');
  await page.selectOption('#actor','asakura-yuu');
  await page.selectOption('#camera','0');
  const names=await page.evaluate(()=>Object.keys(window.review.expressions));
  const cells=names.map((expression,i)=>({name:String(i+1).padStart(2,'0')+'    '+expression.replaceAll('_',' '),cues:{expression}}));
  const neutral=[0,.56].flatMap(angle=>[true,false].map(original=>({name:original?'Original':'Neutral',original,angle})));
  await save('F08-Kairyu',{cells,id:'tachibana-kairyu',cols:6});
  const atlas=fs.readFileSync('public/assets/characters/minase-shiori/facial-v1/minase_shiori_facial_atlas_5x4_transparent.png','base64');
  const sheet=await page.evaluate(async data=>{
    const {shiori}=window.review,im=new Image();
    im.src='data:image/png;base64,'+data;await im.decode();
    const c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=1250;c.height=304;
    ctx.fillStyle='#263646';ctx.fillRect(0,0,c.width,c.height);
    Object.entries(shiori.expressions).forEach(([name,{eyes,brows,mouth}],i)=>{
      ctx.save();ctx.translate(i*250,0);ctx.scale(.49,.53);
      for(const key of [...shiori.behind,eyes,brows,mouth,...shiori.ahead]){
        const {source:[x,y],target:[a,b],clip:[u,v,w,h],scale:s}=shiori.sprites[key];
        ctx.drawImage(im,u,v,w,h,a+(u-x)*s,b+(v-y)*s,w*s,h*s);
      }
      ctx.restore();ctx.fillStyle='white';ctx.font='bold 15px Arial';ctx.fillText('2D   /   '+name,250*i+58,284);
    });
    return c.toDataURL().split(',')[1];
  },atlas);
  fs.writeFileSync(dir+'F08-Shiori-atlas.png',Buffer.from(sheet,'base64'));
  await save('F01-neutral',{cells:neutral.concat(neutral.map(v=>({...v,actor:'tachibana-kairyu'}))),cols:4,w:290,h:264});
  await save('F02-controls',{cols:4,cells:[{gaze:'left'},{gaze:'up'},{controls:{eyeL:0}},{controls:{eyeR:.34}},
    {controls:{browL:.26,angleR:-.26}},{mouth:'wide'},{mouth:'rounded'},{expression:'soft_smile',mouth:'open'}].map(cues=>({cues})),labels:false});
  await save('F03-Yuu',{cells,cols:cells.length===9?3:6});
  await save('F04-intensity',{cols:5,cells:['soft_smile','angry','surprised','worried'].flatMap(expression=>[0,.25,.5,.75,1].map(intensity=>({name:expression+'   '+100*intensity+'%',cues:{expression,intensity}})))});

  await verifyLocks();
  const clip=fs.readFileSync(lockedMotion('M03'),'base64');
  await page.evaluate(async data=>{
    const {load,draw,models,acting,walking,evaluateFace,expressions}=window.review;
    await load('walk',Uint8Array.from(atob(data),v=>v.charCodeAt(0)).buffer,true);
    const out=document.createElement('canvas'),ctx=out.getContext('2d');
    window.movie=(body,t,small=false)=>{
      const scale=small ? .5 : 1;
      out.width=scale*(body?1200:960);out.height=scale*600;
      if(body){
        ctx.drawImage(draw('walk',walking,t,0,600*scale,out.height),0,0);
        ctx.drawImage(draw('walk',walking,t,.22,600*scale,out.height),out.width/2,0);
      }else ctx.drawImage(draw('asakura-yuu',acting,t,0,out.width,out.height),0,0);
      return out.toDataURL('image/jpeg',.98).split(',')[1];
    };
  },clip);
  const neutralTests=await page.evaluate(()=>{
    const {draw,models,acting,walking}=window.review;
    const checks=[];
    for(const id of ['asakura-yuu','tachibana-kairyu'])for(const a of [0,.56]){
      const raw=draw(id,{},0,a,400,388,true).toDataURL();
      const fresh=draw(id,{},0,a,400,388).toDataURL();
      checks.push([id,a,raw===fresh]);
    }
    const state=()=>{const out=[];models.walk.root.traverse(o=>{if(o.isBone)out.push(...o.matrixWorld.elements)});return out.join()};
    for(const t of Array.from({length:145},(_,i)=>i/30)){
      draw('walk',[],t,0,128,128,true);const before=state();
      draw('walk',walking,t,0,128,128);
      if(before!==state())throw Error('Body changed at '+t);
    }
    for(const body of [false,true]){
      const a=window.movie(body,2.48,true);
      window.movie(body,.12,true);window.movie(body,3.65,true);
      if(window.movie(body,2.48,true)!==a)throw Error('Seek mismatch');
    }
    return checks;
  });
  console.log(neutralTests);
  const transitionCells=await page.evaluate(()=>[0,1.3,1.61,2.42,2.62,3.27,4.12,5.18,5.8,6.54,7.34,8.27,9.76,10.33,11.78].map(t=>({name:t+' s',t,cues:window.review.acting})));
  await save('F05-transitions',{cols:5,cells:transitionCells});
  await save('F06-blink-gaze',{cols:5,cells:['forward','left','up','right','down'].flatMap(gaze=>[0,.04,.07,.119,.19].map(t=>({t,name:gaze+'  '+Math.round(1000*t)+' ms',cues:{expression:'worried',gaze,blink:true}}))),w:186,h:176});
  for(const [name,body,n] of [['FACE_ACTING_DEMO',false,360],['BODY_FACE_COMPOSITION',true,145]]){
    fs.mkdirSync(dir+name,{recursive:true});
    for(let i=0;i<n;i++){
      if(!process.argv.includes('--film')&&![0,21,42,78,121,144,180,245,303].includes(i))continue;
      const jpg=await page.evaluate(([b,t])=>window.movie(b,t),[body,i/30]);
      fs.writeFileSync(dir+name+'/'+i+'.jpg',Buffer.from(jpg,'base64'));
    }
  }
  assert(neutralTests.every(t=>t[2]),'Neutral comparison failed');
});