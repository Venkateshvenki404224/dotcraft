"""Validated public contracts. All geometry is millimetres, font sizes are points."""

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

PAPER = {"A3": (297, 420), "A4": (210, 297), "A5": (148, 210)}
PENS = [
    "#e53935",
    "#f9c74f",
    "#35a853",
    "#168bd2",
    "#8b4eb5",
    "#27252b",
    "#f58025",
    "#ed83b5",
    "#00b8c4",
    "#855535",
    "#8cbd40",
    "#243979",
    "#a72845",
    "#ffc89b",
    "#ffe78a",
    "#91d6a1",
    "#55b8ed",
    "#aba1e3",
    "#c6a573",
    "#ef5a91",
    "#007d73",
    "#666974",
    "#bec5cb",
    "#ffffff",
]


class Config(BaseModel):
    paper: Literal["A3", "A4", "A5", "custom"] = "A5"
    orientation: Literal["portrait", "landscape"] = "portrait"
    custom_width: float = Field(148, ge=60, le=600)
    custom_height: float = Field(210, ge=60, le=600)
    diameter: float = Field(2, ge=2, le=15)
    spacing: float = Field(0.5, ge=0, le=10)
    margin: float = Field(5, ge=2, le=50)
    colours: int = Field(24, ge=2, le=24)
    grid: Literal["square", "hex"] = "square"
    background: Literal["#000000", "#ffffff"] = "#000000"
    codes: Literal["numbers", "letters"] = "numbers"
    outline: float = Field(0.15, ge=0, le=0.8)
    code_size: float = Field(3, ge=3, le=14)
    code_darkness: int = Field(145, ge=40, le=190)
    code_position: Literal["center", "bottom", "top"] = "center"
    palette_mode: Literal["auto", "6", "12", "24", "custom"] = "auto"
    custom_palette: list[str] = Field(
        default_factory=lambda: PENS[:6], min_length=2, max_length=24
    )
    # Names printed in the colour key for a custom palette, one per pen, in order.
    custom_names: list[str] = Field(default_factory=list, max_length=24)
    # The saved pen set these custom colours came from, kept so sheets can name it.
    pen_set: str = Field("", max_length=60)
    pen_set_id: str = Field("", max_length=40)
    brightness: float = Field(1, ge=0.2, le=2)
    contrast: float = Field(1, ge=0.2, le=2)
    saturation: float = Field(1, ge=0, le=2)
    rotation: Literal[0, 90, 180, 270] = 0
    crop_x: float = Field(0.5, ge=0, le=1)
    crop_y: float = Field(0.5, ge=0, le=1)
    fit: Literal["cover", "contain"] = "cover"
    sampling: Literal["area", "point"] = "area"
    crop_zoom: float = Field(1, ge=1, le=4)
    dithering: bool = False
    exclude_transparent: bool = True
    legend: Literal["separate", "below"] = "separate"

    @field_validator("custom_palette")
    @classmethod
    def colours_valid(cls, values):
        if any(not re.fullmatch(r"#[0-9a-fA-F]{6}", v) for v in values):
            raise ValueError(
                "Pen colours must be six-digit HEX values, such as #e53935."
            )
        if len(set(v.lower() for v in values)) != len(values):
            raise ValueError("Pen colours must be unique.")
        return [v.lower() for v in values]

    @field_validator("custom_names")
    @classmethod
    def names_valid(cls, values):
        values = [v.strip() for v in values]
        if any(len(v) > 40 for v in values):
            raise ValueError("Pen names must be 40 characters or fewer.")
        return values

    @property
    def size(self):
        w, h = (
            PAPER[self.paper]
            if self.paper != "custom"
            else (self.custom_width, self.custom_height)
        )
        return (
            (min(w, h), max(w, h))
            if self.orientation == "portrait"
            else (max(w, h), min(w, h))
        )

    @property
    def palette_limit(self):
        return (
            self.colours
            if self.palette_mode == "auto"
            else len(self.custom_palette)
            if self.palette_mode == "custom"
            else int(self.palette_mode)
        )

    @property
    def legend_height(self):
        import math

        return (
            12 + math.ceil(self.palette_limit / 2) * 7 if self.legend == "below" else 0
        )

    @model_validator(mode="after")
    def fits(self):
        if self.palette_mode != "custom":
            # Pen names and the pen set only describe a custom palette.
            self.custom_names, self.pen_set, self.pen_set_id = [], "", ""
        if self.custom_names and len(self.custom_names) != len(self.custom_palette):
            raise ValueError("Give one name for each pen colour, or none.")
        w, h = self.size
        if (
            w - 2 * self.margin < self.diameter
            or h - 2 * self.margin - self.legend_height < self.diameter
        ):
            raise ValueError(
                "The circles and legend do not fit inside these page margins."
            )
        # Even two-digit codes must fit within the circle with a colouring border.
        if self.code_size * 0.352778 * 1.25 > self.diameter * 0.78:
            raise ValueError(
                "Colour code is too large for the circle. Reduce font size or increase diameter."
            )
        if self.outline > self.diameter * 0.15:
            raise ValueError("Outline is too thick for this circle diameter.")
        if (w * h) / (self.diameter + self.spacing) ** 2 > 30000:
            raise ValueError(
                "This page would contain too many circles. Increase the circle diameter."
            )
        return self


