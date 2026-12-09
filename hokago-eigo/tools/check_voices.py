#!/usr/bin/env python3
"""声（audio/c/*.mp3）が、読み上げる英文すべてにそろっているかを調べる。モデルは要らない。

    python3 hokago-eigo/tools/check_voices.py

合格：「欠け 0」「対応表と配合が食い違う 0」と出て、終了コードが 0。
欠けがあれば、build_voices.py を実行して作る（VOICE.md の手順）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_voices as bv  # noqa: E402

items, _ = bv.collect()
fixes = bv.load_fixes()
with open(os.path.join(bv.OUT, 'clips.json'), encoding='utf-8') as f:
    table = json.load(f)
clips = table.get('clips', {})
missing, mismatch, nofile = [], [], []
per = {}
for sp, t in items:
    k = bv.key(sp, t)
    want = bv.name_for(sp, t, fixes.get(k))
    per[sp] = per.get(sp, 0) + 1
    if k not in clips:
        missing.append(k)
    elif clips[k] != want:
        mismatch.append(k)
    if not os.path.isfile(os.path.join(bv.OUT, want)):
        nofile.append(k)
print('話者ごとの文の数：', dict(sorted(per.items())))
print(f'文 {len(items)} ／ 欠け {len(missing)}（表に無い）／ ファイル無し {len(nofile)} ／ 対応表と配合が食い違う {len(mismatch)}')
for label, lst in (('表に無い', missing), ('ファイル無し', nofile), ('食い違い', mismatch)):
    for k in lst[:10]:
        print(f'  {label}: {k}')
sys.exit(1 if (missing or nofile or mismatch) else 0)
