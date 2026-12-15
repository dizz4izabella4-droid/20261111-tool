#!/usr/bin/env python3
"""放課後えいご：英文の語の学年・未登録語を検査するローカル補助ツール（制作・検査専用）。

学習画面（アプリ）は、このツールを読み込みません。入力ファイルは読むだけで書き換えません。
"""

from __future__ import annotations

import json
import os
import re
import sys
import unicodedata
from typing import Any, NoReturn

USAGE = "使い方: python3 word_level.py <after-class.json> --words <単語表.txt> [--out <出力.md>]"

VALID_GRADES = {"1", "2", "3", "高", "外"}
GRADE_RANK = {"1": 1, "2": 2, "3": 3, "高": 4}
GRADE_LABEL = {"1": "1年", "2": "2年", "3": "3年", "高": "高校"}

SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")
# 半角英字（アクセント付きのラテン文字を含む）と、語の途中の ' だけを語として数える。
WORD_RE = re.compile(r"[A-Za-zÀ-ɏ]+(?:'[A-Za-zÀ-ɏ]+)?")
JAPANESE_RE = re.compile(r"[぀-ヿ㐀-鿿ｦ-ﾟ]")
MIN_STEM = 3  # 活用から推定するときの、もとの語の最小の長さ（best→be のような誤吸収を防ぐ）

# (語尾, 置換文字列, 重ねルールか)
SUFFIX_RULES: list[tuple[str, str, bool]] = [
    ("ies", "y", False),
    ("es", "", False),
    ("s", "", False),
    ("ied", "y", False),
    ("ed", "", False),
    ("d", "", False),
    ("ed", "", True),
    ("ing", "", False),
    ("ing", "e", False),
    ("ing", "", True),
    ("ier", "y", False),
    ("er", "", False),
    ("r", "", False),
    ("er", "", True),
    ("iest", "y", False),
    ("est", "", False),
    ("st", "", False),
    ("est", "", True),
    ("ily", "y", False),
    ("ly", "", False),
]

WordMap = dict[str, tuple[str, str]]


def fail(message: str, code: int) -> NoReturn:
    sys.stderr.write(f"{message}\n")
    sys.exit(code)


def parse_args(argv: list[str]) -> tuple[str, str, str | None]:
    json_path: str | None = None
    words_path: str | None = None
    out_path: str | None = None

    i = 0
    while i < len(argv):
        arg = argv[i]
        if arg == "--words":
            if words_path is not None or i + 1 >= len(argv):
                fail(USAGE, 2)
            words_path = argv[i + 1]
            i += 2
        elif arg == "--out":
            if out_path is not None or i + 1 >= len(argv):
                fail(USAGE, 2)
            out_path = argv[i + 1]
            i += 2
        elif arg.startswith("-"):
            fail(USAGE, 2)
        else:
            if json_path is not None:
                fail(USAGE, 2)
            json_path = arg
            i += 1

    if json_path is None or words_path is None:
        fail(USAGE, 2)

    return json_path, words_path, out_path


def same_file(a: str, b: str) -> bool:
    return os.path.realpath(a) == os.path.realpath(b)


def load_words(path: str) -> tuple[WordMap, int, list[str]]:
    try:
        with open(path, "r", encoding="utf-8-sig") as f:
            lines = f.read().splitlines()
    except (OSError, UnicodeDecodeError):
        fail(f"読めません: {path}", 1)

    word_map: WordMap = {}
    word_count = 0
    notes: list[str] = []
    defined_at: dict[str, int] = {}

    for lineno, raw_line in enumerate(lines, 1):
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        parts = stripped.split("|")
        if len(parts) < 2:
            fail(f"単語表の {lineno} 行目の学年が違います", 1)
        headword = parts[0].strip().lower()
        grade = unicodedata.normalize("NFKC", parts[1].strip())
        if not headword or grade not in VALID_GRADES:
            fail(f"単語表の {lineno} 行目の学年が違います", 1)

        word_count += 1
        forms = [headword]
        if len(parts) >= 3:
            forms += [x.strip().lower() for x in parts[2].split(",") if x.strip()]
        for idx, form in enumerate(forms):
            prev = word_map.get(form)
            if prev is None:
                word_map[form] = (headword, grade)
                defined_at[form] = lineno
            elif prev != (headword, grade):
                kind = "見出し語" if idx == 0 else "変化形"
                diff = "学年が違います。" if prev[1] != grade and prev[0] == headword else ""
                notes.append(
                    f"単語表 {lineno} 行目の{kind}「{form}」は {defined_at[form]} 行目の"
                    f"「{prev[0]}（{prev[1]}）」と重なっています。{diff}先に書いた方を使います"
                )
            elif idx == 0:
                notes.append(f"単語表 {lineno} 行目の「{form}」は {defined_at[form]} 行目と同じ重複です")

    if word_count == 0:
        fail(f"単語表に語がありません: {path}", 1)

    return word_map, word_count, notes


