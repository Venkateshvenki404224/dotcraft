import { interpolate, useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { Card, SceneTitle } from "../components/Ui";
import facts from "../data/facts.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const SAMPLE = [40, 170, 160];

/** Scene 4: RGB numbers can trick us; CIELAB distance matches our eyes. */
export const Colour: React.FC = () => {
  const frame = useCurrentFrame();
  const [, L1, L2, L3, L4, L5] = cues("colour");
  const introOut = p(frame, L3 - 6, 16);

  const pairCard = (i: number, at: number, left: number) => {
    const pair = facts.pairs[i];
    const s = pop(frame, at);
    const ruler = p(frame, L5 + 20 + i * 20, 40);
    const words = i === 0 ? "look the same 🙂" : "look different! 😮";
    return (
      <Card style={{ left, top: 250, width: 760, height: 560, scale: String(s), opacity: Math.min(1, s * 1.4) }}>
        <div style={{ display: "flex", gap: 24, padding: "40px 40px 0" }}>
          {[pair.a, pair.b].map((hex, j) => (
            <div key={hex} style={{ flex: 1 }}>
              <div style={{ height: 200, borderRadius: 26, background: hex }} />
              <div
                style={{
                  fontFamily: nunito,
                  fontWeight: 700,
                  fontSize: 26,
                  color: C.muted,
                  textAlign: "center",
                  marginTop: 10,
                }}
              >
                {(j === 0 ? pair.rgbA : pair.rgbB).join(", ")}
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: "18px 44px", fontFamily: nunito, fontWeight: 800, fontSize: 36, color: C.ink }}>
          Numbers: <span style={{ color: C.blue }}>{pair.rgb} apart</span>
          <div style={{ color: C.orange, opacity: p(frame, at + 30, 14) }}>Our eyes: {words}</div>
        </div>
        <div style={{ padding: "0 44px", opacity: p(frame, L5 + 10, 14) }}>
          <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 28, color: C.green }}>
            Eye ruler (ΔE): {(pair.deltaE * ruler).toFixed(1)}
          </div>
          <div style={{ height: 26, background: "#EEF1E8", borderRadius: 13, marginTop: 8 }}>
            <div
              style={{
                width: `${(pair.deltaE / 40) * 100 * ruler}%`,
                height: 26,
                borderRadius: 13,
                background: C.green,
              }}
            />
          </div>
        </div>
      </Card>
    );
  };

  return (
    <>
      <SceneTitle step="Step 3 · Colours" title="How different do colours look?" />

      {/* One colour = three numbers (lines 2–3) */}
      <Card
        style={{
          left: 460,
          top: 260,
          width: 1000,
          height: 520,
          opacity: p(frame, L1 - 4, 16) * (1 - introOut),
          display: "flex",
          alignItems: "center",
          gap: 60,
          padding: 60,
          boxSizing: "border-box",
        }}
      >
        <div style={{ width: 300, height: 300, borderRadius: "50%", background: `rgb(${SAMPLE.join(",")})`, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          {["Red", "Green", "Blue"].map((name, i) => {
            const grow = p(frame, L1 + 10 + i * 10, 30);
            const colour = ["#E04848", "#3DA35D", "#3F6FB5"][i];
            return (
              <div key={name} style={{ marginBottom: 30 }}>
                <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 34, color: colour }}>
                  {name} {Math.round(SAMPLE[i] * grow)}
                </div>
                <div style={{ height: 30, background: "#F1EFE8", borderRadius: 15 }}>
                  <div style={{ width: `${(SAMPLE[i] / 255) * 100 * grow}%`, height: 30, borderRadius: 15, background: colour }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 820,
          textAlign: "center",
          fontFamily: fredoka,
          fontWeight: 700,
          fontSize: 60,
          color: C.orange,
          opacity: p(frame, L2, 10) * (1 - introOut),
          rotate: `${interpolate(frame, [L2, L2 + 6, L2 + 12, L2 + 18, L2 + 24], [0, -3, 3, -2, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}deg`,
        }}
      >
        But numbers can trick us!
      </div>

      {pairCard(0, L3, 150)}
      {pairCard(1, L4, 1010)}
    </>
  );
};
