# 放課後ステータス 引き継ぎ（改修する人・AIは、先にこれを読む）

放課後さんすう・放課後えいご・数A・数１の記録を集めて、経験値・レベル・能力値として見せる学習ハブ（2026-12-16 作成、名前は仮）。
世界観は放課後シリーズと共有（ミオ・ソラ・ブラウン先生）。絵と声は `../hokago-eigo/` を読むだけ。

## しくみ
- 4アプリとも同じ公開場所（dizz4izabella4-droid.github.io）なので、ブラウザの記録（localStorage）を共有している。ハブは各アプリの記録を**読むだけ**で集計する（`readers.js`）。
- 放課後さんすう・放課後えいごには手を入れていない。数A・数１には取り組みの記録が少なかったので、共通の記録帳 `study-log.js` を読み込み、数行だけ書き足した：
  - 数A（`math-a/math-a.html`）：講を開いた（`open`）・スタンプ（`stamp`）、講の数（`meta.lessons`）
  - 数１（`math-i/index.html`）：`act()`（場面・確認問題）、全体の数（`meta`）
  - どちらも `window.StudyLog` が無ければ何もしない（アプリの動きは変わらない）
- 記録帳の保存キー `studyHub.log`：`days[日付][アプリ] = { n, k: {種類: 回数}, u: [同じ日の重複よけ] }`、`meta[アプリ]`。400日分だけ残す。
- ハブ自身の保存キー `studyHub.state`：訪問回数・前回のレベル・最高値（経験値・能力値が下がって見えないように）・音の設定。

## 読んでいる記録（名前を変えたらここも直す）
| アプリ | キー | 使い方 |
|---|---|---|
| さんすう | `sansu.v4`（skills・days）、`sansu.habit`（log）、`sansu.sp`（sk・days）、`sansu.after`（done） | 日ごとの問題数は habit.log と v4.days.q の多い方＋今日の学習 |
| えいご | `hokagoEigo.state`（episodes・items・log）、`hokagoEigo.afterClass`（records・qs）、`hokagoEigo.vocabQuest.v1`、`sceneDrill.state` | 日ごとは log の件数＋授業のあとに（その日に最後にやった回） |
| 数A | `math-a-stamps`、`studyHub.log` | |
| 数１ | `mathI.seen`・`mathI.quiz`・`mathI.habit`、`studyHub.log` | 記録帳以前は、めあて達成日だけ数える |

## 数字の決め方（`readers.js`）
- 経験値＝やった量（問題数・聞いた回数・スタンプ・場面など）。レベル L に必要な合計は 15×L×(L−1)。称号は `TITLES`。
- 能力値：計算力・図形・確率・式と関数・英語・聞く・英語・ことば・根気。式は `readers.js` の各アプリの `stats`。
- ほんとうの力＝1週間以上あけて自力で解けた数（さんすうの合格・★5、えいごの授業のあとにの `wk`）。
- 下がる数字は作らない（最高値を `studyHub.state` に覚える）。

## 台詞・掛け合いを足す
`lines.js` の `HUB_SCENES` に1つ足すだけ。条件と書き方は冒頭の説明。英語の録音（clip）は、英文と同じ録音だけを当てる。

## 開発者モード（保護者向け）
右下の小さな 🛠 か `?dev=1` で「取り組みのようす」：今週・先週の日数、直近14日のアプリ別の量、アプリごとの進み具合。読むだけで、何も書き換えない。

## 確認
- `node study-hub/tests/hub.test.cjs`（架空のサンプルで集計・画面・各アプリの記録を変えないこと・数A／数１の書き足しの文法を確認。ブラウザは使わない）
- 実ブラウザ・iPhone での表示は未確認（2026-12-16 時点）。
