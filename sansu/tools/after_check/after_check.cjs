// 「授業のあとに」問題づくり（after-class-gen.js）の点検。2026-12-18 追加。
// 使い方：sansu/ で  node tools/after_check/after_check.cjs  [回数（既定 3000）]
// 1. 表記：各技能を回数ぶん作り、問題文・解き方・ヒントに「+ −」「− 0」「1x」「/1」「1√」「1π」「1(」「半角の -数字」などが出ないか。
// 1.5 選択肢：「（1：…　2：…）」で選ぶ問題で、同じ選択肢が2つないか、答えの番号が選択肢の数の中か（2026-12-20）。
// 1.6 答え：番号選びは解き方の最後の「答えは k」と答え a、分数の答え s と a が合っているか（2026-12-20）。
// 2. 重なり：技能ごとに問題文の型（数字を # にした先頭 40 字）を集め、2つ以上の技能で同じ型が出たら表示する。
//    まとめ回（〜matome）と、もともと共有している組（夏期と通常回など）は表示されるが、問題とは限らない。
//    新しく足した型が、別の回（とくに後の回）の型と同じになっていないかを見るのに使う。
const path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, "../..");
global.window = global; require(path.join(root, "after-class-gen.js")); const G = window.AFTER_GEN;
const N = +process.argv[2] || 3000;
const py = fs.readFileSync(path.join(root, "data/build_after_data.py"), "utf8");
const gens = [...new Set([...py.matchAll(/":\s*"([a-z0-9]+)"/g)].map(m => m[1]))].filter(k => typeof G[k] === "function");
const bad = /NaN|undefined|Infinity|\+ −|− −|\+ \+| 1x|\(1x|−1x|= 1x|\+ 0(?![.\d])|− 0(?![.\d])|x\/1\b|\/1 |\/1。|\/1$|-\d|(^|[^\d.])1√|(^|[^\d.])1y|(^|[^\d./])1π|(^|[^\d.,/ ])1\(|\.\d*(0000|9999)\d/m;
let fmt = 0, dup = 0, same = 0, opt = 0, ans = 0; const map = {};
for (const k of gens) {
  const S = new Set();
  for (let i = 0; i < N; i++) {
    const o = G[k](), t = [o.q, o.e, o.h].join("\n");
    if (bad.test(t)) { fmt++; if (fmt <= 5) console.log("表記", k, "|", o.q, "|", t.match(bad)[0]); }
    const L = String(o.e || "").split("\n").filter(l => /^[①-⑳]/.test(l)).map(l => l.slice(2)); // 解き方の同じ行が続く（2026-12-18）
    if (L.some((l, j) => j && l === L[j - 1])) { dup++; if (dup <= 5) console.log("解き方の重複", k, "|", o.q); }
    for (const l of L) for (const x of l.match(/(?:^|、|。|：)\s*([^=、。：]{1,20}?) = ([^=、。]{1,20}?)(?=、|。|$)/g) || []) { // 「7 = 7」のような行（2026-12-20）
      const mm = x.match(/([^=、。：]+?) = (.+)$/); if (mm && mm[1].trim() === mm[2].trim()) { same++; if (same <= 5) console.log("同じものを = で結んだ行", k, "|", o.q, "|", l); }
    }
    const i0 = o.q.lastIndexOf("（1："); if (i0 >= 0) { // 番号で選ぶ問題：同じ選択肢が2つない・答えの番号が範囲内（2026-12-20）
      const op = o.q.slice(i0 + 1, o.q.lastIndexOf("）")).split(/　(?=\d+：)/).map(x => x.replace(/^\d+：/, "").trim());
      if (new Set(op).size !== op.length || !(o.a >= 1 && o.a <= op.length)) { opt++; if (opt <= 5) console.log("選択肢", k, "|", o.q, "| 答え", o.a); }
    }
    { // 答えの検算（2026-12-20）：番号選びは解き方の「答えは k」と a、分数の s と a が合っているか
      const ks = [...String(o.e || "").matchAll(/答えは (\d+)/g)], sv = typeof o.s === "string" ? o.s.replace(/−/g, "-") : null, fm = sv && sv.match(/^(-?\d+)\/(\d+)$/);
      let bad = /番号で答える/.test(o.q) && ks.length && +ks[ks.length - 1][1] !== o.a;
      if (fm && Math.abs(fm[1] / fm[2] - o.a) > 1e-9) bad = true;
      if (sv && /^-?\d+(\.\d+)?$/.test(sv) && Math.abs(+sv - o.a) > 1e-9) bad = true;
      if (typeof o.a === "number" && !isFinite(o.a)) bad = true;
      if (bad) { ans++; if (ans <= 5) console.log("答えの不一致", k, "|", o.q, "| a", o.a, "| s", o.s); }
    }
    S.add(o.q.replace(/[\d.]+/g, "#").replace(/−/g, "").slice(0, 40));
  }
  for (const t of S) (map[t] = map[t] || new Set()).add(k);
}
console.log(`表記の問題 ${fmt} 件（${gens.length} 技能 × ${N} 問）`);
console.log(`解き方の同じ行が続く問題 ${dup} 件`);
console.log(`解き方に「7 = 7」のような行がある問題 ${same} 件`);
console.log(`選択肢が重なる・答えの番号が範囲外の問題 ${opt} 件`);
console.log(`答えの不一致（番号選びの「答えは k」・分数の s と a）${ans} 件`);
const pairs = {};
for (const [t, fs2] of Object.entries(map)) if (fs2.size > 1 && ![...fs2].some(f => /matome/.test(f))) { const k = [...fs2].sort().join(","); (pairs[k] = pairs[k] || []).push(t); }
console.log(`同じ型が出る技能の組 ${Object.keys(pairs).length} 組`);
for (const [k, v] of Object.entries(pairs)) console.log(" ", k, `(${v.length} 型)`, "|", v[0]);