def load_units(path: str) -> list[Any]:
    try:
        with open(path, "r", encoding="utf-8-sig") as f:
            text = f.read()
    except (OSError, UnicodeDecodeError):
        fail(f"読めません: {path}", 1)

    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        fail(f"形が違います: {path}", 1)

    if not isinstance(data, dict) or not isinstance(data.get("units"), list):
        fail(f"形が違います: {path}", 1)

    return data["units"]


def collect_sentences(question: dict[str, Any], notes: list[str], qid: str) -> list[str]:
    """問題の中の英文を集める。日本語を含まない ja（読解・リスニングの設問文）も英文として扱う。"""
    sentences: list[str] = []

    for key in ("en", "ja"):
        val = question.get(key)
        if isinstance(val, str) and val.strip():
            if key == "en" or not JAPANESE_RE.search(val):
                sentences.append(val)

    for key in ("choices", "model", "alt"):
        val = question.get(key)
        if val is None:
            continue
        if not isinstance(val, list):
            notes.append(f"{qid}：{key} が配列ではないので調べていません")
            continue
        for item in val:
            if isinstance(item, str):
                sentences.append(item)
            else:
                notes.append(f"{qid}：{key} の中に文字列でないものがあり、調べていません")

    words_val = question.get("words")
    if words_val is not None:
        if isinstance(words_val, list):
            str_words = [w for w in words_val if isinstance(w, str)]
            if len(str_words) != len(words_val):
                notes.append(f"{qid}：words の中に文字列でないものがあり、調べていません")
            if str_words:
                sentences.append(" ".join(str_words))
        else:
            notes.append(f"{qid}：words が配列ではないので調べていません")

    return sentences


def collect_passage_sentences(unit_id: str, passages: Any, notes: list[str]) -> list[tuple[str, list[str]]]:
    """単元の本文（passages[キー].lines の [話者, 英文]）の英文を集める。"""
    result: list[tuple[str, list[str]]] = []
    if passages is None:
        return result
    if not isinstance(passages, dict):
        notes.append(f"{unit_id}：passages が辞書ではないので本文を調べていません")
        return result
    for key, passage in passages.items():
        label = f"{unit_id} 本文「{key}」"
        lines = passage.get("lines") if isinstance(passage, dict) else None
        if not isinstance(lines, list):
            notes.append(f"{label}：lines が配列ではないので調べていません")
            continue
        sentences: list[str] = []
        for line in lines:
            if isinstance(line, list) and len(line) >= 2 and isinstance(line[1], str):
                sentences.append(line[1])
            elif isinstance(line, str):
                sentences.append(line)
            else:
                notes.append(f"{label}：[話者, 英文] の形でない行があり、調べていません")
        result.append((label, sentences))
    return result


def normalize_apostrophe(word: str) -> str:
    if "'" not in word:
        return word
    if word in ("o'clock", "ma'am"):
        return word
    if word == "can't":
        return "can"
    if word == "won't":
        return "will"
    if word == "shan't":
        return "shall"
    if word.endswith("n't"):
        return word[:-3]
    return word.split("'", 1)[0]


