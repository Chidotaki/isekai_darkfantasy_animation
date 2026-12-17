import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {loadCPU,player} from '../phase34-2/common.mjs';

const base='out/phase34-4/',dir=base+'locked/';
const registry=JSON.parse(fs.readFileSync(new URL('motion-lock.json',import.meta.url)));
function checked(file,hash){
  const data=fs.readFileSync(file);
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,'Motion lock mismatch in '+file);
  return data;
}
// Use the immutable, versioned copy, independent of the editable M14 composition.
export function lockedMotion(id){
  assert(['M14_cinematic','M14_original'].includes(id));
  const meta=registry[id],file=dir+id+'-'+meta.sha256+'.glb';
  if(!fs.existsSync(file)){
    const data=checked(base+meta.file,meta.sha256);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(file,data,{flag:'wx'});
  }
  checked(file,meta.sha256);
  return file;
}
export async function verifyLocks(){
  const c=registry.M14_cinematic;
  checked(base+c.preview,c.previewSHA256);
  for(const id of ['M14_cinematic','M14_original']){
    const meta=registry[id];
    checked(base+meta.file,meta.sha256);
    const gl=await loadCPU(lockedMotion(id)),seek=player(gl);
    const [clip]=gl.animations;
    assert(Math.abs(clip.duration-44/30)<1e-6);
    for(const track of clip.tracks)assert(track.times.length===89&&track.times.every((t,i)=>Math.abs(t-i/60)<1e-6));
    const playback=createHash('sha256');
    for(let i=0;i<=176;i++){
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
