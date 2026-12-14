#!/usr/bin/env python3
"""content/after-class.json の検査。 python3 hokago-eigo/tools/check_after_class.py
問題の choices は先頭が正解（画面では並べ替える）。"""
import csv, json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
d = json.loads((ROOT / 'content/after-class.json').read_text(encoding='utf-8'))
err, ids, units = [], set(), {u['id']: u for u in d['units']}
if len(units) != len(d['units']): err.append('単元 id 重複')
for u in d['units']:
    if len(u['questions']) < 4: err.append(u['id'] + ': 問題が4問未満')
    for q in u['questions']:
        if q['id'] in ids: err.append(q['id'] + ': id 重複')
        ids.add(q['id'])
        if not q.get('exp') or not q.get('ja'): err.append(q['id'] + ': 解説か日本語がない')
        if q['t'] == 'order':
            if len(q['words']) < 2: err.append(q['id'] + ': 語が足りない')
            for a in q.get('alt', []):
                if sorted(a.lower().rstrip('.?!').split()) != sorted(' '.join(q['words']).lower().rstrip('.?!').split()): err.append(q['id'] + ': alt の語が合わない')
        elif q['t'] == 'write':
            if not q.get('model') or not q.get('check'): err.append(q['id'] + ': お手本かチェック項目がない')
        else:
            if q['t'] in ('read', 'listen') and q.get('p') not in u.get('passages', {}): err.append(q['id'] + ': 本文がない')
            if len(q['choices']) != 3 or len(set(q['choices'])) != 3: err.append(q['id'] + ': 選択肢は異なる3つ')
            if q['t'] == 'blank' and q['en'].count('___') != 1: err.append(q['id'] + ': ___ は1か所')
rows = list(csv.DictReader((ROOT / 'tools/after_class_src/course.csv').open(encoding='utf-8')))
pos = {(r['grade'], r['block'], r['lesson']): r['pos_topic'] for r in csv.DictReader((ROOT / 'tools/after_class_src/pos_titles.csv').open(encoding='utf-8'))}
if [(int(r['grade']), int(r['month']), r['block'], int(r['lesson']), pos.get((r['grade'], r['block'], r['lesson']), r['topic'])) for r in rows] != [(s['grade'], s['month'], s['kind'], s['no'], s['title']) for s in d['sessions']]:
    err.append('回の一覧が course.csv と一致しない（順番も含む）')
seen, used = set(), set()
for s in d['sessions']:
    k = (s['grade'], s['kind'], s['no'])
    if k in seen: err.append(f'回の重複 {k}')
    seen.add(k)
    for u in s['units']:
        used.add(u)
        if u not in units: err.append(f'単元がない {k}: {u}')
    if not s['units'] and not s.get('why'): err.append(f'未対応の理由がない {k}')
for u in units:
    if u not in used: err.append(u + ': どの回にも使われていない')
for g in (1, 2, 3):
    n = [s for s in d['sessions'] if s['grade'] == g]
    print(f"中{g}: 回の登録 {len(n)}/{d['totals'][str(g)]}、対応 {sum(1 for s in n if s['units'])}、単元 {sum(u['grade'] == g for u in d['units'])}、問題 {sum(len(u['questions']) for u in d['units'] if u['grade'] == g)}")
for e in err: print('ERROR', e)
print('エラー', len(err)); sys.exit(1 if err else 0)
