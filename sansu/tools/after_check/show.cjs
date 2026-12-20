// 「授業のあとに」の出題関数を1つだけ見る（2026-12-20）。after-class-gen.js（約740KB）を全部読まずに済ませるための道具。
// 使い方（sansu/ で）：
//   node tools/after_check/show.cjs 関数名            … 割り当てられた回（単元名つき）、呼んでいる関数・呼ばれている関数、関数の本文と行番号
//   node tools/after_check/show.cjs 関数名 --q 5     … 上に加えて、見本の問題を5問（問題文・答え）
//   node tools/after_check/show.cjs 関数名 --head    … 本文は出さず、行番号と分岐の数だけ（足す場所を決めるとき）
//   node tools/after_check/show.cjs --list [学年]    … 全関数の一覧：割り当て回数・問題の型の数・追加した分岐の数・行数（型が少ない関数を探すとき）
//   node tools/after_check/show.cjs --lesson sho6-m5-2 … 回 id（や単元名の一部）から関数を探す
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "../..");
const src = fs.readFileSync(path.join(root, "after-class-gen.js"), "utf8"), lines = src.split("\n");
const py = fs.readFileSync(path.join(root, "data/build_after_data.py"), "utf8");
const csv = fs.readFileSync(path.join(root, "data/toshin-catalog.csv"), "utf8").trim().split("\n").slice(1).map(r => r.split(",").map(x => x.replace(/"/g, "")));
const idOf = r => r[0] === "小6" ? `sho6-m${r[2]}-${csv.filter(x => x[0] === "小6" && x[2] === r[2]).indexOf(r) + 1}` : `chu${r[0][1]}-${r[3]}-${r[4]}`;
const title = {}; for (const r of csv) title[idOf(r)] = `${r[0]} ${r[3] === "summer" ? "夏期" : ""}${r[0] === "小6" ? r[2] + "月" : "第" + r[4] + "回"} ${r[5]}`;
const gen = {}; for (const m of py.matchAll(/"([a-z0-9-]+)":\s*"([a-zA-Z0-9]+)"/g)) (gen[m[2]] = gen[m[2]] || []).push(m[1]);
// 関数の場所（2字下げの function）
const fns = {}; lines.forEach((l, i) => { const m = l.match(/^  function ([A-Za-z0-9_]+)\s*\(/); if (m) fns[m[1]] = i });
function body(name) {
  const s = fns[name]; if (s === undefined) return null;
  let d = 0, e = s;
  for (let i = s; i < lines.length; i++) { for (const c of lines[i].replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "")) { if (c === "{") d++; else if (c === "}") d-- } if (d <= 0 && /[{}]/.test(lines[i])) { e = i; break } }
  return { s, e, text: lines.slice(s, e + 1) };
}
const callees = b => [...new Set(b.text.slice(1).join("\n").concat(b.text[0].replace(/^\s*function [A-Za-z0-9_]+/, "")).match(/\b[A-Za-z0-9_]+\b/g) || [])].filter(n => fns[n] !== undefined);  // 呼び出しも、pick([…]) に並べた名前も
const branches = b => (b.text.join("\n").match(/（20\d\d-\d\d-\d\d）/g) || []).length;
global.window = global; require(path.join(root, "after-class-gen.js")); const G = window.AFTER_GEN;
if (!G) { console.log("after-class-gen.js を読めなかった（AFTER_GEN が無い）。もう一度実行する"); process.exit(1) }
const kinds = (name, n) => { const S = new Set(); for (let i = 0; i < n; i++) S.add(G[name]().q.replace(/[\d.]+/g, "#").replace(/−/g, "").slice(0, 30)); return S.size };
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null };

if (a[0] === "--list") {
  const g = a[1]; const rows = [];
  for (const name of Object.keys(G)) {
    const ls = gen[name] || []; if (g && !ls.some(id => (title[id] || "").startsWith(g))) continue;
    const b = body(name); if (!b) continue;
    rows.push([name, ls.length, kinds(name, 400), branches(b), b.e - b.s + 1]);
  }
  rows.sort((x, y) => x[2] / Math.max(1, x[1]) - y[2] / Math.max(1, y[1]));
  console.log("関数\t回数\t型の数\t追加分岐\t行数（回数あたりの型が少ない順）");
  for (const r of rows) console.log(r.join("\t"));
} else if (a[0] === "--lesson") {
  const k = a[1];
  for (const [name, ls] of Object.entries(gen)) for (const id of ls) if (id === k || (title[id] || "").includes(k)) console.log(`${id}\t${title[id] || ""}\t→ ${name}`);
} else if (a[0]) {
  const name = a[0], b = body(name); if (!b) { console.log("見つからない：" + name); process.exit(1) }
  const callers = Object.keys(fns).filter(n => n !== name && body(n).text.join("\n").match(new RegExp("\\b" + name + "\\b")));
  console.log(`## ${name}（after-class-gen.js ${b.s + 1}〜${b.e + 1} 行、${b.e - b.s + 1} 行、追加の分岐 ${branches(b)}、問題の型 約 ${kinds(name, 400)}）`);
  console.log("回：" + ((gen[name] || []).map(id => `${id}（${title[id] || "?"}）`).join("、") || "なし（まとめ関数などから呼ばれるだけ）"));
  console.log("呼んでいる：" + (callees(b).filter(n => n !== name).join("、") || "なし"));
  console.log("呼ばれている：" + (callers.join("、") || "なし"));
  const nq = +opt("--q"); if (nq) { console.log("見本："); for (let i = 0; i < nq; i++) { const o = G[name](); console.log(`  ${o.q}　→ ${o.s || o.a}`) } }
  if (!a.includes("--head")) { console.log("本文："); b.text.forEach((l, i) => console.log(String(b.s + 1 + i).padStart(6) + "  " + l)) }
  else { console.log("分岐の先頭行："); b.text.forEach((l, i) => { if (/^\s{4}if \(Math\.random\(\)/.test(l)) console.log(String(b.s + 1 + i).padStart(6) + "  " + l.trim().slice(0, 100)) }) }
} else console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(0, 8).join("\n"));
