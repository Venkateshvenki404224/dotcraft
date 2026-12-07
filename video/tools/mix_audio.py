"""Mix the whole soundtrack into one file: public/soundtrack.wav.

Run from video/:  python3 tools/mix_audio.py   (needs numpy)

The film plays this single track instead of ~90 separate clips. Remotion mixes
every clip as a full-length temporary WAV, which needs several GB of free disk;
one pre-mixed track renders anywhere.

Timing mirrors src/timeline.ts (FPS, LEAD, GAP, TAIL). Change both together.
"""

import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
RATE = 48_000
FPS = 30
LEAD = 14
GAP = 10
TAIL = {"outro": 110, "kmeans": 50, "share": 40}

VOICE_LEVEL_DB = -16.0  # every sentence is levelled to this loudness (speech parts only)
MUSIC_VOLUME = 0.11
PAGE_TURN_VOLUME = 0.12
DING_VOLUME = 0.16


def load(path: Path) -> np.ndarray:
    """Read a 16-bit WAV as mono float32 at RATE."""
    with wave.open(str(path)) as w:
        rate, channels = w.getframerate(), w.getnchannels()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
    if channels > 1:
        data = data.reshape(-1, channels).mean(axis=1)
    if rate != RATE:
        n = int(round(len(data) * RATE / rate))
        data = np.interp(np.linspace(0, len(data) - 1, n), np.arange(len(data)), data).astype(np.float32)
    return data


def level(clip: np.ndarray, target_db: float) -> np.ndarray:
    """Scale a voice clip so its speech (ignoring silences) has the target RMS level."""
    speech = clip[np.abs(clip) > 0.01]
    if len(speech) == 0:
        return clip
    rms_db = 20 * np.log10(np.sqrt(np.mean(speech**2)))
    return clip * 10 ** ((target_db - rms_db) / 20)


def frames_to_samples(frames: float) -> int:
    return int(round(frames * RATE / FPS))


def timeline():
    """Scene and line start frames, exactly as src/timeline.ts computes them."""
    narration = json.loads((ROOT / "src" / "narration.generated.json").read_text())
    scenes, cursor = [], 0
    for s in narration:
        t, lines = LEAD, []
        for line in s["lines"]:
            frames = int(np.ceil(line["seconds"] * FPS))
            lines.append({**line, "from": t, "frames": frames})
            t += frames + GAP
        duration = t - GAP + TAIL.get(s["id"], 26)
        scenes.append({"id": s["id"], "from": cursor, "duration": duration, "lines": lines})
        cursor += duration
    return scenes, cursor


def main() -> None:
    scenes, total_frames = timeline()
    by_id = {s["id"]: s for s in scenes}
    out = np.zeros(frames_to_samples(total_frames), dtype=np.float32)

    def place(clip: np.ndarray, frame: int, volume: float, max_frames: int | None = None) -> None:
        start = frames_to_samples(frame)
        if max_frames is not None:
            clip = clip[: frames_to_samples(max_frames)]
        clip = clip[: max(0, len(out) - start)]
        out[start : start + len(clip)] += clip * volume

    # Music bed: fade in over 20 frames, fade out over the last 90.
    music = load(PUBLIC / "music.wav")[: len(out)]
    t = np.arange(len(music)) / RATE * FPS
    envelope = np.interp(t, [0, 20, total_frames - 90, total_frames], [0, MUSIC_VOLUME, MUSIC_VOLUME, 0])
    out[: len(music)] += music * envelope

    # Voice-over, one recording per sentence.
    for scene in scenes:
        for line in scene["lines"]:
            place(level(load(PUBLIC / line["file"]), VOICE_LEVEL_DB), scene["from"] + line["from"], 1.0, line["frames"] + 8)

    # Page turn at each new scene.
    page = load(PUBLIC / "sfx" / "page-turn.wav")
    for scene in scenes[1:]:
        place(page, scene["from"], PAGE_TURN_VOLUME, 30)

    # Dings on the "aha" moments (same cues as src/Explainer.tsx).
    def at(scene_id: str, line: int) -> int:
        scene = by_id[scene_id]
        return scene["from"] + scene["lines"][line]["from"]

    ding = load(PUBLIC / "sfx" / "ding.wav")
    for frame in (at("hex", 4) + 6, at("pen", 2) + 4, at("kmeans", 5), at("share", 4) + 50):
        place(ding, frame, DING_VOLUME, 60)

    peak = float(np.abs(out).max())
    if peak > 0.98:
        out *= 0.98 / peak
    pcm = (out * 32767).astype("<i2")
    with wave.open(str(PUBLIC / "soundtrack.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    print(f"public/soundtrack.wav: {len(out) / RATE:.1f} s ({total_frames} frames), peak {peak:.2f}")


if __name__ == "__main__":
    main()
