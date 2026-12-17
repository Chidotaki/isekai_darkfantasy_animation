"""Editable deterministic acting data, no Blender import or side effects.

Metres, radians, Blender axes: +Y bus front, +Z up. Clip frames are 0-based.
Foot targets are held during stance; a two-link solve bends only rigid segments.
"""
import math


def smooth(a, b, frame):
    t = max(0, min(1, (frame - a) / (b - a)))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def leg_angles(forward, ankle_height, hip_height):
    upper, lower = .45, .385
    down = hip_height - ankle_height
    raw_distance = math.hypot(forward, down)
    distance = min(upper + lower - .00001, max(abs(upper - lower) + .00001, raw_distance))
    knee = math.acos(max(-1, min(1, (distance * distance - upper * upper - lower * lower) / (2 * upper * lower))))
    thigh = math.atan2(forward, down) + math.acos(max(-1, min(1, (upper * upper + distance * distance - lower * lower) / (2 * upper * distance))))
    return thigh, -knee, knee - thigh, raw_distance <= upper + lower


def foot_track(frame, initial, steps):
    position = initial
    for start, end, destination in steps:
        if frame < start:
            break
        if frame < end:
            t = smooth(start, end, frame)
            return lerp(position, destination, t), .065 + .055 * math.sin(math.pi * t)
        position = destination
    return position, .065


def classmate(frame):
    # Stop and settle before frame 150. Slow pivot, then leave toward the rear.
    root_y = lerp(.55, -.4, smooth(120, 148, frame)) if frame < 270 else -.4
    if frame < 120:
        root_y = 2.6  # Off-camera staging; the approach begins at the shot-2 cut.
    heading = math.pi * smooth(270, 294, frame)
    if frame >= 294:
        root_y = lerp(-.4, -2.6, smooth(294, 390, frame))
    root_z = -.065
    feet = {}
    for side, sign in [('left', -1), ('right', 1)]:
        if frame < 270:
            steps = ([(120, 129, .12), (136, 145, -.4)] if sign == -1
                     else [(126, 137, -.25), (141, 148, -.4)])
            y, z = foot_track(frame, .55, steps)
            if frame < 120:
                y = 2.6
        elif frame < 294:
            # Pivot each foot around the vertical axis without translating its centre.
            y, z = -.4, .065
        else:
            starts = [294, 318, 342, 366] if sign == -1 else [306, 330, 354, 378]
            steps = [(s, s + 12, lerp(-.4, -2.6, smooth(294, 390, s + 18))) for s in starts]
            y, z = foot_track(frame, -.4, steps)
        direction = 1 if frame < 294 else -1
        feet[side] = {'worldY': y, 'height': z,
                      'angles': leg_angles(direction * (y - root_y), z, root_z + .9)}
    activity = (smooth(120, 126, frame) * (1 - smooth(142, 148, frame))
                + smooth(294, 302, frame) * (1 - smooth(382, 390, frame)))
    arm = math.radians(8) * math.sin((frame - 120) * math.pi / 12) * activity
    return {'position': [0, root_y, root_z], 'heading': heading, 'feet': feet, 'armSwing': arm}


def yuu(frame):
    glance = smooth(140, 160, frame)
    follow = smooth(270, 295, frame)
    settle = smooth(335, 370, frame)
    return {'headPitch': math.radians(12 * (1 - glance) + 3 * settle),
            'headYaw': math.radians(-16 * glance - 8 * follow + 14 * settle),
            'breath': math.radians(.45) * math.sin(frame * 2 * math.pi / 94),
            'eyeShift': .012 * glance + .008 * follow - .01 * settle,
            'blink': min(abs(frame - b) for b in (78, 208, 360)) <= 2}


CAMERAS = [
    # The camera stays on the aisle side of Yuu's seat; no reverse screen direction.
    (0, 119, (.08, 1.55, 1.88), (.02, .60, 1.65), (-1.08, -.2, 1.14), 43),
    (120, 269, (.18, .35, 1.55), (.12, .30, 1.50), (-.65, -.35, 1.08), 37),
    (270, 314, (.12, .30, 1.50), (.14, .28, 1.48), (-.62, -.38, 1.04), 37),
    (315, 449, (.12, .10, 1.24), (.08, .05, 1.21), (-.77, -.44, .78), 48),
]
