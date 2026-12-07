import cv2
import numpy as np

NAMES = {
    "Red": "#df3434",
    "Orange": "#f28631",
    "Yellow": "#f4d14a",
    "Green": "#34965a",
    "Cyan": "#23b8cc",
    "Blue": "#237eb5",
    "Navy": "#192851",
    "Purple": "#8e54af",
    "Mint": "#a1e2db",
    "Teal": "#237a9a",
    "Pink": "#ed8fb6",
    "Brown": "#87593d",
    "Grey": "#92959d",
    "White": "#f5f1df",
    "Black": "#191c24",
}


def rgb_to_lab(rgb):
    a = np.asarray(rgb, dtype=np.float32) / 255
    return cv2.cvtColor(a.reshape(1, -1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3)


def hex_rgb(value):
    return [int(value[i : i + 2], 16) for i in (1, 3, 5)]


def colour_name(rgb):
    names = list(NAMES)
    idx = np.argmin(
        np.sum(
            (rgb_to_lab([rgb]) - rgb_to_lab([hex_rgb(c) for c in NAMES.values()])) ** 2,
            axis=1,
        )
    )
    return names[int(idx)]


def nearest(lab, palette):
    result = []
    for block in np.array_split(lab, max(1, len(lab) // 20000 + 1)):
        result.append(
            np.argmin(
                np.sum((block[:, None, :] - palette[None, :, :]) ** 2, axis=2), axis=1
            )
        )
    return np.concatenate(result)
