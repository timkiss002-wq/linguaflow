"""Records the lines of the conversations (content/daily/scenes.json) and the sentences of the café on the home page
(content/daily/cafe.json) with Kokoro, an open voice model (Apache 2.0).

    pip install kokoro-onnx soundfile scipy
    download kokoro-v1.0.onnx and voices-v1.0.bin from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
    python scripts/build-voices.py <folder with the two files>

Only lines without a recording are made; recordings of lines that no longer exist are deleted. The name of a file comes from
the speaker and the text (clipName in src/lib/speech/clips.ts), so a changed line can never play an old recording.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sounds/talks"
VOICES = {"Linh": "af_heart", "Mai": "af_sarah", "Nam": "am_michael", "David": "bm_george", "me": "am_fenrir",
          # the café
          "mia": "af_bella", "ben": "bm_fable", "rose": "bf_isabella", "leo": "am_puck", "anna": "bf_emma", "sam": "am_echo"}
PACE = {"rose": 0.92}
SR = 24000
# written the way an English voice says them right
SPOKEN = {"pho": "fuh", "Nam": "Nahm", "Hoi An": "Hoy Ahn", "Da Lat": "Dah Laht", "Da Nang": "Dah Nahng", "Aww": "Oh"}


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + (f" {ONES[n % 10]}" if n % 10 else "")


def numbers(text):
    """1925 is a year, not one thousand nine hundred and twenty-five."""
    text = re.sub(r"\b(1\d|20)([1-9]\d)\b", lambda m: f"{two(int(m[1]))} {two(int(m[2]))}", text)
    return re.sub(r"(\d+)%", r"\1 percent", text)


def clip_name(who, text):
    h = 0x811C9DC5
    for c in f"{who}|{text}":
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    return f"{who.lower()}-{h:08x}"


def lines():
    for s in json.loads((ROOT / "content/daily/scenes.json").read_text())["scenes"]:
        for t in s["turns"]:
            yield s["who"], t["say"], ""
            yield s["who"], t["recast"], ""
            yield "me", t["before"] + t["right"] + t["after"], t["right"]
        yield s["who"], s["end"], ""
        for p in s["patterns"]:
            yield "me", p["said"], ""
            yield "me", p["more"], ""
    for q in json.loads((ROOT / "content/daily/cafe.json").read_text())["questions"]:
        yield q["who"], re.sub(r"[\[\]{}]", "", q["s"]), ""


def warm(a):
    """A little more body, a little less hiss, soft edges."""
    a = a + 0.22 * sosfilt(butter(2, [110, 320], "band", fs=SR, output="sos"), a)
    a = sosfilt(butter(2, 9000, "low", fs=SR, output="sos"), a)
    n = int(0.012 * SR)
    a[:n] *= np.linspace(0, 1, n)
    a[-n:] *= np.linspace(1, 0, n)
    return a


def trim(a):
    loud = np.flatnonzero(np.abs(a) > 0.012)
    return a[max(0, loud[0] - 600) : loud[-1] + 1800]


def say(k, who, text, key):
    """Sentence by sentence, as people talk: short reactions quicker, the part to learn slower, a breath in between."""
    out = []
    for part in re.findall(r"[^.!?]+[.!?]*", text):
        part = part.strip()
        written = part
        for a, b in SPOKEN.items():
            part = re.sub(rf"\b{a}\b", b, part)
        part = numbers(part)
        words = len(part.split())
        speed = 0.88 if key and (key in written or written.rstrip(".!?") in key) else 0.98 if words <= 3 else 0.93
        speed *= PACE.get(who, 1)
        a, _ = k.create(part[0].upper() + part[1:], voice=VOICES[who], speed=speed, lang="en-gb" if VOICES[who][0] == "b" else "en-us")
        out += [warm(trim(np.asarray(a, dtype=np.float64))), np.zeros(int(SR * (0.22 if words <= 3 else 0.36)))]
    a = np.concatenate(out[:-1])
    return a / np.abs(a).max() * 0.8


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    k = Kokoro(str(folder / "kokoro-v1.0.onnx"), str(folder / "voices-v1.0.bin"))
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = set()
    for who, text, key in lines():
        name = clip_name(who, text)
        file = OUT / f"{name}.mp3"
        if name in wanted or file.exists():
            wanted.add(name)
            continue
        wanted.add(name)
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            sf.write(f.name, say(k, who, text, key), SR)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "48k", str(file)], check=True)
    for old in OUT.glob("*.mp3"):
        if old.stem not in wanted:
            old.unlink()
    print(len(wanted), "lines")
