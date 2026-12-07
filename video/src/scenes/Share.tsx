import { useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { Mosaic } from "../components/Mosaic";
import { SceneTitle } from "../components/Ui";
import dither from "../data/gradient-dither.json";
import plain from "../data/gradient-plain.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const SHARES = [
  { r: 0, c: 2, t: "7/16" },
  { r: 1, c: 0, t: "3/16" },
  { r: 1, c: 1, t: "5/16" },
  { r: 1, c: 2, t: "1/16" },
];
const CELL = 130;
const GX = 1260;
const GY = 300;

/** Scene 8: error diffusion, passing each mistake on to the neighbours. */
export const Share: React.FC = () => {
  const frame = useCurrentFrame();
  const [L0, L1, L2, L3, L4] = cues("share");

  const strip = (data: typeof plain, top: number, at: number, label: string, colour: string) => (
    <div style={{ position: "absolute", left: 110, top, opacity: p(frame, at, 12) }}>
      <Mosaic data={data} width={900} reveal={p(frame, at, 60)} sweep background="#9A9A9A" radius={18} />
      <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 40, color: colour, marginTop: 8 }}>{label}</div>
    </div>
  );

  return (
    <>
      <SceneTitle step="Step 7 · Sharing" title="Share the mistakes" />

      {/* Two pens only (line 1) */}
      <div style={{ position: "absolute", left: 1340, top: 90, display: "flex", gap: 30 }}>
        {["#1d2b36", "#f3ead3"].map((c, i) => (
          <div
            key={c}
            style={{
              width: 110,
              height: 110,
              borderRadius: "50%",
              background: c,
              border: `4px solid ${C.line}`,
              scale: String(pop(frame, L0 + 20 + i * 8)),
            }}
          />
        ))}
        <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 40, color: C.ink, alignSelf: "center", opacity: p(frame, L0 + 36, 12) }}>
          only 2 pens
        </div>
      </div>

      {strip(plain, 200, L1 + 4, "Nearest pen only: a sudden jump!", C.orange)}
      {strip(dither, 575, L4 - 4, "Sharing mistakes: a smooth fade ✓", C.green)}

      {/* The sharing rule (lines 3–4) */}
      <div style={{ position: "absolute", left: GX, top: GY, opacity: p(frame, L2, 14) }}>
        {[0, 1].map((r) =>
          [0, 1, 2].map((c) => {
            const share = SHARES.find((s) => s.r === r && s.c === c);
            const now = r === 0 && c === 1;
            const blank = r === 0 && c === 0;
            const at = L3 + 10 + SHARES.findIndex((s) => s === share) * 10;
            return (
              <div
                key={`${r}${c}`}
                style={{
                  position: "absolute",
                  left: c * CELL,
                  top: r * CELL,
                  width: CELL - 10,
                  height: CELL - 10,
                  borderRadius: 18,
                  background: now ? "#FCE3D2" : blank ? "#EFECE4" : "#fff",
                  border: `4px solid ${now ? C.orange : C.line}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: now ? 30 : 40,
                  color: now ? C.orange : C.green,
                  textAlign: "center",
                  lineHeight: 1.05,
                }}
              >
                {now ? (
                  <span>
                    too
                    <br />
                    dark!
                  </span>
                ) : share ? (
                  <span style={{ scale: String(pop(frame, at)) }}>{share.t}</span>
                ) : null}
              </div>
            );
          }),
        )}
        <div
          style={{
            position: "absolute",
            left: -30,
            top: 2 * CELL + 10,
            width: 3 * CELL + 60,
            textAlign: "center",
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 30,
            color: C.ink,
            opacity: p(frame, L3 + 60, 14),
          }}
        >
          neighbours get a bit lighter
          <br />7 + 3 + 5 + 1 = 16: nothing lost
        </div>
      </div>
    </>
  );
};
