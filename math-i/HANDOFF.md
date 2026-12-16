# 数学I（math-i）引き継ぎ

改修の前に読む。画面の作りだけを書く。

## ファイル
- `index.html`：授業（10単元）。文は `show()` が1文ずつ出し、図の部品も同時に現れる
- `quadratic.js` / `quadratic.css`：「動かして確かめる」画面（2次関数・2次不等式から開く）

## スマホ版の作り（幅700px以下、2026-12-16 作り直し）
- **図は上に固定**し、文だけが下を流れる。授業は `.fig`、動かす画面は `.q-visual` を `position:sticky` にしている
- sticky を効かせるため、`.figcol` と `.q-left` は `display:contents`。親に `overflow:hidden/auto` を付けると固定が外れる
- 並び順は CSS の `order`：図 → 文 → つまみ（`.ctl`）→ 教材の入口
- 新しい文は `reveal()` が「図の下端〜操作帯の上端」のあいだへ送る。動かす画面では `next()` の最後で同じことをする
- 下の操作帯は1段（← ↻ つづき）。PCだけに出す文字は `<span class="lb">` で囲む。進み具合は帯の上の線
- 図を横から出す動き（`--dx`）はスマホでは切ってある。戻すと画面幅が広がり、操作帯が画面の外へずれる
- 横向き（幅701px以上・高さ500px以下）は左右2列のまま、図の高さだけ抑える

## 確認
- `python3 -m http.server 18766`（リポジトリ直下）を立て、`MATHI_CHROME=<Chromeの場所> python3 math-i/tests/browser.test.py`
- `node math-i/tests/quadratic.test.cjs`
- 図の高さや文の余白を変えたら、375×610（iPhoneのSafariで実際に見える広さ）で、全部の文が図と操作帯に隠れないか見る
