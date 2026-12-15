# 問題テンプレート（エンジンと検査機）

放課後さんすうの「授業のあとに」用の問題テンプレートエンジン（`tpl_engine.js`）と検査機（`tpl_check.mjs`）です。外部依存なし・通信なし・動的コード実行なし（独自パーサー）で動作します。

## 使い方・確かめ方（Node 18 以上、`sansu/tpl/` で実行）
```bash
node tpl_check.mjs <テンプレートのファイル>... [--n 200] [--show 2] [--seed 1] [--out <出力.md>]
node tpl_check.mjs sample/templates.txt | diff - sample_report.md
```
2行目で何も表示されなければ合格です。テンプレートの書き方は `TEMPLATE_GUIDE.md` を参照してください。

## 将来の接続点（今回の対象外）
- `sansu/index.html` で `after-class-gen.js` の後に `tpl/tpl_engine.js` を読み込み、`Object.assign(window.AFTER_GEN, SANSU_TPL.compileAll(文字).gens)` とすると、`after-class-data.js` の `"gen": "t-…"` でそのまま出題できます。
- テンプレート文字の置き方（`.txt` 読込か `.js` 埋込か）は組み込み時に決定し、第15件（対応表検査）もテンプレートの `id` を見るよう拡張が必要です。