def extract_words(sentence: str) -> tuple[list[tuple[str, str]], int]:
    """(表記, 照合する形) の一覧と、固有名詞とみなして飛ばした語の数を返す。"""
    result: list[tuple[str, str]] = []
    skipped = 0
    sentence = sentence.replace("’", "'").replace("‘", "'")
    for sub in SENTENCE_SPLIT_RE.split(sentence):
        tokens = WORD_RE.findall(sub)
        for idx, raw_word in enumerate(tokens):
            if idx > 0 and raw_word[0].isupper() and raw_word != "I":
                skipped += 1
                continue
            surface = raw_word.lower()
            norm = normalize_apostrophe(surface)
            result.append((surface, norm))
    return result, skipped


def lookup_word(norm: str, word_map: WordMap) -> tuple[str, str, bool] | None:
    """(見出し語, 学年, 活用から推定したか)。単語表に書いた形は推定ではない。"""
    if norm in word_map:
        headword, grade = word_map[norm]
        return headword, grade, False

    for suffix, replacement, doubled in SUFFIX_RULES:
        if not norm.endswith(suffix):
            continue
        stem = norm[: -len(suffix)]
        if doubled:
            if len(stem) >= 3 and stem[-1] == stem[-2]:
                candidate = stem[:-1]
            else:
                continue
        else:
            candidate = stem + replacement
        if len(candidate) >= MIN_STEM and candidate in word_map:
            headword, grade = word_map[candidate]
            return headword, grade, True

    return None


def format_display(surface: str, target: str) -> str:
    if surface != target:
        return f"{surface} → {target}"
    return target


