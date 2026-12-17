import fs from 'node:fs';
import {studio} from '../phase34-3/studio.mjs';
const dir='out/phase34-4/final-walk/';
const {B,normal}=JSON.parse(fs.readFileSync(dir+'measured.json'));
await studio(async({page})=>{
  const png=await page.evaluate(series=>{
    const {ctx:c,canvas}=window.stage;
    canvas.width=1350;canvas.height=925;
    const ink='#192e41',old='#bb542d',next='#007f7a',grid='#d7e0e6',muted='#52697c';
    const left=181,width=1112,end=series[0].at(-1).t,x=t=>left+width*t/end;
    function text(s,a,b,size=16,color=ink,bold=false){
      c.font=(bold?'bold ':'')+size+'px Arial';c.fillStyle=color;c.fillText(s,a,b);
    }
    function line(a,b,d,e,color=grid,w=1){
      c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    c.fillStyle='#f7fafc';c.fillRect(0,0,canvas.width,canvas.height);
    text('M03   /   Walking over five cycles',40,50,29,ink,true);
    text('Fixed world coordinates     ·     60 samples per second     ·     4.73 m in 4.83 s',40,82,17,muted);
    for(const [i,color] of [old,next].entries()){
      const a=953+i*180;line(a,52,a+35,52,color,4);text(i?'Revised':'Rejected',a+44,58,18,color,true);
    }
    function plot(top,title,unit,ticks,values){
      const y=v=>top+133*(1-(v-ticks[0])/(ticks.at(-1)-ticks[0]));
      text(title,30,top+49,17,ink,true);text(unit,30,top+73,16,muted);
      for(const tick of ticks){
        const a=y(tick);line(left,a,left+width,a);
        text(String(tick),136,a+5,14,muted);
      }
      for(let i=0;i<=5;i++)line(x(i*end/5),top,x(i*end/5),top+133);
      for(const [i,r] of series.entries()){
        c.beginPath();
        for(const [t,v] of values(r))c.lineTo(x(t),y(v));
        c.strokeStyle=i?next:old;c.lineWidth=i?2.7:3.4;c.stroke();
      }
    }
    plot(117,'Root travel','m',[0,1,2,3,4,5],r=>r.map(p=>[p.t,p.z]));
    plot(303,'Root speed','m/s',[0,.4,.8,1.2,1.6],r=>r.slice(1).map((p,i)=>[(p.t+r[i].t)/2,(p.z-r[i].z)*60]));
    plot(489,'Pelvis height','mm',[590,600,610,620,630],r=>r.map(p=>[p.t,1000*p.y]));
    text('Contact',30,672,17,ink,true);
    text('Under 10 mm',30,695,14,muted);
    for(const [j,r] of series.entries())for(const [k,label] of ['Right','Left'].entries()){
      const y=660+j*65+k*27;
      text(label,130,y+15,14,muted);
      c.fillStyle='#e0e8ed';c.fillRect(left,y,width,18);c.fillStyle=j?next:old;
      for(let i=0;i<r.length-1;i++)if(r[i].floor[k]<.01)c.fillRect(Math.round(x(r[i].t)),y,Math.round(x(r[i+1].t))-Math.round(x(r[i].t)),18);
    }
    for(let j=0;j<=5;j++)text((j*end/5).toFixed(2)+' s',x(j*end/5)-20,807,15,muted);
    line(34,832,1316,832);
    text('The two walks cover the same distance. The revised walk keeps moving through each transfer of support.',37,870,19,ink,true);
    text('Vertical guides mark cycle boundaries. Contact bars use the lowest deformed boot vertices.',37,899,16,muted);
    return canvas.toDataURL().split(',')[1];
  },[B.rows,normal.rows]);
  fs.writeFileSync(dir+'WALK_ROOT_MOTION.png',Buffer.from(png,'base64'));
});
