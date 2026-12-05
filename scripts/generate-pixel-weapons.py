"""
Phase 16: Procedural Pixel-Art Weapon, Chain & Impact Sprite Generator

Generates crisp, non-anti-aliased RGBA pixel sprites with 1px dark outlines (`#100c18`)
and zero opaque corner pixels into `public/assets/pixel-weapons/`:
  - pixel-cleaver-idle.png   (64x24)
  - pixel-cleaver-swing.png  (64x36)
  - pixel-cleaver-clash.png  (64x28)
  - pixel-sickle-idle.png    (56x32)
  - pixel-sickle-swing.png   (56x44)
  - pixel-sickle-clash.png   (56x36)
  - pixel-chain-link.png     (16x16)
  - pixel-chain-whip.png     (16x16)
  - pixel-crimson-wave.png   (64x48)
  - pixel-shockwave-ring.png (96x96)
  - pixel-debris-tile.png    (16x16)
"""
from __future__ import annotations

import math
from pathlib import Path
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "pixel-weapons"
OUTLINE = (16, 12, 24, 255)


def new_canvas(w: int, h: int) -> Image.Image:
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def put(img: Image.Image, x: int, y: int, rgba: tuple[int, int, int, int]) -> None:
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), rgba)


def draw_rect(img: Image.Image, x0: int, y0: int, x1: int, y1: int, rgba: tuple[int, int, int, int]) -> None:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(img, x, y, rgba)


def add_outline(img: Image.Image, outline_rgba: tuple[int, int, int, int] = OUTLINE) -> Image.Image:
    out = img.copy()
    w, h = img.size
    px = img.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 0:
                continue
            has_opaque = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 180:
                    has_opaque = True
                    break
            if has_opaque:
                out.putpixel((x, y), outline_rgba)
    return out


def paint_cleaver(mode: str) -> Image.Image:
    w = 64
    h = 24 if mode == "idle" else 28 if mode == "clash" else 36
    img = new_canvas(w, h)
    cy = h // 2

    # Color ramp
    gold_hi = (255, 224, 118, 255)
    gold_mid = (218, 152, 42, 255)
    grip = (56, 26, 40, 255)
    steel_dark = (36, 48, 72, 255)
    steel_mid = (72, 92, 128, 255)
    edge_hi = (232, 244, 255, 255) if mode == "idle" else (255, 252, 224, 255)
    edge_rim = (176, 206, 244, 255) if mode == "idle" else (255, 212, 98, 255)

    smear_layer = new_canvas(w, h)
    if mode == "swing":
        # Bold golden-white pixel smear crescent wrapping the forward cleaver arc (+Y cutting edge)
        for x in range(16, 63):
            u = (x - 16) / 46.0
            arc_top = int(cy - 5 - 10 * math.sin(u * math.pi * 0.92))
            arc_bot = int(cy - 1 - 4 * math.sin(u * math.pi * 0.9))
            for y in range(max(1, arc_top), min(h - 1, arc_bot + 1)):
                d_edge = y - arc_top
                if d_edge <= 1:
                    put(smear_layer, x, y, (255, 252, 232, 240))
                elif d_edge <= 3:
                    put(smear_layer, x, y, (255, 214, 96, 215))
                else:
                    put(smear_layer, x, y, (238, 134, 38, 150))
        # Trailing speed streaks behind spine
        for sx, sy, sl in ((20, cy + 5, 10), (30, cy + 6, 14), (42, cy + 4, 12)):
            for x in range(sx, sx + sl):
                put(smear_layer, x, sy, (255, 198, 78, 175))

    # Pommel brass ring [x=3..5] + dark wrapped hilt [x=6..13]
    draw_rect(img, 3, cy - 1, 5, cy + 1, gold_mid)
    put(img, 4, cy, gold_hi)
    draw_rect(img, 6, cy - 1, 13, cy + 1, grip)
    for gx in (7, 10, 12):
        put(img, gx, cy - 1, (92, 46, 64, 255))

    # Brass handguard [x=14..15]
    draw_rect(img, 14, cy - 4, 15, cy + 4, gold_mid)
    put(img, 14, cy - 3, gold_hi)
    put(img, 15, cy - 2, gold_hi)

    # Broad notched blade [x=16..61] — note top edge (-y in PIL = +Y in UV) is razor edge
    # Main broad belly [16..46], upper notch cut [47..53], heavy tip flare [54..61]
    for x in range(16, 62):
        if x < 47:
            y_edge = cy - 4
            y_spine = cy + 3
        elif x < 54:
            # Signature Tengen spine notch
            y_edge = cy - 4
            y_spine = cy + 0
        else:
            # Heavy clipped broad tip beveling at very end
            bevel = max(0, x - 58)
            y_edge = cy - 4 + bevel
            y_spine = cy + 3 - bevel
        for y in range(y_edge, y_spine + 1):
            if y == y_edge:
                put(img, x, y, edge_hi)
            elif y == y_edge + 1:
                put(img, x, y, edge_rim)
            elif y <= cy:
                put(img, x, y, steel_mid)
            else:
                put(img, x, y, steel_dark)

    # Gold spine inlay near hilt
    draw_rect(img, 16, cy + 2, 34, cy + 3, gold_mid)
    put(img, 18, cy + 2, gold_hi)
    put(img, 26, cy + 2, gold_hi)

    if mode == "clash":
        # High-contrast white-gold clash rim flare along blade edge
        for x in range(22, 60):
            put(img, x, cy - 5, (255, 252, 224, 255))
            if x % 3 == 0:
                put(img, x, cy - 6, (255, 210, 88, 235))
        draw_rect(img, 42, cy - 7, 44, cy - 4, (255, 255, 240, 255))

    outlined = add_outline(img)
    if mode == "swing":
        return Image.alpha_composite(smear_layer, outlined)
    return outlined


