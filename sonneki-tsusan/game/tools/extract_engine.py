#!/usr/bin/env python3
# 制作: dizz（損益通算・繰越控除 事務所シミュレーター）
"""研修版 ../../kenshu.html から、入力アダプターと案件データを抜き出して ../engine.js を作る。年分別の計算本体は ../../tax-rules.js に置く。

使い方（game/tools/ で）:  python3 extract_engine.py
研修版の案件データ・入力正規化・問題文を直したら、必ずこれを実行して engine.js を作り直す。計算本体の変更は tax-rules.js を更新する。
engine.js は自動生成物。手で直さない（案件データ・入力アダプターは kenshu.html、計算本体は tax-rules.js が正本）。
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'kenshu.html')
OUT = os.path.join(HERE, '..', 'engine.js')

# 抜き出す名前（kenshu.html の <script> 内で、行頭から始まる最上位の宣言）
NAMES = ['yen', 'FIELDS', 'DISP', 'DEF', 'INGRP', 'SELF', 'FORMS', 'STEPDEF', 'QUIZ', 'QEXP', 'CASES']
FUNCS = ['calc']

PRELUDE = '''/* 制作: dizz。自動生成: tools/extract_engine.py（kenshu.html から抽出）。計算本体は ../tax-rules.js。手で直さないこと。 */
let S={},R=null;                       /* S=入力値（案件データ）、R=calc()の結果 */
const v=id=>parseFloat(S[id])||0;      /* 研修版は画面の入力欄から読むが、ゲーム版は S から読む */
const sv=id=>S[id]==null?"":S[id];
'''

def main():
    text = open(SRC, encoding='utf-8-sig').read()
    lines = text.split('\n')
    starts = [i for i, l in enumerate(lines) if re.match(r'(const|let|var|function|async function)\b', l)]
    def block(kind, name):
        pat = re.compile(r'^(const|let|var)\s+%s\s*=' % re.escape(name)) if kind == 'var' else re.compile(r'^function\s+%s\s*\(' % re.escape(name))
        for i in starts:
            if pat.match(lines[i]):
                nxt = [j for j in starts if j > i]
                end = nxt[0] if nxt else len(lines)
                blk = '\n'.join(lines[i:end]).rstrip()
                # 次の宣言の前にあるコメント（次の宣言のもの）が末尾に混ざるので除く
                blk = re.sub(r'\n/\*(?:(?!\*/).)*\*/\s*$', '', blk, flags=re.S)
                blk = re.sub(r'(\n//[^\n]*)+\s*$', '', blk)
                return blk.rstrip()
        sys.exit('見つかりません: %s（kenshu.html の書き方が変わった可能性。NAMES/FUNCS を見直す）' % name)
    parts = [block('var', n) for n in NAMES] + [block('fn', n) for n in FUNCS]
    out = PRELUDE + '\n'.join(parts) + '\n'
    # calc() が画面を触っていないか確認（触っていると、ゲーム版で動かない）
    calc = block('fn', 'calc')
    bad = re.findall(r'document\.|getElementById|\$\(', calc)
    if bad:
        sys.exit('calc() が画面(DOM)を直接触っています: %s。v()/sv() 経由に直してください' % set(bad))
    open(OUT, 'w', encoding='utf-8').write(out)
    print('OK: %s（%d 文字、案件 %d 件）' % (os.path.relpath(OUT), len(out), len(re.findall(r'^\s*\"\d{2}[^\"\n]*\":\{grp:', block('var', 'CASES'), re.M))))

if __name__ == '__main__':
    main()
