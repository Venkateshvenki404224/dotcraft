import { useMemo } from "react";
import { nunito } from "../theme";

export type MosaicData = {
  width: number;
  height: number;
  diameter: number;
  palette: string[];
  dots: number[][];
};

/**
 * Draws DotCraft mosaic data (exported from the real engine) as SVG.
 *
 * - `reveal` 0→1 pops the circles in, starting from the middle.
 * - `mode="sheet"` draws the printable colouring sheet: white circles with codes.
 *   `fill` 0→1 then colours them in, one colour at a time, like a child would.
 * - `sweep` reveals left to right instead of from the middle.
 */
export const Mosaic: React.FC<{
  data: MosaicData;
  width: number;
  mode?: "colour" | "sheet";
  reveal?: number;
  fill?: number;
  sweep?: boolean;
  background?: string;
  radius?: number;
}> = ({ data, width, mode = "colour", reveal = 1, fill = 0, sweep = false, background = "#000", radius = 10 }) => {
  const { dots, palette, diameter: d } = data;
  const n = dots.length;

  const revealRank = useMemo(() => {
    const cx = data.width / 2;
    const cy = data.height / 2;
    const key = (dot: number[]) => (sweep ? dot[0] : Math.hypot(dot[0] - cx, dot[1] - cy));
    const order = dots.map((_, i) => i).sort((a, b) => key(dots[a]) - key(dots[b]));
    const rank = new Array<number>(n);
    order.forEach((dotIndex, r) => (rank[dotIndex] = r));
    return rank;
  }, [dots, n, data.width, data.height, sweep]);

  const fillRank = useMemo(() => {
    const order = dots
      .map((_, i) => i)
      .sort((a, b) => dots[a][2] - dots[b][2] || dots[a][1] - dots[b][1] || dots[a][0] - dots[b][0]);
    const rank = new Array<number>(n);
    order.forEach((dotIndex, r) => (rank[dotIndex] = r));
    return rank;
  }, [dots, n]);

  const spread = Math.max(20, n * 0.06);
  const height = (width * data.height) / data.width;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${data.width} ${data.height}`}
      style={{ display: "block", borderRadius: radius, boxShadow: "0 18px 50px rgba(31,42,48,0.18)" }}
    >
      <rect width={data.width} height={data.height} fill={background} />
      {dots.map((dot, i) => {
        const appear = Math.min(1, Math.max(0, (reveal * (n + spread) - revealRank[i]) / spread));
        if (appear <= 0) {
          return null;
        }
        const r = (d / 2) * appear;
        const colour = palette[dot[2]];
        if (mode === "colour") {
          return <circle key={i} cx={dot[0]} cy={dot[1]} r={r} fill={colour} />;
        }
        const filled = Math.min(1, Math.max(0, (fill * (n + spread) - fillRank[i]) / spread));
        return (
          <g key={i}>
            <circle cx={dot[0]} cy={dot[1]} r={r} fill="#fff" stroke="#9a9a9a" strokeWidth={d * 0.04} />
            {filled > 0 ? <circle cx={dot[0]} cy={dot[1]} r={r * filled} fill={colour} /> : null}
            {filled < 1 && appear > 0.9 ? (
              <text
                x={dot[0]}
                y={dot[1]}
                fontSize={d * 0.42}
                fontFamily={nunito}
                fontWeight={700}
                fill="#8a8a8a"
                textAnchor="middle"
                dominantBaseline="central"
                opacity={1 - filled}
              >
                {dot[2] + 1}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
};
