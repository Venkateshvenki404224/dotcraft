# DotCraft implementation progress

## Current brief
The revised brief is authoritative: printable colour-by-number activities with white circles and light-grey codes. No sticker sheets or cutting paths.

## Completed
- Inspected the empty Mac workspace and tools: Python 3.14.7, Node 26.7.0, npm 11.19.0, uv 0.13.6.
- Initialized Git and isolated Python 3.12.16 environment in `.venv`; installed local frontend dependencies.
- Implemented Pydantic validation, physical square/hex grids, orientation correction, crop/rotate/adjustments, deterministic CIELAB K-means and fixed pen palettes, optional diffusion and transparency exclusion.
- Created ten original sample images in Pillow; lighthouse is the startup demo.
- Added canonical mosaic data, per-colour counts, all four preview modes, exact PDF/SVG output, 300/600 DPI PNG, palette CSV, JSON and calibration sheet.
- Built React/TypeScript editor with Tailwind, Lucide, light/dark themes, settings, colour key and geometry statistics.
- Added spatially indexed Canvas interaction, drag colouring, correct-colour validation, stroke undo/redo, zoom/pan, reveal and persistent progress.
- Added SQLite project CRUD, thumbnail library, book CRUD/reordering/branding/answer pages, cost assumptions and export history.
- Added INR production estimates and black/white-background comparison.
- Added local Swagger UI assets so API documentation also works offline.
- Launched development frontend at 127.0.0.1:5173 and API at 127.0.0.1:8765; port 8000 was already occupied by an unrelated service.
- Generated actual sample deliverables under `exports/`, including a 17-page, five-artwork colouring book.
- Backend suite: 50 tests passed. Tests caught and fixed a shifted-row A3 hex-grid margin overflow.
- Browser tests: 3 complete workflows passed, covering previews, wrong/correct colour placement, undo/redo, persisted progress, settings, theme, PDF download, book reordering/export, cost save, image upload and mobile layout.
- First visual inspection confirmed the editor layout and printable white circles/light-grey codes. Poppler installed for independent PDF rendering.

## Final verification completed
- `make test`: 50 backend tests passed; strict TypeScript compilation and optimized Vite production build passed.
- `make test-e2e`: 3 browser tests passed, including locally hosted Swagger UI with all external requests blocked.
- `ruff check`: passed after formatting and import cleanup.
- Poppler-rendered and visually inspected every page of the final 17-page book, both background templates, colour key and calibration sheet. No clipping or overlapping artwork circles observed.
- Final lighthouse palette counts: Navy 433, Brown 95, Teal 40, Red 25, Cyan 186, Yellow 53, Mint 14, White 54; total 900.
- Added atomic SQLite field updates and generation revision checks so delayed progress writes cannot replace regenerated mosaics.
- Refreshed the default saved lighthouse to match the sample exports. No implementation tasks remain pending for this prototype.
- Development servers are left running at the URLs above.

## Technical decisions
- Millimetres are canonical; PDF uses 72/25.4 points/mm, PNG uses DPI/25.4 pixels/mm.
- The default A5 grid is 25 × 36 = 900 circles, computed from available dimensions.
- Hex rows use sqrt(3)/2 vertical pitch and half-pitch horizontal staggering; shifted rows have one fewer circle to preserve centred margins.
- Code sizes are bounded by circle diameter. Circle outlines sit inside the nominal physical boundary.
- All exports read the persisted mosaic; white-background comparison preserves identical colour assignments.
- Perceptual matching uses CIELAB Delta E 76, not a device-specific printing profile.
- The engine is independent of FastAPI and React. Runtime PNG output uses Pillow; PyMuPDF is restricted to development inspection tests.
- Books reference projects and reject mixed paper sizes. Artwork deletion is blocked while a saved book references it.
- No external fonts, AI services, paid APIs or runtime cloud calls.

## Known limits
- No free-angle rotation, manual pixel editing or ICC colour management.
- Physical printer scaling, marker bleed and real pen matching need the user's physical calibration; software verifies vector geometry and raster dimensions.
- JSON exports do not embed source images or support import in this version. Back up storage and samples together.
- PDF cover/title fonts target Latin text. Stock prices and tax treatment are editable assumptions, not verified commercial advice.
- Browser progress has immediate localStorage persistence plus debounced SQLite persistence. Undo history is session-only; filled circles persist.
- Original uploaded files are retained when projects are deleted, so shared image references remain safe.

