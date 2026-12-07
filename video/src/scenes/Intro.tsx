import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { mix, p, pop, visible } from "../anim";
import { Mosaic } from "../components/Mosaic";
import pearl from "../data/pearl-24.json";
import { C, fredoka, nunito } from "../theme";
import { cues, getScene } from "../timeline";

const SYMBOLS = ["÷", "√", "+", "×", "Σ", "=", "△", "%"];

/** Scene 1: what colour-by-number is, and that DotCraft makes it with maths. */
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const [L0, L1, L2, L3] = cues("intro");
  const lines = getScene("intro").lines;
  const textOut = p(frame, L2, 20);

  return (
    <>
      {/* Title block (lines 1–2) */}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 230,
          width: 900,
          opacity: 1 - textOut,
          translate: `${-60 * textOut}px 0px`,
        }}
      >
        <div
          style={{
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 30,
            letterSpacing: 2,
            color: C.green,
            textTransform: "uppercase",
            opacity: p(frame, 0, 14),
          }}
        >
          DotCraft explains
        </div>
        <div
          style={{
            fontFamily: fredoka,
            fontWeight: 700,
            fontSize: 118,
            lineHeight: 1.0,
            color: C.ink,
            marginTop: 14,
            opacity: p(frame, 4, 18),
            translate: `0px ${interpolate(p(frame, 4, 22), [0, 1], [40, 0])}px`,
          }}
        >
          How maths
          <br />
          makes <span style={{ color: C.orange }}>dot art</span>
        </div>
        <div
          style={{
            fontFamily: nunito,
            fontWeight: 700,
            fontSize: 40,
            color: C.muted,
            marginTop: 34,
            opacity: p(frame, L1, 16),
          }}
        >
          Each number means one colour.
        </div>
      </div>

      {/* Painting → dots (line 3) */}
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 175,
          opacity: p(frame, L2 + 6, 20),
          translate: `${interpolate(p(frame, L2 + 6, 24), [0, 1], [-80, 0])}px 0px`,
        }}
      >
        <Img
          src={staticFile("img/pearl-earring.jpg")}
          style={{ width: 520, borderRadius: 18, boxShadow: "0 18px 50px rgba(31,42,48,0.18)" }}
        />
        <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 34, color: C.ink, marginTop: 16, textAlign: "center" }}>
          any picture…
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 440,
          fontFamily: fredoka,
          fontSize: 120,
          color: C.orange,
          opacity: p(frame, L2 + 18, 14),
          scale: String(pop(frame, L2 + 18)),
        }}
      >
        →
      </div>

      {/* The mosaic: white numbered circles, coloured in one colour at a time */}
      <div style={{ position: "absolute", left: 1090, top: 120 }}>
        <Mosaic
          data={pearl}
          width={600}
          mode="sheet"
          reveal={p(frame, L0 - 6, lines[0].frames + 20)}
          fill={interpolate(frame, [L1 + 10, L2 + lines[2].frames], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </div>

      {/* It's all maths (line 4) */}
      {SYMBOLS.map((s, i) => {
        const start = L3 + 4 + i * 4;
        const x = 90 + i * 128;
        const y = 40 + 14 * Math.sin(i * 1.7 + frame / 14);
        return (
          <div
            key={s}
            style={{
              position: "absolute",
              left: mix(x, x, 0),
              top: y,
              fontFamily: fredoka,
              fontWeight: 700,
              fontSize: 84,
              color: [C.green, C.orange, C.blue, C.sage][i % 4],
              scale: String(pop(frame, start)),
              opacity: visible(frame, start, 100000),
            }}
          >
            {s}
          </div>
        );
      })}
    </>
  );
};
