"""Launch only the reviewed inspector with an empty, private profile.
Run within the no-network, non-elevated workspace sandbox. Do not use an
unrestricted shell as an alternative to the sandbox.
"""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile

OUT = Path('out/phase34-3').resolve()
PRIVATE = OUT / 'private'
WORKER = Path(__file__).resolve().with_name('inspect_source.py')
ALLOWED = {
    'wood': '8aeee72c8ad67f69ef5dd9b02f6fd52608367dfb71225eee3720d403ac5fe8f6',
    'walk_cycle_loop_animated_root': 'd89ffd1f613f8075e8a378c06cb6ced835e844b8487997abfa8702ec2f231385',
    'walk_cycle_root_static': '5a9a5f658512935fa78c38f33b189836b01ad1cb6a3c875e206cd7562a56ce81',
    'run_cycle_loop_animated_root': '3919a9632641011de97e865dea665a6d6dcd40337146539cb3ac2fb0e5d4a276',
    'run_cycle_loop_static_root': '25c57330dc3aedd45f4a109c0c1c1ca2d4f14ba17e260d7172bc1238919e13e2',
}

def launch(name,mode):
    if mode not in ('inventory','sample','expand','study','face') or name not in ALLOWED:
        raise ValueError('Unreviewed operation or file')
    src=PRIVATE/(name+'.blend')
    if name=='wood':
        src=PRIVATE/(PRIVATE/'wood-location.txt').read_text().strip()/'source.blend'
    if not src.resolve().is_relative_to(PRIVATE.resolve()) or src.is_symlink():
        raise ValueError('Unexpected input location')
    content=src.read_bytes()
    if hashlib.sha256(content).hexdigest()!=ALLOWED[name]:
        raise ValueError('Changed bytes. Repeat audit.')
    session=Path(tempfile.mkdtemp(prefix='restricted-',dir=PRIVATE))
    with (session/'input.blend').open('xb') as stream:
        stream.write(content)
    # No inherited PATH, credentials, proxies, config directories or user site.
    profile=str(session)
    env={k:profile for k in ('APPDATA','LOCALAPPDATA','HOME','USERPROFILE','TMP','TEMP','BLENDER_USER_CONFIG',
                              'BLENDER_USER_SCRIPTS','BLENDER_USER_DATAFILES','BLENDER_USER_EXTENSIONS')}
    env.update(SystemRoot=r'C:\Windows',WINDIR=r'C:\Windows',PATH=r'C:\Windows\System32',OPENBLAS_NUM_THREADS='1')
    exe=Path(r'D:\EkzaTools\blender-4.5.18-windows-x64\blender.exe')
    inventory=json.loads((PRIVATE/'portable-inventory.json').read_text())
    digest=next(f['sha256'] for f in inventory if f['name']=='blender-4.5.18-windows-x64/blender.exe')
    if digest!='8959b9801e03f57181df777b851119c82259820bc765e43754bffb0468b4254f' or hashlib.sha256(exe.read_bytes()).hexdigest()!=digest:
        raise ValueError('Portable executable changed')
    result=subprocess.run([str(exe),'--background','--factory-startup','--disable-autoexec',
                           '--offline-mode','--python-exit-code','17','--python',str(WORKER),
                           '--',str(OUT),name,mode,ALLOWED[name]],
                          cwd=session,env=env,stdin=subprocess.DEVNULL,timeout=180,check=True)
    print(name,mode,session.name,flush=True)

if __name__=='__main__':
    for asset in sys.argv[2:]:
        launch(asset,sys.argv[1])
