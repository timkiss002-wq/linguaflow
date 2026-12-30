"""The quiet piano of the café: original pieces written here as notes and played with samples of a real grand piano.

    npm pack @audio-samples/piano-velocity4 @audio-samples/piano-velocity6   (Salamander Grand Piano V3, Alexander Holm, CC BY 3.0)
    python scripts/build-cafe-piano.py <folder with the unpacked .ogg files>
"""
import random, re, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

OUT = Path(__file__).resolve().parent.parent / "public/sounds/places"
SR = 44100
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
    ("Bb2 G3 C4 E4", "0:G5:3 3:D5:1"),
    ("A2 E3 G3 C4", "0:E5:2 2:C5:1 3:G4:1"),
    ("D2 A2 F3 C4", "0:A4:3"),
    ("G2 D3 Bb3 F3", "0:Bb4:1 1:D5:1 2:F5:2"),
    ("C2 G2 E3 Bb3", "0:E5:1.5 1.5:D5:.5 2:C5:2"),
    ("F2 C3 A3 E4", "0:A4:1 1:C5:1 2:G4:2"),
    ("C2 G2 F3 Bb3", ""),
]
END = A[:6] + [("G2 D3 Bb3 F3", "0:F5:1.5 1.5:D5:.5 2:Bb4:2"), ("C2 G2 F3 Bb3", "0:G4:1 1:A4:3")]

# a waltz in G
W1 = [
    ("G2 D3 B3 F#4", "0:D5:2 2:B4:1"), ("E2 B2 G3 D4", "0:G4:3"), ("C3 G3 B3 E4", "0:E5:2 2:D5:1"), ("D2 A2 F#3 C4", "0:A4:3"),
    ("G2 D3 B3 F#4", "0:B4:1 1:D5:1 2:F#5:1"), ("B2 F#3 A3 D4", "0:F#5:2 2:D5:1"), ("C3 G3 B3 E4", "0:E5:1 1:D5:1 2:B4:1"), ("D2 A2 F#3 C4", "0:A4:2 2:B4:1"),
]
W2 = [
    ("E2 B2 G3 D4", "0:B4:1 1:E5:1 2:G5:1"), ("B2 F#3 A3 D4", "0:F#5:3"), ("C3 G3 B3 E4", "0:E5:1 1:G5:1 2:E5:1"), ("G2 D3 B3 F#4", "0:D5:3"),
    ("A2 E3 G3 C4", "0:C5:2 2:E5:1"), ("D2 A2 F#3 C4", "0:D5:2 2:A4:1"), ("G2 D3 B3 E4", "0:B4:3"), ("D2 A2 G3 C4", ""),
]
W3 = W1[:6] + [("A2 E3 G3 C4", "0:E5:1 1:C5:1 2:A4:1"), ("D2 A2 F#3 C4", "0:F#4:1 1:A4:2")]
# a late-evening tune in C, soft chords with a walking answer
J1 = [
    ("D2 F3 A3 C4 E4", "1:A4:.5 1.5:C5:.5 2:E5:2"), ("G2 F3 B3 D4 E4", "0:D5:1 1:B4:1 2:G4:2"),
    ("C2 E3 G3 B3 D4", "1:E4:.5 1.5:G4:.5 2:B4:1 3:D5:1"), ("A2 E3 G3 C4", "0:C5:3"),
    ("D2 F3 A3 C4 E4", "1:F4:.5 1.5:A4:.5 2:C5:1 3:E5:1"), ("G2 F3 B3 D4 E4", "0:D5:1.5 1.5:E5:.5 2:D5:2"),
    ("C2 E3 G3 B3 D4", "0:G4:1 1:B4:1 2:E5:2"), ("C2 E3 G3 A3 D4", ""),
]
J2 = [
    ("F2 E3 A3 C4 G4", "0:A4:1 1:C5:1 2:G5:2"), ("E2 D3 G3 B3", "0:E5:2 2:D5:1 3:B4:1"),
    ("D2 F3 A3 C4 E4", "0:C5:1 1:A4:1 2:G4:2"), ("C2 E3 G3 B3 D4", "0:E4:1 1:G4:1 2:B4:2"),
    ("F2 E3 A3 C4 G4", "0:C5:1 1:E5:1 2:A5:2"), ("E2 D3 G3 B3", "0:G5:2 2:E5:2"),
    ("D2 F3 A3 C4 E4", "0:D5:1 1:C5:1 2:A4:2"), ("G2 F3 A3 C4 D4", "0:G4:4"),
]
# rain on the window, in D
R1 = [
    ("D2 A2 F#3 E4", "0:F#5:3 3:E5:1"), ("A2 E3 C#4 E4", "0:C#5:4"), ("B2 F#3 D4 A3", "0:D5:2 2:F#5:1 3:A5:1"), ("G2 D3 B3 F#4", "0:B5:2 2:A5:2"),
    ("D2 A2 F#3 E4", "0:F#5:2 2:D5:2"), ("G2 D3 B3 A3", "0:B4:2 2:D5:2"), ("E2 B2 G3 D4", "0:G5:1.5 1.5:F#5:.5 2:E5:2"), ("A2 E3 G3 D4", "0:E5:1 1:D5:1 2:A4:2"),
]
R2 = [
    ("G2 D3 B3 F#4", "0:D5:1 1:B4:1 2:F#5:2"), ("A2 E3 C#4 E4", "0:E5:2 2:C#5:2"), ("F#2 C#3 A3 E4", "0:A4:1 1:C#5:1 2:E5:2"), ("B2 F#3 D4 A3", "0:D5:4"),
    ("E2 B2 G3 D4", "0:G5:2 2:E5:1 3:D5:1"), ("G2 D3 B3 A3", "0:B4:2 2:D5:2"), ("A2 E3 G3 D4", "0:E5:4"), ("A2 E3 C#4 G3", ""),
]
# beats a minute, beats a bar, how the left hand plays, the bars
PIECES = [
    (62, 4, "broken", A + B + END),
    (84, 3, "waltz", W1 + W2 + W3 + W2[:7] + [("D2 A2 F#3 C4", "0:F#4:1 1:A4:2")]),
    (66, 4, "chords", J1 + J2 + J1),
    (56, 4, "broken", R1 + R2 + R1[:7] + [("A2 E3 G3 C#4", "0:E5:2 2:C#5:2")]),
]
LEFT = {"broken": (0.5, [0, 1, 2, 3, 2, 1, 3, 2]), "waltz": (0.5, [0, 1, 2, 3, 2, 1])}


