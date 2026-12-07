import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { Mosaic } from "../components/Mosaic";
import pearl from "../data/pearl-24.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const IDEAS = [
  { word: "Counting", colour: C.green },
  { word: "Triangles", colour: C.orange },
  { word: "Distances", colour: C.blue },
  { word: "Averages", colour: C.sage },
  { word: "Sharing", colour: "#B5527B" },
];

/** Scene 9: recap and the DotCraft end card. */
export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const [L0, L1, L2] = cues("outro");
  const chipsUp = p(frame, L1, 24);

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: interpolate(chipsUp, [0, 1], [400, 90]),
          display: "flex",
          justifyContent: "center",
          gap: 26,
          scale: String(interpolate(chipsUp, [0, 1], [1, 0.72])),
        }}
      >
        {IDEAS.map((idea, i) => (
          <div
            key={idea.word}
            style={{
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 56,
              color: "#fff",
              background: idea.colour,
              padding: "16px 36px",
              borderRadius: 999,
              scale: String(pop(frame, L0 + 4 + i * 14)),
            }}
          >
            {idea.word}
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", left: 290, top: 230, opacity: p(frame, L1 + 6, 16) }}>
        <Mosaic data={pearl} width={520} reveal={p(frame, L1 + 6, 70)} />
      </div>

      <div style={{ position: "absolute", left: 960, top: 300, width: 760 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, scale: String(pop(frame, L2 + 4, 20)) }}>
          <Img src={staticFile("img/logo.svg")} style={{ width: 120, height: 120 }} />
          <div style={{ fontFamily: fredoka, fontWeight: 700, fontSize: 110, color: C.ink }}>
            DotCraft<span style={{ color: C.sage }}>.</span>
          </div>
        </div>
        <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 56, color: C.orange, marginTop: 24, opacity: p(frame, L2 + 30, 16) }}>
          Make your own dot art!
        </div>
        <div
          style={{
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 34,
            color: C.green,
            marginTop: 30,
            background: "#fff",
            padding: "14px 26px",
            borderRadius: 18,
            display: "inline-block",
            boxShadow: "0 10px 30px rgba(31,42,48,0.10)",
            opacity: p(frame, L2 + 60, 16),
          }}
        >
          github.com/Venkateshvenki404224/dotcraft
        </div>
      </div>
    </>
  );
};
