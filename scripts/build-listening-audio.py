"""Records the listening lessons (content/daily/listening.json) with the voices of build-voices.py: one file for each short part.

    python scripts/build-listening-audio.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin>

People answer each other quickly, as in the test: hardly a pause after a short reaction, a breath after a question. Also writes
content/daily/listening-times.json: when each line starts and how long the file is, in seconds.
"""
import json, re, subprocess, sys, tempfile
from importlib import import_module
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

b = import_module("build-voices")
OUT = b.ROOT / "public/sounds/listening"
TIMES = b.ROOT / "content/daily/listening-times.json"
SR = b.SR
SPEED = {1: 0.95, 2: 0.95, 3: 1.0, 4: 0.93}


def gap(line, following, part):
    """Silence between two lines."""
    if line["who"] == following["who"]:
        return 0.55
    short = min(len(line["text"].split()), len(following["text"].split())) <= 3
    return 0.16 if short else 0.3 if line["text"].endswith("?") else 0.24


def line_audio(k, voice, text, speed):
    out = []
    parts = [p.strip() for p in re.findall(r"[^.!?]+[.!?]*", text)]
    for p in parts:
        a, _ = k.create(p[0].upper() + p[1:], voice=voice, speed=speed * (1.04 if len(p.split()) <= 3 else 1), lang="en-gb" if voice[0] == "b" else "en-us")
        out += [b.warm(b.trim(np.asarray(a, dtype=np.float64))), np.zeros(int(SR * (0.16 if len(p.split()) <= 3 else 0.28)))]
    a = np.concatenate(out[:-1])
    return a / np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) * 0.1


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    k = Kokoro(str(folder / "kokoro-v1.0.onnx"), str(folder / "voices-v1.0.bin"))
    OUT.mkdir(parents=True, exist_ok=True)
    old = json.loads(TIMES.read_text()) if TIMES.exists() else {}
    times = {}
    for p in json.loads((b.ROOT / "content/daily/listening.json").read_text())["parts"]:
        for seg in (s for h in p["halves"] for s in h):
            name = b.clip_name(p["id"], "\n".join(f"{l['who']}: {l['text']}" for l in seg["lines"]))
            file = OUT / f"{name}.mp3"
            if name in old and file.exists():
                times[name] = old[name]
                continue
            track, starts, at = [], [], 0.0
            for i, l in enumerate(seg["lines"]):
                a = line_audio(k, p["cast"][l["who"]], l["text"], SPEED[p["part"]])
                starts.append(round(at, 2))
                quiet = gap(l, seg["lines"][i + 1], p["part"]) if i + 1 < len(seg["lines"]) else 0.3
                track += [a, np.zeros(int(SR * quiet))]
                at += len(a) / SR + quiet
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                y = np.concatenate(track)
                sf.write(f.name, y / max(1, np.abs(y).max() / 0.9), SR)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "48k", str(file)], check=True)
            times[name] = {"starts": starts, "length": round(at, 2)}
            TIMES.write_text(json.dumps({**old, **times}, indent=1) + "\n")  # stopped half way, it goes on from here
    for f in OUT.glob("*.mp3"):
        if f.stem not in times:
            f.unlink()
    TIMES.write_text(json.dumps(times, indent=1) + "\n")
    print(len(times), "parts,", round(sum(t["length"] for t in times.values()) / 60, 1), "minutes")
