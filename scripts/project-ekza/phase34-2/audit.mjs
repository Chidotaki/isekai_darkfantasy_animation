import {E,rigs,loadCPU,player,write} from './common.mjs';
import {inspectFrame,describe} from './frame.mjs';
const g=await loadCPU('out/phase34-1/slash-bevel.glb'),seek=player(g);
const {sample,contractData}=inspectFrame(g.scene,E.seamlessRig(rigs[0]));
const rows=Array.from({length:144},(_,i)=>{seek(i/30);return sample(i/30)});
const stats={normal:describe(rows.slice(96)),cross:describe(rows.slice(120,130)),slow:describe(rows.slice(0,96))};
console.log(stats);
for(const i of [96,110,120,124,128,136,143])console.log(i,...['grip','long','edge','tip'].map(n=>rows[i][n].map(x=>x.toFixed(2)).join(',')));
write('original-144',{rows,stats,contractData});
