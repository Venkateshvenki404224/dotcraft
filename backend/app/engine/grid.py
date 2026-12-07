"""Physical circle geometry shared by every renderer."""

import math

from app.models.schemas import Config


def build_grid(config: Config):
    w, h = config.size
    d, p = config.diameter, config.diameter + config.spacing
    aw, ah = w - 2 * config.margin, h - 2 * config.margin - config.legend_height
    cols = math.floor((aw - d + 1e-9) / p) + 1
    staggered = config.grid == "hex" and cols > 1
    step_y = p * (math.sqrt(3) / 2 if staggered else 1)
    rows = math.floor((ah - d + 1e-9) / step_y) + 1
    top = config.margin + (ah - (rows - 1) * step_y) / 2
    circles = []
    for row in range(rows):
        offset = p / 2 if staggered and row % 2 else 0
        count = cols - (1 if offset else 0)
        left = config.margin + (aw - (cols - 1) * p) / 2 + offset
        for col in range(count):
            circles.append(
                {
                    "id": len(circles),
                    "x": round(left + col * p, 6),
                    "y": round(top + row * step_y, 6),
                    "row": row,
                    "col": col,
                }
            )
    return circles, rows, cols
