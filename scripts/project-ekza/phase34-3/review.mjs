import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const session=process.argv[2];
assert(/^restricted-[a-z0-9_-]{8}$/.test(session));
const dir='out/phase34-3/private/'+session+'/';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const {candidates}=read('references/ekza-motion-candidates.json');
const metrics=read(dir+'metrics.json');
const files={};
const panels=candidates.map(({id,comparison,seconds,action})=>{
 assert(['M03','M04','M14'].includes(id));
 const m=metrics[id];
 for(const ext of ['.glb','.png','.mp4','-slow.mp4','-diagnostics.json']){
   const name=id+ext,data=fs.readFileSync(dir+name);
   assert(data.length>100);
   files[name]=createHash('sha256').update(data).digest('hex');
 }
 return `<section id="${id}"><h2>${id} &nbsp; ${({M03:'Walk',M04:'Run',M14:'Isolated prop performance'})[id]}</h2>
 <p>${m.samples} samples · ${m.seconds.toFixed(3)} s per cycle · ${(m.rmsLandmarkM*1000).toFixed(1)} mm landmark RMS · baseline ${comparison}</p>
 <video controls loop muted preload="metadata" src="${id}.mp4"></video>
 <nav><a href="${id}.mp4">Normal speed</a><a href="${id}-slow.mp4">Half speed</a><a href="${id}.png">Pose sheet</a><a href="${id}-diagnostics.json">Measurements</a></nav></section>`;
});
fs.writeFileSync(dir+'local-registry.json',JSON.stringify({session,source:read(dir+'inventory.json').sha256,candidates,metrics,files},null,2));
fs.writeFileSync(dir+'index.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; media-src 'self' file:">
<title>Ekza 34.3 • Motion review</title>
<style>body{font:16px/1.55 system-ui;background:#0f1b2a;color:#d4e2f2;margin:4vw auto;padding:0 3%;max-width:1248px}
nav{display:flex;gap:1.5em;flex-wrap:wrap}a,b{color:#80e1ca}section{margin:3em 0;border-top:1px solid #36536b}
video{width:100%;background:#253950;margin:0 0 1em}h1,h2{color:white;margin-bottom:.1em}p{max-width:78ch}</style>
<b>EKZA &nbsp; / &nbsp; 34.3 &nbsp; · &nbsp; PRIVATE REVIEW</b><h1>Authored motion comparisons</h1>
<p>Left to right, compare the evaluated Woodplank mesh, the previous Ekza clip and the new retarget. Each panel uses the same elapsed time. Gaits repeat twice. Watch the run's airborne foot and the prop's shortened silhouette. Human approval is pending.</p>
<nav><a href="#M03">Walk</a><a href="#M04">Run</a><a href="#M14">Prop</a><a href="local-registry.json">Local registry</a></nav>${panels.join('')}</html>`);
