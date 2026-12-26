#!/usr/bin/env python3
"""Makes the voices in public/voice/: every letter in the names of the animals, and the names
themselves, in Japanese (VOICEVOX, 四国めたん) and in English (Kokoro, af_heart).

Needs the VOICEVOX engine on port 50021 and the Python that has Kokoro:
  /Applications/VOICEVOX.app/Contents/Resources/vv-engine/run --port 50021   (in another terminal)
  ~/kokoro-env/bin/python3 letter-zoo/scripts/make_voices.py [file names without extension]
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

APP = Path(__file__).resolve().parent.parent
OUT = APP / 'public' / 'voice'
ENGINE = 'http://127.0.0.1:50021'
SPEAKER = 2   # 四国めたん（ノーマル）
RATE = 24000
# Where the pitch falls: left to itself the engine reads はち as "wachi" and かえる as "to go
# home". As many as there are morae means that it does not fall.
ACCENTS = {
    'cat': "ネ'コ", 'dog': "イヌ'", 'bee': "ハチ'", 'rabbit': "ウサギ'", 'chick': "ヒヨコ'",
    'pig': "ブタ'", 'cow': "ウシ'", 'goat': "ヤ'ギ", 'sheep': "ヒツジ'", 'hen': "ニワトリ'",
    'bear': "クマ'", 'deer': "シカ'", 'fox': "キツネ'", 'owl': "フク'ロオ", 'panda': "パ'ンダ",
    'crab': "カニ'", 'duck': "アヒル'", 'frog': "カエル'", 'seal': "アザ'ラシ", 'penguin': "ペンギン'",
    'tiger': "トラ'", 'zebra': "シマウマ'", 'lion': "ライオン'", 'koala': "コ'アラ",
    'ant': "アリ'", 'ladybug': "テント'オムシ", 'mouse': "ネズミ'", 'sparrow': "スズメ'", 'swallow': "ツバメ'",
    'horse': "ウマ'", 'donkey': "ロ'バ", 'alpaca': "アルパカ'", 'mole': "モグラ'", 'crow': "カ'ラス",
    'squirrel': "リ'ス", 'raccoon': "アライ'グマ", 'wolf': "オ'オカミ", 'boar': "イノシ'シ", 'bat': "コ'オモリ",
    'turtle': "カ'メ", 'otter': "カワウソ'", 'crane': "ツ'ル", 'flamingo': "フラミ'ンゴ", 'pelican': "ペリカン'",
    'carp': "コ'イ", 'platypus': "カモノ'ハシ", 'beetle': "カブト'ムシ", 'mantis': "カ'マキリ", 'cricket': "コ'オロギ",
    'dragonfly': "トンボ'", 'firefly': "ホ'タル", 'spider': "ク'モ", 'cicada': "セミ'", 'snail': "カタツ'ムリ",
    'lizard': "トカゲ'", 'snake': "ヘ'ビ", 'dolphin': "イルカ'", 'whale': "クジラ'", 'shark': "サメ'",
    'octopus': "タ'コ", 'squid': "イカ'", 'starfish': "ヒトデ'", 'jellyfish': "クラゲ'", 'shrimp': "エビ'",
    'tuna': "マグロ'", 'eel': "ウナギ'", 'elephant': "ゾ'オ", 'giraffe': "キリン'", 'hippo': "カ'バ",
    'rhino': "サ'イ", 'camel': "ラクダ'", 'hyena': "ハイエナ'", 'gazelle': "ガ'ゼル", 'armadillo': "アルマジロ'",
    'monkey': "サ'ル", 'gorilla': "ゴ'リラ", 'crocodile': "ワ'ニ", 'parrot': "オオム'", 'toucan': "オオハシ'",
    'sloth': "ナマケモノ'", 'chameleon': "カメレ'オン", 'tapir': "バ'ク", 'eagle': "ワシ'", 'hawk': "タカ'",
    'pigeon': "ハ'ト", 'quail': "ウズラ'", 'badger': "アナグマ'", 'weasel': "イタチ'", 'skunk': "スカ'ンク",
    'porcupine': "ヤマア'ラシ", 'llama': "ラ'マ", 'chinchilla': "チンチラ'", 'walrus': "セエウチ'", 'reindeer': "トナ'カイ",
    'moose': "ヘラジカ'", 'yak': "ヤ'ク", 'seagull': "カモメ'", 'bison': "バ'イソン", 'lynx': "オオヤマネコ'",
    'beluga': "シロイ'ルカ",
}


def animals():
    """The app's own table is the only list of names."""
    code = ("import('./src/rules/animals.ts').then((m) => process.stdout.write(JSON.stringify("
            "m.ANIMALS.map((a) => [a, m.nameOf(a, 'ja'), m.nameOf(a, 'en')]))))")
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', code.replace('./src', str(APP / 'src'))],
                                     cwd=APP, capture_output=True, text=True, check=True).stdout)


