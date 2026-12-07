import { interpolate, useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { Pop, SceneTitle } from "../components/Ui";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const S = 40; // pixels per millimetre
const X0 = 360;
const Y0 = 300;
const WIDTH = 30;
const D = 5;
const PITCH = 5.5;
const N = Math.floor((WIDTH - D) / PITCH) + 1; // 5
const SPARE = WIDTH - (D + (N - 1) * PITCH); // 3 mm

/** Scene 2: how many circles fit in a row (the fence-post idea). */
export const Fit: React.FC = () => {
  const frame = useCurrentFrame();
  const [, L1, L2, L3, L4] = cues("fit");
  const shift = interpolate(p(frame, L4 + 10, 30), [0, 1], [0, (SPARE / 2) * S]);
  const fenceOut = p(frame, L3, 16);
  const stripH = D * S + 40;

  const label = (x: number, y: number, w: number, text: string, colour: string, at: number) => (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: p(frame, at, 14) }}>
      <div style={{ height: 4, background: colour, borderRadius: 2 }} />
      <div
        style={{
          fontFamily: nunito,
          fontWeight: 800,
          fontSize: 30,
          color: colour,
          textAlign: "center",
          marginTop: 8,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </div>
  );

  return (
    <>
      <SceneTitle step="Step 1 · Counting" title="How many circles fit?" />

      {/* The 30 mm strip */}
      <div
        style={{
          position: "absolute",
          left: X0,
          top: Y0,
          width: WIDTH * S,
          height: stripH,
          background: "#fff",
          border: `3px solid ${C.line}`,
          borderRadius: 16,
          opacity: p(frame, 4, 14),
        }}
      />
      {[0, 1].map((side) => (
        <div
          key={side}
          style={{
            position: "absolute",
            left: side === 0 ? X0 : X0 + (WIDTH - SPARE / 2) * S,
            top: Y0,
            width: (SPARE / 2) * S,
            height: stripH,
            background: "rgba(214,110,40,0.22)",
            borderRadius: side === 0 ? "16px 0 0 16px" : "0 16px 16px 0",
            opacity: p(frame, L4 + 26, 16),
          }}
        />
      ))}
      {label(X0, Y0 - 70, WIDTH * S, "30 mm", C.muted, 6)}

      {Array.from({ length: N }, (_, i) => {
        const cx = X0 + (D / 2 + i * PITCH) * S + shift;
        const s = pop(frame, L1 + i * 9);
        const counted = frame >= L3 + 30 + i * 12;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx - (D * S) / 2,
              top: Y0 + 20,
              width: D * S,
              height: D * S,
              borderRadius: "50%",
              background: counted ? "#E8F1EA" : "#fff",
              border: `6px solid ${C.green}`,
              boxSizing: "border-box",
              scale: String(s),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: fredoka,
              fontWeight: 700,
              fontSize: 80,
              color: C.green,
            }}
          >
            {counted ? i + 1 : ""}
          </div>
        );
      })}
      {label(X0 + shift, Y0 + stripH + 24, D * S, "5 mm circle", C.green, L1 + 14)}
      {label(X0 + D * S + shift, Y0 + stripH + 24, 0.5 * S, "", C.orange, L1 + 30)}
      <div
        style={{
          position: "absolute",
          left: X0 + D * S + shift + 34,
          top: Y0 + stripH + 20,
          fontFamily: nunito,
          fontWeight: 800,
          fontSize: 30,
          color: C.orange,
          opacity: p(frame, L1 + 30, 14),
        }}
      >
        ← 0.5 mm gap
      </div>

      {/* Fence: 5 posts, 4 panels (line 3) */}
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 1 - fenceOut }}>
        {Array.from({ length: N - 1 }, (_, i) => (
          <div
            key={`panel${i}`}
            style={{
              position: "absolute",
              left: X0 + (D / 2 + i * PITCH) * S,
              top: 690,
              width: PITCH * S,
              height: 26,
              background: "#C9905E",
              borderRadius: 6,
              boxShadow: "0 50px 0 #C9905E",
              opacity: p(frame, L2 + 30 + i * 6, 12),
            }}
          />
        ))}
        {Array.from({ length: N }, (_, i) => (
          <div
            key={`post${i}`}
            style={{
              position: "absolute",
              left: X0 + (D / 2 + i * PITCH) * S - 16,
              top: 650,
              width: 32,
              height: 140,
              background: "#8B5A35",
              borderRadius: "16px 16px 6px 6px",
              scale: String(pop(frame, L2 + 8 + i * 5)),
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            left: X0,
            top: 815,
            width: WIDTH * S,
            textAlign: "center",
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 36,
            color: C.ink,
            opacity: p(frame, L2 + 50, 14),
          }}
        >
          <span style={{ color: "#8B5A35" }}>5 posts</span> need only <span style={{ color: "#C9905E" }}>4 panels</span>
        </div>
      </div>

      {/* The sum (line 4) */}
      <Pop at={L3 + 20} style={{ left: 330, top: 680, width: 1260 }}>
        <div
          style={{
            background: "#fff",
            borderRadius: 28,
            padding: "26px 40px",
            boxShadow: "0 16px 44px rgba(31,42,48,0.12)",
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 50,
            color: C.ink,
            textAlign: "center",
          }}
        >
          1 circle + <span style={{ color: C.orange }}>(30 − 5) ÷ 5.5 = 4.5 → 4 steps</span> ={" "}
          <span style={{ color: C.green }}>5 circles</span>
        </div>
      </Pop>
      <Pop at={L4 + 30} style={{ left: 330, top: 820, width: 1260 }}>
        <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 34, color: C.orange, textAlign: "center" }}>
          3 mm left over → 1.5 mm on each side
        </div>
      </Pop>
    </>
  );
};
