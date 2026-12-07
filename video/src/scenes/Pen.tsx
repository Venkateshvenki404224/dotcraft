import { Img, staticFile, useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { SceneTitle } from "../components/Ui";
import facts from "../data/facts.json";
import { C, fredoka, nunito } from "../theme";
import { cues } from "../timeline";

const CHEEK = { x: 150, y: 260, w: 400 }; // the painting
const SPOT = { x: 0.34, y: 0.5 }; // where her cheek is, as a fraction of the painting
const BIG = { x: 420, y: 760, r: 110 }; // the enlarged circle
const PENS_X = 820;
const PEN_GAP = 205;

const Marker: React.FC<{ colour: string }> = ({ colour }) => (
  <svg width={110} height={300} viewBox="0 0 110 300">
    <rect x={15} y={0} width={80} height={70} rx={18} fill={colour} />
    <rect x={10} y={70} width={90} height={170} rx={22} fill="#fff" stroke="#D8D3C5" strokeWidth={4} />
    <rect x={10} y={130} width={90} height={50} fill={colour} />
    <path d="M25 238 L85 238 L66 286 Q55 298 44 286 Z" fill={colour} />
  </svg>
);

/** Scene 5: the nearest pen (smallest ΔE) colours the circle. */
export const Pen: React.FC = () => {
  const frame = useCurrentFrame();
  const [L0, L1, L2] = cues("pen");
  const winner = facts.pens.reduce((a, b) => (a.deltaE < b.deltaE ? a : b));
  const imgH = CHEEK.w * (1516 / 1280);
  const spot = { x: CHEEK.x + SPOT.x * CHEEK.w, y: CHEEK.y + SPOT.y * imgH };

  return (
    <>
      <SceneTitle step="Step 4 · Picking" title="Which pen is closest?" />
      <Img
        src={staticFile("img/pearl-earring.jpg")}
        style={{
          position: "absolute",
          left: CHEEK.x,
          top: CHEEK.y,
          width: CHEEK.w,
          borderRadius: 16,
          opacity: p(frame, L0, 16) * (1 - 0.55 * p(frame, L0 + 40, 20)),
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle cx={spot.x} cy={spot.y} r={26} fill="none" stroke={C.orange} strokeWidth={6} opacity={p(frame, L0 + 20, 12)} />
        <line
          x1={spot.x}
          y1={spot.y + 26}
          x2={BIG.x}
          y2={BIG.y - BIG.r}
          stroke={C.orange}
          strokeWidth={5}
          strokeDasharray="12 10"
          opacity={p(frame, L0 + 30, 14)}
        />
        {facts.pens.map((pen, i) => {
          const tx = PENS_X + i * PEN_GAP + 55;
          const draw = p(frame, L1 + 6 + i * 8, 20);
          return (
            <line
              key={pen.name}
              x1={BIG.x + BIG.r}
              y1={BIG.y}
              x2={BIG.x + BIG.r + (tx - BIG.x - BIG.r) * draw}
              y2={BIG.y + (690 - BIG.y) * draw}
              stroke={pen.name === winner.name && frame > L2 ? C.green : "#B9B4A6"}
              strokeWidth={pen.name === winner.name && frame > L2 ? 8 : 4}
              strokeDasharray="10 10"
            />
          );
        })}
        <circle
          cx={BIG.x}
          cy={BIG.y}
          r={BIG.r * pop(frame, L0 + 34)}
          fill={facts.cheek}
          stroke={C.ink}
          strokeWidth={5}
        />
      </svg>

      {facts.pens.map((pen, i) => {
        const isWinner = pen.name === winner.name;
        const won = p(frame, L2, 14);
        const s = pop(frame, L0 + 10 + i * 5) * (isWinner ? 1 + 0.15 * won : 1);
        const show = p(frame, L1 + 14 + i * 8, 20);
        return (
          <div
            key={pen.name}
            style={{
              position: "absolute",
              left: PENS_X + i * PEN_GAP,
              top: 230,
              width: 110,
              textAlign: "center",
              scale: String(s),
              opacity: isWinner ? 1 : 1 - 0.55 * won,
            }}
          >
            <Marker colour={pen.hex} />
            <div style={{ fontFamily: nunito, fontWeight: 800, fontSize: 30, color: C.ink, marginTop: 8 }}>{pen.name}</div>
            <div
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 40,
                color: isWinner && won > 0 ? C.green : C.muted,
                opacity: show,
                whiteSpace: "nowrap",
                marginLeft: -40,
                width: 190,
              }}
            >
              {(pen.deltaE * show).toFixed(1)}
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: PENS_X,
          top: 172,
          width: 5 * PEN_GAP - 95,
          textAlign: "center",
          fontFamily: nunito,
          fontWeight: 800,
          fontSize: 30,
          color: C.muted,
          opacity: p(frame, L1 + 50, 14),
        }}
      >
        distance on the eye ruler (smaller = closer)
      </div>
      <div
        style={{
          position: "absolute",
          left: PENS_X + 4 * PEN_GAP - 80,
          top: 740,
          width: 270,
          textAlign: "center",
          fontFamily: fredoka,
          fontWeight: 700,
          fontSize: 64,
          color: C.green,
          scale: String(pop(frame, L2 + 4, 18)),
        }}
      >
        ★ Winner!
      </div>
    </>
  );
};
