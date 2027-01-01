"""Records the Korean and German lines (scripts/voice-lines.ts) with Supertonic 3, an open voice model (OpenRAIL-M), run by sherpa-onnx.

    pip install sherpa-onnx soundfile numpy
    download sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 from https://github.com/k2-fsa/sherpa-onnx/releases (tts-models), unpack it
    VOICE_LINES=1 npx vite-node scripts/voice-lines.ts > lines.json
    python scripts/build-voices-ko-de.py <the unpacked folder> lines.json

Only lines without a recording are made; recordings of lines that no longer exist are deleted (clipName in src/lib/speech/clips.ts).
Listen to new ones, or have a speech recogniser write them down and compare: now and then one comes out wrong and has to be made again.
"""
import json, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile as sf

OUT = Path(__file__).resolve().parent.parent / "public/sounds"
# the drawn person → one of the ten voices (0–4 women, 5–9 men)
VOICES = {"Linh": 1, "Mai": 4, "Nam": 7, "David": 9, "doctor": 6, "me": 8}


def clip_name(who, text):
    h = 0x811C9DC5
    for c in f"{who}|{text}":
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def path(lang, who, text):
    return OUT / f"talks-{lang}" / f"{clip_name(who, text)}.mp3"


def load(folder, threads=2):
    f = lambda n: str(Path(folder) / n)
    m = sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f("duration_predictor.int8.onnx"), text_encoder=f("text_encoder.int8.onnx"), vector_estimator=f("vector_estimator.int8.onnx"), vocoder=f("vocoder.int8.onnx"), tts_json=f("tts.json"), unicode_indexer=f("unicode_indexer.bin"), voice_style=f("voice.bin"))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=m, num_threads=threads)))


def say(tts, lang, who, text, speed=0.9, steps=8):
    g = sherpa_onnx.GenerationConfig()
    g.sid, g.speed, g.num_steps, g.extra = VOICES[who], speed, steps, {"lang": lang}
    a = tts.generate(text if text[-1] in ".!?" else f"{text}.", g)
    y = np.array(a.samples, dtype=np.float64)
    loud = np.flatnonzero(np.abs(y) > 0.01)
    y = y[max(0, loud[0] - 2000) : loud[-1] + 5000]
    return y / np.abs(y).max() * 0.8, a.sample_rate


def save(y, sr, file):
    file.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, y, sr)
        # a word is too short for a loudness measure: made longer with silence, cut again
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "apad=pad_dur=3,loudnorm=I=-18:TP=-2", "-t", f"{len(y) / sr:.2f}", "-ar", "24000", "-ac", "1", "-b:a", "40k", str(file)], check=True)


if __name__ == "__main__":
    lines = json.loads(Path(sys.argv[2]).read_text())
    tts = load(sys.argv[1])
    for lang, who, text in lines:
        if not path(lang, who, text).exists():
            save(*say(tts, lang, who, text), path(lang, who, text))
    wanted = {path(*x) for x in lines}
    for old in [*OUT.glob("talks-ko/*.mp3"), *OUT.glob("talks-de/*.mp3")]:
        if old not in wanted:
            old.unlink()
    print(len(lines), "lines")
