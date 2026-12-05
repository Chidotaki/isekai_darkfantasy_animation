"""
Generate and validate canonical 64x64 Minecraft-style skins for:
  - Asakura Yuu (asakura-yuu.png)
  - Tachibana Kairyu (tachibana-kairyu.png)

Follows blockreel-skins methodology:
  - Standard 64x64 Minecraft Java classic (4px arm) UV layout
  - Hue-shifted 3-4 tone ramps per material (< 24 colors per skin)
  - Animatable face rows preserved (brows row 3, eyes row 4, cheeks row 5, mouth row 6)
  - Opaque base layer (0 transparent base pixels) + restrained 3D overlay layer
"""

import base64
from pathlib import Path
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "voxel-skins"
TS_OUT = Path(__file__).resolve().parent.parent / "src" / "threejs" / "voxelSkinData.ts"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def hex_rgba(code: str, alpha: int = 255) -> tuple[int, int, int, int]:
    code = code.lstrip("#")
    return (int(code[0:2], 16), int(code[2:4], 16), int(code[4:6], 16), alpha)


class Skin64:
    def __init__(self) -> None:
        self.img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        self.px = self.img.load()

    def rect(self, x: int, y: int, w: int, h: int, color: str, alpha: int = 255) -> None:
        c = hex_rgba(color, alpha)
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                if 0 <= xx < 64 and 0 <= yy < 64:
                    self.px[xx, yy] = c

    def dot(self, x: int, y: int, color: str, alpha: int = 255) -> None:
        if 0 <= x < 64 and 0 <= y < 64:
            self.px[x, y] = hex_rgba(color, alpha)

    def clear(self, x: int, y: int, w: int, h: int) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                if 0 <= xx < 64 and 0 <= yy < 64:
                    self.px[xx, yy] = (0, 0, 0, 0)

    def fill_box(self, ox: int, oy: int, w: int, h: int, d: int, top: str, bottom: str, front: str, back: str, right: str, left: str) -> None:
        self.rect(ox + d, oy, w, d, top)
        self.rect(ox + d + w, oy, w, d, bottom)
        self.rect(ox, oy + d, d, h, right)
        self.rect(ox + d, oy + d, w, h, front)
        self.rect(ox + d + w, oy + d, d, h, left)
        self.rect(ox + d + w + d, oy + d, w, h, back)

    def mirror_box_x(self, src_x: int, src_y: int, dst_x: int, dst_y: int, w: int, h: int, d: int) -> None:
        """Copy a 4x12x4 limb UV block from right limb to left limb with horizontal flip per face."""
        # Face offsets relative to (ox, oy): top, bottom, right, front, left, back
        # When mirroring right limb -> left limb, outer (right) swaps with inner (left).
        faces = [
            ((d, 0, w, d), (d, 0, w, d)),                 # top
            ((d + w, 0, w, d), (d + w, 0, w, d)),         # bottom
            ((0, d, d, h), (d + w, d, d, h)),             # right -> left
            ((d, d, w, h), (d, d, w, h)),                 # front
            ((d + w, d, d, h), (0, d, d, h)),             # left -> right
            ((d + w + d, d, w, h), (d + w + d, d, w, h)), # back
        ]
        for (sx, sy, fw, fh), (dx, dy, _, _) in faces:
            for yy in range(fh):
                for xx in range(fw):
                    self.px[dst_x + dx + (fw - 1 - xx), dst_y + dy + yy] = self.px[src_x + sx + xx, src_y + sy + yy]


