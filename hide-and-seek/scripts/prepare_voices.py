#!/usr/bin/env python3
"""Cuts the voices made with ElevenLabs (see voice-prompts.md) into the ones the game uses
(public/voice/), all equally loud, the answers from the forest with an echo.

Usage: python3 hide-and-seek/scripts/prepare_voices.py [file names without extension]
The originals are in voice/. Needs a Python with numpy and soundfile (~/kokoro-env/bin/python3).
Encodes with afconvert, which comes with macOS.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

APP = Path(__file__).resolve().parent.parent
OUT = APP / 'public' / 'voice'
ANIMALS = ['rabbit', 'chick', 'bear', 'kitten', 'puppy', 'squirrel', 'penguin', 'sheep', 'lion', 'owl', 'unicorn', 'dragon']
SPECIALS = ['strawberryFairy', 'mermaid', 'starWizard', 'flowerFairy', 'smallPrincess', 'ballerina', 'sunFairy', 'bubbleFairy',
            'angel', 'grapeWitch', 'rainbowQueen', 'shoemaker']
# Which recording, and which of the things said in it, counted from 0.
TAKES = {
    'ready': ('koko-sung', 0), 'found': ('koko-calls-1', 5), 'who': ('koko-calls-2', 9), 'where': ('koko-calls-2', 12),
    'hidden-low': ('forest-low', 0), 'hidden-high': ('forest-high', 0), 'boo-low': ('forest-low', 3), 'boo-high': ('forest-high', 3),
    **{name: ('koko-animals', i) for i, name in enumerate(ANIMALS)},
    **{name: ('koko-specials', i) for i, name in enumerate(SPECIALS)},
}
FAR = ('hidden-low', 'hidden-high')
# (seconds later, how loud)
ECHOES = [(0.19, 0.3), (0.38, 0.13), (0.57, 0.05)]


def said(audio, rate, gap=0.4):
    """The things said in a recording, with the pauses between them left out."""
    hop = rate // 100
    level = np.array([np.sqrt(np.mean(audio[i:i + 2 * hop] ** 2)) for i in range(0, len(audio) - 2 * hop, hop)])
    parts = []
    for at in np.flatnonzero(level > level.max() * 0.03):
        if parts and (at - parts[-1][1]) * hop < gap * rate:
            parts[-1][1] = at
        else:
            parts.append([at, at])
    # A soft "h" begins before it gets that loud, and the voice dies away after it.
    return [audio[max(0, a * hop - rate // 25):(b + 2) * hop + rate // 12].copy() for a, b in parts if (b - a) * hop > rate // 5]


def finished(audio, rate, far):
    if far:
        dull = np.convolve(audio, np.hanning(41) / np.hanning(41).sum(), 'same')
        whole = np.concatenate([audio, np.zeros(int(rate * 0.62))])
        for later, loud in ECHOES:
            start = int(rate * later)
            whole[start:start + len(dull)] += dull * loud
        audio = whole
    fade = rate // 100
    audio[:fade // 2] *= np.linspace(0, 1, fade // 2)
    audio[-fade * 4:] *= np.linspace(1, 0, fade * 4)
    win = rate // 50
    power = np.array([np.mean(audio[i:i + win] ** 2) for i in range(0, len(audio) - win, win)])
    gain = (0.1 if far else 0.13) / np.sqrt(power[power > power.max() * 0.1].mean())
    return audio * min(gain, 0.92 / np.abs(audio).max())


def main():
    recordings = {}
    for name in sys.argv[1:] or TAKES:
        source, index = TAKES[name]
        if source not in recordings:
            audio, rate = sf.read(APP / 'voice' / f'{source}.mp3')
            recordings[source] = said(audio if audio.ndim == 1 else audio.mean(axis=1), rate), rate
        parts, rate = recordings[source]
        audio = finished(parts[index].copy(), rate, name in FAR)
        with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
            sf.write(wav.name, audio, rate, subtype='PCM_16')
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', wav.name, OUT / f'{name}.m4a'], check=True)
        print(f'{name}: {len(audio) / rate:.2f} s, {(OUT / f"{name}.m4a").stat().st_size / 1024:.1f} KB ({len(parts)} in {source})')


if __name__ == '__main__':
    main()
