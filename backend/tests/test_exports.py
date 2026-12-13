import copy
import xml.etree.ElementTree as ET
from io import BytesIO

import pymupdf as fitz
import pytest
from app.branding import BRAND
from app.exporters.pdf import MM, artwork_pdf, book_pdf, calibration_pdf, reference_pdf
from app.exporters.png import artwork_png
from app.exporters.svg import artwork_svg
from PIL import Image
from pypdf import PdfReader


@pytest.mark.parametrize("mode", ["template", "completed"])
def test_pdf_exact_sizes(project, mode):
    reader = PdfReader(BytesIO(artwork_pdf(project, mode)))
    assert len(reader.pages) == (2 if mode == "template" else 1)
    for page in reader.pages:
        assert float(page.mediabox.width) == pytest.approx(148 * MM, abs=0.001)
        assert float(page.mediabox.height) == pytest.approx(210 * MM, abs=0.001)


def test_template_white_circles_and_grey_codes(project):
    with fitz.open(stream=artwork_pdf(project), filetype="pdf") as doc:
        paths = doc[0].get_drawings()
        whites = [p for p in paths if p["fill"] == (1, 1, 1)]
        assert len(whites) == 900
        assert all(p["rect"].width == pytest.approx(5 * MM, abs=0.002) for p in whites)
        spans = [
            s
            for b in doc[0].get_text("dict")["blocks"]
            if "lines" in b
            for line in b["lines"]
            for s in line["spans"]
            if s["text"] != BRAND
        ]
        assert len(spans) == 900
        assert all(s["size"] == pytest.approx(5) for s in spans)
        assert all(s["color"] == 0x919191 for s in spans)
        assert all(0 <= s["bbox"][0] < s["bbox"][2] < 148 * MM for s in spans)


def test_completed_and_template_share_positions(project):
    def circle_boxes(mode):
        with fitz.open(stream=artwork_pdf(project, mode), filetype="pdf") as doc:
            return [
                tuple(round(v, 3) for v in p["rect"])
                for p in doc[0].get_drawings()
                if p["fill"] and abs(p["rect"].width - 5 * MM) < 0.01
            ]

    assert circle_boxes("template") == circle_boxes("completed")


def test_svg_geometry_matches(project):
    root = ET.fromstring(artwork_svg(project))
    assert root.attrib["width"] == "148mm" and root.attrib["height"] == "210mm"
    ns = {"s": "http://www.w3.org/2000/svg"}
    circles = [c for c in root.findall(".//s:circle", ns) if c.get("id")]
    # Circle codes only; the footer credit is a separate, identified text element.
    texts = [
        t for t in root.findall(".//s:text", ns) if t.get("id") != "dotcraft-credit"
    ]
    assert len(circles) == len(texts) == 900
    assert root.find(".//s:text[@id='dotcraft-credit']", ns).text == BRAND
    for circle, dot, text in zip(circles, project["mosaic"]["circles"], texts):
        assert float(circle.get("r")) == 2.5
        assert float(circle.get("cx")) == dot["x"]
        assert circle.get("fill") == "#ffffff"
        assert text.text == project["mosaic"]["palette"][dot["colour"]]["code"]


def test_png_dpi(project):
    for dpi in (300, 600):
        im = Image.open(BytesIO(artwork_png(project, dpi)))
        assert abs(im.width - 148 / 25.4 * dpi) < 1
        assert abs(im.height - 210 / 25.4 * dpi) < 1
        assert im.info["dpi"][0] == pytest.approx(dpi, abs=0.1)


def test_calibration_and_legend(project):
    assert len(PdfReader(BytesIO(reference_pdf(project))).pages) == 1
    reader = PdfReader(BytesIO(calibration_pdf()))
    assert "50 mm" in reader.pages[0].extract_text()
    with fitz.open(stream=calibration_pdf(), filetype="pdf") as doc:
        assert any(abs(p["rect"].width - 50 * MM) < 0.01 for p in doc[0].get_drawings())


def test_book_order_and_answers(project):
    first = copy.deepcopy(project)
    second = copy.deepcopy(project)
    first["name"] = "First lighthouse"
    second["name"] = "Second lighthouse"
    book = {"name": "Two adventures", "branding": "My Studio", "answers": True}
    reader = PdfReader(BytesIO(book_pdf(book, [second, first])))
    assert len(reader.pages) == 8
    assert "Two adventures" in reader.pages[0].extract_text()
    assert "Second lighthouse" in reader.pages[3].extract_text()
    assert "First lighthouse" in reader.pages[5].extract_text()
    assert all(
        float(p.mediabox.width) == pytest.approx(148 * MM, abs=0.001)
        for p in reader.pages
    )
    assert (
        len(PdfReader(BytesIO(book_pdf(book | {"answers": False}, [first]))).pages) == 4
    )


