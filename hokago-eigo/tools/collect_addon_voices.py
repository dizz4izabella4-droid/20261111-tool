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
        seen.add((sp, t))
        items.append({'speaker': sp, 'text': t, 'source': src})

    vq_path = os.path.join(ADDONS, 'vocab-quest.html')
    if os.path.isfile(vq_path):
        txt = open(vq_path, encoding='utf-8').read()
        for m in re.finditer(r'char:\s*"(\w+)".*?w:\s*"([^"]+)".*?ex:\s*"([^"]+)"', txt):
            sp = {'mio': 'mio', 'denim': 'girlB', 'teal': 'girlC'}.get(m.group(1), 'mio')
            add(sp, m.group(2), 'vocab-quest:word')
            add(sp, m.group(3), 'vocab-quest:example')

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
        for m in re.finditer(r'en:\s*"([^"]+)"', txt):
            add('mio', m.group(1), 'chat-plus')

    return items


if __name__ == '__main__':
    lines = extract_lines()
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump({'version': 1, 'count': len(lines), 'lines': lines}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'Extracted {len(lines)} addon voice lines -> {OUT}')
