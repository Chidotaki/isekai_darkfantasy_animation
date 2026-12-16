import fs from 'node:fs';
import {out,read,write,rigs,cases} from './common.mjs';
import {studies} from './studies.mjs';
const groups=[
 ['Compare',['ABCD','ABCD-slow']],
 ['S5   ·   Normal speed',['S1','S2','S3','S4','S6']],
 ['Slow motion',['S1-slow','S2-slow','S3-slow','S4-slow']],
 ['Coordinates',['S0','S0-debug','S1-debug','S2-debug','S3-debug','S4-debug']],
 ['Articulation',['D1','D2','D3','D4']],
 ['Locomotion',['L1','L2','L3','L4','L5']],
 ['Prop',['W1','W2','W3','W4']],
 ['Support',['contact-old','contact-S1','contact-L2','contact-D4']]
];
const media={...read('render-compare'),...read('render-films'),...read('render-debug')};
const summary={filmSeconds:Object.values(media).reduce((a,m)=>a+m.seconds,0),frames:Object.values(media).reduce((a,m)=>a+m.frames,0),studies:{}};
const curves={};
for(const s of studies){
 const d=read(s.id),rows=d.results.studio.rows;
 summary.studies[s.id]={compileSeconds:d.compileSeconds,...d.results.studio.stats};
 if(s.prop)curves[s.id]=rows.map((r,i)=>{
  const prev=rows[Math.max(0,i-1)];
  const speed=n=>60*Math.hypot(...r[n].map((x,k)=>x-prev[n][k]));
  const leading=r.edge.reduce((a,x,k)=>a+x*(r.tip[k]-prev.tip[k]),0);
  return [speed('tip'),speed('grip'),Math.asin(r.long[1])*180/Math.PI,leading].map(x=>+x.toFixed(4));
 });
}
write('summary',summary);console.log(summary.filmSeconds,summary.frames);
const buttons=groups.map(([title,ids])=>'<h3>'+title+'</h3>'+ids.map(id=>{
 const name=studies.find(s=>s.id===id.split('-')[0])?.name;
 return '<button data-clip="'+id+'">'+id+' &nbsp; '+(name??(id.startsWith('ABCD')?'Motion × rig':'Floor fit'))+'</button>';
}).join('')).join('');
const sheets=rigs.map(r=>'<details><summary>'+r.metadata.id+' · 33 joint sheets</summary>'+cases.map(({title},i)=>
 '<a href="sheets/'+r.metadata.id+'-'+String(i).padStart(2,'0')+'.png">'+title+'</a>').join('')+'</details>').join('');
