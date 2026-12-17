import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {T,E,q,deg,loadCPU,player} from '../phase34-2/common.mjs';
const dir='out/phase34-4/review/';
const read=name=>JSON.parse(fs.readFileSync(dir+name+'.json'));
const stats=read('stats'),demo=read('demo'),check=read('playback');
const source=JSON.parse(fs.readFileSync('references/minecraft-motion-registry.json')).sources.find(x=>x.id==='A');
const entries=[
 ['M03','Walk cycle 2 (L)','Split stride','Split stride','Alternating support'],
 ['M04','Run cycle 1 (L)','Compression','Compression','Alternating support with flight'],
 ['M11','Waving (L)','Standing','Standing','Standing wave'],
 ['M14','Sword swing horizontal (L)','Upright carry','Upright carry','Stance and weight shift'],
 ['M16','Cheer/Yay (L)','Standing','Standing','Standing cheer'],
 ['M17','Collapse on knees','Standing','Prone','Knees then torso'],
 ['M18','Fall on back','Standing','Supine','Back and head'],
 ['M19','Backflip (L)','Standing','Standing','Flight and landing']
];
const catalog=[];
for(const [id,collection,entry,exit,contact] of entries){
 const action=source.markedCollections[collection];
 assert(action);
 const movement=demo.metrics[id];
 const gl=await loadCPU(dir+id+'.glb'),seek=player(gl),duration=gl.animations[0].duration;
 const n=read(id).length-1;
 assert(Math.abs(duration-n/60)<1e-5);
 const pose=t=>{
  seek(t);
  const bones=[];gl.scene.traverse(o=>{if(o.isBone&&!o.name.startsWith('Bend_'))bones.push(o.quaternion.clone().normalize());});
  return {bones,root:gl.scene.getObjectByName('Root').position.clone(),hips:gl.scene.getObjectByName('Hips').position.clone()};
 };
 const a=pose(0),b=pose(duration),peak=Math.max(...a.bones.map((r,i)=>r.angleTo(b.bones[i])/deg));
 const gap=Math.max(a.root.distanceTo(b.root),a.hips.distanceTo(b.hips));
 const loop=peak<.01&&gap<.001;
 if(movement)assert(loop);
 const clips=[id+'.glb',...(movement?[id+'-moving.glb']:[])];
 catalog.push({id,collection,action,source:'A / Woodplank free',sourceHash:source.sha256,seconds:n/60,
  rig:'asakura-yuu / Studio V2, 34.4 ankle and grip calibration',entry,exit,root:movement?'In place and forward':'Authored pelvis with ground fit',
  loop:loop?'Endpoints aligned':'One shot',contact,requiredProp:id==='M14'?'yuu-azure-edge':null,
  nativeFPS:30,sampleFPS:60,technical:'GLB_REPLAY_VERIFIED',human:'PENDING_HUMAN_REVIEW',production:false,
  maxEndpointDegrees:peak,endpointTranslationM:gap,travel:movement??null,files:clips,
  sha256:clips.map(name=>createHash('sha256').update(fs.readFileSync(dir+name)).digest('hex'))});
}
fs.writeFileSync(dir+'library.json',JSON.stringify({rights:'Private review only. Do not redistribute.',catalog},null,2));
console.table(catalog.map(({id,maxEndpointDegrees,endpointTranslationM})=>({id,maxEndpointDegrees,endpointTranslationM})));
const cards=catalog.map(({id,collection,seconds,files})=>`<article>
<small>${id} &nbsp; · &nbsp; ${seconds.toFixed(2)} s</small>
<h3>${collection}</h3>
<a href="${id}.png">Pose comparison</a>
${['M03','M04','M14'].includes(id)?' · <a href="'+id+'.mp4">Detail video</a>':''}
<p>${files.map(s=>'<a href="'+s+'">'+s+'</a>').join(' · ')}</p></article>`).join('');
fs.writeFileSync(dir+'index.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; media-src 'self' file:">
<title>Ekza 34.4 · Yuu in motion</title>
<style>*{box-sizing:border-box}body{margin:3em auto;padding:0 4%;max-width:1370px;background:#0b1724;color:#e1ebf4;font:16px/1.55 system-ui}a,small{color:#83dccc}small{letter-spacing:.09em;font-weight:600}h1,h2,h3{margin:.25em 0}p{color:#b8c9db;max-width:78ch}video{width:100%;aspect-ratio:2;background:#142a40;margin:10px 0 28px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(274px,1fr));gap:12px;margin:20px 0}article{padding:18px;background:#142538}article p{margin-bottom:0;font-size:14px}</style>
<small>EKZA &nbsp; / &nbsp; 34.4 &nbsp; · &nbsp; PRIVATE REVIEW</small>
<h1>Asakura Yuu in motion</h1>
<p>${demo.seconds.toFixed(1)} seconds · ${demo.z.toFixed(2)} metres · 30 fps. Travel combines the walk and run with the right arm from the prop entry pose. The opening and closing holds use that same pose. Human acceptance is pending.</p>
<h2>01 &nbsp; Approach</h2><video muted controls preload="metadata" src="wide.mp4"></video>
<h2>02 &nbsp; Side view</h2><video muted controls preload="metadata" src="side.mp4"></video>
<h2>Motion library</h2>
<p>Each sheet shows the evaluated source, the first transfer, and the revised Ekza result. The three detail videos can be looped to inspect the soles and grip.</p>
<a href="library.json">Catalog</a> · <a href="final-joins.png">Transition frames</a> · <a href="Yuu.glb">Scene GLB</a>
<section>${cards}</section></html>`);
assert(check.hits===0&&stats.M14.grip<.03&&stats.M03.maxDiff<.03&&stats.M04.maxDiff<.04);
