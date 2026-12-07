import numpy as np
import pytest
from app.engine.grid import build_grid
from app.engine.mosaic import generate, validate_image
from app.engine.palette import nearest, rgb_to_lab
from app.engine.quantization import extract_palette
from app.models.schemas import Config
from PIL import Image
from pydantic import ValidationError
from scipy.spatial import KDTree


@pytest.mark.parametrize("paper", ["A3", "A4", "A5", "custom"])
@pytest.mark.parametrize("grid", ["square", "hex"])
@pytest.mark.parametrize("orientation", ["portrait", "landscape"])
def test_grid_physical_bounds_and_spacing(paper, grid, orientation):
    cfg = Config(paper=paper, grid=grid, orientation=orientation)
    dots, rows, cols = build_grid(cfg)
    w, h = cfg.size
    r = cfg.diameter / 2
    xy = np.array([[d["x"], d["y"]] for d in dots])
    assert np.all(xy[:, 0] >= cfg.margin + r - 1e-5)
    assert np.all(xy[:, 1] >= cfg.margin + r - 1e-5)
    assert np.all(xy[:, 0] <= w - cfg.margin - r + 1e-5)
    assert np.all(xy[:, 1] <= h - cfg.margin - r + 1e-5)
    distance, _ = KDTree(xy).query(xy, k=2)
    assert distance[:, 1].min() >= cfg.diameter + cfg.spacing - 1e-5
    assert rows > 0 and cols > 0


def test_default_actual_count():
    dots, rows, cols = build_grid(Config(diameter=5, colours=8, code_size=5))
    assert (cols, rows, len(dots)) == (25, 36, 900)
    assert dots[0]["x"] == 8 and dots[-1]["x"] == 140
    assert dots[0]["y"] == 8.75 and dots[-1]["y"] == 201.25


def test_inline_legend_reserved():
    cfg = Config(legend="below", colours=24)
    dots, _, _ = build_grid(cfg)
    assert (
        max(d["y"] + cfg.diameter / 2 for d in dots)
        <= cfg.size[1] - cfg.margin - cfg.legend_height + 1e-6
    )


@pytest.mark.parametrize(
    "override",
    [
        {"diameter": 1.9},
        {"spacing": -1},
        {"colours": 25},
        {"margin": 49, "paper": "custom", "custom_width": 60, "custom_height": 60},
        {"diameter": 3, "code_size": 10},
        {"custom_palette": ["invalid", "#000000"]},
        {"custom_palette": ["#ffffff", "#FFFFFF"]},
    ],
)
def test_invalid_settings(override):
    with pytest.raises(ValidationError):
        Config(**override)


def test_palette_assignments_and_counts(project):
    m = project["mosaic"]
    assert len(m["palette"]) == 8
    assert sum(c["count"] for c in m["palette"]) == len(m["circles"]) == 900
    for p in m["palette"]:
        assert p["count"] == sum(d["colour"] == p["index"] for d in m["circles"])
    assert all(0 <= d["colour"] < 8 for d in m["circles"])
    assert len({p["code"] for p in m["palette"]}) == 8


def test_fixed_palette_uses_only_physical_colours(sample_dir):
    cfg = Config(
        palette_mode="custom",
        custom_palette=["#000000", "#ffffff", "#ff0000"],
        codes="letters",
    )
    m, _, q = generate(sample_dir / "lighthouse.png", cfg)
    assert [p["hex"] for p in m["palette"]] == cfg.custom_palette
    assert [p["code"] for p in m["palette"]] == ["A", "B", "C"]
    assert set(map(tuple, np.asarray(q).reshape(-1, 3))) <= {
        (0, 0, 0),
        (255, 255, 255),
        (255, 0, 0),
    }


def test_perceptual_matching():
    palette = rgb_to_lab([[255, 0, 0], [0, 255, 0], [0, 0, 255]])
    assert nearest(
        rgb_to_lab([[240, 10, 10], [10, 220, 20], [10, 5, 230]]), palette
    ).tolist() == [0, 1, 2]


