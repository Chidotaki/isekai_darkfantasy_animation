"""Small structural check, NOT a substitute for Blender/Blockbench visual review."""
import base64
import json
import math
from pathlib import Path
from blocking import classmate, leg_angles

HERE = Path(__file__).resolve().parent
for path in (HERE / 'models').glob('*.bbmodel'):
    model = json.loads(path.read_text(encoding='utf-8'))
    ids = [e['uuid'] for e in model['elements']] + [g['uuid'] for g in model['groups']]
    assert len(ids) == len(set(ids)), 'Duplicate object IDs'
    visited = []
    def walk(node):
        visited.append(node if isinstance(node, str) else node['uuid'])
        if isinstance(node, dict):
            for child in node['children']:
                walk(child)
    for node in model['outliner']:
        walk(node)
    assert sorted(ids) == sorted(visited), 'Missing, duplicated or dangling hierarchy member'
    for e in model['elements']:
        assert all(a < b for a, b in zip(e['from'], e['to']))
        assert all(f['texture'] == 0 and all(0 <= v <= 64 for v in f['uv']) for f in e['faces'].values())
    embedded = base64.b64decode(model['textures'][0]['source'].split(',')[1])
    assert embedded == (HERE / 'textures' / 'school-morning-atlas.png').read_bytes()
    groups = {g['uuid'] for g in model['groups']}
    for action in model['animations']:
        assert set(action['animators']).issubset(groups)
        for animator in action['animators'].values():
            assert all(0 <= k['time'] <= action['length'] for k in animator['keyframes'])
    print(path.name, 'hierarchy, bounds, atlas and animation references OK')
bad = []
for frame in range(450):
    state = classmate(frame)
    for side, foot in state['feet'].items():
        if not foot['angles'][3]:
            bad.append((frame, side))
        assert all(math.isfinite(n) for n in foot['angles'][:3])
print('Unreachable leg targets:', len(bad), bad[:12])
assert not bad, 'Adjust foot targets before rendering'
assert all(abs(classmate(f)['position'][0]) < .01 for f in range(450))
print('450-frame foot reach and centre-aisle root path checks passed; visual QC PENDING')