class GenerateRequest(BaseModel):
    image_id: str = "lighthouse"
    name: str = Field("Lighthouse at night", min_length=1, max_length=100)
    config: Config = Field(default_factory=Config)


class Rename(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class Progress(BaseModel):
    filled: list[int] = Field(default_factory=list, max_length=30000)
    revision: str | None = Field(None, max_length=40)


class Costs(BaseModel):
    paper: float = Field(2, ge=0, le=100000)
    bw_print: float = Field(2, ge=0, le=100000)
    black_print: float = Field(5, ge=0, le=100000)
    colour_print: float = Field(12, ge=0, le=100000)
    cover_print: float = Field(20, ge=0, le=100000)
    binding: float = Field(25, ge=0, le=100000)
    packaging: float = Field(10, ge=0, le=100000)
    pens: float = Field(0, ge=0, le=100000)
    labour: float = Field(15, ge=0, le=100000)
    shipping: float = Field(0, ge=0, le=100000)
    gst: float = Field(0, ge=0, le=100)
    wastage: float = Field(5, ge=0, le=100)
    selling_price: float = Field(299, ge=0, le=10000000)
    quantity: int = Field(1, ge=1, le=100000)
    activity_pages: int = Field(10, ge=1, le=500)
    colour_pages: int = Field(2, ge=0, le=1000)
    instruction_pages: int = Field(1, ge=0, le=10)
    background: Literal["black", "white"] = "black"


class Book(BaseModel):
    name: str = Field("My DotCraft colouring book", min_length=1, max_length=100)
    branding: str = Field("", max_length=100)
    project_ids: list[str] = Field(default_factory=list, min_length=1, max_length=200)
    answers: bool = True
    costs: Costs = Field(default_factory=Costs)


HEX = re.compile(r"#[0-9a-fA-F]{6}")


class Pen(BaseModel):
    hex: str
    name: str = Field("", max_length=40)

    @field_validator("hex")
    @classmethod
    def hex_valid(cls, value):
        if not HEX.fullmatch(value):
            raise ValueError(
                "Pen colours must be six-digit HEX values, such as #e53935."
            )
        return value.lower()

    @field_validator("name")
    @classmethod
    def name_trimmed(cls, value):
        return value.strip()


class PenSet(BaseModel):
    """A physical pen set the user owns. Pen n is always colour code n."""

    name: str = Field(min_length=1, max_length=60)
    pens: list[Pen] = Field(min_length=2, max_length=24)
    default: bool = False
    # Smallest circle these pens fill cleanly; bold sketch-pen tips need about 5 mm.
    circle: float = Field(5, ge=2, le=15)
    # False while the set still uses DotCraft's approximate starter colours.
    measured: bool = False

    @field_validator("name")
    @classmethod
    def name_present(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Give the pen set a name.")
        return value

    @field_validator("pens")
    @classmethod
    def pens_unique(cls, pens):
        seen = {}
        for i, pen in enumerate(pens, 1):
            if pen.hex in seen:
                raise ValueError(
                    f"Pens {seen[pen.hex]} and {i} have the same colour. Each pen needs its own colour."
                )
            seen[pen.hex] = i
        return pens
