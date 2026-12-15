# 問題の検算機（gen_check）
Node.js 18 以上（標準機能のみ・通信なし）で出題関数を大量実行し、誤りや種類の少なさを調べます。
注意：入力する JS は自分で管理する信頼済みのローカル出題コードだけを対象にしてください（Node の `vm` は未知のコードを安全に実行できる隔離環境ではありません）。
## 本物を調べる
`node gen_check.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js`
オプション：`--n 2000` `--minkinds 10` `--seed 1` `--out <出力.md>`（省略時は標準出力）
## 確かめ方（`sansu/tools/gen_check/` で実行）
`node gen_check.mjs sample/gen.js sample/after-class-gen.js --n 100 | diff - sample_report.md`
何も表示されなければ合格です（ツール自体の動作は未確認）。
## 検算できる範囲（「問題なし」＝「答えが正しい」ではありません）
- 答えを計算し直して照らすのは、問題文が「数 ＋ − × ÷ 数 ＝ ?」の形のものだけです。方程式・文章題・分数などの答えの正しさは見ません。
- そのほかに調べるのは、例外・形・答えが数か・表示の崩れ（undefined・NaN など）・小数の誤差・種類の少なさです。ヒント（h）と解き方（e）があるかは見ません。
- 方程式の検算とヒント・解説の有無は、`sansu/tests/after.test.cjs`（授業のあとに）と `sansu/tests/*.test.cjs` で見ます。
