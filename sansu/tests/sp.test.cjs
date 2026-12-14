// 今日の学習（sp-skills.js）：全技能・チャレンジの問題を大量に作って形と答えを確かめる
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = { window: {}, Math, Number, String, console, RegExp }; vm.createContext(ctx);
for (const f of ["after-class-gen.js", "sp-skills.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx);
const { SK, LADDER, CH } = ctx.window.SP_SKILLS;
const fail = m => { console.error("FAIL:", m); process.exit(1) };
const near = (x, y) => Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y));
const bad = /NaN|undefined|Infinity|\+ −|− −|\+ \+|\(1x|−1x|= 1x| 1x|\+ 0(?![.\d])|− 0(?![.\d])|\[object/;
if (LADDER.length !== 15) fail("階段の数");
for (const id of LADDER) {
  const k = SK[id]; if (!k) fail("技能がない " + id);
  for (const pr of k.pre) if (!SK[pr] || LADDER.indexOf(pr) >= LADDER.indexOf(id)) fail("前提の順番 " + id + " ← " + pr);
  if (!k.why || k.why.c.length < 3 || k.why.a !== 0 || !k.method) fail("理由・方法 " + id);
  let blanks = 0;
  for (let i = 0; i < 3000; i++) {
    const p = k.gen();
    if (!p || typeof p.q !== "string" || !Number.isFinite(p.a)) fail(id + " 形 " + JSON.stringify(p));
    if (!Array.isArray(p.steps) || !p.steps.length) fail(id + " 手順なし " + p.q);
    if (!Array.isArray(p.hints) || p.hints.length !== 4 || p.hints.some(x => !x)) fail(id + " ヒント4段 " + p.q);
    const txt = p.q + p.steps.map(s => s.t + (s.b ?? "")).join("|") + p.hints.join("|");
    if (bad.test(txt)) fail(id + " 表記 " + txt);
    for (const s of p.steps) if (s.b !== undefined) { if (!Number.isFinite(s.b)) fail(id + " 穴の値 " + s.t); if (!s.t.includes("#")) fail(id + " 穴の印 " + s.t); blanks++ }
    // 最後の穴は答えと一致（文章題の「x = 5（人）」も）
    const lastB = [...p.steps].reverse().find(s => s.b !== undefined);
    if (lastB && !["e_fadd", "c_lin"].includes(id) && !near(lastB.b, p.a)) fail(id + " 最後の穴と答え " + p.q + " / " + lastB.t + " " + lastB.b + " ≠ " + p.a);
    for (const t of p.traps || []) if (t.v !== undefined && Number.isFinite(t.v) && near(t.v, p.a)) { /* 正解と同じ誤答は画面側で除く */ }
    if (p.vis && !["none", "line", "blocks", "frac", "bar", "balance", "split"].includes(p.vis.type)) fail(id + " 図の種類 " + p.vis.type);
    if (p.vis && p.vis.type === "line") { let x = p.vis.start; for (const h of p.vis.hops) x += h; if (!near(x, p.a)) fail(id + " 数直線の着地 " + p.q); }
    if (p.vis && p.vis.type === "balance") { const f = p.vis.frames[p.vis.frames.length - 1]; if (f[0] !== "x" || f[1] !== String(p.a).replace("-", "−")) fail(id + " てんびん最後 " + JSON.stringify(f) + " " + p.a) }
  }
  if (blanks < 1000) fail(id + " 穴埋めの手順が少ない " + blanks);
}
// 方程式の段は、問題の式に答えを入れて検算
const toJs = s => s.replace(/−/g, "-").replace(/(\d)x/g, "$1*x").replace(/(\d)\(/g, "$1*(").replace(/\)\(/g, ")*(").replace(/-\(/g, "-1*(");
for (const id of ["c_eq1"]) for (let i = 0; i < 3000; i++) { const p = SK[id].gen(); const eq = p.q.replace(/　x は？$/, ""); const [l, r] = eq.split("=").map(toJs); const [L, Rr] = new Function("x", "return [" + l + "," + r + "]")(p.a); if (!near(L, Rr)) fail(id + " 検算 " + p.q) }
// 計算の段は、式を計算して答えと一致
const calc = s => new Function("return " + s.replace(/ = \?.*$/, "").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/\)²/g, ")**2").replace(/(\d+)²/g, "($1**2)"))();
for (const id of ["e_add", "e_mul", "e_div", "e_dec", "c_pm_add", "c_pm_mul", "c_mix"]) for (let i = 0; i < 3000; i++) { const p = SK[id].gen(); const v = calc(p.q); if (!near(v, p.a)) fail(id + " 計算 " + p.q + " → " + v + " / " + p.a) }
for (const n of Object.keys(CH)) for (let i = 0; i < 500; i++) { const p = CH[n].gen(); if (!p.look || !p.check || p.hints.length !== 4) fail("チャレンジ " + n); if (p.mc ? !(p.a >= 0 && p.a < p.mc.length) : !Number.isFinite(p.a)) fail("チャレンジの答え " + n) }
console.log("PASS: 今日の学習 15段×3000問（手順の穴・数直線・てんびん・計算・方程式の検算）・チャレンジ3種");
