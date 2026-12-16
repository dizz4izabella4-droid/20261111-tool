"""スマホの答えキー（keypad.js）の確認。リポジトリ直下で http.server を 18765 番で動かしてから実行する。"""
import os
from playwright.sync_api import sync_playwright
URL = os.environ.get("SANSU_URL", "http://127.0.0.1:18765/sansu/")
KEYS = "789⌫456/123−0.決"
def check(name, cond):
    assert cond, name
    print("PASS:", name)
with sync_playwright() as pw:
    b = pw.chromium.launch(); errors = []
    p = b.new_context(**pw.devices["iPhone 13"]).new_page(); p.set_default_timeout(5000)
    p.on("pageerror", lambda e: errors.append(str(e))); p.goto(URL); p.wait_for_timeout(400)
    if p.locator("#bnGet").is_visible(): p.locator("#bnGet").tap()
    pads = p.locator(".anspad:visible")
    def typ(s):
        for c in s: pads.last.locator(".kpad button").nth(KEYS.index(c)).tap()
    def solve(v): return p.evaluate("""a=>{for(let d=1;d<200;d++){const n=a*d;if(Math.abs(n-Math.round(n))<1e-9)return Math.round(n)+(d>1?'/'+d:'')}return String(a)}""", v).replace("-", "−")
    # じっくり学ぶ：5 + (−8)
    p.evaluate("()=>{setMode('L');cur='calc';S[cur].L=1;REV=[{...LearningMath.signed({a:5,d:-8,sub:false}),k:cur,L:1}];RM=true;next()}"); p.wait_for_timeout(100)
    check("キーは1組・端末のキーボードは出さない", pads.count() == 1 and p.evaluate("$('in').inputMode") == "none")
    check("右下の計算メモはキーに重ならない", p.locator(".sxfab:visible").count() == 0)
    typ("−1⌫3"); check("−3 と入る", p.locator("#in").input_value() == "−3")
    typ("決"); check("5 + (−8) = −3 が正解になる", "正解" in p.locator("#fb").inner_text() and pads.count() == 0)
    # ヒントのあとの確認問題（dialog）
    p.evaluate("()=>{REV=[{...LearningMath.signed({a:5,d:-8,sub:false}),k:'calc',L:1}];RM=true;next()}"); p.locator("#hb").tap()
    p.locator("#qcard").get_by_role("button", name="解説を閉じて1問ためす").tap()
    check("確認問題にもキー", p.locator("#learningDialog .anspad:visible").count() == 1); p.locator(".learning-head button").tap()
    p.evaluate("()=>{setMode('D');drawDaily()}"); p.wait_for_timeout(100); typ("−1/2"); check("今日の一問に −1/2", p.locator("#dyIn").input_value() == "−1/2")
    p.evaluate("()=>{setMode('A');drawApp();apStart()}"); p.wait_for_timeout(100); check("応用にもキー", pads.count() == 1); p.evaluate("apStop()")
    # 今日の学習：診断 → 例題 → 穴埋め → 自分で
    p.locator("#nav button", has_text="今日の学習").tap(); p.wait_for_timeout(200)
    check("キーのない画面では計算メモが右下に戻る", p.locator(".sxfab:visible").count() >= 1)
    p.locator("#vStudy button:visible", has_text="中学1年").tap(); fills = neg = whys = 0
    for _ in range(150):
        p.wait_for_timeout(150); inp = p.locator("#vStudy .spin1:visible:enabled")
        if inp.count():
            s = p.evaluate("({b:__sp.blank,a:__sp.p.a,q:__sp.p.q})"); ans = solve(s["a"] if s["b"] is None else s["b"])
            typ(ans + "決"); p.wait_for_timeout(100)
            check(("穴埋め " if s["b"] is not None else "") + s["q"] + " → " + ans, "ok" in p.locator("#vStudy .spfb").first.get_attribute("class").split())
            fills += s["b"] is not None; neg += ans[0] == "−"
            if fills >= 2 and neg >= 2: break
            continue
        go = p.locator("#vStudy button.p:visible:enabled"); ch = p.locator("#vStudy .spch:visible:enabled:not(.ok)")
        if go.count(): go.last.tap()
        elif p.locator("#vStudy .spch.ok").count(): p.wait_for_timeout(1000)
        elif p.locator("#vStudy .spskill").count() and p.evaluate("__spIt.k") == "why":
            # 正解を素早く2回押しても、次の問題を飛ばさない（どの選択肢も2回ずつ押して確かめる）
            done = lambda: p.locator("#vStudy .spprog i.done").count()
            n0 = done(); p.evaluate("()=>{for(const b of [...document.querySelectorAll('#vStudy .spch')]){b.click();b.click()}}"); p.wait_for_timeout(1300); r = done() - n0
            check("理由えらびの2度押しで問題が飛ばない", r == 1); whys += 1
        elif ch.count(): ch.first.tap()
    check("理由えらび・穴埋め・負の答えまで進んだ", fills >= 2 and neg >= 2 and whys >= 1)
    check("横にはみ出さない・エラーなし", p.evaluate("document.documentElement.scrollWidth<=innerWidth") and not errors)
    p.evaluate("()=>{REV=[{...LearningMath.signed({a:5,d:-8,sub:false}),k:'calc',L:1}];setMode('L');RM=true;next()}"); p.wait_for_timeout(300); p.locator("#q").scroll_into_view_if_needed()
    if os.environ.get("SHOT"): p.screenshot(path=os.environ["SHOT"]); p.locator(".amemo:visible").tap(); p.wait_for_timeout(200); check("計算メモが開く", p.locator(".sxmemo.on").count() == 1)
    d = b.new_context(viewport={"width": 1280, "height": 900}).new_page(); d.goto(URL); d.wait_for_timeout(300); d.evaluate("setMode('L')")
    check("PC にはキーを出さない", d.locator(".anspad").count() == 0 and "分数" in d.locator("#in").get_attribute("placeholder"))