def paint_sickle(mode: str) -> Image.Image:
    w = 56
    h = 32 if mode == "idle" else 36 if mode == "clash" else 44
    img = new_canvas(w, h)
    by = h // 2 + (3 if mode == "swing" else 1)

    hilt_dark = (36, 22, 30, 255)
    hilt_wrap = (76, 30, 46, 255)
    body_dark = (72, 16, 32, 255)
    body_mid = (128, 22, 48, 255)
    crimson_edge = (255, 42, 82, 255) if mode == "idle" else (255, 96, 128, 255)
    crimson_hi = (255, 178, 198, 255) if mode == "idle" else (255, 244, 246, 255)

    smear_layer = new_canvas(w, h)
    if mode == "swing":
        # Crimson-scarlet crescent smear arcing off the sickle hook
        for x in range(14, 54):
            u = (x - 14) / 39.0
            top_y = int(by - 12 - 9 * math.sin(u * math.pi * 0.95))
            bot_y = int(by - 4 - 4 * math.sin(u * math.pi * 0.85))
            for y in range(max(1, top_y), min(h - 1, bot_y + 1)):
                d = y - top_y
                if d <= 1:
                    put(smear_layer, x, y, (255, 232, 238, 240))
                elif d <= 4:
                    put(smear_layer, x, y, (255, 44, 84, 210))
                else:
                    put(smear_layer, x, y, (176, 18, 48, 145))

    # Wrapped dark grip [x=2..12]
    draw_rect(img, 2, by - 1, 12, by + 1, hilt_dark)
    for x in (4, 7, 10):
        put(img, x, by - 1, hilt_wrap)
        put(img, x, by + 1, hilt_wrap)
    # Pommel flare
    draw_rect(img, 1, by - 2, 2, by + 2, body_mid)

    # Swept forward shaft -> arched mantis elbow -> sharp hooked tip
    for x in range(13, 53):
        u = (x - 13) / 39.0
        # Spine arcs up then hooks cleanly downward at tip [40..52]
        if u < 0.62:
            y_cen = by - int(round(8.0 * math.sin(u / 0.62 * (math.pi * 0.5))))
            thick = 4 if u < 0.4 else 5
        else:
            v = (u - 0.62) / 0.38
            y_cen = by - 8 + int(round(11.0 * (v ** 1.35)))
            thick = max(2, int(round(5 * (1.0 - 0.72 * v))))
        for dy in range(-(thick // 2) - 1, thick // 2 + 1):
            y = y_cen + dy
            if dy <= -(thick // 2):
                put(img, x, y, crimson_hi)
            elif dy <= -(thick // 2) + 1:
                put(img, x, y, crimson_edge)
            elif dy <= 0:
                put(img, x, y, body_mid)
            else:
                put(img, x, y, body_dark)

    if mode == "clash":
        for x in range(22, 42):
            u = (x - 13) / 39.0
            y_cen = by - int(round(8.0 * math.sin(u / 0.62 * (math.pi * 0.5))))
            put(img, x, y_cen - 4, (255, 248, 250, 255))

    outlined = add_outline(img)
    if mode == "swing":
        return Image.alpha_composite(smear_layer, outlined)
    return outlined


def paint_chain_link(whip: bool) -> Image.Image:
    img = new_canvas(16, 16)
    hi = (255, 240, 176, 255) if whip else (228, 238, 250, 255)
    mid = (245, 184, 72, 255) if whip else (142, 162, 188, 255)
    dark = (146, 86, 24, 255) if whip else (68, 80, 102, 255)
    # Bold ring 10x10 inside 16x16 with hollow center
    for y in range(3, 13):
        for x in range(3, 13):
            dx = abs(x - 7.5)
            dy = abs(y - 7.5)
            d = max(dx, dy)
            if 2.2 <= d <= 4.6:
                if y < 6 or x < 6:
                    put(img, x, y, hi)
                elif y < 10:
                    put(img, x, y, mid)
                else:
                    put(img, x, y, dark)
    return add_outline(img)


def paint_crimson_wave() -> Image.Image:
    w, h = 64, 48
    img = new_canvas(w, h)
    cx, cy = 32, 24
    for y in range(4, h - 4):
        dy = (y - cy) / 20.0
        # Swept forward-curving C crescent facing +X (x ~ 22..52)
        arc_x = 46 - int(round(20.0 * (dy * dy)))
        thickness = max(2, int(round(10 * (1.0 - 0.68 * abs(dy)))))
        for dx in range(-thickness, 3):
            x = arc_x + dx
            if dx >= 0:
                put(img, x, y, (255, 224, 234, 255))
            elif dx >= -3:
                put(img, x, y, (255, 48, 92, 250))
            elif dx >= -6:
                put(img, x, y, (182, 18, 48, 225))
            else:
                put(img, x, y, (108, 12, 34, 170))
    return img


def paint_shockwave_ring() -> Image.Image:
    w, h = 96, 96
    img = new_canvas(w, h)
    cx, cy = 47.5, 47.5
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            dx, dy = x - cx, y - cy
            dist = math.hypot(dx, dy)
            ang = math.atan2(dy, dx)
            # Jagged 16-point pixel star distortion around ring radius 34..42
            spike = 2.6 * math.sin(ang * 16.0) + 1.4 * math.cos(ang * 8.0)
            r_outer = 41.0 + spike
            r_inner = 31.0 + spike * 0.7
            if r_inner <= dist <= r_outer:
                u = (dist - r_inner) / max(1.0, r_outer - r_inner)
                if u > 0.72:
                    put(img, x, y, (255, 244, 198, 245))
                elif u > 0.35:
                    put(img, x, y, (255, 178, 66, 225))
                else:
                    put(img, x, y, (214, 92, 32, 185))
    return add_outline(img)


def paint_debris_tile() -> Image.Image:
    img = new_canvas(16, 16)
    slate_hi = (98, 110, 134, 255)
    slate_dark = (42, 46, 62, 255)
    ember = (242, 118, 44, 255)
    draw_rect(img, 3, 5, 12, 10, slate_dark)
    draw_rect(img, 4, 5, 11, 7, slate_hi)
    put(img, 11, 8, ember)
    put(img, 12, 9, ember)
    put(img, 4, 10, (186, 68, 28, 255))
    return add_outline(img)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sprites = {
        "pixel-cleaver-idle.png": paint_cleaver("idle"),
        "pixel-cleaver-swing.png": paint_cleaver("swing"),
        "pixel-cleaver-clash.png": paint_cleaver("clash"),
        "pixel-sickle-idle.png": paint_sickle("idle"),
        "pixel-sickle-swing.png": paint_sickle("swing"),
        "pixel-sickle-clash.png": paint_sickle("clash"),
        "pixel-chain-link.png": paint_chain_link(False),
        "pixel-chain-whip.png": paint_chain_link(True),
        "pixel-crimson-wave.png": paint_crimson_wave(),
        "pixel-shockwave-ring.png": paint_shockwave_ring(),
        "pixel-debris-tile.png": paint_debris_tile(),
    }
    for name, img in sprites.items():
        path = OUT_DIR / name
        img.save(path, "PNG")
        corners = [
            img.getpixel((0, 0))[3],
            img.getpixel((img.width - 1, 0))[3],
            img.getpixel((0, img.height - 1))[3],
            img.getpixel((img.width - 1, img.height - 1))[3],
        ]
        assert all(a == 0 for a in corners), f"Opaque corner in {name}: {corners}"
        print(f"Saved {name:26s} {img.width:2d}x{img.height:2d} (cornerAlphaMax={max(corners)})")


if __name__ == "__main__":
    main()