def build_report(
    units: list[Any], word_map: WordMap, word_count: int, table_notes: list[str]
) -> str:
    unit_count = 0
    question_count = 0
    passage_count = 0
    sentence_count = 0
    skipped_names = 0
    q_order = 0
    notes: list[str] = []
    unit_ids: set[str] = set()
    question_ids: set[str] = set()
    skipped_units = 0
    skipped_questions = 0

    # (sort_key, q_order, display, grade_label, label, unit_grade)
    above_grade: list[tuple[str, int, str, str, str, int]] = []
    # (sort_key, q_order, display, label, unit_grade)
    unknown: list[tuple[str, int, str, str, int]] = []
    # (sort_key, q_order, display, grade_label, label, unit_grade, above)
    inferred: list[tuple[str, int, str, str, str, int, bool]] = []

    def scan(label: str, sentences: list[str], unit_grade: int, order: int) -> None:
        nonlocal sentence_count, skipped_names
        seen: set[str] = set()
        for sentence in sentences:
            sentence_count += 1
            words, skipped = extract_words(sentence)
            skipped_names += skipped
            for surface, norm in words:
                found = lookup_word(norm, word_map)
                if found is None:
                    if norm in seen:
                        continue
                    seen.add(norm)
                    unknown.append((norm, order, format_display(surface, norm), label, unit_grade))
                    continue
                headword, word_grade, is_inferred = found
                key = f"~{norm}" if is_inferred else headword
                if key in seen:
                    continue
                seen.add(key)
                if word_grade == "外":
                    continue
                above = GRADE_RANK[word_grade] > unit_grade
                display = format_display(surface, headword)
                if is_inferred:
                    inferred.append(
                        (headword, order, display, GRADE_LABEL[word_grade], label, unit_grade, above)
                    )
                elif above:
                    above_grade.append(
                        (headword, order, display, GRADE_LABEL[word_grade], label, unit_grade)
                    )

    for index, unit in enumerate(units, 1):
        if not isinstance(unit, dict):
            skipped_units += 1
            notes.append(f"単元 {index} 番目：辞書ではないので調べていません")
            continue
        unit_id = str(unit.get("id", "")) or f"（id なし・{index} 番目）"
        grade = unit.get("grade")
        if isinstance(grade, bool) or not isinstance(grade, int) or grade not in (1, 2, 3):
            skipped_units += 1
            notes.append(f"単元 {unit_id}：grade が 1・2・3 の整数でない（{grade!r}）ので調べていません")
            continue
        if unit_id in unit_ids:
            notes.append(f"単元 {unit_id}：id が重複しています")
        unit_ids.add(unit_id)

        unit_count += 1
        for label, sentences in collect_passage_sentences(unit_id, unit.get("passages"), notes):
            passage_count += 1
            scan(label, sentences, grade, q_order)
            q_order += 1

        questions = unit.get("questions")
        if not isinstance(questions, list):
            notes.append(f"単元 {unit_id}：questions が配列ではないので問題を調べていません")
            continue

        for question in questions:
            if not isinstance(question, dict):
                skipped_questions += 1
                notes.append(f"単元 {unit_id}：辞書でない問題があり、調べていません")
                continue
            question_count += 1
            current_order = q_order
            q_order += 1
            raw_id = question.get("id")
            qid = str(raw_id) if isinstance(raw_id, str) and raw_id else ""
            if not qid:
                notes.append(f"単元 {unit_id}：id のない問題があります")
                qid = f"{unit_id}/（id なし）"
            elif qid in question_ids:
                notes.append(f"問題 {qid}：id が重複しています")
            question_ids.add(qid)

            scan(qid, collect_sentences(question, notes, qid), grade, current_order)

    above_grade.sort(key=lambda item: (item[0], item[1]))
    unknown.sort(key=lambda item: (item[0], item[1]))
    inferred.sort(key=lambda item: (item[0], item[1]))

    all_notes = table_notes + notes
    warnings: list[str] = []
    if sentence_count == 0:
        warnings.append(
            "調べた英文が 0 件です。下の「なし」は問題なしの意味ではありません（入力ファイルの形や中身を確かめてください）。"
        )
    if skipped_units or skipped_questions:
        warnings.append(
            f"調べられなかった単元 {skipped_units} 件・問題 {skipped_questions} 件があります。"
            "その分は下の結果に入っていません（下の「データの注意」を見てください）。"
        )

    lines: list[str] = [
        f"# 英文の語の検査（単元 {unit_count}、問題 {question_count}、本文 {passage_count}、単語表 {word_count} 語）",
        "",
        f"調べた英文：{sentence_count} 文。固有名詞とみなして飛ばした語：{skipped_names} 語"
        "（文の途中で大文字で始まる語は調べません）。",
        "",
    ]
    for w in warnings:
        lines.append(f"**警告：{w}**")
        lines.append("")

    lines.extend([f"## 学年より上の語（{len(above_grade)} 件）", ""])
    if above_grade:
        for _, _, display, g_label, label, u_grade in above_grade:
            lines.append(f"- {display}（{g_label}）：{label}（{u_grade}年）")
    else:
        lines.append("（なし）")

    lines.extend(["", f"## 単語表にない語（{len(unknown)} 件）", ""])
    if unknown:
        for _, _, display, label, u_grade in unknown:
            lines.append(f"- {display}：{label}（{u_grade}年）")
    else:
        lines.append("（なし）")

    lines.extend(
        [
            "",
            f"## 活用から推定した語（要確認）（{len(inferred)} 件）",
            "",
            "単語表に書いていない形を、語尾（-s -ed -ing -er -est -ly）を外して見出し語に当てたものです。"
            "当て違いがありえるので、上の2つとは分けています。",
            "",
        ]
    )
    if inferred:
        for _, _, display, g_label, label, u_grade, above in inferred:
            mark = "　※単元の学年より上" if above else ""
            lines.append(f"- {display}（{g_label}・推定）：{label}（{u_grade}年）{mark}")
    else:
        lines.append("（なし）")

    lines.extend(["", f"## データの注意（{len(all_notes)} 件）", ""])
    if all_notes:
        lines.extend(f"- {n}" for n in all_notes)
    else:
        lines.append("（なし）")

    return "\n".join(lines) + "\n"


def main(argv: list[str]) -> None:
    json_path, words_path, out_path = parse_args(argv)
    if out_path is not None and (same_file(out_path, json_path) or same_file(out_path, words_path)):
        fail(f"出力先が入力ファイルと同じです（上書きを防ぎました）: {out_path}", 2)
    word_map, word_count, table_notes = load_words(words_path)
    units = load_units(json_path)
    report = build_report(units, word_map, word_count, table_notes)

    if out_path is None:
        sys.stdout.write(report)
    else:
        try:
            with open(out_path, "w", encoding="utf-8", newline="\n") as f:
                f.write(report)
        except OSError:
            fail(f"書けません: {out_path}", 1)


if __name__ == "__main__":
    main(sys.argv[1:])
