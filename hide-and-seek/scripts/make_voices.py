#!/usr/bin/env python3
"""Makes the voices in public/voice/: the calls of the game and the names of the friends
(VOICEVOX, 四国めたん).

Needs the VOICEVOX engine on port 50021 and a Python with numpy and soundfile:
  /Applications/VOICEVOX.app/Contents/Resources/vv-engine/run --port 50021   (in another terminal)
  ~/kokoro-env/bin/python3 hide-and-seek/scripts/make_voices.py [file names without extension]
Encodes with afconvert, which comes with macOS.
"""
import io
import json
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

OUT = Path(__file__).resolve().parent.parent / 'public' / 'voice'
ENGINE = 'http://127.0.0.1:50021'
SPEAKER = 2   # 四国めたん（ノーマル）
RATE = 24000
# In the engine's own notation: ' is where the pitch falls. As many morae before it as there
# are means that it does not fall.
WORDS = {
    'ready': "モオ'/イイカ'イ？", 'hidden': "モオ'/イイヨ'", 'who': "ダ'レカナ？", 'where': "ド'コカナ？",
    'found': "ミイ'ツケタ", 'boo': "バ'ア",
    'rabbit': "ウサギサン'", 'chick': "ヒヨコサン'", 'bear': "クマサン'", 'kitten': "コネコサン'", 'puppy': "コイヌサン'",
    'squirrel': "リ'スサン", 'penguin': "ペンギンサン'", 'sheep': "ヒツジサン'", 'lion': "ライオンサン'", 'owl': "フク'ロオサン",
    'unicorn': "ユニコ'オンサン", 'dragon': "ドラ'ゴンサン",
    'strawberryFairy': "イチゴノ'/ヨオセエサン'", 'mermaid': "ニンギョヒ'メサン", 'starWizard': "ホシノ'/マホオツ'カイサン",
    'flowerFairy': "オハナノ'/ヨオセエサン'", 'smallPrincess': "オヒ'メサマ", 'ballerina': "バレリ'イナサン",
    'sunFairy': "オヒサマノ'/ヨオセエサン'", 'bubbleFairy': "アワ'ノ/ヨオセエサン'", 'angel': "テ'ンシサン",
    'grapeWitch': "ブドオノ'/マ'ジョサン", 'rainbowQueen': "ニジノ'/ジョオ'オサマ", 'shoemaker': "クツ'ヤノ/コビトサン'",
}
SPEED = {'ready': 0.7, 'hidden': 0.72, 'found': 0.8, 'boo': 0.6, 'squirrel': 0.8}
# How much longer the first consonant is held: without it, りす was heard as いす.
HOLD = {'squirrel': 2.2}
# The friends answer from the forest in a smaller voice than ココ's.
PITCH = {'hidden': 0.06, 'boo': 0.05, 'ready': 0.02}


def post(path, body=None, **query):
    request = urllib.request.Request(f'{ENGINE}/{path}?{urllib.parse.urlencode(query)}', data=json.dumps(body).encode() if body else b'',
                                     headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read()


def spoken(name):
    query = json.loads(post('audio_query', speaker=SPEAKER, text='ア'))
    query['accent_phrases'] = json.loads(post('accent_phrases', speaker=SPEAKER, text=WORDS[name], is_kana='true'))
    if name in HOLD:
        query['accent_phrases'][0]['moras'][0]['consonant_length'] *= HOLD[name]
    query |= {'speedScale': SPEED.get(name, 0.95), 'pitchScale': PITCH.get(name, 0), 'outputSamplingRate': RATE, 'outputStereo': False}
    return sf.read(io.BytesIO(post('synthesis', query, speaker=SPEAKER)))[0]


def finished(audio):
    """Without the silence around it, and as loud as all the others."""
    audio = np.asarray(audio, dtype=np.float64)
    loud = np.flatnonzero(np.abs(audio) > np.abs(audio).max() * 0.02)
    # A soft "h" or "f" begins well before it gets that loud.
    first = np.flatnonzero(np.abs(audio) > np.abs(audio).max() * 0.004)[0]
    audio = audio[max(0, first - RATE // 40, loud[0] - RATE // 8):loud[-1] + RATE // 14].copy()
    fade = RATE // 100
    audio[:fade // 2] *= np.linspace(0, 1, fade // 2)
    audio[-fade * 3:] *= np.linspace(1, 0, fade * 3)
    win = RATE // 50
    power = np.array([np.mean(audio[i:i + win] ** 2) for i in range(0, max(1, len(audio) - win), win)])
    gain = 0.13 / np.sqrt(power[power > power.max() * 0.1].mean())
    return audio * min(gain, 0.92 / np.abs(audio).max())


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or WORDS:
        audio = finished(spoken(name))
        with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
            sf.write(wav.name, audio, RATE, subtype='PCM_16')
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', wav.name, OUT / f'{name}.m4a'], check=True)
        print(f'{name}: {len(audio) / RATE:.2f} s, {(OUT / f"{name}.m4a").stat().st_size / 1024:.1f} KB')


if __name__ == '__main__':
    main()
