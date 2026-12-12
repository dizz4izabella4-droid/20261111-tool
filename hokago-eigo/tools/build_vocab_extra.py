#!/usr/bin/env python3
"""単語クエストの追加単語（高校・ネイティブ）を、content/vocab-*.txt から content/vocab-extra.json に変換する。

  python3 hokago-eigo/tools/build_vocab_extra.py

- 元データ：content/vocab-high.txt、content/vocab-native.txt（1行1語、5項目を | で区切る）
    英単語|品詞|日本語の意味|例文|例文の日本語訳
- 行の順番で id と担当キャラを決める（高校 h001〜、ネイティブ n001〜）。足すときは必ず末尾に足す
  （途中に入れると、既存の語の担当キャラ＝声のファイル名が変わる）。
- 検査：5項目そろっているか、同じ語の重複、中学の語（vocab-quest.html）との重複、例文に単語が入っているか。
- 終了コード 0 で合格。エラーがあれば JSON は書かない。
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, 'content')
LEVELS = [
    ('high', '高校', 'vocab-high.txt', 'h', ['mio', 'denim', 'teal', 'brown']),
    ('native', 'ネイティブ', 'vocab-native.txt', 'n', ['brown', 'mio', 'denim', 'teal']),
]

base = set()
vq = open(os.path.join(ROOT, 'addons', 'vocab-quest.html'), encoding='utf-8').read()
for m in re.finditer(r'\{\s*id:\s*"w\d+".*?\bw:\s*"([^"]+)"', vq):
    base.add(m.group(1).lower())

errors, out, seen = [], [], {}
# 2026-12-12 本人指示：アオイ(denim)は英語の発音が苦手な設定なので、単語の収録には「これから増やさない」。
# すでに録音した語（FROZEN 件ぶん）は今のまま残し、それより後ろに足す語は denim を飛ばして割り当てる。
FROZEN = {'high': 2047, 'native': 325}


def char_for(lid, i, cycle):
    if i < FROZEN.get(lid, 0):
        return cycle[i % 4]
    rest = [c for c in cycle if c != 'denim']
    return rest[(i - FROZEN.get(lid, 0)) % len(rest)]


for lid, name, fn, pre, cycle in LEVELS:
    words = []
    for no, raw in enumerate(open(os.path.join(C, fn), encoding='utf-8'), 1):
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        p = [x.strip() for x in line.split('|')]
        if len(p) != 5 or not all(p):
            errors.append(f'{fn}:{no} 5項目そろっていない: {line[:60]}')
            continue
        w, pos, ja, ex, exja = p
        key = w.lower()
        if key in seen or key in base:
            errors.append(f'{fn}:{no} 重複: {w}（{seen.get(key, "中学")}）')
            continue
        seen[key] = fn
        stem = re.sub(r'(ing|ed|es|s|e|d)$', '', key.split()[0])[:4]
        if ' ' not in key and stem not in ex.lower() and key not in ex.lower():  # 熟語・句動詞は活用で形が変わるので見ない
            errors.append(f'{fn}:{no} 例文に単語が見当たらない: {w} / {ex}')
        i = len(words)
        words.append({'id': f'{pre}{i + 1:03d}', 'w': w, 'pos': pos, 'ja': ja, 'ex': ex, 'exJa': exja, 'char': char_for(lid, i, cycle)})
    out.append({'id': lid, 'name': name, 'words': words})

if errors:
    print('エラー', len(errors), '件')
    for e in errors:
        print(' ', e)
    sys.exit(1)
with open(os.path.join(C, 'vocab-extra.json'), 'w', encoding='utf-8') as f:
    json.dump({'levels': out}, f, ensure_ascii=False, indent=1)
print({l['id']: len(l['words']) for l in out}, '→ content/vocab-extra.json')
