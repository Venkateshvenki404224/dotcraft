import { codeSizeFor, maxCodeSize } from "@/lib/colour";
import type { Config, PenSet } from "@/types";

/** Palette select value for a saved pen set. */
export const penSetValue = (id: string) => `pens:${id}`;

/** Use a saved pen set's colours and names. Pen n becomes colour code n. */
export function applyPenSet(c: Config, set: PenSet): Config {
  return {
    ...c,
    palette_mode: "custom",
    custom_palette: set.pens.map((p) => p.hex),
    custom_names: set.pens.map((p) => p.name),
    pen_set: set.name,
    pen_set_id: set.id ?? "",
  };
}

/** Change the palette mode, dropping pen-set details that no longer apply. */
export function applyPaletteMode(c: Config, mode: string): Config {
  if (mode === "custom") return { ...c, palette_mode: mode, pen_set: "", pen_set_id: "" };
  return { ...c, palette_mode: mode, custom_names: [], pen_set: "", pen_set_id: "" };
}

/** Typed custom colours replace the pen set, whose names no longer line up. */
export const applyCustomColours = (c: Config, colours: string[]): Config => ({
  ...c,
  custom_palette: colours,
  custom_names: [],
  pen_set: "",
  pen_set_id: "",
});

export interface PenSetStatus {
  /** The saved set this artwork uses, if it still exists. */
  set?: PenSet;
  /** The set was edited after these colours were copied from it. */
  stale: boolean;
  /** The artwork names a pen set that has since been deleted. */
  deleted: boolean;
}

export function penSetStatus(c: Config, sets: PenSet[]): PenSetStatus {
  if (c.palette_mode !== "custom" || !c.pen_set_id) return { stale: false, deleted: false };
  const set = sets.find((s) => s.id === c.pen_set_id);
  if (!set) return { stale: false, deleted: true };
  const copied = JSON.stringify([c.custom_palette, c.custom_names ?? []]);
  const latest = JSON.stringify([set.pens.map((p) => p.hex), set.pens.map((p) => p.name)]);
  return { set, stale: copied !== latest, deleted: false };
}

/** Settings for a new artwork made with the default pen set: its colours at its circle size. */
export function newArtworkConfig(set: PenSet): Partial<Config> {
  const d = set.circle ?? 5;
  return {
    palette_mode: "custom",
    custom_palette: set.pens.map((p) => p.hex),
    custom_names: set.pens.map((p) => p.name),
    pen_set: set.name,
    pen_set_id: set.id ?? "",
    diameter: d,
    code_size: Math.min(codeSizeFor(d), maxCodeSize(d)),
  };
}
