"""Local-only API and production frontend host. Run via `make dev`."""

import csv
import io
import json
import os
import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from app.branding import BRAND
from app.database.store import RevisionConflict, Store
from app.engine.mosaic import generate, validate_image
from app.engine.palette import colour_name, hex_rgb
from app.exporters.pdf import (
    artwork_pdf,
    book_pdf,
    calibration_pdf,
    reference_pdf,
    swatch_sheet_pdf,
)
from app.exporters.png import artwork_png
from app.exporters.svg import artwork_svg
from app.models.schemas import (
    PENS,
    Book,
    Costs,
    GenerateRequest,
    PenSet,
    Progress,
    Rename,
)
from app.services.costs import calculate
from app.services.samples import SAMPLES, make_samples

ROOT = Path(__file__).resolve().parents[2]
STORAGE = Path(os.environ.get("DOTCRAFT_STORAGE", ROOT / "storage"))
SAMPLE_DIR = ROOT / "samples"
STORAGE.mkdir(parents=True, exist_ok=True)
(STORAGE / "images").mkdir(exist_ok=True)
(STORAGE / "previews").mkdir(exist_ok=True)
store = Store(STORAGE / "dotcraft.sqlite3")


def image_path(id):
    if id in SAMPLES:
        return SAMPLE_DIR / f"{id}.png"
    if len(id) != 32 or any(c not in "0123456789abcdef" for c in id):
        raise HTTPException(404, "Image not found.")
    path = STORAGE / "images" / id
    if not path.exists():
        raise HTTPException(404, "Image not found.")
    return path


def get_project(id):
    try:
        return store.get(id)
    except KeyError:
        raise HTTPException(404, "Project not found.")


def save_generated(req, id=None):
    data, original, quantized = generate(image_path(req.image_id), req.config)
    previous = get_project(id) if id else {}
    project = store.save(
        {
            "id": id,
            "name": req.name,
            "image_id": req.image_id,
            "config": req.config.model_dump(),
            "mosaic": data,
            "progress": [],
            "revision": uuid4().hex,
            "costs": previous.get("costs", Costs().model_dump()),
        }
    )
    for label, im in [("original", original), ("quantized", quantized)]:
        im.save(STORAGE / "previews" / f"{project['id']}-{label}.png")
    return project


@asynccontextmanager
async def lifespan(app):
    make_samples(SAMPLE_DIR)
    if not store.list():
        save_generated(GenerateRequest())
    yield


app = FastAPI(
    title="DotCraft local colouring studio",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    description="All geometry in millimetres. No external services. Images stay on this computer.",
)

DOCS_ASSETS = ROOT / "frontend/node_modules/swagger-ui-dist"
if DOCS_ASSETS.exists():
    app.mount(
        "/api/docs-assets", StaticFiles(directory=DOCS_ASSETS), name="docs-assets"
    )


@app.get("/docs", include_in_schema=False)
def docs():
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title="DotCraft API",
        swagger_js_url="/api/docs-assets/swagger-ui-bundle.js",
        swagger_css_url="/api/docs-assets/swagger-ui.css",
        swagger_favicon_url="/api/docs-assets/favicon-32x32.png",
        swagger_ui_parameters={"validatorUrl": None},
    )


@app.exception_handler(ValueError)
async def invalid(request, exc):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.get("/api/health")
def health():
    return {"status": "ok", "offline": True}


@app.get("/api/samples")
def samples():
    return [{"id": k, "name": v, "url": f"/api/images/{k}"} for k, v in SAMPLES.items()]


@app.get("/api/images/{id}")
def image(id: str):
    return FileResponse(
        image_path(id), media_type="image/png" if id in SAMPLES else None
    )


@app.post("/api/images", status_code=201)
def upload(file: UploadFile = File(...)):
    id = uuid4().hex
    path = STORAGE / "images" / id
    size = 0
    try:
        with path.open("wb") as dest:
            while block := file.file.read(1024 * 1024):
                size += len(block)
                if size > 40 * 1024 * 1024:
                    raise HTTPException(
                        413, "Image exceeds 40 MB. Resize it before uploading."
                    )
                dest.write(block)
        validate_image(path)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return {"id": id, "url": f"/api/images/{id}"}


@app.post("/api/generate", status_code=201)
def generate_artwork(req: GenerateRequest):
    return save_generated(req)


@app.post("/api/palette")
def extract(req: GenerateRequest):
    mosaic, _, _ = generate(image_path(req.image_id), req.config)
    return mosaic["palette"]


