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

## スマホ・タブレットの答えキー（`keypad.js`・2026-12-16）
- iPhone の数字キーボード（`inputmode="decimal"`）には「−」も「/」も無く、負の数と分数が答えられなかったため、指で操作する端末（`pointer:coarse`）だけ、答えの欄の下に自前のキー（0〜9・−・/・小数点・1文字消す・決定）を出す。PC の入力は変えない。
- **答えの入力欄を新しく作ったら、`keypad.js` の `SEL` に足す。** 欄が画面に入ると自動でキーが付き、`disabled` にすると消える。`決定` は欄に Enter キーを送るので、Enter で採点できる欄にしておく。
- 答えの欄に `inputmode="decimal"`・`"numeric"` は使わない。
- 右下の「計算メモ」は、キーが出ている間だけキーの上の小さいボタンに替わる。
- 確認：リポジトリ直下で `python3 -m http.server 18765 --bind 127.0.0.1` を動かし、`python3 sansu/tests/keypad.test.py`（Playwright の Chromium・iPhone 相当の画面。実機の Safari の代わりにはならない）。

## 「授業のあとに」中1 第1〜9回の問題（2026-12-17）
- 東進 中1数学の最初の7回（準備中だった回）に、単元に合わせた自作問題を足した。`after-class-gen.js` の関数と、`data/build_after_data.py` の `GEN` の対応：
  - 第1回 正の数・負の数 → `fugo`（反対の性質を符号で表す／絶対値／基準との差）
  - 第2回 数の大小 → `daisho`（2数の大小／絶対値が n 以下・未満の整数の個数／3数の最大・最小）
  - 第3回 加法 → `kaho`（(±a) + (±b)。同符号・異符号で解き方を分けて説明）
  - 第4回 減法 → `genpo`（(±a) − (±b)。ひく数の符号を変えてたす）
  - 第5回 加法と減法の混じった計算 → `kagen`（3〜4項。正の項・負の項に分けて集める）
  - 第6回 乗法 → `joho`（2〜3個の積。負の数の個数で符号を先に決める）
  - 第7回 累乗 → `ruijo`（a²・(−a)²・−a² など。²と³だけ。`tests/after.test.cjs` の式の読み取りが ⁴ を読めないため）
  - 第8回 除法 → `waru`（2数のわり算、乗除の混じった3項。答えはいつも整数）
  - 第9回 四則の混じった計算 → 既存の `seifu`（夏期1回と同じ出題を共用）
- 回を足すときは：`after-class-gen.js` に関数を書いて `window.AFTER_GEN` に足す → `build_after_data.py` の `GEN` に回IDを足す → `cd data && python3 build_after_data.py` で `after-class-data.js` を作り直す（直接書きかえない）→ 下の確認。
- `tests/after.test.cjs` は表記の誤り（`+ 0`、`− −` など）を解き方の文まで見る。項が0になる場合の書き方に注意。
- 確認（2026-12-17 実行）：`node tests/after.test.cjs`（22種×4000問 PASS、3回）、`tests/*.cjs` 全部 PASS、`gen_check`（新しい問題の見つかった技能なし。残りは以前からの pat2・k10・ksq）、`lesson_map`（中1 問題あり 15→24、参照切れ 0・同じ id 0）、`sample_book --only ac:fugo` などで見本を目視、別に書いた検算（式を計算し直す・個数を数え直す）で 8種×3000〜4000問 食い違い 0。
- 未確認：実ブラウザでの表示（スマホのキーで負の数を入れて採点できるか）。
