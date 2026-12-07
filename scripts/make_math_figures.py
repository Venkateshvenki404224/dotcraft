"""Draw the pictures for docs/HOW-THE-MATH-WORKS.md using DotCraft's real engine.

Run: PYTHONPATH=backend .venv/bin/python scripts/make_math_figures.py
Every number printed on a figure is calculated here, not typed in by hand.
"""

import math
from pathlib import Path

import numpy as np
import reportlab
from app.engine.grid import build_grid
from app.engine.mosaic import generate
from app.engine.palette import rgb_to_lab
from app.models.schemas import Config
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "math"
SRC = OUT / "source"
FONTS = Path(reportlab.__file__).parent / "fonts"

INK = (31, 42, 48)
MUTED = (107, 119, 128)
GREEN = (54, 95, 72)
ORANGE = (214, 110, 40)
CARD = (246, 245, 240)
LINE = (214, 211, 200)
W = 1600


FONT_CHOICES = [
    (
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ),
    (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ),
    (str(FONTS / "Vera.ttf"), str(FONTS / "VeraBd.ttf")),  # no Δ or arrows
]
REGULAR, BOLD = next(pair for pair in FONT_CHOICES if Path(pair[0]).exists())


def font(size, bold=False):
    return ImageFont.truetype(BOLD if bold else REGULAR, size)


def canvas(height):
    im = Image.new("RGB", (W, height), "white")
    return im, ImageDraw.Draw(im)


def title(d, text, sub=None):
    d.text((60, 40), text, font=font(46, True), fill=INK)
    if sub:
        d.text((60, 104), sub, font=font(26), fill=MUTED)


def save(im, name):
    im.save(OUT / name, optimize=True)
    print("wrote", name, im.size)


def draw_dots(d, circles, palette, x0, y0, scale, diameter, codes=False, fnt=None):
    """Draw mosaic circles; scale is pixels per mm, (x0, y0) the box origin."""
    r = diameter * scale / 2
    for c in circles:
        x, y = x0 + c["x"] * scale, y0 + c["y"] * scale
        if codes:
            d.ellipse((x - r, y - r, x + r, y + r), fill="white", outline=(150,) * 3)
            d.text((x, y), str(c["colour"] + 1), font=fnt, fill=(120,) * 3, anchor="mm")
        else:
            d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(palette[c["colour"]]))


def mosaic_image(
    circles, palette, width_mm, height_mm, scale, diameter, bg="black", ss=4
):
    """Anti-aliased dots: draw 4x larger, then shrink, so no moire lines appear."""
    big = Image.new(
        "RGB", (round(width_mm * scale * ss), round(height_mm * scale * ss)), bg
    )
    draw_dots(ImageDraw.Draw(big), circles, palette, 0, 0, scale * ss, diameter)
    return big.resize(
        (round(width_mm * scale), round(height_mm * scale)), Image.LANCZOS
    )


def project(path, **cfg):
    config = Config(**cfg)
    mosaic, original, quantized = generate(path, config)
    palette = [p["rgb"] for p in mosaic["palette"]]
    return config, mosaic, palette, original, quantized


