# lesson_map

放課後さんすう・放課後えいごの「授業のあとに」対応表を検査するローカル補助ツール（Node.js 18 以上・標準機能のみ）。
データファイルは読むだけで書き換えません。

- 使い方: `node lesson_map.mjs [--sansu <フォルダー>] [--eigo <フォルダー>] [--out <出力.md>]`
- 本物を調べる（さんすう側のみ。この置き場所 `sansu/tools/lesson_map/` から）: `node lesson_map.mjs --sansu ../..`
  （えいご側 `--eigo` は、放課後えいごへ導入するときに使う。今回は未導入）
- 確かめ方（`tools/lesson_map/` で実行し、何も表示されなければ合格）:
  `node lesson_map.mjs --sansu sample/sansu --eigo sample/eigo | diff - sample_report.md`
