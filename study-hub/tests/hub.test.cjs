// 放課後ステータスの確認（node だけで動く。ブラウザは使わない）
// 実行：リポジトリ直下で node study-hub/tests/hub.test.cjs
// 記録はすべて架空のサンプル。実際の学習記録は使わない。
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const HUB = path.join(__dirname, ".."), ROOT = path.join(HUB, "..");
const R = require(path.join(HUB, "readers.js"));
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };

const TODAY = "2026-12-16";
const num = s => R.toNum(s);
function sample() {
  return {
    "sansu.v4": { ver: 4, skills: { add1: { star: 5, n: 40, hist: [] }, mul1: { star: 4, n: 30, hist: [], due: "2026-12-15" }, frac1: { star: 2, n: 12, hist: [] } },
      days: { "2026-12-14": { sets: 1, q: 30 }, "2026-12-16": { sets: 0, q: 5 } } },
    "sansu.habit": { log: { "2026-12-14": 25, "2026-12-15": 12 } },
    "sansu.sp": { v: 1, sk: { e_add: { pass: "2026-12-10", prov: "2026-12-01", due: "2026-12-20" }, e_mul: { prov: "2026-12-12", due: "2026-12-16" } }, days: { "2026-12-15": { n: 8, ok: 6 } } },
    "sansu.after": { done: { "chu1-regular-1#1": { d: "2026-12-14", ok: 8, n: 10, times: 2 } } },
    "hokagoEigo.state": { v: 1, dayOffset: 0, episodes: { e01: { listens: 4, done: true }, e02: { listens: 1, done: false } },
      items: { a: { introDay: 1, stage: 2, due: num("2026-12-16"), heard: 3 }, b: { introDay: 1, stage: 0, due: num("2026-12-30"), heard: 1 } },
      log: [{ day: num("2026-12-13"), kind: "listen" }, { day: num("2026-12-13"), kind: "hint" }, { day: num("2026-12-16"), kind: "listen" }] },
    "hokagoEigo.afterClass": { v: 1, records: { "1-regular-1": { tries: 2, date: "2026/12/15", first: { s: 4, t: 5, d: num("2026-12-05") } } },
      qs: { q1: { st: 2, due: num("2026-12-16"), wk: true, n: 3 }, q2: { st: 0, due: num("2026-12-20"), wk: false, n: 1 } } },
    "hokagoEigo.vocabQuest.v1": { mastered: ["x", "y"], recalled: ["x"] },
    "sceneDrill.state": { best: { s1: 3 } },
    "math-a-stamps": { count: 1, tree: 2 },
    "mathI.seen": { 0: [0, 1, 2], 1: [0] },
    "mathI.quiz": { 0: 1, 3: 1 },
    "mathI.habit": { days: ["2026-12-10"], best: 1 },
    "studyHub.log": { v: 1, meta: { mathA: { lessons: 39 }, mathI: { steps: 60, quiz: 10 } },
      days: { "2026-12-15": { mathA: { n: 2, k: { open: 1, stamp: 1 } } }, "2026-12-16": { mathI: { n: 3, k: { act: 3 } } } } }
  };
}
const getter = store => k => (k in store ? JSON.parse(JSON.stringify(store[k])) : null);