def paint_yuu() -> Skin64:
    s = Skin64()

    # Palette (19 colors total — hue-shifted 3-4 tone ramps)
    skin_hi, skin_base, skin_sh, skin_dp = "#f2d8c4", "#e4c2a8", "#cca387", "#b5896e"
    hair_dp, hair_base, hair_mid, hair_hi = "#191d28", "#242a38", "#343d50", "#465169"
    eye_sclera, eye_iris, eye_dark = "#eef2f6", "#586678", "#3a4452"
    blazer_dp, blazer_base, blazer_hi = "#1a2536", "#24344c", "#324663"
    shirt_hi, shirt_sh = "#eceff3", "#cfd6df"
    tie_hi, tie_dp = "#822e38", "#5e1f27"
    pants_dp, pants_base, pants_hi = "#21252e", "#2c313d", "#39404f"
    shoe_dp, shoe_hi = "#161920", "#2b303b"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)

    # Top of head (8,0,8,8): subtle messy parting & crown highlights
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 2, hair_mid)
    s.dot(11, 2, hair_hi)
    s.dot(13, 1, hair_hi)
    s.rect(8, 5, 8, 3, hair_dp)
    s.rect(10, 4, 2, 3, hair_mid)

    # Bottom of head (16,0,8,8): shaded chin/jaw so head-to-torso transition has zero bright gap
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)  # nape hair meets collar cleanly
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8) — rows 0..7
    # Rows 0-2: slightly messy black bangs
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(8, 8, 2, 3, hair_dp)
    s.rect(15, 8, 1, 3, hair_dp)
    s.dot(10, 10, hair_base)
    s.dot(11, 10, hair_dp)
    s.dot(13, 10, hair_base)
    s.dot(10, 9, hair_mid)
    s.dot(13, 9, hair_mid)

    # Subtle cheek/forehead shading
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)  # row 7 chin shadow

    # Row 3 (y=11): calm, subtle eyebrows (softer tone so they don't merge into eyes)
    s.rect(9, 11, 2, 1, hair_mid)
    s.rect(13, 11, 2, 1, hair_mid)

    # Row 4 (y=12): reserved dark-gray eyes (clear slate-gray iris + white sclera)
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13): clean cheeks
    s.dot(10, 13, skin_base)
    s.dot(13, 13, skin_base)
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)

    # Row 6 (y=14): understated, quiet neutral mouth
    s.rect(11, 14, 2, 1, skin_dp)

    # Right & Left sides of head (0,8,8,8 and 16,8,8,8)
    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, hair_base)
        if not flip:
            s.rect(ox, 11, 5, 3, hair_base)
            s.rect(ox, 14, 3, 2, hair_dp)
            s.dot(ox + 6, 11, hair_dp)  # sideburn
            s.dot(ox + 6, 12, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)  # subtle ear
            s.rect(ox + 1, 9, 4, 1, hair_mid)
        else:
            s.rect(ox + 3, 11, 5, 3, hair_base)
            s.rect(ox + 5, 14, 3, 2, hair_dp)
            s.dot(ox + 1, 11, hair_dp)  # sideburn
            s.dot(ox + 1, 12, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)  # subtle ear
            s.rect(ox + 3, 9, 4, 1, hair_mid)

    # Back of head (24,8,8,8): full messy black hair with layered shading down to nape
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 9, 6, 2, hair_mid)
    s.dot(27, 9, hair_hi)
    s.rect(24, 13, 8, 3, hair_dp)
    s.dot(26, 15, hair_base)
    s.dot(29, 15, hair_base)

    # === 2. HEAD OVERLAY / HAT (32,0) — Restrained hair silhouette volume ===
    # Top crown strands
    s.rect(40, 0, 8, 8, hair_base)
    s.clear(40, 0, 1, 1)
    s.clear(47, 0, 1, 1)
    s.rect(42, 1, 4, 2, hair_mid)
    s.dot(44, 2, hair_hi)
    # Front bangs overlay (kept above row 3 so eyes & brows stay crisp and unshadowed)
    s.rect(40, 8, 8, 2, hair_base)
    s.rect(40, 8, 1, 4, hair_dp)   # left temple lock
    s.rect(47, 8, 1, 4, hair_dp)   # right temple lock
    s.dot(42, 10, hair_mid)
    s.dot(43, 10, hair_base)
    s.dot(44, 10, hair_mid)
    s.dot(45, 10, hair_base)
    # Side & back hair volume (only upper/back portions, never floating over face)
    s.rect(32, 8, 8, 3, hair_base)
    s.rect(32, 11, 4, 3, hair_dp)
    s.rect(33, 9, 3, 1, hair_mid)
    s.rect(48, 8, 8, 3, hair_base)
    s.rect(52, 11, 4, 3, hair_dp)
    s.rect(50, 9, 3, 1, hair_mid)
    s.rect(56, 8, 8, 6, hair_base)
    s.rect(57, 9, 6, 2, hair_mid)
    s.rect(56, 13, 8, 2, hair_dp)
    s.clear(56, 14, 1, 1)
    s.clear(63, 14, 1, 1)

    # === 3. TORSO BASE (8x12x4 at 16,16) — Neat buttoned Japanese navy blazer ===
    s.fill_box(16, 16, 8, 12, 4, blazer_base, blazer_dp, blazer_base, blazer_base, blazer_dp, blazer_dp)
    # Top of torso (20,16,8,4): shirt collar + tiny tucked skin V so head sits seamlessly on collar!
    s.rect(20, 16, 8, 4, blazer_base)
    s.rect(21, 16, 6, 3, shirt_hi)
    s.rect(22, 17, 4, 2, skin_sh)

    # Front torso (20,20,8,12)
    s.rect(20, 20, 8, 12, blazer_base)
    s.rect(20, 20, 1, 12, blazer_dp)
    s.rect(27, 20, 1, 12, blazer_dp)
    # Crisp white shirt collar V-opening
    s.rect(22, 20, 4, 2, shirt_hi)
    s.rect(23, 22, 2, 3, shirt_sh)
    # Muted crimson tie
    s.rect(23, 20, 2, 1, tie_dp)
    s.rect(23, 21, 2, 3, tie_hi)
    s.dot(23, 24, tie_dp)
    # Lapel shading
    s.dot(21, 21, blazer_hi)
    s.dot(26, 21, blazer_hi)
    s.dot(22, 23, blazer_hi)
    s.dot(25, 23, blazer_hi)
    # Center closure & subtle buttons
    s.rect(23, 25, 1, 6, blazer_dp)
    s.dot(24, 26, blazer_hi)
    s.dot(24, 29, blazer_hi)
    # Bottom blazer hem shadow
    s.rect(20, 31, 8, 1, blazer_dp)

    # Back torso (32,20,8,12)
    s.rect(32, 20, 8, 12, blazer_base)
    s.rect(33, 20, 6, 1, blazer_hi)  # back collar ridge
    s.rect(32, 20, 1, 12, blazer_dp)
    s.rect(39, 20, 1, 12, blazer_dp)
    s.rect(35, 22, 2, 8, blazer_dp)  # subtle center back seam
    s.rect(32, 31, 8, 1, blazer_dp)

    # Torso Jacket Overlay (16,32) — very restrained collar & hem accent only
    s.rect(21, 36, 1, 3, blazer_hi)
    s.rect(26, 36, 1, 3, blazer_hi)
    s.rect(20, 46, 8, 2, blazer_base)
    s.rect(20, 47, 8, 1, blazer_dp)

    # === 4. ARMS (4x12x4) — Right at (40,16), Left mirrored at (32,48) ===
    s.fill_box(40, 16, 4, 12, 4, blazer_hi, skin_sh, blazer_base, blazer_base, blazer_base, blazer_dp)
    # Sleeve cuffs (row 8 = white shirt peek, rows 9-11 = hand)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, blazer_hi)
        s.rect(fx, 27, 4, 1, blazer_dp)
        s.rect(fx, 28, 4, 1, shirt_sh)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    # Restrained sleeve cuff overlay (40,32)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 42, 4, 2, blazer_base)
        s.rect(fx, 43, 4, 1, blazer_dp)
    # Mirror right arm -> left arm (base + overlay)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)
    s.mirror_box_x(40, 32, 48, 48, 4, 12, 4)

    # === 5. LEGS (4x12x4) — Right at (0,16), Left mirrored at (16,48) ===
    s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 1, pants_dp)
        s.rect(fx + 1, 21, 2, 8, pants_hi)  # subtle trouser crease
        s.rect(fx, 29, 4, 1, pants_dp)
        s.rect(fx, 30, 4, 2, shoe_dp)
    s.rect(4, 30, 4, 1, shoe_hi)  # shoe toe highlight on front
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_unnamed_classmate() -> Skin64:
    """Distinct unnamed male classmate (NOT Kairyu) in locked Character Design V1 style."""
    s = Skin64()

    # Cool ash-sandy short hair, neutral slate-green eyes, school uniform with charcoal vest peek
    skin_hi, skin_base, skin_sh, skin_dp = "#f2d8c0", "#e4c2a3", "#c9a282", "#ad8668"
    hair_dp, hair_base, hair_mid, hair_hi = "#695d4e", "#8a7c68", "#a89882", "#c2b29b"
    eye_sclera, eye_iris = "#f2f5f7", "#4a5f5a"
    blazer_dp, blazer_base, blazer_hi = "#1a2536", "#25344d", "#344869"
    vest_dp, vest_base = "#2d333d", "#3d4552"
    shirt_hi, shirt_sh = "#f2f4f7", "#d5dce3"
    tie_hi, tie_dp = "#8a2f3a", "#631f27"
    pants_dp, pants_base, pants_hi = "#242a33", "#313845", "#404959"
    shoe_dp, shoe_hi = "#1c1c21", "#31323b"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 4, hair_mid)
    s.rect(10, 2, 3, 2, hair_hi)
    s.rect(8, 6, 8, 2, hair_dp)

    # Bottom of head (clean jaw shadow)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8): short neat parted bangs
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(8, 8, 5, 1, hair_mid)
    s.dot(10, 8, hair_hi)
    s.dot(8, 10, hair_dp)
    s.dot(15, 10, hair_dp)

    # Subtle cheek contour
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)

    # Eyebrows & neutral eyes
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)
    s.rect(11, 14, 2, 1, skin_sh)

    # Sides & back of head
    for sx in [0, 16]:
        s.rect(sx, 8, 8, 3, hair_base)
        s.rect(sx, 8, 8, 1, hair_mid)
        s.rect(sx + (0 if sx == 0 else 5), 11, 3, 3, hair_dp)
        s.rect(sx + (3 if sx == 0 else 0), 11, 5, 5, skin_base)
        s.rect(sx + (3 if sx == 0 else 4), 15, 4, 1, skin_sh)
    s.rect(24, 8, 8, 6, hair_base)
    s.rect(25, 8, 6, 2, hair_mid)
    s.rect(24, 13, 8, 2, hair_dp)
    s.rect(24, 15, 8, 1, skin_sh)

    # === 2. HEAD OVERLAY (32,0) — light short fringe ===
    s.rect(40, 8, 8, 1, hair_mid)
    s.dot(41, 9, hair_base)
    s.dot(42, 9, hair_hi)
    s.dot(46, 9, hair_base)

    # === 3. TORSO (8x12x4 at 16,16) — buttoned navy blazer + charcoal vest V-neck ===
    s.fill_box(16, 16, 8, 12, 4, blazer_hi, blazer_dp, blazer_base, blazer_base, blazer_base, blazer_dp)
    s.rect(20, 20, 8, 12, blazer_base)
    s.rect(20, 20, 1, 12, blazer_dp)
    s.rect(27, 20, 1, 12, blazer_dp)
    s.rect(22, 20, 4, 2, shirt_hi)
    s.rect(23, 22, 2, 2, shirt_sh)
    s.rect(22, 22, 1, 4, vest_base)
    s.rect(25, 22, 1, 4, vest_base)
    s.rect(23, 24, 2, 2, vest_dp)
    s.rect(23, 20, 2, 1, tie_dp)
    s.rect(23, 21, 2, 3, tie_hi)
    s.dot(21, 21, blazer_hi)
    s.dot(26, 21, blazer_hi)
    s.rect(23, 26, 1, 5, blazer_dp)
    s.dot(24, 27, blazer_hi)
    s.rect(20, 31, 8, 1, blazer_dp)

    # Back torso
    s.rect(32, 20, 8, 12, blazer_base)
    s.rect(33, 20, 6, 1, blazer_hi)
    s.rect(32, 20, 1, 12, blazer_dp)
    s.rect(39, 20, 1, 12, blazer_dp)
    s.rect(35, 22, 2, 8, blazer_dp)
    s.rect(32, 31, 8, 1, blazer_dp)

    # Restrained jacket overlay
    s.rect(21, 36, 1, 3, blazer_hi)
    s.rect(26, 36, 1, 3, blazer_hi)
    s.rect(20, 46, 8, 2, blazer_base)

    # === 4. ARMS (4x12x4) ===
    s.fill_box(40, 16, 4, 12, 4, blazer_hi, skin_sh, blazer_base, blazer_base, blazer_base, blazer_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, blazer_hi)
        s.rect(fx, 27, 4, 1, blazer_dp)
        s.rect(fx, 28, 4, 1, shirt_sh)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 42, 4, 2, blazer_base)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)
    s.mirror_box_x(40, 32, 48, 48, 4, 12, 4)

    # === 5. LEGS (4x12x4) ===
    s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 1, pants_dp)
        s.rect(fx + 1, 21, 2, 8, pants_hi)
        s.rect(fx, 29, 4, 1, pants_dp)
        s.rect(fx, 30, 4, 2, shoe_dp)
    s.rect(4, 30, 4, 1, shoe_hi)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_kairyu() -> Skin64:
    s = Skin64()

    # Palette (21 colors total — warm brown hair, cream knit vest under open navy blazer)
    skin_hi, skin_base, skin_sh, skin_dp = "#f5d6b8", "#e8be9c", "#cfa07d", "#b58462"
    hair_dp, hair_base, hair_mid, hair_hi = "#3b2619", "#593b28", "#755037", "#94684a"
    eye_sclera, eye_iris, eye_dark = "#f2f5f7", "#8c5e38", "#4d311b"
    blazer_dp, blazer_base, blazer_hi = "#1b283b", "#263854", "#364d70"
    vest_hi, vest_base, vest_sh = "#e3dbc9", "#cfc5b0", "#b5aa94"
    shirt_hi, shirt_sh = "#f2f4f7", "#d5dce3"
    tie_hi, tie_dp = "#91333e", "#69222b"
    pants_dp, pants_base, pants_hi = "#282e38", "#353c48", "#444d5c"
    shoe_dp, shoe_hi = "#241c18", "#3d302a"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)

    # Top of head (8,0,8,8): lively brown swept-forward hair
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 3, hair_mid)
    s.rect(10, 2, 3, 2, hair_hi)
    s.rect(8, 6, 8, 2, hair_dp)

    # Bottom of head (16,0,8,8): clean warm jaw shadow meeting collar
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8)
    # Rows 0-1: cleaner swept-aside brown bangs (higher forehead readability than Yuu!)
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(9, 8, 5, 1, hair_mid)
    s.dot(11, 8, hair_hi)
    s.dot(8, 10, hair_dp)
    s.dot(9, 10, hair_base)
    s.dot(14, 10, hair_base)
    s.dot(15, 10, hair_dp)

    # Subtle warm face contour
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)

    # Row 3 (y=11): confident, open warm-brown eyebrows
    s.rect(9, 11, 2, 1, hair_base)
    s.rect(13, 11, 2, 1, hair_base)

    # Row 4 (y=12): warm hazel-brown eyes (clearly distinct from Yuu's cool gray)
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13): clean warm cheeks
    s.dot(9, 13, skin_hi)
    s.dot(10, 13, skin_base)
    s.dot(13, 13, skin_base)
    s.dot(14, 13, skin_hi)

    # Row 6 (y=14): approachable, calm expression
    s.rect(11, 14, 2, 1, skin_dp)

    # Right & Left sides of head (0,8 and 16,8): shorter, neater brown side profile than Yuu
    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, hair_base)
        s.rect(ox + 1, 9, 5, 1, hair_mid)
        if not flip:
            s.rect(ox, 11, 4, 2, hair_base)
            s.rect(ox, 13, 2, 2, hair_dp)
            s.dot(ox + 6, 11, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)
        else:
            s.rect(ox + 4, 11, 4, 2, hair_base)
            s.rect(ox + 6, 13, 2, 2, hair_dp)
            s.dot(ox + 1, 11, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)

    # Back of head (24,8,8,8): layered brown hair with clear warm highlights
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 9, 6, 2, hair_mid)
    s.rect(26, 9, 3, 1, hair_hi)
    s.rect(24, 13, 8, 2, hair_dp)
    s.rect(25, 15, 6, 1, hair_dp)

    # === 2. HEAD OVERLAY / HAT (32,0) — Fuller swept-up charismatic brown hair silhouette ===
    # Top crown volume
    s.rect(40, 0, 8, 8, hair_base)
    s.rect(41, 1, 6, 3, hair_mid)
    s.rect(42, 1, 4, 2, hair_hi)
    # Front swept side-part bangs (asymmetric upward sweep — clearly distinct from Yuu's downward bangs)
    s.rect(40, 8, 8, 2, hair_base)
    s.rect(41, 8, 5, 1, hair_mid)
    s.dot(43, 8, hair_hi)
    s.dot(40, 10, hair_dp)
    s.dot(41, 10, hair_mid)
    s.dot(46, 10, hair_mid)
    s.dot(47, 10, hair_dp)
    # Side & back volume
    s.rect(32, 8, 8, 3, hair_base)
    s.rect(33, 9, 4, 1, hair_mid)
    s.rect(32, 11, 3, 2, hair_dp)
    s.rect(48, 8, 8, 3, hair_base)
    s.rect(51, 9, 4, 1, hair_mid)
    s.rect(53, 11, 3, 2, hair_dp)
    s.rect(56, 8, 8, 5, hair_base)
    s.rect(57, 9, 6, 2, hair_mid)
    s.rect(56, 12, 8, 2, hair_dp)

    # === 3. TORSO BASE (8x12x4 at 16,16) — Open navy blazer over cream V-neck vest ===
    s.fill_box(16, 16, 8, 12, 4, blazer_base, vest_sh, blazer_base, blazer_base, blazer_dp, blazer_dp)
    # Top of torso (20,16,8,4): crisp white collar + skin V flush under head
    s.rect(20, 16, 8, 4, blazer_base)
    s.rect(21, 16, 6, 3, shirt_hi)
    s.rect(22, 17, 4, 2, skin_sh)

    # Front torso (20,20,8,12): open blazer framing warm cream sweater vest!
    s.rect(20, 20, 8, 12, blazer_base)
    s.rect(20, 20, 1, 12, blazer_dp)
    s.rect(27, 20, 1, 12, blazer_dp)
    # Center cream knit vest (columns 22..25)
    s.rect(22, 23, 4, 9, vest_base)
    s.rect(22, 23, 1, 9, vest_sh)
    s.rect(25, 23, 1, 9, vest_sh)
    s.rect(23, 25, 2, 5, vest_hi)
    s.rect(22, 31, 4, 1, vest_sh)
    # White shirt V-neck & red tie above vest
    s.rect(22, 20, 4, 3, shirt_hi)
    s.rect(23, 22, 2, 2, shirt_sh)
    s.rect(23, 20, 2, 1, tie_dp)
    s.rect(23, 21, 2, 3, tie_hi)
    # Open blazer lapel highlights
    s.rect(21, 21, 1, 10, blazer_hi)
    s.rect(26, 21, 1, 10, blazer_hi)

    # Back torso (32,20,8,12)
    s.rect(32, 20, 8, 12, blazer_base)
    s.rect(33, 20, 6, 1, blazer_hi)
    s.rect(32, 20, 1, 12, blazer_dp)
    s.rect(39, 20, 1, 12, blazer_dp)
    s.rect(35, 22, 2, 8, blazer_dp)
    s.rect(32, 31, 8, 1, blazer_dp)

    # Torso Jacket Overlay (16,32) — open blazer front panels framing the vest cleanly!
    s.rect(20, 36, 2, 12, blazer_base)
    s.rect(26, 36, 2, 12, blazer_base)
    s.rect(21, 37, 1, 10, blazer_hi)
    s.rect(26, 37, 1, 10, blazer_hi)
    s.rect(20, 47, 2, 1, blazer_dp)
    s.rect(26, 47, 2, 1, blazer_dp)

    # === 4. ARMS (4x12x4) — Right at (40,16), Left mirrored at (32,48) ===
    s.fill_box(40, 16, 4, 12, 4, blazer_hi, skin_sh, blazer_base, blazer_base, blazer_base, blazer_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, blazer_hi)
        s.rect(fx, 27, 4, 1, blazer_dp)
        s.rect(fx, 28, 4, 1, shirt_hi)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    # Sleeve overlay cuffs
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 42, 4, 2, blazer_base)
        s.rect(fx, 43, 4, 1, blazer_dp)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)
    s.mirror_box_x(40, 32, 48, 48, 4, 12, 4)

    # === 5. LEGS (4x12x4) — Right at (0,16), Left mirrored at (16,48) ===
    s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 1, pants_dp)
        s.rect(fx + 1, 21, 2, 8, pants_hi)
        s.rect(fx, 29, 4, 1, pants_dp)
        s.rect(fx, 30, 4, 2, shoe_dp)
    s.rect(4, 30, 4, 1, shoe_hi)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_unnamed_classmate() -> Skin64:
    """Distinct unnamed male classmate (NOT Kairyu) in locked Character Design V1 style."""
    s = Skin64()

    # Cool ash-sandy short hair, neutral slate-green eyes, school uniform with charcoal vest peek
    skin_hi, skin_base, skin_sh, skin_dp = "#f2d8c0", "#e4c2a3", "#c9a282", "#ad8668"
    hair_dp, hair_base, hair_mid, hair_hi = "#695d4e", "#8a7c68", "#a89882", "#c2b29b"
    eye_sclera, eye_iris = "#f2f5f7", "#4a5f5a"
    blazer_dp, blazer_base, blazer_hi = "#1a2536", "#25344d", "#344869"
    vest_dp, vest_base = "#2d333d", "#3d4552"
    shirt_hi, shirt_sh = "#f2f4f7", "#d5dce3"
    tie_hi, tie_dp = "#8a2f3a", "#631f27"
    pants_dp, pants_base, pants_hi = "#242a33", "#313845", "#404959"
    shoe_dp, shoe_hi = "#1c1c21", "#31323b"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 4, hair_mid)
    s.rect(10, 2, 3, 2, hair_hi)
    s.rect(8, 6, 8, 2, hair_dp)

    # Bottom of head (clean jaw shadow)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8): short neat parted bangs
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(8, 8, 5, 1, hair_mid)
    s.dot(10, 8, hair_hi)
    s.dot(8, 10, hair_dp)
    s.dot(15, 10, hair_dp)

    # Subtle cheek contour
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)

    # Eyebrows & neutral eyes
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)
    s.rect(11, 14, 2, 1, skin_sh)

    # Sides & back of head
    for sx in [0, 16]:
        s.rect(sx, 8, 8, 3, hair_base)
        s.rect(sx, 8, 8, 1, hair_mid)
        s.rect(sx + (0 if sx == 0 else 5), 11, 3, 3, hair_dp)
        s.rect(sx + (3 if sx == 0 else 0), 11, 5, 5, skin_base)
        s.rect(sx + (3 if sx == 0 else 4), 15, 4, 1, skin_sh)
    s.rect(24, 8, 8, 6, hair_base)
    s.rect(25, 8, 6, 2, hair_mid)
    s.rect(24, 13, 8, 2, hair_dp)
    s.rect(24, 15, 8, 1, skin_sh)

    # === 2. HEAD OVERLAY (32,0) — light short fringe ===
    s.rect(40, 8, 8, 1, hair_mid)
    s.dot(41, 9, hair_base)
    s.dot(42, 9, hair_hi)
    s.dot(46, 9, hair_base)

    # === 3. TORSO (8x12x4 at 16,16) — buttoned navy blazer + charcoal vest V-neck ===
    s.fill_box(16, 16, 8, 12, 4, blazer_hi, blazer_dp, blazer_base, blazer_base, blazer_base, blazer_dp)
    s.rect(20, 20, 8, 12, blazer_base)
    s.rect(20, 20, 1, 12, blazer_dp)
    s.rect(27, 20, 1, 12, blazer_dp)
    s.rect(22, 20, 4, 2, shirt_hi)
    s.rect(23, 22, 2, 2, shirt_sh)
    s.rect(22, 22, 1, 4, vest_base)
    s.rect(25, 22, 1, 4, vest_base)
    s.rect(23, 24, 2, 2, vest_dp)
    s.rect(23, 20, 2, 1, tie_dp)
    s.rect(23, 21, 2, 3, tie_hi)
    s.dot(21, 21, blazer_hi)
    s.dot(26, 21, blazer_hi)
    s.rect(23, 26, 1, 5, blazer_dp)
    s.dot(24, 27, blazer_hi)
    s.rect(20, 31, 8, 1, blazer_dp)

    # Back torso
    s.rect(32, 20, 8, 12, blazer_base)
    s.rect(33, 20, 6, 1, blazer_hi)
    s.rect(32, 20, 1, 12, blazer_dp)
    s.rect(39, 20, 1, 12, blazer_dp)
    s.rect(35, 22, 2, 8, blazer_dp)
    s.rect(32, 31, 8, 1, blazer_dp)

    # Restrained jacket overlay
    s.rect(21, 36, 1, 3, blazer_hi)
    s.rect(26, 36, 1, 3, blazer_hi)
    s.rect(20, 46, 8, 2, blazer_base)

    # === 4. ARMS (4x12x4) ===
    s.fill_box(40, 16, 4, 12, 4, blazer_hi, skin_sh, blazer_base, blazer_base, blazer_base, blazer_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, blazer_hi)
        s.rect(fx, 27, 4, 1, blazer_dp)
        s.rect(fx, 28, 4, 1, shirt_sh)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 42, 4, 2, blazer_base)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)
    s.mirror_box_x(40, 32, 48, 48, 4, 12, 4)

    # === 5. LEGS (4x12x4) ===
    s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 1, pants_dp)
        s.rect(fx + 1, 21, 2, 8, pants_hi)
        s.rect(fx, 29, 4, 1, pants_dp)
        s.rect(fx, 30, 4, 2, shoe_dp)
    s.rect(4, 30, 4, 1, shoe_hi)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_student_npc(cfg: dict) -> Skin64:
    """Reusable Japanese high-school student NPC skin painter (64x64 classic, Character Design V1)."""
    s = Skin64()
    skin_hi, skin_base, skin_sh, skin_dp = cfg["skin"]
    hair_dp, hair_base, hair_mid, hair_hi = cfg["hair"]
    eye_sclera, eye_iris = "#f2f5f7", cfg["eye_iris"]
    blazer_dp, blazer_base, blazer_hi = cfg["blazer"]
    shirt_hi, shirt_sh = cfg["shirt"]
    accent_hi, accent_dp = cfg["accent"]
    pants_dp, pants_base, pants_hi = cfg["bottom"]
    shoe_dp, shoe_hi = cfg["shoe"]
    is_female = cfg["gender"] == "female"
    hair_style = cfg["hair_style"]

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 4, hair_mid)
    s.rect(10, 2, 3, 2, hair_hi)
    s.rect(8, 6, 8, 2, hair_dp)

    # Bottom of head
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8): hair fringe by style
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(9, 8, 6, 1, hair_mid)
    if hair_style == "short_dark":
        s.dot(11, 8, hair_hi)
        s.dot(8, 10, hair_dp)
        s.dot(15, 10, hair_dp)
    elif hair_style == "bob":
        s.rect(8, 10, 2, 1, hair_base)
        s.rect(14, 10, 2, 1, hair_base)
        s.dot(10, 9, hair_hi)
        s.rect(8, 11, 1, 5, hair_dp)
        s.rect(15, 11, 1, 5, hair_dp)
    elif hair_style == "parted_chestnut":
        s.rect(8, 10, 3, 1, hair_base)
        s.dot(10, 8, hair_hi)
        s.dot(15, 10, hair_dp)
    elif hair_style == "long_black":
        s.dot(8, 10, hair_dp)
        s.dot(9, 10, hair_base)
        s.dot(14, 10, hair_base)
        s.dot(15, 10, hair_dp)
        s.rect(8, 11, 1, 5, hair_base)
        s.rect(15, 11, 1, 5, hair_base)
    elif hair_style == "ash_crop":
        s.dot(9, 8, hair_hi)
        s.dot(13, 8, hair_hi)
        s.dot(8, 10, hair_dp)
        s.dot(12, 10, hair_base)
        s.dot(15, 10, hair_dp)
    elif hair_style == "side_tucked_brown":
        s.rect(8, 10, 2, 1, hair_base)
        s.dot(12, 8, hair_hi)
        s.rect(8, 11, 1, 4, hair_dp)
        s.dot(15, 10, hair_dp)

    # Subtle cheek/chin contour (only where not framed by long hair)
    if hair_style not in ("bob", "long_black"):
        s.rect(8, 11, 1, 5, skin_sh)
        s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)

    # Row 3 (y=11): Eyebrows
    brow_col = hair_dp if not is_female else hair_base
    s.rect(9, 11, 2, 1, brow_col)
    s.rect(13, 11, 2, 1, brow_col)

    # Row 4 (y=12): Eyes (standard BlockReel/V1 row 4 layout)
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)

    # Row 5 (y=13): Cheeks
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)

    # Row 6 (y=14): Mouth
    mouth_col = cfg.get("mouth", skin_sh)
    s.rect(11, 14, 2, 1, mouth_col)

    # Sides & back of head
    for sx in [0, 16]:
        if is_female:
            s.rect(sx, 8, 8, 7, hair_base)
            s.rect(sx, 8, 8, 2, hair_mid)
            s.rect(sx, 14, 8, 2, hair_dp)
            # Small cheek peek on front edge of side face
            front_col = sx + (5 if sx == 0 else 0)
            s.rect(front_col, 12, 3, 3, skin_base)
        else:
            s.rect(sx, 8, 8, 3, hair_base)
            s.rect(sx, 8, 8, 1, hair_mid)
            s.rect(sx + (0 if sx == 0 else 5), 11, 3, 3, hair_dp)
            s.rect(sx + (3 if sx == 0 else 0), 11, 5, 5, skin_base)
            s.rect(sx + (3 if sx == 0 else 4), 15, 4, 1, skin_sh)
    back_h = 8 if is_female else 6
    s.rect(24, 8, 8, back_h, hair_base)
    s.rect(25, 8, 6, 2, hair_mid)
    s.rect(24, 8 + back_h - 2, 8, 2, hair_dp)
    if not is_female:
        s.rect(24, 14, 8, 2, skin_sh)

    # === 2. HEAD OVERLAY (32,0) — restrained hairstyle volume ===
    s.rect(40, 8, 8, 1, hair_mid)
    if hair_style == "bob":
        s.rect(40, 9, 2, 2, hair_base)
        s.rect(46, 9, 2, 2, hair_base)
        s.rect(32, 13, 8, 2, hair_dp)
        s.rect(48, 13, 8, 2, hair_dp)
    elif hair_style == "long_black":
        s.rect(40, 9, 1, 5, hair_base)
        s.rect(47, 9, 1, 5, hair_base)
        s.rect(56, 13, 8, 3, hair_dp)
    elif hair_style == "side_tucked_brown":
        s.rect(40, 9, 2, 3, hair_mid)
        s.dot(45, 9, hair_base)
    else:
        s.dot(41, 9, hair_base)
        s.dot(43, 9, hair_hi)
        s.dot(46, 9, hair_base)

    # === 3. TORSO (8x12x4 at 16,16) ===
    s.fill_box(16, 16, 8, 12, 4, blazer_hi, blazer_dp, blazer_base, blazer_base, blazer_base, blazer_dp)
    s.rect(20, 20, 8, 12, blazer_base)
    s.rect(20, 20, 1, 12, blazer_dp)
    s.rect(27, 20, 1, 12, blazer_dp)

    vest = cfg.get("vest")
    if vest:
        v_hi, v_base = vest
        s.rect(22, 20, 4, 2, shirt_hi)
        s.rect(22, 22, 4, 8, v_base)
        s.rect(23, 22, 2, 6, v_hi)
    else:
        s.rect(22, 20, 4, 2, shirt_hi)
        s.rect(23, 22, 2, 3, shirt_sh)

    if is_female:
        # Neat school uniform ribbon bow
        s.rect(23, 21, 2, 2, accent_hi)
        s.dot(22, 22, accent_dp)
        s.dot(25, 22, accent_dp)
    else:
        # Neat school tie
        s.rect(23, 20, 2, 1, accent_dp)
        s.rect(23, 21, 2, 4, accent_hi)
        s.dot(23, 25, accent_dp)

    s.dot(21, 21, blazer_hi)
    s.dot(26, 21, blazer_hi)
    s.rect(20, 31, 8, 1, blazer_dp)

    # Back torso (+ subtle long-hair fall on female shoulder-length style)
    s.rect(32, 20, 8, 12, blazer_base)
    s.rect(33, 20, 6, 1, blazer_hi)
    s.rect(32, 20, 1, 12, blazer_dp)
    s.rect(39, 20, 1, 12, blazer_dp)
    if hair_style == "long_black":
        s.rect(33, 20, 6, 4, hair_base)
        s.rect(34, 24, 4, 2, hair_dp)
        # Subtle front shoulder hair strands on torso overlay (16,32)
        s.rect(20, 36, 1, 4, hair_base)
        s.rect(27, 36, 1, 4, hair_base)
    else:
        s.rect(21, 36, 1, 3, blazer_hi)
        s.rect(26, 36, 1, 3, blazer_hi)
    s.rect(20, 46, 8, 2, blazer_base)

    # === 4. ARMS (4x12x4) ===
    s.fill_box(40, 16, 4, 12, 4, blazer_hi, skin_sh, blazer_base, blazer_base, blazer_base, blazer_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, blazer_hi)
        s.rect(fx, 27, 4, 1, blazer_dp)
        s.rect(fx, 28, 4, 1, shirt_sh)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 42, 4, 2, blazer_base)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)
    s.mirror_box_x(40, 32, 48, 48, 4, 12, 4)

    # === 5. LEGS (4x12x4) — Trousers for male, pleated skirt + socks + loafers for female ===
    if is_female:
        sock_col = cfg.get("socks", "#262b36")
        s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
        for fx in [0, 4, 8, 12]:
            s.rect(fx, 20, 4, 4, pants_base)
            s.rect(fx + 1, 20, 1, 4, pants_hi)
            s.rect(fx, 24, 4, 3, skin_base)
            s.rect(fx, 27, 4, 3, sock_col)
            s.rect(fx, 30, 4, 2, shoe_dp)
        s.rect(4, 30, 4, 1, shoe_hi)
    else:
        s.fill_box(0, 16, 4, 12, 4, pants_dp, shoe_dp, pants_base, pants_base, pants_base, pants_dp)
        for fx in [0, 4, 8, 12]:
            s.rect(fx, 20, 4, 1, pants_dp)
            s.rect(fx + 1, 21, 2, 8, pants_hi)
            s.rect(fx, 29, 4, 1, pants_dp)
            s.rect(fx, 30, 4, 2, shoe_dp)
        s.rect(4, 30, 4, 1, shoe_hi)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


