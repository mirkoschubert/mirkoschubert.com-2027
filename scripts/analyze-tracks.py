# /// script
# requires-python = "==3.11.*"
# dependencies = ["basic-pitch[onnx]==0.4.0", "setuptools<80"]
# ///
"""Listens to the tracks and writes down what the music page needs to know.

Length and waveform go to src/components/music/track-data.json, the keystrokes
to public/notes. Run "pnpm tracks" after adding a track in the Studio. Tracks
that are already known are skipped, "pnpm tracks --all" starts over.
"""

import json
import logging
import math
import os
import re
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src/components/music/track-data.json"
NOTES = ROOT / "public/notes"
QUERY = '*[_type == "album"].tracks[defined(audioFile.asset)].audioFile.asset->{ sha1hash, url }'

# Has to match src/scenes/notes.ts
ALPHABET = "".join(chr(code) for code in range(32, 127) if chr(code) not in '"\\{}<`$')
CARRY = 87
PER_SECOND = 50

LOWEST_KEY = 21
KEYS = 88
MIN_LOUDNESS = 0.35
# Only the clearest keystrokes, otherwise the piano looks hectic
WINDOW = 4
PER_WINDOW = 29
# A key that is struck again has to come up in between
GAP = 3

WAVEFORM_POINTS = 80
WAVEFORM_STEPS = 35


def fetch_tracks():
    project = (ROOT / "src/sanity/project.ts").read_text()
    project_id, dataset = (
        re.search(rf"{name} = '([^']+)'", project)[1] for name in ("projectId", "dataset")
    )
    address = f"https://{project_id}.api.sanity.io/v2025-02-19/data/query/{dataset}?"
    with urllib.request.urlopen(address + urllib.parse.urlencode({"query": QUERY})) as answer:
        return {track["sha1hash"]: track["url"] for track in json.load(answer)["result"]}


def pick(events):
    """The clearest keystrokes of every window, in order"""
    windows = {}
    for start, end, pitch, loudness, _ in events:
        key = pitch - LOWEST_KEY
        if loudness >= MIN_LOUDNESS and 0 <= key < KEYS:
            windows.setdefault(int(start // WINDOW), []).append((loudness, start, end, key))
    chosen = [note for notes in windows.values() for note in sorted(notes, reverse=True)[:PER_WINDOW]]
    return sorted(
        (round(start * PER_SECOND), round(end * PER_SECOND), key) for _, start, end, key in chosen
    )


def pack(notes):
    """Distance to the note before, length and key, one character each"""
    struck_again = {}
    lengths = []
    for start, end, key in reversed(notes):
        end = min(end, struck_again.get(key, math.inf) - GAP)
        lengths.append(max(1, min(CARRY, end - start)))
        struck_again[key] = start
    digits = []
    at = 0
    for (start, _, key), length in zip(notes, reversed(lengths)):
        carries, rest = divmod(start - at, CARRY)
        digits += [CARRY] * carries + [rest, length, key]
        at = start
    return "".join(ALPHABET[digit] for digit in digits)


def waveform(samples):
    """Loudness over time, one character from 0 to 9 and a to z for every point"""
    import numpy

    parts = numpy.array_split(samples, WAVEFORM_POINTS)
    loudness = numpy.array([math.sqrt(float(numpy.mean(part**2))) for part in parts])
    steps = numpy.round(loudness / loudness.max() * WAVEFORM_STEPS).astype(int)
    return "".join(numpy.base_repr(step, 36).lower() for step in steps)


def analyze(track):
    logging.disable(logging.CRITICAL)
    import librosa
    from basic_pitch import ICASSP_2022_MODEL_PATH
    from basic_pitch.inference import predict

    name, url = track
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / f"{name}.mp3"
        urllib.request.urlretrieve(url, file)
        samples, rate = librosa.load(file, sr=None)
        output, sys.stdout = sys.stdout, open(os.devnull, "w")
        try:
            _, _, events = predict(file, ICASSP_2022_MODEL_PATH)
        finally:
            sys.stdout = output
    notes = pick(events)
    (NOTES / f"{name}.txt").write_text(pack(notes))
    return name, {"seconds": round(len(samples) / rate, 1), "waveform": waveform(samples)}, len(notes)


def main():
    tracks = fetch_tracks()
    known = {}
    if DATA.exists() and "--all" not in sys.argv:
        known = json.loads(DATA.read_text())
    data = {name: known[name] for name in tracks if name in known}
    missing = [(name, url) for name, url in tracks.items() if name not in data]
    NOTES.mkdir(parents=True, exist_ok=True)

    with ProcessPoolExecutor(3) as pool:
        for name, facts, count in pool.map(analyze, missing):
            data[name] = facts
            print(f"{name}: {facts['seconds']} s, {count} keystrokes", flush=True)

    for file in NOTES.glob("*.txt"):
        if file.stem not in data:
            file.unlink()
    DATA.write_text(json.dumps(dict(sorted(data.items())), indent=2) + "\n")
    print(f"{len(data)} tracks, {len(missing)} of them new")


if __name__ == "__main__":
    main()
