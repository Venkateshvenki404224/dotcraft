"""Synthesize the narration, one WAV per sentence, with a local VoiceStudio server.

Run from video/:  python3 tools/make_voice.py
Needs VoiceStudio on http://localhost:3900. Writes public/vo/<scene>-<n>.wav and
src/narration.generated.json (text + duration of every line), which the video
uses to time scenes and captions. Existing WAVs are reused; delete one to redo it.
"""

import json
import urllib.request
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
SERVER = "http://localhost:3900/v1/audio/speech"


def synthesize(text, voice, speed, path):
    body = json.dumps(
        {
            "model": "tts-1",
            "voice": voice,
            "input": text,
            "response_format": "wav",
            "num_step": 16,
            "speed": speed,
            "seed": 7,
        }
    ).encode()
    req = urllib.request.Request(SERVER, body, {"content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        path.write_bytes(r.read())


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
                synthesize(text, spec["voice"], spec["speed"], path)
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
