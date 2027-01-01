"""Records the lines of the Chinese conversations (content/zh/scenes.json) with Kokoro v1.1-zh, an open voice model (Apache 2.0).

    pip install kokoro-onnx soundfile scipy misaki-fork[zh]
    download kokoro-v1.1-zh.onnx and voices-v1.1-zh.bin from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.1)
    python scripts/build-voices-zh.py <folder with the two files>

The lines are read by the pinyin in scenes.json, not by the reading the library guesses (it says 长城很长 and 得早点儿 wrong).
Only lines without a recording are made; recordings of lines that no longer exist are deleted (clipName in src/lib/speech/clips.ts).
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from misaki import zh
from pypinyin.contrib.tone_convert import to_finals_tone3, to_initials

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sounds/talks-zh"
VOICES = {"小林": "zf_008", "小美": "zf_028", "小明": "zm_056", "大卫": "zm_029", "王老师": "zf_022", "李大夫": "zm_034", "me": "zm_010"}
SR = 24000
HAN = re.compile(r"[\u4e00-\u9fff]")


def clip_name(who, text):
    h = 0x811C9DC5
    for c in f"{who}|{text}":
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def lines():
    for s in json.loads((ROOT / "content/zh/scenes.json").read_text())["scenes"]:
        for t in s["turns"]:
            yield s["who"], t["say"], t["sayPy"], ""
            yield s["who"], t["recast"], t["recastPy"], ""
            yield "me", t["before"] + t["right"] + t["after"], t["py"], t["right"]
        yield s["who"], s["end"], s["endPy"], ""
        for p in s["patterns"]:
            yield "me", p["said"], p["saidPy"], ""
            yield "me", p["more"], p["morePy"], ""


def syllables(text, py):
    """One reading for each character: wánr for 玩儿 is two."""
    out = []
    for s in re.sub(r"[^\w\s]", " ", py.lower()).split():
        out += [s[:-1], "er"] if s.endswith("r") and s not in ("er", "ér", "ěr", "èr") else [s]
    chars = HAN.findall(text)
    assert len(out) == len(chars), (text, py)
    return list(zip(chars, out))


class Reader:
    def __init__(self):
        self.g2p = zh.ZHG2P(version="1.1")
        self.todo = []
        self.g2p.frontend._get_initials_finals = self.read

    def read(self, word):
        initials, finals = [], []
        for c in word:
            if not HAN.match(c):
                initials.append(""), finals.append(c)
                continue
            char, py = self.todo.pop(0)
            assert char == c, (word, c, char)
            i = to_initials(py)
            f = to_finals_tone3(py, neutral_tone_with_five=True)
            if re.match(r"i\d", f):
                f = ("ii" if i in ("z", "c", "s") else "iii" if i in ("zh", "ch", "sh", "r") else "i") + f[1:]
            initials.append(i), finals.append(f)
        return initials, finals

    def __call__(self, text, readings):
        self.todo = list(readings)
        out = self.g2p(text)[0]
        assert not self.todo and "❓" not in out, (text, out)
        return out


def trim(a):
    loud = np.flatnonzero(np.abs(a) > 0.012)
    return a[max(0, loud[0] - 600) : loud[-1] + 1800]


def parts_of(text):
    """Sentences; one of a word or two is read together with the next one (alone, the model adds a sound to it)."""
    out = []
    for p in re.findall(r"[^。！？]+[。！？]*", text):
        if out and len(HAN.findall(out[-1])) < 4:
            out[-1] += p
        else:
            out.append(p)
    return out


def say(k, reader, who, text, py, key, faster=0):
    """Sentence by sentence, a little slower than natives talk, the sentence to learn slower still, a breath in between."""
    out = []
    readings = syllables(text, py)
    for part in parts_of(text):
        n = len(HAN.findall(part))
        mine, readings = readings[:n], readings[n:]
        speed = 0.82 if key and key in part else 0.95 if n <= 4 else 0.88
        a, _ = k.create(reader(part, mine), voice=VOICES[who], speed=speed + faster, is_phonemes=True)
        a = trim(np.asarray(a, dtype=np.float64))
        edge = int(0.012 * SR)
        a[:edge] *= np.linspace(0, 1, edge)
        a[-edge:] *= np.linspace(1, 0, edge)
        out += [a, np.zeros(int(SR * (0.24 if n <= 4 else 0.38)))]
    a = np.concatenate(out[:-1])
    return a / np.abs(a).max() * 0.8


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    k = Kokoro(str(folder / "kokoro-v1.1-zh.onnx"), str(folder / "voices-v1.1-zh.bin"))
    reader = Reader()
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = {}
    for who, text, py, key in lines():
        name = clip_name(who, text)
        file = OUT / f"{name}.mp3"
        if name in wanted or file.exists():
            assert wanted.setdefault(name, (who, text)) == (who, text), "hai câu trùng tên file"
            continue
        wanted[name] = (who, text)
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            sf.write(f.name, say(k, reader, who, text, py, key), SR)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "40k", str(file)], check=True)
    for old in OUT.glob("*.mp3"):
        if old.stem not in wanted:
            old.unlink()
    print(len(wanted), "lines")
