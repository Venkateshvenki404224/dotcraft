import { describe, expect, it } from "vitest";
import { fileStem, formatCount, inkFor, paperLabel, plural } from "./format";

describe("formatCount", () => {
  it("groups digits the Indian way", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1234567)).toBe("12,34,567");
  });
});

describe("plural", () => {
  it("uses the singular only for exactly one", () => {
    expect(plural(1, "circle")).toBe("1 circle");
    expect(plural(0, "circle")).toBe("0 circles");
    expect(plural(2, "circle")).toBe("2 circles");
  });

  it("accepts an irregular plural and formats the count", () => {
    expect(plural(3, "colour key", "colour keys")).toBe("3 colour keys");
    expect(plural(12000, "dot")).toBe("12,000 dots");
  });
});

describe("paperLabel", () => {
  it("names standard and custom paper", () => {
    expect(paperLabel("A4")).toBe("A4");
    expect(paperLabel("custom")).toBe("Custom size");
  });

  it("mentions landscape but not portrait", () => {
    expect(paperLabel("A5", "landscape")).toBe("A5 landscape");
    expect(paperLabel("A5", "portrait")).toBe("A5");
    expect(paperLabel("custom", "landscape")).toBe("Custom size landscape");
  });
});

describe("inkFor", () => {
  it("prints dark ink on light swatches", () => {
    expect(inkFor([255, 255, 255])).toBe("var(--swatch-ink-dark)");
    expect(inkFor([255, 235, 59])).toBe("var(--swatch-ink-dark)"); // yellow
  });

  it("prints light ink on dark swatches", () => {
    expect(inkFor([0, 0, 0])).toBe("var(--swatch-ink-light)");
    expect(inkFor([31, 111, 178])).toBe("var(--swatch-ink-light)"); // blue
    expect(inkFor([255, 0, 0])).toBe("var(--swatch-ink-light)"); // pure red is dark by luma
  });
});

describe("fileStem", () => {
  it("lower-cases and joins words with single dashes", () => {
    expect(fileStem("  My Cat, Tom!  ")).toBe("my-cat-tom");
    expect(fileStem("a -- b__c")).toBe("a-b-c");
  });

  it("keeps letters and digits from any script", () => {
    expect(fileStem("Café Ünïcode 2")).toBe("café-ünïcode-2");
    expect(fileStem("東京タワー")).toBe("東京タワー");
    expect(fileStem("Ελληνικά Ω")).toBe("ελληνικά-ω");
  });

  it("keeps combining marks so Indic words stay whole", () => {
    expect(fileStem("गणेश जी")).toBe("गणेश-जी");
    expect(fileStem("தமிழ் கலை")).toBe("தமிழ்-கலை");
  });

  it("falls back to dotcraft when nothing is left", () => {
    expect(fileStem("")).toBe("dotcraft");
    expect(fileStem("   ")).toBe("dotcraft");
    expect(fileStem("!!! ???")).toBe("dotcraft");
  });
});
