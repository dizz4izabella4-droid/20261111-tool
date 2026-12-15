"""word_level.py の自己検査（架空データだけを使う）。  python3 -I tests/test_word_level.py
正常例のほか、空・不正・重複・誤吸収・上書き防止が「問題なし」に見えないことを確かめる。"""
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TOOL = os.path.join(ROOT, "word_level.py")
SAMPLE = os.path.join(ROOT, "sample")

BASE_WORDS = "i|1\nbe|1|am,is,are\nthe|1\nstudent|1\ndo|1|does,did\nlike|1\nhe|1\nit|1\n"


def run(*args):
    p = subprocess.run([sys.executable, "-I", TOOL, *args], capture_output=True, text=True, encoding="utf-8")
    return p.returncode, p.stdout, p.stderr


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = self.tmp.name

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, name, text, raw=None):
        path = os.path.join(self.dir, name)
        with open(path, "wb") as f:
            f.write(raw if raw is not None else text.encode("utf-8"))
        return path

    def data(self, obj, name="d.json"):
        return self.write(name, json.dumps(obj, ensure_ascii=False))

    def units(self, units):
        return self.data({"units": units})

    def check(self, units, words=BASE_WORDS):
        code, out, err = run(self.units(units), "--words", self.write("w.txt", words))
        return code, out, err

    def test_sample_matches_report(self):
        code, out, _ = run(os.path.join(SAMPLE, "after-class.json"), "--words", os.path.join(SAMPLE, "words.txt"))
        with open(os.path.join(ROOT, "sample_report.md"), encoding="utf-8") as f:
            self.assertEqual(code, 0)
            self.assertEqual(out, f.read())

    def test_empty_units_is_warned(self):
        code, out, _ = self.check([])
        self.assertEqual(code, 0)
        self.assertIn("調べた英文が 0 件", out)

    def test_empty_word_table_is_error(self):
        code, _, err = self.check([], words="# コメントだけ\n")
        self.assertEqual(code, 1)
        self.assertIn("単語表に語がありません", err)

    def test_bad_grade_units_are_reported_not_hidden(self):
        units = [
            {"id": "u-str", "grade": "1", "questions": [{"id": "q1", "t": "blank", "en": "Zork is here."}]},
            {"id": "u-4", "grade": 4, "questions": [{"id": "q2", "t": "blank", "en": "Zork is here."}]},
            {"id": "u-none", "questions": []},
            {"id": "u-bool", "grade": True, "questions": []},
            "junk",
            {"id": "u-ok", "grade": 1, "questions": [{"id": "q4", "t": "blank", "en": "I am a student."}, "junk", 5]},
        ]
        code, out, _ = self.check(units)
        self.assertEqual(code, 0)
        self.assertIn("調べられなかった単元 5 件・問題 2 件", out)
        for needle in ("u-str", "u-4", "u-none", "u-bool"):
            self.assertIn(needle, out)
        self.assertIn("（単元 1、問題 1、", out)

    def test_questions_not_list(self):
        _, out, _ = self.check([{"id": "u", "grade": 1, "questions": "oops"}])
        self.assertIn("questions が配列ではない", out)

    def test_passage_and_english_ja_are_scanned(self):
        units = [{
            "id": "u", "grade": 3,
            "passages": {"p": {"lines": [["a", "Zorkle is wonderful."]]}},
            "questions": [{"id": "r1", "t": "read", "p": "p", "ja": "Is the quibble big?", "choices": ["Because."]},
                          {"id": "r2", "t": "blank", "ja": "彼は Plink と言った。", "en": "I am a student."}],
        }]
        _, out, _ = self.check(units)
        self.assertIn("zorkle：u 本文「p」", out)
        self.assertIn("quibble：r1", out)
        self.assertNotIn("plink", out)  # 日本語を含む ja は英文として調べない

    def test_inference_does_not_absorb_unknown_words(self):
        words = "be|1|am,is,are\non|1\nwe|1\nhe|1\nit|1\nthe|1\nis|1\nher|3\n"
        _, out, _ = self.check([{"id": "u", "grade": 1, "questions": [
            {"id": "s1", "t": "blank", "en": "The best bed is only here. West ones."}]}], words=words)
        unknown_part = out.split("## 単語表にない語")[1].split("## 活用から推定した語")[0]
        for w in ("best", "bed", "only", "west", "ones", "here"):
            self.assertIn(f"- {w}：", unknown_part, w)

    def test_inferred_is_listed_separately_with_grade_flag(self):
        words = "happy|2\nplay|1\n"
        _, out, _ = self.check([{"id": "u", "grade": 1, "questions": [
            {"id": "q1", "t": "blank", "en": "Happier plays."}]}], words=words)
        above = out.split("## 学年より上の語")[1].split("## 単語表にない語")[0]
        self.assertIn("（なし）", above)
        inferred = out.split("## 活用から推定した語")[1]
        self.assertIn("happier → happy（2年・推定）：q1（1年）　※単元の学年より上", inferred)
        self.assertIn("plays → play（1年・推定）", inferred)

    def test_curly_apostrophe_and_accents(self):
        _, out, _ = self.check([{"id": "u", "grade": 1, "questions": [
            {"id": "c1", "t": "blank", "en": "I don’t like café."}]}])
        unknown_part = out.split("## 単語表にない語")[1].split("## 活用から推定した語")[0]
        self.assertIn("- café：", unknown_part)
        for bad in ("- don：", "- t：", "- caf："):
            self.assertNotIn(bad, unknown_part)

    def test_word_table_conflicts_bom_and_fullwidth_grade(self):
        words = "﻿# 見出し\na|1\na|3\nbe|1|am\nam|3\nx|２\n"
        code, out, _ = self.check([{"id": "u", "grade": 1, "questions": []}], words=words)
        self.assertEqual(code, 0)
        self.assertIn("単語表 3 行目の見出し語「a」は 2 行目", out)
        self.assertIn("単語表 5 行目の見出し語「am」は 4 行目", out)
        self.assertNotIn("単語表 6 行目", out)

    def test_bad_word_table_lines_fail_loudly(self):
        for words in ("a\n", "a|9\n", "|1\n"):
            code, _, err = self.check([], words=words)
            self.assertEqual(code, 1, words)
            self.assertIn("行目の学年が違います", err)

    def test_duplicate_and_missing_ids_noted(self):
        q = {"id": "x", "t": "blank", "en": "I am a student."}
        _, out, _ = self.check([
            {"id": "u", "grade": 1, "questions": [q, dict(q), {"t": "blank", "en": "I am."}]},
            {"id": "u", "grade": 2, "questions": []},
        ])
        self.assertIn("問題 x：id が重複", out)
        self.assertIn("id のない問題", out)
        self.assertIn("単元 u：id が重複", out)

    def test_out_cannot_overwrite_inputs(self):
        data = self.units([{"id": "u", "grade": 1, "questions": []}])
        words = self.write("w.txt", BASE_WORDS)
        for target in (data, words):
            before = hashlib.sha256(open(target, "rb").read()).hexdigest()
            code, _, err = run(data, "--words", words, "--out", target)
            self.assertEqual(code, 2)
            self.assertIn("上書きを防ぎました", err)
            self.assertEqual(hashlib.sha256(open(target, "rb").read()).hexdigest(), before)

    def test_out_writes_report_elsewhere_and_inputs_untouched(self):
        data = self.units([{"id": "u", "grade": 1, "questions": [{"id": "q", "t": "blank", "en": "I am."}]}])
        words = self.write("w.txt", BASE_WORDS)
        hashes = [hashlib.sha256(open(p, "rb").read()).hexdigest() for p in (data, words)]
        out = os.path.join(self.dir, "r.md")
        code, stdout, _ = run(data, "--words", words, "--out", out)
        self.assertEqual((code, stdout), (0, ""))
        self.assertTrue(open(out, encoding="utf-8").read().startswith("# 英文の語の検査"))
        self.assertEqual(hashes, [hashlib.sha256(open(p, "rb").read()).hexdigest() for p in (data, words)])

    def test_unreadable_and_broken_inputs(self):
        words = self.write("w.txt", BASE_WORDS)
        self.assertEqual(run(os.path.join(self.dir, "nothing.json"), "--words", words)[0], 1)
        self.assertEqual(run(self.write("b.json", "not json"), "--words", words)[0], 1)
        self.assertEqual(run(self.data([1, 2]), "--words", words)[0], 1)
        self.assertEqual(run(self.write("n.json", "", raw=b"\xff\xfe\x00"), "--words", words)[0], 1)
        self.assertEqual(run(self.units([]), "--words", os.path.join(self.dir, "nothing.txt"))[0], 1)

    def test_usage_errors(self):
        self.assertEqual(run()[0], 2)
        self.assertEqual(run("a.json")[0], 2)
        self.assertEqual(run("a.json", "--words")[0], 2)
        self.assertEqual(run("a.json", "--words", "w.txt", "--bogus")[0], 2)


if __name__ == "__main__":
    unittest.main(verbosity=2)
