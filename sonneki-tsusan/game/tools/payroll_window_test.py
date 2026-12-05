# 制作: dizz
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    try:
        browser = p.chromium.launch()
    except Exception:
        chrome = Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
        if not chrome.exists():
            raise
        browser = p.chromium.launch(executable_path=str(chrome))
    for width in (1280, 360):
        page = browser.new_page(viewport={'width':width,'height':850}, reduced_motion='reduce')
        errors, external = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: external.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
        page.goto((ROOT/'index.html').as_uri())
        warn = page.locator('#taxWarn button').first
        if warn.is_visible():
            warn.press('Enter')
        page.evaluate("""()=>{localStorage.setItem('payroll_study_progress_v1',' { "legacy" : true } ');localStorage.setItem('payroll_window_case_midori_r9_v1','{broken')}""")
        page.get_by_role('link', name='給与支払報告書（令和9年度）', exact=True).press('Enter')
        def button(label):
            return page.get_by_role('button', name=label, exact=True)
        def hit(label):
            button(label).press('Enter')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def line(word):
            assert word in page.locator('#spoken').inner_text()
        def fill(label, value):
            field = page.get_by_label(label, exact=True)
            field.press('ControlOrMeta+A')
            field.press_sequentially(value)
        assert page.locator('[aria-live="polite"]').count()==1
        line('出す前に')
        page.screenshot(path=f'/tmp/payroll-intro-{width}.png')
        assert page.locator('#speech picture').bounding_box()['height'] <= (96 if width==1280 else 40)
        page.locator('#case-history summary').first.press('Enter')
        assert page.locator('#case-history details').first.locator('li').count()==1
        page.locator('#case-history details').first.get_by_role('button',name='閉じる').press('Enter')
        assert page.locator('#case-history summary').first.evaluate('(e)=>e===document.activeElement')
        hit('書類を開く'); line('2月1日')
        hit('明細を仕分ける')
        for who in '甲乙丙':
            hit(who+'をA市へ')
        hit('仕分けを確定'); line('夏に引っ越した')
        assert page.get_by_role('button',name='甲をA市へ').get_attribute('aria-pressed')=='true'
        hit('丙をB町へ'); hit('仕分けを確定'); line('別の封筒')
        hit('次の書類へ'); line('台帳を見ながら')
        assert page.locator('#ledger').is_visible()
        hit('個人別明細を台帳と並べる'); line('並べて')
        page.screenshot(path=f'/tmp/payroll-compare-{width}.png')
        assert page.locator('#individual').evaluate('(e)=>e===document.activeElement')
        if width==1280:
            assert page.locator('#ledger').bounding_box()['y']==page.locator('#individual').bounding_box()['y']
        else:
            assert page.locator('#ledger').bounding_box()['y']<page.locator('#individual').bounding_box()['y']
        hit('支払金額を選ぶ'); hit('支払金額を要訂正にする')
        fill('支払金額の模擬訂正値（円）','36000')
        page.reload()
        assert page.locator('#amount').input_value()=='36000'
        hit('甲の訂正を確定'); line('振込額')
        assert page.locator('#amount').input_value()=='36000'
        fill('支払金額の模擬訂正値（円）','3600000')
        hit('甲の訂正を確定'); line('差し引く前')
        hit('次の書類へ'); hit('3項目を照合し、一致を記録'); line('大丈夫')
        hit('次の書類へ')
        for label in ['受給者総人員','報告人員','特別徴収']:
            hit(label+'を訂正')
            fill(label,'2')
        hit('総括表の訂正を確定'); line('丙さんも')
        hit('受給者総人員の訂正だけを取り消す')
        assert page.get_by_label('報告人員',exact=True).input_value()=='2'
        hit('総括表の訂正を確定'); line('普通徴収はゼロ')
        hit('次の書類へ')
        hit('交付の案内を確認')
        assert '根拠未記入' in page.locator('#feedback').inner_text()
        for proof in ['employee','deemed']:
            page.locator('#proof-'+proof).press('Enter')
        hit('交付の案内を確認'); line('別の話')
        hit('案内メモへ')
        assert button('案内メモを添えて返却').is_disabled()
        hit('普通徴収の提出案内に戻る')
        page.locator('#proof-ordinary').press('Enter')
        hit('次の書類へ'); hit('交付の案内を確認'); hit('案内メモへ')
        hit('案内メモを添えて返却'); line('また持ってきます')
        page.reload()
        assert page.get_by_text('返却済み（模擬）',exact=True).is_visible()
        page.locator('#case-history summary').nth(1).press('Enter')
        assert page.get_by_text('取り消し：受給者総人員の訂正を取り消し',exact=True).is_visible()
        assert page.evaluate("localStorage.getItem('payroll_study_progress_v1')")==' { "legacy" : true } '
        assert not errors and not external,(errors,external)
        page.screenshot(path=f'/tmp/payroll-window-{width}.png',full_page=True)
        print(width,'px: window case passed')
