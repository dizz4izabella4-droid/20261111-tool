#!/usr/bin/env python3
"""content/after-class.json を作る（JSONは手で直さない）。 python3 hokago-eigo/tools/build_after_class.py
元データは tools/after_class_src/：course.csv（回の一覧）、base.json と g1〜g3.txt（問題）。回と単元の対応は下の MAP。"""
import csv, json, pathlib, re, runpy
ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / 'tools/after_class_src'

# 回番号:単元（+ で複数）。S は夏期講習。ここに無い回は「未対応」。まとめの回は題名の範囲から自動で作る。
MAP = {
1: """1:be12 2:you 3:beq 4:vq 5:plural 6:plural 8:g1-can 9:g1-can 10:g1-can 11:perm 12:this 13:thisq 15:heshe 16:heshe
17:whatis 18:whatdo 19:imp 20:lets 22:greet 23:s3 24:s3neg 25:s3q 26:clock 27:date 29:intro 30:shop 31:order S1:g1-be S2:g1-verb S3:g1-can S4:imp S5:clock
32:adj 33:adv 34:freq 35:pron 36:pron 37:whose 39:where 40:pplace 41:when 42:ptime 43:how 44:means 46:howold 47:which
48:rpast 49:rpast 50:ipast 51:ipast 53:was 54:wasq 55:infn 56:infn 57:infn 58:infn 60:ger 61:ger 62:prog 63:progq 64:pprog
65:pprogq 67:will 68:willbe 69:going 70:going 71:howx 72:whatx 74:rpast+ipast 75:was+wasq 76:prog+pprog 77:howold 78:pron+whose 79:infn 80:ger""",
2: """1:infn 2:infn 3:infp 4:infc 5:infa 6:itto 8:howto 9:whto 10:there 11:there 12:think 13:bethat 15:and 16:but 17:whenc 18:ifc
19:because 20:befaft 22:may 23:must 24:mustnot 25:should 26:shall 27:would S1:g2-inf S2:there S3:and+but S4:whenc+ifc+because
S5:must+should+may 29:mail 30:flyer 31:blog 32:cup 33:article 34:one 35:another 36:why 37:howv 39:sv1 40:sv2 41:sv3 42:sv4 43:sv5
44:rewrite 46:many 47:few 48:adv2 49:period 50:place2 51:tag 53:comper 54:super 55:more 56:better 57:asas 58:whichc 60:passive
61:passq 62:passby 63:passp 64:modpass 65:spass 67:ppc 68:ppc 69:ppe 70:ppd 71:ppcont 72:ppcont 74:g2-inf+infp+itto
75:may+must+should 76:whenc+ifc+because 77:sv2+sv4+sv5 78:g2-comp+asas 79:g2-pass+modpass 80:ppc+ppe+ppd""",
3: """1:presp 2:pastp 3:tellthat 4:wantp 5:let 6:help 8:who 9:whichs 10:thats 11:whicho 12:thato 13:omit 15:g3-subj 16:g3-subj
17:indir 18:indir2 19:get 20:take 22:tooso 23:notonly 24:enough 25:times 26:andor 27:anyother S1:g3-part S2:let+help S3:g3-rel
S4:g3-subj S5:indir+indir2 40:rpast+will+prog+ppe 41:g1-can+may+must+should 42:where+when+how+which 43:adj+adv+freq
44:ptime+pplace+means+period 45:infn+infp+ger 46:whenc+ifc+because 47:comper+super+asas 48:passive+passby 49:sv2+sv4+sv5
50:ppc+ppe+ppd 51:g3-part 52:who+whichs+thato 29:comp-school 30:comp-future 31:comp-opinion 32:eiken-r1 33:eiken-r2
34:eiken-r3 35:eiken-w 36:eiken-l1 37:eiken-l2 38:eiken-s 39:rpast+will+prog+ppe+comper+passive 74:make+let 75:haveget 76:see 77:notice 78:speech 79:speech2""",
}
def why_not(title):
    if '作文' in title: return '自分で書く作文の回は、まだドリルにしていません'
    if '英検' in title: return '英検の読解・作文・聞き取り・面接の対策は、まだ用意していません'
    if '読解' in title: return '長文読解・リスニングの練習は、まだ用意していません'
    return 'この回の問題はまだありません'