// ---- 1. 集計 ----
{
  const D = R.collect(getter(sample()), TODAY, { episodesTotal: 20 });
  const by = Object.fromEntries(D.apps.map(a => [a.id, a]));
  ok(by.sansu.days["2026-12-14"] === 30, "さんすう：同じ日は多い方（30）");
  ok(by.sansu.days["2026-12-15"] === 20, "さんすう：問題12＋今日の学習8");
  ok(by.sansu.days["2026-12-16"] === 5, "さんすう：今日5問");
  ok(by.sansu.stats.calc === 11 + 5 + 2, "計算力＝★11＋合格5＋仮合格2");
  ok(by.sansu.mastered === 2, "さんすう：合格1＋★5が1");
  ok(by.sansu.due === 2, "さんすう：思い出し1＋稽古の復習1");
  ok(by.eigo.days["2026-12-13"] === 2 && by.eigo.days["2026-12-15"] === 1, "えいご：日ごとの回数（授業のあとには最後の日）");
  ok(by.eigo.mastered === 1 && by.eigo.due === 2, "えいご：1週間あけて正解1・出番2");
  ok(/1／20話/.test(by.eigo.facts[0][1]), "えいご：会話の話数");
  ok(by.mathA.stats.geo === 2 * 5 + 1 * 3 && /2／39講/.test(by.mathA.facts[0][1]), "数A：スタンプ2（★1）");
  ok(by.mathI.stats.func === 4 + 2 * 3, "数１：場面4＋正解2");
  ok(by.mathI.days["2026-12-10"] === 3 && by.mathI.days["2026-12-16"] === 3, "数１：めあて達成日と記録帳の日");
  ok(D.studiedToday && D.thisWeek === 3, "今週（月曜はじまり）は14・15・16日の3日");
  ok(D.stats.grit === D.active.length && D.active.length === 5, "根気＝勉強した日の合計（10・13・14・15・16日）");
}
// ---- 2. 記録が何もない・壊れている ----
{
  const D = R.collect(() => null, TODAY);
  ok(D.apps.every(a => !a.has) && D.exp === 0 && !D.studiedToday, "記録なし");
  const bad = { "sansu.v4": "x", "hokagoEigo.state": [1, 2], "math-a-stamps": 5, "mathI.seen": { 0: "abc" }, "studyHub.log": { days: 3 } };
  const D2 = R.collect(getter(bad), TODAY);
  ok(D2.exp === 0, "壊れた記録でも止まらない");
}
// ---- 3. レベル ----
ok(R.levelOf(0).lv === 1 && R.levelOf(30).lv === 2 && R.levelOf(1349).lv === 9 && R.levelOf(1350).lv === 10, "レベルの境目");
ok(R.titleOf(1) === "放課後の見習い" && R.titleOf(12) === "学年の挑戦者", "称号");

// ---- 4. 記録帳（study-log.js） ----
function fakeLS(init = {}) { const m = new Map(Object.entries(init)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; }
{
  const ls = fakeLS(), ctx = { localStorage: ls, window: {} }; ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(HUB, "study-log.js"), "utf8"), ctx);
  ctx.StudyLog.add("mathA", "open", "count"); ctx.StudyLog.add("mathA", "open", "count"); ctx.StudyLog.add("mathA", "stamp", "count");
  ctx.StudyLog.meta("mathA", { lessons: 39 });
  const o = JSON.parse(ls.getItem("studyHub.log")), d = Object.values(o.days)[0].mathA;
  ok(d.n === 2 && d.k.open === 1 && d.k.stamp === 1 && o.meta.mathA.lessons === 39, "同じ日・同じ講は1回だけ数える");
  const broken = { localStorage: { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } } }; broken.window = broken;
  vm.runInNewContext(fs.readFileSync(path.join(HUB, "study-log.js"), "utf8"), broken);
  broken.StudyLog.add("mathA", "open", "x"); ok(true, "保存できない環境でも止まらない");
}

