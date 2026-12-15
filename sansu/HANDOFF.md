# 放課後さんすう 改修の引き継ぎ（改修する人・AIは、先にこれを読む）

画面の骨組み・記録の仕様・テストは `LEARNING.md` に書いてあります。ここには、改修のときに**使う制作支援ツール**と、その使いどころを書きます。ツールは `sansu/tools/`（と `sansu/tpl/`）にあり、アプリ（`index.html`）は読み込みません。説明は `tools/README.md`。
Node.js 18 以上・通信なし。入力する JS は、このリポジトリのコードだけにしてください。

**必ず使うものではありません。** 下の表の「直したもの」に当たり、確かめたいときに必要に応じて使ってください。

## 何を直したら、どのツールを使うか

| 直したもの | 使うもの（`sansu/` から） | 見ること |
|---|---|---|
| 出題（`gen.js`・`learning-data.js`・`after-class-gen.js`・`sp-skills.js` の問題づくり） | `cd tools/gen_check && node gen_check.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js` | 「問題が見つかった技能」に新しい行が増えていないこと。件数が増えたら理由を報告に書く |
| 問題を足した・文言を変えた | `cd tools/sample_book && node sample_book.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js --only <技能名>`（`ac:moji` など） | 見本の問題文・答え・解き方が、**算数として正しい**か人の目で読む（検算機は答えの正しさをほとんど見ない） |
| 「授業のあとに」の対応表・回の割り当て（`data/toshin-catalog.csv`・`build_after_data.py`・`after-class-data.js`） | `cd tools/lesson_map && node lesson_map.mjs --sansu ../..`、続けて `sansu/` から `node tests/after.test.cjs` | 「参照切れ」「同じ id の回」が 0 件。旧IDの移し先がある |
| 記録の形・書き出し／読み込み（`keiko.js` の `SANSU_KEYS`、`sansu.after`・`sansu.sp` などの保存） | 実ブラウザで「記録を書き出す」→ `cd tools/record_summary && node record_summary.mjs <書き出し.json> --sansu ../..` | 集計が崩れない・「授業のあとに」が出る。**書き出しに入っていない記録は集計したことにしない** |
| 問題テンプレート（`tpl/`） | `cd tpl && node tpl_check.mjs <テンプレート>` | 「書き方の誤り」が（なし）。つなぎ方は `tpl/INTEGRATION.md`（**まだ学習画面につないでいない**） |

## 守ること
- ツールは読むだけで、データを書き換えません。結果を理由にして、記録（localStorage）の形や★・段位の計算は変えない。
- 「検算機が問題なし」は「答えが正しい」ではありません（検算するのは「数 ＋−×÷ 数 ＝ ?」の形だけ。`tools/gen_check/README.md`）。方程式などは `tests/*.test.cjs` で見る。
- 実際の学習記録（書き出しファイル）を、外部のAIやサービスに送らない。確認は架空のサンプル（各ツールの `sample/`）か、利用者本人の端末内で行う。
- 実行した結果（何を、どのコマンドで、どうなったか）を、改修報告の「確認」に書く。実行しなかったものは「未確認」と書く。
- ツールそのものを直すときは、同梱サンプルとの `diff`（各 README の「確かめ方」）が出ないことを確かめる。
- 同じツールの配布版は、実験カテゴリ「放課後さんすう開発」（`20261111-lab` の `sansu-dev/`）にあります。ツールを直したら、配布ZIPも作り直す。
