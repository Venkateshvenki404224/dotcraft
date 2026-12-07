"""A soft, friendly music bed for the explainer, generated in code so it is licence-free.

Run from video/:  python3 tools/make_music.py [seconds]
Writes public/music.wav. The video fades it out at the end, so it only needs
to be at least as long as the film (default 240 s).
"""

import math
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
BPM = 92.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 240.0
N = int(SR * DUR)
OUT = Path(__file__).resolve().parents[1] / "public" / "music.wav"

# I - V - vi - IV in C major, one bar each: bright and calm.
CHORDS = [
    [261.63, 329.63, 392.00],  # C
    [246.94, 293.66, 392.00],  # G/B
    [220.00, 261.63, 329.63],  # Am
    [220.00, 261.63, 349.23],  # F/A
]
ROOTS = [130.81, 123.47, 110.00, 87.31]

mix = np.zeros(N)


def add(start, length, freq, gain, attack, harmonics=(1.0,), decay=None):
    a = int(start * SR)
    b = min(N, int((start + length) * SR))
    if b <= a:
        return
    t = np.arange(b - a) / SR
    tone = sum(h * np.sin(2 * math.pi * freq * (k + 1) * t) for k, h in enumerate(harmonics))
    env = np.minimum(1.0, t / attack)
    if decay:
        env *= np.exp(-t / decay)
    else:  # swell and release over the note
        env *= np.minimum(1.0, (length - t) / (length * 0.45))
    mix[a:b] += tone * env * gain


bar = 0
while bar * BAR < DUR:
    start = bar * BAR
    chord, root = CHORDS[bar % 4], ROOTS[bar % 4]
    for f in chord:  # warm pad
        for detune in (0.998, 1.002):
            add(start, BAR * 1.05, f * detune, 0.05, 0.6, (1.0, 0.25, 0.08))
    add(start, BAR, root, 0.16, 0.05, (1.0, 0.15))  # soft bass
    pattern = [0, 1, 2, 1, 0, 2, 1, 2]  # music-box plucks on eighth notes
    for i, idx in enumerate(pattern):
        if bar % 8 < 2 and i % 2:  # leave space now and then
            continue
        add(start + i * BEAT / 2, 0.9, chord[idx] * 2, 0.06, 0.004, (1.0, 0.3, 0.1), decay=0.28)
    bar += 1

delay = int(0.013 * SR)
left = mix
right = np.concatenate([np.zeros(delay), mix[:-delay]]) * 0.85 + mix * 0.15
peak = max(np.abs(left).max(), np.abs(right).max())
left, right = left / peak * 0.8, right / peak * 0.8
fade = int(1.5 * SR)
for ch in (left, right):
    ch[:fade] *= np.linspace(0, 1, fade)
    ch[-fade:] *= np.linspace(1, 0, fade)

stereo = np.empty(N * 2, dtype=np.int16)
stereo[0::2] = np.clip(left, -1, 1) * 32767
stereo[1::2] = np.clip(right, -1, 1) * 32767
with wave.open(str(OUT), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(stereo.tobytes())
print(f"{OUT.name}  {DUR:.0f}s  {BPM:.0f} BPM")
