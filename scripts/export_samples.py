"""Creates actual deliverables and comparison variants without changing saved projects."""

import csv
import json
from pathlib import Path

from app.engine.mosaic import generate
from app.exporters.pdf import artwork_pdf, book_pdf, calibration_pdf, reference_pdf
from app.exporters.png import artwork_png
from app.exporters.svg import artwork_svg
from app.models.schemas import Config, Costs
from app.services.samples import SAMPLES, make_samples

ROOT = Path(__file__).resolve().parents[1]
folder = ROOT / "exports"
folder.mkdir(exist_ok=True)
make_samples(ROOT / "samples")
projects = []
for name in ["lighthouse", "mountains", "elephant", "butterfly", "peacock"]:
    cfg = Config(diameter=5, colours=8, code_size=5)
    m, _, _ = generate(ROOT / "samples" / f"{name}.png", cfg)
    projects.append(
        {
            "id": f"sample-{name}",
            "name": SAMPLES[name],
            "image_id": name,
            "config": cfg.model_dump(),
            "mosaic": m,
            "progress": [],
            "costs": Costs().model_dump(),
        }
    )
p = projects[0]
for name, data in {
    "lighthouse-black-template.pdf": artwork_pdf(p),
    "lighthouse-completed.pdf": artwork_pdf(p, "completed"),
    "lighthouse-colour-key.pdf": reference_pdf(p),
    "lighthouse-template.svg": artwork_svg(p),
    "lighthouse-completed.svg": artwork_svg(p, "completed"),
    "lighthouse-preview-300dpi.png": artwork_png(p, 300, "completed"),
    "lighthouse-template-600dpi.png": artwork_png(p, 600, "template"),
    "print-calibration.pdf": calibration_pdf(),
    "five-adventures-colouring-book.pdf": book_pdf(
        {
            "name": "Small dots. Big adventures.",
            "branding": "DotCraft original collection",
            "answers": True,
        },
        projects,
    ),
}.items():
    (folder / name).write_bytes(data)
    print(f"{name}: {len(data):,} bytes")
white = {**p, "config": {**p["config"], "background": "#ffffff"}}
(folder / "lighthouse-white-template.pdf").write_bytes(artwork_pdf(white))
(folder / "lighthouse-white-template.svg").write_bytes(artwork_svg(white))
(folder / "lighthouse-project.json").write_text(json.dumps(p, indent=2))
with (folder / "lighthouse-palette.csv").open("w") as f:
    writer = csv.writer(f)
    writer.writerow(["Code", "Colour", "HEX", "R", "G", "B", "Circles"])
    for c in p["mosaic"]["palette"]:
        writer.writerow([c["code"], c["name"], c["hex"], *c["rgb"], c["count"]])
(folder / "sample-manifest.json").write_text(
    json.dumps(
        {
            "page_mm": [148, 210],
            "diameter_mm": 5,
            "spacing_mm": 0.5,
            "margin_mm": 5,
            "grid": [m["columns"], m["rows"]],
            "total_circles": p["mosaic"]["total"],
            "palette": p["mosaic"]["palette"],
            "book_order": [x["name"] for x in projects],
            "book_pages": 17,
            "print_scale": "100% / Actual size",
        },
        indent=2,
    )
)
print(
    f"\nCompleted: {p['mosaic']['total']} circles, {len(p['mosaic']['palette'])} colours. All output in {folder}"
)
