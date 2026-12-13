<div align="center" markdown="1">

<a href="https://github.com/Venkateshvenki404224/dotcraft">
    <img src=".github/logo.svg" height="96" alt="DotCraft logo">
</a>

<h1>DotCraft</h1>

**Turn any picture into a printable colour-by-number dot mosaic. Runs on your own computer.**

[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-365F48)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/python-3.12-3776AB)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688)](#under-the-hood)
[![UI: React + TypeScript](https://img.shields.io/badge/UI-React%20%2B%20TypeScript-95A96C)](#under-the-hood)
[![Offline](https://img.shields.io/badge/runs-offline-C0CA91)](#under-the-hood)

<div>
    <img width="1400" alt="DotCraft: Girl with a Pearl Earring as a 3 mm, 24-colour dot mosaic in the studio" src=".github/screenshots/studio.png">
</div>

[Key Features](#key-features) - [Video](#watch-the-maths-video) - [Showcase](#showcase) - [Install](#getting-started) - [Use the studio](#use-the-studio) - [Print](#print-examples) - [How the maths works](docs/HOW-THE-MATH-WORKS.md) - [Costs](#costs)

</div>

## DotCraft

DotCraft is a local studio for making colour-by-number activities out of circles. Upload a photo or pick a built-in sample, and DotCraft turns it into a grid of physically exact circles, each with a colour code. You get a printable colouring sheet of **white numbered circles** that people fill in with pens, markers or pencils, a full-colour answer page, a colour key, and whole colouring books with a cover and instructions.

It is for hobbyists, teachers, activity-book makers and small print shops who want print-ready pages without a design tool or a cloud service. Everything runs on your computer: the FastAPI engine and the React studio both bind to `127.0.0.1`, uploads never leave the machine, and there are no AI services, paid APIs or external fonts.

### Watch the maths video

A 3-minute narrated cartoon that explains, for a curious 10-year-old, how DotCraft uses counting, triangles, colour distances, averages and "sharing mistakes" to turn a painting into a page you can colour. Every picture and number in it comes from the real DotCraft engine.

https://github.com/user-attachments/assets/4c6b19be-e3ed-4440-8cf0-68a158886043

Prefer reading? The same ideas, with pictures and worked examples, are in [How the maths works](docs/HOW-THE-MATH-WORKS.md). The video is made with [Remotion](https://www.remotion.dev/); its source is in [video/](video/).

### Showcase

These are famous public-domain paintings turned into A4 dot mosaics by DotCraft: 3 mm circles, a 0.3 mm gap and 24 colours extracted from each picture (5,220 circles a page).

<div>
    <img width="1400" alt="Girl with a Pearl Earring, Mona Lisa, Sunflowers and The Kiss as dot mosaics" src=".github/screenshots/showcase-portraits.jpg">
</div>
<div>
    <img width="1400" alt="The Starry Night and The Great Wave as dot mosaics" src=".github/screenshots/showcase-landscapes.jpg">
</div>

<details>
<summary>Before and after</summary>

<div>
    <img width="900" alt="Vermeer's original next to the DotCraft mosaic" src=".github/screenshots/before-after.jpg">
</div>

</details>

### Motivation

Dot-art and colour-by-number books are fun to colour and fiddly to make. Getting circles that print at exactly the right size, codes that stay legible, a palette that real pens can match, and a colour key that agrees with the page usually means hours in a vector editor. Online generators upload your photos, stamp their watermark on the result, and rarely give you a print-accurate PDF.

DotCraft does the geometry and the colour work for you, measured in millimetres from the start, and keeps every file on your own machine.

### Key Features

-   **Picture to mosaic in seconds:** upload a PNG, JPEG or WebP, or pick one of ten built-in samples. Crop, rotate, adjust brightness, contrast and saturation, then choose a square or hexagonal grid and a circle size from 2 mm (photo detail) to 15 mm (beginner).
-   **Colours that make sense:** automatic palettes of up to 24 colours extracted in CIELAB, generic 6, 12 and 24 pen sets, or your own HEX palette. Optional error diffusion and smooth photo sampling keep faces and fine detail recognisable.
-   **Numbered for the pens you own:** save your pen sets in **My pens**, and code 5 on every sheet is pen 5 in your box. Print a swatch sheet, colour it, and click each box on a photo to read the real ink colours; the photo never leaves the browser. Pick a default set for new artworks, with a circle size its tips can fill. Not sure what to buy? DotCraft suggests a few sketch-pen and colour-pencil sets with store links.
-   **Four views of every artwork:** Original, Simplified, Dot artwork and the Colouring sheet, all drawn from the same saved circle geometry, so what you see is what prints.
-   **Colour it in on screen:** pick a colour and click or drag over its circles. Wrong placements are ignored, undo and redo work per stroke, and progress survives reloads.
-   **Print-exact exports:** vector PDFs where every circle is exactly the size you chose, SVG, 300 and 600 DPI PNG, palette CSV, project JSON and a printer calibration sheet. Every PDF page, PNG and SVG carries a small "Built by DotCraft" credit in its bottom margin, and PDFs, PNGs and JSON exports name DotCraft in their metadata. In a book, your imprint sits beside the credit.
-   **Colouring books:** build a book from saved artworks with a cover, instructions, a colour key for each page and optional answer pages. Set your own title and imprint, reorder pages, and estimate production cost, GST and profit.
-   **Private by default:** an artwork library saved in SQLite on your computer, light and dark themes that follow your system, and a layout that works on a phone.

    <details>
    <summary>Screenshots</summary>

    <div>
        <img width="1400" alt="The colouring sheet: white numbered circles ready to print" src=".github/screenshots/studio-colouring-sheet.png">
    </div>
    <div>
        <img width="1400" alt="Colour it in: fill circles by colour and watch the picture appear" src=".github/screenshots/studio-colour-it-in.png">
    </div>
    <div>
        <img width="1400" alt="The artwork library" src=".github/screenshots/library.png">
    </div>
    <div>
        <img width="1400" alt="Books: cover, instructions and four artworks in page order" src=".github/screenshots/books.png">
    </div>
    <div>
        <img width="1400" alt="My pens: saved pen sets numbered 1 to 24, and suggested sketch-pen and colour-pencil sets with store links" src=".github/screenshots/pens.png">
    </div>
    <div>
        <img width="1400" alt="Reading real ink colours by clicking each box on a photo of the coloured swatch sheet" src=".github/screenshots/pens-editor.png">
    </div>
    <div>
        <img width="1400" alt="Export options: PDF, SVG, PNG, CSV, JSON and calibration" src=".github/screenshots/studio-export.png">
    </div>
    <div>
        <img width="1400" alt="The studio in the dark theme, showing the original image" src=".github/screenshots/studio-dark.png">
    </div>
    <div>
        <img width="390" alt="The studio on a phone" src=".github/screenshots/studio-phone.png">
    </div>

    </details>

The paintings in these screenshots are public-domain works (see [Credits](#credits)). They are not shipped with the app; the ten built-in samples are drawn in code.

### Under the Hood

-   **Engine:** Python 3.12 with Pillow, OpenCV, NumPy and scikit-learn (deterministic K-means in CIELAB). It is independent of the web layer, so you can call it from a script (see [Repository](#repository)).
-   **API:** FastAPI on `127.0.0.1:8765`, with Swagger docs whose assets are served locally, so they work offline too.
-   **Exports:** ReportLab for vector PDF, hand-written SVG, and Pillow for PNG with DPI metadata. Millimetres are canonical; PDF uses `points = mm × 72 / 25.4`.
-   **Studio:** React, TypeScript, Vite and Tailwind, with [shadcn/ui](https://ui.shadcn.com/) components on Radix primitives, React Router for pages, Lucide icons, the Geist typeface bundled locally, and a spatially indexed Canvas for colouring.
-   **Storage:** SQLite plus local image files in `storage/` (gitignored).
-   **Tests:** 56 backend tests (geometry, colour, PDF dimensions, books, costs, persistence, API) and 4 Playwright end-to-end workflows.

### Compatibility

| DotCraft | Python | Node | OS tested |
| :-- | :-- | :-- | :-- |
| `main` | 3.12 (installed by `uv`) | 26 | macOS on Apple Silicon |

## Getting Started

```sh
make setup   # first time; requires uv, Node.js and npm
make dev
```

Open **http://127.0.0.1:5173**. The original lighthouse demo is created automatically. API documentation is available at **http://127.0.0.1:8765/docs**; Swagger assets are served locally too.

Tested on Apple Silicon with isolated Python 3.12.16 and Node 26.7.0. `uv` installs Python 3.12 if needed. Both servers bind to `127.0.0.1`, not the network. Port 8765 avoids another service already using port 8000 on the development machine. Stop both servers with Ctrl-C.

```sh
make test      # backend tests + TypeScript and production build
make build     # build frontend only
make start     # production frontend and API at http://127.0.0.1:8765
make samples   # regenerate actual printable examples in exports/
```

For browser tests, start `make dev` in another terminal, then:

```sh
cd frontend && npx playwright install chromium && cd ..  # one-time browser download
make test-e2e
```

For a runtime-only Python installation, use `backend/requirements.txt`. `make setup` installs the tested Python lockfile, including development dependencies used to inspect and test PDFs. Node dependencies are pinned by `frontend/package-lock.json`; Python resolved versions are in `backend/requirements-lock.txt`.

## Use the studio

1. In the **Library**, click **New artwork** and pick one of the ten samples, or drop in a PNG, JPEG or WebP (up to 40 MB / 50 megapixels).
2. Set paper, orientation, diameter, spacing, margins and background. The current default is A5 portrait, 2 mm circles, 0.5 mm spacing, 5 mm margins, 24 extracted colours and a black background. Choose **Photo detail** for a tighter 0.2 mm gap. The original printable sample files retain the earlier 5 mm / eight-colour configuration.
3. Choose automatic colours, one of your saved pen sets, a generic 6/12/24-colour pen set, or your own HEX palette. Generic colours are approximate digital references, not manufacturer colour specifications. To save the pens you own, open **My pens**: start from a suggested set or a blank one, download the swatch sheet, colour each numbered box with its pen, photograph the sheet in daylight, then click blank paper (to correct for the light) and each box in turn. Pen names appear in the colour key, and a set marked **Use for new artworks** sets the colours and circle size of every new artwork.
4. Adjust the image crop, position, 90° rotation, brightness, contrast or saturation. Click **Apply changes** to regenerate and save. This resets digital colouring progress.
5. Switch among Original, Simplified, Dot artwork and Colouring sheet. The image previews show the adjusted crop; the dot views and all exports share the same persisted circle geometry and palette assignments.
6. Use **Colour it in** to select a colour and click or drag over matching circles. Incorrect placements are ignored. Undo/redo works per stroke (Cmd/Ctrl-Z and Shift-Cmd/Ctrl-Z). Progress survives reloads in browser storage and SQLite. Pan with the hand tool; zoom with the canvas toolbar.
7. Click **Export** to download the colouring sheet, answer page, colour key, SVG, PNG, CSV or JSON. The colouring sheet PDF includes a separate colour-key page unless you place the legend below the artwork.
8. Open **Books** to add and reorder saved artwork, set a title and imprint, include answer pages, save the book, estimate production costs and export its PDF. Books reference saved artwork, so regenerating a project updates future book exports. All pages in a book must share the same physical paper size and orientation.

The Library supports opening, renaming, duplicating and deleting artwork, and every page has its own address, so `/library`, `/studio/<id>`, `/books/<id>` and `/pens/<id>` can be bookmarked. Artworks keep their own copy of a pen set's colours, so editing or deleting a set never changes an artwork until you choose **Use the latest colours** in the studio. Saved books can be duplicated, downloaded as JSON and deleted from **Books**. An artwork used by a saved book cannot be deleted until it is removed from that book.

## Print examples

`exports/` contains real files generated by `make samples`:

- `lighthouse-black-template.pdf` and `lighthouse-white-template.pdf` — activity page plus colour key, identical circle assignments.
- `lighthouse-completed.pdf` and `lighthouse-colour-key.pdf`.
- `lighthouse-template.svg`, `lighthouse-white-template.svg`, `lighthouse-completed.svg`.
- `lighthouse-preview-300dpi.png` and `lighthouse-template-600dpi.png`.
- `lighthouse-palette.csv`, `lighthouse-project.json`, `sample-manifest.json`.
- Every generated PDF page, PNG and SVG carries a small "Built by DotCraft" credit in its bottom margin, below the last row of circles and clear of the artwork and the page number. Inside a book, the **Imprint** you set is printed at the left of the same line; it never replaces the credit.
- `print-calibration.pdf` — a 50 mm ruler and 3, 4, 5, 6, 8, 10 and 15 mm circles.
- `five-adventures-colouring-book.pdf` — cover, instructions, five activities, five separate colour keys and five answers (17 pages).

**Print at Actual size / 100%. Turn off Fit to page.** Measure the calibration sheet on your printer first. Raster exports include DPI metadata; import them at their recorded physical size. Vector PDF is preferred for production. Black backgrounds extend to the page edge, so a printer without borderless output may leave an unprinted edge; circle geometry stays within the configured margins. Use an appropriate paper stock and test marker bleed-through before producing a batch.

## Geometry and colour

New to the maths? [How the maths works](docs/HOW-THE-MATH-WORKS.md) explains every formula below in plain words, with pictures and worked examples.


The original 5 mm example count is calculated, not hardcoded:

```
printable width  = 148 - 2 × 5 = 138 mm
printable height = 210 - 2 × 5 = 200 mm
pitch           = 5 + 0.5 = 5.5 mm
columns         = floor((138 - 5) / 5.5) + 1 = 25
rows            = floor((200 - 5) / 5.5) + 1 = 36
circles         = 25 × 36 = 900
```

At 2 mm, the same A5 page has **55 × 80 = 4,400 circles** with a 0.5 mm gap, or **62 × 91 = 5,642 circles** with a 0.2 mm gap. Smaller dots preserve finer features but are harder to colour; their codes use 3–3.5 pt type. A limited-colour mosaic cannot reproduce every detail or exact colour of a photograph. Use an upright, close crop of the face and the automatic 24-colour palette. **Image adjustments → Show whole image** preserves the entire image with padding; **Fill page** crops it to the printable area. Smooth photo sampling averages each dot’s footprint to reduce missed features and pixel noise. Single-pixel sampling remains available.

The original 5 mm centred circle coordinates range from x=8 to 140 mm and y=8.75 to 201.25 mm. Outlines are drawn inward so the outer circle diameter remains exactly 5 mm. PDF uses `points = mm × 72 / 25.4`; PNG uses `pixels = mm × DPI / 25.4` (rounded up to a whole-pixel page).

Hex grids use vertical pitch `pitch × sqrt(3)/2`, staggered rows shifted by half a pitch, and one fewer circle in shifted rows. A single-column grid uses full vertical pitch to avoid overlaps. A below-artwork colour key reserves physical height **before** generating the grid. Transparent areas can remove circles, so the actual count always comes from the resulting geometry.

Automatic palettes use deterministic K-means in CIELAB, sampled from up to 10,000 image pixels. Fixed palettes use nearest CIELAB distance (Delta E 76). Optional error diffusion operates on the grid. RGB swatches remain approximations of real pens and printer output; this is not an ICC soft-proofing system.

Difficulty presets set diameter and automatic palette size: Photo detail 2 mm / 24 colours / 0.2 mm gap, Beginner 10 mm / 6 colours, Intermediate 6 mm / 8, Advanced 4 mm / 12, Expert 3 mm / 20. The detail score is a heuristic `circles × (0.8 + palette size / 16)`, not a validated age recommendation or colouring-time estimate.

## Costs

All INR rates are editable planning assumptions, **not supplier quotes**. The calculator includes paper, white-background and black-background print rates, colour pages, cover printing, binding, packaging, optional pens, labour, shipping, wastage, GST, selling price and quantity. It compares both backgrounds.

```
sheets = activity pages + colour pages + instruction pages + 1 cover
unit cost = ((paper + printing + binding + packaging + pens + labour)
             × (1 + wastage %) + shipping) × (1 + GST %)
total = unit cost × quantity
revenue = selling price × quantity
gross profit = revenue - total
margin = gross profit / revenue × 100
break-even selling price = unit cost
```

Printing is single-sided. GST is modelled as a production cost; input-tax credits, sales-tax liabilities and automatic quantity discounts are outside this estimate. Book cost assumptions are saved with each book. Artwork-level estimates are saved with the project.

## Repository

```
backend/app/models/       Pydantic request and configuration validation
backend/app/engine/       Image preparation, CIELAB palettes, grids and mosaics
backend/app/exporters/    Vector PDF/SVG and high-resolution Pillow PNG
backend/app/services/     Original samples and cost calculations
backend/app/database/     SQLite persistence and export history
backend/app/main.py       REST endpoints, local docs and production frontend host
backend/tests/           Geometry, colour, PDF, book, costs, persistence and API tests
frontend/src/            React studio: app/ (layout, routes), features/ (studio, library, books, costs), components/ui (shadcn)
frontend/tests/          Playwright end-to-end tests
samples/                 Ten original, programmatically generated images
storage/                 Local database, uploads and image previews (gitignored)
exports/                 Generated print deliverables (gitignored)
scripts/                 Startup, example-export and maths-figure commands
docs/                    API notes and the illustrated maths guide
```

The processing engine works without the frontend or FastAPI. Example:

```python
from pathlib import Path
from app.models.schemas import Config
from app.engine.mosaic import generate

mosaic, original, quantized = generate(Path("samples/lighthouse.png"), Config())
print(mosaic["total"], mosaic["palette"])
```

Run engine scripts with `PYTHONPATH=backend .venv/bin/python script.py`.

## Persistence, backups and limits

Back up `storage/` and `samples/` together while the server is stopped. SQLite stores configs, canonical mosaic data, palette counts, progress, costs, book ordering and export history. Original uploads and image previews live alongside it. Project JSON is a data export; it contains the image reference, not an embedded original, and this version has no JSON import UI. Unreferenced original uploads are retained to avoid removing a source used by another project.

Uploads are downsampled to 2,400 pixels before processing; the working preview is at most 1,000 pixels on its longest edge. Uploads are limited to 40 MB and 50 megapixels. Configurations are capped at 30,000 estimated circles; raster export is capped at 80 megapixels. Vector exports remain the best option for large custom pages. Automatic palettes may contain fewer colours when the image has fewer distinct colours, and fixed palettes may contain unused colours (shown with a zero count).

The application supports 90° rotation and aspect-ratio crop controls, not free-angle rotation or a brush-based crop mask. Template font sizing is validated geometrically, but light-grey code readability still depends on the physical print. PDF text uses built-in Helvetica; titles and imprint text should use Latin characters. Reference and cover typography scales down on unusually small custom pages; inspect a proof at actual size. Fonts and templates can be extended independently of the engine.

The source code and built-in artwork are licensed under the GNU AGPL v3 (see [License](#license)). Third-party libraries retain their own licences. PyMuPDF is used only by development PDF-inspection tests; runtime PNG generation uses Pillow and ReportLab's bundled Bitstream Vera font.

## Credits

The showcase and screenshot paintings are public-domain works, downloaded from [Wikimedia Commons](https://commons.wikimedia.org/):

- Johannes Vermeer, *Girl with a Pearl Earring* (c. 1665), Mauritshuis, The Hague.
- Leonardo da Vinci, *Mona Lisa* (c. 1503–1519), Musée du Louvre, Paris.
- Vincent van Gogh, *Sunflowers* (1888), National Gallery, London.
- Gustav Klimt, *The Kiss* (1907–1908), Österreichische Galerie Belvedere, Vienna.
- Vincent van Gogh, *The Starry Night* (1889), Museum of Modern Art, New York.
- Katsushika Hokusai, *The Great Wave off Kanagawa* (c. 1831).

## License

[GNU Affero General Public License v3.0](LICENSE). If you run a modified DotCraft as a network service, you must offer its source code to the people who use it.

**What you make is yours.** Pages, books and other files you make with DotCraft are yours to use, print and sell, including the built-in instructions text and the "Built by DotCraft" footer. The AGPL covers DotCraft's code, not what you make with it. The pictures you put in must be your own or free to use.
