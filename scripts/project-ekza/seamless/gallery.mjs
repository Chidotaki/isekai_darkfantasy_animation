import fs from 'node:fs';
import {out,rigs,stress} from './fixtures.mjs';
import {sequences} from './motion.mjs';

// A self-contained local review index. All paths are relative so the review
// directory can be copied to an offline workstation alongside its media.
const tests=stress.map((s,i)=>[String(i).padStart(2,'0')+'-'+s.joint,s.title]);
tests.unshift(['Bind silhouette','Neutral'],['Compound pose','Compound'],['Left chain','Left chain']);
const choices=tests.map(([file,title])=>'<option value="'+file+'">'+title+'</option>').join('');
const actors=rigs.map(r=>'<option value="'+r.metadata.id+'">'+r.metadata.displayName+'</option>').join('');
const tabs=sequences.map(s=>'<button data-clip="'+s.id+'">'+s.title+'</button>').join('');
const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ekza · Seamless Rig V2</title>
<style>
body{margin:auto;padding:32px 4vw;max-width:1250px;background:#0e1722;color:#edf4fd;font:16px/1.5 system-ui}
h1,h2{margin:6px 0 12px;line-height:1.2}h1{font-size:38px}h2{margin-top:28px}small{color:#7de5d2;letter-spacing:2px;font-weight:600}
p{color:#c4d1df;max-width:850px}select,button{padding:9px 14px;color:inherit;background:#203346;border:1px solid #425972;border-radius:5px;font:inherit;cursor:pointer}
button[aria-pressed=true]{background:#81e5d3;color:#10212d}nav{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
video,img{display:block;max-width:100%;max-height:80vh;margin:auto;background:#182635}a{color:#81e5d3}
</style>
<small>PROJECT EKZA &nbsp; / &nbsp; 34.1 &nbsp; / &nbsp; EXPERIMENTAL</small>
<h1>Seamless Rig V2</h1>
<p>Compare the same control poses on the rigid and continuous skins. Check the inside of the fold at 120°, the wrist during rotation and the boot edge on landing. Human review is pending.</p>
<h2>Joint inspection</h2>
<nav><select id="actor" aria-label="Character">${actors}</select><select id="test" aria-label="Pose">${choices}</select><button id="prev">Previous</button><button id="next">Next</button></nav>
<img id="sheet" alt="Four bend profiles from the front, side, rear and three-quarter views">
<h2>Motion comparison</h2><nav>${tabs}</nav>
<video controls muted loop playsinline preload="metadata"></video>
<p>Both panels share a root path authored against the V2 sole. The draw begins with the prop already held at the hip. The last clip repeats the same arc at half and normal speed.</p>
<p>Raw legacy tracks can still clip the body or the floor. See <a href="legacy.json">legacy results</a>, <a href="surfaces.json">joint measurements</a> and <a href="dynamic.json">motion measurements</a>.</p>
<script>
const actor=document.querySelector('#actor'),test=document.querySelector('#test'),sheet=document.querySelector('#sheet'),video=document.querySelector('video');
function update(){sheet.src=actor.value+'/'+test.value+'.png'}
test.value='08-Forearm_R';actor.onchange=test.onchange=update;update();
function advance(step){test.selectedIndex=(test.selectedIndex+step+test.length)%test.length;update()}
document.querySelector('#prev').onclick=()=>advance(-1);document.querySelector('#next').onclick=()=>advance(1);
const clips=[...document.querySelectorAll('[data-clip]')];
for(const button of clips)button.onclick=()=>{video.src=button.dataset.clip+'.mp4';for(const b of clips)b.setAttribute('aria-pressed',String(b===button))};
clips[0].click();
</script></html>`;
fs.writeFileSync(out+'/index.html',html);
