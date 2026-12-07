import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Background, Captions } from "./components/Ui";
import { Average } from "./scenes/Average";
import { Colour } from "./scenes/Colour";
import { Fit } from "./scenes/Fit";
import { Hex } from "./scenes/Hex";
import { Intro } from "./scenes/Intro";
import { KMeans } from "./scenes/KMeans";
import { Outro } from "./scenes/Outro";
import { Pen } from "./scenes/Pen";
import { Share } from "./scenes/Share";
import { SCENES } from "./timeline";

const SCENE_COMPONENTS: Record<string, React.FC> = {
  intro: Intro,
  fit: Fit,
  hex: Hex,
  colour: Colour,
  pen: Pen,
  kmeans: KMeans,
  average: Average,
  share: Share,
  outro: Outro,
};

/** Fades each scene in and out so cuts feel soft. */
const SceneFade: React.FC<{ duration: number; children: React.ReactNode }> = ({ duration, children }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10, duration - 12, duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

/**
 * "How DotCraft uses maths": a narrated explainer for children.
 * Scene timing comes from the length of each recorded sentence (timeline.ts).
 */
export const Explainer: React.FC = () => {
  return (
    <AbsoluteFill>
      <Background />

      {SCENES.map((scene) => {
        const Component = SCENE_COMPONENTS[scene.id];
        return (
          <Sequence key={scene.id} name={`Scene: ${scene.id}`} from={scene.from} durationInFrames={scene.duration}>
            <SceneFade duration={scene.duration}>
              <Component />
            </SceneFade>
          </Sequence>
        );
      })}

      <Captions />

      {/*
        The whole soundtrack (voice, music bed, page turns and dings) is one
        pre-mixed file made by tools/mix_audio.py from this same timeline.
      */}
      <Audio name="Soundtrack" src={staticFile("soundtrack.wav")} />
    </AbsoluteFill>
  );
};
