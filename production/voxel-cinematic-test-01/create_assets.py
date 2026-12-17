"""Original editable voxel assets. Python standard library only; no downloads.

Writes only this source package's models/, textures/ and shot-plan.json.
Blockbench 5 generic format; world scale is 20 model units per metre.
"""
import base64
import json
import math
from pathlib import Path
import struct
import uuid
import zlib

HERE = Path(__file__).resolve().parent
PALETTE = [
    ('skin', '#d7ae90'), ('skin_shadow', '#bc9078'),
    ('hair_yuu', '#191d24'), ('hair_edge', '#262b32'),
    ('blazer', '#293b55'), ('blazer_edge', '#374b65'),
    ('shirt', '#e4e2d6'), ('tie', '#76383e'),
    ('trousers', '#30363b'), ('shoe', '#191f27'),
    ('iris', '#51585e'), ('hair_student', '#42372e'),
    ('seat', '#476d70'), ('metal', '#a6aaa2'),
    ('interior', '#d2c9b5'), ('floor', '#4c5050'),
]


def uid(name):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'isekai-voxel-test01/' + name))


def png_atlas():
    """64px cloth/paint atlas, with restrained hand-authored pixel variation."""
    pixels = bytearray()
    for y in range(64):
        pixels.append(0)
        for x in range(64):
            color = PALETTE[(y // 16) * 4 + x // 16][1]
            rgb = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
            # Small deterministic weave; no noise library or borrowed skin.
            d = 2 if (x + 3 * y) % 7 == 0 else -1 if (x + y) % 5 == 0 else 0
            pixels.extend(max(0, min(255, c + d)) for c in rgb)
            pixels.append(255)
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>2I5B', 64, 64, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(bytes(pixels), 9)) + chunk(b'IEND', b''))


class Model:
    def __init__(self, name, atlas):
        self.name, self.elements, self.groups, self.nodes = name, [], [], {}
        self.data = {
            'meta': {'format_version': '5.0', 'model_format': 'free', 'box_uv': False},
            'name': name, 'model_identifier': name, 'resolution': {'width': 64, 'height': 64},
            'elements': self.elements, 'groups': self.groups, 'outliner': [], 'animations': [],
            'textures': [{'uuid': uid('atlas'), 'name': 'school-morning-atlas.png', 'id': '0',
                          'relative_path': '../textures/school-morning-atlas.png', 'width': 64, 'height': 64,
                          'uv_width': 64, 'uv_height': 64, 'internal': True,
                          'source': 'data:image/png;base64,' + base64.b64encode(atlas).decode()}],
        }

    def group(self, name, origin, parent=None):
        group = {'name': name, 'origin': origin, 'rotation': [0, 0, 0],
                 'uuid': uid(self.name + '/group/' + name), 'export': True, 'isOpen': True}
        self.groups.append(group)
        node = {'uuid': group['uuid'], 'isOpen': True, 'children': []}
        self.nodes[name] = node
        (self.nodes[parent]['children'] if parent else self.data['outliner']).append(node)
        return name

    def box(self, name, center, size, material, group):
        i = [p[0] for p in PALETTE].index(material)
        u, v = (i % 4) * 16, (i // 4) * 16
        element = {'name': name, 'uuid': uid(self.name + '/cube/' + name), 'type': 'cube',
                   'from': [round(c - s / 2, 4) for c, s in zip(center, size)],
                   'to': [round(c + s / 2, 4) for c, s in zip(center, size)],
                   'origin': list(center), 'rotation': [0, 0, 0], 'box_uv': False,
                   'faces': {f: {'uv': [u, v, u + 16, v + 16], 'texture': 0}
                             for f in ('north', 'east', 'south', 'west', 'up', 'down')}}
        self.elements.append(element)
        self.nodes[group]['children'].append(element['uuid'])

    def action(self, name, duration, channels, loop='loop'):
        animators = {}
        for bone, channel, values in channels:
            bone_id = uid(self.name + '/group/' + bone)
            animator = animators.setdefault(bone_id, {'name': bone, 'type': 'bone', 'keyframes': []})
            for t, xyz in values:
                animator['keyframes'].append({'uuid': uid(f'{self.name}/{name}/{bone}/{channel}/{t}'),
                    'channel': channel, 'time': t, 'interpolation': 'linear',
                    'data_points': [dict(zip(('x', 'y', 'z'), xyz))]})
        self.data['animations'].append({'uuid': uid(self.name + '/action/' + name), 'name': name,
                                       'loop': loop, 'length': duration, 'snapping': 30, 'animators': animators})

    def save(self):
        path = HERE / 'models' / (self.name + '.bbmodel')
        path.write_text(json.dumps(self.data, separators=(',', ':')), encoding='utf-8')
        return path


def character(name, atlas, yuu=False):
    m = Model(name, atlas)
    m.group('root', [0, 0, 0])
    m.group('hips', [0, 18, 0], 'root')
    m.group('torso', [0, 18.5, 0], 'hips')
    m.group('head', [0, 28, 0], 'torso')
    m.group('eyes', [0, 31.2, -3.6], 'head')
    m.box('hip_trousers', [0, 18.2, 0], [6.8, 2.1, 3.9], 'trousers', 'hips')
    m.box('blazer_body', [0, 23, 0], [7.8, 8.2, 4.1], 'blazer', 'torso')
    m.box('shirt_front', [0, 25.1, -2.09], [2.4, 4, .15], 'shirt', 'torso')
    m.box('tie_knot', [0, 26.3, -2.23], [.65, .65, .2], 'tie', 'torso')
    m.box('tie_blade', [0, 24.5, -2.23], [.62, 2.9, .2], 'tie', 'torso')
    for s in (-1, 1):
        m.box(f'lapel_{s}', [s * 1.5, 24.6, -2.2], [.65, 4.5, .28], 'blazer_edge', 'torso')
        m.box(f'pocket_{s}', [s * 2.4, 20.7, -2.16], [1.7, .3, .22], 'blazer_edge', 'torso')
    for y in (22, 20):
        m.box(f'button_{y}', [.3, y, -2.29], [.3, .3, .15], 'shoe', 'torso')
    m.box('neck', [0, 27.9, 0], [2.9, 1.7, 2.8], 'skin_shadow', 'head')
    m.box('head_volume', [0, 31.7, 0], [7.3, 7.1, 6.5], 'skin', 'head')
    m.box('nose', [0, 30.7, -3.42], [.65, .75, .5], 'skin_shadow', 'head')
    m.box('mouth', [0, 29.5, -3.31], [1.3, .17, .12], 'skin_shadow', 'head')
    hair = 'hair_yuu' if yuu else 'hair_student'
    m.box('hair_cap', [0, 35.25, .1], [7.9, 1.7, 7], hair, 'head')
    m.box('hair_back', [0, 32.5, 3.25], [7.5, 5.9, .8], hair, 'head')
    for s in (-1, 1):
        m.box(f'ear_{s}', [s * 3.8, 31.2, .1], [.7, 1.5, 1.1], 'skin_shadow', 'head')
        m.box(f'hair_side_{s}', [s * 3.65, 33.2, .45], [.65, 4.1 if yuu else 2.8, 5.5], hair, 'head')
        m.box(f'eye_white_{s}', [s * 1.65, 31.5, -3.3], [1.7, .8, .16], 'shirt', 'eyes')
        m.box(f'iris_{s}', [s * 1.65, 31.47, -3.42], [.7, .75, .15], 'iris', 'eyes')
        m.box(f'pupil_{s}', [s * 1.65, 31.5, -3.52], [.28, .56, .09], 'hair_yuu', 'eyes')
        m.box(f'brow_{s}', [s * 1.65, 32.4, -3.38], [1.7, .25, .16], hair, 'head')
    # Individually blocked fringe: asymmetric Yuu, tidier side part on the mob.
    for i, (x, y, width, length) in enumerate(
        [(-2.9, 34.0, 1.6, 2.6), (-1.3, 33.7, 1.7, 3.2), (.35, 34.1, 1.4, 2.3), (2.0, 33.9, 1.8, 2.8)] if yuu
        else [(-2.8, 34.4, 1.6, 1.5), (-.8, 34.3, 2.2, 1.8), (1.5, 34.6, 2.1, 1.2)]):
        m.box(f'fringe_{i}', [x, y, -3.4], [width, length, .9], hair, 'head')
    m.box('crown_asymmetry', [-1.5 if yuu else 1.6, 36.2, .3], [2.4, .7, 3], hair, 'head')
    if yuu:
        m.box('crown_stray', [.2, 36.7, .7], [.8, .6, 1.7], 'hair_edge', 'head')
    for side, s in [('left', -1), ('right', 1)]:
        m.group(side + '_upper_arm', [s * 4.8, 26.4, 0], 'torso')
        m.group(side + '_forearm', [s * 4.8, 21.2, 0], side + '_upper_arm')
        m.box(side + '_sleeve', [s * 4.8, 24, 0], [2.1, 4.8, 3], 'blazer', side + '_upper_arm')
        m.box(side + '_lower_sleeve', [s * 4.8, 19.2, 0], [1.95, 4.2, 2.8], 'blazer', side + '_forearm')
        m.box(side + '_cuff', [s * 4.8, 17.1, 0], [1.95, .5, 2.8], 'shirt', side + '_forearm')
        m.box(side + '_hand', [s * 4.8, 16.15, -.05], [1.9, 1.55, 2.5], 'skin', side + '_forearm')
        m.group(side + '_thigh', [s * 1.9, 18, 0], 'hips')
        m.group(side + '_shin', [s * 1.9, 9, 0], side + '_thigh')
        m.group(side + '_foot', [s * 1.9, 1.3, 0], side + '_shin')
        m.box(side + '_trouser_upper', [s * 1.9, 13.8, 0], [3, 8.4, 3.6], 'trousers', side + '_thigh')
        m.box(side + '_trouser_lower', [s * 1.9, 5, 0], [2.8, 8, 3.4], 'trousers', side + '_shin')
        m.box(side + '_shoe', [s * 1.9, .65, -.7], [3.1, 1.3, 5], 'shoe', side + '_foot')
    if yuu:
        m.group('phone', [4.8, 16.1, -1.35], 'right_forearm')
        m.box('phone_body', [4.8, 16, -1.5], [1.8, 3.1, .33], 'shoe', 'phone')
        m.box('phone_screen', [4.8, 16, -1.7], [1.5, 2.5, .09], 'iris', 'phone')
    else:
        m.group('backpack', [0, 25, 2.3], 'torso')
        m.box('backpack_main', [0, 23, 3.8], [6, 7, 2.8], 'trousers', 'backpack')
        m.box('backpack_pocket', [0, 21.5, 5.3], [4.7, 3.2, .7], 'shoe', 'backpack')
        for s in (-1, 1):
            m.box(f'backpack_strap_{s}', [s * 2.6, 24.4, -2.35], [.65, 5.5, .3], 'trousers', 'backpack')
    m.action('idle_breath', 3, [('torso', 'rotation', [(0, [0, 0, 0]), (1.5, [.6, 0, 0]), (3, [0, 0, 0])])])
    sit = [(side + '_thigh', 'rotation', [(0, [90, 0, 0])]) for side in ('left', 'right')]
    sit += [(side + '_shin', 'rotation', [(0, [-90, 0, 0])]) for side in ('left', 'right')]
    sit += [('root', 'position', [(0, [0, -9, 0])])]
    if yuu:
        sit += [('head', 'rotation', [(0, [12, 0, 0])]), ('right_upper_arm', 'rotation', [(0, [25, 0, -5])]),
                ('right_forearm', 'rotation', [(0, [65, 0, 0])]), ('left_upper_arm', 'rotation', [(0, [15, 0, 4])]),
                ('left_forearm', 'rotation', [(0, [30, 0, 0])])]
    m.action('sit_phone' if yuu else 'sit', 1, sit, 'hold')
    walk = []
    for side, sign in [('left', 1), ('right', -1)]:
        walk += [(side + '_thigh', 'rotation', [(t, [sign * a, 0, 0]) for t, a in [(0, 20), (.4, -20), (.8, 20)]])]
        walk += [(side + '_upper_arm', 'rotation', [(t, [-sign * a, 0, 0]) for t, a in [(0, 10), (.4, -10), (.8, 10)]])]
    m.action('walk_blocking', .8, walk)
    return m


def bus(atlas):
    m = Model('school-bus-interior', atlas)
    m.group('bus', [0, 0, 0])
    m.group('shell', [0, 0, 0], 'bus')
    m.box('floor', [0, -1, 0], [64, 2, 152], 'floor', 'shell')
    m.box('ceiling', [0, 43, 0], [64, 1.5, 152], 'interior', 'shell')
    for side in (-1, 1):
        m.box(f'lower_wall_{side}', [side * 31.5, 10, 0], [1.5, 20, 152], 'interior', 'shell')
        m.box(f'window_header_{side}', [side * 31.5, 39, 0], [1.5, 7, 152], 'interior', 'shell')
        m.box(f'window_sill_{side}', [side * 31, 20.4, 0], [2.6, .8, 152], 'metal', 'shell')
        for i, z in enumerate(range(-75, 77, 18)):
            m.box(f'window_post_{side}_{i}', [side * 31.5, 28, z], [1.5, 16, 1], 'metal', 'shell')
        m.box(f'overhead_rail_{side}', [side * 9.7, 39, 0], [.6, .6, 146], 'metal', 'shell')
        for z in (-55, -1, 53):
            m.box(f'rail_hanger_{side}_{z}', [side * 9.7, 41, z], [.5, 4, .5], 'metal', 'shell')
    for row, z in enumerate((-46, -28, -10, 8, 26, 44)):
        for side in (-1, 1):
            for seat, x in enumerate((14, 25)):
                name = f'row{row}_{side}_{seat}'
                m.group(name, [side * x, 0, z], 'bus')
                m.box(name + '_cushion', [side * x, 7.8, z], [10, 1.2, 10.4], 'seat', name)
                m.box(name + '_back', [side * x, 16.5, z + 5.3], [10, 16, 1.8], 'seat', name)
                m.box(name + '_headrest', [side * x, 25, z + 5.3], [9.8, 2.1, 2], 'seat', name)
                m.box(name + '_leg', [side * x, 4, z + 1], [1.1, 8, 1.1], 'metal', name)
                m.box(name + '_grabrail', [side * x, 23, z + 6.5], [7.5, .55, .55], 'metal', name)
    return m


def main():
    (HERE / 'models').mkdir(exist_ok=True)
    (HERE / 'textures').mkdir(exist_ok=True)
    atlas = png_atlas()
    (HERE / 'textures' / 'school-morning-atlas.png').write_bytes(atlas)
    for model in (character('asakura-yuu', atlas, True), character('male-classmate', atlas), bus(atlas)):
        model.save()
        print(model.name, len(model.elements), 'cuboids;', len(model.groups), 'groups')
    plan = {'version': '0.1.0-source-only', 'fps': 30, 'width': 1920, 'height': 1080,
            'unitsPerMetre': 20, 'totalFrames': 450, 'renderStatus': 'not-rendered',
            'source': 'User-supplied Voxel Cinematic Test 01 brief; private manuscript unavailable',
            'continuity': {'yuuSeat': 'row3_-1_1', 'emptySeat': 'row3_-1_0', 'aisleWidthMetres': .9},
            'shots': [{'id': 's001-sh001', 'start': 0, 'frames': 120, 'action': 'Phone; aisle camera approach'},
                      {'id': 's001-sh002', 'start': 120, 'frames': 150, 'action': 'Classmate approaches and stops; Yuu raises gaze'},
                      {'id': 's001-sh003', 'start': 270, 'frames': 180, 'action': 'Classmate turns and leaves; empty-seat cut at frame 315'}],
            'qualityGateFrames': [30, 150, 330], 'handles': 0,
            'note': 'Test-local shot mapping follows this brief, not a rewrite of chapter1-plan.json.'}
    (HERE / 'shot-plan.json').write_text(json.dumps(plan, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