def parse(line, t, rule):
    f = line.split('|')
    if t == 'o': return {'t': 'order', 'ja': f[1], 'words': f[2].split(), 'exp': (f[3:] or [rule])[0]}
    if t == 'b': return {'t': 'blank', 'ja': f[1], 'en': f[2], 'choices': f[3:6], 'exp': (f[6:] or [rule])[0]}
    return {'t': 'reply', 'ja': f[1], 'en': f[2], 'choices': f[3:6], 'exp': (f[6:] or [rule])[0]}

units = json.loads((SRC / 'base.json').read_text(encoding='utf-8'))
for g in (1, 2, 3):
    for line in (SRC / f'g{g}.txt').read_text(encoding='utf-8').splitlines():
        if not line or line.startswith('#'): continue
        if line.startswith('@'):
            head, rule = line[1:].split('|', 1)
            uid, gr, title = head.strip().split(' ', 2)
            units.append({'id': uid, 'grade': int(gr), 'title': title, 'questions': []}); rule = rule.strip(); continue
        u = units[-1]
        u['questions'].append({'id': f"{u['id']}-{len(u['questions']) + 1}", **parse(line, line[0], rule)})

# 中3の作文・英検・入試（総合）の単元（長文・聞き取り・作文）
for u in runpy.run_path(str(SRC / 'long.py'))['UNITS']:
    u['questions'] = [{'id': f"{u['id']}-{n + 1}", **q} for n, q in enumerate(u['questions'])]
    units.append(u)
table = {g: {t.split(':')[0]: t.split(':')[1].split('+') for t in s.split()} for g, s in MAP.items()}
rows = list(csv.DictReader((SRC / 'course.csv').open(encoding='utf-8')))
# 授業画面（POS）の題名が公開表と違う回。回IDは変えず、題名と単元だけ POS に合わせる
pos = {(r['grade'], r['block'], r['lesson']): r['pos_topic'] for r in csv.DictReader((SRC / 'pos_titles.csv').open(encoding='utf-8'))}
sessions = []
for r in rows:
    g, m, no, kind, title = int(r['grade']), int(r['month']), int(r['lesson']), r['block'], r['topic']
    key = ('S' if kind == 'summer' else '') + str(no)
    s = {'grade': g, 'month': m, 'kind': kind, 'no': no, 'title': title, 'units': list(table[g].get(key, []))}
    k = (r['grade'], r['block'], r['lesson'])
    if k in pos: s['title'], s['publicTitle'] = pos[k], title
    rng = re.match(r'第(\d+|[０-９]+)[～〜](\d+)回のまとめ', title)
    if g == 3 and 53 <= no <= 73:   # 高校入試対策（総合）：読解＆リスニング12組を順に。英作文つきの回は英作文も
        s['units'] = [f'sogo{(no - 53) % 12 + 1}']
        if '英作文' in title: s['units'].append(f"sogo-w{[55, 59, 62, 66, 69].index(no) + 1}")
    if rng:
        a, b = int(rng[1]), int(rng[2])
        for n in range(a, b + 1):
            s['units'] += [u for u in table[g].get(str(n), []) if u not in s['units']]
    if not s['units']: s['why'] = why_not(title)
    sessions.append(s)

out = {'v': 1,
    'source': {'url': 'https://www.toshin-online.com/chugaku/hyojun.php', 'title': '東進オンライン学校 中学部 標準講座（英・数）',
               'received': '2026-12-14', 'note': '回の一覧は、利用者側で公式サイトの学年タブの表示から抽出・確認したもの。4件は利用者がログイン後の授業カレンダーで題名を確認し、そちらに合わせた。授業動画と確認テストの中身は未確認。'},
    'totals': {str(g): sum(1 for s in sessions if s['grade'] == g) for g in (1, 2, 3)},
    'sessions': sessions, 'units': units}
(ROOT / 'content/after-class.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('{"id":', '\n{"id":').replace('{"grade":', '\n{"grade":') + '\n', encoding='utf-8')
