# 放課後さんすう 改修の引き継ぎ（改修する人・AIは、先にこれを読む）

これは毎回読む短い版です（2026-12-20、2026-12-21 更新）。2026-12-20 までの詳しい経緯（単元ごとの関数の対応、1〜345回目の型の追加など）は `HANDOFF-history.md` にあります。**全部は読まず、grep で必要な所だけ探してください。** 画面の骨組み・記録の仕様・テストは `LEARNING.md`。

## 作業を安く進めるための道具（sansu/ で実行）
| やりたいこと | コマンド | 読む量の目安 |
|---|---|---|
| 公開前の点検を全部 | `bash tools/after_check/check_all.sh` | 約15行。最後が「合格」なら公開してよい |
| 読みこみの点検（check_all の先頭に入っている） | `node tools/after_check/load_check.cjs` | 1行。after-class-gen.js を300回読みこみ、毎回 AFTER_GEN ができるか |
| 出題関数を1つだけ見る（740KB の after-class-gen.js を開かない） | `node tools/after_check/show.cjs 関数名 [--q 5] [--head]` | 関数の本文・回・呼び出し関係だけ |
| 回 id・単元名から関数を探す | `node tools/after_check/show.cjs --lesson sho6-m5-2`（`--lesson 比例` も可） | 数行 |
| 型の少ない関数を探す（追加の候補） | `node tools/after_check/show.cjs --list [小6]` | 1関数1行 |
| 型を差しこむ | `python3 tools/after_check/add_branch.py 追加分.py`（書き方は tools/after_check/README.md） | — |
| 答えの検算（check_all にも入っている） | `node tools/after_check/recalc.cjs [回数] [--only 関数名]` | 数行。検算を書き捨てる前にまずこれ |
| 見本の問題を目で読む | `cd tools/sample_book && node sample_book.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js --only ac:関数名` | — |
| スマホ画面でドリルを解く | `python3 tools/after_check/screen_check.py`（ブラウザが要る。公開ページが開けない環境では `SANSU_URL=http://127.0.0.1:18765/sansu/`） | 不合格と注意の行だけ読めばよい |
| ページの崩れの見回り（全作品共通） | リポジトリ直下で `python3 devcheck/phone_check.py sansu` | 同上 |

## 守ること
- 作る前に、何をどう作るかを利用者に相談してOKをもらう（利用者が「気づいたところは直してよい」と言った点検・不具合の直しは除く）。
- ブラウザに保存する名前（localStorage：`sansu.*` など）は変えない。既存の問題は明らかな誤り以外は消さない。
- `after-class-data.js` は手で直さない。`data/build_after_data.py` の `GEN` を直して `cd data && python3 build_after_data.py`。
- 実際の学習記録（書き出しファイル）を、外部のAIやサービスに送らない。
- 確かめたことは、何で確かめたか（コマンドと結果）を書く。実機（iPhone・iPad）で触っていないものは「未確認」。
- 何を足した・直したかはコミットメッセージに書き、HANDOFF.md には書き足さない（毎回読む量を増やさないため）。手順・落とし穴・いまの状態が変わったときだけ直す。
- ツールを直したら、同じツールの配布版（`20261111-lab` の `sansu-dev/`）の ZIP も作り直す。

## 型を足すときの手順と落とし穴
1. `show.cjs 関数名` で、その関数・前後の回・呼ぶ関数（iroiro(n) など）に同じ型がないか確かめる。先の学年の内容を出さない（先取りは check_all の preview_check にも出る）。
2. 追加分を書いて `add_branch.py` → `check_all.sh` が「合格」→ `build_after_data.py` → commit・push。
- 同じ名前の function を2つ書くと、後のほうが前のほうを上書きし、エラーも出ない（check_all が見る）。
- 1行で閉じている関数（`function f() { return pick([...])() }`）に手で分岐を足すと、関数の外に出て、ページの読みこみがときどき途中で止まる（エラーは出ない。2026-12-21 に nijibunsho で見つけて直した）。add_branch.py は1行の関数を開いてから入れる。load_check がこれを見る。
- 問題文は「〜は?」で終える（`tests/after.test.cjs` は「?」のない「…=…」を x の方程式として検算する）。`k` は alg・func・calc のどれか（図形も calc）。
- 問題文 `.q` は改行が表示されないので、データは1行で書く。答えは1つの数（分数は `fq` で a と s）。
- 表記の誤り（`+ 0`・`− −`・`1x`・`1π`・半角マイナスなど）は解き方の文まで見られる。項が 0 になる組み合わせは作り直す。
- 回ごとに出す型を分けたいときは引数で絞る（例：`s6hi()` と `s6hi(1)`、`menseki2()` と `rittaihi()`）。
- 小6 8月の夏期講習①〜⑤（`sho6-m8-1`〜`5`）は、単元名が分からないので問題を割り当てない決まり（`tests/after.test.cjs`）。

## いまの状態（2026-12-20）
- 「授業のあとに」：小6 80/85回、中1・中2・中3 各85/85回に問題あり。型の追加は352回目まで（何を足したかはコミットメッセージ）。
- スマホの答えキー（`keypad.js`）：指で操作する端末だけ自前のキーを出す。答えの欄を新しく作ったら `SEL` に足す。`inputmode="decimal"` は使わない。ドリルでは新しい問題が出たら「決定」キーが見えるまで少しスクロールする。
- 点検の既知の印：preview_check の kaitentai・toei の「体積」（小6の円柱の体積なので問題なし）、tomonau の「反比例」（残している）。gen_check の以前からの3件（pat2・k10・ksq）。
- 未確認：実機（iPhone・iPad）での操作。PC 画面とスマホ画面の再現（Chromium）では確認済み。
- 2026-12-21：公開ページを幅 500px のブラウザ（指の操作ではないので答えキーは出ない）で、中3 第55回の番号で答える問題を10問解いた。表示・採点・まちがえた問題の答えと考え方は正常。この環境には Playwright 用のブラウザがなく、screen_check.py は動かせなかった。
- 気づいた点（利用者の判断待ち）：番号選びの選択肢は問題文の中に1行で続くので、長い選択肢は読みにくい。結果画面の「答え: 2」は番号だけで、選択肢の言葉は出ない。
- 次の候補：型の追加（`show.cjs --list` で型の少ない関数から。ただし「型の数」は分岐の数からの目安で、実際より少なく出る関数がある。本文を見て決める）、小6の夏期講習5回（利用者の判断待ち）。
