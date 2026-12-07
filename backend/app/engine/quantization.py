import warnings

import cv2
import numpy as np
from sklearn.cluster import KMeans
from threadpoolctl import threadpool_limits

from app.engine.palette import hex_rgb, nearest, rgb_to_lab
from app.models.schemas import PENS


def extract_palette(pixels, config):
    if config.palette_mode != "auto":
        return np.array(
            [
                hex_rgb(x)
                for x in (
                    config.custom_palette
                    if config.palette_mode == "custom"
                    else PENS[: int(config.palette_mode)]
                )
            ],
            dtype=np.uint8,
        )
    rng = np.random.default_rng(42)
    sample = pixels[rng.choice(len(pixels), min(10000, len(pixels)), replace=False)]
    unique = np.unique(sample, axis=0)
    k = min(config.colours, len(unique))
    with warnings.catch_warnings(), threadpool_limits(limits=2):
        warnings.simplefilter("ignore")
        centers = (
            KMeans(n_clusters=k, random_state=42, n_init=3)
            .fit(rgb_to_lab(sample))
            .cluster_centers_
        )
    rgb = cv2.cvtColor(
        centers.astype(np.float32).reshape(1, -1, 3), cv2.COLOR_LAB2RGB
    ).reshape(-1, 3)
    rgb = np.clip(np.round(rgb * 255), 0, 255).astype(np.uint8)
    # Stable order from dark to light makes numbered legends easy to scan.
    return rgb[np.argsort(centers[:, 0])]


def assign_colours(rgb, palette, circles, dithering=False):
    lab = rgb_to_lab(rgb)
    pal = rgb_to_lab(palette)
    if not dithering:
        return nearest(lab, pal)
    # Error diffusion follows actual grid neighbours, including staggered rows.
    lookup = {(c["row"], c["col"]): i for i, c in enumerate(circles)}
    output = np.empty(len(circles), dtype=int)
    for i, c in enumerate(circles):
        idx = int(np.argmin(np.sum((pal - lab[i]) ** 2, axis=1)))
        output[i] = idx
        error = lab[i] - pal[idx]
        for dr, dc, weight in [
            (0, 1, 7 / 16),
            (1, -1, 3 / 16),
            (1, 0, 5 / 16),
            (1, 1, 1 / 16),
        ]:
            j = lookup.get((c["row"] + dr, c["col"] + dc))
            if j is not None:
                lab[j] += error * weight
    return output