def post(path, body=None, **query):
    request = urllib.request.Request(f'{ENGINE}/{path}?{urllib.parse.urlencode(query)}', data=json.dumps(body).encode() if body else b'',
                                     headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read()


def katakana(letter):
    return chr(ord(letter) + 0x60) if 'ぁ' <= letter <= 'ゖ' else letter


# Said as fast as the others, these were taken for other words.
SLOW = {'squirrel', 'pelican', 'starfish', 'shrimp', 'hyena', 'gazelle', 'pigeon', 'llama', 'chinchilla'}


def japanese(kana, speed=0.95):
    query = json.loads(post('audio_query', speaker=SPEAKER, text='ア'))
    query['accent_phrases'] = json.loads(post('accent_phrases', speaker=SPEAKER, text=kana, is_kana='true'))
    query |= {'speedScale': speed, 'outputSamplingRate': RATE, 'outputStereo': False}
    return sf.read(io.BytesIO(post('synthesis', query, speaker=SPEAKER)))[0]


_pipeline = None
# Said twice, these came out as "bay", "Tuck", "blinks" and "J".
SENTENCES = {'bee': 'It is a bee.', 'hawk': 'It is a hawk.', 'lynx': 'It is a lynx.', 'G': 'The letter G.'}


def english(word, speed):
    """A word on its own comes out distorted, so it is said twice; this takes the second one,
    by the times the model gives for each word."""
    global _pipeline
    if _pipeline is None:
        from kokoro import KPipeline
        _pipeline = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
    [said] = _pipeline(SENTENCES.get(word, f'{word}, {word}.'), voice='af_heart', speed=speed)
    first, second = [t for t in said.tokens if t.text not in ',.'][-2:]
    audio = np.asarray(said.audio)
    # The times are rough: begin at the quietest moment around the end of the first.
    win = RATE // 100
    level = np.array([np.abs(audio[i:i + win]).max() for i in range(0, len(audio) - win, win)])
    low, high = int(first.end_ts * 100) - 8, int(second.start_ts * 100) + 4
    return audio[(low + int(np.argmin(level[low:high]))) * win:]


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


def save(name, audio):
    audio = finished(audio)
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name, audio, RATE, subtype='PCM_16')
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', wav.name, OUT / f'{name}.m4a'], check=True)
    print(f'{name}: {len(audio) / RATE:.2f} s, {(OUT / f"{name}.m4a").stat().st_size / 1024:.1f} KB')


def main():
    only = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    table = animals()
    makers = {}
    for animal, ja, en in table:
        makers[f'ja-{animal}'] = lambda animal=animal: japanese(ACCENTS[animal], 0.8 if animal in SLOW else 0.95)
        makers[f'en-{animal}'] = lambda en=en: english(en, 0.85)
        for letter in ja:
            makers[f'ja-{ord(letter):x}'] = lambda letter=letter: japanese(f"{katakana(letter)}'")
        for letter in en:
            makers[f'en-{letter}'] = lambda letter=letter: english(letter.upper(), 0.9)
    for name, make in makers.items():
        if not only or name in only:
            save(name, make())


if __name__ == '__main__':
    main()
