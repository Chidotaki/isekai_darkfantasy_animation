"""Render the saved Blender scene without rebuilding or overwriting manual edits."""
import argparse
from pathlib import Path
import sys

import bpy

OUT = Path(__file__).resolve().parents[2] / 'out' / 'voxel-cinematic-test-01'


def render(mode):
    expected = OUT / 'voxel-cinematic-test-01.blend'
    if not bpy.app.background or Path(bpy.data.filepath).resolve() != expected.resolve():
        raise RuntimeError('Load this test\'s saved .blend in background mode before rendering')
    scene = bpy.context.scene
    if scene.camera is None:
        raise RuntimeError('The saved project has no active camera')
    if (scene.render.resolution_x, scene.render.resolution_y,
        scene.render.resolution_percentage, scene.render.fps, scene.render.fps_base,
        scene.frame_start, scene.frame_end, scene.frame_step) != (1920, 1080, 100, 30, 1, 0, 449, 1):
        raise RuntimeError('Expected 1920x1080, constant 30 FPS, frames 0–449 with step 1')
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.use_file_extension = True
    scene.render.use_sequencer = False
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 2
    scene.render.use_persistent_data = False
    target = OUT / ('gate' if mode == 'gate' else 'frames')
    target.mkdir(parents=True, exist_ok=True)
    if mode == 'gate':
        for frame in (30, 150, 330):
            scene.frame_set(frame)
            scene.render.filepath = str(target / f'frame-{frame:04d}.png')
            bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath = str(target / 'frame-')
        # Re-render all frames to avoid mixing old and newly edited animation.
        scene.render.use_overwrite = True
        bpy.ops.render.render(animation=True)
    print(f'Rendered {mode} PNGs to {target}. Visual review is still required.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['gate', 'render'])
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    render(args.mode)
