import { Composition, Still } from "remotion";
import { Explainer } from "./Explainer";
import { Poster } from "./Poster";
import { FPS, TOTAL_FRAMES } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MathsExplainer"
        component={Explainer}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Still id="Poster" component={Poster} width={1920} height={1080} />
    </>
  );
};
