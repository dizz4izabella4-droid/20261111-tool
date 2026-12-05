#!/usr/bin/env python3
"""テキストを読み上げて、録音データ（MP3 / WAV）にする。

    python3 hokago-eigo/addons/text-to-voice/render.py --models <モデルのフォルダ> --text "Hello! Nice to meet you." -o hello.mp3
    python3 hokago-eigo/addons/text-to-voice/render.py --models DIR --file script.txt --speaker mio -o talk.mp3 --segments

声の作り方は tools/build_voices.py（本番）と同じ：VOICES・SPEED はそこから読み込む。
Kokoro-82M で合成 → ffmpeg で MP3（24000Hz・モノラル・既定 48kbps）。.wav を指定すれば WAV。

台本の書き方（1行＝1つの台詞。行のあいだに無音を入れてつなぐ）
    Hello!                      ← 既定の話者（--speaker）で読む
    mio: Nice to meet you.      ← 「話者名: 」を付けると、その行だけ話者が替わる
    [sora] See you tomorrow.    ← 「[話者名] 」でもよい
    [brown]                     ← 話者名だけの行は、以降の行の既定の話者を替える
    （空行）                    ← 段落の切れ目。無音が少し長くなる
話者名は VOICES のもの（you / mio / sora / brown）。ほかの「Note: …」などは、そのまま英文として読む。

content/voice-fixes.json（読みの手直し）に同じ「話者|英文」があれば、本番と同じ読みにする（--no-fixes で無効）。
--stub を付けるとモデルなしで動く（声の代わりに正弦波。画面・手順の確認用）。
"""
import argparse
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

sys.dont_write_bytecode = True                         # リポジトリに __pycache__ を作らない

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))           # hokago-eigo/
sys.path.insert(0, os.path.join(APP, 'tools'))
try:
    import build_voices  # noqa: E402  VOICES・SPEED・key()・FIXES をそのまま使う
except ImportError:      # 配布用（text-to-voice-server.zip）：リポジトリの外なので、同じフォルダの voices.json を読む
    import types
    with open(os.path.join(HERE, 'voices.json'), encoding='utf-8') as _f:
        _v = json.load(_f)
    build_voices = types.SimpleNamespace(
        VOICES=_v['VOICES'], SPEED=_v['SPEED'], FIXES=os.path.join(HERE, 'voice-fixes.json'),
        key=lambda speaker, text: f'{speaker}|{text.strip()}')

SR = 24000                                             # 本番の音声と同じサンプリング周波数
GAP = 0.55                                             # 台詞の間（アプリ・build_audio.py と同じ）
GAP_SPEAKER = 0.2                                      # 話者が替わるときに足す秒数（同上）
GAP_PARAGRAPH = 0.5                                    # 空行（段落の切れ目）で足す秒数
GAP_SENTENCE = 0.25                                    # 長い行を文で割ったときの文のあいだ
LONG_LINE = 300                                        # これより長い行は文ごとに分けて読む
MAX_CHARS = 20000                                      # 1回に読む文字数の上限
SPEED_RANGE = (0.6, 1.4)                               # 速さ（本番の速さに掛ける倍率）
MP3_BITRATES = ('48k', '64k', '96k', '128k', '192k')   # 48k はアプリの音声と同じ

SPEAKERS = list(build_voices.VOICES)
with open(os.path.join(HERE, 'voices.json'), encoding='utf-8') as _f:
    JA_VOICES = json.load(_f).get('JA_VOICES', {})        # 日本語の行で使う声（英語の配役とは別）
_JA = re.compile(r'[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff々〆ｦ-ﾟ]')


def is_japanese(text):
    return bool(_JA.search(text))
_TAG = re.compile(r'^\s*(?:\[\s*([A-Za-z0-9_]+)\s*\]|([A-Za-z0-9_]+)\s*[:：])\s*(.*)$')


class BadInput(Exception):
    pass


