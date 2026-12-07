"""Export mosaic data from DotCraft's real engine for the explainer video.

Run from the repository root:
    PYTHONPATH=backend .venv/bin/python video/tools/export_data.py
Writes compact JSON files into video/public/data/.
"""

import json
import shutil
from pathlib import Path

import numpy as np

from app.engine.grid import build_grid
from app.engine.mosaic import generate
from app.engine.palette import rgb_to_lab
from app.models.schemas import Config

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs" / "math" / "source"
OUT = ROOT / "video" / "src" / "data"


def mosaic(name, image, **cfg):
    config = Config(**cfg)
    m, _, _ = generate(image, config)
    data = {
        "width": m["width"],
        "height": m["height"],
        "diameter": config.diameter,
        "palette": [p["hex"] for p in m["palette"]],
        "dots": [[round(c["x"], 2), round(c["y"], 2), c["colour"]] for c in m["circles"]],
    }
    (OUT / f"{name}.json").write_text(json.dumps(data, separators=(",", ":")))
    print(f"{name}: {len(data['dots'])} dots, {len(data['palette'])} colours")


def delta_e(a, b):
    la, lb = rgb_to_lab([a, b])
    return round(float(np.sqrt(((la - lb) ** 2).sum())), 1)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pearl = SRC / "pearl-earring.jpg"
    base = dict(paper="custom", custom_width=100, custom_height=120, margin=3, diameter=2.5, spacing=0.3)
    for k in (4, 8, 24):
        mosaic(f"pearl-{k}", pearl, colours=k, **base)
    starry = dict(paper="custom", custom_width=80, custom_height=80, margin=2, diameter=2,
                  spacing=0.2, colours=16, crop_x=0.85, crop_y=0.2, crop_zoom=2.5)
    for mode in ("point", "area"):
        mosaic(f"starry-{mode}", SRC / "starry-night.jpg", sampling=mode, **starry)
    grad = dict(paper="custom", custom_width=180, custom_height=60, orientation="landscape",
                margin=3, diameter=3, spacing=0.3, palette_mode="custom",
                custom_palette=["#1d2b36", "#f3ead3"])
    for dither in (False, True):
        mosaic("gradient-dither" if dither else "gradient-plain", SRC / "gradient.png",
               dithering=dither, **grad)

    a5 = {g: len(build_grid(Config(diameter=5, spacing=0.5, grid=g))[0]) for g in ("square", "hex")}
    cheek = (226, 176, 146)
    pens = {"Pink": (237, 143, 182), "Orange": (242, 134, 49), "Cream": (245, 241, 223),
            "Brown": (135, 89, 61), "Tan": (205, 160, 120)}
    pairs = [((255, 255, 0), (255, 255, 60)), ((20, 20, 120), (20, 60, 120))]
    facts = {
        "a5": a5,
        "cheek": "#%02x%02x%02x" % cheek,
        "pens": [{"name": k, "hex": "#%02x%02x%02x" % v, "deltaE": delta_e(cheek, v)} for k, v in pens.items()],
        "pairs": [
            {"a": "#%02x%02x%02x" % a, "b": "#%02x%02x%02x" % b, "rgbA": a, "rgbB": b,
             "rgb": round(float(np.linalg.norm(np.subtract(a, b))), 1), "deltaE": delta_e(a, b)}
            for a, b in pairs
        ],
    }
    (OUT / "facts.json").write_text(json.dumps(facts, indent=1))
    print(json.dumps(facts))
    img = ROOT / "video" / "public" / "img"
    img.mkdir(exist_ok=True)
    shutil.copy(pearl, img / "pearl-earring.jpg")
    shutil.copy(ROOT / ".github" / "logo.svg", img / "logo.svg")


if __name__ == "__main__":
    main()