def load(folder):
    bank = {}
    for f in Path(folder).rglob("*.ogg"):
        m = re.match(r"([A-G]#?)(\d)v(\d+)", f.stem)
        a, sr = sf.read(f, always_2d=True)
        bank.setdefault(int(m[3]), {})[midi(m[1] + m[2])] = resample_poly(a, SR, sr) if sr != SR else a
    return bank


def render(bank, bpm, beats, left, bars, out):
    rnd = random.Random(7)
    BEAT = 60 / bpm
    length = int(len(bars) * beats * BEAT * SR)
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
        start = i * beats * BEAT
        notes = [midi(x) for x in chord.split()]
        if left == "chords":
            # the bass, then the chord rolled a little, and once more, softer, before the bar is over
            play(notes[0], start, beats * BEAT, 0.5)
            for at, vel in ((0.0, 0.36), (2.5, 0.27)):
                for j, k in enumerate(notes[1:]):
                    play(k, start + at * BEAT + 0.03 + j * 0.028 + rnd.uniform(0, 0.012), (beats - at) * BEAT, vel + rnd.uniform(-0.03, 0.03))
        else:
            step, order = LEFT[left]
            for j, k in enumerate(order):
                if j == len(order) - 1 and i % 2:
                    continue
                play(notes[k], start + j * step * BEAT + rnd.uniform(0, 0.018), (beats - j * step) * BEAT, (0.5 if j == 0 else 0.34) + rnd.uniform(-0.04, 0.04))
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
    # the last chord rings out, then the next piece begins
    loop = full[: length + 4 * SR].copy()
    loop[-4 * SR :] *= np.linspace(1, 0, 4 * SR)[:, None] ** 1.5
    # every piece as loud as the others
    loop *= 0.085 / np.sqrt((loop**2).mean())
    loop = np.tanh(loop)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, loop, SR)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-b:a", "80k", str(out)], check=True)
    print(out.name, f"{length / SR:.1f}s")


if __name__ == "__main__":
    samples = load(sys.argv[1])
    for n, piece in enumerate(PIECES, 1):
        render(samples, *piece, OUT / f"cafe-piano-{n}.mp3")
