import { useCurrentFrame } from "remotion";
import { grey, mix, p, pop } from "../anim";
import { Mosaic } from "../components/Mosaic";
import { SceneTitle } from "../components/Ui";
import starryArea from "../data/starry-area.json";
import starryPoint from "../data/starry-point.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const PIXELS = [60, 60, 60, 60, 250, 60, 60, 60, 60];
const SIGMA = 2;
const WEIGHTS = PIXELS.map((_, i) => Math.exp(-((i - 4) ** 2) / (2 * SIGMA ** 2)));
const AVERAGE = PIXELS.reduce((s, v, i) => s + v * WEIGHTS[i], 0) / WEIGHTS.reduce((a, b) => a + b, 0);
const SIZE = 118;
const X0 = 170;
const Y0 = 300;

/** Scene 7: one pixel vs a weighted average of the whole circle. */
export const Average: React.FC = () => {
  const frame = useCurrentFrame();
  const [, L1, L2, L3, L4] = cues("average");
  const rowOut = p(frame, L4 - 4, 16);
  const onlyMiddle = p(frame, L2 + 20, 16);
  const vote = p(frame, L3 + 10, 50);
  const result = frame < L3 + 10 ? mix(60, 250, onlyMiddle) : mix(250, AVERAGE, vote);

  return (
    <>
      <SceneTitle step="Step 6 · Fair votes" title="Ask the whole circle" />
      <div style={{ position: "absolute", inset: 0, opacity: 1 - rowOut }}>
        {/* a circle sits over many pixels */}
        <div
          style={{
            position: "absolute",
            left: X0 - 20,
            top: Y0 - 20,
            width: SIZE * 9 + 40,
            height: SIZE + 40,
            borderRadius: SIZE,
            border: `6px dashed ${C.orange}`,
            opacity: p(frame, L1 + 20, 14),
          }}
        />
        <div
          style={{
            position: "absolute",
            left: X0,
            top: Y0 - 80,
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 30,
            color: C.orange,
            opacity: p(frame, L1 + 20, 14),
          }}
        >
          one circle covers all these pixels
        </div>
        {PIXELS.map((v, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: X0 + i * SIZE,
              top: Y0,
              width: SIZE - 10,
              height: SIZE - 10,
              borderRadius: 12,
              background: grey(v),
              outline: i === 4 && onlyMiddle > 0 && frame < L3 + 10 ? `8px solid ${C.orange}` : "none",
              scale: String(pop(frame, L1 + i * 3)),
            }}
          />
        ))}
        {/* votes */}
        {WEIGHTS.map((w, i) => (
          <div key={i} style={{ position: "absolute", left: X0 + i * SIZE + 24, top: Y0 + SIZE + 20 }}>
            <div style={{ height: 200, display: "flex", alignItems: "flex-end" }}>
              <div style={{ width: SIZE - 58, height: 190 * w * vote, background: C.green, borderRadius: 10 }} />
            </div>
            <div style={{ width: SIZE - 58, textAlign: "center", fontFamily: nunito, fontWeight: 800, fontSize: 24, color: C.muted, opacity: vote }}>
              {w.toFixed(2)}
            </div>
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: X0,
            top: Y0 + SIZE + 260,
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 30,
            color: C.green,
            opacity: vote,
          }}
        >
          middle pixels get a bigger vote
        </div>
        {/* the circle's colour */}
        <div style={{ position: "absolute", left: 1400, top: 470, textAlign: "center", width: 360 }}>
          <div
            style={{
              width: 220,
              height: 220,
              margin: "0 auto",
              borderRadius: "50%",
              background: grey(result),
              border: `6px solid ${C.ink}`,
              scale: String(pop(frame, L2 + 10)),
            }}
          />
          <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 50, color: C.ink, marginTop: 14, opacity: p(frame, L2 + 10, 12) }}>
            {Math.round(result)}
          </div>
          <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 30, color: frame < L3 + 10 ? C.orange : C.green, opacity: p(frame, L2 + 30, 12) }}>
            {frame < L3 + 10 ? "too bright!" : "just right ✓"}
          </div>
        </div>
      </div>

      {[
        { data: starryPoint, label: "one pixel: speckled" },
        { data: starryArea, label: "whole circle: smooth" },
      ].map((m, i) => (
        <div key={m.label} style={{ position: "absolute", left: 330 + i * 700, top: 220, opacity: p(frame, L4 + i * 24, 16) }}>
          <Mosaic data={m.data} width={560} />
          <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 44, color: C.ink, textAlign: "center", marginTop: 16 }}>{m.label}</div>
        </div>
      ))}
    </>
  );
};