def test_inline_legend_export(sample_dir):
    from app.engine.mosaic import generate
    from app.models.schemas import Config

    cfg = Config(
        legend="below",
        background="#ffffff",
        paper="A4",
        orientation="landscape",
        codes="letters",
    )
    m, _, _ = generate(sample_dir / "butterfly.png", cfg)
    p = {"name": "Butterfly", "config": cfg.model_dump(), "mosaic": m}
    doc = PdfReader(BytesIO(artwork_pdf(p)))
    assert len(doc.pages) == 1
    assert float(doc.pages[0].mediabox.width) == pytest.approx(297 * MM, abs=0.001)
    assert "Your colour key" in doc.pages[0].extract_text()


def test_custom_page_reference_text_stays_on_page(sample_dir):
    from app.engine.mosaic import generate
    from app.models.schemas import Config

    cfg = Config(paper="custom", custom_width=80, custom_height=100, colours=24)
    m, _, _ = generate(sample_dir / "lighthouse.png", cfg)
    project = {
        "name": "A long custom artwork title with many words for a small page",
        "config": cfg.model_dump(),
        "mosaic": m,
    }
    with fitz.open(stream=reference_pdf(project), filetype="pdf") as doc:
        for block in doc[0].get_text("dict")["blocks"]:
            if "lines" not in block:
                continue
            for line in block["lines"]:
                for span in line["spans"]:
                    x0, y0, x1, y1 = span["bbox"]
                    assert 0 <= x0 < x1 <= 80 * MM + 0.1
                    assert 0 <= y0 < y1 <= 100 * MM + 0.1


def test_two_mm_pdf_circle_and_code_dimensions(sample_dir):
    from app.engine.mosaic import generate
    from app.models.schemas import Config

    cfg = Config(spacing=0.2)
    m, _, _ = generate(sample_dir / "lighthouse.png", cfg)
    p = {"name": "Two millimetre detail", "config": cfg.model_dump(), "mosaic": m}
    with fitz.open(stream=artwork_pdf(p), filetype="pdf") as doc:
        white = [d for d in doc[0].get_drawings() if d["fill"] == (1, 1, 1)]
        assert len(white) == 5642
        assert all(d["rect"].width == pytest.approx(2 * MM, abs=0.002) for d in white)
        spans = [
            s
            for b in doc[0].get_text("dict")["blocks"]
            if "lines" in b
            for line in b["lines"]
            for s in line["spans"]
            if s["text"] != BRAND
        ]
        assert len(spans) == 5642
        assert all(s["size"] == pytest.approx(3) for s in spans)


def test_pdf_pages_carry_small_footer_brand(project):
    for data in (
        artwork_pdf(project),
        artwork_pdf(project, "completed"),
        reference_pdf(project),
        calibration_pdf(),
    ):
        with fitz.open(stream=data, filetype="pdf") as doc:
            for page in doc:
                hits = page.search_for(BRAND)
                assert hits, "brand missing"
                # Inside the bottom margin, below every artwork circle.
                assert all(r.y0 >= page.rect.height - 5 * MM for r in hits)
                assert all(r.x1 <= page.rect.width for r in hits)
    book = {"name": "Branded", "branding": "My Studio", "answers": True}
    with fitz.open(stream=book_pdf(book, [project]), filetype="pdf") as doc:
        assert doc.metadata["creator"] == BRAND and doc.metadata["producer"] == BRAND
        for page in doc:
            # The imprint sits beside the DotCraft credit, never instead of it.
            assert page.search_for(BRAND), "brand missing"
            assert page.search_for("My Studio")


def test_footer_brand_never_touches_circles(sample_dir):
    from app.engine.mosaic import generate
    from app.models.schemas import Config

    cfg = Config(margin=2, diameter=3, spacing=0.2, colours=6)
    m, _, _ = generate(sample_dir / "lighthouse.png", cfg)
    p = {"name": "Tight", "config": cfg.model_dump(), "mosaic": m}
    with fitz.open(stream=artwork_pdf(p), filetype="pdf") as doc:
        page = doc[0]
        (brand,) = page.search_for(BRAND)
        lowest = max(d["y"] for d in m["circles"]) + cfg.diameter / 2
        assert brand.y0 >= lowest * MM - 0.01
        assert brand.y1 <= page.rect.height


def test_images_and_data_exports_carry_the_credit(project):
    from io import BytesIO

    from app.exporters.png import artwork_png
    from app.exporters.svg import artwork_svg
    from PIL import Image

    for mode in ("completed", "template"):
        svg = artwork_svg(project, mode).decode()
        assert svg.count(BRAND) == 2  # visible footer text and <desc>
        im = Image.open(BytesIO(artwork_png(project, 300, mode)))
        assert im.info["Software"] == BRAND
        # The footer is drawn: the bottom margin holds grey credit pixels.
        w, h = im.size
        margin = int(project["config"]["margin"] / 25.4 * 300)
        strip = im.crop((w // 2, h - margin, w, h)).getcolors(1_000_000)
        assert any(c != (0, 0, 0) and c != (255, 255, 255) for _, c in strip)
