#!/usr/bin/env python3
# 制作: dizz
"""年分別計算ルールの実画面テスト。Playwright と Chromium が必要。"""
import os, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


def launch(p):
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        return p.chromium.launch(headless=True, executable_path=CHROME)


def main():
    failures = []
    console_errors = []
    with sync_playwright() as p:
        browser = launch(p)
        training = browser.new_page(viewport={'width': 390, 'height': 850})
        training.on('pageerror', lambda e: console_errors.append('training: ' + str(e)))
        training.goto((ROOT / 'kenshu.html').as_uri())
        training.wait_for_timeout(150)

        rules = training.evaluate("""()=>{
          CURCASE=Object.keys(CASES)[0];$('inbody').dataset.done='';renderIn();
          renderSum();const yearUi=$("sumbody").innerText;
          const g=R.g,registry=createTaxRuleRegistry();
          registry.register(2026,calculate2026,taxPolicy2026);
          const original=registry.run(2026,g,yen).result;
          registry.register(2027,(input,formatYen,policy)=>({taxYear:2027,totalIncome:input.salary+123,marker:policy.marker}),{marker:'test-only'});
          const alternate=registry.run(2027,g,yen).result;
          const after=registry.run(2026,g,yen).result;
          let duplicateRejected=false;try{registry.register(2026,calculate2026,taxPolicy2026)}catch(e){duplicateRejected=/already registered/.test(e.message)}
          return {productionYears:TaxRuleRegistry.years(),testYears:registry.years(),different:JSON.stringify(original)!==JSON.stringify(alternate),isolated:JSON.stringify(original)===JSON.stringify(after),duplicateRejected,unsupported:registry.run(2028,g,yen),yearUi};
        }""")
        if rules['productionYears'] != [2026]: failures.append('本番登録年が令和8年分だけではない')
        if '令和8年分' not in rules['yearUi'] or '令和9年分' in rules['yearUi']: failures.append('研修版の年分選択が登録済みルールと一致しない')
        if rules['testYears'] != [2026, 2027]: failures.append('テスト専用ルールが独立登録されない')
        if not rules['different']: failures.append('テスト専用計算の結果が2026年ルールと異ならない')
        if not rules['isolated']: failures.append('テスト専用年の登録で2026年結果が変わった')
        if not rules['duplicateRejected']: failures.append('同一年の重複登録が拒否されない')
        if rules['unsupported'].get('result', 'missing') is not None: failures.append('未登録年に結果が返った')

        unsupported = training.evaluate("""()=>{
          setYear(9);const noResult=R===null,summary=$('sumbody').innerText,steps=$('stepbody').innerText,nav=$('nav').innerText,progress=$('prog').innerText;
          runCarry();const carry=$('carryout');setMode('lec');const lectureBlocked=MODE==='case'&&SCR===7&&$('scrLec').style.display==='none';goStep(0);const casePicker=$('scr0').innerText;
          const blocked=summary.includes('計算ルールは未登録')&&!summary.includes('処理結果')&&!summary.includes('翌年以降の繰越シミュレーション')&&!steps.includes('正解です')&&!nav.includes('次へ')&&nav.includes('登録済み年分へ戻る')&&progress.includes('計算未対応')&&lectureBlocked&&!casePicker.includes('依頼票を読み');
          setYear(8);return {noResult,blocked,restored:!!R&&R.totalIncome===400,total:R&&R.totalIncome,year:YEAR,case:CURCASE};
        }""")
        if not unsupported['noResult'] or not unsupported['blocked'] or not unsupported['restored']:
            failures.append('研修版の未対応年表示・復帰が不正')

        carry = training.evaluate("""()=>{
          CURCASE='02 株式譲渡損と配当（分離選択）';$('inbody').dataset.done='';renderIn();renderSum();runCarry();
          const h=$('carryout').innerText;
          return {years:(h.match(/年目/g)||[]).length,careful:h.includes('同じ仮定')&&h.includes('発生年別の内訳がないため')&&h.includes('失効額・控除期限は判定しません')};
        }""")
        if carry != {'years': 3, 'careful': True}: failures.append('繰越試算の年数または説明が不正: '+str(carry))

        # A legacy v1 save has no tax-year fields. It must remain readable without migration.
        game = browser.new_page(viewport={'width': 390, 'height': 850})
        game.on('pageerror', lambda e: console_errors.append('game: ' + str(e)))
        game.goto((ROOT / 'index.html').as_uri()); game.wait_for_timeout(150)
        game.evaluate("""()=>{
          const old={done:{[Object.keys(CASES)[0]]:3},fee:15000,log:{},miss:{},cur:{k:Object.keys(CASES)[1],i:0,hp:2,miss:1,missed:[],asked:0,phase:'gate'}};
          localStorage.setItem(SK,JSON.stringify(old));
        }""")
        game.reload();game.wait_for_timeout(250)
        loaded = game.evaluate("""()=>({done:SAVE.done[Object.keys(CASES)[0]],fee:SAVE.fee,resume:document.body.innerText.includes('作業中の案件'),keys:Object.keys(SAVE).sort()})""")
        if loaded['done'] != 3 or loaded['fee'] != 15000 or not loaded['resume']:
            failures.append('旧ゲームセーブの読込に失敗')
        if loaded['keys'] != ['cur','done','fee','log','miss']:
            failures.append('旧セーブの項目が予期せず変更された: '+str(loaded['keys']))
        game.close()

        # Run the actual game entry with the season changed to an unregistered income year.
        with tempfile.TemporaryDirectory(prefix='tax-year-ui-') as td:
            temp = Path(td)
            shutil.copytree(ROOT, temp / 'sonneki-tsusan')
            common = ROOT.parent / 'common'
            if common.exists(): shutil.copytree(common, temp / 'common')
            gp = temp / 'sonneki-tsusan' / 'game' / 'game.js'
            source = gp.read_text()
            if 'const GAME_YEAR=2026;' not in source: raise RuntimeError('GAME_YEAR fixture not found')
            gp.write_text(source.replace('const GAME_YEAR=2026;', 'const GAME_YEAR=2027;', 1))
            unsupported_game = browser.new_page(viewport={'width': 390, 'height': 850})
            unsupported_game.on('pageerror', lambda e: console_errors.append('unsupported game: ' + str(e)))
            unsupported_game.goto((temp / 'sonneki-tsusan' / 'index.html').as_uri())
            unsupported_game.wait_for_timeout(150)
            blocked_game = unsupported_game.evaluate("""()=>{
              const startText=document.body.innerText;
              SAVE.cur={k:KEYS[0],i:0,hp:2,miss:0,missed:[],phase:'gate'};resume();startCase(KEYS[0]);result();manual(1);
              return {year:startText.includes('令和9年分の計算は未対応'),noBoard:$('stage').querySelectorAll('.fd').length===0,result:R===null,materials:$('man').innerText.includes('計算ルールは未登録')&&!$('man').innerText.includes('第1次通算')};
            }""")
            if not all(blocked_game.values()): failures.append('ゲーム版の未対応年で開始・再開・教材・結果を停止できない: '+str(blocked_game))
            unsupported_game.close()
        browser.close()

    print('本番登録年:', rules['productionYears'])
    print('テスト専用年の独立・差分・2026分離・重複拒否:', 'OK' if all([rules['different'], rules['isolated'], rules['duplicateRejected']]) else 'NG')
    print('未対応年の研修画面:', unsupported)
    print('繰越試算:', carry)
    print('旧ゲームセーブ読込:', loaded)
    print('未対応年のゲーム画面:', blocked_game)
    print('JavaScriptエラー:', console_errors or 'なし')
    print('結果:', 'OK' if not failures and not console_errors else 'NG')
    if failures: print('失敗:', failures)
    if console_errors or failures: raise SystemExit(1)

if __name__ == '__main__': main()
