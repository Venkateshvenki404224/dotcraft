import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";
import { loadFont as loadNunito } from "@remotion/google-fonts/Nunito";

/** Fredoka: round, friendly headings. */
export const fredoka = loadFredoka("normal", {
  weights: ["500", "600", "700"],
  subsets: ["latin"],
}).fontFamily;

/** Nunito: everything else, including the numbers inside circles. */
export const nunito = loadNunito("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin", "latin-ext"],
}).fontFamily;

export const C = {
  paper: "#F7F4EC",
  ink: "#1F2A30",
  muted: "#6B7780",
  green: "#365F48",
  sage: "#95A96C",
  lime: "#C0CA91",
  orange: "#D66E28",
  blue: "#3F6FB5",
  card: "#FFFFFF",
  line: "#DCD7C9",
};
