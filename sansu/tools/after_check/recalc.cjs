// 「授業のあとに」答えの検算（2026-12-20）。sansu/ で  node tools/after_check/recalc.cjs [回数（既定 1000）] [--only 技能名,…] [--list]
// 1. 解き方の計算：解き方・ヒントの中の「数の式 = 数」（例 450 ÷ 9 = 50、6/15 = 2/5、8² − 4² = 48）を全部計算し直し、ずれていないか。
//    文字（x など）をふくむ式、「約」「≒」のある行は見ない。単位（cm²・円・° など）は外して計算する。
// 2. 答えの裏づけ：答え a が、1. で計算し直せた式の値（または「□√3」なら √ の前の数）として解き方に出てくるか。
//    出てこない問題は「答えまで計算で追えない」だけで、まちがいとは限らない。技能ごとの割合を --list で出す。
// 3. 問題文から解く：決まった形の問題文は、問題文の数だけから答えを別に計算する（SOLVERS。足すときはここに書く）。
const path = require("path"), fs = require("fs");
const root = path.resolve(__dirname, "../..");
global.window = global; require(path.join(root, "after-class-gen.js")); const G = window.AFTER_GEN;
const args = process.argv.slice(2), N = +args.find(a => /^\d+$/.test(a)) || 1000, LIST = args.includes("--list");
const oi = args.indexOf("--only"), ONLY = oi >= 0 ? args[oi + 1].split(",") : null;
const py = fs.readFileSync(path.join(root, "data/build_after_data.py"), "utf8");
const gens = ONLY || [...new Set([...py.matchAll(/":\s*"([a-z0-9]+)"/g)].map(m => m[1]))].filter(k => typeof G[k] === "function");
const near = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));

// ---- 数の式を計算する ----
const UNITS = ["cm/秒", "m/分", "km/時", "cm²", "cm³", "m²", "m³", "km²", "km", "cm", "mm", "kg", "mL", "dL", "g", "m", "L", "円", "個", "本", "人", "枚", "点", "回", "倍", "才", "歳", "ページ", "日", "時間", "分", "秒", "度", "°", "%"];
const UC = i => String.fromCharCode(0xE000 + i), UNIT_RE = new RegExp(UNITS.map(u => u.replace(/[\/]/g, "\\/")).join("|") + "(?![a-zA-Z])", "g");
// 1つの式を JS に直す。split=true のときは「3 × 5/7 × 6」を (3 × 5)/(7 × 6) と読む（解き方の書き方に合わせた読み方）
function toJs(t, split) {
  t = t.replace(/−/g, "-").replace(/×|·/g, "*").replace(/÷/g, "/ ").replace(/\s+/g, " ").trim();
  if (!/^[\d.\s+\-*/()²³√π]+$/.test(t) || !/\d/.test(t)) return null;
  t = t.replace(/√\(/g, "Math.sqrt(").replace(/√(\d+(?:\.\d+)?)/g, "Math.sqrt($1)");
  t = t.replace(/(\d+(?:\.\d+)?)π/g, "($1*Math.PI)").replace(/π/g, "Math.PI");
  t = t.replace(/(\d|\))\s*(Math|\()/g, "$1*$2").replace(/\)\s*(\d)/g, ")*$1");
  t = t.replace(/²/g, "**2").replace(/³/g, "**3");
  if (!split) return t.replace(/(?<![\w.)])(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)(?![\w.(*])/g, "($1/$2)").replace(/\/ /g, "/");
  let d = 0, at = -1; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === "(") d++; else if (c === ")") d--; else if (c === "/" && t[i + 1] !== " " && d === 0) { if (at >= 0) return null; at = i } }
  if (at < 0) return null;
  return "(" + t.slice(0, at).replace(/\/ /g, "/") + ")/(" + t.slice(at + 1).replace(/\/ /g, "/") + ")";
}
function evals(s) { // 読み方ごとの値（読めなければ空）
  const out = []; for (const sp of [false, true]) { const j = toJs(s, sp); if (!j) continue; try { const v = Function("return (" + j + ")")(); if (typeof v === "number" && Number.isFinite(v)) out.push(v) } catch (e) { } }
  return out;
}
const eqv = (v, shown) => { // shown は表示された数。小数第 d 位までの四捨五入・切り捨ても同じとみなす
  if (near(v, +shown)) return true; const d = (String(shown).split(".")[1] || "").length; return d >= 2 && Math.abs(v - +shown) < Math.pow(10, -d);
};
const CH = "[\\d.\\s+−×÷/()²³√π\\uE000-\\uE0FF]";
const RE = new RegExp(`[\\d(√−]${CH}*(?:=\\s*[\\d(√−]${CH}*)+`, "g");
function chains(text) { // 文中の「式 = 式 = …」を取り出して計算
  const out = [];
  for (const raw of String(text).split("\n")) {
    if (/約|≒|およそ|四捨五入|がい数/.test(raw)) continue;
    const line = raw.replace(/(\d)\s*(?:cm|m|km)([²³])/g, "$1\uE0F0$2".replace("$2", "")).replace(UNIT_RE, u => UC(UNITS.indexOf(u))).replace(/[①-⑳]/g, " ");
    for (const m of line.matchAll(RE)) {
      let s = m[0]; const i = m.index, before = line.slice(0, i), after = line.slice(i + s.length);
      const b = (before.match(/\S(?=\s*$)/) || [""])[0], e = (after.match(/^\s*(\S)/) || ["", ""])[1];
      if (/[:：a-zA-Zα-ω\d.²³□\/+−×÷(π√]/.test(b) || /^[:：a-zA-Z(√□…+−×÷π]/.test(e) || /^(あまり|余り)/.test(after.trim()) || /\d\s*と\s*$/.test(before)) continue;
      if (/^−\s/.test(s)) continue; // 「− 21 + …」のように左が切れている
      const parts = s.split("=").map(x => x.trim()).filter(Boolean);
      if (parts.length < 2) continue;
      const us = parts.map(p => (p.match(/[\uE000-\uE0FF]/g) || []).join(""));
      s = s.replace(/[\s\uE000-\uE0FF]+$/, "");
      if (new Set(us.filter(Boolean)).size > 1) continue; // 単位の換算（cm → m など）は見ない
      const clean = parts.map(p => p.replace(/[\uE000-\uE0FF]/g, " ").trim()), vs = clean.map(evals);
      if (vs.some(v => !v.length)) continue;
      if (!clean.slice(0, -1).some(p => /[+−×÷/²³√(]/.test(p.replace(/^−/, "")))) continue; // 「5 = 5」だけのものは見ない
      let ok = true; // となりあう2つが、どれかの読み方で等しい
      for (let j = 1; j < clean.length; j++) { const L = vs[j - 1], Rv = vs[j], last = clean[j]; if (!L.some(x => Rv.some(y => near(x, y)) || (/^\d+(\.\d+)?$/.test(last) && eqv(x, last)))) ok = false }
      const fin = vs[vs.length - 1][0];
      out.push({ s, vs: vs.map(v => v[0]), fin, ok });
      const lm = clean[clean.length - 1].match(/^(\d+(?:\.\d+)?)(?:√\d+|π)$/); if (lm) out[out.length - 1].coef = +lm[1];
    }
  }
  return out;
}

// ---- 2.5 文字の式：x・y をふくむ「式 = 式」を、恒等式（どんな x でも成り立つ）か、答えの x・y を入れて成り立つかで確かめる ----
function algJs(t) {
  t = t.replace(/−/g, "-").replace(/×|·/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  if (!/^[\dxy.+\-*/()²³√]+$/.test(t) || !/[\dxy]/.test(t)) return null;
  t = t.replace(/√(\d+(?:\.\d+)?)/g, "Math.sqrt($1)").replace(/√\(/g, "Math.sqrt(");
  t = t.replace(/([\dxy)²³])(?=[xy(M])/g, "$1*").replace(/\)(?=\d)/g, ")*");
  t = t.replace(/([xy]|\))²/g, "$1**2").replace(/([xy]|\))³/g, "$1**3").replace(/(\d+(?:\.\d+)?)²/g, "($1**2)").replace(/(\d+(?:\.\d+)?)³/g, "($1**3)");
  t = t.replace(/\*\*2\*/g, "**2*").replace(/(\d)\*\*/g, "$1**");
  try { return Function("x", "y", "return (" + t + ")") } catch (e) { return null }
}
function algChains(text, vals) { // vals: {x, y} 分かっている値（なければ undefined）
  const out = [];
  for (const raw of String(text).split("\n")) {
    if (/約|≒|およそ|のとき|ならば|とすると|とおく/.test(raw)) continue;
    for (const seg of raw.replace(/[①-⑳]/g, "").split(/[。、：「」（）]|なので|より|から|で(?=\s)|を|は(?=\s)|と(?=\s)/)) {
      const t = seg.trim(); if (!/=/.test(t) || !/[xy]/.test(t) || /[a-wzA-Z]/.test(t.replace(/Math/g, ""))) continue;
      if (/[<>≦≧≠±]/.test(t)) continue;
      let parts = t.split("="); if (parts.length < 2 || parts.some(p => !p.trim())) continue;
      if (/^\s*[xy]\s*$/.test(parts[0])) parts = parts.slice(1); // 「x = 18 × 40 ÷ 3 = 240」の x は外す（数の式は 1. で見る）
      if (parts.length < 2) continue;
      const fs2 = parts.map(algJs); if (fs2.some(f => !f)) continue;
      const at = (x, y) => fs2.map(f => f(x, y));
      const same = vs => vs.every(v => Number.isFinite(v) && near(v, vs[0]));
      let ident = true; for (const [x, y] of [[1.37, 2.71], [-0.61, 1.9], [3.3, -2.2]]) if (!same(at(x, y))) ident = false;
      if (ident) { out.push({ s: t, kind: "恒等式", ok: true }); continue; }
      const T = parts.join("=");
      if (!vals.x.length && /x/.test(T) || !vals.y.length && /y/.test(T)) continue;
      let ok = false; for (const x of vals.x.length ? vals.x : [0]) for (const y of vals.y.length ? vals.y : [0]) if (same(at(x, y))) ok = true;
      out.push({ s: t, kind: "解を入れる", ok });
    }
  }
  return out;
}
// 解き方に「x = 5」の形（区切りのすぐあと）で出てくる値を全部集める（解が2つある・候補を順に入れる問題もあるので、どれかで成り立てばよい）
const candVals = (e, v) => [...new Set([...String(e).matchAll(new RegExp("(?:^|[①-⑳。、：\\n]|または|で|は)\\s*" + v + " = (−?\\d+(?:\\.\\d+)?)(?![\\d./√π]|\\s*[+−×÷(]|[a-zA-Z])", "g"))].map(m => +m[1].replace("−", "-")))];

// ---- 3. 問題文から解く（決まった形だけ） ----
const nums = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
const SOLVERS = [
  // [名前, 問題文の形, 答えを返す関数]
  ["比で分ける", /^(\d+) (\S+)を、(\S+)の(\d)人で ([\d : ]+) の比に分ける。(\S+) は何\S+?$/, (m, q) => { const r = m[5].split(":").map(Number), who = m[3].split("、").map(x => x.trim()), j = who.indexOf(m[6]); return j < 0 ? NaN : +m[1] * r[j] / r.reduce((a, b) => a + b, 0) }],
  ["玉の確率", /^袋の中に(.+)が入っている。1 個取り出すとき、(\S+?)が出る確率は?/, (m) => { const c = [...m[1].matchAll(/(\S+?) (\d+) 個/g)].map(x => [x[1].replace(/^、/, ""), +x[2]]), t = c.reduce((a, x) => a + x[1], 0), f = c.find(x => x[0] === m[2]); return f ? f[1] / t : NaN }],
  ["正三角形の高さ", /^1辺が (\d+) cm の正三角形の高さを □√3 cm と表すと、□は?$/, m => +m[1] / 2],
  ["最頻値（度数分布）", /^次の度数分布表で、最頻値は?（階級値で答える）　(.+)$/, m => { const c = [...m[1].matchAll(/([\d.]+) 以上 ([\d.]+) 未満：(\d+)/g)].map(x => [+x[1], +x[2], +x[3]]), mx = Math.max(...c.map(x => x[2])), top = c.filter(x => x[2] === mx); return top.length === 1 ? (top[0][0] + top[0][1]) / 2 : NaN }],
];

// ---- 4. 答えが解き方に出てくるか（番号選びと、係数が 1・−1 のものはのぞく）----
const showA = a => String(+a.toFixed(10)).replace("-", "−");
function answerShown(o, text) {
  if (/番号で答える/.test(o.q) || Math.abs(o.a) === 1 || o.a === 0) return true;
  const esc = x => x.replace(/[.+()]/g, "\\$&"), A = showA(o.a);
  if (new RegExp("(^|[^\\d.])" + esc(A) + "(?![\\d]|\\.\\d)").test(text)) return true;
  if (o.a < 0 && new RegExp("− " + esc(showA(-o.a)) + "(?![\\d]|\\.\\d)").test(text)) return true; // −36x を「− 36x」と書いた形
  if (typeof o.s === "string") { const sv = o.s.replace(/-/g, "−"), f = sv.match(/^(−?)(\d+)\/(\d+)$/); if (text.includes(sv)) return true; if (f && (text.includes(`${f[1]}${f[2] === "1" ? "" : f[2]}x/${f[3]}`) || text.includes(`− ${f[2] === "1" ? "" : f[2]}x/${f[3]}`))) return true; }
  return false;
}

// ---- 1 問を点検する ----
function checkOne(o) {
  const errs = [], text = o.e + "\n" + (o.h || "");
  const cs = chains(text);
  for (const c of cs) if (!c.ok) errs.push(["計算ずれ", c.s + " → " + c.vs.map(v => +v.toFixed(6)).join(" / ")]);
  const vals = { x: candVals(o.e, "x"), y: candVals(o.e, "y") }, ac = algChains(o.e, vals);
  for (const c of ac) if (!c.ok) errs.push(["式のずれ", c.s + " | x = " + vals.x + "、y = " + vals.y]);
  if (!answerShown(o, text)) errs.push(["答えが解き方に出てこない", "a = " + o.a + (o.s ? "（" + o.s + "）" : "")]);
  let solved = 0;
  for (const [nm, re, f] of SOLVERS) { const m = o.q.match(re); if (!m) continue; const v = f(m, o.q); if (!Number.isFinite(v)) continue; solved++; if (!near(v, o.a)) errs.push(["問題文から解いた答えとずれ", nm + " | a = " + o.a + "、計算 " + v]); }
  const choice = /番号で答える/.test(o.q);
  const back = !choice && (cs.some(c => c.ok && (near(c.fin, o.a) || c.coef === o.a)) || ac.some(c => c.kind === "解を入れる" && c.ok) && (vals.x.length === 1 && near(vals.x[0], o.a) || vals.y.length === 1 && near(vals.y[0], o.a)));
  return { errs, n: cs.length + ac.length, alg: ac.filter(c => c.kind === "解を入れる").length, solved, choice, back };
}

// ---- 実行 ----
if (args.includes("--selftest")) { // わざと答え・解き方をこわして、見つけられる割合を出す（ツールを直したときの確かめ用）
  let na = 0, ca = 0, ne = 0, ce = 0;
  for (const k of gens) for (let i = 0; i < Math.min(N, 200); i++) {
    const o = G[k](); if (checkOne(o).errs.length) continue;
    if (!/番号で答える/.test(o.q)) { const b = Object.assign({}, o, { a: Number.isInteger(o.a) ? o.a + 1 : o.a * 2, s: undefined }); na++; if (checkOne(b).errs.length) ca++; }
    const ms = [...o.e.matchAll(/= (\d+)(?=[^\d.\/√π²³]|$)/g)]; if (ms.length) { const m = ms[Math.floor(Math.random() * ms.length)], e2 = o.e.slice(0, m.index) + "= " + (+m[1] + 1) + o.e.slice(m.index + m[0].length); const b = Object.assign({}, o, { e: e2 }); ne++; if (checkOne(b).errs.length) ce++; }
  }
  console.log(`わざと答えを1ずらした ${na} 問のうち、見つけた ${ca}（${(ca / na * 100).toFixed(1)}%）`);
  console.log(`解き方の「= 数」を1つ1ずらした ${ne} 問のうち、見つけた ${ce}（${(ce / ne * 100).toFixed(1)}%）`);
  process.exit(0);
}
const seen = {}, cnt = {}; let tot = 0, algN = 0, bad = 0, sol = 0; const rows = [];
for (const k of gens) {
  let back = 0, choice = 0;
  for (let i = 0; i < N; i++) {
    const o = G[k](), r = checkOne(o); tot += r.n; algN += r.alg; sol += r.solved; if (r.choice) choice++; if (r.back) back++;
    for (const [kind, msg] of r.errs) { bad++; cnt[kind] = (cnt[kind] || 0) + 1; seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 2) console.log(kind, k, "|", msg, "|", o.q.slice(0, 70)); }
  }
  rows.push([k, back / N, choice / N]);
}
console.log(`解き方の式 ${tot} 個を計算し直した（うち x・y の値を入れたもの ${algN}）。問題文から解いた ${sol} 問（${gens.length} 技能 × ${N} 問）`);
console.log(`検算のずれ ${bad} 件` + (bad ? "（" + Object.entries(cnt).map(([a, b]) => a + " " + b).join("、") + "）" : ""));
const all = rows.reduce((a, r) => a + r[1], 0) / rows.length, ch = rows.reduce((a, r) => a + r[2], 0) / rows.length;
console.log(`参考：解き方の計算で答えまで追える問題 ${(all * 100).toFixed(0)}%、番号選び ${(ch * 100).toFixed(0)}%、残り ${(100 - all * 100 - ch * 100).toFixed(0)}%（残りは答えが解き方に出てくることだけ確かめている）`);
if (LIST) { rows.sort((a, b) => (a[1] + a[2]) - (b[1] + b[2])); for (const [k, b, c] of rows) console.log(`  ${k}　追える ${(b * 100).toFixed(0)}%　番号選び ${(c * 100).toFixed(0)}%`); }