## Photo detail update — 7 December 2026
- User requested 2 mm circles and better facial detail. Lowered the minimum and new-project default to 2 mm; new automatic palettes default to 24 colours and codes to 3 pt.
- Added automatic code-size reduction when changing diameter, a Photo detail preset (2 mm / 0.2 mm gap / 24 colours), explicit diameter-versus-gap help, and whole-image fitting.
- Added physical-footprint image sampling with transparency-aware normalization to reduce single-pixel aliasing; point sampling remains selectable.
- Created a separate upright, face-focused version of the current test upload: `2 mm - Face detail`, containing 5,642 circles. Preserved the prior project and source. Preview saved to `exports/photo-detail-2mm.png`.
- 54 backend tests and production build passed, including 2 mm PDF circle dimensions, code size, tight-grid spacing, whole-image fitting and sampling tests.

## Release preparation — 7 December 2026
- Verified the interrupted 2 mm work: 54 backend tests, production build and 4 Playwright workflows (including the new 2 mm preset test) passed.
- Added a small footer credit to every generated PDF page ("Made with DotCraft", or the book's branding text inside a book), placed in the bottom margin below the last circle row. Two new tests check presence and placement at the 2 mm minimum margin; 56 backend tests pass.
- Relicensed under AGPL-3.0. README rewritten with screenshots in `.github/screenshots/` and a showcase of public-domain paintings (not shipped with the app).

## Production UI rebuild — 13 December 2026
- Rebuilt the studio frontend on shadcn/ui (Radix primitives, Nova preset, Geist bundled locally) with React Router. One shared layout (`src/app/app-layout.tsx`, sidebar + page header) wraps every page; Library, Studio and Books are separate routes with their own addresses (`/library`, `/studio/<id>`, `/books/<id>`), loaded per route.
- Replaced the 1,050-line `App.tsx` and 1,550 lines of hand-written CSS with feature folders (`features/studio`, `library`, `books`, `costs`) and theme tokens tinted to the brand green, in light and dark (`data-theme`, follows the system by default).
- Browser `confirm()`/`prompt()` replaced with AlertDialog and Dialog; toasts use Sonner; the book builder and library are pages instead of pop-ups; the studio's side panels become sheets below 1024 / 1280 px.
- Fixes found while rebuilding: clearing a number field no longer writes `NaN` into the settings; the preset menu only shows a preset when every field it sets matches; opening an artwork no longer re-saves unchanged progress; toasts no longer cover the canvas toolbar; unused palette entries are hidden from the colour key.
- FastAPI now serves `index.html` for any non-API path so client routes survive a reload; a backend test covers this, including path traversal.
- Audited with Hallmark's `sloplint` (nutlope/hallmark): from 50 FAIL / 121 REFLEX / 6 WARN to 1 FAIL / 0 / 0. The remaining check is the Hallmark stamp, which applies only to pages Hallmark itself generates.
- Verification: 57 backend tests, strict TypeScript, production build and 5 Playwright workflows (including a no-internet-requests check for the studio) pass. README screenshots regenerated from an isolated instance with public-domain paintings and built-in samples.

## My pens — 13 December 2026
- User asked how to buy matching pens, then for a "My pens" feature and for built-in purchase suggestions.
- Pen sets are saved in SQLite (`pens` table, `/api/pens` CRUD). Pen n is always code n; pen names flow into the colour key, reference page and book instructions. One set can be the default for new artworks, with its own minimum circle size (5 mm default for bold sketch-pen tips).
- A4 swatch sheet PDF (`/api/pens/<id>/swatch-sheet.pdf`, or blank with `?count=`). The editor reads colours from a photo of the coloured sheet in the browser: average of a small area, with optional correction that scales channels so the photographed paper becomes white. The photo is never uploaded.
- Studio palette menu lists saved sets, warns when the set changed since the artwork was made or when circles are smaller than the pens can fill.
- Five suggested sets (DOMS Aqua 24, Camel 24, Faber-Castell Connector, Faber-Castell Triangular pencils, DOMS pencils) with store links. Makers do not publish ink colours, so sets started from a suggestion are marked "approximate colours" until read from a photo.
- Verification: 64 backend tests, 55 Vitest unit tests, strict TypeScript, production build and 6 Playwright workflows (new: suggestion → photo reading with paper correction → save → default set numbers a new artwork) pass.
