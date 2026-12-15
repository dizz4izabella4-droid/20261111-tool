# テンプレートエンジンの接続メモ（2026-12-15 時点・未接続）

`tpl_engine.js` / `tpl_check.mjs` は、アプリ（`sansu/index.html`）から**まだ読み込んでいません**。単体の制作支援として置いています（`node tpl_check.mjs <テンプレート>` で検査できます）。

## なぜ README のとおりにつながないか
`README.md` の「将来の接続点」にある `Object.assign(window.AFTER_GEN, SANSU_TPL.compileAll(文字).gens)` だけでは、現行の学習画面と合いません。

| 現行（`shell.js` の `makeList` ／ `index.html` のドリル） | テンプレートエンジンの出力 |
|---|---|
| 問題に `k`（技能ID。`MODS` にあるもの）と `L` が必須（`drawQ` が `MODS.find(m=>m[0]===p.k)` を引き、`dAnswer` が `rec(p,p.k,p.L,…)`・`S[p.k]` を更新） | `{q, a, h, e, tpl}` だけで `k`・`L` がない |
| 出題関数は必ず問題を返す（`p.q` を直接読む） | 条件を満たせないと `null` を返す |
| `h`・`e` は必須（`after.test.cjs` が検査。ヒント3段は `e` の「①②…」行を使う） | `h`・`e` は省略可（空文字） |

そのまま足すと、`k` がない問題で授業のあとに画面が止まります。

## つなぐときに決めること（利用者の判断が必要）
1. テンプレートの問題を、どの技能（`k`＝`alg`／`calc`／`func` など）に数えるか。★・段位・苦手の記録に関わるため。
2. テンプレート文字をどこに置くか（`.js` に埋め込む案が、ファイル読み込みなしで安全）。
3. `after-class-data.js` は自動生成（`data/build_after_data.py` の `GEN`）なので、回への割り当てもそちらに足す。

## つなぐ案（決まったら）
`tpl/tpl_bridge.js`（新規）で、各テンプレート出題を「`null` のときは数回やり直す・`k`／`L` を足す・`h`／`e` がなければ補う」関数に包んでから `AFTER_GEN` に足す。`index.html` では `after-class-gen.js` の後・`after-class-data.js` の前に読み込む。実テンプレートが1件もない間は何も足さない（学習画面は今のまま）。
`tools/lesson_map` と `tests/after.test.cjs` も、テンプレートの `id` を見るよう広げる必要がある。
