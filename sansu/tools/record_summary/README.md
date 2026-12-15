# さんすうの記録の要約
放課後さんすうの書き出し JSON を端末内だけで読み、短い Markdown にまとめます（Node.js 18 以上・通信なし・書き換えなし）。
使い方：`node record_summary.mjs <記録.json> [--sansu <フォルダー>] [--out <出力.md>]`
本物で使うとき（`sansu/tools/record_summary/` から実行）：
`node record_summary.mjs ~/Downloads/sansu-kiroku-20261215.json --sansu ../..`
架空サンプルでの確かめ方（1行目は差分なし、2行目は「授業のあとに」の3行が出れば合格）：
```sh
node record_summary.mjs sample/kiroku.json --sansu sample/sansu | diff - sample_report.md
node record_summary.mjs sample/kiroku_noafter.json | tail -3
```
注意：書き出しの日時（UTC）は日本時間（UTC+9）の日付に直して、「最近 14 日」や「復習」の基準にします。
