#!/usr/bin/env python3
"""text-to-voice の点検（モデル不要。正弦波の --stub 相当で動く）。

    python3 hokago-eigo/addons/text-to-voice/test_render.py

台本の読み取り・間と区間の計算・WAV/MP3 の出力・入力の拒否を確かめる。声の良し悪しは確かめない（耳で聴くこと）。
"""
import io
import os
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render  # noqa: E402


class Parse(unittest.TestCase):
    def test_tags_and_default(self):
        it = render.parse_script('Hello.\nmio: Hi!\n[sora] Bye.\n', 'brown')
        self.assertEqual([(i['speaker'], i['text']) for i in it],
                         [('brown', 'Hello.'), ('mio', 'Hi!'), ('sora', 'Bye.')])

    def test_speaker_only_line_switches(self):
        it = render.parse_script('[mio]\nA\nB\n', 'you')
        self.assertEqual([i['speaker'] for i in it], ['mio', 'mio'])

    def test_unknown_tag_is_text(self):
        it = render.parse_script('Note: this is text.', 'you')
        self.assertEqual(it[0]['text'], 'Note: this is text.')
        self.assertEqual(it[0]['speaker'], 'you')

    def test_blank_line_marks_break_and_symbol_lines_skipped(self):
        it = render.parse_script('A\n\n---\nB\n', 'you')
        self.assertEqual([i['text'] for i in it], ['A', 'B'])
        self.assertTrue(it[1]['break'])
        self.assertFalse(it[0]['break'])

    def test_bad_speaker(self):
        with self.assertRaises(render.BadInput):
            render.parse_script('x', 'nobody')

    def test_split_sentences(self):
        s = 'First sentence is here. Second one. ' + 'Third sentence goes on for a while to be long enough. ' + 'Last.'
        parts = render.split_sentences(s)
        self.assertEqual(' '.join(parts), s.strip())
        self.assertGreater(len(parts), 1)


class Synth(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = render.Engine(stub=True)

    def test_gaps_and_segments(self):
        text = 'one two\nmio: three\n\nmio: four\n'
        audio, sr, segs = render.synthesize(self.engine, render.parse_script(text, 'you'), gap=0.5)
        self.assertEqual([s['index'] for s in segs], [1, 2, 3])
        self.assertAlmostEqual(segs[1]['start'] - segs[0]['end'], 0.5 + render.GAP_SPEAKER, places=2)   # 話者が替わる
        self.assertAlmostEqual(segs[2]['start'] - segs[1]['end'], 0.5 + render.GAP_PARAGRAPH, places=2)  # 空行
        self.assertAlmostEqual(segs[-1]['end'], len(audio) / sr, places=2)

    def test_long_line_is_one_segment(self):
        text = ('This is a fairly long sentence that keeps going and going. ' * 8).strip()
        self.assertGreater(len(text), render.LONG_LINE)
        _, _, segs = render.synthesize(self.engine, render.parse_script(text, 'you'))
        self.assertEqual(len(segs), 1)

    def test_wav_output(self):
        import soundfile as sf
        data, segs, dur = render.render(self.engine, 'Hello there.', fmt='wav')
        audio, sr = sf.read(io.BytesIO(data))
        self.assertEqual(sr, 24000)
        self.assertAlmostEqual(len(audio) / sr, dur, places=2)

    def test_mp3_output(self):
        data, segs, dur = render.render(self.engine, 'Hello there.', fmt='mp3')
        self.assertTrue(data[:3] == b'ID3' or data[0] == 0xFF)   # MP3 の先頭
        self.assertGreater(len(data), 500)

    def test_rejects_bad_input(self):
        for kw in ({'text': ''}, {'text': '   \n'}, {'text': 'x' * (render.MAX_CHARS + 1)},
                   {'text': 'Hi', 'speed': 3.0}, {'text': 'Hi', 'gap': -1}, {'text': 'Hi', 'fmt': 'ogg'},
                   {'text': 'Hi', 'bitrate': '999k'}, {'text': '...'}):
            with self.assertRaises(render.BadInput, msg=str(kw)):
                render.render(self.engine, **kw)


class Japanese(unittest.TestCase):
    def test_japanese_lines_are_read(self):
        it = render.parse_script('こんにちは。\nmio: ありがとう！\n「」\n', 'you')
        self.assertEqual([(i['speaker'], i['text']) for i in it], [('you', 'こんにちは。'), ('mio', 'ありがとう！')])
        self.assertTrue(render.is_japanese('今日'))
        self.assertFalse(render.is_japanese('Hello, Mio!'))

    def test_japanese_sentences_split(self):
        self.assertEqual(len(render.split_sentences('あ' * 50 + '。' + 'い' * 50 + '！' + 'う' * 50 + '。')), 3)

    def test_every_speaker_has_a_japanese_voice(self):
        self.assertEqual(set(render.JA_VOICES), set(render.SPEAKERS))


class WebCopy(unittest.TestCase):
    """ブラウザ版（tts-worker.js）が読む voices.json が、build_voices.py の配役と同じか。"""
    def test_voices_json_matches_build_voices(self):
        import json
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices.json'), encoding='utf-8') as f:
            v = json.load(f)
        self.assertEqual(v['VOICES'], render.build_voices.VOICES,
                         'voices.json を build_voices.py の VOICES に合わせてください')
        self.assertEqual(v['SPEED'], render.build_voices.SPEED)


class ServerKit(unittest.TestCase):
    """配布用 zip（text-to-voice-server.zip）が、いまのファイルから作り直したものと同じか。"""
    def test_zip_is_up_to_date(self):
        import tempfile
        here = os.path.dirname(os.path.abspath(__file__))
        sys.path.insert(0, os.path.join(here, 'server-kit'))
        import make_kit
        with tempfile.TemporaryDirectory() as tmp:
            fresh = make_kit.build(os.path.join(tmp, 'k.zip'))
            with open(fresh, 'rb') as a, open(make_kit.OUT, 'rb') as b:
                self.assertEqual(a.read(), b.read(),
                                 'server-kit/make_kit.py を走らせて text-to-voice-server.zip を作り直してください')


if __name__ == '__main__':
    unittest.main(verbosity=2)
