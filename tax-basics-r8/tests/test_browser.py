# 制作: dizz
import json
import os
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
data = root / 'data/2026'
def items(name):
    return json.loads((data / f'{name}.json').read_text())['items']

chapters, cases, drills = map(items, ['chapters', 'cases', 'drills'])
source_ids = {s['sourceId'] for s in json.loads((data/'sources.json').read_text())['sources']}
assert len(chapters) == 6 and sorted(len(c['steps']) for c in cases) == [5, 6]
assert len(drills) == len({q[0] for q in drills}) == 24
assert [sum(q[0][1] == str(unit) for q in drills) for unit in range(1,7)] == [4]*6
assert [sum(len(q)>4 and q[2]==i for q in drills) for i in range(3)] == [4,5,5]
assert len(source_ids) == 10
assert all(set(x['sources'])<=source_ids for x in chapters+cases)
assert all(0<=beat[0]<len(ch['rows']) for ch in chapters for beat in ch['beats'])
for case in cases:
    ids = {r[0] for doc in case['docs'] for r in doc[2]}
    assert all(set(s['expected'])<=ids for s in case['steps'] if s['type'] in ['sort','evidence'])
a,b=cases
rows={r[0]:r[2] for doc in b['docs'] for r in doc[2]}
assert len(b['docs'][0][2])==6
assert rows['b1r1']-rows['b1r4']==rows['b1r2']
assert rows['b1r2']-rows['b1r3']==rows['b1r5']
assert rows['b1r5']*5//100==rows['b2r2']
assert rows['b2r2']*1021//100000*100==rows['b2r1']
assert rows['b3r1']-rows['b2r1']==6500
assert 8800+3300+2400==14500 and 1250000-14500==1235500
assert 97500+135000+640000==872500
assert 90000-81500==8500
url = os.environ.get('TAX_BASICS_URL','http://127.0.0.1:8713/tax-basics-r8/')
entry = os.environ.get('TAX_BASICS_CATALOG')
with sync_playwright() as p:
    try:
        browser=p.chromium.launch()
    except Exception:
        browser=p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    for width in (360,1280):
        page=browser.new_page(viewport={'width':width,'height':900})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        key='taxBasicsR8.v1'
        page.add_init_script("""if(!sessionStorage.seed){localStorage.setItem('sonneki_office_v1',' { "fee":7 } ');localStorage.setItem('taxBasicsR8.v1','{broken');sessionStorage.seed='1'}""")
        if entry:
            page.goto(entry)
            page.get_by_text('所得税法の基礎学習', exact=True).first.press('Enter')
        else:
            page.goto(url)
        def hit(label,exact=True):
            page.get_by_role('button',name=label,exact=exact).first.press('Enter')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        def check(text):
            assert text in page.locator('#feedback').inner_text()
        def state():
            return page.evaluate(f"JSON.parse(localStorage.getItem('{key}'))")
        def choose(index,group=0):
            radio=page.locator('form fieldset').nth(group).get_by_role('radio')
            radio.first.focus()
            radio.first.press('Space')
            for _ in range(index):
                page.keyboard.press('ArrowRight')
        def amount(value):
            field=page.locator('form input[inputmode="numeric"]')
            field.fill(str(value))
        assert page.locator('#notice').get_by_text('保存を読み込めなかった',exact=False).is_visible()
        hit('学ぶ → 窓口で判断する')
        for i,ch in enumerate(chapters):
            assert page.locator('#title').inner_text()==ch['title']
            assert page.locator('[aria-current="step"]').count()==1
            for _ in range(len(ch['beats'])+len(ch['example'])-1):
                hit('次へ')
            hit('小実習へ')
            if len(ch['practice'])>3:
                choose(ch['practice'][1])
            else:
                if i==4:
                    for v in ['','-1','202500.0','文字','2,02,500']:
                        amount(v);hit('確認する')
                        assert state()['chapters']['ch05']['practice']['tries']==0
                    amount(' ２０２，５００円 ')
                    page.reload()
                    hit('続きから')
                    assert page.locator('form input').input_value()==' ２０２，５００円 '
                else:
                    amount(ch['practice'][1])
            hit('確認する');check('正解');hit('次へ')
            if i<5:hit('次の章へ')
        assert state()['onboardingDone']
        for ci,case in enumerate(cases):
            hit('学習ホーム')
            hit('ケース'+('B' if ci else 'A')+' '+case['title'],False)
            for doc in case['docs']:
                hit(doc[1])
            for step in case['steps']:
                kind=step['type']
                if kind=='finish':
                    hit('対応メモと書類を返却')
                    assert page.get_by_text('返却済み（模擬）').is_visible()
                    continue
                if kind=='sort':
                    assert page.locator('form fieldset').count()==len(step['expected'])
                    for j,index in enumerate(step['expected'].values()):
                        choose(1 if ci==0 and j==4 else index,j)
                    if ci==0:
                        hit('確認する');check('見直す行：自宅の電気代')
                        choose(2,4)
                if kind=='yen':
                    amount(step['expected'])
                if kind=='evidence':
                    for doc in case['docs']:
                        wanted=[i for i,row in enumerate(doc[2]) if row[0] in step['expected']]
                        if wanted:
                            hit(doc[1],False)
                            for index in wanted:
                                page.get_by_role('checkbox').nth(index).press('Space')
                    choose(0)
                    hit('確認する');check('判断理由')
                    page.reload();hit('続きから')
                    choose(1)
                    before=state()
                    page.get_by_text('対応記録を読み返す',exact=True).press('Enter')
                    assert state()==before
                hit('確認する');check('正解');hit('次へ')
        hit('学習ホーム');hit('反復ドリル');hit('全24問を始める')
        lookup={q[0]:q for q in drills}
        seen=[]
        for _ in range(24):
            ident=state()['drill']['current']
            seen.append(ident)
            q=lookup[ident]
            if ident=='d303':
                choose(0)
                for _ in range(3):hit('確認する')
                hit('解説を見て進む');check('支援あり')
            else:
                if ident=='d101':
                    amount(0);hit('確認する');check('×')
                if len(q)>4:choose(q[2])
                else:amount(q[2])
                hit('確認する');check('正解')
            hit('次へ')
        assert seen[1]=='d103' and len(set(seen))==24
        assert page.get_by_text('自力正答 23件 ／ 支援あり 1件 ／ 苦手 2件').is_visible()
        assert state()['drill']['attempts']['d303']['firstWrong']['choice']==0
        before=state()
        hit('苦手だけ復習')
        assert len(state()['drill']['pool'])==2
        for _ in range(2):
            q=lookup[state()['drill']['current']]
            if len(q)>4:choose(q[2])
            else:amount(q[2])
            hit('確認する');hit('次へ')
        assert page.get_by_text('復習セットを完了しました。').is_visible()
        page.get_by_text('ドリルの進捗をリセット',exact=True).press('Enter')
        hit('このドリルだけ最初から')
        assert state()['chapters']==before['chapters'] and state()['cases']==before['cases']
        assert page.evaluate("localStorage.getItem('sonneki_office_v1')")==' { "fee":7 } '
        assert not errors,errors
        print(width,'6 chapters / 2 cases / 24 drills / review / resume / keyboard passed',flush=True)
        page.close()
