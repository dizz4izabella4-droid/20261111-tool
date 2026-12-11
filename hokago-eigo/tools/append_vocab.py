#!/usr/bin/env python3
"""新しい単語の下書きを、重複を除いて vocab-high.txt / vocab-native.txt の末尾に足す。

  python3 hokago-eigo/tools/append_vocab.py high 下書き.txt

下書きは 1行1語（英語|品詞|意味|例文|例文の訳）。すでにある語（中学・高校・ネイティブ）と同じ語は
捨てて、捨てた語を表示する。足したあと build_vocab_extra.py を自動で実行する。
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, 'content')


def words_in(path):
    out = set()
    for line in open(path, encoding='utf-8'):
        if line.strip() and not line.startswith('#'):
            out.add(line.split('|')[0].strip().lower())
    return out


level, draft = sys.argv[1], sys.argv[2]
target = os.path.join(C, f'vocab-{level}.txt')
have = words_in(os.path.join(C, 'vocab-high.txt')) | words_in(os.path.join(C, 'vocab-native.txt'))
vq = open(os.path.join(ROOT, 'addons', 'vocab-quest.html'), encoding='utf-8').read()
have |= {m.group(1).lower() for m in re.finditer(r'\{\s*id:\s*"w\d+".*?\bw:\s*"([^"]+)"', vq)}
add, drop = [], []
for line in open(draft, encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#'):
        continue
    p = [x.strip() for x in line.split('|')]
    if len(p) != 5 or not all(p):
        drop.append(('項目不足', line[:50])); continue
    w = p[0].lower()
    if w in have:
        drop.append(('重複', p[0])); continue
    have.add(w); add.append('|'.join(p))
raw = open(target, encoding='utf-8').read()
with open(target, 'w', encoding='utf-8') as f:
    f.write(raw if raw.endswith('\n') else raw + '\n')
    f.write('\n'.join(add) + '\n')
print(f'足した {len(add)} 語 / 捨てた {len(drop)} 語', [d[1] for d in drop][:40])
sys.exit(subprocess.call([sys.executable, os.path.join(ROOT, 'tools', 'build_vocab_extra.py')]))
