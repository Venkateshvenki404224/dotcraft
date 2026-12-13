const integer = new Intl.NumberFormat("en-IN");

export const formatCount = (n: number) => integer.format(n);

export const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);

export const plural = (n: number, one: string, many = one + "s") =>
  `${formatCount(n)} ${n === 1 ? one : many}`;

export const paperLabel = (paper: string, orientation?: string) => {
  const name = paper === "custom" ? "Custom size" : paper;
  return orientation === "landscape" ? `${name} landscape` : name;
};

/** Pick readable ink for a code printed on a coloured swatch. */
export const inkFor = (rgb: number[]) =>
  rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 150
    ? "var(--swatch-ink-dark)"
    : "var(--swatch-ink-light)";

/** Make a filename-safe stem from an artwork name. Combining marks (\p{M}) stay so Indic words are not split. */
export const fileStem = (name: string) =>
  name
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "dotcraft";
