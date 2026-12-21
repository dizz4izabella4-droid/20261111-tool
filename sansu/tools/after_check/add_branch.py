"""授業のあとに（after-class-gen.js）の技能関数の先頭に、新しい型の分岐を差しこむ道具（2026-12-20）。
使い方：sansu/ で  python3 tools/after_check/add_branch.py 追加分.py
追加分.py には ins('関数名', r'''    if (Math.random() < .08) { // 説明（日付）\n ... return mk(...);\n    }\n''') を並べる。
関数名(…) { の行の直後に入る。引数つきの関数（s6hi(all) など）にも使える。同じ名前の関数が2つあると止まる。
1行で閉じている関数（function f() { return pick([...])() }）は、複数行に開いてから差しこむ（2026-12-21。以前はこの形で関数の外に入り、ページの読みこみが約5%で止まっていた）。
差しこんだあとは tools/after_check/check_all.sh で点検し、0 件のときだけ公開する。"""
import re, sys, os
p = os.path.join(os.path.dirname(__file__), '..', '..', 'after-class-gen.js')
s = open(p, encoding='utf-8').read()
def ins(head, body):
    global s
    m = list(re.finditer(r'^  function ' + head + r'\([^)]*\) \{[^\n]*\n', s, re.M))
    assert len(m) == 1, head
    line = m[0].group(0)
    one = re.match(r'^(  function ' + head + r'\([^)]*\) \{)\s*(.*?);?\s*\}\s*\n$', line)
    if one:  # 1行で閉じている関数は開いてから入れる
        s = s[:m[0].start()] + one.group(1) + '\n' + body + '    ' + one.group(2) + ';\n  }\n' + s[m[0].end():]
        return
    s = s[:m[0].end()] + body + s[m[0].end():]
exec(open(sys.argv[1], encoding='utf-8').read())
open(p, 'w', encoding='utf-8').write(s)
print('ok')
