#!/usr/bin/env python3
"""Fetches the recordings of the instruments from VCSL (CC0-1.0) and turns them into the short,
evenly loud sounds of the game (public/sounds/). The originals are kept in a temporary folder.

Usage: python3 sound-parade/scripts/prepare_sounds.py
Requires numpy.
"""
import struct
import tempfile
import urllib.parse
import urllib.request
import wave
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parent.parent / 'public' / 'sounds'
KEPT = Path(tempfile.gettempdir()) / 'sound-parade-vcsl'
SOURCE = 'https://raw.githubusercontent.com/sgossner/VCSL/master/'
RATE = 32000
STRUCK = 'Idiophones/Struck Idiophones/'
DRUMS = 'Membranophones/Struck Membranophones/'
HARP = 'Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_'

# Seconds, and how loud in dB beside the others.
SHAPES = {'marimba': (1.2, 0), 'bell': (1.6, -3), 'harp': (1.5, 1), 'drum': (0.9, 0), 'tambourine': (0.6, -6)}
# Name: recording, and how much faster it is played. The numbers are the MIDI notes that really
# sound, which are an octave or two above the ones in the names of the recordings.
SOUNDS = {
    'marimba-55': (STRUCK + 'Marimba/Marimba_hit_Outrigger_G2_med_01.wav', 1),
    'marimba-65': (STRUCK + 'Marimba/Marimba_hit_Outrigger_F3_med_01.wav', 1),
    'marimba-72': (STRUCK + 'Marimba/Marimba_hit_Outrigger_C4_med_01.wav', 1),
    'marimba-79': (STRUCK + 'Marimba/Marimba_hit_Outrigger_G4_med_01.wav', 1),
    'marimba-83': (STRUCK + 'Marimba/Marimba_hit_Outrigger_B4_med_01.wav', 1),
    'marimba-89': (STRUCK + 'Marimba/Marimba_hit_Outrigger_F5_med_01.wav', 1),
    'bell-68': (STRUCK + 'Hand Chimes/sus_G#3_r01_main.wav', 1),
    'bell-79': (STRUCK + 'Glockenspiel/glock_medium_G4_01.wav', 1),
    'bell-84': (STRUCK + 'Glockenspiel/glock_medium_C5_01.wav', 1),
    'bell-91': (STRUCK + 'Glockenspiel/glock_medium_G5_01.wav', 1),
    'bell-96': (STRUCK + 'Glockenspiel/glock_medium_C6_01.wav', 1),
    'bell-103': (STRUCK + 'Glockenspiel/glock_medium_G6_01.wav', 1),
    'harp-54': (HARP + 'F#2_v2_RR1.wav', 1),
    'harp-62': (HARP + 'D3_v2_RR1.wav', 1),
    'harp-70': (HARP + 'A#3_v2_RR1.wav', 1),
    'harp-78': (HARP + 'F#4_v2_RR1.wav', 1),
    'harp-86': (HARP + 'D5_v2_RR1.wav', 1),
    'harp-90': (HARP + 'F#5_v2_RR1.wav', 1),
    'drum-low': (DRUMS + 'Tom 2/Mallet/TomL_HitM_v4_rr1_Mid.wav', 1.3),
    'drum-mid': (DRUMS + 'Conga/Conga_HitN_v3_rr1_Sum.wav', 1.25),
    'drum-high': (DRUMS + 'Conga/Quinto_HitN_v3_rr1_Sum.wav', 1.45),
    'tambourine-low': (STRUCK + 'Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav', 0.8),
    'tambourine-mid': (STRUCK + 'Tambourine 2/Tamb2_Hit_v2_rr2_Mid.wav', 1),
    'tambourine-high': (STRUCK + 'Tambourine 2/Tamb2_Shake_rr3_Mid.wav', 1.2),
}
# A phone hardly plays anything below 200 Hz: a little overdrive adds overtones it can play.
WARMED = {'marimba-55': 2.5, 'harp-54': 2, 'drum-low': 4, 'drum-mid': 2}


