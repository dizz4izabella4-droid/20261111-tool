# 問題の検算機（gen_check）
Node.js 18 以上（標準機能のみ・通信なし）で出題関数を大量実行し、誤りや種類の少なさを調べます。
注意：入力する JS は自分で管理する信頼済みのローカル出題コードだけを対象にしてください（Node の `vm` は未知のコードを安全に実行できる隔離環境ではありません）。
## 本物を調べる
`node gen_check.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js`
オプション：`--n 2000` `--minkinds 10` `--seed 1` `--out <出力.md>`（省略時は標準出力）
## 確かめ方（`sansu/tools/gen_check/` で実行）
`node gen_check.mjs sample/gen.js sample/after-class-gen.js --n 100 | diff - sample_report.md`
何も表示されなければ合格です（ツール自体の動作は未確認）。
