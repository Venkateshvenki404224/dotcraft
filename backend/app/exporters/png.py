"""Print-resolution RGB rasterization directly from the canonical mm geometry."""

import math
from io import BytesIO
from pathlib import Path

import reportlab
from PIL import Image, ImageDraw, ImageFont
from PIL.PngImagePlugin import PngInfo

from app.branding import BRAND, brand_colour, footer
from app.exporters.pdf import code_offset
from app.models.schemas import Config

FONT_DIR = Path(reportlab.__file__).parent / "fonts"


def artwork_png(project, dpi=300, mode="completed"):
    cfg = Config(**project["config"])
    m = project["mosaic"]
    w, h = m["width"], m["height"]
    s = dpi / 25.4
    if w * h * s * s > 80_000_000:
        raise ValueError(
            "Raster export exceeds 80 megapixels. Use 300 DPI or a smaller paper size."
        )
    im = Image.new("RGB", (math.ceil(w * s), math.ceil(h * s)), cfg.background)
    draw = ImageDraw.Draw(im)

    def font(pt, bold=False):
        return ImageFont.truetype(
            str(FONT_DIR / ("VeraBd.ttf" if bold else "Vera.ttf")),
            max(1, round(pt * dpi / 72)),
        )

    code_font = font(cfg.code_size)
    for dot in m["circles"]:
        p = m["palette"][dot["colour"]]
        x, y = dot["x"] * s, dot["y"] * s
        r = cfg.diameter * s / 2
        box = (x - r, y - r, x + r, y + r)
        if mode == "completed":
            draw.ellipse(box, fill=p["hex"])
        else:
            draw.ellipse(
                box,
                fill="white",
                outline="#747474" if cfg.outline else None,
                width=max(1, round(cfg.outline * s)),
            )
            # Pillow's baseline anchor agrees with the vector baseline convention.
            draw.text(
                (x, y + code_offset(cfg) * s + cfg.code_size * dpi / 72 * 0.34),
                p["code"],
                font=code_font,
                anchor="ms",
                fill=(cfg.code_darkness,) * 3,
            )
    if cfg.legend == "below":
        x = cfg.margin
        top = h - cfg.margin - cfg.legend_height
        cw = (w - 2 * cfg.margin) / 2
        rows = math.ceil(len(m["palette"]) / 2)
        draw.rectangle(
            (x * s, top * s, (w - cfg.margin) * s, (h - cfg.margin) * s), fill="white"
        )
        draw.text(
            ((x + 3) * s, (top + 6) * s),
            "Your colour key",
            font=font(10, True),
            fill="#192b36",
            anchor="ls",
        )
        for i, p in enumerate(m["palette"]):
            px = x + 3 + (i // rows) * cw
            py = top + 12 + (i % rows) * min(9, (cfg.legend_height - 14) / rows)
            draw.ellipse(
                ((px) * s, (py - 2) * s, (px + 4) * s, (py + 2) * s),
                fill=p["hex"],
                outline="#a1a1aa",
                width=max(1, round(0.15 * s)),
            )
            draw.text(
                ((px + 6) * s, (py + 0.8) * s),
                f"{p['code']}  {p['name']}",
                font=font(7, True),
                fill="#263440",
                anchor="ls",
            )
            draw.text(
                ((px + cw - 6) * s, (py + 0.8) * s),
                str(p["count"]),
                font=font(6),
                fill="#263440",
                anchor="rs",
            )
    # Same credit, size and position as the PDF footer.
    size, baseline, right = footer(w, cfg.margin)
    draw.text(
        (right * s, (h - baseline) * s),
        BRAND,
        font=ImageFont.truetype(
            str(FONT_DIR / "Vera.ttf"), max(1, round(size * dpi / 72))
        ),
        fill=brand_colour(cfg.background),
        anchor="rs",
    )
    info = PngInfo()
    info.add_text("Software", BRAND)
    info.add_text("Title", project["name"])
    out = BytesIO()
    im.save(out, format="PNG", dpi=(dpi, dpi), pnginfo=info)
    return out.getvalue()
