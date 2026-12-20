"""「授業のあとに」をスマホ・タブレットの画面で解いて確かめる（2026-12-20）。

使い方（どこからでも）：  python3 sansu/tools/after_check/screen_check.py [--out 画像の置き場所]
- 既定は公開ページ（https://dizz4izabella4-droid.github.io/20261111-tool/sansu/）を開く。手元のファイルを見るときは
  SANSU_URL=http://127.0.0.1:18765/sansu/ のように変える（リポジトリ直下で python3 -m http.server 18765 を動かす）。
- Playwright（pip install playwright）と Chromium が要る。Playwright の Chromium がなければ google-chrome を使う。
- 画面ごと（iPhone SE・iPhone 13・iPad）に、ドリルを1回（10問）、答えキーを指で押すのと同じ操作で解く。
  10問は after-class-gen.js から「番号で答える問題・分数の答え・負の答え・長い問題文」を混ぜて選び直す（アプリのファイルは変えない）。
  最後の1問はわざとまちがえ、結果の画面に「答え」と「考え方」が出ることを見る。
- 「注意」は合否に入れない（直すかどうかは利用者が決める）。いまは、問題が出た直後に「決定」キーが画面の外にある・番号選びで問題が出た直後に選択肢（問題文の終わり）と「決定」キーが同じ画面に見えない・ヒント／パス／やめるの文字が2行に折れる、を数える。
- 画像（--out）：画面ごとに、番号選びの問題・分数の問題（問題文の先頭から写す）と結果の画面。
- 見ること：答えキーが1組だけ出る・端末のキーボードを出さない（inputmode=none）・キーの高さが 40px 以上・
  問題文と選択肢が画面の横からはみ出さない・「決定」キーを出したとき答えの欄も同じ画面に見える・正解が正解になる・結果と「済み」の記録が残る・エラーが出ない。
- 実機（Safari）の代わりにはならない。iPhone・iPad の実機で触った確認は、別に「未確認」として残す。
"""
import argparse, json, os, shutil, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("SANSU_URL", "https://dizz4izabella4-droid.github.io/20261111-tool/sansu/")
KEYS = "789⌫456/123−0.決"
DEVICES = ["iPhone SE", "iPhone 13", "iPad (gen 7)"]
# 選び直しに使う回（学年の講座 id, 回 id）と、問題を集める出題関数
LESSON = ("toshin-sho6-sansu", "sho6-m5-2")
PICK_JS = """() => {
  const G = window.AFTER_GEN, want = [["choice", 3], ["frac", 3], ["neg", 2], ["long", 1], ["any", 1]], out = [], seen = new Set();
  const names = ["s6bunkake", "s6bunwari", "s6hi", "s6hitoshii", "s6tenta", "kaho", "genpo", "fugo", "godojoken", "kakuritsu", "daihyo", "s6data", "nijibunsho", "s6enmen"];
  const is = { choice: p => /番号で答える/.test(p.q), frac: p => typeof p.s === "string" && /\\//.test(p.s), neg: p => p.a < 0, long: p => p.q.length > 80, any: p => true };
  for (const [kind, n] of want) for (let g = 0, c = 0; c < n && g < 20000; g++) {
    const p = G[names[g % names.length]](); if (seen.has(p.q) || !is[kind](p)) continue; seen.add(p.q); out.push(p); c++;
  }
  DR.list = out; DR.i = 0; DR.ok = 0; DR.res = []; drawQ(); return out.length;
}"""


