import warnings
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageOps, UnidentifiedImageError

from app.engine.grid import build_grid
from app.engine.palette import colour_name, nearest, rgb_to_lab
from app.engine.quantization import assign_colours, extract_palette

Image.MAX_IMAGE_PIXELS = 50_000_000


def validate_image(path):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(path) as im:
                if im.format not in ("PNG", "JPEG", "WEBP"):
                    raise ValueError("Upload a PNG, JPEG or WebP image.")
                im.verify()
    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as e:
        raise ValueError(
            "Invalid image or image exceeds the 50 megapixel limit."
        ) from e


def prepare_image(path, config):
    validate_image(path)
    with Image.open(path) as source:
        # JPEG decoder reduces oversized files before loading full pixels.
        source.draft("RGB", (2400, 2400))
        im = ImageOps.exif_transpose(source).convert("RGBA")
    im.thumbnail((2400, 2400))
    if config.rotation:
        im = im.rotate(-config.rotation, expand=True)
    w, h = config.size
    aw, ah = w - 2 * config.margin, h - 2 * config.margin - config.legend_height
    size = (
        max(1, round(1000 * aw / max(aw, ah))),
        max(1, round(1000 * ah / max(aw, ah))),
    )
    fit_method = ImageOps.fit if config.fit == "cover" else ImageOps.pad
    crop = fit_method(
        im,
        size,
        method=Image.Resampling.LANCZOS,
        centering=(config.crop_x, config.crop_y),
    )
    if config.crop_zoom > 1:
        cw, ch = crop.width / config.crop_zoom, crop.height / config.crop_zoom
        x = (crop.width - cw) * config.crop_x
        y = (crop.height - ch) * config.crop_y
        crop = crop.crop((x, y, x + cw, y + ch)).resize(size, Image.Resampling.LANCZOS)
    alpha = crop.getchannel("A")
    bg = Image.new("RGBA", crop.size, config.background)
    bg.alpha_composite(crop)
    rgb = bg.convert("RGB")
    for cls, value in [
        (ImageEnhance.Brightness, config.brightness),
        (ImageEnhance.Contrast, config.contrast),
        (ImageEnhance.Color, config.saturation),
    ]:
        rgb = cls(rgb).enhance(value)
    return rgb, alpha


def generate(path: Path, config):
    im, alpha = prepare_image(path, config)
    pixels = np.asarray(im)
    opaque = np.asarray(alpha) >= 128
    visible = pixels[opaque] if config.exclude_transparent else pixels.reshape(-1, 3)
    if not len(visible):
        raise ValueError(
            "This image is fully transparent. Disable transparent-region exclusion to continue."
        )
    palette = extract_palette(visible, config)
    circles, rows, cols = build_grid(config)
    w, h = config.size
    aw, ah = w - 2 * config.margin, h - 2 * config.margin - config.legend_height
    # Low-pass each dot's physical footprint before sampling. A point sample
    # can miss thin features or overrepresent one bright/noisy camera pixel.
    sampled_pixels = pixels
    if config.sampling == "area":
        sigma_x = max(0.1, config.diameter * im.width / aw / 4)
        sigma_y = max(0.1, config.diameter * im.height / ah / 4)
        weights = (
            opaque.astype(np.float32)
            if config.exclude_transparent
            else np.ones(opaque.shape, dtype=np.float32)
        )
        numerator = cv2.GaussianBlur(
            pixels.astype(np.float32) * weights[..., None],
            (0, 0),
            sigmaX=sigma_x,
            sigmaY=sigma_y,
        )
        denominator = cv2.GaussianBlur(weights, (0, 0), sigmaX=sigma_x, sigmaY=sigma_y)
        sampled_pixels = np.clip(
            numerator / np.maximum(denominator[..., None], 1e-6), 0, 255
        )
    kept = []
    samples = []
    for c in circles:
        x = int(np.clip((c["x"] - config.margin) / aw * im.width, 0, im.width - 1))
        y = int(np.clip((c["y"] - config.margin) / ah * im.height, 0, im.height - 1))
        if config.exclude_transparent and not opaque[y, x]:
            continue
        c["id"] = len(kept)
        kept.append(c)
        samples.append(sampled_pixels[y, x])
    if not kept:
        raise ValueError(
            "No visible circles remain at this size. Adjust the crop or transparency setting."
        )
    indices = assign_colours(np.array(samples), palette, kept, config.dithering)
    for c, index in zip(kept, indices):
        c["colour"] = int(index)
    counts = np.bincount(indices, minlength=len(palette))
    # A saved pen set names its own pens; otherwise describe the colour.
    names = config.custom_names if config.palette_mode == "custom" else []
    entries = [
        {
            "index": i,
            "code": str(i + 1) if config.codes == "numbers" else chr(65 + i),
            "hex": "#" + "".join(f"{int(channel):02x}" for channel in rgb),
            "rgb": [int(n) for n in rgb],
            "name": (names[i] if i < len(names) else "") or colour_name(rgb),
            "count": int(counts[i]),
        }
        for i, rgb in enumerate(palette)
    ]
    quant = palette[
        nearest(rgb_to_lab(pixels.reshape(-1, 3)), rgb_to_lab(palette))
    ].reshape(pixels.shape)
    if config.exclude_transparent:
        quant[~opaque] = np.array(
            [int(config.background[i : i + 2], 16) for i in (1, 3, 5)]
        )
    difficulty = (
        "Beginner"
        if config.diameter >= 10
        else "Intermediate"
        if config.diameter >= 6
        else "Advanced"
        if config.diameter >= 4
        else "Expert"
    )
    return (
        {
            "width": w,
            "height": h,
            "rows": rows,
            "columns": cols,
            "circles": kept,
            "palette": entries,
            "total": len(kept),
            "difficulty": difficulty,
            "complexity": round(len(kept) * (0.8 + len(palette) / 16)),
        },
        im,
        Image.fromarray(quant),
    )
