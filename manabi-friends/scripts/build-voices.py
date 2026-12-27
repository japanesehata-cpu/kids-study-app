#!/usr/bin/env python3
"""Finishes the recordings made with ElevenLabs (see voice-prompts.md): cuts out each line, trims
the silence around it and makes it as loud as the VOICEVOX recordings it plays alongside.

Usage: python3 manabi-friends/scripts/build-voices.py [recordings, e.g. self-intro-momo praise-sora]
Reads voice/*.mp3, writes public/audio/*.wav: one file of the same name, or the lines listed for
it in voice-cuts.json (start and end in seconds). Needs a Python with numpy and soundfile
(~/kokoro-env/bin/python3). Resamples with afconvert, which comes with macOS.

A phone keeps every recording it has played and never fetches it again, so once these are
published, a replacement needs a new file name as well (docs/architecture.md 5).
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

APP = Path(__file__).resolve().parent.parent
# How loud the app's other recordings are while someone is speaking (about -20 dB).
LOUDNESS = 0.097


def finished(audio, rate):
    win = rate // 50
    power = np.array([np.mean(audio[i:i + win] ** 2) for i in range(0, len(audio) - win, win)])
    speaking = np.flatnonzero(np.sqrt(power) > np.sqrt(power.max()) * 0.03)
    # A soft consonant begins before it gets that loud, and the voice dies away after it.
    audio = audio[max(0, speaking[0] * win - rate // 20):(speaking[-1] + 1) * win + rate // 6].copy()
    fade = rate // 100
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade * 4:] *= np.linspace(1, 0, fade * 4)
    gain = LOUDNESS / np.sqrt(power[power > power.max() * 0.1].mean())
    return audio * min(gain, 0.92 / np.abs(audio).max())


def main():
    cuts = json.loads((APP / 'scripts' / 'voice-cuts.json').read_text())
    for name in sys.argv[1:] or sorted(p.stem for p in (APP / 'voice').glob('*.mp3')):
        audio, rate = sf.read(APP / 'voice' / f'{name}.mp3')
        audio = audio if audio.ndim == 1 else audio.mean(axis=1)
        lines = cuts.get(name, {name: [0, len(audio) / rate]})
        for line, (start, end) in lines.items():
            out = APP / 'public' / 'audio' / f'{line}.wav'
            with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
                sf.write(wav.name, finished(audio[int(start * rate):int(end * rate)], rate), rate, subtype='PCM_16')
                subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@24000', '-c', '1', wav.name, out], check=True)
        print(f'{name}: {len(lines)}')


if __name__ == '__main__':
    main()
