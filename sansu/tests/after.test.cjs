// 「授業のあとに」用の自作問題：形式・答えの検算（固定回数のランダム）
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = { window: {}, Math, Number, String, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../after-class-gen.js"), "utf8"), ctx);
const G = ctx.window.AFTER_GEN, data = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, "../after-class-data.js"), "utf8"), c); return c.window.AFTER_CLASS })();
const fail = m => { console.error("FAIL:", m); process.exit(1) };
const N = 4000;
// 方程式の文字列を JS の式に直して x を代入
const toJs = s => s.replace(/−/g, "-").replace(/(\d)x/g, "$1*x").replace(/(\d)\(/g, "$1*(").replace(/\)\(/g, ")*(").replace(/-\(/g, "-1*(");
let eqChecked = 0;
for (const name of Object.keys(G)) {
  for (let i = 0; i < N; i++) {
    const p = G[name]();
    if (!p || typeof p.q !== "string" || !p.h || !p.e) fail(name + " 欠け " + JSON.stringify(p));
    if (!Number.isFinite(p.a)) fail(name + " 答えが数でない " + p.q);
    if (!["alg", "func", "calc"].includes(p.k) || p.L !== 1) fail(name + " k/L " + p.q);
    if (/NaN|undefined|Infinity|\+ −|− −|\+ \+| 1x|\(1x|−1x|= 1x|\+ 0(?![.\d])|− 0(?![.\d])|x\/1\b|\/1 /.test(p.q + p.e)) fail(name + " 表記 " + p.q + "\n" + p.e);
    if (Math.abs(p.a) > 1e6) fail(name + " 大きすぎ " + p.q);
    if (/ = \?$/.test(p.q)) { // 計算問題（正負の数）：式を計算して答えと比べる
      const js = p.q.replace(/ = \?$/, "").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/\)²/g, ")**2").replace(/\)³/g, ")**3").replace(/(\d+)²/g, "($1**2)").replace(/(\d+)³/g, "($1**3)");
      const v = new Function("return " + js)();
      if (Math.abs(v - p.a) > 1e-9) fail(name + " 計算ずれ " + p.q + " → " + v + " / " + p.a);
      eqChecked++;
    }
    if (/^[^。?]*=[^?]*$/.test(p.q) && !/のとき|比例式/.test(p.q)) { // 純粋な方程式
      const [l, r] = p.q.split("=").map(toJs);
      const f = new Function("x", "return [" + l + "," + r + "]"), [L, Rr] = f(p.a);
      if (Math.abs(L - Rr) > 1e-9) fail(name + " 検算ずれ " + p.q + " x=" + p.a + " → " + L + " / " + Rr);
      if (!Number.isInteger(p.a)) fail(name + " 解が整数でない " + p.q);
      eqChecked++;
    }
  }
}
if (eqChecked < 1000) fail("方程式の検算が少ない " + eqChecked);
// 対応表：資料CSVと件数が合う・IDが重ならない・gen が存在する・必須項目・旧IDの移し先がある
const csvRows = fs.readFileSync(path.join(__dirname, "../data/toshin-catalog.csv"), "utf8").trim().split("\n").slice(1);
const want = {}; csvRows.forEach(r => { const g = r.split(",")[0].replace(/"/g, ""); want[g] = (want[g] || 0) + 1 });
const allIds = new Set(); let withGen = 0;
for (const c of data.courses) {
  if (!c.id || !c.grade || !c.subject || !c.course) fail("講座の項目 " + JSON.stringify(c));
  if (c.lessons.length !== want[c.grade]) fail(c.grade + " の件数 " + c.lessons.length + " / 資料 " + want[c.grade]);
  for (const l of c.lessons) {
    if (!l.id || !l.label || !l.title || !l.month || !l.status) fail("回の項目 " + JSON.stringify(l));
    const key = c.id + "#" + l.id;
    if (allIds.has(key)) fail("回idの重複 " + key); allIds.add(key);
    if (l.gen) { if (!G[l.gen]) fail("gen がない " + l.gen); withGen++ }
    if (l.videoChecked || l.check) fail("未確認の動画連動・確認テストが入っている " + l.id);
    if (c.grade === "小6" && l.kubun === "summer" && l.gen) fail("小6の夏期講習に問題が割り当てられている " + l.id);
  }
}
if (allIds.size !== csvRows.length) fail("総件数 " + allIds.size + " / 資料 " + csvRows.length);
for (const [o, n] of Object.entries(data.legacy || {})) if (!allIds.has(n)) fail("旧IDの移し先がない " + o + " → " + n);
console.log("件数: " + data.courses.map(c => c.grade + " " + c.lessons.length).join("・") + " ／ 問題あり " + withGen + "回");
console.log(`PASS: 授業のあとに 自作問題 ${Object.keys(G).length}種×${N}問（方程式の検算 ${eqChecked}件）・対応表の項目`);
