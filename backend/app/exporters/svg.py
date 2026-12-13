from html import escape

from app.branding import BRAND, brand_colour, footer
from app.exporters.pdf import code_offset
from app.models.schemas import Config


def artwork_svg(project, mode="template"):
    cfg = Config(**project["config"])
    data = project["mosaic"]
    w, h = cfg.size
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}">',
        f"<title>{escape(project['name'])}</title>",
        f"<desc>{BRAND}</desc>",
        f'<rect width="{w}" height="{h}" fill="{cfg.background}"/>',
        '<g id="circles">',
    ]
    for dot in data["circles"]:
        p = data["palette"][dot["colour"]]
        x, y = dot["x"], dot["y"]
        r = cfg.diameter / 2
        fill = p["hex"] if mode == "completed" else "#ffffff"
        out.append(
            f'<circle id="dot-{dot["id"]}" data-colour="{p["code"]}" cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>'
        )
        if mode == "template":
            if cfg.outline:
                out.append(
                    f'<circle cx="{x}" cy="{y}" r="{r - cfg.outline / 2}" fill="none" stroke="#747474" stroke-width="{cfg.outline}"/>'
                )
            gray = "#" + f"{cfg.code_darkness:02x}" * 3
            out.append(
                f'<text x="{x}" y="{y + code_offset(cfg) + cfg.code_size * 0.352778 * 0.34}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="{cfg.code_size * 0.352778}" fill="{gray}">{p["code"]}</text>'
            )
    out.append("</g>")
    if cfg.legend == "below":
        import math

        top = h - cfg.margin - cfg.legend_height
        rows = math.ceil(len(data["palette"]) / 2)
        colw = (w - 2 * cfg.margin) / 2
        out.append(
            f'<g id="legend"><rect x="{cfg.margin}" y="{top}" width="{w - 2 * cfg.margin}" height="{cfg.legend_height}" fill="white"/><text x="{cfg.margin + 3}" y="{top + 6}" font-family="Arial" font-size="3.5">Your colour key</text>'
        )
        for i, p in enumerate(data["palette"]):
            x = cfg.margin + 3 + (i // rows) * colw
            y = top + 12 + (i % rows) * min(9, (cfg.legend_height - 14) / rows)
            out.append(
                f'<circle cx="{x + 2}" cy="{y}" r="2" fill="{p["hex"]}"/><text x="{x + 6}" y="{y + 0.8}" font-family="Arial" font-size="2.4">{p["code"]} {p["name"]} · {p["count"]}</text>'
            )
        out.append("</g>")
    # Same credit, size and position as the PDF footer.
    size, baseline, right = footer(w, cfg.margin)
    out.append(
        f'<text id="dotcraft-credit" x="{right}" y="{h - baseline}" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="{size * 0.352778:.4f}" fill="{brand_colour(cfg.background)}">{BRAND}</text>'
    )
    out.append("</svg>")
    return "\n".join(out).encode()