def parse_script(text, default_speaker='you'):
    """台本 → [{'speaker','text','break'}]。break は直前に空行があったか。"""
    if default_speaker not in build_voices.VOICES:
        raise BadInput(f'話者がありません：{default_speaker!r}（{" / ".join(SPEAKERS)}）')
    cur, para, items = default_speaker, False, []
    for raw in text.replace('\r\n', '\n').replace('\r', '\n').split('\n'):
        line = raw.strip()
        if not line:
            para = bool(items)
            continue
        sp = cur
        m = _TAG.match(line)
        if m and (m.group(1) or m.group(2)) in build_voices.VOICES:
            sp = m.group(1) or m.group(2)
            line = m.group(3).strip()
            if not line:                               # 話者名だけの行：以降の既定を替える
                cur = sp
                continue
        line = re.sub(r'\s+', ' ', line)
        if not (re.search(r'[A-Za-z0-9]', line) or is_japanese(line)):   # 記号だけの行は読めない
            continue
        items.append({'speaker': sp, 'text': line, 'break': para})
        para = False
    return items


def split_sentences(s):
    """長い行を文ごとに分ける（. ! ? の後ろの空白で切る）。"""
    parts = [p.strip() for p in re.split(r'(?<=[.!?])\s+|(?<=[。！？])', s) if p.strip()]
    out, buf = [], ''
    for p in parts:                                    # 短すぎる文は前とつなぐ
        buf = f'{buf} {p}'.strip() if len(buf) < 40 else (out.append(buf) or p)
    if buf:
        out.append(buf)
    return out


class Engine:
    """本番（build_voices.py）と同じ手順で声を作る。stub=True ならモデルなしの正弦波。"""

    def __init__(self, models='', stub=False):
        self.stub = stub
        self.lock = threading.Lock()
        self.k = None
        self.styles, self.ja_styles = {}, {}
        if not stub:
            for n in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
                if not os.path.isfile(os.path.join(models, n)):
                    raise FileNotFoundError(f'モデルが見つかりません：{os.path.join(models, n)}（--models か KOKORO_DIR で指定）')
            from kokoro_onnx import Kokoro
            self.k = Kokoro(os.path.join(models, 'kokoro-v1.0.onnx'), os.path.join(models, 'voices-v1.0.bin'))
            self.styles = {sp: sum(w * self.k.get_voice_style(n) for n, w in spec)
                           for sp, spec in build_voices.VOICES.items()}
            self.ja_styles = {sp: sum(w * self.k.get_voice_style(n) for n, w in spec)
                              for sp, spec in JA_VOICES.items()}
        self.ja_g2p = None

    def japanese(self, text):
        """日本語の文 → 音素（misaki の JAG2P。初めて使うときに読み込む）。"""
        if self.ja_g2p is None:
            try:
                from misaki import ja
            except ImportError:
                raise BadInput('日本語を読むには部品が要ります：pip install "misaki[ja]==0.7.4"')
            self.ja_g2p = ja.JAG2P()
        ph = self.ja_g2p(text)
        if not ph.strip():
            raise BadInput(f'読める音がありません：{text}')
        return ph

    def create(self, speaker, text, fix, speed):
        """(音声 float32 の配列, サンプリング周波数)。build_voices.main() の合成部分と同じ分岐。"""
        fx = fix or {}
        sp_ = build_voices.SPEED * fx.get('speedScale', 1.0) * speed
        if self.stub:
            import numpy as np
            sec = min(6.0, 0.3 + 0.05 * len(text)) / sp_
            f = {'you': 220, 'mio': 330, 'sora': 262, 'brown': 294}.get(speaker, 440)
            t = np.arange(int(SR * sec)) / SR
            return (0.2 * np.sin(2 * math.pi * f * t)).astype('float32'), SR
        with self.lock:
            if not fx.get('phonemes') and is_japanese(fx.get('sayAs') or text):
                if speaker not in self.ja_styles:
                    raise BadInput(f'日本語の声が決まっていません：{speaker}（voices.json の JA_VOICES）')
                return self.k.create(self.japanese(fx.get('sayAs') or text), voice=self.ja_styles[speaker], speed=sp_, is_phonemes=True)
            if fx.get('phonemes'):
                return self.k.create(fx['phonemes'], voice=self.styles[speaker], speed=sp_, is_phonemes=True)
            return self.k.create(fx.get('sayAs') or text, voice=self.styles[speaker], speed=sp_, lang='en-us')


