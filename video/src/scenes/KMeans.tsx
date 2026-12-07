import { useCurrentFrame } from "remotion";
import { easeInOut, grey, mix, p, pop } from "../anim";
import { Mosaic } from "../components/Mosaic";
import { SceneTitle } from "../components/Ui";
import pearl24 from "../data/pearl-24.json";
import pearl4 from "../data/pearl-4.json";
import pearl8 from "../data/pearl-8.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const KIDS = [10, 30, 50, 190, 210, 240];
const X0 = 180;
const LEN = 1560;
const Y = 560;
const TEAM = [C.blue, C.orange];
const x = (v: number) => X0 + (LEN * v) / 255;

/**
 * Scene 6: K-means as a playground game. Kids (pixels) run to the nearest
 * captain (centre); captains walk to the middle of their team; repeat.
 * The numbers are the worked example from docs/HOW-THE-MATH-WORKS.md.
 */
export const KMeans: React.FC = () => {
  const frame = useCurrentFrame();
  const [, L1, L2, L3, L4, L5, L6] = cues("kmeans");

  // Captain positions through the rounds.
  const move1 = p(frame, L3 + 10, 40, easeInOut);
  const move2 = p(frame, L4 + 40, 40, easeInOut);
  const captains = [mix(mix(10, 20, move1), 30, move2), mix(mix(60, 172.5, move1), 213.33, move2)];
  const switched = frame >= L4 + 14; // kid 50 changes team in round 2
  const team = (i: number) => (i <= 1 || (i === 2 && switched) ? 0 : 1);
  const teamsShown = p(frame, L2 + 6, 14);
  const lineOut = p(frame, L6 - 4, 16);

  const mosaics = [
    { data: pearl4, label: "4 colours" },
    { data: pearl8, label: "8 colours" },
    { data: pearl24, label: "24 colours" },
  ];

  return (
    <>
      <SceneTitle step="Step 5 · Teams" title="Choosing the colours" />

      <div style={{ position: "absolute", inset: 0, opacity: 1 - lineOut }}>
        {/* number line from black to white */}
        <div
          style={{
            position: "absolute",
            left: X0,
            top: Y + 70,
            width: LEN,
            height: 18,
            borderRadius: 9,
            background: "linear-gradient(90deg, #000, #fff)",
            border: `2px solid ${C.line}`,
            opacity: p(frame, 4, 16),
          }}
        />
        <div style={{ position: "absolute", left: X0 - 88, top: Y + 60, fontFamily: nunito, fontWeight: 800, fontSize: 28, color: C.muted }}>
          dark
        </div>
        <div style={{ position: "absolute", left: X0 + LEN + 18, top: Y + 60, fontFamily: nunito, fontWeight: 800, fontSize: 28, color: C.muted }}>
          light
        </div>

        {/* kids */}
        {KIDS.map((v, i) => {
          const s = pop(frame, 8 + i * 5);
          const hop = i === 2 && frame >= L4 + 6 && frame < L4 + 26 ? -30 * Math.sin(((frame - (L4 + 6)) / 20) * Math.PI) : 0;
          return (
            <div key={v} style={{ position: "absolute", left: x(v) - 48, top: Y - 48 + hop, scale: String(s) }}>
              <svg width={96} height={96}>
                <circle cx={48} cy={48} r={42} fill={grey(v)} stroke={teamsShown > 0 ? TEAM[team(i)] : "#999"} strokeWidth={4 + 6 * teamsShown} />
                <circle cx={36} cy={42} r={5} fill={v > 128 ? C.ink : "#fff"} />
                <circle cx={60} cy={42} r={5} fill={v > 128 ? C.ink : "#fff"} />
                <path d="M34 60 Q48 72 62 60" stroke={v > 128 ? C.ink : "#fff"} strokeWidth={4} fill="none" strokeLinecap="round" />
              </svg>
              <div style={{ textAlign: "center", fontFamily: nunito, fontWeight: 800, fontSize: 26, color: C.muted, marginTop: 34 }}>{v}</div>
            </div>
          );
        })}

        {/* captains */}
        {captains.map((v, k) => (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x(v) - 4,
              top: Y - 250,
              scale: String(pop(frame, L1 + 6 + k * 10)),
            }}
          >
            <svg width={120} height={180} style={{ overflow: "visible" }}>
              <rect x={0} y={0} width={8} height={170} rx={4} fill={C.ink} />
              <path d="M8 6 L96 34 L8 62 Z" fill={TEAM[k]} />
            </svg>
            <div
              style={{
                position: "absolute",
                left: 16,
                top: -54,
                whiteSpace: "nowrap",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 36,
                color: TEAM[k],
              }}
            >
              Captain {k + 1}: {Math.round(v)}
            </div>
          </div>
        ))}

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 790,
            textAlign: "center",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 46,
            color: C.green,
          }}
        >
          <span style={{ opacity: p(frame, L3 + 10, 12) * (1 - p(frame, L4, 10)), position: "absolute", left: 0, right: 0 }}>
            Captains walk to the middle of their team
          </span>
          <span style={{ opacity: p(frame, L4 + 84, 12) * (1 - p(frame, L5, 10)), position: "absolute", left: 0, right: 0 }}>
            Nobody moves any more ✓
          </span>
          <span style={{ opacity: p(frame, L5, 12), position: "absolute", left: 0, right: 0 }}>
            Our 2 colours:{" "}
            <span style={{ display: "inline-block", width: 60, height: 44, borderRadius: 10, background: grey(30), verticalAlign: "middle" }} />{" "}
            <span style={{ display: "inline-block", width: 60, height: 44, borderRadius: 10, background: grey(213), verticalAlign: "middle", border: `2px solid ${C.line}` }} />
          </span>
        </div>
      </div>

      {/* More captains, more detail (line 7) */}
      {mosaics.map((m, i) => (
        <div
          key={m.label}
          style={{
            position: "absolute",
            left: 200 + i * 540,
            top: 210,
            opacity: p(frame, L6 + 4 + i * 26, 16),
            scale: String(0.9 + 0.1 * p(frame, L6 + 4 + i * 26, 20)),
          }}
        >
          <Mosaic data={m.data} width={440} />
          <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 46, color: C.ink, textAlign: "center", marginTop: 18 }}>
            {m.label}
          </div>
        </div>
      ))}
    </>
  );
};
