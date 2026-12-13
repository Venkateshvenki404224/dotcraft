"""Vector PDF rendering; exact page dimensions and inside-only outline strokes."""

import math
from io import BytesIO

from reportlab.lib.colors import Color, HexColor
from reportlab.pdfgen import canvas

from app.branding import BRAND, brand_colour, footer
from app.models.schemas import Config

MM = 72 / 25.4


def new_canvas(out, title, **kwargs):
    """A PDF canvas whose document metadata credits DotCraft."""
    c = canvas.Canvas(out, **kwargs)
    c.setTitle(title)
    c.setCreator(BRAND)
    c.setProducer(BRAND)
    return c


def draw_brand(c, width, margin, background="#ffffff", imprint=None):
    """Footer credit in the bottom margin, clear of circles and page numbers.

    "Built by DotCraft" sits at the right on every page. A book's imprint, when
    set, sits at the left on the same line; it never replaces the credit.
    """
    size, baseline, right = footer(width, margin)
    c.setFillColor(HexColor(brand_colour(background)))
    c.setFont("Helvetica", size)
    c.drawRightString(right * MM, baseline * MM, BRAND)
    imprint = (imprint or "").strip()
    if imprint:
        isize, ibaseline, _ = footer(width, margin, imprint)
        c.setFont("Helvetica", isize)
        c.drawString(max(margin, 3) * MM, ibaseline * MM, imprint)


def rgbhex(value):
    return HexColor(value)


def code_offset(config):
    return {
        "center": 0,
        "top": -config.diameter * 0.2,
        "bottom": config.diameter * 0.2,
    }[config.code_position]


def draw_legend(c, data, x, top, width, height, title="Your colour key"):
    c.setFillColorRGB(1, 1, 1)
    c.rect(x * MM, (top - height) * MM, width * MM, height * MM, fill=1, stroke=0)
    c.setFillColor(HexColor("#192b36"))
    c.setFont("Helvetica-Bold", 10)
    c.drawString((x + 3) * MM, (top - 6) * MM, title)
    n = len(data["palette"])
    rows = math.ceil(n / 2)
    step = min(9, (height - 14) / max(rows, 1))
    for i, p in enumerate(data["palette"]):
        col = i // rows
        row = i % rows
        px = x + 3 + col * width / 2
        py = top - 12 - row * step
        c.setFillColor(HexColor(p["hex"]))
        c.setStrokeColor(HexColor("#a1a1aa"))
        c.setLineWidth(0.15 * MM)
        c.circle((px + 2) * MM, py * MM, 2 * MM, fill=1, stroke=1)
        c.setFillColor(HexColor("#263440"))
        c.setFont("Helvetica-Bold", 7)
        c.drawString((px + 6) * MM, (py - 0.8) * MM, f"{p['code']}  {p['name']}")
        c.setFont("Helvetica", 6)
        c.drawRightString((px + width / 2 - 6) * MM, (py - 0.8) * MM, str(p["count"]))


def draw_art(c, project, mode="template", number=None, imprint=None):
    cfg = Config(**project["config"])
    data = project["mosaic"]
    w, h = cfg.size
    c.setPageSize((w * MM, h * MM))
    c.setFillColor(HexColor(cfg.background))
    c.rect(0, 0, w * MM, h * MM, fill=1, stroke=0)
    for dot in data["circles"]:
        p = data["palette"][dot["colour"]]
        x, y = dot["x"] * MM, (h - dot["y"]) * MM
        r = cfg.diameter * MM / 2
        c.setFillColor(HexColor(p["hex"]) if mode == "completed" else Color(1, 1, 1))
        c.circle(x, y, r, fill=1, stroke=0)
        if mode == "template":
            if cfg.outline:
                c.setStrokeColor(HexColor("#747474"))
                c.setLineWidth(cfg.outline * MM)
                c.circle(x, y, r - cfg.outline * MM / 2, fill=0, stroke=1)
            c.setFillColor(Color(*([cfg.code_darkness / 255] * 3)))
            c.setFont("Helvetica", cfg.code_size)
            c.drawCentredString(
                x, y - code_offset(cfg) * MM - cfg.code_size * 0.34, p["code"]
            )
    if cfg.legend == "below":
        draw_legend(
            c,
            data,
            cfg.margin,
            cfg.margin + cfg.legend_height,
            w - 2 * cfg.margin,
            cfg.legend_height,
        )
    if number is not None:
        c.setFillColor(
            HexColor("#ffffff") if cfg.background == "#000000" else HexColor("#333333")
        )
        c.setFont("Helvetica", 6)
        c.drawCentredString(w * MM / 2, 1.5 * MM, str(number))
    draw_brand(c, w, cfg.margin, cfg.background, imprint)
    c.showPage()