NPC_SPECS = [
    ("npc-student-01", {
        "gender": "male", "hair_style": "short_dark",
        "skin": ("#f0d8c6", "#e0c0aa", "#c4a088", "#a8846c"),
        "hair": ("#1f1c21", "#302c33", "#433e47", "#59535e"),
        "eye_iris": "#4b6178",
        "blazer": ("#182233", "#23314a", "#324566"),
        "shirt": ("#f2f4f7", "#d5dce3"),
        "accent": ("#5c6778", "#3e4654"),
        "bottom": ("#222833", "#2e3645", "#3d4759"),
        "shoe": ("#1a1a1f", "#2f3038"),
    }),
    ("npc-student-02", {
        "gender": "female", "hair_style": "bob",
        "skin": ("#f7dfd0", "#ebc7b2", "#cfa68e", "#b38a72"),
        "hair": ("#36221a", "#523528", "#6e4938", "#8a5e49"),
        "eye_iris": "#8f6236",
        "blazer": ("#1b263b", "#263654", "#364c73"),
        "shirt": ("#f5f6f8", "#dbe0e6"),
        "accent": ("#8f3241", "#66202c"),
        "bottom": ("#232c3d", "#303c52", "#41506b"),
        "socks": ("#242933"),
        "shoe": ("#2b1e1a", "#45312b"),
        "mouth": "#c79480",
    }),
    ("npc-student-03", {
        "gender": "male", "hair_style": "parted_chestnut",
        "skin": ("#edd0b4", "#deb997", "#c29976", "#a67f5e"),
        "hair": ("#4a2818", "#6e3e26", "#8c5235", "#ab6b4b"),
        "eye_iris": "#5d693e",
        "blazer": ("#1a2538", "#24334d", "#334769"),
        "shirt": ("#dce8f5", "#c2d4e8"),
        "accent": ("#33486e", "#202f4a"),
        "bottom": ("#262c36", "#343b47", "#444d5c"),
        "shoe": ("#241c17", "#3b2f27"),
    }),
    ("npc-student-04", {
        "gender": "female", "hair_style": "long_black",
        "skin": ("#f5e2d6", "#e8ccbc", "#cca997", "#b08d7b"),
        "hair": ("#14161f", "#202433", "#2f354a", "#424a63"),
        "eye_iris": "#3f4b5e",
        "blazer": ("#172133", "#22304a", "#314466"),
        "shirt": ("#f4f6f9", "#d8dfe8"),
        "accent": ("#7d2935", "#571a23"),
        "bottom": ("#252a33", "#333945", "#444c5c"),
        "socks": ("#e4e8ee"),
        "shoe": ("#1c1c21", "#33343d"),
        "mouth": "#c28f80",
    }),
    ("npc-student-05", {
        "gender": "male", "hair_style": "ash_crop",
        "skin": ("#e8c7ab", "#d6ae8f", "#b89072", "#9c7558"),
        "hair": ("#3d352e", "#574c43", "#706357", "#8a7b6d"),
        "eye_iris": "#545e66",
        "blazer": ("#1c273b", "#273752", "#374c70"),
        "shirt": ("#f0f2f5", "#d4dae0"),
        "vest": ("#4a5261", "#383f4d"),
        "accent": ("#335c5e", "#224042"),
        "bottom": ("#242933", "#313845", "#414a59"),
        "shoe": ("#211f1d", "#383532"),
    }),
    ("npc-student-06", {
        "gender": "female", "hair_style": "side_tucked_brown",
        "skin": ("#f7dfd0", "#e8c4ad", "#cca289", "#b0866f"),
        "hair": ("#4d3629", "#6e4f3d", "#8c6752", "#a88068"),
        "eye_iris": "#697554",
        "blazer": ("#1a263a", "#253652", "#354b70"),
        "shirt": ("#f5f5f2", "#deded9"),
        "vest": ("#e0d7c3", "#ccc2ab"),
        "accent": ("#8a3342", "#61202c"),
        "bottom": ("#272e3b", "#353e4f", "#465166"),
        "socks": ("#2a303d"),
        "shoe": ("#291e19", "#42312a"),
        "mouth": "#c7947e",
    }),
]