@app.get("/api/projects")
def projects():
    return [
        {k: p[k] for k in ["id", "name", "updated", "image_id"]}
        | {
            "total": p["mosaic"]["total"],
            "colours": len(p["mosaic"]["palette"]),
            "config": p["config"],
        }
        for p in store.list()
    ]


@app.get("/api/projects/{id}")
def project(id: str):
    return get_project(id)


@app.put("/api/projects/{id}")
def regenerate(id: str, req: GenerateRequest):
    get_project(id)
    return save_generated(req, id)


@app.patch("/api/projects/{id}")
def rename(id: str, req: Rename):
    get_project(id)
    return store.patch(id, {"name": req.name})


@app.post("/api/projects/{id}/duplicate", status_code=201)
def duplicate(id: str):
    p = get_project(id)
    new = store.save(p | {"id": None, "name": p["name"] + " copy", "progress": []})
    for mode in ("original", "quantized"):
        source = STORAGE / "previews" / f"{id}-{mode}.png"
        if source.exists():
            shutil.copyfile(source, STORAGE / "previews" / f"{new['id']}-{mode}.png")
    return new


@app.delete("/api/projects/{id}")
def delete(id: str):
    get_project(id)
    if any(id in b["project_ids"] for b in store.list("books")):
        raise HTTPException(
            409, "Remove this artwork from saved books before deleting it."
        )
    store.delete(id)
    for path in (STORAGE / "previews").glob(f"{id}-*.png"):
        path.unlink()
    return {"deleted": True}


@app.put("/api/projects/{id}/progress")
def progress(id: str, req: Progress):
    p = get_project(id)
    valid = {d["id"] for d in p["mosaic"]["circles"]}
    if not set(req.filled) <= valid:
        raise HTTPException(422, "Progress contains unknown circles.")
    try:
        return store.patch(id, {"progress": sorted(set(req.filled))}, req.revision)
    except RevisionConflict as exc:
        raise HTTPException(409, str(exc)) from exc


@app.get("/api/projects/{id}/preview/{mode}")
def preview(id: str, mode: str):
    p = get_project(id)
    if mode in ("original", "quantized"):
        return FileResponse(
            STORAGE / "previews" / f"{id}-{mode}.png",
            media_type="image/png",
            headers={"Cache-Control": "no-cache"},
        )
    if mode not in ("template", "completed"):
        raise HTTPException(404, "Unknown preview mode.")
    return Response(artwork_svg(p, mode), media_type="image/svg+xml")


@app.post("/api/costs")
def cost(req: Costs):
    return calculate(req)


@app.put("/api/projects/{id}/costs")
def save_cost(id: str, req: Costs):
    get_project(id)
    store.patch(id, {"costs": req.model_dump()})
    return calculate(req)


@app.get("/api/projects/{id}/history")
def history(id: str):
    get_project(id)
    return store.history(id)


@app.get("/api/calibration.pdf")
def calibration():
    return Response(
        calibration_pdf(),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="calibration.pdf"'},
    )


@app.get("/api/projects/{id}/export/{format}")
def export(id: str, format: str, dpi: int = Query(300), mode: str = "template"):
    p = get_project(id)
    if dpi not in (300, 600):
        raise HTTPException(422, "DPI must be 300 or 600.")
    if mode not in ("template", "completed"):
        raise HTTPException(422, "Mode must be template or completed.")
    if format in ("template.pdf", "completed.pdf"):
        data = artwork_pdf(p, "template" if format == "template.pdf" else "completed")
        mime = "application/pdf"
    elif format == "legend.pdf":
        data = reference_pdf(p)
        mime = "application/pdf"
    elif format == "artwork.svg":
        data = artwork_svg(p, mode)
        mime = "image/svg+xml"
    elif format == "preview.png":
        data = artwork_png(p, dpi, mode)
        mime = "image/png"
    elif format == "project.json":
        data = json.dumps({"generator": BRAND} | p, indent=2).encode()
        mime = "application/json"
    elif format == "palette.csv":
        f = io.StringIO()
        writer = csv.writer(f)
        writer.writerow(["Code", "Name", "HEX", "R", "G", "B", "Circles"])
        for colour in p["mosaic"]["palette"]:
            writer.writerow(
                [
                    colour["code"],
                    colour["name"],
                    colour["hex"],
                    *colour["rgb"],
                    colour["count"],
                ]
            )
        data = f.getvalue().encode()
        mime = "text/csv"
    else:
        raise HTTPException(404, "Unknown export format.")
    store.record_export(id, format)
    return Response(
        data,
        media_type=mime,
        headers={"Content-Disposition": f'attachment; filename="{format}"'},
    )


