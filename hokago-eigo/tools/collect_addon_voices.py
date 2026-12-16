#!/usr/bin/env python3
"""追加モジュール（vocab-quest / sentence-builder / chat-plus）の英文を抽出し、
build_voices.py（Kokoro）用のリスト・JSONを書き出す補助スクリプト。

  python3 hokago-eigo/tools/collect_addon_voices.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ADDONS = os.path.join(ROOT, 'addons')
OUT = os.path.join(ROOT, 'content', 'addon-voice-lines.json')


def extract_lines():
    items = []
    seen = set()

    def add(sp, text, src):
        t = (text or '').strip()
        if not t or (sp, t) in seen:
            return
        if re.search(r'[぀-ヿ一-鿿]', t):  # 日本語の文は英語の声で読めないので集めない（端末の読み上げ）
            return
        seen.add((sp, t))
        items.append({'speaker': sp, 'text': t, 'source': src})

    vq_path = os.path.join(ADDONS, 'vocab-quest.html')
    if os.path.isfile(vq_path):
        txt = open(vq_path, encoding='utf-8').read()
        for m in re.finditer(r'char:\s*"(\w+)".*?w:\s*"([^"]+)".*?ex:\s*"([^"]+)"', txt):
            sp = {'mio': 'mio', 'denim': 'girlB', 'teal': 'girlC'}.get(m.group(1), 'mio')
            add(sp, m.group(2), 'vocab-quest:word')
            add(sp, m.group(3), 'vocab-quest:example')
            if m.group(1) == 'denim':  # 聞き流しモードの「ミオの声」用（アオイの語もミオの声で読めるように）
                add('mio', m.group(2), 'vocab-listen:mio-word')
                add('mio', m.group(3), 'vocab-listen:mio-example')

    # 追加の単語（高校・ネイティブ）。content/vocab-extra.json は tools/build_vocab_extra.py が作る
    ve_path = os.path.join(ROOT, 'content', 'vocab-extra.json')
    if os.path.isfile(ve_path):
        sp_map = {'mio': 'mio', 'denim': 'girlB', 'teal': 'girlC', 'brown': 'brown', 'sora': 'sora'}
        for lv in json.load(open(ve_path, encoding='utf-8')).get('levels', []):
            for w in lv.get('words', []):
                sp = sp_map.get(w['char'], 'mio')
                add(sp, w['w'], f"vocab-extra:{lv['id']}:word")
                add(sp, w['ex'], f"vocab-extra:{lv['id']}:example")
                if w['char'] == 'denim':  # 聞き流しモードの「ミオの声」用
                    add('mio', w['w'], 'vocab-listen:mio-word')
                    add('mio', w['ex'], 'vocab-listen:mio-example')

    sb_path = os.path.join(ADDONS, 'sentence-builder.html')
    if os.path.isfile(sb_path):
        txt = open(sb_path, encoding='utf-8').read()
        for m in re.finditer(r'char:\s*"(\w+)".*?words:\s*\[([^\]]+)\]', txt):
            sp = {'mio': 'mio', 'denim': 'girlB', 'teal': 'girlC'}.get(m.group(1), 'mio')
            words = re.findall(r'"([^"]+)"', m.group(2))
            if words:
                add(sp, ' '.join(words), 'sentence-builder')

    cp_path = os.path.join(ADDONS, 'chat-plus.html')
    if os.path.isfile(cp_path):
        txt = open(cp_path, encoding='utf-8').read()
        # 話し相手の台詞（nodes の en）
        npc_sp = {'mio': 'mio', 'denim': 'girlB', 'teal': 'girlC', 'brown': 'brown'}
        body = txt[txt.index('const NPCS'):txt.index('const TEACH_PACKS')]
        blocks = re.split(r'^\s{2}(\w+): \{\n\s+id:', body, flags=re.M)
        for name, blk in zip(blocks[1::2], blocks[2::2]):
            for m in re.finditer(r'\b\w+:\s*\{\s*en:\s*"([^"]+)"', blk):
                add(npc_sp.get(name, 'mio'), m.group(1), f'chat-plus:{name}')
            # 主人公の返事（リスニング用に主人公の声で読む）
            for m in re.finditer(r'[\[,]\s*\{\s*en:\s*"([^"]+)"', blk):
                add('you', m.group(1), f'chat-plus:{name}:reply')
        # 「英語でなんて言うの？」はミオが教える
        for m in re.finditer(r'id:\s*"t\d+".*?\ben:\s*"([^"]+)".*?altEn:\s*"([^"]+)"', txt):
            add('mio', m.group(1), 'chat-plus:teach')
            add('mio', m.group(2), 'chat-plus:teach')
        add('mio', "You're welcome! Anytime.", 'chat-plus:teach')

    # 場面ドリル（content/scene-drill.json は tools/build_scene_drill.py が作る）
    sd_path = os.path.join(ROOT, 'content', 'scene-drill.json')
    if os.path.isfile(sd_path):
        sd = json.load(open(sd_path, encoding='utf-8'))
        for s in sd.get('scenes', []):
            add('mio', s['intro']['en'], f"scene-drill:{s['id']}:intro")
            for st in s['steps']:
                add('mio', st['en'], f"scene-drill:{s['id']}:npc")
                for o in st['options']:
                    add('you', o['en'], f"scene-drill:{s['id']}:option")
                    add('mio', o['react']['en'], f"scene-drill:{s['id']}:react")
        for j in sd.get('jp', []):   # 日本語が不慣れなミオ：英語の声がローマ字を読む
            add('mio', j['voice'], f"scene-drill:jp:{j['id']}")
            for o in j['options']:
                add('you', o['en'], f"scene-drill:jp:{j['id']}:option")
                add('mio', o['react']['voice'], f"scene-drill:jp:{j['id']}:react")
        for k, u in sd.get('ui', {}).items():
            add('mio', u['en'], f'scene-drill:ui:{k}')

    # 授業のあとに（content/after-class.json は tools/build_after_class.py が作る）。正しい英文をミオ、返事の問題は相手＝ミオ・答え＝you
    ac_path = os.path.join(ROOT, 'content', 'after-class.json')
    if os.path.isfile(ac_path):
        for u in json.load(open(ac_path, encoding='utf-8'))['units']:
            for q in u['questions']:
                if q['t'] == 'order':
                    add('mio', ' '.join(q['words']), 'after-class')
                elif q['t'] == 'blank':
                    add('mio', q['en'].replace('___', q['choices'][0]), 'after-class')
                elif q['t'] == 'reply':
                    add('mio', q['en'], 'after-class:prompt')
                    add('you', q['choices'][0], 'after-class:reply')
                elif q['t'] == 'write':
                    for m in q['model']:
                        add('you', m, 'after-class:write')
            for key, p in u.get('passages', {}).items():   # 読解・聞き取りの本文（[話者, 英文]）
                for sp, en in p['lines']:
                    add(sp, en, f'after-class:passage:{key}')

    # 予定を決めよう（content/plan-talk.json は tools/build_plan_talk.py が作る）
    pt_path = os.path.join(ROOT, 'content', 'plan-talk.json')
    if os.path.isfile(pt_path):
        pt = json.load(open(pt_path, encoding='utf-8'))
        add('you', pt['repeat'], 'plan-talk')
        for s in pt['scenes']:
            sp = s['partner']
            for k in ('open', 'timeQ', 'meet', 'okNo', 'thanks'):
                add(sp, s[k]['en'], f"plan-talk:{s['id']}")
            for v in s['variants']:
                for d in v['days']:
                    add('you', d['ask'], f"plan-talk:{s['id']}:you"); add('you', d['great'], f"plan-talk:{s['id']}:you"); add('you', d['sorry'], f"plan-talk:{s['id']}:you")
                    add(sp, d['reply']['en'], f"plan-talk:{s['id']}")
                for t in v['timeOpts']:
                    add('you', t['en'], f"plan-talk:{s['id']}:you")
                add(sp, v['timeReply']['en'], f"plan-talk:{s['id']}")
                for k in ('agreeOk', 'agreeNg', 'final'):
                    if v.get(k): add('you', v[k], f"plan-talk:{s['id']}:you")

    return items


if __name__ == '__main__':
    lines = extract_lines()
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump({'version': 1, 'count': len(lines), 'lines': lines}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'Extracted {len(lines)} addon voice lines -> {OUT}')