def load_fixes():
    try:
        with open(build_voices.FIXES, encoding='utf-8') as f:
            return json.load(f).get('fixes', {})
    except FileNotFoundError:
        return {}


def synthesize(engine, items, speed=1.0, gap=GAP, fixes=None):
    """台本の行を順に読み、無音をはさんでつなぐ。(音声, 周波数, 区間のリスト)。

    区間は {'index','speaker','text','start','end'}（秒）。1行が文に分かれても、区間は1行ぶん。
    """
    import numpy as np
    fixes = fixes or {}
    chunks, segs, t, prev = [], [], 0.0, None

    def silence(sec):
        nonlocal t
        if sec > 0:
            chunks.append(np.zeros(int(SR * sec), dtype='float32'))
            t += int(SR * sec) / SR

    for i, it in enumerate(items):
        sp, text = it['speaker'], it['text']
        if prev is not None:
            silence(gap + (GAP_SPEAKER if sp != prev else 0) + (GAP_PARAGRAPH if it.get('break') else 0))
        fix = fixes.get(build_voices.key(sp, text))
        pieces = [text] if (len(text) <= LONG_LINE or fix) else split_sentences(text)
        start = t
        for j, piece in enumerate(pieces):
            if j:
                silence(GAP_SENTENCE)
            audio, sr = engine.create(sp, piece, fix if len(pieces) == 1 else None, speed)
            if sr != SR:
                raise RuntimeError(f'サンプリング周波数が想定と違います：{sr}')
            a = np.asarray(audio, dtype='float32')
            chunks.append(a)
            t += len(a) / SR
        segs.append({'index': i + 1, 'speaker': sp, 'text': text, 'start': round(start, 3), 'end': round(t, 3)})
        prev = sp
    if not chunks:
        raise BadInput('読む文がありません（英数字を含む行を入れてください）')
    return np.concatenate(chunks), SR, segs


def encode(audio, sr, fmt='mp3', bitrate='48k'):
    """録音データのバイト列。MP3 は本番と同じ ffmpeg の引数（24000Hz・モノラル）。"""
    import soundfile as sf
    if fmt == 'wav':
        buf = io.BytesIO()
        sf.write(buf, audio, sr, format='WAV', subtype='PCM_16')
        return buf.getvalue()
    if fmt != 'mp3':
        raise BadInput(f'形式は mp3 か wav です：{fmt!r}')
    if bitrate not in MP3_BITRATES:
        raise BadInput(f'ビットレートは {" / ".join(MP3_BITRATES)} のどれかです：{bitrate!r}')
    if not shutil.which('ffmpeg'):                     # ffmpeg が無いパソコン（配布用の Windows など）は lameenc で
        return encode_mp3_lameenc(audio, sr, bitrate)
    with tempfile.TemporaryDirectory() as tmp:
        wav, mp3 = os.path.join(tmp, 'x.wav'), os.path.join(tmp, 'x.mp3')
        sf.write(wav, audio, sr)
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ar', str(SR), '-ac', '1', '-b:a', bitrate, mp3],
                           capture_output=True, text=True)
        if r.returncode:
            raise RuntimeError(f'ffmpeg に失敗：{r.stderr.strip()}')
        with open(mp3, 'rb') as f:
            return f.read()