def test_quantization_deterministic(sample_dir):
    cfg = Config(colours=4)
    pixels = np.asarray(Image.open(sample_dir / "lighthouse.png")).reshape(-1, 3)
    assert np.array_equal(extract_palette(pixels, cfg), extract_palette(pixels, cfg))
    assert len(extract_palette(np.zeros((100, 3), dtype=np.uint8), cfg)) == 1


def test_transparency(tmp_path):
    path = tmp_path / "alpha.png"
    im = Image.new("RGBA", (148, 210), (255, 0, 0, 0))
    im.paste((255, 0, 0, 255), (0, 0, 74, 210))
    im.save(path)
    m, _, _ = generate(path, Config())
    assert 1500 < m["total"] < 3000
    assert all(d["x"] < 80 for d in m["circles"])
    m2, _, _ = generate(path, Config(exclude_transparent=False))
    assert m2["total"] == 4400
    Image.new("RGBA", (40, 40)).save(path)
    with pytest.raises(ValueError, match="transparent"):
        generate(path, Config())


def test_dithering_valid(sample_dir):
    m, _, _ = generate(
        sample_dir / "mountains.png",
        Config(dithering=True, palette_mode="6", grid="hex"),
    )
    assert sum(p["count"] for p in m["palette"]) == m["total"]
    assert all(0 <= d["colour"] < 6 for d in m["circles"])


def test_invalid_image(tmp_path):
    path = tmp_path / "bad.png"
    path.write_text("not an image")
    with pytest.raises(ValueError, match="Invalid"):
        validate_image(path)


def test_large_image_and_rotation(tmp_path):
    path = tmp_path / "large.jpg"
    Image.new("RGB", (5000, 3000), "red").save(path)
    m, im, _ = generate(path, Config(rotation=90))
    assert max(im.size) <= 1000 and m["total"] == 4400


def test_all_samples(sample_dir):
    from app.services.samples import SAMPLES

    assert len(SAMPLES) == 10
    for name in SAMPLES:
        m, _, _ = generate(sample_dir / f"{name}.png", Config())
        assert m["total"] == 4400


def test_two_mm_default_and_photo_density():
    default = Config()
    assert default.diameter == 2 and default.code_size == 3 and default.colours == 24
    dots, rows, cols = build_grid(default)
    assert (cols, rows, len(dots)) == (55, 80, 4400)
    dense, rows, cols = build_grid(Config(spacing=0.2))
    assert (cols, rows, len(dense)) == (62, 91, 5642)
    xy = np.array([[d["x"], d["y"]] for d in dense])
    distances, _ = KDTree(xy).query(xy, k=2)
    assert distances[:, 1].min() >= 2.2 - 1e-5


def test_whole_image_fit_preserves_both_edges(tmp_path):
    path = tmp_path / "wide.png"
    im = Image.new("RGB", (600, 200), "white")
    im.paste("red", (0, 0, 100, 200))
    im.paste("blue", (500, 0, 600, 200))
    im.save(path)
    m, _, _ = generate(
        path,
        Config(
            fit="contain",
            palette_mode="custom",
            custom_palette=["#ff0000", "#ffffff", "#0000ff"],
        ),
    )
    assert all(p["count"] > 0 for p in m["palette"])
    assert m["total"] < 4400


def test_area_sampling_filters_pixel_noise(tmp_path):
    path = tmp_path / "noise.png"
    pixels = np.zeros((200, 138, 3), dtype=np.uint8)
    pixels[:, ::2] = 255
    Image.fromarray(pixels).save(path)
    cfg = Config(
        palette_mode="custom", custom_palette=["#000000", "#808080", "#ffffff"]
    )
    smooth, _, _ = generate(path, cfg)
    assert smooth["palette"][1]["count"] > smooth["total"] * 0.95
