import { describe, expect, it } from "vitest";
import { baseConfig } from "@/test/fixtures";
import type { PenSet } from "@/types";
import { applyCustomColours, applyPaletteMode, applyPenSet, newArtworkConfig, penSetStatus } from "./pen-config";
import { SUGGESTIONS } from "./suggestions";

const camel: PenSet = {
  id: "camel",
  name: "Camel 24",
  pens: [
    { hex: "#e53935", name: "Cherry red" },
    { hex: "#35a853", name: "" },
  ],
  default: true,
  circle: 5,
  measured: true,
};

describe("applyPenSet", () => {
  it("copies colours and names in pen order", () => {
    const c = applyPenSet(baseConfig(), camel);
    expect(c).toMatchObject({
      palette_mode: "custom",
      custom_palette: ["#e53935", "#35a853"],
      custom_names: ["Cherry red", ""],
      pen_set: "Camel 24",
      pen_set_id: "camel",
    });
  });
});

describe("leaving a pen set", () => {
  it("drops pen details when switching to another palette", () => {
    const c = applyPaletteMode(applyPenSet(baseConfig(), camel), "24");
    expect(c).toMatchObject({ palette_mode: "24", custom_names: [], pen_set: "", pen_set_id: "" });
  });

  it("keeps names when switching to typed colours, until the colours change", () => {
    const custom = applyPaletteMode(applyPenSet(baseConfig(), camel), "custom");
    expect(custom.custom_names).toEqual(["Cherry red", ""]);
    expect(custom.pen_set_id).toBe("");
    const typed = applyCustomColours(custom, ["#000000", "#ffffff", "#ff0000"]);
    expect(typed.custom_names).toEqual([]);
  });
});

describe("penSetStatus", () => {
  it("finds the set the artwork was made with", () => {
    const c = applyPenSet(baseConfig(), camel);
    expect(penSetStatus(c, [camel])).toEqual({ set: camel, stale: false, deleted: false });
  });

  it("notices when the set was edited afterwards", () => {
    const c = applyPenSet(baseConfig(), camel);
    const edited = { ...camel, pens: [camel.pens[0], { hex: "#000000", name: "" }] };
    expect(penSetStatus(c, [edited]).stale).toBe(true);
    const renamedPen = { ...camel, pens: [{ ...camel.pens[0], name: "Red" }, camel.pens[1]] };
    expect(penSetStatus(c, [renamedPen]).stale).toBe(true);
  });

  it("notices when the set was deleted", () => {
    expect(penSetStatus(applyPenSet(baseConfig(), camel), [])).toEqual({ stale: false, deleted: true });
  });

  it("ignores pen-set fields on other palettes", () => {
    const c = baseConfig({ palette_mode: "auto", pen_set_id: "camel" });
    expect(penSetStatus(c, [camel])).toEqual({ stale: false, deleted: false });
  });
});

describe("newArtworkConfig", () => {
  it("uses the pens' circle size with a code that fits", () => {
    expect(newArtworkConfig(camel)).toMatchObject({ palette_mode: "custom", diameter: 5, code_size: 5, pen_set: "Camel 24" });
  });
});

describe("SUGGESTIONS", () => {
  it("fit what a pen set allows", () => {
    expect(new Set(SUGGESTIONS.map((s) => s.id)).size).toBe(SUGGESTIONS.length);
    for (const s of SUGGESTIONS) {
      expect(s.count).toBeGreaterThanOrEqual(2);
      expect(s.count).toBeLessThanOrEqual(24);
      expect(s.circle).toBeGreaterThanOrEqual(2);
      expect(s.url).toMatch(/^https:\/\//);
    }
  });
});
