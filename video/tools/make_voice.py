"""Synthesize the narration, one WAV per sentence, with a local VoiceStudio server.

Run from video/:  python3 tools/make_voice.py
Needs VoiceStudio on http://localhost:3900 (voice profile, speed, quality steps and
effect preset come from narration.json). Writes public/vo/<scene>-<n>.wav and
src/narration.generated.json (text + duration of every line), which the video
uses to time scenes and captions. Existing WAVs are reused; delete one to redo it.
"""

import json
import subprocess
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
SERVER = "http://localhost:3900/generate"


def synthesize(text, spec, path):
    """One sentence through VoiceStudio's /generate, which applies the effect preset."""
    fields = {
        "text": text,
        "profile_id": spec["voice"],
        "language": "English",
        "speed": spec["speed"],
        "num_step": spec.get("num_step", 32),
        "effect_preset": spec.get("effect_preset", "broadcast"),
        "seed": spec.get("seed", 7),
    }
    args = ["curl", "-sf", "-m", "600", SERVER, "-o", str(path)]
    for key, value in fields.items():
        args += ["--form-string", f"{key}={value}"]
    subprocess.run(args, check=True)


def seconds(path):
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def main():
    spec = json.loads((HERE / "narration.json").read_text())
    out = HERE / "public" / "vo"
    out.mkdir(parents=True, exist_ok=True)
    scenes = []
    for scene in spec["scenes"]:
        lines = []
        for i, text in enumerate(scene["lines"]):
            path = out / f"{scene['id']}-{i + 1}.wav"
            if not path.exists():
                synthesize(text, spec, path)
            lines.append(
                {"text": text, "file": f"vo/{path.name}", "seconds": round(seconds(path), 3)}
            )
            print(f"{path.name:<14} {lines[-1]['seconds']:5.2f}s  {text}", flush=True)
        scenes.append({"id": scene["id"], "lines": lines})
    (HERE / "src" / "narration.generated.json").write_text(json.dumps(scenes, indent=2))
    total = sum(line["seconds"] for s in scenes for line in s["lines"])
    print(f"total speech {total:.1f}s")


if __name__ == "__main__":
    main()
