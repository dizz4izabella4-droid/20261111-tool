# 数学A（math-a）引き継ぎ書

## 構成
- 本体は `math-a.html` の1ファイル（画像はbase64で埋め込み）。中は `<script>` ブロックごとに役割が分かれている。
  - `teachers / chapters / curriculum`：3章39レッスンの本文（`lesson(id, title, lead, diagram, story, steps, summary, caution, extras)`）。
  - `practiceExtras`：**練習問題（2026-12-17追加）**。curriculum の直後のブロック。
  - その後に foundations, lessonAdvice, diagrams, studyFigures, studyExamples, studyIllustrations, formulaNotes, activities, lessonSound, 操作UI, 画面描画。
- 学習ハブ（`../study-hub/`）が `math-a-stamps`（localStorage）と `study-log.js` の記録を読む。このキーや記録の形は変えないこと。

## 練習問題の仕組み（2026-12-17）
- `practiceExtras = { レッスンid: [["練習：見出し", "問題文\n答え：…"]] }`。
- 見出しが「練習」で始まり本文に「\n答え：」がある項目は、画面描画で問題文と答えに分け、答えを「答えを見る」（details）に隠す（`extras.forEach` の中）。
- 読み込み時に各レッスンの `extras` の末尾へ足す。画面では既存の「もっと詳しく（n）」の中に並ぶ。検索にも見出しが入る。
- 全39レッスンに1問ずつ追加済み（1回目27、2回目12）。
- `practiceMore`：少し手順が増える「練習２」。29レッスン分（場合の数・確率・整数・二進法・図形・空間・座標・地図・石取り・敷き詰め）。読み込み時に practiceExtras の後ろへ足す。合計68問。
- 追加するときは `tools/verify_practice.py` に同じ数値の検算を足して `python3 math-a/tools/verify_practice.py` が全部 True になることを確かめる。
- 既存チェック：`node study-hub/tests/hub.test.cjs`（math-a.html の読み込みも見ている）。
- ブラウザでの実機確認はまだしていない。

## 次にやれること
- 練習２が無い10レッスン（sample, frequency, sum-product, sets, special-permutation, triangle-sides, orthocenter, ceva, menelaus, construction）への追加。
