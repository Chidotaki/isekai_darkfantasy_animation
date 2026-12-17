import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {out,assets} from './common.mjs';
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const scripts=path.dirname(fileURLToPath(import.meta.url));
const docs='docs/project-ekza/phase34-2';
fs.writeFileSync(out+'/revision.txt',sha+'\nhttps://github.com/Chidotaki/isekai_darkfantasy_animation/pull/14\n');
const program=`from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
root,assets,scripts,docs=map(Path,sys.argv[1:])
dest=root.parent/'Ekza-34.2-review.zip'
with ZipFile(dest,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
 for name in ['index.html','revision.txt']:z.write(root/name,name)
 for d,pattern,prefix in [(root/'data','*.json','data'),(root/'films','*.mp4','films'),(root/'sheets','*.png','sheets'),(assets,'*.glb','models'),(scripts,'*.mjs','scripts'),(scripts,'*.json','scripts')]:
  for f in sorted(d.glob(pattern)):z.write(f,prefix+'/'+f.name)
 for f in docs.glob('*.md'):
  body=f.read_text(encoding='utf-8').replace('../../../public/assets/ekza-phase34-2/','models/').replace('../../../scripts/project-ekza/phase34-2/','scripts/').replace('evidence/','data/')
  for i in range(1,5):body=body.replace('data/S%d.png'%i,'sheets/S%d.png'%i)
  for name,num in [('elbow','08'),('knee','09'),('shoulder','24')]:body=body.replace('data/'+name+'.png','sheets/asakura-yuu-'+num+'.png')
  body=body.replace('../phase34-1/REFERENCES.md','REFERENCES.md')
  z.writestr(f.name,body)
 z.write(docs.parent/'phase34-1'/'REFERENCES.md','REFERENCES.md')
 for name in ['debug.png','comparison.png']:z.write(docs/'evidence'/name,'data/'+name)
with ZipFile(dest) as z:
 assert z.testzip() is None
 assert sum(n.endswith('.mp4') for n in z.namelist())==34
 print(dest,dest.stat().st_size,'bytes',len(z.namelist()),'entries')`;
execFileSync('python',['-c',program,out,assets,scripts,docs],{stdio:'inherit'});
