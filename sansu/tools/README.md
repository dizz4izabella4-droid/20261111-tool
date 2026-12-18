# さんすうの制作支援ツール（学習画面とは別）

放課後さんすうを作る・直す人のための補助ツールです。**アプリ（`sansu/index.html`）は何も読み込みません。** 学習画面・記録（localStorage）には影響しません。
Node.js 18 以上・標準機能のみ・通信なし。入力する JS は自分で管理する信頼済みのローカルコードだけにしてください（Node の `vm` は未知のコードの隔離には使えません）。

| ツール | 何をするか | 本物を調べる例（各フォルダーで実行） |
|---|---|---|
| `gen_check/` 問題の検算機 | 出題関数を大量に動かし、誤り・種類の少なさを調べる | `node gen_check.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js` |
| `sample_book/` 問題の見本帳 | 技能ごとの問題の見本をMarkdownにする | `node sample_book.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js --only ac:moji` |
| `lesson_map/` 対応表の検査 | 「授業のあとに」の対応表（講座・回・参照切れ・重複）を調べる（さんすう側のみ） | `node lesson_map.mjs --sansu ../..` |
| `record_summary/` 記録の要約 | 「記録を書き出す」のJSONを端末内で読み、短い要約にする | `node record_summary.mjs ~/Downloads/sansu-kiroku-YYYYMMDD.json --sansu ../..` |
| `after_check/` 「授業のあとに」の点検 | 全技能の表記（「+ −」「1x」など）と、別の技能と同じ型の問題が出ていないかを調べる（2026-12-18） | `cd ../.. && node tools/after_check/after_check.cjs` |

問題テンプレート（`../tpl/`）は、別の置き場所です。**まだ学習画面にはつないでいません**（`../tpl/README.md` と `INTEGRATION.md` を参照）。

## 使うときの注意
- どれも読むだけで、データファイルを書き換えません。
- `record_summary` は、書き出しファイルに入っている記録だけを集計します。「授業のあとに」（`sansu.after`）が入っていない書き出しでは、その部分は「記録がありません」と出ます。
- 実際の学習記録を、外部のAIやサービスに送らないでください（端末内で実行してください）。
- すでにある `../tests/after.test.cjs`（対応表と出題の自動テスト）は別物として残しています。`lesson_map` は同じ観点を人が読む表にしたものです。
- 各ツールの動作確認は、同梱サンプルとの `diff`（何も出なければ合格）で行います。
