"""Generate Trace PNG icons from the Polaris Integral geometry.

Requires Pillow: python -m pip install pillow
Run from any directory: python tools/generate_icons.py
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent.parent
FOREST = (16, 55, 47, 255)
LIME = (215, 231, 124, 255)
CORAL = (223, 101, 69, 255)
IVORY = (255, 247, 220, 255)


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
    image = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image, "RGBA")

    if full_bleed:
        draw.rectangle((0, 0, canvas_size, canvas_size), fill=FOREST)
    else:
        radius = round(canvas_size * 15 / 64)
        draw.rounded_rectangle((0, 0, canvas_size - 1, canvas_size - 1), radius=radius, fill=FOREST)

    art_scale = canvas_size * (1 - inset * 2) / 64
    offset = canvas_size * inset

    def point(x, y):
        return (offset + x * art_scale, offset + y * art_scale)

    def scaled(points):
        return [point(x, y) for x, y in points]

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
        draw.line(segment, fill=LIME, width=stroke_width, joint="curve")
        for cap in (segment[0], segment[-1]):
            cx, cy = cap
            draw.ellipse((cx - cap_radius, cy - cap_radius, cx + cap_radius, cy + cap_radius), fill=LIME)

    dot_x, dot_y = point(9.4, 51.2)
    dot_radius = 2.2 * art_scale
    draw.ellipse(
        (dot_x - dot_radius, dot_y - dot_radius, dot_x + dot_radius, dot_y + dot_radius),
        fill=CORAL,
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
    draw.polygon(scaled(star), fill=IVORY)

    return image.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    icons = {
        "icon-192.png": build_icon(192),
        "icon-512.png": build_icon(512),
        "apple-touch-icon.png": build_icon(180, full_bleed=True, inset=0.04),
        "icon-maskable-512.png": build_icon(512, full_bleed=True, inset=0.12),
    }
    for name, image in icons.items():
        image.save(ROOT / name, optimize=True)
        print(f"Wrote {name} {image.size[0]}x{image.size[1]}")


if __name__ == "__main__":
    main()