def draw_reference(c, project, number=None, imprint=None):
    data = project["mosaic"]
    w, h = data["width"], data["height"]
    c.setPageSize((w * MM, h * MM))
    # Keep reference typography inside small custom pages without changing any
    # artwork geometry. Standard A-series pages retain their original layout.
    scale = min(1, w / 128, h / 180)
    c.saveState()
    c.scale(scale, scale)
    w, h = w / scale, h / scale
    c.setFillColor(HexColor("#243c47"))
    c.setFont("Helvetica-Bold", 16)
    c.drawString(10 * MM, (h - 18) * MM, "Find your colours")
    size = min(
        9, (w - 20) * MM / max(c.stringWidth(project["name"], "Helvetica", 1), 1)
    )
    c.setFont("Helvetica", size)
    c.drawString(10 * MM, (h - 26) * MM, project["name"])
    draw_legend(
        c, data, 10, h - 34, w - 20, min(h - 65, 132), "Code / colour / circle count"
    )
    c.setFillColor(HexColor("#52636b"))
    c.setFont("Helvetica", 7)
    for i, line in enumerate(
        [
            f"Code n is pen n in your {project['config']['pen_set']} set."
            if project["config"].get("pen_set")
            else "Match each code to a pen, marker or pencil.",
            "Try colours on spare paper before you begin.",
            "Digital swatches are guides; actual pen colours may differ.",
            f"{data['total']} circles  |  {len(data['palette'])} colours  |  {project['config']['diameter']:g} mm circles",
        ]
    ):
        c.drawString(10 * MM, (22 - i * 4) * MM, line)
    if number is not None:
        c.drawCentredString(w * MM / 2, 2 * MM, str(number))
    draw_brand(c, w, 5, imprint=imprint)
    c.restoreState()
    c.showPage()


def artwork_pdf(project, mode="template"):
    out = BytesIO()
    c = new_canvas(out, project["name"] + " - " + mode)
    draw_art(c, project, mode)
    if mode == "template" and project["config"]["legend"] == "separate":
        draw_reference(c, project)
    c.save()
    return out.getvalue()


def reference_pdf(project):
    out = BytesIO()
    c = new_canvas(out, project["name"] + " - Colour reference")
    draw_reference(c, project)
    c.save()
    return out.getvalue()