def encode_mp3_lameenc(audio, sr, bitrate):
    """ffmpeg を使わない MP3（pip の lameenc）。24kHz の MP3 は 160kbps が上限なので、それより上は 160kbps にする。"""
    try:
        import lameenc
    except ImportError:
        raise BadInput('MP3 にするには ffmpeg か lameenc（pip install lameenc）が要ります。WAV なら保存できます')
    import numpy as np
    pcm = (np.clip(np.asarray(audio, dtype='float32'), -1, 1) * 32767).astype('<i2').tobytes()
    enc = lameenc.Encoder()
    enc.set_bit_rate(min(160, int(bitrate.rstrip('k'))))
    enc.set_in_sample_rate(sr)
    enc.set_channels(1)
    enc.set_quality(2)
    return bytes(enc.encode(pcm) + enc.flush())

def render(engine, text, speaker='you', speed=1.0, gap=GAP, fmt='mp3', bitrate='48k', use_fixes=True):
    """テキスト → (録音データ, 区間のリスト, 長さ秒)。画面とコマンドの共通の入口。"""
    if not isinstance(text, str) or not text.strip():
        raise BadInput('読ませるテキストが空です')
    if len(text) > MAX_CHARS:
        raise BadInput(f'長すぎます（{len(text)} 文字。上限 {MAX_CHARS} 文字）')
    if not SPEED_RANGE[0] <= speed <= SPEED_RANGE[1]:
        raise BadInput(f'速さは {SPEED_RANGE[0]}〜{SPEED_RANGE[1]} 倍にしてください')
    if not 0 <= gap <= 5:
        raise BadInput('台詞の間は 0〜5 秒にしてください')
    items = parse_script(text, speaker)
    audio, sr, segs = synthesize(engine, items, speed, gap, load_fixes() if use_fixes else None)
    return encode(audio, sr, fmt, bitrate), segs, round(len(audio) / sr, 3)


def main():
    ap = argparse.ArgumentParser(description='テキストを読み上げて MP3 / WAV にする')
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument('--text', help='読ませるテキスト（改行は \\n ではなく実際の改行）')
    src.add_argument('--file', help='読ませるテキストのファイル（UTF-8。「-」で標準入力）')
    ap.add_argument('-o', '--out', required=True, help='出力ファイル（.mp3 か .wav）')
    ap.add_argument('--models', default=os.environ.get('KOKORO_DIR', ''), help='kokoro-v1.0.onnx と voices-v1.0.bin のフォルダ')
    ap.add_argument('--speaker', default='you', choices=SPEAKERS, help='既定の話者')
    ap.add_argument('--speed', type=float, default=1.0, help='速さ（本番に掛ける倍率。0.6〜1.4）')
    ap.add_argument('--gap', type=float, default=GAP, help='台詞の間（秒）')
    ap.add_argument('--bitrate', default='48k', choices=MP3_BITRATES, help='MP3 のビットレート')
    ap.add_argument('--segments', action='store_true', help='各行の開始・終了時刻を <出力>.json にも書く')
    ap.add_argument('--no-fixes', action='store_true', help='voice-fixes.json の手直しを使わない')
    ap.add_argument('--stub', action='store_true', help='モデルなしで動かす（正弦波）')
    a = ap.parse_args()
    ext = os.path.splitext(a.out)[1].lower()
    if ext not in ('.mp3', '.wav'):
        sys.exit('出力ファイルは .mp3 か .wav にしてください')
    if a.file:
        text = sys.stdin.read() if a.file == '-' else open(a.file, encoding='utf-8').read()
    else:
        text = a.text
    try:
        engine = Engine(a.models, stub=a.stub)
        data, segs, dur = render(engine, text, a.speaker, a.speed, a.gap, ext[1:], a.bitrate, not a.no_fixes)
    except (BadInput, FileNotFoundError) as e:
        sys.exit(str(e))
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'wb') as f:
        f.write(data)
    print(f'{a.out}：{len(segs)} 行、{dur:.1f} 秒、{len(data) // 1024} KB')
    if a.segments:
        p = os.path.splitext(a.out)[0] + '.json'
        with open(p, 'w', encoding='utf-8') as f:
            json.dump({'src': os.path.basename(a.out), 'duration': dur, 'segments': segs}, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(f'区間：{p}')


if __name__ == '__main__':
    main()
