import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { p, pop } from "../anim";
import { C, fredoka, nunito } from "../theme";
import { SCENES } from "../timeline";

/** Warm paper with a faint dot grid: the whole film sits on it. */
export const Background: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: C.paper,
      backgroundImage: "radial-gradient(rgba(54,95,72,0.10) 2.2px, transparent 2.4px)",
      backgroundSize: "34px 34px",
    }}
  />
);

/** The step chip and title in the top-left of each scene. */
export const SceneTitle: React.FC<{ step?: string; title: string; colour?: string }> = ({
  step,
  title,
  colour = C.green,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 110,
        top: 64,
        opacity: p(frame, 2, 16),
        translate: `0px ${interpolate(p(frame, 2, 20), [0, 1], [24, 0])}px`,
      }}
    >
      {step ? (
        <div
          style={{
            display: "inline-block",
            fontFamily: nunito,
            fontWeight: 800,
            fontSize: 26,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            color: "#fff",
            background: colour,
            padding: "6px 18px",
            borderRadius: 999,
            marginBottom: 12,
          }}
        >
          {step}
        </div>
      ) : null}
      <div style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 64, color: C.ink, lineHeight: 1.05 }}>
        {title}
      </div>
    </div>
  );
};

/** A rounded white card. */
export const Card: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      position: "absolute",
      background: C.card,
      borderRadius: 32,
      boxShadow: "0 16px 44px rgba(31,42,48,0.12)",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Big friendly text that pops in at `at`. */
export const Pop: React.FC<{
  at: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ at, style, children }) => {
  const frame = useCurrentFrame();
  const s = pop(frame, at);
  return (
    <div style={{ position: "absolute", scale: String(s), opacity: Math.min(1, s * 1.5), ...style }}>
      {children}
    </div>
  );
};

/** Subtitles: the sentence being spoken, in a pill at the bottom. */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  for (const scene of SCENES) {
    for (const line of scene.lines) {
      const start = scene.from + line.from;
      const end = start + line.frames + 6;
      if (frame >= start - 4 && frame < end) {
        const o = interpolate(frame, [start - 4, start + 4, end - 6, end], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 44,
              display: "flex",
              justifyContent: "center",
              opacity: o,
            }}
          >
            <div
              style={{
                maxWidth: 1500,
                textAlign: "center",
                fontFamily: nunito,
                fontWeight: 700,
                fontSize: 38,
                lineHeight: 1.3,
                color: "#fff",
                background: "rgba(31,42,48,0.86)",
                padding: "14px 34px",
                borderRadius: 24,
              }}
            >
              {line.text}
            </div>
          </div>
        );
      }
    }
  }
  return null;
};
