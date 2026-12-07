import narration from "./narration.generated.json";

/**
 * The film is timed by its voice-over. Each scene starts with a short lead-in,
 * plays its sentences one after another with a small breath between them, and
 * ends with a tail so the last picture can be seen before the next scene.
 */
export const FPS = 30;
const LEAD = 14;
const GAP = 10;
const TAIL: Record<string, number> = { outro: 110, kmeans: 50, share: 40 };

export type Line = {
  text: string;
  file: string;
  seconds: number;
  /** Start frame, relative to the scene. */
  from: number;
  frames: number;
};

export type SceneTiming = {
  id: string;
  from: number;
  duration: number;
  lines: Line[];
};

let cursor = 0;
export const SCENES: SceneTiming[] = narration.map((s) => {
  let t = LEAD;
  const lines = s.lines.map((l) => {
    const frames = Math.ceil(l.seconds * FPS);
    const line = { ...l, from: t, frames };
    t += frames + GAP;
    return line;
  });
  const duration = t - GAP + (TAIL[s.id] ?? 26);
  const scene = { id: s.id, from: cursor, duration, lines };
  cursor += duration;
  return scene;
});

export const TOTAL_FRAMES = cursor;

export const getScene = (id: string): SceneTiming => {
  const found = SCENES.find((s) => s.id === id);
  if (!found) {
    throw new Error(`No scene ${id}`);
  }
  return found;
};

/** Start frames of a scene's lines, for cueing animations to the voice. */
export const cues = (id: string) => getScene(id).lines.map((l) => l.from);
