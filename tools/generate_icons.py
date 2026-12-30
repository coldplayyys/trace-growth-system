"""Generate Trace PNG icons from the Polaris Integral geometry.

Requires Pillow: python -m pip install pillow
Run from any directory: python tools/generate_icons.py
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parent.parent
WAKE_START = (61, 139, 255)
WAKE_MID = (102, 199, 255)
WAKE_END = (185, 233, 255)
SPARK_START = (255, 159, 115, 255)
STARLIGHT = (248, 251, 255, 255)


def wake_color(fraction: float) -> tuple[int, int, int]:
    if fraction <= 0.52:
        ratio = fraction / 0.52
        return tuple(round(WAKE_START[index] + (WAKE_MID[index] - WAKE_START[index]) * ratio) for index in range(3))
    ratio = (fraction - 0.52) / 0.48
    return tuple(round(WAKE_MID[index] + (WAKE_END[index] - WAKE_MID[index]) * ratio) for index in range(3))


def cubic(p0, p1, p2, p3, steps=72):
    points = []
    for index in range(steps + 1):
        t = index / steps
        u = 1 - t
        points.append(
            (
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            )
        )
    return points


def point_at_fraction(points, distances, fraction):
    target = distances[-1] * fraction
    for index in range(1, len(points)):
        if distances[index] >= target:
            span = distances[index] - distances[index - 1] or 1
            ratio = (target - distances[index - 1]) / span
            a, b = points[index - 1], points[index]
            return (a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio)
    return points[-1]


def curve_segment(points, distances, start_fraction, end_fraction, steps=80):
    return [
        point_at_fraction(points, distances, start_fraction + (end_fraction - start_fraction) * index / steps)
        for index in range(steps + 1)
    ]


def build_icon(size: int, full_bleed: bool = False, inset: float = 0.0) -> Image.Image:
    sample = max(4, 1024 // size)
    canvas_size = size * sample
    radial = Image.radial_gradient("L").resize((canvas_size, canvas_size), Image.Resampling.BICUBIC)
    space = ImageOps.colorize(radial, black="#06152b", white="#173f6a", mid="#0a2242").convert("RGBA")
    if full_bleed:
        image = space.copy()
    else:
        radius = round(canvas_size * 15 / 64)
        mask = Image.new("L", (canvas_size, canvas_size), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, canvas_size - 1, canvas_size - 1), radius=radius, fill=255)
        image = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        image.paste(space, (0, 0), mask)
    draw = ImageDraw.Draw(image, "RGBA")

    art_scale = canvas_size * (1 - inset * 2) / 64
    offset = canvas_size * inset

    def point(x, y):
        return (offset + x * art_scale, offset + y * art_scale)

    def scaled(points):
        return [point(x, y) for x, y in points]

    for sx, sy, sr, color in (
        (15, 17, 0.8, (64, 105, 148, 255)),
        (52, 48, 0.65, (38, 74, 112, 255)),
    ):
        cx, cy = point(sx, sy)
        radius = sr * art_scale
        draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=color)

    curve = (
        cubic((12, 50.5), (20, 50.5), (22.5, 42), (31, 38.5))
        + cubic((31, 38.5), (39, 35), (38, 28), (43, 22.5))[1:]
    )
    distances = [0.0]
    for index in range(1, len(curve)):
        distances.append(distances[-1] + math.dist(curve[index - 1], curve[index]))

    stroke_width = max(1, round(4.5 * art_scale))
    cap_radius = 2.25 * art_scale
    for start_fraction, end_fraction in ((0.0, 0.10), (0.25, 0.45), (0.60, 1.0)):
        segment = scaled(curve_segment(curve, distances, start_fraction, end_fraction))
        for index in range(len(segment) - 1):
            fraction = start_fraction + (end_fraction - start_fraction) * ((index + 0.5) / (len(segment) - 1))
            draw.line((segment[index], segment[index + 1]), fill=wake_color(fraction) + (255,), width=stroke_width)
        for cap, fraction in ((segment[0], start_fraction), (segment[-1], end_fraction)):
            cx, cy = cap
            draw.ellipse(
                (cx - cap_radius, cy - cap_radius, cx + cap_radius, cy + cap_radius),
                fill=wake_color(fraction) + (255,),
            )

    dot_x, dot_y = point(9.4, 51.2)
    dot_radius = 2.2 * art_scale
    draw.ellipse(
        (dot_x - dot_radius, dot_y - dot_radius, dot_x + dot_radius, dot_y + dot_radius),
        fill=SPARK_START,
    )

    star = [
        (45.5, 5.2),
        (48.2, 15.8),
        (58.8, 18.5),
        (48.2, 21.2),
        (45.5, 31.8),
        (42.8, 21.2),
        (32.2, 18.5),
        (42.8, 15.8),
    ]
    draw.polygon(scaled(star), fill=STARLIGHT)

    return image.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    icons = {
        "icon-192.png": build_icon(192),
        "icon-512.png": build_icon(512),
        "apple-touch-icon.png": build_icon(180, full_bleed=True, inset=0.04),
        "icon-maskable-512.png": build_icon(512, full_bleed=True, inset=0.12),
    }
    Path(ROOT / "trace.ico").unlink(missing_ok=True)
    ico_sizes = (16, 24, 32, 48, 64, 128, 256)
    build_icon(256).save(
        ROOT / "trace.ico",
        format="ICO",
        sizes=[(size, size) for size in ico_sizes],
    )
    for name, image in icons.items():
        image.save(ROOT / name, optimize=True)
        print(f"Wrote {name} {image.size[0]}x{image.size[1]}")


if __name__ == "__main__":
    main()
