export interface Config {
  fit?: "cover" | "contain";
  sampling?: "area" | "point";
  paper: string;
  orientation: string;
  custom_width: number;
  custom_height: number;
  diameter: number;
  spacing: number;
  margin: number;
  colours: number;
  grid: string;
  background: string;
  codes: string;
  outline: number;
  code_size: number;
  code_darkness: number;
  code_position: string;
  palette_mode: string;
  custom_palette: string[];
  /** One name per custom colour, printed in the colour key. */
  custom_names?: string[];
  /** Name and id of the saved pen set the custom colours came from. */
  pen_set?: string;
  pen_set_id?: string;
  brightness: number;
  contrast: number;
  saturation: number;
  rotation: number;
  crop_x: number;
  crop_y: number;
  crop_zoom: number;
  dithering: boolean;
  exclude_transparent: boolean;
  legend: string;
}
export interface Colour {
  index: number;
  code: string;
  hex: string;
  rgb: number[];
  name: string;
  count: number;
}
export interface Dot {
  id: number;
  x: number;
  y: number;
  row: number;
  col: number;
  colour: number;
}
export interface Mosaic {
  width: number;
  height: number;
  rows: number;
  columns: number;
  circles: Dot[];
  palette: Colour[];
  total: number;
  difficulty: string;
  complexity: number;
}
export interface Project {
  revision?: string;
  id: string;
  name: string;
  image_id: string;
  config: Config;
  mosaic: Mosaic;
  progress: number[];
  costs: Costs;
  updated: string;
}
export interface ProjectSummary {
  id: string;
  name: string;
  image_id: string;
  total: number;
  colours: number;
  config: Config;
  updated: string;
}
export interface Sample {
  id: string;
  name: string;
  url: string;
}
export interface Costs {
  paper: number;
  bw_print: number;
  black_print: number;
  colour_print: number;
  cover_print: number;
  binding: number;
  packaging: number;
  pens: number;
  labour: number;
  shipping: number;
  gst: number;
  wastage: number;
  selling_price: number;
  quantity: number;
  activity_pages: number;
  colour_pages: number;
  instruction_pages: number;
  background: string;
}
export interface Book {
  id?: string;
  name: string;
  branding: string;
  project_ids: string[];
  answers: boolean;
  costs: Costs;
  updated?: string;
}
export type Mode = "original" | "quantized" | "completed" | "template" | "play";
export const defaultCosts: Costs = {
  paper: 2,
  bw_print: 2,
  black_print: 5,
  colour_print: 12,
  cover_print: 20,
  binding: 25,
  packaging: 10,
  pens: 0,
  labour: 15,
  shipping: 0,
  gst: 0,
  wastage: 5,
  selling_price: 299,
  quantity: 1,
  activity_pages: 10,
  colour_pages: 2,
  instruction_pages: 1,
  background: "black",
};
export interface Pen {
  hex: string;
  name: string;
}
/** A physical pen set. Pen n always prints as colour code n. */
export interface PenSet {
  id?: string;
  name: string;
  pens: Pen[];
  default: boolean;
  /** Smallest circle, in mm, these pens fill cleanly. */
  circle: number;
  /** False while the set still uses approximate starter colours. */
  measured: boolean;
  updated?: string;
}