def paint_combat_test_caster() -> Skin64:
    """Temporary anonymous dark-fantasy Minecraft combat test spellcaster (non-canonical)."""
    s = Skin64()

    skin_hi, skin_base, skin_sh, skin_dp = "#f0d4be", "#e0be9f", "#c29d7e", "#a37e62"
    hair_dp, hair_base, hair_mid, hair_hi = "#141a24", "#1f2836", "#2e3c4f", "#455a70"
    eye_sclera, eye_iris = "#edf5f7", "#36b0b3"
    coat_dp, coat_base, coat_hi = "#141c26", "#1e2a38", "#2d3e52"
    inner_hi, inner_sh = "#d8e2e8", "#aebcc7"
    trim_dp, trim_base, trim_hi = "#1d6369", "#2e969c", "#52cfd4"
    pants_dp, pants_base, pants_hi = "#1a2029", "#242c38", "#313c4a"
    boot_dp, boot_hi = "#12161c", "#242b36"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 3, hair_mid)
    s.rect(10, 2, 3, 1, hair_hi)
    s.rect(8, 6, 8, 2, hair_dp)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8): composed, focused expression
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(9, 8, 5, 1, hair_mid)
    s.dot(8, 10, hair_dp)
    s.dot(9, 10, hair_base)
    s.dot(14, 10, hair_base)
    s.dot(15, 10, hair_dp)
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)
    # Row 3 (y=11): calm eyebrows
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    # Row 4 (y=12): clear aqua-teal eyes
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13): subtle cheek highlights
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)
    # Row 6 (y=14): restrained neutral mouth
    s.rect(11, 14, 2, 1, skin_dp)

    # Side profiles (0,8 and 16,8)
    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, hair_base)
        s.rect(ox + 1, 9, 5, 1, hair_mid)
        if not flip:
            s.rect(ox, 11, 4, 3, hair_base)
            s.rect(ox, 14, 2, 2, hair_dp)
            s.dot(ox + 6, 11, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)
        else:
            s.rect(ox + 4, 11, 4, 3, hair_base)
            s.rect(ox + 6, 14, 2, 2, hair_dp)
            s.dot(ox + 1, 11, hair_base)
            s.rect(ox + 3, 12, 2, 2, skin_sh)

    # Back of head (24,8,8,8)
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 9, 6, 3, hair_mid)
    s.rect(26, 10, 3, 1, hair_hi)
    s.rect(24, 14, 8, 2, hair_dp)

    # Head overlay (32,0): clean framing bangs
    s.rect(40, 8, 8, 2, hair_base)
    s.dot(40, 10, hair_dp)
    s.dot(41, 10, hair_base)
    s.dot(46, 10, hair_base)
    s.dot(47, 10, hair_dp)

    # === 2. TORSO (8x12x4 at 16,16): dark-fantasy layered tunic with aqua sash trim ===
    s.fill_box(16, 16, 8, 12, 4, coat_dp, coat_dp, coat_base, coat_base, coat_dp, coat_dp)
    # Front (20,20,8,12)
    s.rect(20, 20, 8, 12, coat_base)
    s.rect(20, 20, 1, 12, coat_dp)
    s.rect(27, 20, 1, 12, coat_dp)
    # Collar & inner V-neck
    s.rect(22, 20, 4, 2, inner_hi)
    s.rect(23, 22, 2, 2, inner_sh)
    # Diagonal tunic lapel with subtle aqua trim
    s.dot(21, 21, trim_base)
    s.dot(22, 22, trim_hi)
    s.dot(23, 23, trim_base)
    s.dot(24, 24, trim_base)
    s.dot(25, 22, trim_base)
    s.dot(26, 21, trim_dp)
    # Waist sash
    s.rect(20, 27, 8, 2, trim_dp)
    s.rect(21, 27, 6, 1, trim_base)
    s.rect(23, 27, 2, 1, trim_hi)
    # Lower coat hem
    s.rect(21, 29, 6, 3, coat_hi)
    s.rect(23, 29, 2, 3, coat_dp)
    # Back (32,20,8,12)
    s.rect(32, 20, 8, 12, coat_base)
    s.rect(32, 27, 8, 2, trim_dp)
    s.rect(33, 27, 6, 1, trim_base)
    s.rect(34, 21, 4, 5, coat_hi)
    # Jacket overlay (16,32) subtle collar & belt depth
    s.rect(20, 43, 8, 1, trim_base)

    # === 3. ARMS (4x12x4 at 40,16 + mirrored left) ===
    s.fill_box(40, 16, 4, 12, 4, coat_hi, skin_sh, coat_base, coat_base, coat_base, coat_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 7, coat_base)
        s.rect(fx, 26, 4, 1, trim_dp)
        s.rect(fx, 27, 4, 1, trim_base)
        s.rect(fx, 28, 4, 1, inner_sh)
        s.rect(fx, 29, 4, 3, skin_base)
        s.rect(fx, 31, 4, 1, skin_sh)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)

    # === 4. LEGS (4x12x4 at 0,16 + mirrored left) ===
    s.fill_box(0, 16, 4, 12, 4, pants_dp, boot_dp, pants_base, pants_base, pants_base, pants_dp)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 1, pants_dp)
        s.rect(fx + 1, 21, 2, 7, pants_hi)
        s.rect(fx, 28, 4, 1, trim_dp)
        s.rect(fx, 29, 4, 3, boot_dp)
    s.rect(4, 29, 4, 1, boot_hi)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_khaslana_test() -> Skin64:
    """Isolated non-canonical Phase 10 Khaslana-role Minecraft test character (classic 4px)."""
    s = Skin64()

    skin_hi, skin_base, skin_sh, skin_dp = "#f7eadb", "#ebd7c2", "#d1b79e", "#b5967a"
    hair_dp, hair_base, hair_mid, hair_hi = "#bda986", "#d9c8a7", "#ede1c6", "#faf3e3"
    eye_sclera, eye_iris = "#fff6cf", "#ffb820"
    gold_dp, gold_base, gold_hi, lava_hi = "#9e6814", "#d99b26", "#f7ce54", "#ffe875"
    dark_dp, dark_base, dark_hi = "#11101d", "#1b192e", "#2b2847"
    ivory_dp, ivory_base, ivory_hi = "#c7bca9", "#e3d9c8", "#f7f1e6"

    # === 1. HEAD BASE (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 3, hair_mid)
    s.rect(10, 2, 4, 1, hair_hi)
    s.rect(8, 5, 8, 3, hair_dp)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)
    s.rect(17, 2, 6, 5, skin_dp)

    # Front face (8,8,8,8): composed, fierce golden-eyed Khaslana visage
    s.rect(8, 8, 8, 2, hair_base)
    s.rect(9, 8, 5, 1, hair_hi)
    s.dot(8, 10, hair_dp)
    s.dot(9, 10, hair_mid)
    s.dot(11, 10, hair_hi)
    s.dot(14, 10, hair_mid)
    s.dot(15, 10, hair_dp)
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)
    # Row 3 (y=11): pale silver-blonde eyebrows
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    # Row 4 (y=12): luminous golden-amber eyes
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13): sharp cheek highlight & pale skin
    s.dot(9, 13, skin_hi)
    s.dot(11, 13, skin_base)
    s.dot(12, 13, skin_base)
    s.dot(14, 13, skin_hi)
    # Row 6 (y=14): calm resolute mouth
    s.rect(11, 14, 2, 1, skin_dp)

    # Side hair profiles (0,8 and 16,8)
    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, hair_base)
        s.rect(ox + 1, 9, 5, 1, hair_hi)
        if not flip:
            s.rect(ox, 11, 4, 3, hair_base)
            s.rect(ox, 14, 2, 2, hair_dp)
            s.dot(ox + 6, 11, hair_mid)
            s.rect(ox + 3, 12, 2, 2, skin_sh)
        else:
            s.rect(ox + 4, 11, 4, 3, hair_base)
            s.rect(ox + 6, 14, 2, 2, hair_dp)
            s.dot(ox + 1, 11, hair_mid)
            s.rect(ox + 3, 12, 2, 2, skin_sh)

    # Back of head (24,8,8,8): layered pale-gold spiky hair
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 9, 6, 3, hair_mid)
    s.rect(26, 9, 4, 1, hair_hi)
    s.rect(24, 14, 8, 2, hair_dp)

    # Head overlay (32,0): spiky swept-back hair volume & brow silhouette
    s.rect(40, 0, 8, 8, hair_mid)
    s.rect(41, 1, 5, 2, hair_hi)
    s.rect(40, 8, 8, 2, hair_mid)
    s.dot(40, 10, hair_dp)
    s.dot(41, 10, hair_hi)
    s.dot(43, 10, hair_hi)
    s.dot(46, 10, hair_hi)
    s.dot(47, 10, hair_dp)
    s.rect(32, 8, 4, 3, hair_base)
    s.rect(52, 8, 4, 3, hair_base)
    s.rect(56, 8, 8, 5, hair_base)

    # === 2. ASYMMETRICAL TORSO BASE (8x12x4 at 16,16) ===
    s.fill_box(16, 16, 8, 12, 4, dark_dp, dark_dp, dark_base, dark_base, ivory_dp, dark_dp)
    # Top collar (20,16,8,4): dark/gold choker clasp
    s.rect(20, 16, 8, 4, dark_base)
    s.rect(22, 17, 4, 2, gold_base)

    # Front torso (20,20,8,12): right chest ivory/pale-skin + gold cracks, left chest dark armor + lava veins
    s.rect(20, 20, 4, 7, ivory_base)   # character right side (screen-left when facing +Z)
    s.rect(20, 20, 1, 7, ivory_dp)
    s.rect(21, 21, 2, 4, ivory_hi)
    s.rect(24, 20, 4, 12, dark_base)   # character left side (dark indigo-obsidian armor)
    s.rect(27, 20, 1, 12, dark_dp)
    s.rect(20, 27, 4, 5, dark_hi)
    # Molten golden cracks across chest & waist
    s.rect(22, 20, 4, 1, gold_base)
    s.dot(23, 21, gold_hi)
    s.dot(23, 23, lava_hi)
    s.dot(24, 24, gold_hi)
    s.dot(25, 25, lava_hi)
    s.dot(22, 25, gold_base)
    s.dot(21, 26, gold_hi)
    # Waist armor belt
    s.rect(20, 27, 8, 2, gold_dp)
    s.rect(22, 27, 4, 1, gold_base)
    s.dot(23, 27, lava_hi)
    s.rect(22, 29, 4, 3, dark_dp)

    # Back torso (32,20,8,12): symmetrical gold/dark mantle seam
    s.rect(32, 20, 8, 12, dark_base)
    s.rect(32, 20, 4, 5, ivory_dp)
    s.rect(35, 21, 2, 8, gold_base)
    s.dot(35, 23, lava_hi)
    s.dot(36, 25, lava_hi)
    s.rect(32, 27, 8, 2, gold_dp)
    s.rect(34, 27, 4, 1, gold_hi)

    # Torso overlay (16,32): raised gold shoulder plate on right + dark-gold sash
    s.rect(20, 36, 3, 2, gold_base)
    s.rect(20, 36, 2, 1, gold_hi)
    s.rect(24, 38, 4, 3, dark_hi)
    s.dot(25, 39, lava_hi)

    # === 3A. RIGHT ARM (4x12x4 at 40,16): ORNATE GOLDEN GAUNTLET + BARE IVORY UPPER ARM ===
    s.fill_box(40, 16, 4, 12, 4, gold_hi, gold_dp, gold_base, gold_base, gold_base, gold_dp)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 3, ivory_hi)       # ivory upper shoulder/bicep
        s.rect(fx, 23, 4, 1, gold_hi)        # golden vambrace collar
        s.rect(fx, 24, 4, 5, gold_base)      # full metallic golden gauntlet
        s.rect(fx + 1, 25, 2, 3, gold_hi)
        s.dot(fx + 1, 26, lava_hi)
        s.rect(fx, 29, 4, 3, gold_dp)        # articulated armored gold hand/knuckles
        s.dot(fx + 1, 30, gold_hi)
    # Right arm overlay (40,32): spiky gold pauldron cuff
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 36, 4, 2, gold_base)
        s.rect(fx, 36, 2, 1, lava_hi)

    # === 3B. LEFT ARM (4x12x4 at 32,48): DARK INDIGO ARMOR + GLOWING GOLD SOLAR CRACKS ===
    s.fill_box(32, 48, 4, 12, 4, dark_hi, dark_dp, dark_base, dark_base, dark_dp, dark_hi)
    for fx in [32, 36, 40, 44]:
        s.rect(fx, 52, 4, 9, dark_base)
        s.rect(fx, 52, 1, 9, dark_dp)
        s.dot(fx + 1, 54, gold_base)
        s.dot(fx + 2, 55, lava_hi)         # glowing golden solar rune crack
        s.dot(fx + 1, 56, gold_hi)
        s.rect(fx, 61, 4, 3, dark_hi)        # dark clawed/armored hand
        s.dot(fx + 1, 61, gold_base)
    # Left arm overlay (48,48): dark armored bracer rim
    for fx in [48, 52, 56, 60]:
        s.rect(fx, 56, 4, 2, dark_hi)
        s.dot(fx + 2, 56, gold_hi)

    # === 4. LEGS (4x12x4 at 0,16 + mirrored left): DARK OBSIDIAN GREAVES + GOLD TRIM ===
    s.fill_box(0, 16, 4, 12, 4, dark_dp, dark_dp, dark_base, dark_base, dark_dp, dark_hi)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 5, dark_base)
        s.rect(fx + 1, 21, 2, 4, dark_hi)
        s.dot(fx + 2, 23, gold_base)
        s.rect(fx, 25, 4, 1, gold_dp)        # golden knee-guard strap
        s.dot(fx + 1, 25, gold_hi)
        s.rect(fx, 26, 4, 3, dark_dp)
        s.rect(fx, 29, 4, 3, dark_base)      # armored obsidian boot
        s.rect(fx, 29, 4, 1, gold_base)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_duel_fighter_a() -> Skin64:
    """Athletic dual-blade shinobi test fighter (dark tunic, metallic headband, silver hair)."""
    s = Skin64()

    skin_hi, skin_base, skin_sh, skin_dp = "#efd0b8", "#e2b898", "#c79777", "#a67658"
    hair_hi, hair_base, hair_sh, hair_dp = "#f4f7fb", "#dce3ee", "#b2becf", "#8492a6"
    eye_sclera, eye_iris = "#f2f6fa", "#962436"
    tunic_dp, tunic_base, tunic_hi = "#121722", "#1c2434", "#2a354b"
    gold_dp, gold_base, gold_hi = "#8a5e18", "#d49a34", "#ffd262"
    metal_dp, metal_base, metal_hi = "#7f8ca0", "#bcc8d8", "#edf3fa"
    wrap_hi, wrap_sh = "#dde4ee", "#aab4c4"

    # === 1. HEAD (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.rect(9, 1, 6, 3, hair_hi)
    s.rect(8, 5, 8, 3, hair_sh)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)

    # Front face (8,8,8,8) — animatable face rows 3..6 untouched by low overlays
    s.rect(8, 8, 8, 2, tunic_base)  # dark headband base across brow
    s.rect(10, 8, 4, 2, metal_base)
    s.dot(11, 8, metal_hi)
    s.dot(12, 8, metal_hi)
    s.rect(8, 10, 8, 1, tunic_dp)
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)
    # Row 3 (y=11): confident eyebrows
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    # Row 4 (y=12): crimson-maroon eyes
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13): sharp cheeks + faint tattoo dot beside left eye
    s.dot(9, 13, skin_hi)
    s.dot(14, 13, skin_hi)
    s.dot(14, 14, "#942838")
    # Row 6 (y=14): grin/resolute mouth
    s.rect(11, 14, 2, 1, skin_dp)

    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, tunic_base)
        s.rect(ox, 8, 8, 1, hair_base)
        if not flip:
            s.rect(ox, 11, 3, 4, hair_sh)
            s.rect(ox + 3, 12, 2, 2, skin_sh)
        else:
            s.rect(ox + 5, 11, 3, 4, hair_sh)
            s.rect(ox + 3, 12, 2, 2, skin_sh)
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 9, 6, 3, hair_hi)
    s.rect(24, 14, 8, 2, hair_dp)

    # Head overlay (32,0): spiky silver crown hair + metallic plate detail on forehead band
    s.rect(40, 0, 8, 8, hair_base)
    s.rect(41, 1, 5, 2, hair_hi)
    s.clear(40, 0, 1, 1)
    s.clear(47, 0, 1, 1)
    s.rect(40, 8, 8, 2, tunic_dp)
    s.rect(41, 8, 2, 2, metal_hi)
    s.rect(44, 8, 2, 2, metal_base)
    s.rect(32, 8, 3, 3, hair_base)
    s.rect(53, 8, 3, 3, hair_base)
    s.rect(56, 8, 8, 6, hair_base)

    # === 2. TORSO (8x12x4 at 16,16): SLEEVELESS DARK COMBAT TUNIC + BRASS/GOLD BANDS ===
    s.fill_box(16, 16, 8, 12, 4, tunic_dp, tunic_dp, tunic_base, tunic_base, tunic_dp, tunic_hi)
    s.rect(20, 16, 8, 4, tunic_base)
    s.rect(22, 17, 4, 3, skin_base)
    # Front torso (20,20,8,12)
    s.rect(20, 20, 8, 12, tunic_base)
    s.rect(22, 20, 4, 3, skin_base)  # open V chest reveal
    s.rect(23, 21, 2, 2, skin_hi)
    s.rect(20, 20, 1, 12, tunic_dp)
    s.rect(27, 20, 1, 12, tunic_hi)
    s.rect(20, 27, 8, 2, gold_dp)   # waist belt
    s.rect(22, 27, 4, 1, gold_base)
    s.dot(23, 27, gold_hi)
    s.rect(21, 29, 6, 3, tunic_dp)
    # Back torso (32,20,8,12)
    s.rect(32, 20, 8, 12, tunic_base)
    s.rect(35, 21, 2, 6, tunic_hi)
    s.rect(32, 27, 8, 2, gold_dp)
    s.rect(34, 27, 4, 1, gold_base)
    # Torso overlay (16,32): raised metallic chest strap & collar trim
    s.rect(20, 36, 2, 3, gold_base)
    s.rect(26, 36, 2, 3, gold_base)
    s.rect(21, 39, 6, 1, gold_hi)

    # === 3. ARMS (4x12x4): BARE MUSCULAR UPPER ARMS + DARK GAUNTLETS & GOLD RINGS ===
    s.fill_box(40, 16, 4, 12, 4, skin_hi, skin_sh, skin_base, skin_base, skin_sh, skin_hi)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 20, 4, 1, gold_hi)      # upper arm brass band
        s.rect(fx, 21, 4, 4, skin_base)
        s.rect(fx + 1, 22, 2, 2, skin_hi)
        s.rect(fx, 25, 4, 4, tunic_base)   # dark combat forearm bracer
        s.rect(fx, 25, 4, 1, gold_base)
        s.rect(fx, 29, 4, 3, skin_base)    # fingerless hands
        s.rect(fx, 29, 4, 1, tunic_dp)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)

    # === 4. LEGS (4x12x4): DARK COMBAT TROUSERS + WHITE SHIN WRAPS ===
    s.fill_box(0, 16, 4, 12, 4, tunic_dp, tunic_dp, tunic_base, tunic_base, tunic_dp, tunic_hi)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 6, tunic_base)
        s.rect(fx + 1, 21, 2, 4, tunic_hi)
        s.rect(fx, 26, 4, 4, wrap_hi)      # crisp white-silver shin wraps
        s.rect(fx + 2, 27, 2, 1, wrap_sh)
        s.rect(fx, 30, 4, 2, tunic_dp)     # dark tabi sandals
        s.dot(fx + 1, 30, gold_base)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def paint_duel_fighter_b() -> Skin64:
    """Leaner dual-sickle demon test fighter (ash skin, dark-jade hair, crimson marks)."""
    s = Skin64()

    skin_hi, skin_base, skin_sh, skin_dp = "#d2d8d0", "#b8c0b6", "#959d94", "#707870"
    hair_dp, hair_base, hair_tip = "#12151a", "#1e232a", "#4aa68a"
    eye_sclera, eye_iris = "#fff0d0", "#e6941a"
    mark_dp, mark_base = "#280b12", "#4c1420"
    cloth_dp, cloth_base, cloth_hi = "#160c12", "#3a1220", "#6e1b30"

    # === 1. HEAD (8x8x8 at 0,0) ===
    s.fill_box(0, 0, 8, 8, 8, hair_base, skin_sh, skin_base, hair_base, skin_base, skin_base)
    s.rect(8, 0, 8, 8, hair_base)
    s.dot(10, 1, hair_tip)
    s.dot(13, 2, hair_tip)
    s.rect(16, 0, 8, 8, skin_sh)
    s.rect(16, 0, 8, 2, hair_dp)

    # Front face (8,8,8,8): messy jagged hair + crimson ink spots + amber eyes
    s.rect(8, 8, 8, 2, hair_base)
    s.dot(9, 9, hair_tip)
    s.dot(14, 9, hair_tip)
    s.dot(8, 10, hair_base)
    s.dot(15, 10, hair_base)
    s.rect(8, 11, 1, 5, skin_sh)
    s.rect(15, 11, 1, 5, skin_sh)
    s.rect(9, 15, 6, 1, skin_sh)
    s.dot(9, 14, mark_base)   # jaw crimson mark
    s.dot(14, 13, mark_base)
    # Row 3 (y=11): sharp furrowed eyebrows
    s.rect(9, 11, 2, 1, hair_dp)
    s.rect(13, 11, 2, 1, hair_dp)
    # Row 4 (y=12): fierce amber-gold eyes
    s.dot(9, 12, eye_sclera)
    s.dot(10, 12, eye_iris)
    s.dot(13, 12, eye_iris)
    s.dot(14, 12, eye_sclera)
    # Row 5 (y=13)
    s.dot(10, 13, skin_hi)
    s.dot(13, 13, skin_hi)
    # Row 6 (y=14): fierce grimace/mouth
    s.rect(11, 14, 2, 1, mark_dp)

    for ox, flip in [(0, False), (16, True)]:
        s.rect(ox, 8, 8, 8, skin_base)
        s.rect(ox, 8, 8, 3, hair_base)
        s.dot(ox + 2, 10, hair_tip)
        if not flip:
            s.rect(ox, 11, 4, 4, hair_dp)
            s.dot(ox + 5, 14, mark_base)
        else:
            s.rect(ox + 4, 11, 4, 4, hair_dp)
            s.dot(ox + 2, 14, mark_base)
    s.rect(24, 8, 8, 8, hair_base)
    s.rect(25, 13, 6, 3, hair_tip)

    # Head overlay (32,0): jagged dark/jade-tipped hair crest
    s.rect(40, 0, 8, 8, hair_base)
    s.dot(41, 1, hair_tip)
    s.dot(46, 2, hair_tip)
    s.clear(40, 0, 1, 1)
    s.clear(47, 0, 1, 1)
    s.rect(40, 8, 8, 2, hair_base)
    s.dot(41, 10, hair_tip)
    s.dot(46, 10, hair_tip)
    s.rect(32, 8, 3, 4, hair_dp)
    s.rect(53, 8, 3, 4, hair_dp)
    s.rect(56, 8, 8, 6, hair_base)

    # === 2. TORSO (8x12x4 at 16,16): LEAN ASH TORSO + CRIMSON MARKINGS & SASH ===
    s.fill_box(16, 16, 8, 12, 4, skin_sh, cloth_dp, skin_base, skin_base, skin_sh, skin_hi)
    s.rect(20, 16, 8, 4, skin_base)
    # Front torso
    s.rect(20, 20, 8, 8, skin_base)
    s.rect(20, 20, 1, 8, skin_sh)
    s.rect(27, 20, 1, 8, skin_sh)
    s.rect(22, 22, 1, 4, skin_dp)  # lean rib shading
    s.rect(25, 22, 1, 4, skin_dp)
    s.rect(20, 20, 2, 3, mark_base) # asymmetric crimson tribal blotches
    s.rect(25, 23, 3, 3, mark_base)
    s.dot(26, 24, mark_dp)
    s.rect(20, 28, 8, 4, cloth_base) # ragged crimson waist sash
    s.rect(22, 28, 4, 2, cloth_hi)
    s.rect(20, 31, 8, 1, cloth_dp)
    # Back torso
    s.rect(32, 20, 8, 8, skin_base)
    s.rect(33, 21, 3, 4, mark_base)
    s.rect(36, 24, 3, 3, mark_base)
    s.rect(32, 28, 8, 4, cloth_base)
    # Torso overlay (16,32): draped dark-crimson sash belt
    s.rect(20, 38, 8, 3, cloth_base)
    s.rect(21, 39, 3, 1, cloth_hi)

    # === 3. ARMS (4x12x4): ASH ARMS + INK BANDS & CRIMSON WRIST WRAPS ===
    s.fill_box(40, 16, 4, 12, 4, skin_hi, skin_sh, skin_base, skin_base, skin_sh, skin_hi)
    for fx in [40, 44, 48, 52]:
        s.rect(fx, 21, 4, 2, mark_base)  # dark ink bicep ring
        s.rect(fx, 26, 4, 3, cloth_base) # dark crimson wrist wrap
        s.rect(fx, 27, 4, 1, cloth_hi)
        s.rect(fx, 29, 4, 3, skin_sh)    # clawed hands
        s.dot(fx + 1, 31, mark_dp)
    s.mirror_box_x(40, 16, 32, 48, 4, 12, 4)

    # === 4. LEGS (4x12x4): TORN CHARCOAL TROUSERS + CRIMSON SASH WRAP ===
    s.fill_box(0, 16, 4, 12, 4, cloth_dp, skin_sh, cloth_dp, cloth_dp, cloth_dp, skin_sh)
    for fx in [0, 4, 8, 12]:
        s.rect(fx, 20, 4, 7, cloth_dp)
        s.rect(fx, 22, 4, 2, cloth_base)
        s.rect(fx + 1, 21, 2, 4, "#242830")
        s.rect(fx, 27, 4, 2, cloth_hi)   # torn ankle sash
        s.rect(fx, 29, 4, 3, skin_base)  # pale strapped feet
        s.rect(fx, 30, 4, 1, cloth_dp)
    s.mirror_box_x(0, 16, 16, 48, 4, 12, 4)

    return s


