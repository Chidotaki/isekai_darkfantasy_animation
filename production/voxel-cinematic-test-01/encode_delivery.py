"""Encode only real Blender frames; never synthesize missing visual content.

Uses the project's existing Remotion FFmpeg/FFprobe binaries, sequentially.
Writes untracked out/voxel-cinematic-test-01/ outputs. Existing MP4s are preserved.
"""
import hashlib
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
OUT = REPO / 'out' / 'voxel-cinematic-test-01'


def binary(name):
    for root in (REPO, *REPO.parents):
        candidate = root / 'node_modules' / '@remotion' / 'compositor-win32-x64-msvc' / (name + '.exe')
        if candidate.is_file():
            return str(candidate)
    raise RuntimeError('Existing Remotion FFmpeg/FFprobe not found; no binaries will be downloaded')


def main():
    plan = json.loads((HERE / 'shot-plan.json').read_text(encoding='utf-8'))
    for frame in range(450):
        if not (OUT / 'frames' / f'frame-{frame:04d}.png').is_file():
            raise RuntimeError(f'Missing real render at frame {frame}; render and review Blender output first')
    entries = [(s['id'] + '-v001', s['start'], s['frames']) for s in plan['shots']]
    entries.append(('voxel-cinematic-test-01', 0, 450))
    for name, _, _ in entries:
        if (OUT / (name + '.mp4')).exists():
            raise RuntimeError(f'{name}.mp4 already exists; move reviewed outputs aside explicitly before rerunning')
    ffmpeg, ffprobe = binary('ffmpeg'), binary('ffprobe')
    delivered = []
    for name, start, count in entries:
        output = OUT / (name + '.mp4')
        subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-n', '-framerate', '30',
                        '-start_number', str(start), '-i', str(OUT / 'frames' / 'frame-%04d.png'),
                        '-frames:v', str(count), '-an', '-c:v', 'libx264', '-threads', '1',
                        '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
                        '-movflags', '+faststart', str(output)], check=True)
        probe = json.loads(subprocess.check_output([ffprobe, '-v', 'error', '-show_streams', '-of', 'json', str(output)]))
        streams = probe['streams']
        assert len(streams) == 1 and streams[0]['codec_type'] == 'video', 'Unexpected audio stream'
        video = streams[0]
        assert (video['codec_name'], video['width'], video['height']) == ('h264', 1920, 1080)
        assert int(video['nb_frames']) == count and video['r_frame_rate'] == '30/1'
        delivered.append({'id': name, 'version': 'v001', 'path': str(output.relative_to(REPO)).replace('\\', '/'),
                          'measuredFrames': int(video['nb_frames']), 'durationSeconds': float(video['duration']),
                          'fps': 30, 'sourceStartFrame': start, 'handles': 0, 'trimBefore': 0,
                          'sha256': hashlib.sha256(output.read_bytes()).hexdigest()})
    (OUT / 'delivery-manifest.json').write_text(json.dumps({'status': 'encoded-awaiting-visual-approval',
                                                          'media': delivered}, indent=2) + '\n', encoding='utf-8')
    print('Encoded 3 shots and combined preview. Inspect all shots before visual approval.')


if __name__ == '__main__':
    main()
