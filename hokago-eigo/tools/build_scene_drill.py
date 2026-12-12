#!/usr/bin/env python3
"""content/scene-drill.txt（台本）を content/scene-drill.json にする。内容も検査する。

  python3 hokago-eigo/tools/build_scene_drill.py
形式は scene-drill.txt の冒頭に書いてある。エラーがあれば一覧を出して終了コード1。
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content', 'scene-drill.txt')
OUT = os.path.join(ROOT, 'content', 'scene-drill.json')
MANIFEST = os.path.join(ROOT, 'assets', 'portraits', 'gif', 'manifest.json')

# 画面で使うミオの定型の一言（声も作る）。レア演出のもの
UI = {
    'start':   {'en': "Let's start!", 'ja': 'さあ、始めよう！', 'face': 'ready_go'},
    'again':   {'en': "Let's try again!", 'ja': 'もう一回やってみよう！', 'face': 'go_ahead'},
    'star3':   {'en': 'Perfect! You sound so natural!', 'ja': 'パーフェクト！すごく自然だよ！', 'face': 'perfect'},
    'star2':   {'en': 'Nice! You did well.', 'ja': 'いいね！よくできました。', 'face': 'great_job'},
    'star1':   {'en': "Good try! Let's practice again.", 'ja': 'いい挑戦！もう一回練習しよう。', 'face': 'encourage'},
    'giggle1': {'en': 'Ha ha! Sorry, I forgot my line!', 'ja': 'あはは！ごめん、セリフ忘れちゃった！', 'face': 'big_laugh'},
    'giggle2': {'en': 'Oops! Let me try again.', 'ja': 'おっと！もう一回言うね。', 'face': 'oops'},
    'hint':    {'en': 'Psst! Try the polite one.', 'ja': 'ひそひそ…ていねいなほうを選んでみて。', 'face': 'secret_talk'},
    'streak':  {'en': "Wow! You're a natural!", 'ja': 'わあ！天才だね！', 'face': 'rock_star'},
    'jpwait':  {'en': 'Oh! Wait. Let me try Japanese!', 'ja': 'あっ！待って。日本語で話してみるね！', 'face': 'excited'},
    'jpend':   {'en': 'Thank you for helping me with Japanese!', 'ja': '日本語に付き合ってくれてありがとう！', 'face': 'thank_you'},
}


def main():
    faces = {f['id'] for f in json.load(open(MANIFEST, encoding='utf-8'))['faces']}
    errs = []
    scenes, jps = [], []
    cur = step = jp = None
    for n, raw in enumerate(open(SRC, encoding='utf-8'), 1):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        tag, _, rest = line.partition(' ')
        f = [x.strip() for x in rest.split(' | ')]
        w = f'行{n}'

        def need(k):
            if len(f) != k:
                errs.append(f'{w}: 項目が {len(f)} 個です（{k} 個必要）: {line[:40]}')
                return False
            return True
        if tag == '@':
            if not need(7):
                continue
            cur = {'id': f[0], 'title': f[1], 'icon': f[2], 'desc': f[3], 'intro': {'en': f[4], 'ja': f[5], 'face': f[6]}, 'steps': []}
            scenes.append(cur); step = jp = None
        elif tag == '?':
            if not need(3) or cur is None:
                continue
            step = {'en': f[0], 'ja': f[1], 'face': f[2], 'options': []}
            cur['steps'].append(step)
        elif tag == '+':
            if not need(6) or step is None:
                continue
            step['options'].append({'tone': f[0], 'en': f[1], 'ja': f[2], 'note': f[3], 'react': {'en': f[4], 'ja': f[5]}})
        elif tag == '!jp':
            if not need(5):
                continue
            jp = {'id': f[0], 'face': f[1], 'ja': f[2], 'voice': f[3], 'hint': f[4], 'options': []}
            jps.append(jp); cur = cur  # noqa
        elif tag == '~':
            if not need(6) or jp is None:
                continue
            jp['options'].append({'en': f[0], 'ja': f[1], 'react': {'ja': f[2], 'voice': f[3], 'hint': f[4], 'face': f[5]}})
        else:
            errs.append(f'{w}: 行頭の記号がわかりません: {tag}')

    ids = set()
    for s in scenes:
        if s['id'] in ids:
            errs.append(f"場面 {s['id']} が重複")
        ids.add(s['id'])
        if len(s['steps']) != 5:
            errs.append(f"場面 {s['id']}: 「?」が {len(s['steps'])} 個（5個にしてください）")
        if s['intro']['face'] not in faces:
            errs.append(f"場面 {s['id']}: 表情 {s['intro']['face']} がありません")
        for i, st in enumerate(s['steps'], 1):
            tones = sorted(o['tone'] for o in st['options'])
            if tones != ['a', 'b', 'c']:
                errs.append(f"場面 {s['id']} の{i}つ目: a・b・c が1つずつ必要です（{tones}）")
            if st['face'] not in faces:
                errs.append(f"場面 {s['id']} の{i}つ目: 表情 {st['face']} がありません")
            for o in st['options']:
                for k in ('en', 'ja', 'note'):
                    if not o[k]:
                        errs.append(f"場面 {s['id']} の{i}つ目: 空の項目 {k}")
    jids = set()
    for j in jps:
        if j['id'] in jids:
            errs.append(f"jp {j['id']} が重複")
        jids.add(j['id'])
        if j['face'] not in faces:
            errs.append(f"jp {j['id']}: 表情 {j['face']} がありません")
        if len(j['options']) != 3:
            errs.append(f"jp {j['id']}: 「~」が {len(j['options'])} 個（3個）")
        for o in j['options']:
            if o['react']['face'] not in faces:
                errs.append(f"jp {j['id']}: 表情 {o['react']['face']} がありません")
    for k, u in UI.items():
        if u['face'] not in faces:
            errs.append(f'UI {k}: 表情 {u["face"]} がありません')
    if errs:
        print('\n'.join(errs)); sys.exit(1)
    data = {'version': 1, 'about': '場面ドリル（addons/scene-drill.html）の台本。content/scene-drill.txt から tools/build_scene_drill.py が作る。手で直さない。', 'scenes': scenes, 'jp': jps, 'ui': UI}
    with open(OUT, 'w', encoding='utf-8') as fo:
        json.dump(data, fo, ensure_ascii=False, indent=1); fo.write('\n')
    n_lines = sum(1 + len(st['options']) * 2 for s in scenes for st in s['steps'])
    print(f'場面 {len(scenes)}、場面の中の会話 {sum(len(s["steps"]) for s in scenes)}、日本語ミオ {len(jps)}、台詞 約{n_lines}本 -> {OUT}')


main()
