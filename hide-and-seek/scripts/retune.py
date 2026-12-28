"""Moves the melody of a voice without changing its sound or its length (pitch-synchronous overlap-add)."""
import numpy as np

HOP = 0.005


def melody(audio, rate, low=140, high=560):
    """The pitch every 5 ms in half tones (MIDI numbers), 0 where the voice has none."""
    size = int(rate * 0.04)
    window = np.hanning(size)
    own = np.fft.irfft(np.abs(np.fft.rfft(window, 4 * size)) ** 2)[:size]
    first, last = int(rate / high), int(rate / low)
    padded = np.concatenate([np.zeros(size // 2), audio, np.zeros(size)])
    loudest = np.sqrt(np.mean(audio ** 2))
    found = []
    for at in range(0, len(audio), int(rate * HOP)):
        piece = padded[at:at + size]
        if np.sqrt(np.mean(piece ** 2)) < loudest * 0.06:
            found.append(0)
            continue
        spectrum = np.abs(np.fft.rfft((piece - piece.mean()) * window, 4 * size)) ** 2
        match = np.fft.irfft(spectrum)[:size] / np.maximum(own, own[0] * 0.01)
        match = match[first:last] / match[0]
        peaks = [i for i in range(1, len(match) - 1) if match[i - 1] <= match[i] >= match[i + 1] and match[i] > match.max() * 0.9]
        found.append(69 + 12 * np.log2(rate / (first + peaks[0]) / 440) if peaks and match.max() > 0.6 else 0)
    # Single wrong readings at the consonants.
    found = np.array(found)
    for i in range(2, len(found) - 2):
        near = found[i - 2:i + 3]
        if found[i] and abs(found[i] - np.median(near)) > 1.5:
            found[i] = np.median(near)
    return found


def retuned(audio, rate, points):
    """points: (seconds, half tone) pairs with straight lines between them. The parts without a pitch stay as they are."""
    notes = melody(audio, rate)
    wanted = np.interp(np.arange(len(notes)) * HOP, *zip(*points))
    note = lambda t: notes[min(len(notes) - 1, round(t / rate / HOP))]
    smooth = np.convolve(audio, np.hanning(rate // 900) / np.hanning(rate // 900).sum(), 'same')
    marks = []
    at = 0
    while at < len(audio):
        if note(at):
            period = rate / (440 * 2 ** ((note(at) - 69) / 12))
            # One mark for every swing of the voice, on its highest point.
            reach = int(period * (0.2 if marks and marks[-1][2] else 0.5))
            start = max(0, int(at) - reach)
            at = start + int(np.argmax(smooth[start:int(at) + reach + 1]))
            if marks and at <= marks[-1][0]:
                at = int(marks[-1][0] + period)
            marks.append((at, period, True))
        else:
            period = rate * 0.005
            marks.append((int(at), period, False))
        at += period
    out, weight = np.zeros(len(audio) + rate), np.zeros(len(audio) + rate)
    places = np.array([m[0] for m in marks])
    at = float(places[0])
    while at < places[-1]:
        place, period, voiced = marks[int(np.argmin(np.abs(places - at)))]
        half = int(period)
        window = np.hanning(2 * half + 1)
        start = int(round(at)) - half
        source = np.arange(place - half, place + half + 1)
        good = (source >= 0) & (source < len(audio)) & (start + np.arange(2 * half + 1) >= 0)
        out[(start + np.arange(2 * half + 1))[good]] += (audio[source[good]] * window[good])
        weight[(start + np.arange(2 * half + 1))[good]] += window[good]
        at += rate / (440 * 2 ** ((wanted[min(len(wanted) - 1, round(at / rate / HOP))] - 69) / 12)) if voiced else period
    return (out / np.maximum(weight, 0.35))[:len(audio)]
