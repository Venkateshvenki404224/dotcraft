import os
import tempfile

import pytest
from app.engine.mosaic import generate
from app.models.schemas import Config
from app.services.samples import make_samples

# Keep API tests entirely separate from the user's saved projects.
os.environ["DOTCRAFT_STORAGE"] = tempfile.mkdtemp(prefix="dotcraft-test-")


@pytest.fixture(scope="session")
def sample_dir(tmp_path_factory):
    folder = tmp_path_factory.mktemp("samples")
    make_samples(folder)
    return folder


@pytest.fixture(scope="session")
def project(sample_dir):
    cfg = Config(diameter=5, colours=8, code_size=5)
    mosaic, _, _ = generate(sample_dir / "lighthouse.png", cfg)
    return {
        "id": "test-lighthouse",
        "name": "Lighthouse at night",
        "image_id": "lighthouse",
        "config": cfg.model_dump(),
        "mosaic": mosaic,
        "progress": [],
    }
