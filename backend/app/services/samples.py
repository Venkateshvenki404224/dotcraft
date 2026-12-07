"""Original vector-like artwork drawn locally with Pillow; no external assets."""

import math

from PIL import Image, ImageDraw

SAMPLES = {
    "lighthouse": "Lighthouse at night",
    "mountains": "Mountain sunset",
    "elephant": "Gentle elephant",
    "butterfly": "Garden butterfly",
    "peacock": "Royal peacock",
    "astronaut": "Space explorer",
    "mandala": "Geometric mandala",
    "flowers": "Wildflower garden",
    "ocean": "Ocean daydream",
    "geometry": "Colour geometry",
}


def make_samples(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for key in SAMPLES:
        path = folder / f"{key}.png"
        if path.exists():
            continue
        im = Image.new("RGB", (740, 1050), "#132348")
        d = ImageDraw.Draw(im)
        if key == "lighthouse":
            d.rectangle((0, 650, 740, 1050), fill="#28bed0")
            d.rectangle((0, 650, 740, 705), fill="#237a9a")
            d.ellipse((510, 100, 620, 210), fill="#fff5d4")
            for x, y in [
                (85, 110),
                (210, 210),
                (420, 80),
                (650, 320),
                (100, 380),
                (300, 100),
                (440, 360),
                (240, 420),
            ]:
                d.ellipse((x, y, x + 8, y + 8), fill="#fff5d4")
            d.polygon([(370, 320), (0, 440), (0, 200)], fill="#efc949")
            d.polygon(
                [(170, 815), (230, 700), (475, 710), (600, 820), (690, 900), (80, 900)],
                fill="#86583f",
            )
            d.polygon([(290, 740), (320, 340), (410, 340), (450, 740)], fill="#f7efd6")
            for y in (430, 570):
                d.polygon(
                    [
                        (310 - (y - 430) * 0.075, y),
                        (420 + (y - 430) * 0.1, y),
                        (428 + (y - 430) * 0.1, y + 65),
                        (305 - (y - 430) * 0.075, y + 65),
                    ],
                    fill="#e54d46",
                )
            d.rectangle((310, 285, 425, 350), fill="#f7efd6")
            d.rectangle((328, 300, 408, 335), fill="#efc949")
            d.polygon([(295, 285), (367, 225), (440, 285)], fill="#e54d46")
            d.rectangle((343, 665, 395, 740), fill="#132348")
            for y in (940, 985):
                for x in range(20, 740, 180):
                    d.rounded_rectangle((x, y, x + 100, y + 8), 4, fill="#a3e3dc")
        elif key in ("mountains", "ocean"):
            d.rectangle(
                (0, 0, 740, 1050), fill="#ee9a78" if key == "mountains" else "#c3e6e7"
            )
            d.ellipse((440, 140, 640, 340), fill="#ffe18b")
            d.polygon(
                [
                    (0, 650),
                    (180, 290),
                    (410, 620),
                    (560, 380),
                    (740, 610),
                    (740, 1050),
                    (0, 1050),
                ],
                fill="#685875",
            )
            d.polygon([(110, 430), (180, 290), (264, 428), (185, 400)], fill="#fff1dc")
            d.polygon(
                [(0, 790), (290, 490), (570, 820), (740, 650), (740, 1050), (0, 1050)],
                fill="#30475e",
            )
            d.rectangle((0, 850, 740, 1050), fill="#3caab6")
            for y in range(890, 1040, 60):
                d.rectangle((140, y, 580, y + 8), fill="#91dbd0")
        elif key == "elephant":
            d.rectangle((0, 0, 740, 1050), fill="#f4dca6")
            d.ellipse((-80, 850, 850, 1250), fill="#7fa977")
            d.ellipse((170, 330, 590, 810), fill="#7a91ac")
            d.ellipse((95, 400, 330, 680), fill="#99b1ca")
            d.ellipse((430, 400, 660, 680), fill="#99b1ca")
            d.rounded_rectangle((315, 590, 430, 940), 50, fill="#7a91ac")
            for x in (275, 460):
                d.ellipse((x, 520, x + 24, 550), fill="#263a52")
            d.polygon([(345, 200), (320, 320), (450, 320), (420, 220)], fill="#ed795d")
        elif key == "astronaut":
            d.ellipse((440, 70, 640, 270), fill="#e78d74")
            d.arc((360, 100, 710, 250), 0, 360, fill="#f4d59b", width=20)
            for x, y in [(100, 160), (180, 360), (630, 490), (90, 700), (620, 900)]:
                d.regular_polygon((x, y, 12), 5, fill="#f4d59b")
            d.rounded_rectangle((240, 460, 510, 820), 60, fill="#f5eadb")
            d.ellipse((210, 290, 540, 610), fill="#d3e4e5")
            d.ellipse((250, 335, 505, 545), fill="#4c8ba5")
            d.arc((270, 350, 480, 510), 190, 280, fill="#91d4dc", width=18)
            for x in (240, 415):
                d.rounded_rectangle((x, 760, x + 95, 970), 30, fill="#d3e4e5")
            d.rectangle((300, 650, 450, 730), fill="#e78d74")
        elif key == "butterfly":
            d.rectangle((0, 0, 740, 1050), fill="#f9eacb")
            for box, color in [
                ((70, 170, 355, 620), "#e77863"),
                ((385, 170, 670, 620), "#e77863"),
                ((140, 550, 360, 900), "#65a6bb"),
                ((380, 550, 600, 900), "#65a6bb"),
            ]:
                d.ellipse(box, fill=color)
            for x in (210, 520):
                d.ellipse((x - 65, 320, x + 65, 500), fill="#f4c969")
            d.rounded_rectangle((345, 320, 395, 850), 25, fill="#354356")
            d.line((360, 350, 300, 220), fill="#354356", width=12)
            d.line((380, 350, 440, 220), fill="#354356", width=12)
        elif key == "peacock":
            d.rectangle((0, 0, 740, 1050), fill="#f5e8c9")
            for i in range(11):
                angle = math.radians(190 + i * 16)
                x = 370 + 285 * math.cos(angle)
                y = 580 + 350 * math.sin(angle)
                d.ellipse((x - 80, y - 130, x + 80, y + 130), fill="#348b78")
                d.ellipse((x - 36, y - 65, x + 36, y + 65), fill="#e8bc53")
                d.ellipse((x - 17, y - 35, x + 17, y + 35), fill="#245e9a")
            d.ellipse((260, 480, 480, 920), fill="#245e9a")
            d.rounded_rectangle((345, 360, 410, 700), 30, fill="#245e9a")
            d.ellipse((330, 330, 430, 430), fill="#245e9a")
            d.ellipse((390, 360, 405, 375), fill="white")
        elif key in ("mandala", "geometry"):
            d.rectangle((0, 0, 740, 1050), fill="#183c49")
            colors = ["#e58365", "#f1c56f", "#84b6a3", "#f5e6c6"]
            if key == "mandala":
                for r in range(330, 20, -45):
                    for i in range(12):
                        a = i * math.pi / 6
                        x = 370 + r * 0.65 * math.cos(a)
                        y = 525 + r * 0.65 * math.sin(a)
                        d.regular_polygon(
                            (x, y, r * 0.35),
                            6,
                            rotation=i * 30,
                            fill=colors[(r // 45) % 4],
                        )
            else:
                for y in range(0, 1050, 150):
                    for x in range(0, 740, 148):
                        c = colors[(x // 148 + y // 150) % 4]
                        d.polygon(
                            [(x, y + 150), (x + 74, y), (x + 148, y + 150)], fill=c
                        )
        else:
            d.rectangle((0, 0, 740, 1050), fill="#eee5c9")
            for x, y, c in [
                (175, 290, "#df6a62"),
                (500, 240, "#e4b744"),
                (360, 530, "#9c7ba7"),
                (140, 720, "#e4b744"),
                (570, 680, "#df6a62"),
            ]:
                d.line((x, y, x + 30, 1050), fill="#55846a", width=20)
                for i in range(6):
                    a = i * math.pi / 3
                    px = x + 75 * math.cos(a)
                    py = y + 75 * math.sin(a)
                    d.ellipse((px - 55, py - 55, px + 55, py + 55), fill=c)
                d.ellipse((x - 40, y - 40, x + 40, y + 40), fill="#f4d780")
        im.save(path)
