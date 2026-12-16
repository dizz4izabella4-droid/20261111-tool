// 放課後さんすう「今日の学習」：苦手な子を見捨てない学び方の仕組み
// 考え方（data/specialist-research.json より）
//  - 完成例題 → 途中の穴埋め → 自力 → 単元名なしでまぜる → 日をあけて確かめる
//  - ヒントは「注目点 → 図や表 → 最初の一手 → 解説」の4段。使っても減点しない
//  - 誤答は種類で見分け、基礎が抜けていたら1段下で足場を固める
//  - 合格は4条件（ヒントなしで解ける・まぜても方法を選べる・一手の理由を選べる・日をあけても解ける）
//  ※ 日程・合格条件・1回の量は、このアプリの運用ルール（研究で決まった最適値ではない）
// 記録は sansu.sp だけ（★・段位・小判の計算にはさわらない）
(function () {
  "use strict";
  if (!window.SP_SKILLS) return;
  const { SK, LADDER, CH } = SP_SKILLS;
  const $ = id => document.getElementById(id);
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === "class") e.className = attrs[k];
      else if (k.slice(0, 2) === "on") e[k] = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach(x => x != null && x !== false && e.append(x));
    return e;
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
  const near = (x, y) => Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(y));
  const fmt = v => typeof v === "number" ? String(Math.round(v * 1e6) / 1e6).replace(/^-/, "−") : String(v);
  const RMO = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  const day = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };
  const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const parse = v => (typeof dParse === "function" ? dParse(String(v)) : Number(v));

  /* ---------- 記録 ---------- */
  const KEY = "sansu.sp";
  const blank = () => ({ v: 1, grade: null, start: null, diag: null, sk: {}, log: [], paper: false, ch: {}, days: {} });
  let ST = blank();
  try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && o.v === 1) ST = Object.assign(blank(), o) } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)) } catch (e) { } };
  if (typeof SANSU_KEYS !== "undefined" && !SANSU_KEYS.includes(KEY)) SANSU_KEYS.push(KEY);
  if ($("rs")) $("rs").addEventListener("click", () => { if (typeof RC !== "undefined" && RC === 0) { ST = blank(); RUN = null; try { localStorage.removeItem(KEY) } catch (e) { } } });
  const rec = id => ST.sk[id] || (ST.sk[id] = { ex: 0, fill: 0, self: 0, mix: 0, why: 0, prov: null, pass: null, due: null, iv: 0, miss: {}, n: 0, ok: 0 });
  const IVS = [1, 3, 7, 14, 30];
  const status = id => { const r = ST.sk[id]; if (!r) return "new"; if (r.pass) return "pass"; if (r.prov) return "prov"; if (r.ex || r.n) return "learn"; return "new" };
  const curSkill = () => LADDER.find(id => !rec(id).prov) || null;
  const gate = id => { const r = rec(id); return [
    ["例題を読んだ", !!r.ex], ["穴埋め", r.fill >= 1], ["ヒントなしで3問", r.self >= 3], ["一手の理由", !!r.why],
    ["まぜても方法を選べた（2回）", r.mix >= 2], ["日をあけても解けた", !!r.pass]] };
  function logDay(ok) { const d = day(); const x = ST.days[d] || (ST.days[d] = { n: 0, ok: 0 }); x.n++; if (ok) x.ok++ }

  /* ---------- 音・声・動き ---------- */
  const sndOn = () => { try { return typeof SND === "undefined" || !!SND } catch (e) { return true } };
  const t = (f, t0, d, ty, v) => { if (sndOn() && typeof tone === "function") try { tone(f, t0, d, ty, v) } catch (e) { } };
  const S_ = {
    tick: () => t(880, 0, .05, "triangle", .04),
    ok: n => { const sc = [523, 587, 659, 784, 880, 988, 1047, 1175], f = sc[Math.min(n, sc.length - 1)]; t(f, 0, .12, "sine", .1); t(f * 1.5, .08, .2, "sine", .08) },
    soft: () => { t(392, 0, .16, "sine", .06); t(349, .1, .22, "sine", .05) },
    step: () => t(660, 0, .07, "triangle", .05),
    up: () => [523, 659, 784, 1047].forEach((f, i) => t(f, i * .09, .26, "triangle", .09)),
    fan: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => t(f, i * .1, .3, "triangle", .1)); t(1568, .55, .55, "sine", .08) }
  };
  // 声：sp-voice.js（あれば）に入っている台本キーだけ鳴らす。ファイルがなければ何もしない
  let VO = null;
  function voice(key) {
    const V = window.SP_VOICE; if (!sndOn() || !V || !V.files || !V.files[key]) return;
    try { if (VO) VO.pause(); VO = new Audio(V.base + V.files[key]); VO.play().catch(() => { }) } catch (e) { }
  }
  // 問題・ヒントの読み上げ（端末の日本語音声。文字を読むのが苦手な子のために）
  function yomi(t) {
    return String(t).replace(/（[^）]*）/g, "")
      .replace(/([\dx□]+)\/(\d+)/g, (m, a, b) => b + "ぶんの" + a)
      .replace(/\(−(\d+(?:\.\d+)?)\)/g, "マイナス$1").replace(/\(\+(\d+(?:\.\d+)?)\)/g, "プラス$1")
      .replace(/ − /g, " ひく ").replace(/ \+ /g, " たす ").replace(/−/g, "マイナス")
      .replace(/×/g, "かける").replace(/÷/g, "わる").replace(/²/g, "の2乗").replace(/³/g, "の3乗")
      .replace(/ = \?/g, " は？").replace(/=/g, "は").replace(/□/g, "しかく").replace(/x/g, "エックス").replace(/%/g, "パーセント").replace(/[#]/g, "なに");
  }
  function speak(t) {
    if (!sndOn() || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(yomi(t)); u.lang = "ja-JP"; u.rate = .95; speechSynthesis.speak(u) } catch (e) { }
  }
  const sayBtn = t => h("button", { type: "button", class: "spsay", title: "読み上げ", "aria-label": "読み上げ", onclick: () => speak(t) }, "🔊");
  const cheer = often => { if (window.SansuChara) SansuChara.correct({ often }) };
  const show = k => { if (window.SansuChara) SansuChara.show(k) };
  const confetti = (n, el) => { if (typeof fx === "function") try { fx(n, el) } catch (e) { } };
  const shake = el => { if (RMO || !el) return; el.classList.remove("spshake"); void el.offsetWidth; el.classList.add("spshake") };

  /* ---------- 図（動く） ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e };
  function makeVis(v) {
    if (!v || v.type === "none") return null;
    const box = h("div", { class: "spvis" });
    let frame = () => { };
    if (v.type === "line") {
      const W = 560, H = 120, min = v.min, max = v.max, X = x => 20 + (x - min) * (W - 40) / (max - min);
      const s = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "spline", role: "img", "aria-label": "数直線" });
      s.append(sv("line", { x1: 10, y1: 80, x2: W - 10, y2: 80, class: "ax" }));
      const step = (max - min) > 30 ? 5 : 1;
      for (let x = Math.ceil(min); x <= max; x++) {
        const big = x % (step === 5 ? 10 : 5) === 0 || x === 0;
        if (x % step && !big) continue;
        s.append(sv("line", { x1: X(x), y1: big ? 72 : 76, x2: X(x), y2: big ? 88 : 84, class: "tk" + (x === 0 && v.zero ? " zero" : "") }));
        if (big || step === 1 && (max - min) <= 20) { const tx = sv("text", { x: X(x), y: 106, class: "lb" }); tx.textContent = String(x).replace("-", "−"); s.append(tx) }
      }
      const pts = [v.start]; v.hops.forEach(d => pts.push(pts[pts.length - 1] + d));
      const arcs = v.hops.map((d, i) => { const a = X(pts[i]), b = X(pts[i + 1]), mid = (a + b) / 2, hgt = Math.min(55, 18 + Math.abs(b - a) / 3);
        const p = sv("path", { d: `M${a} 78 Q${mid} ${78 - hgt * 2} ${b} 78`, class: "arc" }); const lab = sv("text", { x: mid, y: 78 - hgt - 6, class: "al" }); lab.textContent = (d > 0 ? "+" : "−") + Math.abs(d);
        const g = sv("g", { class: "hop" }); g.append(p, lab); return g });
      arcs.forEach(g => s.append(g));
      const dot = sv("circle", { cx: X(v.start), cy: 80, r: 9, class: "dot" }); s.append(dot);
      const dl = sv("text", { x: X(v.start), y: 62, class: "dl" }); s.append(dl);
      box.append(s);
      frame = k => { arcs.forEach((g, i) => g.classList.toggle("on", i < k)); const x = pts[Math.min(k, pts.length - 1)]; dot.setAttribute("cx", X(x)); dl.setAttribute("x", X(x)); dl.textContent = String(x).replace("-", "−"); dl.classList.toggle("hide", k > 0 && k < pts.length - 1 && false) };
      frame(0);
    } else if (v.type === "blocks") {
      const g = h("div", { class: "spblocks", style: `grid-template-columns:repeat(${v.cols},1fr)` });
      const cells = []; for (let r = 0; r < v.rows; r++) for (let c = 0; c < v.cols; c++) { const d = h("i", { "data-r": r }); cells.push(d); g.append(d) }
      box.append(g, v.note ? h("div", { class: "spnote" }, v.note) : null);
      frame = k => { const show = k >= 1 ? v.rows : 1; cells.forEach(d => d.classList.toggle("on", +d.dataset.r < (k >= 2 ? v.rows : Math.ceil(v.rows / 2)))) };
      frame(0); setTimeout(() => cells.forEach((d, i) => setTimeout(() => d.classList.add("in"), RMO ? 0 : i * 18)), 30);
    } else if (v.type === "split") {
      box.append(h("div", { class: "spsplit" }, h("div", { class: "pt big" }, h("b", {}, v.t + " × " + v.b), h("span", { class: "r1" }, "= " + v.t * v.b)), h("div", { class: "plus" }, "+"), h("div", { class: "pt" }, h("b", {}, v.o + " × " + v.b), h("span", { class: "r2" }, "= " + v.o * v.b))));
      frame = k => { box.querySelector(".r1").classList.toggle("on", k >= 1); box.querySelector(".r2").classList.toggle("on", k >= 2) }; frame(0);
    } else if (v.type === "frac") {
      const wrap = h("div", { class: "spfrac" });
      const rows = v.bars.map(([n, d], i) => { const r = h("div", { class: "fr" }, h("span", { class: "fl" }, n + "/" + d)); const bar = h("div", { class: "fb" }); for (let j = 0; j < d; j++) bar.append(h("i", { class: j < n ? "f" + (i % 2) : "" })); r.append(bar); wrap.append(r); return r });
      box.append(wrap);
      frame = k => rows.forEach((r, i) => r.classList.toggle("dim", v.bars.length > 2 && (k === 0 ? i >= 2 : false)));
      frame(0);
    } else if (v.type === "bar") {
      const w = h("div", { class: "spbar" }, h("div", { class: "bb" }, h("i", { style: "width:0%" })), h("div", { class: "bl" }, h("span", {}, "0"), h("span", {}, v.base + "円 = 100%")));
      box.append(w); frame = k => { w.querySelector("i").style.width = (k >= 1 ? v.p : 0) + "%"; w.querySelector("i").textContent = k >= 1 ? v.p + "%" : "" }; frame(0);
    } else if (v.type === "balance") {
      const s = sv("svg", { viewBox: "0 0 360 170", class: "spbal", role: "img", "aria-label": "てんびん" });
      s.append(sv("polygon", { points: "180,150 160,168 200,168", class: "stand" }), sv("line", { x1: 180, y1: 150, x2: 180, y2: 62, class: "post" }));
      const beam = sv("g", { class: "beam" });
      beam.append(sv("line", { x1: 50, y1: 60, x2: 310, y2: 60, class: "bm" }), sv("line", { x1: 70, y1: 60, x2: 70, y2: 95, class: "str" }), sv("line", { x1: 290, y1: 60, x2: 290, y2: 95, class: "str" }),
        sv("rect", { x: 10, y: 95, width: 120, height: 40, rx: 8, class: "pan" }), sv("rect", { x: 230, y: 95, width: 120, height: 40, rx: 8, class: "pan" }));
      const L = sv("text", { x: 70, y: 121, class: "pl" }), Rt = sv("text", { x: 290, y: 121, class: "pl" }); beam.append(L, Rt); s.append(beam);
      box.append(s, h("div", { class: "spnote" }, "両側に同じことをすると、つり合ったまま"));
      frame = k => { const f = v.frames[Math.min(k, v.frames.length - 1)]; L.textContent = f[0]; Rt.textContent = f[1]; if (k && !RMO) { beam.classList.remove("wob"); void beam.getBBox(); beam.classList.add("wob") } }; frame(0);
    } else return null;
    return { el: box, frame };
  }

  /* ---------- 画面の土台 ---------- */
  const root = h("section", { class: "view", id: "vStudy" });
  document.querySelector("main").append(root);
  let RUN = null; // 進行中の学習
  let TAB = "today";

  function header(title, sub) { return h("div", { class: "sphead" }, h("div", { class: "vtitle" }, title), sub ? h("p", { class: "vlead" }, sub) : null) }
  function tabs() {
    const T = [["today", "📘 今日の学習"], ["map", "🗺 できるようになったこと"], ["chal", "🚀 チャレンジ"], ["why", "❓ なぜこの順番？"]];
    return h("div", { class: "sptabs" }, T.map(([k, n]) => h("button", { type: "button", class: "sptab" + (TAB === k ? " on" : ""), onclick: () => { TAB = k; render() } }, n)));
  }
  function open() { render() }
  function render() {
    root.innerHTML = "";
    if (RUN) { drawItem(); return }
    if (!ST.start && ST.start !== 0) { drawWelcome(); return }
    root.append(header("📘 今日の学習", "苦手でも大丈夫。1日15分くらい、アプリが順番に出します。"), tabs());
    if (TAB === "today") drawToday(); else if (TAB === "map") drawMap(); else if (TAB === "chal") drawChal(); else drawWhy();
  }

  /* ---------- はじめて：やさしい診断 ---------- */
  function drawWelcome() {
    root.append(header("📘 今日の学習へようこそ", "まず、どこから始めるとちょうどいいかを、やさしい問題で見つけます。点数は出ません。わからない問題は「わからない」を押してOK。"));
    const G = [["小学3・4年くらい", "e_add"], ["小学5・6年くらい", "e_mul"], ["中学1年", "e_frac"], ["中学2・3年", "c_pm_add"]];
    root.append(h("div", { class: "card spcard" }, h("b", { class: "spq2" }, "いま何年生？（だいたいでOK）"),
      h("div", { class: "spgrid" }, G.map(([n, s]) => h("button", { type: "button", class: "s spbig", onclick: () => startDiag(n, s) }, n))),
      h("p", { class: "knote" }, "※ 学年はスタート地点の目安だけ。むずかしければ自動で前の段にもどります。")));
    voice("welcome");
  }
  let DG = null;
  function startDiag(grade, sid) { ST.grade = grade; DG = { i: LADDER.indexOf(sid), ups: 0, asked: 0, okSet: new Set(), ngSet: new Set() }; diagQ() }
  function diagQ() {
    const id = LADDER[DG.i], p = SK[id].gen();
    root.innerHTML = "";
    root.append(header("🔎 スタート地点さがし", `${DG.asked + 1} 問目（全部で8問まで）。わからなければ「わからない」でだいじょうぶ。`));
    const card = h("div", { class: "card spcard" });
    root.append(card);
    solveBox(card, p, { label: SK[id].name, hintMax: 0, allowSkip: true, single: true }, r => { DG.asked++; (r.ok ? DG.okSet : DG.ngSet).add(id); diagNext(r.ok) });
  }
  function diagNext(ok) {
    const id = LADDER[DG.i];
    let done = false;
    if (ok) { DG.ups++; if (DG.i + 1 >= LADDER.length || DG.ups >= 3 || DG.ngSet.has(LADDER[DG.i + 1])) { DG.start = DG.ngSet.has(LADDER[DG.i + 1]) ? DG.i + 1 : Math.min(DG.i + 1, LADDER.length - 1); done = true } else DG.i++ }
    else {
      const pre = SK[id].pre[0];
      if (!pre || DG.okSet.has(pre)) { DG.start = DG.i; done = true }
      else DG.i = LADDER.indexOf(pre);
    }
    if (DG.asked >= 8 && !done) { DG.start = ok ? Math.min(DG.i, LADDER.length - 1) : DG.i; done = true }
    if (!done) return diagQ();
    // スタートより下の段は「できる」とみなして復習の予定に入れる（日をあけて確かめる）
    ST.start = DG.start;
    LADDER.forEach((id, i) => { const r = rec(id); if ((i < DG.start || DG.okSet.has(id)) && !r.prov) { r.prov = day(); r.ex = 1; r.why = 1; r.fill = Math.max(r.fill, 1); r.self = Math.max(r.self, 3); r.due = day(1 + (i % 3)); r.iv = 1; r.diag = 1 } });
    ST.diag = { date: day(), grade: ST.grade, start: LADDER[DG.start], ok: [...DG.okSet], ng: [...DG.ngSet] };
    save();
    root.innerHTML = "";
    const before = LADDER.slice(0, DG.start).map(i => SK[i].name);
    root.append(header("🎉 スタート地点が見つかったよ", ""), h("div", { class: "card spcard sprise" },
      h("p", { class: "spbigtxt" }, "「" + SK[LADDER[DG.start]].name + "」から始めよう！"),
      before.length ? h("p", {}, "ここまではできていたよ：" + before.slice(-3).join("・") + (before.length > 3 ? " ほか" : "")) : h("p", {}, "いちばん下の段から、ひとつずつ積み上げていこう。"),
      stairMini(), h("button", { type: "button", class: "p spgo", onclick: () => { TAB = "today"; startSession() } }, "▶ 今日の学習をはじめる"),
      h("button", { type: "button", class: "s", onclick: () => render() }, "あとで")));
    S_.up(); show("mio"); voice("start_found");
  }

  /* ---------- 今日の学習：トップ ---------- */
  function drawToday() {
    const cur = curSkill(), due = LADDER.filter(id => rec(id).prov && rec(id).due && rec(id).due <= day());
    const td = ST.days[day()];
    const card = h("div", { class: "card spcard sptop" },
      h("div", { class: "spnow" }, h("small", {}, "いまの段"), h("b", {}, cur ? SK[cur].name : "全部の段を通過！"), cur ? h("span", { class: "spstage" }, SK[cur].stage === "小" ? "小学校の復習" : "中1") : null),
      h("div", { class: "spplan" },
        h("div", {}, h("b", {}, "① 思い出し"), h("span", {}, due.length ? due.length + "段ぶんの復習" : "前に学んだ問題を少し")),
        h("div", {}, h("b", {}, "② 今日の一歩"), h("span", {}, cur ? (rec(cur).ex ? "穴埋め → 自分で" : "例題 → 穴埋め → 自分で") : "チャレンジへ")),
        h("div", {}, h("b", {}, "③ まぜて確かめる"), h("span", {}, "単元名なしで2問")),
        h("div", {}, h("b", {}, "④ ふりかえり"), h("span", {}, "迷ったところを1つ"))),
      h("button", { type: "button", class: "p spgo", onclick: () => startSession() }, td ? "▶ もう1回やる（約15分）" : "▶ 今日の学習をはじめる（約15分）"),
      td ? h("p", { class: "knote" }, `今日は ${td.n} 問 ・ 正解 ${td.ok} 問`) : null,
      h("label", { class: "sppaper" }, (() => { const c = h("input", { type: "checkbox" }); c.checked = !!ST.paper; c.onchange = () => { ST.paper = c.checked; save(); if (c.checked) voice("paper_on") }; return c })(), " 📝 紙とペンモード（途中式を紙に書いて、答えだけ入れる）"),
      h("label", { class: "sppaper" }, (() => { const c = h("input", { type: "checkbox" }); c.checked = !!ST.read; c.onchange = () => { ST.read = c.checked; save(); if (c.checked) speak("例題の手順を読み上げます") }; return c })(), " 🔊 例題の手順を読み上げる（問題・ヒントは 🔊 ボタンでいつでも）"));
    root.append(card);
    if (cur) root.append(h("div", { class: "card spcard" }, h("div", { class: "meta" }, h("span", {}, "「" + SK[cur].name + "」の合格まで")), gateList(cur)));
    root.append(h("div", { class: "spfoot" }, h("button", { type: "button", class: "s", onclick: () => { if (confirm("スタート地点さがしをやり直しますか？（今までの記録は残ります）")) { ST.start = null; save(); render() } } }, "🔎 スタート地点をさがし直す")));
  }
  function gateList(id) { return h("ul", { class: "spgate" }, gate(id).map(([n, ok]) => h("li", { class: ok ? "ok" : "" }, (ok ? "✅ " : "⬜ ") + n))) }
  function stairMini() {
    const box = h("div", { class: "spstair" });
    LADDER.forEach((id, i) => { const st = status(id); box.append(h("i", { class: "st " + st, style: `height:${14 + i * 4}px`, title: SK[id].name }, "")) });
    return box;
  }

  /* ---------- 学習セッションを組む ---------- */
  function startSession(focus) {
    const items = [], cur = focus || curSkill();
    // ① 思い出し：期限が来た段 → なければ前に学んだ段から1問
    const due = shuffle(LADDER.filter(id => rec(id).prov && rec(id).due && rec(id).due <= day() && id !== cur)).slice(0, 2);
    const learned = LADDER.filter(id => rec(id).prov && id !== cur);
    if (!focus) { due.forEach(id => items.push({ k: "review", sk: id })); if (!due.length && learned.length) items.push({ k: "review", sk: pick(learned), soft: true }) }
    // ② 今日の一歩
    if (cur) {
      const r = rec(cur);
      if (!r.ex) items.push({ k: "ex", sk: cur });
      if (!r.why) items.push({ k: "why", sk: cur });
      items.push({ k: "fill", sk: cur }); if (r.fill < 1) items.push({ k: "fill", sk: cur });
      for (let i = 0; i < 3; i++) items.push({ k: "self", sk: cur });
    }
    // ③ まぜて（単元名なし）
    const pool = LADDER.filter(id => rec(id).prov || (id === cur && rec(id).ex));
    if (!focus && pool.length >= 2) for (let i = 0; i < (cur ? 2 : 3); i++) items.push({ k: "mix", sk: pick(pool), pool });
    if (!cur && !focus) for (let i = 0; i < 2; i++) items.push({ k: "review", sk: pick(learned.length ? learned : LADDER) });
    items.push({ k: "reflect" });
    RUN = { items, i: 0, combo: 0, n: 0, ok: 0, extra: 0, wrongRow: 0, preErr: {}, scaf: {}, cur, newProv: [], newPass: [], focus: !!focus };
    root.innerHTML = ""; S_.step(); voice(ST.paper ? "paper_ready" : "session_start");
    drawItem();
  }

  const LABEL = { review: "① 思い出し", ex: "② 今日の一歩：例題", why: "② 今日の一歩：一手の理由", fill: "② 今日の一歩：穴埋め", self: "② 今日の一歩：自分で", mix: "③ まぜて確かめる", reflect: "④ ふりかえり", scaf: "🧱 足場を固めよう", msg: "" };
  function progress() {
    const bar = h("div", { class: "spprog" });
    RUN.items.forEach((it, i) => bar.append(h("i", { class: (i < RUN.i ? "done" : i === RUN.i ? "now" : "") + " k-" + it.k })));
    return h("div", { class: "sprunhead" }, h("div", { class: "spstep" }, LABEL[RUN.items[RUN.i].k] || ""), bar,
      RUN.combo >= 2 ? h("div", { class: "spcombo" }, "🔥 " + RUN.combo + "れんぞく") : null,
      h("button", { type: "button", class: "s spquit", onclick: () => { if (confirm("今日の学習をここで終わりますか？（ここまでの記録は残ります）")) { RUN = null; render() } } }, "おわる"));
  }
  function nextItem() { RUN.i++; if (RUN.i >= RUN.items.length) { finish(); return } S_.step(); drawItem() }
  function drawItem() {
    root.innerHTML = "";
    const it = RUN.items[RUN.i];
    window.__spIt = it;
    root.append(progress());
    const card = h("div", { class: "card spcard spin" }); root.append(card);
    if (it.k === "ex" || (it.k === "scaf" && it.ex)) return drawExample(card, it);
    if (it.k === "why") return drawWhyQ(card, it);
    if (it.k === "fill") return drawFill(card, it);
    if (it.k === "reflect") return drawReflect(card);
    if (it.k === "msg") return drawMsg(card, it);
    return drawSolve(card, it);
  }

  /* ---------- 例題（手順を1つずつ） ---------- */
  function drawExample(card, it) {
    const p = SK[it.sk].gen(), vis = makeVis(p.vis);
    card.append(h("div", { class: "spskill" }, (it.k === "scaf" ? "1段下：" : "") + SK[it.sk].name), h("p", { class: "knote" }, "まずは読むだけ。「つぎへ」で1行ずつ出てくるよ。"),
      h("div", { class: "spq" }, p.q, sayBtn(p.q)), vis ? vis.el : null);
    const ol = h("ol", { class: "spsteps" }); card.append(ol);
    let k = 0;
    const btn = h("button", { type: "button", class: "p spgo" }, "つぎへ ▶");
    const go = () => {
      if (k < p.steps.length) {
        const s = p.steps[k]; ol.append(h("li", { class: "spin" }, stepText(s)));
        if (ST.read) speak(s.t.replace(/#/g, fmt(s.b ?? "")));
        if (vis) vis.frame(s.vs != null ? s.vs : k + 1); S_.tick(); k++;
        if (k === p.steps.length) { ol.append(h("li", { class: "spans spin" }, "答え：" + (p.s || fmt(p.a)))); btn.textContent = "わかった！ ▶" }
      } else { rec(it.sk).ex = 1; save(); nextItem() }
    };
    btn.onclick = go; card.append(btn); btn.focus();
  }
  const stepText = (s, blankEl) => { const parts = String(s.t).split("#"); if (parts.length === 1) return s.t; const sp = h("span", {}); parts.forEach((x, i) => { sp.append(x); if (i < parts.length - 1) sp.append(blankEl || h("b", { class: "spv" }, fmt(s.b))) }); return sp };

  /* ---------- 一手の理由 ---------- */
  function drawWhyQ(card, it) {
    const w = SK[it.sk].why, order = shuffle(w.c.map((c, i) => i));
    card.append(h("div", { class: "spskill" }, SK[it.sk].name), h("div", { class: "spq2" }, "🤔 " + w.q, sayBtn(w.q)));
    const fb = h("div", { class: "spfb" });
    let miss = 0;
    const box = h("div", { class: "spchoices" }, order.map(i => { const b = h("button", { type: "button", class: "s spch" }, w.c[i]); b.onclick = () => {
      if (i === w.a) { box.querySelectorAll("button").forEach(x => x.disabled = true); b.classList.add("ok"); S_.ok(1); rec(it.sk).why = 1; save(); fb.textContent = "そのとおり！理由が言えると、ちがう問題でも使えるよ。"; fb.className = "spfb ok"; setTimeout(nextItem, 900); cheer(true) }
      else { miss++; b.classList.add("ng"); b.disabled = true; S_.soft(); shake(b); fb.className = "spfb ng"; fb.textContent = miss >= 2 ? "正しいのは「" + w.c[w.a] + "」。もう一度、例題の手順を思い出してみよう。" : "ちがうよ。もう一度えらんでみよう。" } }; return b }));
    card.append(box, fb);
  }

  /* ---------- 穴埋め ---------- */
  function drawFill(card, it) {
    let p; for (let g = 0; g < 20; g++) { p = SK[it.sk].gen(); if (p.steps.some(s => s.b !== undefined)) break }
    const cand = p.steps.map((s, i) => s.b !== undefined ? i : -1).filter(i => i >= 0), bi = cand.length > 1 ? pick(cand.slice(0, -1).concat(cand)) : cand[0];
    const vis = makeVis(p.vis);
    card.append(h("div", { class: "spskill" }, SK[it.sk].name), h("p", { class: "knote" }, "□ に入る数を入れよう。"), h("div", { class: "spq" }, p.q), vis ? vis.el : null);
    const inp = h("input", { class: "spin1", type: "text", inputmode: "text", autocomplete: "off", "aria-label": "□ に入る数" });
    const ol = h("ol", { class: "spsteps" });
    p.steps.forEach((s, i) => { if (i > bi) return; ol.append(h("li", {}, i === bi ? stepText(s, inp) : stepText(s))) });
    if (vis) vis.frame(Math.max(0, (p.steps[bi].vs != null ? p.steps[bi].vs : bi + 1) - 1)); // 穴の答えはまだ見せない
    window.__sp = { p, blank: p.steps[bi].b };
    const fb = h("div", { class: "spfb" }), btn = h("button", { type: "button", class: "p" }, "答える");
    let tries = 0;
    const check = () => {
      const x = parse(inp.value); if (!Number.isFinite(x)) { fb.className = "spfb"; fb.textContent = "数を入れてね（分数は 3/4 の形）"; return }
      if (near(x, p.steps[bi].b)) {
        inp.classList.add("ok"); inp.disabled = true; RUN.combo++; S_.ok(RUN.combo); rec(it.sk).fill++; RUN.n++; RUN.ok++; logDay(true); save(); cheer(true);
        p.steps.slice(bi + 1).forEach(s => ol.append(h("li", { class: "spin" }, stepText(s))));
        if (vis) vis.frame(99);
        fb.className = "spfb ok"; fb.textContent = pick(["正解！", "ばっちり！", "いいね！"]) + " のこりの手順も見ておこう。"; btn.textContent = "つぎへ ▶"; btn.onclick = nextItem; btn.focus();
      } else {
        tries++; RUN.combo = 0; S_.soft(); shake(inp);
        if (tries >= 2) { inp.value = fmt(p.steps[bi].b); inp.disabled = true; fb.className = "spfb ng"; fb.textContent = "答えは " + fmt(p.steps[bi].b) + "。前の行から、どう計算するとこの数になるか見てみよう。"; RUN.n++; logDay(false); btn.textContent = "つぎへ ▶"; btn.onclick = nextItem }
        else { fb.className = "spfb ng"; fb.textContent = "おしい！1つ前の行を見直そう。" }
      }
    };
    btn.onclick = check; enter(inp, () => btn.click());
    card.append(ol, h("div", { class: "row" }, btn), fb); setTimeout(() => inp.focus(), 50);
  }

  /* ---------- 自分で・思い出し・まぜて・足場 ---------- */
  function drawSolve(card, it) {
    const p = SK[it.sk].gen();
    const go = (r) => afterSolve(it, r);
    if (it.k === "mix") {
      // 単元名を伏せて、先に方法を選ぶ
      const opts = shuffle([it.sk, ...shuffle(it.pool.filter(x => x !== it.sk && SK[x].method !== SK[it.sk].method)).slice(0, 2)]);
      card.append(h("div", { class: "spskill" }, "単元名なし"), h("div", { class: "spq" }, p.q), h("div", { class: "spq2" }, "🧭 この問題、どの考え方を使う？"));
      const fb = h("div", { class: "spfb" });
      const box = h("div", { class: "spchoices" }, opts.map(id => { const b = h("button", { type: "button", class: "s spch" }, SK[id].method); b.onclick = () => {
        const ok = id === it.sk; box.querySelectorAll("button").forEach(x => x.disabled = true); b.classList.add(ok ? "ok" : "ng");
        if (ok) S_.ok(1); else { S_.soft(); box.querySelectorAll("button")[opts.indexOf(it.sk)].classList.add("ok") }
        fb.className = "spfb " + (ok ? "ok" : "ng"); fb.textContent = ok ? "そう！その考え方で解いてみよう。" : "この問題は「" + SK[it.sk].method + "」。見分けるポイントを覚えておこう。";
        setTimeout(() => { card.innerHTML = ""; card.append(h("div", { class: "spskill" }, "単元名なし")); solveBox(card, p, { methodOk: ok }, go) }, ok ? 700 : 1600) }; return b }));
      card.append(box, fb); return;
    }
    const lab = it.k === "review" ? "思い出し" : it.k === "scaf" ? "1段下：" + SK[it.sk].name : SK[it.sk].name;
    card.append(h("div", { class: "spskill" }, lab));
    solveBox(card, p, { hintMax: 4 }, go);
  }

  // 問題を解く箱：入力・4段ヒント・わからない・誤答の見分け・紙とペンモード
  function solveBox(card, p, o, done) {
    const paper = ST.paper && !o.single;
    window.__sp = { p, blank: null }; // 確認用（テストが答えを読む）
    const vis = makeVis(p.vis);
    const q = h("div", { class: "spq" }, p.q, sayBtn(p.q));
    card.append(q);
    if (paper) card.append(h("p", { class: "sppapern" }, "📝 紙に問題を写して、途中式を書いてから、答えだけ入れよう。"));
    const visBox = h("div", { class: "spvisbox" }); card.append(visBox);
    let inp, mc = null;
    if (p.mc) { mc = h("div", { class: "spchoices" }); card.append(mc) }
    else { inp = h("input", { class: "spin1 big", type: "text", inputmode: "text", autocomplete: "off", placeholder: "答え（分数は 3/4）", "aria-label": "答え" }) }
    const btnA = h("button", { type: "button", class: "p" }, "答える"), btnH = h("button", { type: "button", class: "s" }, "💡 ヒント"), btnU = h("button", { type: "button", class: "s" }, "わからない");
    const hintBox = h("div", { class: "sphints" }), fb = h("div", { class: "spfb" });
    if (inp) card.append(h("div", { class: "row spans1" }, inp, btnA));
    card.append(h("div", { class: "row" }, o.hintMax === 0 ? null : btnH, btnU), hintBox, fb);
    const HL = ["👀 注目点", "🖼 図や表", "👣 最初の一手", "📖 解説"];
    let hl = 0, tries = 0, over = false;
    btnH.onclick = () => {
      if (hl >= 4) return; const i = hl++;
      hintBox.append(h("div", { class: "sphint spin" }, h("b", {}, HL[i]), " ", p.hints[i], sayBtn(p.hints[i])));
      if (i === 1 && vis && !visBox.firstChild) { visBox.append(vis.el); vis.frame(0) } // 図そのものがヒント（一手めはまだ見せない）
      btnH.textContent = hl >= 4 ? "💡 ヒント（全部見た）" : `💡 ヒント（${hl}/4）`; S_.tick(); voice("hint" + (i + 1));
    };
    const finish = (r) => {
      over = true; if (inp) inp.disabled = true; btnA.disabled = btnH.disabled = btnU.disabled = true;
      const next = () => done(r);
      // 解き方を見せる（間違えた・わからない・紙とペンモード）
      if (!r.ok || paper) {
        const ol = h("ol", { class: "spsteps" }); card.append(h("div", { class: "spwalk" }, h("b", {}, r.ok ? "📝 自分の途中式とくらべよう" : "🧭 いっしょに見てみよう"), ol));
        if (vis && !visBox.firstChild) { visBox.append(vis.el) }
        p.steps.forEach((s, i) => setTimeout(() => { ol.append(h("li", { class: "spin" }, stepText(s))); if (vis) vis.frame(s.vs != null ? s.vs : i + 1); S_.tick() }, RMO ? 0 : 350 * i));
        if (p.s || p.mc) ol.append(h("li", { class: "spans" }, "答え：" + (p.s || fmt(p.a))));
      }
      if (paper && !o.single) {
        const ask = h("div", { class: "spchoices sm" }, h("div", { class: "knote" }, "紙の途中式は、どうだった？"),
          [["ぜんぶ同じ", null], ["途中からちがった", "execution"], ["最初からちがった", "representation"]].map(([n, ty]) => h("button", { type: "button", class: "s spch", onclick: () => { if (ty && !r.type) r.type = ty; if (ty) r.paperDiff = ty; next() } }, n)));
        setTimeout(() => card.append(ask), RMO ? 0 : 350 * p.steps.length);
      } else {
        const b = h("button", { type: "button", class: "p spgo" }, "つぎへ ▶"); b.onclick = next;
        setTimeout(() => { card.append(b); b.focus() }, r.ok ? 500 : (RMO ? 0 : 350 * p.steps.length + 200));
      }
    };
    const judge = x => {
      if (over) return;
      if (near(x, p.a)) {
        const clean = hl === 0 && tries === 0;
        if (RUN) { RUN.combo++; RUN.wrongRow = 0 }
        S_.ok(RUN ? RUN.combo : 1); confetti(clean ? 18 : 8, fb); cheer(true);
        if (inp) inp.classList.add("ok");
        fb.className = "spfb ok"; fb.textContent = (clean ? pick(["正解！ヒントなし、すごい！", "ばっちり！", "正解！自分の力で解けたね！"]) : pick(["正解！ヒントを使って解けたね。", "正解！次はヒント1つ少なくいけるかな？"])) + (p.s && !p.mc ? "（" + p.s + "）" : "");
        finish({ ok: true, clean, hints: hl, tries, methodOk: o.methodOk });
      } else {
        tries++; if (RUN) RUN.combo = 0; S_.soft(); shake(inp || mc);
        const tr = (p.traps || []).find(t => Number.isFinite(t.v) && near(t.v, x) && !near(t.v, p.a));
        if (tries >= 2) { fb.className = "spfb ng"; fb.textContent = (tr ? tr.msg + " " : "") + "答えは " + (p.s || fmt(p.a)) + "。"; finish({ ok: false, type: tr ? tr.type : "execution", pre: tr && tr.pre, hints: hl, tries }) }
        else { fb.className = "spfb ng"; fb.textContent = (tr ? tr.msg : pick(["おしい！もう一度考えてみよう。", "もう少し！ヒントを使ってもいいよ。"])); if (inp) { inp.select() } }
      }
    };
    btnA.onclick = () => { if (!inp) return; const x = parse(inp.value); if (!Number.isFinite(x)) { fb.className = "spfb"; fb.textContent = "数を入れてね（分数は 3/4、マイナスは −3 の形）"; return } judge(x) };
    if (mc) p.mc.forEach((c, i) => { const b = h("button", { type: "button", class: "s spch" }, c); b.onclick = () => { if (over) return; if (i === p.a) { b.classList.add("ok"); judge(p.a) } else { b.classList.add("ng"); b.disabled = true; judge(NaN) } }; mc.append(b) });
    btnU.onclick = () => { if (over) return; fb.className = "spfb"; fb.textContent = "だいじょうぶ。いっしょに見ていこう。"; S_.soft(); finish({ ok: false, type: "unknown", hints: hl, tries, skip: true }) };
    if (o.allowSkip) btnU.textContent = "わからない";
    if (inp) { enter(inp, () => btnA.click()); setTimeout(() => inp.focus(), 50) }
  }

  // 解いたあとの記録と、足場・合格の判定
  function afterSolve(it, r) {
    const id = it.sk, R = rec(id);
    R.n++; if (r.ok) R.ok++; logDay(r.ok); RUN.n++; if (r.ok) RUN.ok++;
    if (!r.ok) { const ty = r.type || "execution"; R.miss[ty] = (R.miss[ty] || 0) + 1; RUN.wrongRow++ }
    if (it.k === "self" && r.ok && r.clean) R.self++;
    if (it.k === "mix" && r.ok && r.methodOk && r.hints === 0) R.mix++;
    if (it.k === "review" || it.k === "mix") {
      if (r.ok && r.hints <= 1) { const k = IVS.indexOf(R.iv); R.iv = IVS[Math.min(IVS.length - 1, k + 1)] || 1; R.due = day(R.iv);
        if (R.prov && !R.pass && daysBetween(R.prov, day()) >= 6 && R.mix >= 2 && r.clean) { R.pass = day(); RUN.newPass.push(id) } }
      else if (R.prov) { R.iv = 1; R.due = day(1) }
      // 診断で「できる」とみなした段を復習でまちがえたら、もう一度その段から学ぶ（見捨てない）
      if (!r.ok && R.diag && !R.pass) { R.prov = null; R.diag = 0; R.ex = 0; R.fill = 0; R.self = 0; R.due = null }
    }
    // 足場：基礎の抜け（prerequisite）が2回、または同じ段で2回続けてまちがえた → 1段下へ
    let scafTo = null;
    if (!r.ok && (it.k === "self" || it.k === "review")) {
      if (r.type === "prerequisite") { RUN.preErr[id] = (RUN.preErr[id] || 0) + 1; if (RUN.preErr[id] >= 2) scafTo = r.pre || SK[id].pre[0] }
      if (RUN.wrongRow >= 2) scafTo = scafTo || SK[id].pre[0];
      if (it.k === "self" && RUN.extra < 2) { RUN.items.splice(RUN.i + 1, 0, { k: "self", sk: id }); RUN.extra++ }
    }
    // ヒントを使って解けたら「次はヒントなしで」の1問を足す（1回の学習で2問まで）
    if (it.k === "self" && r.ok && !r.clean && RUN.extra < 2 && R.self < 3) { RUN.items.splice(RUN.i + 1, 0, { k: "self", sk: id }); RUN.extra++ }
    if (scafTo && !RUN.scaf[scafTo]) {
      RUN.scaf[scafTo] = 1; RUN.wrongRow = 0;
      RUN.items.splice(RUN.i + 1, 0, { k: "msg", kind: "scaf", sk: scafTo, back: id }, { k: "scaf", sk: scafTo, ex: true }, { k: "scaf", sk: scafTo }, { k: "scaf", sk: scafTo });
    }
    // 仮合格（例題・穴埋め・ヒントなし3問・理由）
    if (!R.prov && R.ex && R.fill >= 1 && R.self >= 3 && R.why) {
      R.prov = day(); R.iv = 1; R.due = day(1); RUN.newProv.push(id);
      // 同じ段の残りの「自分で」は飛ばして、お祝い
      RUN.items = RUN.items.filter((x, j) => j <= RUN.i || !(x.k === "self" && x.sk === id));
      RUN.items.splice(RUN.i + 1, 0, { k: "msg", kind: "prov", sk: id });
    }
    save(); nextItem();
  }

  function drawMsg(card, it) {
    if (it.kind === "scaf") {
      card.classList.add("spcalm");
      card.append(h("div", { class: "spbigtxt" }, "🧱 1段下で、足場を固めよう"), h("p", {}, "「" + SK[it.back].name + "」は、「" + SK[it.sk].name + "」がしっかりしているとグッと楽になるよ。少しだけ下の段を練習してから、もどってこよう。"),
        h("p", { class: "knote" }, "もどるのは、まちがいではなく作戦です。"));
      voice("scaf"); show("brown");
    } else if (it.kind === "prov") {
      card.classList.add("sprise");
      card.append(h("div", { class: "spbigtxt" }, "⭐ 「" + SK[it.sk].name + "」仮合格！"), h("p", {}, "次の段がひらいたよ。あとは「まぜても方法を選べる」と「日をあけても解ける」で本当の合格。明日の思い出しに出てくるよ。"), stairMini());
      S_.fan(); confetti(48, card); show("mio"); voice("prov");
    }
    const b = h("button", { type: "button", class: "p spgo" }, "つぎへ ▶"); b.onclick = nextItem; card.append(b); b.focus();
  }

  /* ---------- ふりかえり ---------- */
  function drawReflect(card) {
    card.append(h("div", { class: "spq2" }, "📝 今日いちばん迷ったのは？"), h("p", { class: "knote" }, "迷ったところは、次の日の「思い出し」で出てくるよ。"));
    const C = [["問題を読むところ", "interpretation"], ["式を立てるところ", "representation"], ["どの方法を使うか", "strategy_choice"], ["計算のとちゅう", "execution"], ["理由がわからない", "justification"], ["迷わなかった", null]];
    card.append(h("div", { class: "spchoices" }, C.map(([n, ty]) => h("button", { type: "button", class: "s spch", onclick: () => {
      if (ty && RUN.cur) { const R = rec(RUN.cur); R.miss[ty] = (R.miss[ty] || 0) + 1; if (R.prov) { R.due = day(1); R.iv = 1 } }
      ST.log.push({ d: day(), n: RUN.n, ok: RUN.ok, cur: RUN.cur, hard: ty }); ST.log = ST.log.slice(-200); save(); nextItem() } }, n))));
  }

  function finish() {
    const r = RUN; RUN = null; root.innerHTML = "";
    const cur = curSkill();
    const card = h("div", { class: "card spcard sprise" },
      h("div", { class: "spbigtxt" }, "🎉 今日の学習おわり！"),
      h("div", { class: "spstats" }, h("div", {}, h("b", {}, r.n), h("small", {}, "問ちょうせん")), h("div", {}, h("b", {}, r.ok), h("small", {}, "問正解")), h("div", {}, h("b", {}, Object.keys(ST.days).length), h("small", {}, "日目"))),
      r.newPass.length ? h("p", { class: "sppass" }, "🏅 合格：" + r.newPass.map(i => SK[i].name).join("・")) : null,
      r.newProv.length ? h("p", {}, "⭐ 仮合格：" + r.newProv.map(i => SK[i].name).join("・")) : null,
      stairMini(),
      cur ? h("p", {}, "次は「" + SK[cur].name + "」。") : h("p", {}, "全部の段を通過！チャレンジにも挑戦してみよう。"),
      h("div", { class: "row" }, h("button", { type: "button", class: "p", onclick: () => { TAB = "today"; render() } }, "もどる"), h("button", { type: "button", class: "s", onclick: () => { TAB = "map"; render() } }, "🗺 できるようになったこと")));
    root.append(card); S_.fan(); confetti(60, card); show(r.newPass.length ? "brown" : "mio"); voice("finish");
  }

  /* ---------- できるようになったことマップ ---------- */
  function drawMap() {
    const card = h("div", { class: "card spcard" }, h("p", { class: "knote" }, "下から上へのぼる階段。押すと、その段だけ練習できるよ。⭐ 仮合格 → 🏅 合格（まぜても選べる・日をあけても解ける）"));
    const list = h("div", { class: "spmap" });
    [...LADDER].reverse().forEach(id => {
      const st = status(id), r = rec(id), g = gate(id).filter(x => x[1]).length;
      const icon = { pass: "🏅", prov: "⭐", learn: "📘", new: "・" }[st];
      list.append(h("button", { type: "button", class: "spmrow " + st, onclick: () => { if (confirm("「" + SK[id].name + "」だけを練習しますか？")) startSession(id) } },
        h("span", { class: "mi" }, icon), h("span", { class: "mt" }, h("b", {}, SK[id].name), h("small", {}, (SK[id].stage === "小" ? "小学校 ・ " : "中1 ・ ") + SK[id].method)),
        h("span", { class: "mg" }, h("i", { style: `width:${g / 6 * 100}%` })), h("span", { class: "mn" }, r.n ? r.ok + "/" + r.n : "")));
    });
    card.append(list); root.append(card);
  }

  /* ---------- チャレンジ（応用は少しだけ） ---------- */
  function drawChal() {
    const open = rec("c_eq1").prov;
    const card = h("div", { class: "card spcard" }, h("p", {}, "初めて見る形の問題に、注目点 → 解く → 確かめる の順でいどむコーナー。"));
    if (!open) { card.append(h("p", { class: "splock" }, "🔒 「方程式の解き方（基本）」で仮合格するとひらくよ。基礎ができてからのほうが、ずっと楽しい。")); root.append(card); return }
    Object.entries(CH).forEach(([k, c]) => { const r = ST.ch[k] || { n: 0, ok: 0 };
      card.append(h("button", { type: "button", class: "spmrow", onclick: () => playChal(k) }, h("span", { class: "mi" }, "🚀"), h("span", { class: "mt" }, h("b", {}, c.name), h("small", {}, r.n ? r.ok + "/" + r.n + " 正解" : "まだ")), h("span", { class: "mn" }, "▶"))) });
    root.append(card);
  }
  function playChal(k) {
    const p = CH[k].gen(); root.innerHTML = "";
    root.append(header("🚀 " + CH[k].name, "① 注目点を選ぶ → ② 解く → ③ どう確かめるか選ぶ"));
    const card = h("div", { class: "card spcard" }); root.append(card);
    const mcq = (o, after) => { const fb = h("div", { class: "spfb" }); const box = h("div", { class: "spchoices" }, shuffle(o.c.map((c, i) => i)).map(i => { const b = h("button", { type: "button", class: "s spch" }, o.c[i]); b.onclick = () => {
      box.querySelectorAll("button").forEach(x => x.disabled = true); const ok = i === o.a; b.classList.add(ok ? "ok" : "ng"); if (!ok) [...box.children][[...box.children].findIndex(x => x.textContent === o.c[o.a])].classList.add("ok");
      ok ? S_.ok(1) : S_.soft(); fb.className = "spfb " + (ok ? "ok" : "ng"); fb.textContent = ok ? "いい注目！" : "ここに注目すると解きやすいよ：「" + o.c[o.a] + "」"; setTimeout(() => after(ok), ok ? 700 : 1600) }; return b }));
      return [box, fb] };
    card.append(h("div", { class: "spq" }, p.q), h("div", { class: "spq2" }, "① " + p.look.q), ...mcq(p.look, () => {
      card.innerHTML = ""; card.append(h("div", { class: "spq2" }, "② 解いてみよう"));
      solveBox(card, p, { hintMax: 4 }, r => {
        const R = ST.ch[k] || (ST.ch[k] = { n: 0, ok: 0 }); R.n++; if (r.ok) R.ok++; save();
        card.innerHTML = ""; card.append(h("div", { class: "spq2" }, "③ " + p.check.q), ...mcq(p.check, () => { card.append(h("div", { class: "row" }, h("button", { type: "button", class: "p", onclick: () => playChal(k) }, "もう1問"), h("button", { type: "button", class: "s", onclick: () => { TAB = "chal"; render() } }, "もどる"))) }));
      });
    }));
  }

  /* ---------- なぜこの順番？（研究でわかっていること と このアプリのきまり を分ける） ---------- */
  function drawWhy() {
    const M = [
      ["完成例題 → 穴埋め → 自分で", "途中式つきの例題を読んでから解く方法は、数学の研究55件をまとめた分析（2023年）で、平均して効果があると報告されています。", "このアプリでは、例題 → 穴埋め → 自分で の順にしています（この順番そのものは教材の設計案）。", "https://doi.org/10.1007/s10648-023-09745-1"],
      ["日をあけて確かめる", "同じことを日を分けて練習すると、一度にまとめて練習するより覚えていやすいことが、数学の研究をまとめた分析（2025年）で報告されています。", "翌日・3日後・7日後・14日後・30日後 に出すのは、このアプリの運用ルールです（最適な日数を示したものではありません）。", "https://www.aidanhorner.org/papers/Murrayetal_EdPsychReview_2025.pdf"],
      ["単元名なしでまぜる", "解き方がちがう問題をまぜて、最初に方法を選ばせる練習は、中学1年生を対象にした大きな実験で、テストの成績が高くなったと報告されています。", "「まぜて確かめる」では、先に考え方を選んでから解きます。", "https://ies.ed.gov/ncee/WWC/Study/88770"],
      ["一手の理由・解き方をくらべる", "同じ問題の解き方をくらべる練習で、方程式の解き方の柔軟さが伸びたという実験があります。", "「この一手は何のため？」を選ぶ問題を、各段に入れています。", "https://doi.org/10.1037/0022-0663.99.3.561"],
      ["図・表と、ふりかえり", "問題解決で図や表を使うこと、解いたあとに点検・ふりかえりをすることは、小中学生向けの実践ガイドで強くすすめられています。", "ヒントの2段目は「図や表」。最後に「迷ったところ」を1つ選びます。", "https://ies.ed.gov/ncee/wwc/practiceguide/16"],
      ["思い出す練習", "解説を閉じて思い出す練習は、数学では効果がはっきりしない（研究数が少ない）とされています。", "このアプリでは「思い出し」を、覚えているかを確かめる目的で使います。", "https://www.aidanhorner.org/papers/Murrayetal_EdPsychReview_2025.pdf"]];
    const card = h("div", { class: "card spcard" }, h("p", {}, "このアプリの学び方は、研究でわかっていることをもとに作っています。ただし「日数」や「合格の条件」などは、このアプリで決めた運用ルールです。2つを分けて書いています。"));
    M.forEach(([t, res, rule, url]) => card.append(h("div", { class: "spwhy" }, h("b", {}, t), h("p", {}, h("span", { class: "tag r" }, "研究"), " " + res), h("p", {}, h("span", { class: "tag a" }, "このアプリ"), " " + rule), h("a", { href: url, target: "_blank", rel: "noopener" }, "出典を見る"))));
    card.append(h("div", { class: "spwhy" }, h("b", {}, "合格の4条件（このアプリのきまり）"), h("p", {}, "① ヒントなしで解ける ② まぜても方法を選べる ③ 一手の理由を選べる ④ 1週間ほどあとにも解ける。①と③（と例題・穴埋め）で「仮合格」になり、次の段がひらきます。")));
    root.append(card);
  }

  /* ---------- Enter キー：この画面では元の学習モードに送らない ---------- */
  const ENTER = new WeakMap();
  function enter(inp, fn) { ENTER.set(inp, fn) }
  document.addEventListener("keydown", e => {
    if (document.body.dataset.view !== "study" || e.key !== "Enter") return;
    e.stopPropagation(); e.preventDefault();
    const fn = ENTER.get(e.target); if (fn) fn(); else if (e.target.tagName === "BUTTON") e.target.click();
  }, true);

  /* ---------- ホームの入口 ---------- */
  const hero = h("button", { type: "button", id: "spHero", class: "sphero", onclick: () => window.SansuShell && SansuShell.go("study") },
    h("span", { class: "hi" }, "📘"), h("span", {}, h("b", {}, "今日の学習をはじめる"), h("small", { id: "spHeroSub" }, "苦手でも大丈夫。アプリが順番に出すよ（約15分）")), h("span", { class: "go" }, "▶"));
  const kk = $("keiko"); if (kk) kk.parentNode.insertBefore(hero, kk);
  function heroSub() { const s = $("spHeroSub"); if (!s) return; const c = curSkill(); s.textContent = ST.start == null ? "まずはスタート地点さがし（8問まで・点数なし）" : c ? "いまの段：" + SK[c].name : "全部の段を通過！チャレンジへ" }
  heroSub(); setInterval(heroSub, 3000);

  window.SansuSP = { open, render, state: () => ST, start: startSession, _skills: SK };
})();
