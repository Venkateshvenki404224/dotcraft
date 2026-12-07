# Local REST API

Interactive documentation: http://127.0.0.1:8765/docs. Machine-readable schema: `/openapi.json`.

All JSON configuration dimensions are millimetres, except `code_size` (points). Configuration errors return HTTP 422 and an explanatory `detail`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Local server status |
| GET | `/api/samples` | Original sample names and image URLs |
| POST | `/api/images` | Multipart `file` upload; returns image ID |
| GET | `/api/images/{id}` | Local source image |
| POST | `/api/generate` | Create project from `image_id`, `name`, `config` |
| POST | `/api/palette` | Extract palette with the same generation settings |
| GET | `/api/projects` | Project summaries |
| GET | `/api/projects/{id}` | Complete persisted project and canonical mosaic |
| PUT | `/api/projects/{id}` | Regenerate artwork; reset colouring progress |
| PATCH | `/api/projects/{id}` | Rename via `{ "name": "..." }` |
| POST | `/api/projects/{id}/duplicate` | Independent artwork copy |
| DELETE | `/api/projects/{id}` | Delete project, unless referenced by a book |
| PUT | `/api/projects/{id}/progress` | Store `{ "filled": [circle IDs], "revision": "project revision" }`; stale revisions return 409 |
| GET | `/api/projects/{id}/preview/{mode}` | original / quantized PNG, completed / template SVG |
| GET | `/api/projects/{id}/export/{format}` | Download export; `dpi=300` or `600`, `mode=template` or `completed` |
| GET | `/api/projects/{id}/history` | Recorded project exports |
| POST | `/api/costs` | Calculate costs from editable assumptions |
| PUT | `/api/projects/{id}/costs` | Save assumptions and return calculation |
| GET | `/api/calibration.pdf` | Exact 50 mm ruler and sample circles |
| GET / POST | `/api/books` | List or create books |
| GET / PUT / DELETE | `/api/books/{id}` | Read, edit or delete book |
| POST | `/api/books/{id}/duplicate` | Copy a book configuration |
| GET | `/api/books/{id}/export.pdf` | Complete book in saved artwork order |
| GET | `/api/books/{id}/export.json` | Book configuration and cost assumptions |

Export format names: `template.pdf`, `completed.pdf`, `legend.pdf`, `artwork.svg`, `preview.png`, `palette.csv`, `project.json`.

The book payload contains `name`, `branding`, ordered `project_ids`, `answers`, and `costs`. Repeated project IDs are permitted for repeat activities. Up to 200 artwork entries are supported. An activity with a separate legend contributes two pages; answers add one page per artwork. Cover and instructions contribute two pages.

API and browser access are intended for one local user. This is not an authenticated multi-user hosting service.