def load(path: str) -> tuple[np.ndarray, int]:
    """In mono. Not with the wave module, which does not know every flavour of 24-bit files."""
    KEPT.mkdir(exist_ok=True)
    file = KEPT / path.replace('/', '_')
    if not file.exists():
        file.write_bytes(urllib.request.urlopen(SOURCE + urllib.parse.quote(path)).read())
    raw, at, chunks = file.read_bytes(), 12, {}
    while at < len(raw) - 8:
        size = struct.unpack('<I', raw[at + 4:at + 8])[0]
        chunks[raw[at:at + 4]] = raw[at + 8:at + 8 + size]
        at += 8 + size + size % 2
    _, channels, rate, _, _, bits = struct.unpack('<HHIIHH', chunks[b'fmt '][:16])
    data = chunks[b'data']
    if bits == 16:
        sound = np.frombuffer(data, '<i2') / 2**15
    elif bits == 24:
        parts = np.frombuffer(data[:len(data) // 3 * 3], np.uint8).reshape(-1, 3).astype(np.int32)
        whole = parts[:, 0] | parts[:, 1] << 8 | parts[:, 2] << 16
        sound = np.where(whole >= 2**23, whole - 2**24, whole) / 2**23
    else:
        raise SystemExit(f'{path}: {bits} bits')
    return sound[:len(sound) // channels * channels].reshape(-1, channels).mean(axis=1), rate


def resample(sound: np.ndarray, rate: float) -> np.ndarray:
    """To RATE, through the spectrum: nothing above the new limit folds back."""
    size = round(len(sound) * RATE / rate)
    spectrum = np.fft.rfft(sound)
    kept = np.zeros(size // 2 + 1, complex)
    n = min(len(kept), len(spectrum))
    kept[:n] = spectrum[:n]
    return np.fft.irfft(kept, size) * size / len(sound)


def loudness(sound: np.ndarray) -> float:
    """Of the first 0.4 seconds, as the ear weighs the frequencies (A-weighting)."""
    part = sound[:round(RATE * 0.4)]
    f = np.fft.rfftfreq(len(part), 1 / RATE)
    weight = 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2)) * 1.259
    return float(np.sqrt(np.sum(np.abs(np.fft.rfft(part) * weight) ** 2)) / len(part))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, (path, speed) in SOUNDS.items():
        seconds, level = SHAPES[name.split('-')[0]]
        sound, rate = load(path)
        sound = resample(sound - sound.mean(), rate * speed)
        # From just before the strike, or every note would come late.
        start = max(0, int(np.argmax(np.abs(sound) > np.abs(sound).max() * 0.04)) - round(RATE * 0.002))
        sound = sound[start:start + round(RATE * seconds)]
        sound /= np.abs(sound).max()
        if name in WARMED:
            sound = np.tanh(sound * WARMED[name])
        length = len(sound)
        fade = np.minimum(1, (length - np.arange(length)) / (length * 0.4)) ** 2
        sound *= fade
        sound[:32] *= np.linspace(0, 1, 32)
        sound *= 0.05 * 10 ** (level / 20) / loudness(sound)
        peak = np.abs(sound).max()
        if peak > 0.95:
            sound *= 0.95 / peak
        with wave.open(str(OUT / f'{name}.wav'), 'wb') as file:
            file.setparams((1, 2, RATE, 0, 'NONE', ''))
            file.writeframes((sound * 32767).round().astype('<i2').tobytes())
        size = (OUT / f'{name}.wav').stat().st_size
        total += size
        print(f'{name}: {length / RATE:.2f}s, peak {np.abs(sound).max():.2f}, loudness {loudness(sound):.4f}, {size // 1024} KB')
    print(f'{total // 1024} KB')


if __name__ == '__main__':
    main()
