import copy

import pymupdf as fitz
import pytest
from app.exporters.pdf import book_pdf, reference_pdf, swatch_sheet_pdf
from app.main import app
from app.models.schemas import Config
from fastapi.testclient import TestClient
from pydantic import ValidationError

CAMEL = {
    "name": "Camel 24",
    "pens": [
        {"hex": "#E53935", "name": "Cherry red"},
        {"hex": "#35a853", "name": ""},
        {"hex": "#168bd2", "name": "Sky"},
    ],
    "circle": 5,
}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def text(pdf):
    with fitz.open(stream=pdf, filetype="pdf") as doc:
        return "\n".join(page.get_text() for page in doc)


def test_pen_set_crud_and_single_default(client):
    first = client.post("/api/pens", json=CAMEL | {"default": True})
    assert first.status_code == 201
    first = first.json()
    assert first["pens"][0]["hex"] == "#e53935" and first["measured"] is False
    second = client.post(
        "/api/pens", json=CAMEL | {"name": "DOMS Aqua 24", "default": True}
    ).json()
    sets = client.get("/api/pens").json()
    # Saving a new default clears the old one, and the default lists first.
    assert [s["default"] for s in sets if s["id"] in (first["id"], second["id"])] == [
        True,
        False,
    ]
    assert sets[0]["id"] == second["id"]
    renamed = client.put(
        f"/api/pens/{first['id']}", json=CAMEL | {"name": "Camel", "measured": True}
    ).json()
    assert renamed["id"] == first["id"] and renamed["measured"] is True
    for s in (first, second):
        assert client.delete(f"/api/pens/{s['id']}").status_code == 200
    assert client.get(f"/api/pens/{first['id']}").status_code == 404


def test_pen_set_validation(client):
    same = CAMEL | {"pens": [{"hex": "#ff0000"}, {"hex": "#FF0000"}]}
    res = client.post("/api/pens", json=same)
    assert res.status_code == 422 and "Pens 1 and 2" in res.text
    assert client.post("/api/pens", json=CAMEL | {"name": "  "}).status_code == 422
    assert (
        client.post(
            "/api/pens", json=CAMEL | {"pens": [{"hex": "red"}] * 2}
        ).status_code
        == 422
    )
    assert client.post("/api/pens", json=CAMEL | {"circle": 1}).status_code == 422


def test_starter_colours_and_swatch_sheets(client):
    starter = client.get("/api/pens/starter").json()
    assert len(starter) == 24 and all(p["name"] for p in starter)
    blank = client.get("/api/pens/swatch-sheet.pdf?count=6")
    assert blank.content.startswith(b"%PDF")
    assert client.get("/api/pens/swatch-sheet.pdf?count=30").status_code == 422
    s = client.post("/api/pens", json=CAMEL).json()
    sheet = text(client.get(f"/api/pens/{s['id']}/swatch-sheet.pdf").content)
    assert (
        "Camel 24" in sheet and "Cherry red" in sheet and "Built by DotCraft" in sheet
    )
    client.delete(f"/api/pens/{s['id']}")


def test_swatch_sheet_has_one_box_per_pen():
    with fitz.open(stream=swatch_sheet_pdf("Test", [""] * 24), filetype="pdf") as doc:
        page = doc[0]
        boxes = [d for d in page.get_drawings() if d["rect"].width > 100]
        assert len(boxes) == 24
        # Every box sits on the page, clear of the footer.
        assert all(b["rect"].y1 < page.rect.height - 50 for b in boxes)


def test_pen_names_reach_the_colour_key(client):
    p = client.post(
        "/api/generate",
        json={
            "config": {
                "diameter": 6,
                "code_size": 5,
                "palette_mode": "custom",
                "custom_palette": [x["hex"] for x in CAMEL["pens"]],
                "custom_names": [x["name"] for x in CAMEL["pens"]],
                "pen_set": "Camel 24",
                "pen_set_id": "abc",
            }
        },
    ).json()
    palette = p["mosaic"]["palette"]
    # Pen n is code n; an unnamed pen falls back to a colour description.
    assert [(c["code"], c["name"]) for c in palette] == [
        ("1", "Cherry red"),
        ("2", "Green"),
        ("3", "Sky"),
    ]
    assert "Code n is pen n in your Camel 24 set." in text(reference_pdf(p))
    other = copy.deepcopy(p) | {"id": "other"}
    assert "Use your Camel 24 pens." in text(book_pdf({"name": "B"}, [p, other]))
    other["config"]["pen_set"] = ""
    assert "Choose matching pens" in text(book_pdf({"name": "B"}, [p, other]))
    client.delete(f"/api/projects/{p['id']}")


def test_pen_set_details_only_apply_to_custom_palettes():
    cfg = Config(
        palette_mode="auto",
        custom_names=["a"] * 6,
        pen_set="Camel 24",
        pen_set_id="abc",
    )
    assert (cfg.custom_names, cfg.pen_set, cfg.pen_set_id) == ([], "", "")
    with pytest.raises(ValidationError, match="one name for each pen"):
        Config(palette_mode="custom", custom_names=["only one"])
