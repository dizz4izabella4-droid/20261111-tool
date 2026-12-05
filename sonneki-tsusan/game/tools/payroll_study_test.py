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
        page = browser.new_page(viewport={'width': width, 'height': 850})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((ROOT / 'index.html').as_uri())
        warn = page.locator('#taxWarn button').first
        if warn.is_visible():
            warn.click()
        assert page.locator('a[href="newcomer.html"]').is_visible()
        page.get_by_role('link', name='給与支払報告書（令和9年度）').click()
        images = []
        page.on('request', lambda req: images.append(req.url.rsplit('/', 1)[-1])
                if 'tax-b-counter-' in req.url else None)
        page.get_by_role("link", name="従来の18問と資料").click()
        portrait = page.get_by_role('img', name='市区町村の窓口で職員が小売店の担当者に説明している')
        variant = 'pc' if width == 1280 else 'sp'
        dimensions = [1280, 720] if variant == 'pc' else [720, 540]
        page.wait_for_function('(width) => document.querySelector(".payroll-counter img")?.naturalWidth === width', arg=dimensions[0])
        assert portrait.evaluate('(img) => [img.naturalWidth,img.naturalHeight]') == dimensions
        assert images == [f'tax-b-counter-{variant}.webp'], images
        assert (ROOT / 'assets' / images[0]).stat().st_size <= (150000 if variant == 'pc' else 80000)
        page.evaluate("""()=>{localStorage.setItem('newcomer_progress_v1','{"version":1,"s":"year","i":0}');localStorage.setItem('sonneki_office_v1','{"done":{},"fee":15000}')}""")
        before = page.evaluate("""()=>['newcomer_progress_v1','sonneki_office_v1'].map(k=>localStorage.getItem(k))""")
        def button(name):
            return page.get_by_role('button', name=name, exact=True)
        def bounds():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.locator('main button').evaluate_all('(bs)=>bs.every(b=>b.getBoundingClientRect().height>=44)')
        def rejected(reason):
            assert reason in page.locator('#feedback').inner_text()
            assert not button('次へ').count()
        def advance():
            bounds()
            assert '正解。' in page.locator('#feedback').inner_text()
            button('次へ').click()
        bounds()
        button('はじめる').click()
        assert portrait.count() == 0
        for index, answer in enumerate([1,2,1,2,0,1,2,3,4,0,1,0,1,0,1,0,1,2]):
            bounds()
            if index == 2:
                button('A市').click()
                rejected('前年')
                page.reload()
                assert '再開' in page.locator('#feedback').inner_text()
            if index in (9, 11):
                field = page.locator('main input')
                if index == 9:
                    button('記入を確認する').click()
                    rejected('手取り')
                    field.fill('2440000')
                    button('記入を確認する').click()
                    rejected('給与所得控除後')
                else:
                    field.fill('2920000')
                    button('記入を確認する').click()
                    rejected('別欄')
                field.fill(' ３，６００，０００ ' if index == 9 else '1680000')
                button('記入を確認する').click()
            elif index == 13:
                button('訂正を確認する').click()
                rejected('明細書2枚')
                for field, value in zip(page.locator('main input').all(), ['3','2','2','0']):
                    field.fill(value)
                button('訂正を確認する').click()
                assert page.locator('#corrected-counts').is_visible()
            elif index == 15:
                options = page.locator('#body > div button')
                options.nth(1).click()
                button('案内文を確認する').click()
                rejected('不要')
                button('最後の文を取り消す').press('Enter')
                for i in (0, 2, 3):
                    options.nth(i).click()
                button('案内文を確認する').click()
                rejected('先に資料')
                for _ in range(3):
                    button('最後の文を取り消す').click()
                for i in (2, 3, 0):
                    options.nth(i).press('Enter')
                button('案内文を確認する').click()
            else:
                if index == 17:
                    button('従業員への交付も不要').click()
                    rejected('交付は別')
                page.locator('#body button').nth(answer).click()
            advance()
        assert page.locator('#body > ul > li').count() == 8
        bounds()
        assert button('丙の分はどこへ提出しますか').count()
        assert not button('提出期限はいつですか').count()
        button('丙の分はどこへ提出しますか').click()
        button('B町').click()
        button('振り返りに戻る').click()
        assert page.locator('#body > ul > li').count() == 8
        page.on('dialog', lambda dialog: dialog.accept())
        button('最初から（給与支払報告書のみ）').click()
        assert page.evaluate("localStorage.getItem('payroll_study_progress_v1')") is None
        assert page.evaluate("""()=>['newcomer_progress_v1','sonneki_office_v1'].map(k=>localStorage.getItem(k))""") == before
        page.route('**/tax-b-counter-*.webp', lambda route: route.abort())
        page.reload()
        portrait.wait_for(state='detached')
        button('はじめる').click()
        assert button('令和9年度').is_visible()
        assert not errors, errors
        print(width, 'px: 18 questions, review, resume and isolated reset passed')
