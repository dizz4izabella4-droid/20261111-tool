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
assert len(chapters) == 6 and [len(c['steps']) for c in cases] == [6,4]
assert [q[0] for q in drills] == [f'd{i:02}' for i in range(1,25)]
assert len(source_ids) == 10
assert all(x['url'].startswith('https://') for x in json.loads((data/'sources.json').read_text())['sources'])
meta=items('meta')[0]
assert meta['storageKey']=='landTaxR8.v1'
assert all(set(x['sources'])<=source_ids for x in chapters+cases)
assert all(set(ids)<=source_ids for ids in meta['drillSources'])
for case in cases:
    docs={doc[0] for doc in case['docs']}
    rows={r[0] for doc in case['docs'] for r in doc[2]} | {r[0] for r in case.get('worksheetRows',[])}
    for i, step in enumerate(case['steps']):
        assert set(step['focusDocIds']) <= docs
        assert step['next'] == (case['steps'][i+1]['id'] if i+1<len(case['steps']) else None)
        if step['type'] in ['sort','evidence']:
            assert set(step['expected']) <= rows
assert meta['exemptionThresholdYen']==300000 and meta['rate']==.014
assert min(300,100*10,200)==200 and 300-200==100
assert 200*60000//6==100*60000//3==2000000
assert 1600000/2000000==.8
assert 1600000+2000000*5//100==1700000
assert 2*1700000*14//1000==cases[0]['steps'][4]['expected']==47600
assert 47600-3200000*14//1000==2800
assert [d[2] for d in drills[16:20]] == [65000000,60000000,70000000,2000000]
assert all(step['type']!='yen' for step in cases[1]['steps'])
url=os.environ.get('LAND_TAX_URL','http://127.0.0.1:8716/land-tax-r8/')
entry=os.environ.get('LAND_TAX_CATALOG')
with sync_playwright() as p:
    try:
        browser=p.chromium.launch()
    except Exception:
        browser=p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    for width in (360,1280):
        page=browser.new_page(viewport={'width':width,'height':900})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        key='landTaxR8.v1'
        page.add_init_script("""if(!sessionStorage.seed){localStorage.setItem('sonneki_office_v1',' { "fee":7 } ');localStorage.setItem('houseTaxR8.v1',' { "schema":1 } ');localStorage.setItem('depreciationTaxR8.v1','legacy');localStorage.setItem('landTaxR8.v1','{broken');sessionStorage.seed='1'}""")
        if entry:
            page.goto(entry)
            page.locator('button[data-cat="tool"]').click()
            card=page.locator('a.card[href*="land-tax-r8/"]')
            card.wait_for()
            assert card.count()==1
            card.press('Enter')
        else:
            page.goto(url)
        def hit(label,exact=True):
            page.get_by_role('button',name=label,exact=exact).first.press('Enter')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.locator('main button').evaluate_all('(nodes)=>nodes.filter(x=>x.getClientRects().length).every(x=>x.getBoundingClientRect().height>=44)')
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
        page.get_by_role('button',name='学ぶ → 窓口で判断する').wait_for()
        assert page.locator('#notice').get_by_text('保存を読み込めなかった',exact=False).is_visible()
        assert page.get_by_role('button',name='ケースB',exact=False).is_visible()
        assert page.get_by_role('button',name='第6章',exact=False).is_visible()
        hit('学ぶ → 窓口で判断する')
        page.locator('#next button').evaluate('(b)=>{b.click();b.click()}')
        assert state()['chapters']['ch01']['at']==1
        for i,ch in enumerate(chapters):
            assert page.locator('#title').inner_text()==ch['title']
            assert page.locator('[aria-current="step"]').count()==1
            for _ in range(len(ch['beats'])+len(ch['example'])-1-(i==0)):
                hit('次へ')
            hit('小実習へ')
            if len(ch['practice'])>3 and ch['practice'][3]:
                choose(ch['practice'][1])
            else:
                if i==4:
                    page.get_by_text('住宅用地と商業地等の負担調整表',exact=True).press('Enter')
                    assert page.locator('table:visible').count()==2
                    page.get_by_text('前提と公式出典',exact=True).press('Enter')
                    assert page.get_by_role('link',name='横浜市',exact=False).is_visible()
                    for v in ['','-1','202500.0','文字','2,02,500']:
                        amount(v);hit('確認する')
                        assert state()['chapters']['ch05']['practice']['tries']==0
                    amount(' ６，０００，０００円 ')
                    page.reload()
                    hit('続きから')
                    assert page.locator('form input').input_value()==' ６，０００，０００円 '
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
                    if ci==1:
                        assert page.get_by_text('原則：賦課期日に',exact=False).is_visible()
                        assert page.get_by_text('要確認：この土地の建替え例外の可否は保留',exact=False).first.is_visible()
                        assert page.locator('input[inputmode=numeric]').count()==0
                    else:
                        assert page.get_by_text('固定資産税は47,600円',exact=False).first.is_visible()
                    continue
                if kind=='sort':
                    assert page.locator('form fieldset').count()==len(step['expected'])
                    for j,index in enumerate(step['expected'].values()):
                        choose(0 if ci==0 and step['id']=='sA2' and j==1 else index,j)
                    if ci==0 and step['id']=='sA2':
                        hit('確認する');check('見直す行：評価額と所与の均一単価')
                        choose(1,1)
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
            if ident=='d02':
                choose(0)
                for _ in range(3):hit('確認する')
                hit('解説を見て進む');check('支援あり')
            else:
                if ident=='d17':
                    amount(0);hit('確認する');check('×')
                if len(q)>4 and q[4]:choose(q[2])
                else:amount(q[2])
                hit('確認する');check('正解')
            hit('次へ')
        assert seen[:2]==['d01','d02']
        assert set(seen)==set(lookup) and len(set(seen))==24
        assert page.get_by_text('自力正答 23件 ／ 支援あり 1件 ／ 苦手 2件').is_visible()
        assert state()['drill']['attempts']['d02']['firstWrong']['choice']==0
        before=state()
        hit('苦手だけ復習')
        assert len(state()['drill']['pool'])==2
        for _ in range(2):
            q=lookup[state()['drill']['current']]
            if len(q)>4 and q[4]:choose(q[2])
            else:amount(q[2])
            hit('確認する');hit('次へ')
        assert page.get_by_text('復習セットを完了しました。').is_visible()
        page.get_by_text('ドリルの進捗をリセット',exact=True).press('Enter')
        hit('このドリルだけ最初から')
        assert state()['chapters']==before['chapters'] and state()['cases']==before['cases']
        assert page.evaluate("localStorage.getItem('sonneki_office_v1')")==' { "fee":7 } '
        assert page.evaluate("localStorage.getItem('houseTaxR8.v1')") == ' { "schema":1 } '
        hit('負担調整（4問）')
        assert state()['drill']['pool']==['d17','d18','d19','d20']
        assert page.evaluate("localStorage.getItem('depreciationTaxR8.v1')")== "legacy"
        assert not errors,errors
        print(width,'6 chapters / 2 cases / 24 drills / review / resume / keyboard passed',flush=True)
        page.close()
