import { Easing, interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** 0 → 1 between `start` and `start + duration`, eased. */
export const p = (frame: number, start: number, duration = 18, easing = easeOut) =>
  interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing });

/** Linear mix of two numbers. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A soft "pop": overshoots a little, then settles. */
export const pop = (frame: number, start: number, duration = 16) =>
  interpolate(frame, [start, start + duration * 0.6, start + duration], [0, 1.12, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });

/** Fade in at `start`, fade out at `end`. */
export const visible = (frame: number, start: number, end: number, fade = 12) =>
  interpolate(frame, [start, start + fade, end - fade, end], [0, 1, 1, 0], clamp);

export const grey = (v: number) => {
  const c = Math.round(Math.max(0, Math.min(255, v)));
  return `rgb(${c},${c},${c})`;
};