fs.writeFileSync(out+'/index.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Ekza · Motion review 34.2</title>
<style>
*{box-sizing:border-box}body{background:#0c111a;color:#e3eaf5;font:15px/1.4 system-ui;margin:0}
main{max-width:1520px;margin:auto;display:grid;grid-template-columns:255px minmax(0,1fr);gap:24px;padding:24px}
nav{height:calc(100vh - 48px);overflow:auto;padding-right:12px}section{min-width:0}
h3,small{color:#82daca;text-transform:uppercase;letter-spacing:.1em;font-size:11px}
h3{margin:20px 0 6px}h1{font-size:22px;margin:2px 0 12px}button,a,summary{color:inherit;cursor:pointer}
button,a{border:none;border-radius:5px;background:#192433;padding:8px;text-align:left;font:inherit}
nav button,details a{display:block;width:100%;margin:3px 0;font-size:13px}button:hover,button.active{background:#30665f;color:white}
video{width:100%;max-height:64vh;display:block;background:#101820}
#bar{display:flex;align-items:center;gap:8px;margin:12px 0}input{flex:1;min-width:60px;accent-color:#82daca}
#graph{width:100%;height:68px}p{font-size:13px;color:#adbed3;margin:6px 0}details{padding:8px 0}
@media(max-width:780px){main{display:flex;flex-direction:column;padding:12px;gap:8px}nav{order:2;height:auto}#bar{flex-wrap:wrap}}
</style>
<main><nav><small>EKZA &nbsp; / &nbsp; 34.2</small>${buttons}<h3>Joint atlas</h3>${sheets}</nav>
<section><small>Character Design V1 &nbsp; / &nbsp; visual review pending</small><h1 id="title"></h1>
<video controls playsinline loop muted></video>
<div id="bar"><button id="prev">−1</button><input id="scrub" type="range" min="0" value="0" step="1"><button id="next">+1</button><output></output><a id="sheet" hidden>Poses ↗</a></div>
<p id="note"></p><canvas id="graph" width="1080" height="90"></canvas><p id="numbers"></p>
<p>Use the arrows to step through frames. The diagnostic paths show the baked tip and grip in color, with the intended paths dashed in white. Each dot spans ten samples. Purple marks the reference plane.</p>
</section></main><script>
const curves=${JSON.stringify(curves)},media=${JSON.stringify(media)};
const el=s=>document.querySelector(s),video=el('video'),scrub=el('#scrub'),canvas=el('#graph'),c=canvas.getContext('2d');
let name='',rows,n;
function draw(i){
 scrub.value=i;el('output').textContent=(i+1)+' / '+n;
 if(!rows)return;
 const f=Math.min(rows.length-1,i*(name.endsWith('-debug')||name.endsWith('-slow')?1:2));
 const [tip,grip,elevation,edge]=rows[f];
 el('#numbers').textContent='Tip '+tip.toFixed(2)+' m/s   ·   Grip '+grip.toFixed(2)+' m/s   ·   Elevation '+elevation.toFixed(1)+'°   ·   '+(Math.abs(edge)<.0001?'Still':edge>0?'Bright side leading':'Opposite side leading');
 c.clearRect(0,0,1080,90);
 const peak=Math.max(.1,...rows.flatMap(r=>r.slice(0,2)));
 for(let k=0;k<2;k++){
  c.beginPath();c.strokeStyle=['#54e5ff','#ffc260'][k];c.lineWidth=2;
  rows.forEach((r,j)=>c.lineTo(j*1078/(rows.length-1),85-r[k]*80/peak));c.stroke();
 }
 c.fillStyle='white';c.fillRect(f*1078/(rows.length-1),0,2,90);
}
function step(i){video.pause();i=Math.max(0,Math.min(n-1,i));video.currentTime=(i+.2)/30;draw(i)}
function openClip(b){
 name=b.dataset.clip;
 document.querySelectorAll('[data-clip]').forEach(o=>o.classList.toggle('active',b===o));
 const id=name.split('-')[0];rows=curves[id];n=media[name].frames;scrub.max=n-1;
 el('#title').textContent=b.textContent;video.src='films/'+name+'.mp4';
 el('#graph').hidden=!rows;el('#numbers').textContent='';
 el('#sheet').hidden=!/^[SWDL][0-9]$/.test(id);el('#sheet').href='sheets/'+id+'.png';
 el('#note').textContent=name.startsWith('ABCD')?'Top row shows 34.1 motion. Bottom row shows the new horizontal study. Compare columns for deformation and rows for motion.':name.startsWith('contact')?'Upper row shares root tracks. Lower row fits each rig independently to the requested floor clearance.':rows?'Tip speed in cyan and grip speed in gold. Both share the same scale.':'Fixed cameras · 30 fps';
 draw(0);
}
document.querySelectorAll('[data-clip]').forEach(b=>b.onclick=()=>openClip(b));
scrub.oninput=()=>step(+scrub.value);el('#prev').onclick=()=>step(+scrub.value-1);el('#next').onclick=()=>step(+scrub.value+1);
document.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(+scrub.value+(e.key==='ArrowRight'?1:-1))}};
function tick(){if(!video.paused)draw(Math.min(n-1,Math.floor(video.currentTime*30)));requestAnimationFrame(tick)}
video.onseeked=()=>draw(Math.min(n-1,Math.floor(video.currentTime*30)));openClip(el('[data-clip]'));tick();
</script></html>`);
