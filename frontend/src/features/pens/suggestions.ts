/**
 * Pen sets DotCraft suggests buying. The makers do not publish exact ink
 * colours, so a set started from a suggestion uses DotCraft's approximate
 * colours until the real ones are read from a photo of the swatch sheet.
 * Links go to listings checked in December 2026; prices are left out because they change.
 */
export interface Suggestion {
  id: string;
  name: string;
  kind: "Sketch pens" | "Colour pencils";
  /** Pens a pen set uses; a box with more simply leaves the extra out. */
  count: number;
  /** What the box holds, when it differs from `count`. */
  box?: string;
  /** Smallest circle, in mm, that this tip fills cleanly. */
  circle: number;
  tip: string;
  why: string;
  store: string;
  url: string;
}

export const SUGGESTIONS: Suggestion[] = [
  {
    id: "doms-aqua-24",
    name: "DOMS Aqua 24",
    kind: "Sketch pens",
    count: 24,
    circle: 4,
    tip: "Fine fibre tip",
    why: "Bright colours and a tip fine enough for 4 mm circles. A good all-round first set.",
    store: "Amazon",
    url: "https://www.amazon.in/Doms-Watercolour-Resistant-Non-Toxic-Colourful/dp/B07F1612BS",
  },
  {
    id: "camel-24",
    name: "Camel Sketch Pens 24",
    kind: "Sketch pens",
    count: 24,
    circle: 5,
    tip: "Bold tip",
    why: "Low cost and quick delivery. The bold tip suits children and bigger circles.",
    store: "Blinkit",
    url: "https://blinkit.com/prn/x/prid/497006",
  },
  {
    id: "faber-castell-connector-25",
    name: "Faber-Castell Connector",
    kind: "Sketch pens",
    count: 24,
    box: "25 pens; DotCraft uses 24",
    circle: 4,
    tip: "Medium tip, washable ink",
    why: "Washable ink, and the pens clip together so none go missing.",
    store: "Amazon",
    url: "https://www.amazon.in/Faber-Castell-Connector-Sketch-Pens-Pack/dp/B071L7W61J",
  },
  {
    id: "faber-castell-triangular-24",
    name: "Faber-Castell Triangular 24",
    kind: "Colour pencils",
    count: 24,
    circle: 3,
    tip: "Sharpened pencil",
    why: "Pencils manage the smallest circles and never bleed through paper. Colours are softer than ink.",
    store: "Amazon",
    url: "https://www.amazon.in/Faber-Castell-Triangular-Colour-Pencils-Assorted/dp/B00ENBQSW6",
  },
  {
    id: "doms-pencils-24",
    name: "DOMS Colour Pencils 24",
    kind: "Colour pencils",
    count: 24,
    circle: 3,
    tip: "Sharpened pencil",
    why: "The lowest-cost way to try detailed sheets, with a sharpener in the box.",
    store: "Amazon",
    url: "https://www.amazon.in/DOMS-Fsc-Shades-Colour-Pencil/dp/B07V7MZB5Q",
  },
];
