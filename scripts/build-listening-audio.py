"""Records the listening lessons (content/daily/listening.json) with the voices of build-voices.py: one file for each short part.

    python scripts/build-listening-audio.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin>

People answer each other quickly, as in the test: hardly a pause after a short reaction, a breath after a question; one person
alone speaks in longer stretches with more air between them. Also writes content/daily/listening-times.json: when each line starts
and how long the file is, in seconds. A part whose words did not change is kept; stopped half way, it goes on from there.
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
# words a minute without pauses: how fast each voice reads by itself, and how fast people speak in each part of the test
VOICE = dict(af_heart=236, af_bella=220, am_michael=207, am_fenrir=231, am_puck=245, bf_emma=250, bf_isabella=250, bf_alice=234, bm_george=203, bm_fable=247, bm_lewis=212)
PART = {1: 195, 2: 195, 3: 210, 4: 195}
# recorded before the table above, and kept
SPEED = {"p3-podcast": 1.0, "p3-garden": 1.0, "p1-flat": 0.95, "p4-sleep": 0.93}


# heard once, these came out faster or slower than the others: long turns leave few pauses, short sentences many
ADJUST = {"p2-island": 0.9, "p3-bridges": 0.86, "p3-railway": 0.88, "p4-boxes": 1.13}


def speed_of(lesson, voice):
    return SPEED.get(lesson["id"]) or min(1.02, max(0.78, PART[lesson["part"]] / VOICE[voice] * ADJUST.get(lesson["id"], 1)))


def gap(line, following):
    """Silence between two lines."""
    if line["who"] == following["who"]:
        return 0.95
    short = min(len(line["text"].split()), len(following["text"].split())) <= 3
    return 0.16 if short else 0.3 if line["text"].endswith("?") else 0.24


def line_audio(k, voice, text, speed, breath):
    out = []
    for p in (p.strip() for p in re.findall(r"[^.!?]+[.!?]*", text)):
        few = len(p.split()) <= 3  # a quick "Fair enough."; drawn out, it is hard to make out
        a, _ = k.create(p[0].upper() + p[1:], voice=voice, speed=max(1, speed * 1.04) if few else speed, lang="en-gb" if voice[0] == "b" else "en-us")
        out += [b.warm(b.trim(np.asarray(a, dtype=np.float64))), np.zeros(int(SR * (0.16 if few else breath)))]
    a = np.concatenate(out[:-1])
    return a / np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) * 0.1


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    k = Kokoro(str(folder / "kokoro-v1.0.onnx"), str(folder / "voices-v1.0.bin"))
    OUT.mkdir(parents=True, exist_ok=True)
    old = json.loads(TIMES.read_text()) if TIMES.exists() else {}
    times = {}
    for lesson in json.loads((b.ROOT / "content/daily/listening.json").read_text())["lessons"]:
        words = seconds = 0
        for seg in (s for h in lesson["halves"] for s in h["segments"]):
            name = b.clip_name(lesson["id"], "\n".join(f"{l['who']}: {l['text']}" for l in seg["lines"]))
            file = OUT / f"{name}.mp3"
            words += sum(len(l["text"].split()) for l in seg["lines"])
            if name in old and file.exists():
                times[name] = old[name]
                seconds += old[name]["length"]
                continue
            track, starts, at = [], [], 0.0
            for i, l in enumerate(seg["lines"]):
                voice = lesson["cast"][l["who"]]
                a = line_audio(k, voice, l["text"], speed_of(lesson, voice), 0.56 if len(lesson["cast"]) == 1 else 0.32)
                starts.append(round(at, 2))
                quiet = gap(l, seg["lines"][i + 1]) if i + 1 < len(seg["lines"]) else 0.3
                track += [a, np.zeros(int(SR * quiet))]
                at += len(a) / SR + quiet
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                y = np.concatenate(track)
                sf.write(f.name, y / max(1, np.abs(y).max() / 0.9), SR)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "48k", str(file)], check=True)
            times[name] = {"starts": starts, "length": round(at, 2)}
            seconds += at
            TIMES.write_text(json.dumps({**old, **times}, indent=1) + "\n")
        print(lesson["id"], words, "words,", round(words / seconds * 60), "a minute", flush=True)
    for f in OUT.glob("*.mp3"):
        if f.stem not in times:
            f.unlink()
    TIMES.write_text(json.dumps(times, indent=1) + "\n")
    print(len(times), "parts,", round(sum(t["length"] for t in times.values()) / 60, 1), "minutes")
