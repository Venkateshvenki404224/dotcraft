# DotCraft maths video

The source of [How maths makes dot art](../.github/video/how-dotcraft-uses-maths.mp4), a narrated explainer for children. It is built with [Remotion](https://www.remotion.dev/) (React → video).

Every mosaic, count and colour distance in the video is exported from the real DotCraft engine, so the film always shows what the app actually does.

## Render

```bash
cd video
npm install
python3 tools/make_music.py   # writes public/music.wav
python3 tools/mix_audio.py    # writes public/soundtrack.wav (needs numpy; both files are not committed)
npm run render                # → ../.github/video/how-dotcraft-uses-maths.mp4
npm run poster                # → ../.github/video/poster.png
npx remotion studio           # preview and scrub in the browser
```

Low on disk space? Remotion's audio step needs a few hundred MB of temporary files. Render the picture with `--muted`, then add `public/soundtrack.wav` with ffmpeg (`-c:v copy -c:a aac`).

The narrator is VoiceStudio's "The Storyteller" voice profile, recorded with 32 quality steps and the "broadcast" effect preset (see `narration.json`).

## What is where

| Path | What it is |
| --- | --- |
| `narration.json` | The script: every spoken line, scene by scene. |
| `src/narration.generated.json` | The script plus each recording's length. Scene timing follows the voice. |
| `src/timeline.ts` | Turns line lengths into frames (30 fps). |
| `src/scenes/` | One file per scene: Intro, Fit, Hex, Colour, Pen, KMeans, Average, Share, Outro. |
| `src/data/` | Mosaics and numbers exported from the DotCraft engine. |
| `public/vo/` | The voice-over, one WAV per line. |
| `public/sfx/` | Page-turn and ding sounds. |
| `tools/export_data.py` | Re-exports `src/data/` from the engine. Run from the repo root: `PYTHONPATH=backend .venv/bin/python video/tools/export_data.py`. |
| `tools/make_voice.py` | Re-records the voice-over through a local OpenAI-compatible TTS server (`/v1/audio/speech`) and rewrites `src/narration.generated.json`. |
| `tools/make_music.py` | Generates the soft background music. |
| `tools/mix_audio.py` | Mixes voice, music and sound effects into `public/soundtrack.wav`, on the same timeline as `src/timeline.ts`. One pre-mixed track keeps rendering light: Remotion would otherwise write a full-length temporary WAV for each of the ~90 clips. |

## Changing the script

1. Edit `narration.json`.
2. Run `python3 tools/make_voice.py` with a TTS server running.
3. Run `python3 tools/mix_audio.py`, then render again. Scenes stretch or shrink to fit the new recordings.

The visuals of a scene are timed to its lines (`cues("scene")` in each scene file), so if you add or remove a line, check that scene's file too.