def resolve_book(book):
    projects = [get_project(id) for id in book["project_ids"]]
    sizes = {(p["mosaic"]["width"], p["mosaic"]["height"]) for p in projects}
    if len(sizes) > 1:
        raise HTTPException(
            422, "All artworks in a book must use the same paper size and orientation."
        )
    return projects


@app.get("/api/books")
def books():
    return store.list("books")


@app.post("/api/books", status_code=201)
def create_book(req: Book):
    resolve_book(req.model_dump())
    return store.save(req.model_dump(), "books")


@app.get("/api/books/{id}")
def get_book(id: str):
    try:
        return store.get(id, "books")
    except KeyError:
        raise HTTPException(404, "Book not found.")


@app.put("/api/books/{id}")
def update_book(id: str, req: Book):
    get_book(id)
    resolve_book(req.model_dump())
    return store.save(req.model_dump() | {"id": id}, "books")


@app.post("/api/books/{id}/duplicate", status_code=201)
def duplicate_book(id: str):
    b = get_book(id)
    return store.save(b | {"id": None, "name": b["name"] + " copy"}, "books")


@app.delete("/api/books/{id}")
def delete_book(id: str):
    get_book(id)
    store.delete(id, "books")
    return {"deleted": True}


@app.get("/api/books/{id}/export.pdf")
def export_book(id: str):
    b = get_book(id)
    data = book_pdf(b, resolve_book(b))
    store.record_export(id, "book.pdf")
    return Response(
        data,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="colouring-book.pdf"'},
    )


@app.get("/api/books/{id}/export.json")
def export_book_json(id: str):
    b = get_book(id)
    return Response(
        json.dumps({"generator": BRAND} | b, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="book.json"'},
    )


def get_pen_set(id):
    try:
        return store.get(id, "pens")
    except KeyError:
        raise HTTPException(404, "Pen set not found.")


def save_pen_set(req: PenSet, id=None):
    # Only one pen set can be the default for new artworks.
    if req.default:
        for other in store.list("pens"):
            if other["default"] and other["id"] != id:
                store.save(other | {"default": False}, "pens")
    return store.save(req.model_dump() | {"id": id}, "pens")


@app.get("/api/pens")
def pen_sets():
    """Saved pen sets: the default first, then the most recently changed."""
    return sorted(store.list("pens"), key=lambda s: not s["default"])


@app.get("/api/pens/starter")
def starter_pens():
    """DotCraft's generic 24 pen colours, a starting point for a new pen set."""
    return [{"hex": h, "name": colour_name(hex_rgb(h))} for h in PENS]


@app.get("/api/pens/swatch-sheet.pdf")
def blank_swatch_sheet(count: int = Query(24, ge=2, le=24)):
    return Response(
        swatch_sheet_pdf(f"{count} pens", [""] * count),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="swatch-sheet.pdf"'},
    )


@app.post("/api/pens", status_code=201)
def create_pen_set(req: PenSet):
    return save_pen_set(req)


@app.get("/api/pens/{id}")
def pen_set(id: str):
    return get_pen_set(id)


@app.put("/api/pens/{id}")
def update_pen_set(id: str, req: PenSet):
    get_pen_set(id)
    return save_pen_set(req, id)


@app.delete("/api/pens/{id}")
def delete_pen_set(id: str):
    """Artworks keep their own copy of the colours, so deleting a set is safe."""
    get_pen_set(id)
    store.delete(id, "pens")
    return {"deleted": True}


@app.get("/api/pens/{id}/swatch-sheet.pdf")
def swatch_sheet(id: str):
    s = get_pen_set(id)
    return Response(
        swatch_sheet_pdf(s["name"], [p["name"] for p in s["pens"]]),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="swatch-sheet.pdf"'},
    )


FRONTEND = ROOT / "frontend/dist"


@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    """Serve the built studio. Any other non-API path returns index.html so that
    client-side routes such as /library or /studio/<id> survive a page reload."""
    root = FRONTEND.resolve()
    if path == "api" or path.startswith("api/") or not (root / "index.html").is_file():
        raise HTTPException(404, "Not found.")
    file = (root / path).resolve()
    if path and file.is_file() and file.is_relative_to(root):
        return FileResponse(file)
    return FileResponse(root / "index.html", headers={"Cache-Control": "no-cache"})