def validate_skin(img: Image.Image, name: str) -> None:
    assert img.size == (64, 64), f"{name}: expected 64x64, got {img.size}"
    assert img.mode == "RGBA", f"{name}: expected RGBA, got {img.mode}"
    px = img.load()
    # Base-layer UV rectangles that MUST have 0 transparent pixels
    base_rects = [
        (8, 0, 16, 8), (0, 8, 32, 8),     # Head base
        (20, 16, 16, 4), (16, 20, 24, 12), # Torso base
        (44, 16, 8, 4), (40, 20, 16, 12),  # Right arm base
        (36, 48, 8, 4), (32, 52, 16, 12),  # Left arm base
        (4, 16, 8, 4), (0, 20, 16, 12),    # Right leg base
        (20, 48, 8, 4), (16, 52, 16, 12),  # Left leg base
    ]
    transparent_base = 0
    colors = set()
    for rx, ry, rw, rh in base_rects:
        for yy in range(ry, ry + rh):
            for xx in range(rx, rx + rw):
                r, g, b, a = px[xx, yy]
                if a < 255:
                    transparent_base += 1
                else:
                    colors.add((r, g, b))
    assert transparent_base == 0, f"{name}: found {transparent_base} transparent base pixels!"
    print(f"[OK] {name}: 64x64 RGBA, 0 transparent base pixels, {len(colors)} unique base colors")


