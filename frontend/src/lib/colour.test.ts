import { describe, expect, it } from "vitest";
import { codeSizeFor, correctForPaper, duplicateOf, hexToRgb, maxCodeSize, normaliseHex, rgbToHex, sampleArea } from "./colour";

/** RGBA pixels for a w×h image where colour(x, y) gives each pixel. */
function image(w: number, h: number, colour: (x: number, y: number) => [number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      data.set([...colour(x, y), 255], (y * w + x) * 4);
    }
  return data;
}

describe("hex conversion", () => {
  it("round-trips and clamps", () => {
    expect(hexToRgb("#e53935")).toEqual([229, 57, 53]);
    expect(rgbToHex([229, 57, 53])).toBe("#e53935");
    expect(rgbToHex([300, -4, 12.6])).toBe("#ff000d");
  });

  it("accepts HEX with or without # in any case", () => {
    expect(normaliseHex(" E53935 ")).toBe("#e53935");
    expect(normaliseHex("#E53935")).toBe("#e53935");
    expect(normaliseHex("#e5393")).toBeNull();
    expect(normaliseHex("red")).toBeNull();
  });
});

describe("sampleArea", () => {
  it("averages the square around the click", () => {
    // Left half black, right half white: a click on the edge reads mid grey.
    const data = image(10, 10, (x) => (x < 5 ? [0, 0, 0] : [255, 255, 255]));
    expect(sampleArea(data, 10, 10, 4.5, 5, 0)).toEqual([255, 255, 255]);
    const [r] = sampleArea(data, 10, 10, 5, 5, 1);
    expect(r).toBe(170);
  });

  it("stays inside the image at the edges", () => {
    const data = image(4, 4, () => [10, 20, 30]);
    expect(sampleArea(data, 4, 4, 0, 0, 3)).toEqual([10, 20, 30]);
    expect(sampleArea(data, 4, 4, 3, 3, 3)).toEqual([10, 20, 30]);
  });
});

describe("correctForPaper", () => {
  it("turns the photographed paper white and scales ink to match", () => {
    const paper: [number, number, number] = [240, 220, 200];
    expect(correctForPaper(paper, paper)).toEqual([255, 255, 255]);
    expect(correctForPaper([120, 110, 100], paper)).toEqual([128, 128, 128]);
    // Ink brighter than the paper cannot exceed white.
    expect(correctForPaper([250, 250, 250], paper)).toEqual([255, 255, 255]);
  });
});

describe("duplicateOf", () => {
  it("points each repeat at the first pen with that colour", () => {
    expect(duplicateOf(["#ff0000", "#00ff00", "#FF0000", "#ff0000"])).toEqual([-1, -1, 0, 0]);
  });
});

describe("codeSizeFor", () => {
  it("always fits inside the circle and never goes below 3 pt", () => {
    for (const d of [2, 3, 4, 5, 6, 10, 15]) {
      expect(codeSizeFor(d)).toBeLessThanOrEqual(maxCodeSize(d));
      expect(codeSizeFor(d)).toBeGreaterThanOrEqual(3);
    }
    expect(codeSizeFor(5)).toBe(5);
  });
});
