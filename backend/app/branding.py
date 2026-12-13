"""DotCraft's credit line.

Every file DotCraft generates carries it: PDF pages, PNG and SVG images, JSON
exports and file metadata. It is fixed, not a setting; a book's imprint is
printed beside it, never instead of it.
"""

from reportlab.pdfbase.pdfmetrics import stringWidth

BRAND = "Built by DotCraft"
BRAND_SIZE = 4.5  # pt; fits inside the 2 mm minimum page margin
MM = 72 / 25.4


def brand_colour(background="#ffffff"):
    return "#8c8c8c" if background == "#000000" else "#9a9a9a"


def footer(width, margin, text=BRAND):
    """Size (pt), baseline (mm up from the page bottom) and right edge (mm) for
    a footer line in the bottom margin, clear of every circle.

    Shared by the PDF, PNG and SVG exporters so the credit sits in the same
    place whatever the format.
    """
    size = min(BRAND_SIZE, (width / 3) * MM / max(stringWidth(text, "Helvetica", 1), 1))
    # Baseline centred in the margin; text never rises above the margin line.
    baseline = max(0.6, margin / 2 - size / MM * 0.36)
    right = width - max(margin, 3)
    return size, baseline, right