def main() -> None:
    ts_entries: list[str] = []
    roster = [
        ("asakura-yuu", paint_yuu),
        ("tachibana-kairyu", paint_kairyu),
        ("unnamed-classmate", paint_unnamed_classmate),
    ] + [(npc_id, (lambda c=cfg: paint_student_npc(c))) for npc_id, cfg in NPC_SPECS] + [
        ("combat-test-caster", paint_combat_test_caster),
        ("khaslana-test", paint_khaslana_test),
        ("duel-fighter-a", paint_duel_fighter_a),
        ("duel-fighter-b", paint_duel_fighter_b),
    ]
    for name, fn in roster:
        skin = fn()
        validate_skin(skin.img, name)
        out_png = OUT_DIR / f"{name}.png"
        # Preserve locked canonical/existing PNGs bit-for-bit; only write new experimental duel skins
        if not out_png.exists() or name.startswith("duel-"):
            skin.img.save(out_png)
            print(f"Saved {out_png}")
        else:
            skin.img = Image.open(out_png).convert("RGBA")
        # Flip vertically for Three.js DataTexture (row 0 at bottom)
        flipped = skin.img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        b64 = base64.b64encode(flipped.tobytes()).decode("ascii")
        ts_entries.append(f"  '{name}': '{b64}',")

    ts_code = (
        "// Auto-generated by scripts/generate-minecraft-skins.py — pixel-identical to public/assets/voxel-skins/*.png\n"
        "export const VOXEL_SKIN_RGBA_B64 = {\n"
        + "\n".join(ts_entries)
        + "\n} as const;\n"
    )
    TS_OUT.write_text(ts_code, encoding="utf-8")
    print(f"Saved {TS_OUT}")


if __name__ == "__main__":
    main()
