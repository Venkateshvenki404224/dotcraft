import { AbsoluteFill, Img, staticFile } from "remotion";
import { Background } from "./components/Ui";
import { Mosaic } from "./components/Mosaic";
import pearl from "./data/pearl-24.json";
import { C, fredoka, nunito } from "./theme";
import { TOTAL_FRAMES, FPS } from "./timeline";

const minutes = Math.round((TOTAL_FRAMES / FPS / 60) * 2) / 2;

/** README thumbnail: painting → dots, the title and a big play button. */
export const Poster: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <div style={{ position: "absolute", left: 120, top: 150 }}>
      <div
        style={{
          fontFamily: nunito,
          fontWeight: 800,
          fontSize: 32,
          letterSpacing: 2,
          color: C.green,
          textTransform: "uppercase",
        }}
      >
        DotCraft explains · video
      </div>
      <div
        style={{
          fontFamily: fredoka,
          fontWeight: 700,
          fontSize: 112,
          lineHeight: 1.0,
          color: C.ink,
          marginTop: 16,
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
          fontSize: 38,
          color: C.muted,
          marginTop: 30,
          width: 760,
        }}
      >
        Fences, oranges, team captains and fair votes: the maths behind
        DotCraft, told for curious 10-year-olds.
      </div>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 22,
          marginTop: 50,
          background: C.orange,
          color: "#fff",
          borderRadius: 999,
          padding: "20px 44px 20px 26px",
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 44,
          boxShadow: "0 16px 40px rgba(214,110,40,0.35)",
        }}
      >
        <svg width={64} height={64} viewBox="0 0 64 64">
          <circle cx={32} cy={32} r={32} fill="#fff" />
          <path d="M25 18 L48 32 L25 46 Z" fill={C.orange} />
        </svg>
        Watch · {String(minutes).replace(".5", "½")} min · with sound
      </div>
    </div>
    <div style={{ position: "absolute", left: 1010, top: 150, width: 300 }}>
      <Img
        src={staticFile("img/pearl-earring.jpg")}
        style={{
          width: 300,
          borderRadius: 16,
          boxShadow: "0 18px 50px rgba(31,42,48,0.18)",
        }}
      />
    </div>
    <div style={{ position: "absolute", left: 1235, top: 300 }}>
      <Mosaic data={pearl} width={560} />
    </div>
  </AbsoluteFill>
);
