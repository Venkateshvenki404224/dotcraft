import pytest
from app.main import app
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_api_complete_workflow(client):
    assert client.get("/api/health").json()["offline"]
    assert len(client.get("/api/samples").json()) == 10
    p = client.get("/api/projects").json()[0]
    id = p["id"]
    original = client.get(f"/api/projects/{id}").json()
    assert original["mosaic"]["total"] == 4400
    assert (
        client.get(f"/api/projects/{id}/preview/original").headers["content-type"]
        == "image/png"
    )
    assert client.get(f"/api/projects/{id}/preview/completed").status_code == 200
    dup = client.post(f"/api/projects/{id}/duplicate").json()
    did = dup["id"]
    assert did != id
    assert (
        client.patch(f"/api/projects/{did}", json={"name": "Workflow test"}).json()[
            "name"
        ]
        == "Workflow test"
    )
    assert client.put(
        f"/api/projects/{did}/progress", json={"filled": [1, 2, 2]}
    ).json()["progress"] == [1, 2]
    assert (
        client.put(
            f"/api/projects/{did}/progress", json={"filled": [99999]}
        ).status_code
        == 422
    )
    for format in (
        "template.pdf",
        "completed.pdf",
        "legend.pdf",
        "artwork.svg",
        "palette.csv",
        "project.json",
    ):
        res = client.get(f"/api/projects/{did}/export/{format}")
        assert res.status_code == 200 and len(res.content) > 100
    assert len(client.get(f"/api/projects/{did}/history").json()) == 6
    b = client.post(
        "/api/books",
        json={"name": "My test book", "project_ids": [did, id], "answers": True},
    ).json()
    bid = b["id"]
    assert client.get(f"/api/books/{bid}/export.pdf").content.startswith(b"%PDF")
    assert client.delete(f"/api/projects/{did}").status_code == 409
    assert client.put(f"/api/books/{bid}", json={**b, "project_ids": [id, did]}).json()[
        "project_ids"
    ] == [id, did]
    copy = client.post(f"/api/books/{bid}/duplicate").json()
    assert copy["id"] != bid
    client.delete(f"/api/books/{copy['id']}")
    client.delete(f"/api/books/{bid}")
    assert client.delete(f"/api/projects/{did}").status_code == 200
    assert client.get(f"/api/projects/{did}").status_code == 404


def test_invalid_requests(client):
    assert (
        client.post("/api/generate", json={"image_id": "../../etc/passwd"}).status_code
        == 404
    )
    assert (
        client.post("/api/generate", json={"config": {"diameter": 1}}).status_code
        == 422
    )
    assert (
        client.post(
            "/api/images", files={"file": ("bad.png", b"not a png", "image/png")}
        ).status_code
        == 422
    )
    assert (
        client.post("/api/books", json={"name": "Empty", "project_ids": []}).status_code
        == 422
    )
    assert client.get("/api/calibration.pdf").content.startswith(b"%PDF")


def test_upload_generate_update(client, sample_dir):
    with (sample_dir / "flowers.png").open("rb") as f:
        r = client.post("/api/images", files={"file": ("flowers.png", f, "image/png")})
    assert r.status_code == 201
    p = client.post(
        "/api/generate",
        json={
            "image_id": r.json()["id"],
            "name": "Flowers upload",
            "config": {"background": "#ffffff", "palette_mode": "6"},
        },
    ).json()
    assert p["mosaic"]["total"] == 4400 and len(p["mosaic"]["palette"]) == 6
    updated = client.put(
        f"/api/projects/{p['id']}",
        json={
            "image_id": p["image_id"],
            "name": p["name"],
            "config": {**p["config"], "diameter": 10},
        },
    ).json()
    assert updated["mosaic"]["total"] < 900 and updated["progress"] == []
    client.delete(f"/api/projects/{p['id']}")


def test_frontend_routes_fall_back_to_index(client, tmp_path, monkeypatch):
    import app.main as main

    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<!doctype html><title>DotCraft</title>")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)")
    (tmp_path.parent / "secret.txt").write_text("outside")
    monkeypatch.setattr(main, "FRONTEND", tmp_path)

    for route in ("/", "/library", "/studio/abc123", "/books/xyz"):
        res = client.get(route)
        assert res.status_code == 200 and "DotCraft" in res.text
    assert client.get("/assets/app.js").text == "console.log(1)"
    # Paths outside the build folder are never served.
    assert "outside" not in client.get("/../secret.txt").text
    assert "outside" not in client.get("/%2e%2e/secret.txt").text
    # Unknown API paths still answer with a JSON 404, not the studio page.
    res = client.get("/api/does-not-exist")
    assert res.status_code == 404 and res.headers["content-type"].startswith(
        "application/json"
    )
