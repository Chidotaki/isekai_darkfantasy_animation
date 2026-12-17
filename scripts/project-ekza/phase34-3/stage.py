"""Reproduce the static report for this exact ZIP after the external AV check.
Never opens Blender. Review both reports and scan the primary before launch.
"""
import hashlib
import io
import json
from pathlib import Path
import runpy
import sys
import tempfile
import zipfile

HERE=Path(__file__).resolve().parent
preflight=runpy.run_path(str(HERE/'archive_gate.py'))['preflight']
audit=runpy.run_path(str(HERE/'static_blend.py'))['audit']
source=Path(sys.argv[1])
if source.is_symlink() or source.stat().st_size!=13806602:
    raise ValueError('Unreviewed file')
raw=source.read_bytes()
if hashlib.sha256(raw).hexdigest()!='053993061a628deff6053ce7cc876977ec61b7ace85398b39198388197da26b0':
    raise ValueError('Repeat full security review')
check=preflight(raw)
if check['findings'] or len(check['inventory'])!=6:
    raise ValueError('Unexpected inventory')
root=Path('out/phase34-3/private')
root.mkdir(parents=True,exist_ok=True)
location=root/'wood-location.txt'
if location.exists():
    raise FileExistsError('Existing audit. No replacement permitted.')
folder=Path(tempfile.mkdtemp(dir=root,prefix='audit-wood-'))
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    for tag,suffix in [('backup','.blend1'),('primary','.blend')]:
        data=z.read(next(k for k in z.namelist() if k.endswith(suffix)))
        report=audit(data)
        with (folder/(tag+'-checked.json')).open('x',encoding='utf8') as f:
            json.dump(report,f,indent=2)
        if report['libraries'] or report['driverCalls'] or report['PE']:
            raise ValueError('Review required')
        if tag=='primary':
            with (folder/'source.blend').open('xb') as f:
                f.write(data)
with location.open('x') as f:
    f.write(folder.name)
print('Stop for static review and Defender scan of',folder/'source.blend')