def calibration_pdf():
    out = BytesIO()
    c = new_canvas(out, "DotCraft print calibration", pagesize=(148 * MM, 210 * MM))
    c.setFillColor(HexColor("#203a46"))
    c.setFont("Helvetica-Bold", 16)
    c.drawString(12 * MM, 188 * MM, "Print calibration")
    c.setFont("Helvetica", 9)
    for i, line in enumerate(
        [
            "Print at 100% / Actual size. Disable Fit to page.",
            "Measure the ruler and circle diameters with a ruler.",
            "Use the same printer settings for every activity sheet.",
        ]
    ):
        c.drawString(12 * MM, (176 - i * 5) * MM, line)
    c.setLineWidth(0.2 * MM)
    c.line(20 * MM, 140 * MM, 70 * MM, 140 * MM)
    for i in range(51):
        c.line(
            (20 + i) * MM,
            140 * MM,
            (20 + i) * MM,
            (140 + (4 if i % 10 == 0 else 2)) * MM,
        )
    c.drawString(20 * MM, 133 * MM, "50 mm reference")
    for i, d in enumerate([3, 4, 5, 6, 8, 10, 15]):
        x = 24 + (i % 4) * 30
        y = 108 - (i // 4) * 34
        c.circle(x * MM, y * MM, d * MM / 2, stroke=1, fill=0)
        c.drawCentredString(x * MM, (y - 13) * MM, f"{d} mm")
    c.setFont("Helvetica", 8)
    c.drawString(
        12 * MM, 35 * MM, "A5 page: 148 x 210 mm. Measure stroke centre to centre."
    )
    draw_brand(c, 148, 5)
    c.save()
    return out.getvalue()


def pens_line(projects):
    """Name the pen set when every artwork in the book was made for the same one."""
    sets = {p["config"].get("pen_set", "") for p in projects}
    if len(sets) == 1 and (name := sets.pop()):
        return f"2. Use your {name} pens. Code 5 means pen 5."
    return "2. Choose matching pens, markers or pencils."


def swatch_sheet_pdf(title, pens):
    """A4 sheet with one numbered box per pen, to colour in and photograph.

    `pens` is a list of names; blank names print just the number.
    """
    out = BytesIO()
    w, h = 210, 297
    c = new_canvas(out, f"{title} - pen swatch sheet", pagesize=(w * MM, h * MM))
    c.setFillColor(HexColor("#203a46"))
    c.setFont("Helvetica-Bold", 18)
    c.drawString(15 * MM, (h - 22) * MM, "Pen swatch sheet")
    c.setFont("Helvetica", 10)
    c.drawString(15 * MM, (h - 29) * MM, title)
    c.setFillColor(HexColor("#52636b"))
    c.setFont("Helvetica", 8.5)
    for i, line in enumerate(
        [
            "1. Colour each box solidly with the pen of that number. Go over it twice.",
            "2. Let the ink dry, then photograph the sheet flat in daylight, without shadows.",
            "3. In DotCraft, open My pens, choose Pick from photo and click each box in order.",
        ]
    ):
        c.drawString(15 * MM, (h - 38 - i * 4.5) * MM, line)
    cols, gap = 4, 6
    bw = (w - 30 - gap * (cols - 1)) / cols
    bh, row_h = 22, 33
    top = h - 62
    c.setLineWidth(0.25 * MM)
    for i, name in enumerate(pens):
        x = 15 + (i % cols) * (bw + gap)
        y = top - (i // cols) * row_h
        c.setFillColor(HexColor("#203a46"))
        c.setFont("Helvetica-Bold", 10)
        c.drawString(x * MM, y * MM, str(i + 1))
        if name:
            c.setFont("Helvetica", 8)
            c.setFillColor(HexColor("#52636b"))
            label = name
            while label and c.stringWidth(label, "Helvetica", 8) > (bw - 8) * MM:
                label = label[:-1]
            c.drawString((x + 6) * MM, y * MM, label)
        c.setStrokeColor(HexColor("#a1a1aa"))
        c.rect(x * MM, (y - 2.5 - bh) * MM, bw * MM, bh * MM, fill=0, stroke=1)
    c.setFillColor(HexColor("#52636b"))
    c.setFont("Helvetica", 8)
    c.drawString(
        15 * MM,
        14 * MM,
        "Leave the rest of the page blank. DotCraft uses the paper to correct the photo's colour.",
    )
    draw_brand(c, w, 5)
    c.save()
    return out.getvalue()


def book_pdf(book, projects):
    out = BytesIO()
    c = new_canvas(out, book["name"])
    w, h = projects[0]["mosaic"]["width"], projects[0]["mosaic"]["height"]
    c.setPageSize((w * MM, h * MM))
    scale = min(1, w / 148, h / 210)
    c.saveState()
    c.scale(scale, scale)
    w, h = w / scale, h / scale
    c.setFillColor(HexColor("#173f45"))
    c.rect(0, 0, w * MM, h * MM, fill=1, stroke=0)
    palette = projects[0]["mosaic"]["palette"]
    for row in range(5):
        for col in range(7):
            c.setFillColor(HexColor(palette[(row + col) % len(palette)]["hex"]))
            c.circle(
                (w / 2 + (col - 3) * 12) * MM,
                (h * 0.68 + row * 12) * MM,
                4 * MM,
                fill=1,
                stroke=0,
            )
    c.setFillColorRGB(1, 1, 1)

    # Fit words to the page without clipping long titles.
    def lines(text, size):
        c.setFont("Helvetica-Bold", size)
        words = text.split()
        result = []
        line = ""
        for word in words:
            if (
                c.stringWidth((line + " " + word).strip(), "Helvetica-Bold", size)
                > (w - 24) * MM
                and line
            ):
                result.append(line)
                line = word
            else:
                line = (line + " " + word).strip()
        if line:
            result.append(line)
        return result

    title_lines = lines(book["name"], 23)
    if len(title_lines) > 4:
        title_lines = lines(book["name"], 16)
    for i, line in enumerate(title_lines):
        size = min(23, (w - 24) * MM / max(c.stringWidth(line, "Helvetica-Bold", 1), 1))
        c.setFont("Helvetica-Bold", size)
        c.drawCentredString(w * MM / 2, (h * 0.49 - i * 10) * MM, line)
    c.setFont("Helvetica", 10)
    c.drawCentredString(
        w * MM / 2,
        h * 0.22 * MM,
        f"{len(projects)} colour-by-number adventure{'' if len(projects) == 1 else 's'}",
    )
    imprint = (book.get("branding") or "").strip()
    # Cover credit: the imprint (if any) above the fixed DotCraft credit.
    for text, y, top in ((imprint, 21, 10), (BRAND, 15, 8)):
        if not text:
            continue
        size = min(top, (w - 24) * MM / max(c.stringWidth(text, "Helvetica", 1), 1))
        c.setFont("Helvetica", size)
        c.drawCentredString(w * MM / 2, y * MM, text)
    c.restoreState()
    c.showPage()
    c.saveState()
    c.scale(scale, scale)
    c.setFillColor(HexColor("#243c47"))
    c.setFont("Helvetica-Bold", 18)
    c.drawString(12 * MM, (h - 25) * MM, "A little colour. A big reveal.")
    c.setFont("Helvetica", 9)
    for i, line in enumerate(
        [
            "1. Find the colour key for your artwork.",
            pens_line(projects),
            "3. Colour every white circle with the matching code.",
            "4. Work one colour at a time, or one small area at a time.",
            "5. Watch the picture appear. Take your time and enjoy!",
            "",
            "Test markers first. Put spare paper underneath to catch bleed.",
            "Digital colour swatches are approximate guides.",
            "",
            "For printing: use Actual size / 100%, with no scaling.",
            "Print the separate calibration sheet before a production run.",
        ]
    ):
        c.drawString(12 * MM, (h - 43 - i * 7) * MM, line)
    c.drawCentredString(w * MM / 2, 2 * MM, "2")
    draw_brand(c, w, 5, imprint=imprint)
    c.restoreState()
    c.showPage()
    page = 3
    for project in projects:
        draw_art(c, project, "template", page, imprint)
        page += 1
        if project["config"]["legend"] == "separate":
            draw_reference(c, project, page, imprint)
            page += 1
    if book.get("answers", True):
        for project in projects:
            draw_art(c, project, "completed", page, imprint)
            page += 1
    c.save()
    return out.getvalue()