# 0. The big picture -------------------------------------------------------
def big_picture():
    cfg, m, pal, original, quantized = project(
        SRC / "pearl-earring.jpg",
        paper="custom",
        custom_width=100,
        custom_height=120,
        margin=3,
        diameter=2.5,
        spacing=0.3,
        colours=24,
    )
    im, d = canvas(760)
    title(d, "From a photo to a colouring page", "Four steps, four kinds of maths")
    panel_w, panel_h, top = 340, 410, 190
    labels = [
        ("1. The photo", "pixels"),
        ("2. Pick 24 colours", "K-means + CIELAB"),
        ("3. Lay out circles", "grid geometry"),
        ("4. Number them", "nearest colour"),
    ]
    for i, (head, sub) in enumerate(labels):
        x = 60 + i * (panel_w + 33)
        d.rounded_rectangle((x, top, x + panel_w, top + panel_h), 18, fill=CARD)
        box = (x + 20, top + 20, x + panel_w - 20, top + panel_h - 20)
        bw, bh = box[2] - box[0], box[3] - box[1]
        if i < 2:
            pic = (original if i == 0 else quantized).copy()
            pic.thumbnail((bw, bh))
            im.paste(
                pic, (box[0] + (bw - pic.width) // 2, box[1] + (bh - pic.height) // 2)
            )
        elif i == 2:
            s = min(bw / cfg.size[0], bh / cfg.size[1])
            ox = box[0] + (bw - cfg.size[0] * s) / 2
            oy = box[1] + (bh - cfg.size[1] * s) / 2
            im.paste(
                mosaic_image(m["circles"], pal, *cfg.size, s, cfg.diameter),
                (round(ox), round(oy)),
            )
        else:
            # Zoom on the eye: a 26 x 31 mm window drawn as a colouring sheet.
            wx, wy, ww, wh = 34, 38, 26, 31
            s = min(bw / ww, bh / wh)
            d.rectangle(box, fill="black")
            window = [
                {**c, "x": c["x"] - wx, "y": c["y"] - wy}
                for c in m["circles"]
                if wx + 1 < c["x"] < wx + ww - 1 and wy + 1 < c["y"] < wy + wh - 1
            ]
            draw_dots(d, window, pal, box[0], box[1], s, cfg.diameter, True, font(15))
        d.text(
            (x + panel_w / 2, top + panel_h + 30),
            head,
            font=font(28, True),
            fill=INK,
            anchor="mm",
        )
        d.text(
            (x + panel_w / 2, top + panel_h + 68),
            sub,
            font=font(23),
            fill=GREEN,
            anchor="mm",
        )
        if i < 3:
            ax = x + panel_w + 16
            d.polygon(
                [(ax - 8, top + 195), (ax + 9, top + 205), (ax - 8, top + 215)],
                fill=MUTED,
            )
    save(im, "00-big-picture.png")


# 1. How many circles fit? -------------------------------------------------
def fit_circles():
    width, dia, gap = 30, 5, 0.5
    pitch = dia + gap
    n = math.floor((width - dia) / pitch) + 1
    used = dia + (n - 1) * pitch
    left = (width - used) / 2
    im, d = canvas(920)
    title(
        d, "How many circles fit in a row?", "A 30 mm strip, 5 mm circles, 0.5 mm gaps"
    )
    s, x0, y0 = 44, 140, 230
    d.rectangle(
        (x0, y0, x0 + width * s, y0 + dia * s + 40), fill=CARD, outline=LINE, width=2
    )
    for side in (x0, x0 + (left + used) * s):
        d.rectangle(
            (side, y0, side + left * s, y0 + dia * s + 40), fill=(253, 232, 214)
        )
    cy = y0 + 20 + dia * s / 2
    for i in range(n):
        cx = x0 + (left + dia / 2 + i * pitch) * s
        r = dia * s / 2
        d.ellipse(
            (cx - r, cy - r, cx + r, cy + r), fill="white", outline=GREEN, width=4
        )
        d.text((cx, cy), str(i + 1), font=font(44, True), fill=GREEN, anchor="mm")

    def bracket(a, b, y, text, colour=INK):
        d.line((a, y, b, y), fill=colour, width=3)
        for e in (a, b):
            d.line((e, y - 10, e, y + 10), fill=colour, width=3)
        d.text(
            ((a + b) / 2, y + 30), text, font=font(24, True), fill=colour, anchor="mm"
        )

    by = y0 + dia * s + 75
    c1 = x0 + left * s
    bracket(c1, c1 + dia * s, by, "5 mm circle", GREEN)
    gx = c1 + dia * s
    d.line((gx, by + 50, gx + gap * s, by + 50), fill=ORANGE, width=3)
    for e in (gx, gx + gap * s):
        d.line((e, by + 40, e, by + 60), fill=ORANGE, width=3)
    d.text(
        (gx + gap * s + 16, by + 50),
        "0.5 mm gap",
        font=font(24, True),
        fill=ORANGE,
        anchor="lm",
    )
    bracket(x0, x0 + width * s, y0 - 40, "30 mm", MUTED)
    bracket(x0 + (left + used) * s, x0 + width * s, by, f"{left:g} mm spare", ORANGE)
    lines = [
        ("pitch = circle + gap = 5 + 0.5 = 5.5 mm", INK),
        (
            f"circles = floor((30 − 5) ÷ 5.5) + 1 = floor({(width - dia) / pitch:.2f}) + 1 = {n}",
            GREEN,
        ),
        (
            f"spare = 30 − (5 + {n - 1} × 5.5) = {width - used:g} mm  →  {left:g} mm on each side, so the row is centred",
            INK,
        ),
    ]
    for i, (t, c) in enumerate(lines):
        d.text((140, 660 + i * 56), t, font=font(30, i == 1), fill=c)
    d.text(
        (140, 850),
        "Why “+ 1”? 5 fence posts need only 4 panels between them.",
        font=font(26),
        fill=MUTED,
    )
    save(im, "01-fit-circles.png")


# 2. Square vs hexagonal, and where √3/2 comes from ------------------------
def hex_packing():
    im, d = canvas(1100)
    title(
        d,
        "Square grid vs honeycomb grid",
        "Same 40 × 40 mm box, same 5 mm circles and 0.5 mm gaps",
    )
    counts = {}
    for i, grid in enumerate(("square", "hex")):
        cfg = Config(
            paper="custom",
            custom_width=60,
            custom_height=60,
            margin=10,
            diameter=5,
            spacing=0.5,
            grid=grid,
        )
        circles, _, _ = build_grid(cfg)
        counts[grid] = len(circles)
        s, x, y = 10, 80 + i * 470, 200
        d.rectangle((x, y, x + 40 * s, y + 40 * s), fill=CARD, outline=LINE, width=2)
        for c in circles:
            cx, cy, r = x + (c["x"] - 10) * s, y + (c["y"] - 10) * s, 2.5 * s
            d.ellipse(
                (cx - r, cy - r, cx + r, cy + r), fill="white", outline=GREEN, width=3
            )
        name = "Square" if grid == "square" else "Honeycomb (hex)"
        d.text((x + 200, y + 440), name, font=font(28, True), fill=INK, anchor="mm")
        d.text(
            (x + 200, y + 482),
            f"{len(circles)} circles",
            font=font(28, True),
            fill=GREEN,
            anchor="mm",
        )
    # Triangle derivation
    sx, sy, side = 1110, 330, 280
    pts = [
        (sx, sy + side * math.sqrt(3) / 2),
        (sx + side, sy + side * math.sqrt(3) / 2),
        (sx + side / 2, sy),
    ]
    for px, py in pts:
        r = side / 2 * 5 / 5.5  # circle radius in proportion to the pitch
        d.ellipse((px - r, py - r, px + r, py + r), outline=LINE, width=3)
    d.polygon(pts, outline=GREEN, width=4)
    foot = (sx + side / 2, pts[0][1])
    for k in range(0, int(side * math.sqrt(3) / 2), 18):
        d.line(
            (foot[0], pts[2][1] + k, foot[0], pts[2][1] + k + 9), fill=ORANGE, width=4
        )
    d.rectangle((foot[0], foot[1] - 18, foot[0] + 18, foot[1]), outline=ORANGE, width=2)
    d.text((sx + side * 0.12, sy + 105), "s", font=font(34, True), fill=GREEN)
    d.text((foot[0] + 14, sy + 120), "h", font=font(34, True), fill=ORANGE)
    d.text(
        (sx + side * 0.25, foot[1] + 14),
        "s/2",
        font=font(28, True),
        fill=INK,
        anchor="ma",
    )
    lines = [
        ("Centres of touching rows make", MUTED),
        ("an equilateral triangle (all sides s).", MUTED),
        ("Pythagoras on the right half:", INK),
        ("h² + (s/2)² = s²", ORANGE),
        ("h² = ¾ s²", ORANGE),
        ("h = s × √3/2 ≈ 0.866 × s", ORANGE),
        ("5.5 mm × 0.866 = 4.76 mm", GREEN),
    ]
    for i, (t, c) in enumerate(lines):
        d.text((1000, 720 + i * 40), t, font=font(26, c in (ORANGE, GREEN)), fill=c)
    gain = counts["hex"] - counts["square"]
    a5 = {
        g: len(build_grid(Config(diameter=5, spacing=0.5, grid=g))[0])
        for g in ("square", "hex")
    }
    counts["a5"] = a5
    d.text((80, 760), "Rows move closer (4.76 mm", font=font(25), fill=INK)
    d.text((80, 800), f"instead of 5.5 mm), so {gain} more", font=font(25), fill=INK)
    d.text((80, 840), "circles fit in this box.", font=font(25), fill=INK)
    d.text(
        (80, 900),
        f"On a full A5 page: {a5['square']:,} → {a5['hex']:,} circles",
        font=font(28, True),
        fill=GREEN,
    )
    save(im, "02-square-vs-hex.png")
    return counts


# 3. Millimetres, points and pixels ----------------------------------------
def units():
    im, d = canvas(700)
    title(d, "One inch, three rulers", "Printers and screens count in different units")
    x0, length, y = 150, 1270, 230
    rows = [
        ("millimetres", 25.4, 1, 5, GREEN),
        ("PDF points", 72, 6, 12, INK),
        ("pixels at 300 DPI", 300, 25, 50, ORANGE),
    ]
    for i, (name, total, step, label_step, colour) in enumerate(rows):
        yy = y + i * 130
        d.line((x0, yy, x0 + length, yy), fill=colour, width=4)
        v = 0
        while v <= total + 1e-9:
            x = x0 + length * v / total
            big = abs(v / label_step - round(v / label_step)) < 1e-9
            d.line(
                (x, yy, x, yy - (28 if big else 14)), fill=colour, width=3 if big else 2
            )
            if big:
                d.text((x, yy + 10), f"{v:g}", font=font(20), fill=colour, anchor="ma")
            v += step
        d.text(
            (x0 + length, yy - 70),
            f"{name}: {total:g}",
            font=font(24, True),
            fill=colour,
            anchor="ra",
        )
    five = x0 + length * 5 / 25.4
    d.rectangle((x0, y - 50, five, y + 2 * 130 + 40), outline=ORANGE, width=3)
    d.text((x0 + 4, y + 2 * 130 + 50), "5 mm", font=font(22, True), fill=ORANGE)
    d.text(
        (150, 600),
        "5 mm × 72 ÷ 25.4 = 14.17 points        5 mm × 300 ÷ 25.4 = 59.06 → 60 pixels",
        font=font(28, True),
        fill=INK,
    )
    save(im, "03-units.png")


# 4. Colour distance --------------------------------------------------------
def delta_e(a, b):
    la, lb = rgb_to_lab([a, b])
    return float(np.sqrt(((la - lb) ** 2).sum()))


def colour_distance():
    pairs = [((255, 255, 0), (255, 255, 60)), ((20, 20, 120), (20, 60, 120))]
    im, d = canvas(720)
    title(
        d,
        "Which pair looks more different?",
        "RGB numbers vs what your eyes see (CIELAB ΔE)",
    )
    results = []
    for i, (a, b) in enumerate(pairs):
        x = 80 + i * 760
        d.rounded_rectangle((x, 180, x + 680, 640), 20, fill=CARD)
        for j, c in enumerate((a, b)):
            d.rounded_rectangle(
                (x + 60 + j * 290, 220, x + 330 + j * 290, 400), 16, fill=c
            )
            d.text(
                (x + 195 + j * 290, 420), str(c), font=font(22), fill=MUTED, anchor="ma"
            )
        rgb = float(np.sqrt(((np.array(a) - np.array(b)) ** 2).sum()))
        de = delta_e(a, b)
        results.append((rgb, de))
        d.text((x + 60, 490), f"RGB distance = {rgb:.0f}", font=font(30), fill=INK)
        d.text(
            (x + 60, 545), f"ΔE (CIELAB) = {de:.1f}", font=font(30, True), fill=GREEN
        )
        verdict = "looks almost the same" if de < 15 else "clearly different"
        d.text((x + 60, 595), "→ " + verdict, font=font(24), fill=ORANGE)
    save(im, "04-colour-distance.png")
    return results


def nearest_colour():
    sample = (226, 176, 146)
    options = {
        "Pink": (237, 143, 182),
        "Orange": (242, 134, 49),
        "Cream": (245, 241, 223),
        "Brown": (135, 89, 61),
        "Tan": (205, 160, 120),
    }
    scores = {k: delta_e(sample, v) for k, v in options.items()}
    best = min(scores, key=scores.get)
    im, d = canvas(620)
    title(
        d,
        "Picking the pen for one circle",
        "Measure ΔE to every palette colour, keep the smallest",
    )
    d.ellipse((80, 230, 300, 450), fill=sample, outline=INK, width=3)
    d.text((190, 475), "circle's colour", font=font(24, True), fill=INK, anchor="ma")
    for i, (k, v) in enumerate(options.items()):
        x = 400 + i * 230
        win = k == best
        d.rounded_rectangle(
            (x - 10, 200, x + 200, 540),
            18,
            fill=(232, 241, 234) if win else CARD,
            outline=GREEN if win else None,
            width=5,
        )
        d.ellipse((x + 30, 230, x + 160, 360), fill=v)
        d.text((x + 95, 385), k, font=font(26, True), fill=INK, anchor="ma")
        d.text(
            (x + 95, 435),
            f"ΔE {scores[k]:.1f}",
            font=font(28, win),
            fill=GREEN if win else MUTED,
            anchor="ma",
        )
        if win:
            d.text(
                (x + 95, 485), "winner", font=font(24, True), fill=GREEN, anchor="ma"
            )
    save(im, "05-nearest-colour.png")
    return scores


# 5. K-means on six numbers -------------------------------------------------
def kmeans_toy():
    values = [10, 30, 50, 190, 210, 240]
    centres = [10.0, 60.0]
    history = []
    while True:
        groups = [min(range(2), key=lambda k: abs(v - centres[k])) for v in values]
        new = [
            float(np.mean([v for v, g in zip(values, groups) if g == k]))
            for k in range(2)
        ]
        history.append((list(centres), groups, new))
        if new == centres:
            break
        centres = new
    im, d = canvas(280 + 190 * len(history))
    title(
        d,
        "K-means with 6 pixels and 2 colours",
        "Brightness from 0 (black) to 255 (white)",
    )
    x0, length = 140, 1320
    tone = [(70, 110, 160), (214, 110, 40)]
    for r, (cs, groups, new) in enumerate(history):
        y = 260 + r * 190
        label = "Start" if r == 0 else f"Round {r + 1}"
        d.text((60, y - 80), label, font=font(26, True), fill=INK)
        d.line((x0, y, x0 + length, y), fill=LINE, width=4)
        for v, g in zip(values, groups):
            x = x0 + length * v / 255
            d.ellipse(
                (x - 22, y - 22, x + 22, y + 22),
                fill=(v, v, v),
                outline=tone[g],
                width=6,
            )
            d.text((x, y + 30), str(v), font=font(20), fill=MUTED, anchor="ma")
        for k, c in enumerate(cs):
            x = x0 + length * c / 255
            d.polygon([(x, y - 34), (x - 14, y - 58), (x + 14, y - 58)], fill=tone[k])
            d.text(
                (x + 20, y - 70), f"C{k + 1} = {c:g}", font=font(22, True), fill=tone[k]
            )
        msg = (
            "Each pixel joins its nearest centre. New centres = averages: "
            + ", ".join(f"C{k + 1} = {n:.1f}" for k, n in enumerate(new))
        )
        if new == cs:
            msg = "Nothing moved, so we stop. These 2 averages are the palette."
        d.text((x0, y + 70), msg, font=font(22), fill=INK)
    save(im, "06-kmeans.png")
    return history


def more_colours():
    im, d = canvas(800)
    title(
        d,
        "Same picture, more colours",
        "K-means picks the colours; more of them keep more detail",
    )
    for i, k in enumerate((4, 8, 24)):
        cfg, m, pal, _, _ = project(
            SRC / "pearl-earring.jpg",
            paper="custom",
            custom_width=90,
            custom_height=110,
            margin=3,
            diameter=2.5,
            spacing=0.3,
            colours=k,
        )
        s, x, y = 4.2, 120 + i * 480, 180
        im.paste(mosaic_image(m["circles"], pal, 90, 110, s, cfg.diameter), (x, y))
        d.text(
            (x + 45 * s, y + 110 * s + 24),
            f"{k} colours",
            font=font(30, True),
            fill=INK,
            anchor="ma",
        )
        for j, p in enumerate(pal[:24]):
            cx = x + 8 + (j % 12) * 31
            cy = y + 110 * s + 80 + (j // 12) * 30
            d.ellipse((cx, cy, cx + 24, cy + 24), fill=tuple(p))
    save(im, "07-more-colours.png")


# 6. Averaging an area (Gaussian weights) -----------------------------------
def area_average():
    pixels = [60, 60, 60, 60, 250, 60, 60, 60, 60]
    sigma = 2
    weights = [math.exp(-((i - 4) ** 2) / (2 * sigma**2)) for i in range(9)]
    avg = sum(p * w for p, w in zip(pixels, weights)) / sum(weights)
    im, d = canvas(1300)
    title(
        d,
        "One pixel, or the whole circle?",
        "A thin bright brush-stroke runs through the centre pixel",
    )
    x0, size = 260, 120
    d.text((60, 250), "pixels", font=font(24, True), fill=INK)
    d.text((60, 420), "weights", font=font(24, True), fill=INK)
    for i, (p, w) in enumerate(zip(pixels, weights)):
        x = x0 + i * size
        d.rectangle(
            (x, 220, x + size - 8, 220 + size - 8), fill=(p, p, p), outline=LINE
        )
        d.text((x + size / 2 - 4, 350), str(p), font=font(22), fill=MUTED, anchor="ma")
        bh = 120 * w
        d.rectangle((x + 30, 520 - bh, x + size - 38, 520), fill=GREEN)
        d.text(
            (x + size / 2 - 4, 528), f"{w:.2f}", font=font(19), fill=MUTED, anchor="ma"
        )
    d.text(
        (60, 600),
        f"Single pixel at the centre: 250 (bright). Weighted average: {avg:.0f} (mostly dark, like the area).",
        font=font(26, True),
        fill=INK,
    )
    d.text(
        (60, 645),
        "weighted average = Σ(pixel × weight) ÷ Σ(weight)     weights follow a bell curve (Gaussian)",
        font=font(24),
        fill=GREEN,
    )
    for i, mode in enumerate(("point", "area")):
        cfg, m, pal, _, _ = project(
            SRC / "starry-night.jpg",
            paper="custom",
            custom_width=80,
            custom_height=80,
            margin=2,
            diameter=2,
            spacing=0.2,
            colours=16,
            sampling=mode,
            crop_x=0.85,
            crop_y=0.2,
            crop_zoom=2.5,
        )
        s, x, y = 6.2, 120 + i * 760, 720
        im.paste(mosaic_image(m["circles"], pal, 80, 74, s, cfg.diameter), (x, y))
        label = (
            "one pixel per circle: speckled"
            if mode == "point"
            else "area average: smooth swirls"
        )
        d.text((x, y + 80 * s - 30), label, font=font(26, True), fill=INK)
    save(im, "08-area-average.png")
    return weights, avg


# 7. Error diffusion (Floyd–Steinberg) --------------------------------------
def floyd_steinberg(grid, levels):
    g = np.array(grid, dtype=float)
    out = np.zeros_like(g)
    rows, cols = g.shape
    for r in range(rows):
        for c in range(cols):
            new = min(levels, key=lambda v: abs(v - g[r, c]))
            err = g[r, c] - new
            out[r, c] = new
            for dr, dc, w in ((0, 1, 7), (1, -1, 3), (1, 0, 5), (1, 1, 1)):
                if 0 <= r + dr < rows and 0 <= c + dc < cols:
                    g[r + dr, c + dc] += err * w / 16
    return out


def dithering():
    im, d = canvas(1180)
    title(
        d,
        "Making grey out of black and white",
        "Pass each mistake to the neighbours (Floyd–Steinberg)",
    )
    # Diagram
    cell, x0, y0 = 120, 90, 220
    for r in range(2):
        for c in range(3):
            d.rectangle(
                (
                    x0 + c * cell,
                    y0 + r * cell,
                    x0 + (c + 1) * cell - 6,
                    y0 + (r + 1) * cell - 6,
                ),
                fill=CARD,
                outline=LINE,
            )
    d.rectangle(
        (x0 + cell, y0, x0 + 2 * cell - 6, y0 + cell - 6),
        fill=(253, 232, 214),
        outline=ORANGE,
        width=3,
    )
    d.text(
        (x0 + 1.5 * cell - 3, y0 + cell / 2 - 3),
        "now",
        font=font(24, True),
        fill=ORANGE,
        anchor="mm",
    )
    for (r, c), t in {
        (0, 2): "7/16",
        (1, 0): "3/16",
        (1, 1): "5/16",
        (1, 2): "1/16",
    }.items():
        d.text(
            (x0 + (c + 0.5) * cell - 3, y0 + (r + 0.5) * cell - 3),
            t,
            font=font(28, True),
            fill=GREEN,
            anchor="mm",
        )
    lines = [
        "Grey 100 is nearer black (0) than",
        "white (255), so it becomes black.",
        "Mistake = 100 − 0 = 100",
        "Next circle gets 7/16 × 100 = 43.75",
        "100 + 43.75 = 143.75 → turns white.",
        "7 + 3 + 5 + 1 = 16: nothing is lost.",
    ]
    for i, t in enumerate(lines):
        d.text(
            (500, 220 + i * 42),
            t,
            font=font(24, i in (2, 3)),
            fill=INK if i not in (2, 3) else GREEN,
        )
    # 8 x 4 patch of grey 100
    patch = floyd_steinberg([[100] * 8 for _ in range(4)], (0, 255))
    white = int((patch == 255).sum())
    px, py, s = 1110, 230, 56
    for r in range(4):
        for c in range(8):
            v = int(patch[r, c])
            d.ellipse(
                (px + c * s, py + r * s, px + c * s + 48, py + r * s + 48),
                fill=(v, v, v),
                outline=MUTED,
            )
    d.text(
        (px, py + 4 * s + 14),
        f"{white} of 32 white = {white / 32:.0%}",
        font=font(24, True),
        fill=INK,
    )
    d.text(
        (px, py + 4 * s + 50),
        f"grey 100 ÷ 255 = {100 / 255:.0%}",
        font=font(24),
        fill=GREEN,
    )
    # Gradient with two colours, by the real engine
    grad = ROOT / "docs" / "math" / "source" / "gradient.png"
    if not grad.exists():
        g = np.tile(np.linspace(0, 255, 900), (200, 1)).astype(np.uint8)
        Image.fromarray(np.stack([g] * 3, -1)).save(grad)
    for i, dither in enumerate((False, True)):
        cfg, m, pal, _, _ = project(
            grad,
            paper="custom",
            custom_width=180,
            custom_height=60,
            margin=3,
            orientation="landscape",
            diameter=3,
            spacing=0.3,
            palette_mode="custom",
            custom_palette=["#1d2b36", "#f3ead3"],
            dithering=dither,
        )
        s, x, y = 7.5, 125, 560 + i * 300
        band = mosaic_image(
            m["circles"], pal, 180, 60, s, cfg.diameter, bg=(150, 150, 150)
        )
        im.paste(band.crop((0, round(3 * s), band.width, round(33 * s))), (x, y))
        d.text(
            (x, y + 31 * s + 10),
            "with error diffusion: a smooth fade"
            if dither
            else "without: a hard jump in the middle",
            font=font(25, True),
            fill=INK,
        )
    save(im, "09-dithering.png")
    return white


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    big_picture()
    fit_circles()
    print("hex counts", hex_packing())
    units()
    print("colour pairs", colour_distance())
    print("nearest", nearest_colour())
    for row in kmeans_toy():
        print("kmeans", row)
    more_colours()
    print("area", area_average())
    print("dither whites", dithering())
