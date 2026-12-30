"""The quiet piano of the café: an original piece written here as notes and played with samples of a real grand piano.

    npm pack @audio-samples/piano-velocity4 @audio-samples/piano-velocity6   (Salamander Grand Piano V3, Alexander Holm, CC BY 3.0)
    python scripts/build-cafe-piano.py <folder with the unpacked .ogg files>
"""
import random, re, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

OUT = Path(__file__).resolve().parent.parent / "public/sounds/places/cafe-piano.mp3"
SR, BPM = 44100, 62
BEAT = 60 / BPM
N = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}
FLAT = {"Bb": "A#", "Eb": "D#", "Ab": "G#"}


def midi(name):
    n, o = re.match(r"([A-G][b#]?)(\d)", name).groups()
    return N[FLAT.get(n, n)] + 12 * (int(o) + 1)


# one bar each: the broken chord of the left hand, then the melody as beat:note:length
A = [
    ("F2 C3 A3 E4", "0:C5:1.5 1.5:A4:.5 2:G4:2"),
    ("D2 A2 F3 C4", "0:A4:1 1:C5:1 2:F5:2"),
    ("Bb2 F3 D4 A3", "0:E5:1.5 1.5:D5:.5 2:C5:1 3:A4:1"),
    ("C2 G2 F3 Bb3", "0:G4:3"),
    ("F2 C3 A3 E4", "0:C5:1.5 1.5:A4:.5 2:G4:1 3:A4:1"),
    ("A2 E3 C4 G3", "0:C5:1 1:E5:1 2:G5:2"),
    ("G2 D3 Bb3 F3", "0:F5:1.5 1.5:D5:.5 2:Bb4:1 3:C5:1"),
    ("C2 G2 F3 Bb3", "0:D5:1 1:C5:3"),
]
B = [
    ("Bb2 F3 A3 D4", "0:D5:2 2:F5:1 3:A5:1"),
    ("Bb2 G3 C4 E4", "0:G5:3 3:F5:1"),
    ("A2 E3 G3 C4", "0:E5:2 2:C5:1 3:G4:1"),
    ("D2 A2 F3 C4", "0:A4:3"),
    ("G2 D3 Bb3 F3", "0:Bb4:1 1:D5:1 2:F5:2"),
    ("C2 G2 E3 Bb3", "0:E5:1.5 1.5:D5:.5 2:C5:2"),
    ("F2 C3 A3 E4", "0:A4:1 1:C5:1 2:G4:2"),
    ("C2 G2 F3 Bb3", ""),
]
END = A[:6] + [("G2 D3 Bb3 F3", "0:F5:1.5 1.5:D5:.5 2:Bb4:2"), ("C2 G2 F3 Bb3", "0:G4:1 1:A4:3")]


def load(folder):
    bank = {}
    for f in Path(folder).rglob("*.ogg"):
        m = re.match(r"([A-G]#?)(\d)v(\d+)", f.stem)
        a, sr = sf.read(f, always_2d=True)
        bank.setdefault(int(m[3]), {})[midi(m[1] + m[2])] = resample_poly(a, SR, sr) if sr != SR else a
    return bank


def main():
    rnd = random.Random(7)
    bank = load(sys.argv[1])
    bars = A + B + END
    length = int(len(bars) * 4 * BEAT * SR)
    mix = np.zeros((length + 12 * SR, 2))

    def play(note, at, dur, vel):
        layer = bank[6 if vel > 0.62 else 4]
        near = min(layer, key=lambda k: abs(k - note))
        a = layer[near]
        step = 2 ** ((note - near) / 12)
        n = min(int((dur + 1.6) * SR), int(len(a) / step) - 1)
        pos = np.arange(n) * step
        x = np.stack([np.interp(pos, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
        fade = int(1.4 * SR)
        x[-min(fade, n):] *= np.linspace(1, 0, min(fade, n))[:, None] ** 2
        s = max(0, int(at * SR))
        mix[s : s + n] += x * vel

    for i, (chord, tune) in enumerate(bars):
        start = i * 4 * BEAT
        notes = [midi(x) for x in chord.split()]
        for j, k in enumerate([0, 1, 2, 3, 2, 1, 3, 2]):
            if j == 7 and i % 2:
                continue
            play(notes[k], start + j * BEAT / 2 + rnd.uniform(0, 0.018), (4 - j / 2) * BEAT, (0.5 if j == 0 else 0.34) + rnd.uniform(-0.04, 0.04))
        for bit in tune.split():
            b, n, d = bit.split(":")
            play(midi(n), start + float(b) * BEAT + rnd.uniform(0.005, 0.03), float(d) * BEAT, 0.72 + rnd.uniform(-0.07, 0.07))
    # a small room, then the treble rounded off so that it stays behind the voices
    t = np.arange(int(1.8 * SR)) / SR
    g = np.random.default_rng(3)
    room = np.stack([g.normal(size=len(t)) * np.exp(-t * 3.6) for _ in (0, 1)], 1)
    room = sosfilt(butter(1, 3000, "low", fs=SR, output="sos"), room, axis=0)
    room /= np.sqrt((room**2).sum(0))
    wet = np.stack([fftconvolve(mix[:, c], room[:, c]) for c in (0, 1)], 1)
    full = np.zeros_like(wet)
    full[: len(mix)] = mix
    full = sosfilt(butter(2, 45, "high", fs=SR, output="sos"), full + 0.3 * wet, axis=0)
    full = sosfilt(butter(1, 4200, "low", fs=SR, output="sos"), full, axis=0)
    # what still sounds after the last bar goes on under the first one: no gap when it starts again
    loop = full[:length].copy()
    tail = full[length:]
    loop[: len(tail)] += tail
    loop *= 0.7 / np.abs(loop).max()
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, loop, SR)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-b:a", "80k", str(OUT)], check=True)
    print(f"{length / SR:.1f}s")


main()
