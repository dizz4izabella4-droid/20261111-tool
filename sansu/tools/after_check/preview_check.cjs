// 「授業のあとに」先取りの点検（2026-12-18）
// sansu/ で `node tools/after_check/preview_check.cjs`。
// 言葉ごとに、その言葉が問題文・解き方・ヒントに出てくる技能を、割り当てられた回の早い順に表示する。
// 最初に出てくる回が、その言葉を習う回より前なら先取りの疑いがある（目で確かめてから直す）。
const path = require("path"), fs = require("fs"), root = path.join(__dirname, "../..");
global.window = {}; require(path.join(root, "after-class-gen.js")); const G = window.AFTER_GEN;
const py = fs.readFileSync(path.join(root, "data/build_after_data.py"), "utf8");
const map = [...py.matchAll(/"(chu\d)-regular-(\d+)":\s*"([a-z0-9]+)"/g)].map(m => ({ g: m[1], n: +m[2], f: m[3] }));
const first = {}; for (const x of map) { const k = x.g + ":" + x.f; if (!(k in first) || first[k] > x.n) first[k] = x.n; }
// [学年, 言葉, 習う回（目安）]
const KW = [["chu1", "表面積", 58], ["chu1", "体積", 59], ["chu1", "おうぎ形", 49], ["chu1", "中央値", 64], ["chu1", "比例定数", 34], ["chu1", "反比例", 36],
  ["chu2", "確率", 61], ["chu2", "一次関数", 21], ["chu2", "合同", 41], ["chu2", "連立", 11], ["chu3", "√", 11], ["chu3", "相似", 41], ["chu3", "因数分解", 6],
  ["chu3", "二次方程式", 21], ["chu3", "円周角", 53], ["chu3", "三平方", 61], ["chu3", "2乗に比例", 31],
  ["chu1", "π", 49], ["chu1", "方程式", 21], ["chu2", "四分位", 69], ["chu2", "平行四辺形", 51], ["chu2", "ひし形", 56], ["chu3", "解の公式", 25], ["chu3", "近似値", 19], ["chu3", "中点連結", 47]];
const N = +process.argv[2] || 300;
for (const [g, kw, at] of KW) {
  const fsn = [...new Set(map.filter(x => x.g === g).map(x => x.f))].filter(f => typeof G[f] === "function"), ls = [];
  for (const f of fsn) { let c = 0; for (let i = 0; i < N; i++) { const p = G[f](); if ((p.q + p.e + p.h).includes(kw)) c++; } if (c) ls.push([first[g + ":" + f], f, c]); }
  ls.sort((a, b) => a[0] - b[0]);
  const early = ls.filter(x => x[0] < at);
  console.log(`${g} ${kw}（第${at}回〜）`, early.length ? "要確認 " + early.map(x => `第${x[0]}回 ${x[1]} ${x[2]}/${N}`).join("、") : "OK");
}
