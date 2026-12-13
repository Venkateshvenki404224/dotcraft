/** Colour helpers for pen sets and picking pen colours from a photo. */

export type Rgb = [number, number, number];

export const HEX = /^#[0-9a-f]{6}$/i;

export function hexToRgb(hex: string): Rgb {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

export function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");
}

/** Accepts "#e53935", "e53935" or "#E53935" and returns "#e53935", or null. */
export function normaliseHex(text: string): string | null {
  const value = (text.trim().startsWith("#") ? text.trim() : "#" + text.trim()).toLowerCase();
  return HEX.test(value) ? value : null;
}

/**
 * Average colour of a square around (x, y) in RGBA pixel data.
 * Averaging a small area ignores paper grain and single noisy camera pixels.
 */
export function sampleArea(
  data: ArrayLike<number>,
  width: number,
  height: number,
  x: number,
  y: number,
  radius: number,
): Rgb {
  const total: Rgb = [0, 0, 0];
  let n = 0;
  const cx = Math.round(x);
  const cy = Math.round(y);
  for (let py = Math.max(0, cy - radius); py <= Math.min(height - 1, cy + radius); py++) {
    for (let px = Math.max(0, cx - radius); px <= Math.min(width - 1, cx + radius); px++) {
      const i = (py * width + px) * 4;
      total[0] += data[i];
      total[1] += data[i + 1];
      total[2] += data[i + 2];
      n++;
    }
  }
  return n ? (total.map((c) => Math.round(c / n)) as Rgb) : [0, 0, 0];
}

/**
 * Scale each channel so the photographed paper becomes pure white. Photos taken
 * indoors look yellow or grey; the paper on the swatch sheet shows by how much.
 */
export function correctForPaper(colour: Rgb, paper: Rgb): Rgb {
  return colour.map((c, i) => Math.min(255, Math.round((c * 255) / Math.max(paper[i], 1)))) as Rgb;
}

/** Index of the earlier pen with the same colour, for each pen; -1 when unique. */
export function duplicateOf(hexes: string[]): number[] {
  const first = new Map<string, number>();
  return hexes.map((h, i) => {
    const key = h.toLowerCase();
    if (first.has(key)) return first.get(key)!;
    first.set(key, i);
    return -1;
  });
}

/** Largest code size (pt) that fits a circle of this diameter (mm); matches the engine. */
export const maxCodeSize = (diameter: number) => Math.floor(((diameter * 0.78) / (0.352778 * 1.25)) * 2) / 2;

/** A comfortable code size for a circle: about 60% of the largest that fits. */
export const codeSizeFor = (diameter: number) => Math.max(3, Math.min(14, Math.round(maxCodeSize(diameter) * 0.6 * 2) / 2));