// ---- 5. 画面（DOM の代わりに最小の部品で動かす） ----
function el(id) {
  return { id, textContent: "", innerHTML: "", hidden: id === "dev", src: "", alt: "", style: { setProperty() { }, width: "" }, attrs: {},
    classList: { add() { }, remove() { } }, listeners: {}, addEventListener(t, f) { this.listeners[t] = f; }, setAttribute(k, v) { this.attrs[k] = v; }, focus() { } };
}
function runHub(store, search = "") {
  const els = {}, ls = fakeLS(Object.fromEntries(Object.entries(store).map(([k, v]) => [k, JSON.stringify(v)])));
  const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Promise, setTimeout: () => 0,
    localStorage: ls, location: { search }, fetch: () => Promise.resolve({ ok: false }), Audio: function () { this.play = () => Promise.resolve(); this.pause = () => { }; },
    document: { getElementById: id => els[id] || (els[id] = el(id)), addEventListener() { }, hidden: false } };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ["readers.js", "lines.js", "hub.js"]) vm.runInContext(fs.readFileSync(path.join(HUB, f), "utf8"), ctx, { filename: f });
  return { els, ls };
}
{
  const { els, ls } = runHub(sample());
  ok(+els.lv.textContent >= 1 && els.title.textContent, "レベルと称号が出る");
  ok(/計算力/.test(els.stats.innerHTML) && /根気/.test(els.stats.innerHTML), "能力値6つ");
  ok(/放課後さんすう/.test(els.apps.innerHTML) && /思い出し/.test(els.apps.innerHTML), "アプリと復習の出番");
  ok(els.cline.textContent.length > 0, "キャラクターが話す");
  ok(/ようこそ/.test(els.cline.textContent), "はじめては、あいさつの掛け合い");
  els.chara.listeners.click(); ok(els.cname.textContent === "ソラ", "押すと次の人が話す");
  els.devbtn.onclick(); ok(!els.dev.hidden && /直近14日/.test(els.devbody.innerHTML) && /12\/16/.test(els.devbody.innerHTML), "開発者モードで取り組みのようす");
  const hs = JSON.parse(ls.getItem("studyHub.state")); ok(hs.visits === 1 && hs.seenLv >= 1, "ハブの記録");
  for (const k of Object.keys(sample())) ok(ls.getItem(k) === JSON.stringify(sample()[k]), "各アプリの記録は変えない：" + k);
}
{
  const { els } = runHub({}, "?dev=1");
  ok(!els.dev.hidden && /まだ/.test(els.devbody.innerHTML), "記録なしでも開発者モードが開く");
}
// レベルが上がったら、お祝いの場面
{
  const s = sample(); s["studyHub.state"] = { v: 1, visits: 3, seenLv: 1, best: { exp: 0, mastered: 0, stats: {} }, sound: true };
  const { els } = runHub(s); ok(/レベル|おめでとう/.test(els.cline.textContent), "レベルアップの台詞");
}
// 下がって見えない（前の最高値を使う）
{
  const s = sample(); s["studyHub.state"] = { v: 1, visits: 3, seenLv: 50, best: { exp: 99999, mastered: 0, stats: { calc: 500 } }, sound: true };
  const { els } = runHub(s); ok(/>500</.test(els.stats.innerHTML), "能力値は最高値のまま");
}

// ---- 6. 数A・数１の書き足しが壊していないか（文法の確認と、つなぎ目の有無） ----
for (const f of ["math-a/math-a.html", "math-i/index.html"]) {
  const s = fs.readFileSync(path.join(ROOT, f), "utf8");
  const scripts = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach((code, i) => new vm.Script(code, { filename: f + "#" + i }));
  ok(s.includes('<script src="../study-hub/study-log.js"></script>'), f + "：記録帳を読み込む");
  ok((s.match(/window\.StudyLog/g) || []).length >= 2, f + "：StudyLog が無くても動くように確かめている");
}
// 能力値の名前と台詞の条件
const ctxL = {}; vm.runInNewContext(fs.readFileSync(path.join(HUB, "lines.js"), "utf8"), ctxL);
const KNOWN = new Set(["first", "levelUp", "noRecord", "studiedToday", "away", "due", "time", "week"]);
for (const sc of ctxL.HUB_SCENES) {
  for (const k of Object.keys(sc.when || {})) ok(KNOWN.has(k), sc.id + "：条件 " + k);
  for (const t of sc.turns) ok(ctxL.HUB_CAST[t.who] && ctxL.HUB_CAST[t.who].faces[t.face], sc.id + "：" + t.who + "/" + t.face);
}
console.log("ok " + pass);
