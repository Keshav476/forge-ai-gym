"""Generate Forge brand assets: icon, adaptive icon layers, splash mark, favicon.

Run from the project root: python3 scripts/make-brand-assets.py
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"
SIZE = 1024

EMBER_TOP = (255, 138, 76)
EMBER_BOTTOM = (214, 58, 0)
BONE = (242, 239, 233)
BG = (10, 10, 11)


def vertical_gradient(size: tuple[int, int], top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    width, height = size
    gradient = Image.new("RGB", (1, height))
    for y in range(height):
        t = y / max(height - 1, 1)
        gradient.putpixel(
            (0, y),
            (
                round(top[0] + (bottom[0] - top[0]) * t),
                round(top[1] + (bottom[1] - top[1]) * t),
                round(top[2] + (bottom[2] - top[2]) * t),
            ),
        )
    return gradient.resize((width, height))


def rounded(draw: ImageDraw.ImageDraw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def mark_mask(scale: float = 1.0) -> Image.Image:
    """Hex dumbbell mark on a transparent canvas, drawn in white for masking."""
    mask = Image.new("L", (SIZE, SIZE), 0)
    draw = ImageDraw.Draw(mask)
    center = SIZE / 2
    s = scale

    def hexagon(offset_x: float, radius: float) -> None:
        cx = center + offset_x * s
        r = radius * s
        points = [
            (cx + r * math.cos(math.radians(angle)), center + r * math.sin(math.radians(angle)))
            for angle in (0, 60, 120, 180, 240, 300)
        ]
        draw.polygon(points, fill=255)

    hexagon(-190, 150)
    hexagon(190, 150)
    rounded(draw, (center - 116 * s, center - 26 * s, center + 116 * s, center + 26 * s), max(2, int(14 * s)), 255)
    rounded(draw, (center - 156 * s, center - 66 * s, center - 116 * s, center + 66 * s), max(2, int(10 * s)), 255)
    rounded(draw, (center + 116 * s, center - 66 * s, center + 156 * s, center + 66 * s), max(2, int(10 * s)), 255)
    return mask


def background(size: int = SIZE) -> Image.Image:
    canvas = Image.new("RGB", (size, size), BG)
    # subtle ember bloom behind the mark
    bloom = Image.new("L", (size, size), 0)
    bloom_draw = ImageDraw.Draw(bloom)
    bloom_draw.ellipse(
        (size * 0.14, size * 0.18, size * 0.86, size * 0.84),
        fill=90,
    )
    bloom = bloom.filter(ImageFilter.GaussianBlur(size * 0.12))
    glow = Image.new("RGB", (size, size), (255, 90, 31))
    canvas = Image.composite(glow, canvas, bloom.point(lambda v: int(v * 0.55)))
    # vignette
    vignette = Image.new("L", (size, size), 0)
    vdraw = ImageDraw.Draw(vignette)
    vdraw.ellipse((-size * 0.2, -size * 0.2, size * 1.2, size * 1.2), fill=255)
    vignette = vignette.filter(ImageFilter.GaussianBlur(size * 0.1))
    dark = Image.new("RGB", (size, size), (4, 4, 5))
    return Image.composite(canvas, dark, vignette)


def ember_mark(scale: float = 1.0) -> Image.Image:
    mask = mark_mask(scale)
    gradient = vertical_gradient((SIZE, SIZE), EMBER_TOP, EMBER_BOTTOM)
    mark = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    mark.paste(gradient, (0, 0), mask)
    return mark


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    icon = background().convert("RGBA")
    icon.alpha_composite(ember_mark(1.15))
    icon.convert("RGB").save(OUT / "icon.png", optimize=True)

    foreground = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    foreground.alpha_composite(ember_mark(0.8))
    foreground.save(OUT / "android-icon-foreground.png", optimize=True)

    bg_layer = Image.new("RGB", (SIZE, SIZE), BG)
    # very subtle top highlight so the adaptive background is not flat
    highlight = Image.new("L", (SIZE, SIZE), 0)
    hdraw = ImageDraw.Draw(highlight)
    hdraw.ellipse((SIZE * 0.2, -SIZE * 0.45, SIZE * 0.8, SIZE * 0.45), fill=40)
    highlight = highlight.filter(ImageFilter.GaussianBlur(SIZE * 0.1))
    bg_layer = Image.composite(Image.new("RGB", (SIZE, SIZE), (26, 26, 29)), bg_layer, highlight)
    bg_layer.save(OUT / "android-icon-background.png", optimize=True)

    mono = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    white = Image.new("RGB", (SIZE, SIZE), (255, 255, 255))
    mono.paste(white, (0, 0), mark_mask(0.8))
    mono.save(OUT / "android-icon-monochrome.png", optimize=True)

    splash = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    splash.alpha_composite(ember_mark(0.82))
    splash.save(OUT / "splash-icon.png", optimize=True)

    favicon = icon.resize((96, 96), Image.LANCZOS)
    favicon.convert("RGB").save(OUT / "favicon.png", optimize=True)

    print("brand assets written to", OUT)


if __name__ == "__main__":
    main()
