import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {E,loadCPU,player} from '../phase34-2/common.mjs';

const base='out/phase34-4/',dir=base+'locked/';
const registry=JSON.parse(fs.readFileSync(new URL('motion-lock.json',import.meta.url)));
function checked(file,hash){
  const data=fs.readFileSync(file);
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,'Motion lock mismatch in '+file);
  return data;
}
const ids=['M14_cinematic','M14_original','M03','M03_previous'];
export function lockedMotion(id){
  assert(ids.includes(id));
  const meta=registry[id],file=dir+id+'-'+meta.sha256+'.glb';
  if(!fs.existsSync(file)){
    const data=checked(base+meta.file,meta.sha256);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(file,data,{flag:'wx'});
  }
  checked(file,meta.sha256);
  return file;
}
// The timeline integrates per-tick displacement. Only temporary poses lose
// their baked Z channel. The locked GLB retains its exact world-space track.
export async function compositionWalk(rig){
  const gl=await loadCPU(lockedMotion('M03')),seek=player(gl);
  const z=[],ps=[];
  for(let i=0;i<=58;i++){
    seek(i/60);
    const p=new E.PoseBuffer(rig);
    for(const {index,name} of rig.bones){
      const node=gl.scene.getObjectByName(name);
      p.setLocalQuat(index,node.quaternion.clone().normalize().toArray());
      if(name==='Root'){
        z.push(node.position.z);
        p.setLocalPos(index,[node.position.x,node.position.y,0]);
      }else if(name==='Hips')p.setLocalPos(index,node.position.toArray());
    }
    p.evaluateFK(true);
    ps.push(p);
  }
  assert(Math.abs(z[0])<1e-6&&Math.abs(z.at(-1)-registry.M03.root.metresPerCycle)<1e-6);
  return {ps,velocity:z.slice(1).map((value,i)=>value-z[i])};
}

export async function verifyLocks(){
  for(const id of ids){
    const meta=registry[id],ticks=id.startsWith('M03')?58:88;
    if(meta.preview)checked(base+meta.preview,meta.previewSHA256);
    checked(base+meta.file,meta.sha256);
    const gl=await loadCPU(lockedMotion(id)),seek=player(gl);
    const [clip]=gl.animations;
    assert(Math.abs(clip.duration-ticks/60)<1e-6);
    for(const track of clip.tracks)assert(track.times.length===ticks+1&&track.times.every((t,i)=>Math.abs(t-i/60)<1e-6));
    const playback=createHash('sha256');
    for(let i=0;i<=ticks*2;i++){
      seek(i/120);
      gl.scene.traverse(o=>{
        if(!o.isBone&&o.name!=='sword_blade_tip')return;
        const matrix=o.matrixWorld.elements;
        assert(matrix.every(Number.isFinite));
        playback.update(o.name+JSON.stringify(matrix.map(v=>Math.round(v*1e6))));
      });
    }
    assert.equal(playback.digest('hex'),meta.playbackSHA256,id+' playback changed');
    console.log(id,meta.status,meta.sha256);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await verifyLocks();
