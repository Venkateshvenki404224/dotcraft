import { describe, expect, it } from "vitest";
import { baseConfig } from "@/test/fixtures";
import { applyPreset, maxCodeSize, presetFor } from "./settings-panel";

describe("applyPreset", () => {
  it("sets up photo detail for the 2 mm preset", () => {
    const c = baseConfig({
      diameter: 6,
      colours: 8,
      spacing: 1,
      palette_mode: "12",
      sampling: "point",
      grid: "hex",
      code_size: 8,
    });
    const next = applyPreset(c, "2,24");
    expect(next).toMatchObject({
      diameter: 2,
      colours: 24,
      spacing: 0.2,
      palette_mode: "auto",
      sampling: "area",
      grid: "square",
      code_size: 3,
    });
    // Unrelated settings are untouched, and the input is not mutated.
    expect(next.paper).toBe(c.paper);
    expect(next.brightness).toBe(c.brightness);
    expect(c.diameter).toBe(6);
  });

  it("caps the code size per diameter but never raises it", () => {
    expect(applyPreset(baseConfig({ code_size: 10 }), "3,20").code_size).toBe(4);
    expect(applyPreset(baseConfig({ code_size: 10 }), "6,8").code_size).toBe(6);
    expect(applyPreset(baseConfig({ code_size: 3.5 }), "10,6").code_size).toBe(3.5);
  });

  it("leaves gap, palette, sampling and grid alone for larger presets", () => {
    const c = baseConfig({ spacing: 1.5, palette_mode: "12", sampling: "point", grid: "hex" });
    expect(applyPreset(c, "4,12")).toMatchObject({
      diameter: 4,
      colours: 12,
      spacing: 1.5,
      palette_mode: "12",
      sampling: "point",
      grid: "hex",
    });
  });
});

describe("presetFor", () => {
  it("recognises a config produced by each preset", () => {
    for (const value of ["2,24", "3,20", "4,12", "6,8", "10,6"])
      expect(presetFor(applyPreset(baseConfig({ code_size: 12 }), value))).toBe(value);
  });

  it("ignores code size when matching", () => {
    const c = applyPreset(baseConfig(), "2,24");
    expect(presetFor({ ...c, code_size: 5 })).toBe("2,24");
  });

  it("does not report 2 mm when diameter and colours match but the gap does not", () => {
    // The backend default: 2 mm, 24 colours, but a 0.5 mm gap.
    const c = baseConfig({ diameter: 2, colours: 24, spacing: 0.5 });
    expect(presetFor(c)).toBe("");
  });

  it("does not report 2 mm when the grid or palette was changed afterwards", () => {
    const c = applyPreset(baseConfig(), "2,24");
    expect(presetFor({ ...c, grid: "hex" })).toBe("");
    expect(presetFor({ ...c, palette_mode: "24" })).toBe("");
  });

  it("returns custom when diameter or colours differ from every preset", () => {
    expect(presetFor(baseConfig({ diameter: 5, colours: 8 }))).toBe("");
    expect(presetFor(baseConfig({ diameter: 6, colours: 9 }))).toBe("");
  });
});

describe("maxCodeSize", () => {
  it("grows with the circle in half-point steps", () => {
    expect(maxCodeSize(2)).toBe(3.5);
    expect(maxCodeSize(4)).toBe(7);
    expect(maxCodeSize(10)).toBe(17.5);
    for (const d of [2, 2.5, 3, 7.5, 15]) expect((maxCodeSize(d) * 2) % 1).toBe(0);
  });
});
