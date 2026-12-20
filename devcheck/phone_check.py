"""スマホ・タブレットの画面で、作品のページが崩れていないかを見る（2026-12-20。どの作品にも使える）。

使い方（リポジトリ直下）：
  python3 devcheck/phone_check.py hokago-eigo            … 作品ごとの決まったページ一覧（PAGES）を見る
  python3 devcheck/phone_check.py sansu/ hokago-eigo/addons/plan-talk.html   … ページを直接指定
  オプション：--out 画像の置き場所（既定 /tmp/phone_check）、--devices "iPhone SE,iPad (gen 7)"
- 既定は公開ページ（BASE）。手元のファイルを見るときは PHONE_BASE=http://127.0.0.1:18765/ にして、リポジトリ直下で
  python3 -m http.server 18765 --bind 127.0.0.1 を動かしておく。
- Playwright（pip install playwright）が要る。Playwright 用の Chromium がなければ google-chrome を使う。
- 画面（iPhone SE・iPhone 13・iPad）ごとに、ページを開いた直後と、「はじめる」などの最初のボタンを押した中の画面を見る。
- 不合格（FAIL）：ページのエラー・横にはみ出す。
- 注意（合否に入れない）：短いボタンの文字が2行に折れる・指で押しにくい小さいボタン（高さか幅が 32px 未満）。
- 画像：ページ・画面ごとに1枚。実機（Safari）の代わりにはならない。
- さんすうの「授業のあとに」を答えキーで解く確認は sansu/tools/after_check/screen_check.py（こちらは崩れの見回り）。
"""
import argparse, os, re, shutil, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("PHONE_BASE", "https://dizz4izabella4-droid.github.io/20261111-tool/")
DEVICES = ["iPhone SE", "iPhone 13", "iPad (gen 7)"]
PAGES = {  # 作品ごとの見回りページ（足すときはここ）
    "hokago-eigo": ["hokago-eigo/#/", "hokago-eigo/#/learn", "hokago-eigo/#/map", "hokago-eigo/#/log",
                    "hokago-eigo/addons/after-class.html", "hokago-eigo/addons/vocab-quest.html", "hokago-eigo/addons/sentence-builder.html",
                    "hokago-eigo/addons/chat-plus.html", "hokago-eigo/addons/scene-drill.html", "hokago-eigo/addons/scene-radio.html",
                    "hokago-eigo/addons/vocab-listen.html", "hokago-eigo/addons/plan-talk.html", "hokago-eigo/addons/parent.html"],
    "sansu": ["sansu/"],
}
START = re.compile(r"^(はじめる|スタート|始める|開始|はじめから|つづきから|Start|START|▶.*)$")
LINT_JS = """() => {
  const W = innerWidth, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' };
  const over = document.documentElement.scrollWidth > W + 1;
  const wide = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return vis(e) && r.right > W + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('[style*="overflow"], .scroll, [class*="scroll"]') }).slice(0, 3).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + '（' + (e.textContent || '').trim().slice(0, 12) + '）');
  const btns = [...document.querySelectorAll('button, a.btn, [role=button], input[type=button], input[type=submit]')].filter(vis);
  const lines = b => { const tops = new Set(), w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) tops.add(Math.round(x.top / 4)) } return tops.size };  // 文字だけの行数（アイコンの下の文字は数えない）
  const wrap = btns.filter(b => { const t = (b.textContent || '').trim(); return t.length > 0 && t.length <= 8 && lines(b) > 1 }).map(b => b.textContent.trim());
  const small = btns.filter(b => { const r = b.getBoundingClientRect(); return (r.height < 32 || r.width < 32) && (b.textContent || '').trim().length < 30 }).map(b => ((b.textContent || '').trim() || b.getAttribute('aria-label') || b.title || '（文字なし）').slice(0, 10));
  return { over, wide, wrap: [...new Set(wrap)], small: [...new Set(small)] };
}"""


def launch(pw):
    try:
        return pw.chromium.launch()
    except Exception:
        exe = shutil.which("google-chrome") or shutil.which("chromium")
        if not exe: raise
        return pw.chromium.launch(executable_path=exe)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("targets", nargs="+"); ap.add_argument("--out", default="/tmp/phone_check"); ap.add_argument("--devices", default=",".join(DEVICES))
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    pages = [p for t in a.targets for p in PAGES.get(t.strip("/"), [t])]
    fails, notes = [], {}  # notes: 内容 → 画面の一覧（同じ注意は画面をまとめて1行にする）
    with sync_playwright() as pw:
        b = launch(pw)
        for dev in a.devices.split(","):
            dev = dev.strip()
            for path in pages:
                ctx = b.new_context(**pw.devices[dev]); p = ctx.new_page(); p.set_default_timeout(8000)
                errs = []; p.on("pageerror", lambda e: errs.append(str(e)[:120]))
                tag = f"[{dev}] {path}"
                try:
                    p.goto(BASE + path, wait_until="load"); p.wait_for_timeout(1200)
                except Exception as e:
                    fails.append(f"{tag} 開けない {str(e)[:80]}"); ctx.close(); continue
                shot = lambda s: p.screenshot(path=os.path.join(a.out, re.sub(r"[^\w.-]+", "_", f"{dev}_{path}_{s}") + ".png"))
                for stage in ("開いた直後", "中の画面"):
                    if stage == "中の画面":
                        bt = [x for x in p.locator("button:visible, a:visible").all()[:60] if START.match((x.text_content() or "").strip())]
                        if not bt: break
                        try: bt[0].tap(); p.wait_for_timeout(1000)
                        except Exception: break
                    r = p.evaluate(LINT_JS)
                    if r["over"]: fails.append(f"{tag}（{stage}）横にはみ出す：" + "、".join(r["wide"]))
                    if r["wrap"]: notes.setdefault(f"{path}（{stage}）ボタンの文字が2行に折れる：" + "・".join(r["wrap"][:6]), []).append(dev)
                    if r["small"]: notes.setdefault(f"{path}（{stage}）押しにくい小さいボタン：" + "・".join(r["small"][:5]) + (f" ほか（計 {len(r['small'])} 個）" if len(r["small"]) > 5 else ""), []).append(dev)
                    shot(stage)
                if errs: fails.append(f"{tag} ページのエラー：" + " / ".join(errs[:2]))
                ctx.close()
        b.close()
    for f in fails: print("FAIL: " + f)
    for n, ds in notes.items(): print(f"注意: {n}［{'・'.join(ds) if len(ds) < len(a.devices.split(',')) else '全画面'}］")
    print(f"見たページ {len(pages)} × 画面 {len(a.devices.split(','))}。画像：{a.out}（読むのは FAIL や注意のページだけでよい）")
    print("合格" if not fails else f"不合格 {len(fails)} 件")
    sys.exit(1 if fails else 0)


main()
