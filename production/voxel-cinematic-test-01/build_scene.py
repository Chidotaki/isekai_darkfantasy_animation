"""Blender 4.2+ scene builder, not a renderer embedded in Remotion.

Run with --background --factory-startup --python <this file> -- [--gate | --render].
Default: build and save editable .blend only. --gate renders 30/150/330 PNGs.
--render renders all 450 PNG frames; review the gate before doing this.
No external scripts, network, plugins, downloaded art, or destructive file cleanup.
The Blender execution/visual gate is PENDING on the authoring machine.
"""
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from blocking import CAMERAS, classmate, lerp, smooth, yuu

REPO = HERE.parents[1]
OUT = REPO / 'out' / 'voxel-cinematic-test-01'
SCALE = 20


def vec(bb):
    return Vector((bb[0] / SCALE, -bb[2] / SCALE, bb[1] / SCALE))


def import_model(filename, prefix):
    data = json.loads((HERE / 'models' / filename).read_text(encoding='utf-8'))
    groups = {g['uuid']: g for g in data['groups']}
    elements = {e['uuid']: e for e in data['elements']}
    bones, meshes = {}, {}
    image = bpy.data.images.load(str(HERE / 'textures' / 'school-morning-atlas.png'), check_existing=True)
    material = bpy.data.materials.get('School morning atlas')
    if material is None:
        material = bpy.data.materials.new('School morning atlas')
        material.use_nodes = True
        bsdf = material.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value = .82
        if 'Specular IOR Level' in bsdf.inputs:
            bsdf.inputs['Specular IOR Level'].default_value = .22
        texture = material.node_tree.nodes.new('ShaderNodeTexImage')
        texture.image, texture.interpolation = image, 'Closest'
        material.node_tree.links.new(texture.outputs['Color'], bsdf.inputs['Base Color'])

    def visit(node, parent=None, origin=Vector()):
        if isinstance(node, dict):
            group = groups[node['uuid']]
            obj = bpy.data.objects.new(prefix + '/' + group['name'], None)
            bpy.context.collection.objects.link(obj)
            obj.parent = parent
            absolute = vec(group['origin'])
            obj.location = absolute - origin
            obj.empty_display_type, obj.empty_display_size = 'PLAIN_AXES', .05
            bones[group['name']] = obj
            for child in node['children']:
                visit(child, obj, absolute)
            return
        e = elements[node]
        low, high = e['from'], e['to']
        points = [vec((x, y, z)) - origin for x, y, z in
                  [(low[0], low[1], low[2]), (high[0], low[1], low[2]),
                   (high[0], high[1], low[2]), (low[0], high[1], low[2]),
                   (low[0], low[1], high[2]), (high[0], low[1], high[2]),
                   (high[0], high[1], high[2]), (low[0], high[1], high[2])]]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 4, 7, 3), (1, 2, 6, 5), (0, 1, 5, 4), (3, 7, 6, 2)]
        mesh = bpy.data.meshes.new(prefix + '/' + e['name'])
        mesh.from_pydata(points, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.data.materials.append(material)
        uv = mesh.uv_layers.new(name='Atlas')
        u1, v1, u2, v2 = e['faces']['north']['uv']
        corners = [(u1 / 64, 1 - v2 / 64), (u2 / 64, 1 - v2 / 64),
                   (u2 / 64, 1 - v1 / 64), (u1 / 64, 1 - v1 / 64)]
        for poly in mesh.polygons:
            for loop, xy in zip(poly.loop_indices, corners):
                uv.data[loop].uv = xy
        bevel = obj.modifiers.new('Restrained edge highlight', 'BEVEL')
        bevel.width, bevel.segments = .002, 1
        meshes[e['name']] = obj

    for root in data['outliner']:
        visit(root)
    return bones, meshes


def pose(bones, group, rotation, frame):
    obj = bones[group]
    obj.rotation_euler = rotation
    obj.keyframe_insert('rotation_euler', frame=frame)


def sitting(bones, location):
    bones['root'].location = location
    for side in ('left', 'right'):
        bones[side + '_thigh'].rotation_euler.x = math.pi / 2
        bones[side + '_shin'].rotation_euler.x = -math.pi / 2


def light(name, kind, location, energy, color, size=4):
    data = bpy.data.lights.new(name, kind)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location, data.energy, data.color = location, energy, color
    if kind == 'AREA':
        data.shape, data.size = 'DISK', size
        obj.rotation_euler = (Vector((0, 0, 1)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


def scenery():
    # Only exterior 3D cuboids. No planes with illustration backdrops.
    materials = []
    for name, color in [('hill', (.22, .30, .24, 1)), ('tree', (.17, .25, .20, 1)), ('field', (.39, .42, .28, 1))]:
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = color
        materials.append(mat)
    objects = []
    for side in (-1, 1):
        for i in range(18):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(side * (5 + i % 3), -16 + i * 2.2, -.1))
            obj = bpy.context.object
            obj.name = f'Exterior block landscape {side} {i}'
            obj.scale = (2.5, 2.4, 1 + (i % 3) * .6)
            obj.data.materials.append(materials[i % 3])
            objects.append(obj)
    for obj in objects:
        initial = obj.location.copy()
        for f in (0, 449):
            obj.location = initial + Vector((0, -f / 30 * .55, 0))
            obj.keyframe_insert('location', frame=f)


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--gate', action='store_true')
    mode.add_argument('--render', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    OUT.mkdir(parents=True, exist_ok=True)
    # --factory-startup is required by documented commands; refuse to clear a user's project.
    if bpy.data.filepath:
        raise RuntimeError('Run in a fresh --factory-startup background session, not an existing .blend')
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE' if bpy.app.version >= (5, 0, 0) else 'BLENDER_EEVEE_NEXT'
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage, scene.render.fps = 100, 30
    scene.frame_start, scene.frame_end = 0, 449
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.film_transparent = False
    scene.view_settings.view_transform = 'AgX'
    if hasattr(scene, 'eevee') and hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 32
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.38, .48, .62, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .35
    import_model('school-bus-interior.bbmodel', 'Bus')
    yuu_bones, _ = import_model('asakura-yuu.bbmodel', 'Yuu')
    student_bones, _ = import_model('male-classmate.bbmodel', 'Classmate')
    sitting(yuu_bones, (-1.25, -.4, -.45))
    # Distant, unnamed students share the same scale/material language.
    for i, location in enumerate([(1.25, 1.4, -.45), (-1.25, -2.2, -.45)]):
        bones, meshes = import_model('male-classmate.bbmodel', f'Background student {i}')
        sitting(bones, location)
        for name, obj in meshes.items():
            if name.startswith('backpack'):
                obj.hide_render, obj.hide_viewport = True, True
        bones['head'].rotation_euler.z = -.08 if i else .10
    scenery()
    sun = light('Morning sun', 'SUN', (0, 0, 6), 2.1, (1, .81, .60))
    sun.rotation_euler = (math.radians(34), math.radians(-42), math.radians(-25))
    sun.data.angle = math.radians(8)
    light('Window bounce', 'AREA', (-3.5, .5, 3.1), 320, (1, .87, .69), 4)
    light('Aisle fill', 'AREA', (.8, .2, 2), 45, (.68, .78, 1), 3)
    camera_data = bpy.data.cameras.new('Cinematic camera')
    camera = bpy.data.objects.new('Cinematic camera', camera_data)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    camera_data.sensor_width, camera_data.clip_start, camera_data.clip_end = 36, .035, 100
    camera_data.dof.use_dof = False  # Keep eyes, aisle geometry and the empty seat readable.

    for frame in range(450):
        acting = yuu(frame)
        pose(yuu_bones, 'torso', (acting['breath'], 0, 0), frame)
        pose(yuu_bones, 'head', (acting['headPitch'], 0, acting['headYaw']), frame)
        pose(yuu_bones, 'right_upper_arm', (math.radians(25), math.radians(5), 0), frame)
        pose(yuu_bones, 'right_forearm', (math.radians(65), 0, 0), frame)
        pose(yuu_bones, 'left_upper_arm', (math.radians(15), math.radians(-4), 0), frame)
        pose(yuu_bones, 'left_forearm', (math.radians(30), 0, 0), frame)
        eyes = yuu_bones['eyes']
        eyes.location.x = acting['eyeShift']
        eyes.scale.z = .12 if acting['blink'] else 1
        eyes.keyframe_insert('location', frame=frame)
        eyes.keyframe_insert('scale', frame=frame)
        state = classmate(frame)
        root = student_bones['root']
        root.location = state['position']
        root.rotation_euler.z = state['heading']
        root.keyframe_insert('location', frame=frame)
        root.keyframe_insert('rotation_euler', frame=frame)
        for side, sign in [('left', 1), ('right', -1)]:
            angles = state['feet'][side]['angles']
            for part, angle in zip(('thigh', 'shin', 'foot'), angles[:3]):
                pose(student_bones, side + '_' + part, (angle, 0, 0), frame)
            pose(student_bones, side + '_upper_arm', (sign * state['armSwing'], 0, 0), frame)
        pose(student_bones, 'head', (0, 0, .12 * smooth(144, 156, frame) * (1 - smooth(270, 290, frame))), frame)
        # All camera poses are keyed per frame, so no interpolation crosses a hard cut.
        for start, end, a, b, target, lens in CAMERAS:
            if start <= frame <= end:
                camera.location = tuple(lerp(x, y, smooth(start, end, frame)) for x, y in zip(a, b))
                camera.location.z += .0015 * math.sin(frame * .61)
                camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z', 'Y').to_euler()
                camera_data.lens = lens
                camera.keyframe_insert('location', frame=frame)
                camera.keyframe_insert('rotation_euler', frame=frame)
                camera_data.keyframe_insert('lens', frame=frame)
                break
    for name, frame in [('s001-sh001', 0), ('s001-sh002', 120), ('s001-sh003', 270), ('Empty seat insert', 315)]:
        marker = scene.timeline_markers.new(name, frame=frame)
        marker.camera = camera
    scene.frame_set(30)
    for image in bpy.data.images:
        if image.source == 'FILE':
            image.pack()
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'voxel-cinematic-test-01.blend'))
    if args.gate:
        (OUT / 'gate').mkdir(exist_ok=True)
        for frame in (30, 150, 330):
            scene.frame_set(frame)
            scene.render.filepath = str(OUT / 'gate' / f'frame-{frame:04d}.png')
            bpy.ops.render.render(write_still=True)
    elif args.render:
        (OUT / 'frames').mkdir(exist_ok=True)
        scene.render.filepath = str(OUT / 'frames' / 'frame-')
        bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    main()