def launch(pw):
    try:
        return pw.chromium.launch()
    except Exception:
        exe = shutil.which("google-chrome") or shutil.which("chromium")
        if not exe: raise
        return pw.chromium.launch(executable_path=exe)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default="/tmp/sansu_screen"); a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    fails = []; warn = {}

    def note(dev, msg):
        warn.setdefault(dev, {}); warn[dev][msg] = warn[dev].get(msg, 0) + 1

    def check(dev, name, cond, extra=""):
        print(("PASS" if cond else "FAIL") + f": [{dev}] {name}" + (f"  {extra}" if extra and not cond else ""))
        if not cond: fails.append(f"[{dev}] {name} {extra}")

    with sync_playwright() as pw:
        b = launch(pw)
        for dev in DEVICES:
            ctx = b.new_context(**pw.devices[dev]); p = ctx.new_page(); p.set_default_timeout(8000)
            errors = []; p.on("pageerror", lambda e: errors.append(str(e)))
            ready = "window.AFTER_GEN && window.SansuAfter && typeof drawQ === 'function'"
            for t in range(3):  # 読みこみが止まることがあるので3回まで開き直す
                p.goto(URL, wait_until="domcontentloaded")
                try: p.wait_for_function(ready, timeout=15000); break
                except Exception:
                    print(f"（開き直し {t + 1}）", p.evaluate("[typeof window.AFTER_GEN, typeof window.SansuAfter, typeof drawQ, document.readyState]"))
            p.wait_for_timeout(500)
            if p.locator("#bnGet").is_visible(): p.locator("#bnGet").tap()
            p.evaluate("([c, l]) => SansuAfter.start(c, l)", list(LESSON)); p.wait_for_timeout(300)
            n = p.evaluate(PICK_JS); p.wait_for_timeout(200)
            check(dev, f"問題を {n} 問そろえた（番号選び・分数・負の数・長い文）", n == 10)
            kinds = {"choice": 0, "frac": 0, "neg": 0}; shots = set()
            for i in range(n):
                q = p.evaluate("(() => { const x = DR.list[DR.i]; return { q: x.q, a: x.a, s: x.s || null } })()")
                pads = p.locator(".anspad:visible")
                if i == 0:
                    check(dev, "答えキーは1組・端末のキーボードは出さない", pads.count() == 1 and p.evaluate("document.getElementById('dIn').inputMode") == "none")
                    hs = p.evaluate("[...document.querySelectorAll('.anspad .kpad button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height)")
                    check(dev, "キーの高さが 40px 以上", len(hs) == len(KEYS) and min(hs) >= 40, f"高さ {min(hs) if hs else '-'}")
                if pads.count() != 1:
                    check(dev, f"{i + 1}問目に答えキーがある", False); break
                # 答え：番号・分数は s、それ以外は a
                ans = (q["s"] if q["s"] else str(q["a"])).replace("-", "−")
                if i == n - 1: ans = "99" if ans != "99" else "98"  # 最後の1問はわざとまちがえる
                choice = "番号で答える" in q["q"]
                kinds["choice"] += choice; kinds["frac"] += "/" in ans; kinds["neg"] += ans.startswith("−")
                over = p.evaluate("""() => { const w = innerWidth, q = document.querySelector('#drill .q').getBoundingClientRect();
                  return { page: document.documentElement.scrollWidth > w + 1, q: q.right > w + 1 || q.left < -1 } }""")
                check(dev, f"{i + 1}問目 はみ出さない" + ("（番号選び）" if choice else ""), not over["page"] and not over["q"], q["q"][:40])
                # 問題が出た直後（スクロールする前）に「決定」キーが見えるか。見えなければ「注意」（毎問スクロールが要る）
                first = p.evaluate("""() => { const k = [...document.querySelectorAll('.anspad')].find(x => x.offsetParent), b = k.querySelectorAll('.kpad button'), last = b[b.length - 1].getBoundingClientRect();
                  return last.bottom <= innerHeight + 1 }""")
                if not first: note(dev, "問題が出た直後は「決定」キーが画面の下にかくれている（スクロールが要る）")
                if choice and p.evaluate("""() => { const q = document.querySelector('#drill .q').getBoundingClientRect(), nav = document.getElementById('nav'), top = nav && getComputedStyle(nav).position === 'sticky' ? nav.getBoundingClientRect().bottom : 0,
                  k = [...document.querySelectorAll('.anspad')].find(x => x.offsetParent).querySelectorAll('.kpad button'), b = k[k.length - 1].getBoundingClientRect();
                  return !(q.bottom > top + 20 && q.bottom <= innerHeight && b.bottom <= innerHeight + 1) }"""): note(dev, "番号選びで、問題が出た直後に選択肢（問題文の終わり）と「決定」キーが同じ画面に見えない")
                wrap = p.evaluate("""() => [...document.querySelectorAll('#drill .row button')].filter(b => b.offsetParent).filter(b => { const r = document.createRange(); r.selectNodeContents(b); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1 }).map(b => b.textContent.trim())""")
                if wrap: note(dev, "ボタンの文字が2行に折れる：" + "・".join(wrap))
                # 「決定」キーを画面に出したとき、答えの欄も同じ画面に見えている（入れた答えを見ながら押せる）
                p.locator(".anspad:visible .kpad button").nth(KEYS.index("決")).scroll_into_view_if_needed()
                vis = p.evaluate("""() => { const r = e => e.getBoundingClientRect(), i = r(document.getElementById('dIn')), k = r([...document.querySelectorAll('.anspad')].find(x => x.offsetParent));
                  return { ok: i.top >= -1 && i.bottom <= innerHeight + 1 && k.bottom <= innerHeight + 1 && k.left >= -1 && k.right <= innerWidth + 1, s: `欄 ${Math.round(i.top)}〜${Math.round(i.bottom)}・キー ${Math.round(k.top)}〜${Math.round(k.bottom)} / 画面 ${innerWidth}×${innerHeight}` } }""")
                check(dev, f"{i + 1}問目 決定キーを出すと答えの欄も同じ画面に見える", vis["ok"], vis["s"])
                for kind, cond in (("choice", choice), ("frac", "/" in ans)):
                    if cond and kind not in shots:
                        shots.add(kind); p.evaluate("scrollTo(0, document.querySelector('#drill .meta').getBoundingClientRect().top + scrollY - 140)"); p.wait_for_timeout(1500); p.screenshot(path=os.path.join(a.out, f"{dev.replace(' ', '_').replace('(', '').replace(')', '')}_{kind}.png"))
                for c in ans + "決":
                    p.locator(".anspad:visible .kpad button").nth(KEYS.index(c)).tap()
                p.wait_for_timeout(120)
            res = p.evaluate("""() => ({ big: (document.querySelector('#drill .dres .big') || {}).textContent || '', dw: [...document.querySelectorAll('#drill .dw')].map(x => x.textContent),
                  done: JSON.parse(localStorage.getItem('sansu.after') || '{}').done || {} })""")
            check(dev, "番号選び・分数・負の答えをキーで入れた", kinds["choice"] >= 2 and kinds["frac"] >= 2 and kinds["neg"] >= 1, json.dumps(kinds))
            check(dev, f"正解 {n - 1} / {n} になる（最後はわざとまちがえた）", res["big"].replace(" ", "") == f"{n - 1}/{n}", res["big"])
            check(dev, "まちがえた問題に答えと考え方が出る", len(res["dw"]) == 1 and "答え:" in res["dw"][0] and "考え方:" in res["dw"][0])
            check(dev, "回の「済み」が記録される", any(k.endswith("#" + LESSON[1]) for k in res["done"]))
            p.screenshot(path=os.path.join(a.out, f"{dev.replace(' ', '_').replace('(', '').replace(')', '')}_result.png"), full_page=True)
            check(dev, "エラーが出ない", not errors, "; ".join(errors)[:200])
            ctx.close()
        b.close()
    for dev, d in warn.items():
        for msg, c in d.items(): print(f"注意: [{dev}] {msg}（{c} 問）")
    print(f"画像：{a.out}")
    print("合格" if not fails else f"不合格 {len(fails)} 件")
    sys.exit(1 if fails else 0)


main()
