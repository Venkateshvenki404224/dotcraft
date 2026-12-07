import { interpolate, useCurrentFrame } from "remotion";
import { easeInOut, mix, p, pop } from "../anim";
import { Pop, SceneTitle } from "../components/Ui";
import facts from "../data/facts.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const S = 13; // pixels per millimetre
const BOX = 40; // mm
const BX = 150;
const BY = 250;
const PITCH = 5.5;
const D = 5;
const HEX_STEP = PITCH * (Math.sqrt(3) / 2);

/** Scene 3: shifting every other row (the honeycomb) and Pythagoras. */
export const Hex: React.FC = () => {
  const frame = useCurrentFrame();
  const [, L1, L2, L3, L4] = cues("hex");
  const t = p(frame, L2 + 10, 50, easeInOut);
  const orange = p(frame, L1, 20);
  const step = mix(PITCH, HEX_STEP, t);
  const count = Math.round(mix(49, 52, t));

  const circles: { x: number; y: number; o: number; key: string }[] = [];
  for (let r = 0; r < 8; r++) {
    const shifted = r % 2 === 1;
    for (let c = 0; c < 7; c++) {
      let o = 1;
      if (r === 7) o = interpolate(t, [0.75, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      if (shifted && c === 6) o = 1 - interpolate(t, [0.1, 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      circles.push({ x: D / 2 + c * PITCH + (shifted ? (PITCH / 2) * t : 0), y: D / 2 + r * step, o, key: `${r}-${c}` });
    }
  }

  const tri = { x: 1240, y: 300, s: 300 };
  const h = (tri.s * Math.sqrt(3)) / 2;

  return (
    <>
      <SceneTitle step="Step 2 · Shapes" title="The honeycomb trick" />

      <div
        style={{
          position: "absolute",
          left: BX,
          top: BY,
          width: BOX * S + 20,
          height: BOX * S + 20,
          background: "#fff",
          borderRadius: 20,
          border: `3px solid ${C.line}`,
          overflow: "hidden",
          opacity: p(frame, 4, 14),
        }}
      >
        {circles.map((c, i) => (
          <div
            key={c.key}
            style={{
              position: "absolute",
              left: 10 + (c.x - D / 2) * S,
              top: 10 + (c.y - D / 2) * S,
              width: D * S,
              height: D * S,
              borderRadius: "50%",
              boxSizing: "border-box",
              border: `3px solid ${orange > 0.5 ? "#C2561A" : C.green}`,
              background: `radial-gradient(circle at 35% 30%, rgba(255,214,140,${orange}) 0%, rgba(240,140,40,${orange}) 45%, rgba(214,100,25,${orange}) 100%), #fff`,
              opacity: c.o,
              scale: String(pop(frame, 6 + (i % 7) * 2 + Math.floor(i / 7) * 3)),
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: BX,
          top: BY + BOX * S + 40,
          width: BOX * S + 20,
          textAlign: "center",
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 54,
          color: t > 0.98 ? C.orange : C.ink,
        }}
      >
        {count} circles
      </div>
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 520,
          fontFamily: nunito,
          fontWeight: 800,
          fontSize: 34,
          color: C.orange,
          width: 360,
          opacity: p(frame, L1 + 10, 16) * (1 - p(frame, L3, 12)),
        }}
      >
        Stacked like oranges
        <br />
        at a fruit shop 🍊
      </div>

      {/* Triangle and Pythagoras (line 4) */}
      <svg
        width={760}
        height={460}
        style={{ position: "absolute", left: 1050, top: 210, opacity: p(frame, L3, 16), overflow: "visible" }}
      >
        {[
          [tri.x - 1050, tri.y - 210 + h],
          [tri.x - 1050 + tri.s, tri.y - 210 + h],
          [tri.x - 1050 + tri.s / 2, tri.y - 210],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={tri.s / 2 * (5 / 5.5)} fill="rgba(240,140,40,0.18)" stroke="#E2A06A" strokeWidth={4} />
        ))}
        <polygon
          points={`${tri.x - 1050},${tri.y - 210 + h} ${tri.x - 1050 + tri.s},${tri.y - 210 + h} ${tri.x - 1050 + tri.s / 2},${tri.y - 210}`}
          fill="none"
          stroke={C.green}
          strokeWidth={7}
          strokeLinejoin="round"
          strokeDasharray={1000}
          strokeDashoffset={1000 * (1 - p(frame, L3 + 6, 40))}
        />
        <line
          x1={tri.x - 1050 + tri.s / 2}
          y1={tri.y - 210}
          x2={tri.x - 1050 + tri.s / 2}
          y2={tri.y - 210 + h}
          stroke={C.orange}
          strokeWidth={6}
          strokeDasharray="14 10"
          opacity={p(frame, L3 + 40, 14)}
        />
        <text x={tri.x - 1050 + 40} y={tri.y - 210 + h / 2} fontFamily={fredoka} fontWeight={700} fontSize={48} fill={C.green}>
          s
        </text>
        <text x={tri.x - 1050 + tri.s / 2 + 18} y={tri.y - 210 + h / 2 + 30} fontFamily={fredoka} fontWeight={700} fontSize={48} fill={C.orange} opacity={p(frame, L3 + 40, 14)}>
          h
        </text>
      </svg>
      <Pop at={L3 + 60} style={{ left: 1110, top: 650, width: 640 }}>
        <div
          style={{
            background: "#fff",
            borderRadius: 26,
            padding: "22px 30px",
            boxShadow: "0 16px 44px rgba(31,42,48,0.12)",
            textAlign: "center",
          }}
        >
          <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 30, color: C.muted }}>Pythagoras says</div>
          <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 50, color: C.orange }}>h = s × √3 ÷ 2</div>
          <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 30, color: C.ink }}>rows are 13% closer</div>
        </div>
      </Pop>
      <Pop at={L4 + 6} style={{ left: 760, top: 370, width: 320 }}>
        <div
          style={{
            background: C.green,
            color: "#fff",
            borderRadius: 26,
            padding: "14px 20px",
            textAlign: "center",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 38,
            lineHeight: 1.15,
          }}
        >
          A5 page
          <br />
          {facts.a5.square} → {facts.a5.hex.toLocaleString("en-US")}
          <div style={{ fontSize: 54, color: C.lime }}>+{facts.a5.hex - facts.a5.square}!</div>
        </div>
      </Pop>
    </>
  );
};
