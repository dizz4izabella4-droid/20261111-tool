/* 自作部分のみ：無許可の情報取得・抽出・分析・再現・再利用・改変・公開等は許諾しません。例外・正規制作AIの許諾範囲はRIGHTS参照。 Original portions only: unauthorized information acquisition, extraction, analysis, reproduction, reuse, modification or publication is not permitted where authorization is required. Ordinary play, existing permissions, third-party licenses, legal/GitHub rights and authorized production agents are unaffected. RIGHTS: https://github.com/dizz4izabella4-droid/20261111-tool/blob/main/RIGHTS.md */
// さんすう：画面の骨組み（PC前提の左メニュー＋画面の切りかえ）2026-12-14 再編成
// 既存の処理（setMode・稽古・ドリル・道具）はそのまま使い、並べ方と入口だけをここで決める。
// 記録・★・ごほうびの計算にはさわらない。新しく保存するのは「授業のあとに」の記録（sansu.after）だけ。
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === "class") e.className = attrs[k];
      else if (k.slice(0, 2) === "on") e[k] = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach(x => x != null && e.append(x));
    return e;
  };
  const main = document.querySelector("main");
  const MODE_VIEW = m => m === "K" ? "home" : m === "E" ? "practice" : "learn";

  /* ---------- 左メニュー ---------- */
  const VIEWS = [
    ["home", "🏠", "ホーム", "段位・今日のノルマ・稽古"],
    ["study", "📘", "今日の学習", "苦手でも大丈夫・約15分"],
    ["after", "🎬", "授業のあとに", "見た動画の回からドリルへ"],
    ["practice", "🎯", "えらんで練習", "技能マップから1つ選ぶ"],
    ["learn", "📖", "じっくり学ぶ", "ミニ授業・チェック・ドリル"],
    ["tools", "🧰", "道具", "計算メモ・プリント・くらし"],
    ["rec", "📊", "記録", "1週間・カレンダー・設定"]
  ];
  const navBtns = {};
  const stat = h("div", { class: "nstat", id: "navStat" });
  const nav = h("nav", { id: "nav", "aria-label": "メニュー" },
    h("div", { class: "brand" }, "放課後さんすう"),
    stat,
    h("div", { class: "nlist" }, VIEWS.map(([v, ic, name, sub]) => navBtns[v] = h("button", { type: "button", class: "nv", "data-v": v, onclick: () => go(v) },
      h("span", { class: "ni" }, ic), h("span", { class: "nt" }, h("b", {}, name), h("small", {}, sub))))),
    h("div", { class: "nfoot" }));
  document.body.prepend(nav);
  // 小学生／中学生の切りかえはメニューの下に（全画面に効く）
  const tiers = $("tiers"); if (tiers) nav.querySelector(".nfoot").append(h("div", { class: "nlab" }, "出題の範囲"), tiers);

  /* ---------- 追加の画面 ---------- */
  const vAfter = h("section", { class: "view", id: "vAfter" });
  const vTools = h("section", { class: "view", id: "vTools" });
  const vRec = h("section", { class: "view", id: "vRec" });
  main.append(vAfter, vTools, vRec);

  /* ---------- じっくり学ぶ の左欄 ---------- */
  const side = $("side");
  const jm = $("jmodes");
  if (side && jm) {
    side.prepend(h("div", { class: "vtitle" }, "📖 じっくり学ぶ"));
    const daily = h("button", { type: "button", class: "s", id: "shDaily", onclick: () => { setMode("D"); drawDaily() } }, "📅 今日の一問");
    const rv = $("rv"); const dayRow = rv && rv.parentNode;
    if (dayRow) { dayRow.classList.add("shrv"); dayRow.prepend(daily) }
    const lab = h("div", { class: "nlab" }, "単元（押すとその単元に切りかえ）");
    side.insertBefore(lab, $("mods"));
  }

  /* ---------- 道具 ---------- */
  // tools.js / life.js / report.js は「🔊 音」ボタンの横にボタンを足すので、それを拾ってこちらの入口から押す
  const sndRow = $("snd") ? $("snd").parentNode : null;
  const findBtn = re => sndRow ? [...sndRow.querySelectorAll("button")].find(b => re.test(b.textContent)) : null;
  const bPrint = findBtn(/プリント/), bLife = findBtn(/くらし/), bWeek = findBtn(/1週間/);
  const fabMemo = document.querySelector(".sxfab");
  const memo = document.querySelector(".sxmemo");
  const toolCard = (ic, name, sub, fn) => h("button", { type: "button", class: "tcard", onclick: fn }, h("span", { class: "ti" }, ic), h("b", {}, name), h("small", {}, sub));
  vTools.append(
    h("div", { class: "vtitle" }, "🧰 道具"),
    h("p", { class: "vlead" }, "ここで使ったものは、記録・★・ごほうびには入りません。"),
    h("div", { class: "tgrid" },
      toolCard("✏️", "計算メモ", "手書きで筆算・図をかく。横幅の広いPCでは、問題を解く画面の右側にいつも出ます", () => openMemo()),
      toolCard("🖨", "プリントを作る", "単元とレベルを選んで、紙に印刷できる問題を作る", () => bPrint && bPrint.click()),
      toolCard("🧮", "くらしの計算", "割引・消費税・割り勘・時間・単位の換算", () => bLife && bLife.click())));
  [bPrint, bLife].forEach(b => b && (b.style.display = "none"));

  /* ---------- 記録 ---------- */
  const hab = $("hab"), foot = $("foot");
  const recWeek = h("div", { class: "card" }, h("div", { class: "vsub" }, "📈 1週間のようす"),
    h("p", { class: "vlead" }, "直近7日の問題数・正答率・つまずいた所のまとめ。"),
    h("button", { type: "button", class: "p", onclick: () => bWeek && bWeek.click() }, "1週間のようすを開く"));
  if (bWeek) bWeek.style.display = "none";
  const setCard = h("div", { class: "card" }, h("div", { class: "vsub" }, "⚙️ 設定と記録の管理"));
  vRec.append(h("div", { class: "vtitle" }, "📊 記録"), recWeek);
  if (hab) { vRec.append(hab); hab.open = true }
  vRec.append(setCard);
  if (sndRow) setCard.append(sndRow);
  if (foot) setCard.append(foot);

  /* ---------- 計算メモ（PCでは問題画面の右に固定） ---------- */
  const dockWide = matchMedia("(min-width:1280px)");
  function dockWanted() {
    const v = document.body.dataset.view;
    return dockWide.matches && (v === "learn" || v === "after" || v === "study" || document.body.classList.contains("kplaying"));
  }
  let docked = false;
  function syncDock() {
    if (!memo) return;
    const want = dockWanted();
    if (want === docked) return;
    docked = want;
    document.body.classList.toggle("dock", want);
    if (want) { memo.classList.add("on") }
    else { memo.classList.remove("on"); if (fabMemo) fabMemo.style.display = "" }
    setTimeout(() => window.dispatchEvent(new Event("resize")), 30);
  }
  function openMemo() {
    if (docked) { memo.scrollIntoView && memo.querySelector("canvas").focus && memo.querySelector("canvas").focus(); return }
    if (fabMemo) fabMemo.click();
  }
  dockWide.addEventListener && dockWide.addEventListener("change", syncDock);
  new MutationObserver(syncDock).observe(document.body, { attributes: true, attributeFilter: ["class", "data-view"] });

  /* ---------- 画面の切りかえ ---------- */
  let lastLearn = "L";
  const origSetMode = window.setMode;
  let AF_STARTING = false;
  window.setMode = function (m) {
    if (!AF_STARTING) document.body.classList.remove("afrun");
    origSetMode(m);
    if ("LCAWD".includes(m)) lastLearn = m;
    setView(MODE_VIEW(m));
  };
  function setView(v) {
    document.body.dataset.view = v;
    for (const k in navBtns) { navBtns[k].classList.toggle("on", k === v); navBtns[k].setAttribute("aria-current", k === v ? "page" : "false") }
    refreshStat();
  }
  function go(v) {
    if (window.SansuChara) SansuChara.hide();
    document.body.classList.remove("afrun");
    if (v === "home") setMode("K");
    else if (v === "practice") setMode("E");
    else if (v === "learn") { if ("LCAWD".includes(MODE) && document.body.dataset.view === "learn") return; setMode(lastLearn) }
    else {
      // 走っている稽古・ドリルを止めてから別の画面へ
      if (document.body.classList.contains("kplaying") || document.body.classList.contains("learning-timed")) setMode("K");
      if (v === "after") renderAfter();
      if (v === "study" && window.SansuSP) SansuSP.open();
      if (v === "rec") { try { renderHab(); hab.open = true } catch (e) { } }
      setView(v);
    }
    scrollTo(0, 0);
  }
  window.SansuShell = { go };

  /* ---------- メニュー上の状態（段位・連続・小判） ---------- */
  function refreshStat() {
    try {
      const tot = starTotal(), rk = rankOf(tot), live = streakLive();
      stat.innerHTML = "";
      stat.append(h("b", {}, rk.name), h("span", {}, "★" + tot), h("span", {}, "🔥" + (live ? DY.days : 0) + "日"), h("span", {}, "🪙" + ((V4 && V4.coin) || 0)));
    } catch (e) { }
  }
  setInterval(refreshStat, 2000);

  /* ---------- 授業のあとに ---------- */
  const AKEY = "sansu.after";
  let AF = { done: {} };
  try { AF = JSON.parse(localStorage.getItem(AKEY) || '{"done":{}}'); if (!AF.done) AF.done = {} } catch (e) { AF = { done: {} } }
  const afSave = () => { try { localStorage.setItem(AKEY, JSON.stringify(AF)) } catch (e) { } };
  if (typeof SANSU_KEYS !== "undefined" && !SANSU_KEYS.includes(AKEY)) SANSU_KEYS.push(AKEY);
  if ($("rs")) $("rs").addEventListener("click", () => { if (typeof RC !== "undefined" && RC === 0) { AF = { done: {} }; try { localStorage.removeItem(AKEY) } catch (e) { } } });
  // 旧ID（最初に公開した6講）の記録を新しいIDへ移す。自己ベスト（sansu.drillBest の after: キー）も一緒に
  (function migrate() {
    const L = (window.AFTER_CLASS && AFTER_CLASS.legacy) || {};
    let moved = false;
    for (const [o, n] of Object.entries(L)) {
      if (AF.done[o]) { if (!AF.done[n]) AF.done[n] = AF.done[o]; delete AF.done[o]; moved = true }
      try {
        for (const k of Object.keys(DB)) if (k.endsWith("|after:" + o)) { const nk = k.slice(0, -o.length) + n; if (!DB[nk]) DB[nk] = DB[k]; delete DB[k]; localStorage.setItem("sansu.drillBest", JSON.stringify(DB)) }
      } catch (e) { }
    }
    if (moved) afSave();
  })();

  const dt = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };
  const lid = (c, l) => c.id + "#" + (l.id || l.no);
  const lab = l => l.label || ("第" + l.no + "講");
  const OWN = "単元に合わせた自作問題";
  const lessonKind = l => l.videoChecked ? "授業の内容に合わせた問題" : OWN;
  const lessonCount = l => l.problems && l.problems.length ? l.problems.length : (l.count || 10);
  const hasQ = l => !!((l.problems && l.problems.length) || (l.gen && window.AFTER_GEN && AFTER_GEN[l.gen]) || (l.drill && l.drill.length));
  const courses = () => (window.AFTER_CLASS && AFTER_CLASS.courses) || [];
  // 学年：選んだものを覚える。なければ記録の多い学年、なければ中1
  function curCourse() {
    const cs = courses(); if (!cs.length) return null;
    let c = cs.find(x => x.grade === AF.grade);
    if (!c) { let best = -1; cs.forEach(x => { const n = x.lessons.filter(l => AF.done[lid(x, l)]).length; if (n > best) { best = n; c = x } }); if (best <= 0) c = cs.find(x => x.grade === "中1") || cs[0] }
    return c;
  }
  // 次にやる回：最後に終えた回より後ろで、問題があってまだの回（なければ最初から探す）
  function nextLesson(c) {
    const ls = c.lessons; let last = -1;
    ls.forEach((l, i) => { if (AF.done[lid(c, l)]) last = i });
    for (let k = 1; k <= ls.length; k++) { const l = ls[(last + k) % ls.length]; if (hasQ(l) && !AF.done[lid(c, l)]) return l }
    return null;
  }
  const openMonths = {};
  function renderAfter() {
    const cs = courses();
    vAfter.innerHTML = "";
    vAfter.append(h("div", { class: "vtitle" }, "🎬 授業のあとに"),
      h("p", { class: "vlead" }, "東進の授業を見終わったら、その回を押してください。その単元の練習ドリルが始まります。"));
    if (!cs.length) {
      vAfter.append(h("div", { class: "card empty" }, h("b", {}, "まだ講座が入っていません")));
      return;
    }
    const c = curCourse();
    vAfter.append(h("div", { class: "atabs", role: "tablist" }, cs.map(x => h("button", { type: "button", role: "tab", class: "atab" + (x === c ? " on" : ""), "aria-selected": x === c ? "true" : "false", onclick: () => { AF.grade = x.grade; afSave(); renderAfter() } },
      h("b", {}, x.grade), h("small", {}, x.lessons.filter(hasQ).length + "/" + x.lessons.length)))));
    const ls = c.lessons, nx = nextLesson(c), nQ = ls.filter(hasQ).length, nDone = ls.filter(l => AF.done[lid(c, l)]).length;
    const onlyQ = !!AF.onlyQ;
    const card = h("div", { class: "card acourse" },
      h("div", { class: "meta" }, h("span", {}, c.course + " ・ 全" + ls.length + "回 ・ 問題あり " + nQ + "回"), h("span", {}, nDone + "回 済み")),
      h("p", { class: "anote" }, "問題は単元名に合わせて作った自作問題です（授業動画の説明や確認テストとは照合していません）。「問題準備中」の回はまだ問題がありません。単元名は東進の公開年間表。中1数学7・8月は受講画面（POS）と照合した名前です。"),
      h("label", { class: "aonly" }, (() => { const cb = h("input", { type: "checkbox" }); cb.checked = onlyQ; cb.onchange = () => { AF.onlyQ = cb.checked; afSave(); renderAfter() }; return cb })(), " 問題がある回だけ表示"));
    // 月ごと（並びは資料の授業順）
    const groups = [];
    ls.forEach(l => { let g = groups[groups.length - 1]; if (!g || g.m !== l.month) groups.push(g = { m: l.month, ls: [] }); g.ls.push(l) });
    groups.forEach(g => {
      const show = onlyQ ? g.ls.filter(hasQ) : g.ls; if (!show.length) return;
      const q = g.ls.filter(hasQ).length, d = g.ls.filter(l => AF.done[lid(c, l)]).length;
      const key = c.id + g.m, open = key in openMonths ? openMonths[key] : (g.ls.includes(nx) || (!nx && q > 0));
      const det = h("details", { class: "amon" }, h("summary", {}, h("b", {}, g.m), h("span", {}, g.ls.length + "回" + (q ? " ・ 問題あり " + q : " ・ 問題準備中") + (d ? " ・ 済み " + d : ""))));
      det.open = open; det.ontoggle = () => { openMonths[key] = det.open };
      show.forEach(l => {
        const dn = AF.done[lid(c, l)], ok = hasQ(l), isNext = l === nx;
        det.append(h("div", { class: "arow" + (dn ? " done" : "") + (isNext ? " next" : "") + (ok ? "" : " none") },
          h("span", { class: "ano" }, lab(l)),
          h("span", { class: "att" }, h("b", {}, l.title),
            h("small", {}, [ok ? lessonKind(l) : "問題準備中", l.status, l.pubTitle ? "公開表：" + l.pubTitle : ""].filter(Boolean).join(" ・ "))),
          h("span", { class: "ast" }, dn ? "✓ " + dn.d.slice(5).replace("-", "/") + " " + dn.ok + "/" + dn.n + "問" : isNext ? "次はここ" : ""),
          ok ? h("button", { type: "button", class: dn ? "s" : "p", onclick: () => startAfter(c, l) }, (dn ? "もう一度" : "ドリル") + "（" + lessonCount(l) + "問）")
            : h("button", { type: "button", class: "s", disabled: "", "aria-disabled": "true" }, "問題準備中")));
      });
      card.append(det);
    });
    vAfter.append(card);
  }

  let AF_RUN = null;
  function makeList(l) {
    const list = [], seen = new Set(), n = l.count || 10;
    if (l.problems && l.problems.length) l.problems.forEach(p => list.push({ ...p, L: p.L || 1 }));
    else if (l.gen && window.AFTER_GEN && AFTER_GEN[l.gen]) {
      // 同じ型が続かないように、1回目は1つの型を3問までにする（数字をのぞいた問題文の頭と終わりで型を見る。2026-12-21）
      const tk = q => { const s = String(q).replace(/[0-9]+(\.[0-9]+)?/g, "#").replace(/[−√]/g, ""); return s.slice(0, 12) + "|" + s.slice(-16) }, cnt = {};
      for (let pass = 0; pass < 2 && list.length < n; pass++)
        for (let g = 0; list.length < n && g < n * 40; g++) { const p = AFTER_GEN[l.gen](), k = tk(p.q); if (seen.has(p.q) || (pass === 0 && (cnt[k] || 0) >= 3)) continue; seen.add(p.q); cnt[k] = (cnt[k] || 0) + 1; list.push(p) }
    } else {
      const src = (l.drill || []).filter(x => typeof G[x.k] === "function");
      for (let g = 0; src.length && list.length < n && g < n * 30; g++) {
        const x = src[g % src.length], p = G[x.k](x.L);
        if (seen.has(p.q)) continue; seen.add(p.q); list.push({ ...p, k: x.k, L: x.L });
      }
    }
    return list;
  }
  function startAfter(c, l) {
    AF_STARTING = true;
    try { setMode("D") } finally { AF_STARTING = false }
    document.body.classList.add("afrun");
    setView("after");
    const list = makeList(l);
    if (!list.length) { alert("この回の問題を作れませんでした。"); return }
    AF_RUN = { id: lid(c, l), title: lab(l) + " " + l.title, c, l };
    if (typeof dStop === "function") dStop();
    DR = { list, i: 0, ok: 0, res: [], t0: Date.now(), timer: null, short: false };
    drawQ();
    DR.timer = setInterval(() => { const e = $("dT"); if (e) e.textContent = "⏱ " + fmt(Math.round((Date.now() - DR.t0) / 1000)) }, 1000);
  }
  window.SansuAfter = { start: (cid, id) => { const c = (window.AFTER_CLASS.courses || []).find(x => x.id === cid), l = c && c.lessons.find(x => x.id === id); if (c && l) startAfter(c, l) } };
  // ドリルを1問進めるたびに見出しを授業の回に、終わったら記録
  const origDrawQ = window.drawQ;
  window.drawQ = function () {
    origDrawQ(); if (!AF_RUN) return;
    const t = document.querySelector("#drill .meta span"); if (t) t.textContent = "🎬 " + AF_RUN.title;
    // 授業のあとに：ヒントを3段（注目点 → 最初の一手 → 解説）。使うとその問題は「ヒントあり」として記録
    const p = DR.list[DR.i], pass = $("dPass"), hb = $("dHint"); if (!pass || !hb || $("dHb")) return;
    const lines = String(p.e || "").split("【ポイント】")[0].split("\n").filter(l => /^[①-⑧]/.test(l));
    const H = [["👀 注目点", p.h], ["👣 最初の一手", lines[0] ? lines[0].replace(/^[①-⑧]\s*/, "") : p.h], ["📖 解説", String(p.e || "")]];
    let k = 0;
    const btn = h("button", { type: "button", class: "s", id: "dHb2" }, "💡 ヒント");
    btn.onclick = () => { if (k >= H.length) return; p.hu = true; hb.style.display = "block"; hb.textContent = H.slice(0, k + 1).map(x => x[0] + "　" + x[1]).join("\n"); k++; btn.textContent = k >= H.length ? "💡 ヒント（全部）" : "💡 ヒント（" + k + "/3）" };
    pass.parentNode.insertBefore(btn, pass);
  };
  const origDrillEnd = window.drillEnd;
  window.drillEnd = function () {
    const run = AF_RUN, r = DR ? { ok: DR.ok, n: DR.list.length } : null;
    AF_RUN = null;
    // 自己ベストは「授業のあとに」の回ごとに分けて残す（ふつうのドリルの記録とまざらないように）
    const keep = DCNT; if (run) DCNT = "after:" + run.id;
    try { origDrillEnd() } finally { DCNT = keep }
    if (run && r) {
      const prev = AF.done[run.id];
      AF.done[run.id] = { d: dt(), ok: r.ok, n: r.n, times: (prev ? prev.times || 1 : 0) + 1 };
      afSave();
      const t = document.querySelector("#drill .meta span"); if (t) t.textContent = "結果 ・ 🎬 " + run.title;
      const back = h("button", { type: "button", class: "s", style: "width:100%;margin-top:10px", onclick: () => go("after") }, "🎬 授業のあとに へもどる");
      $("drill").append(back);
      // 「もう一度」は同じ授業の回をもう一度。「設定にもどる」は授業のあとにへ
      [...$("drill").querySelectorAll("button")].forEach(b => {
        if (/もう一度/.test(b.textContent)) b.onclick = () => startAfter(run.c, run.l);
        if (b.id === "dBk") b.style.display = "none";
      });
    }
  };
  const origDrillSetup = window.drillSetup;
  window.drillSetup = function () {
    const wasRun = !!AF_RUN; AF_RUN = null; origDrillSetup();
    if (wasRun) go("after"); // 途中で「やめる」→ 授業のあとに の一覧へ
  };


  /* ---------- ホーム右側：つぎにやること（授業のあとに・今日の一問・復習） ---------- */
  function homeNext() {
    const side = document.querySelector("#keiko .kside"); if (!side) return;
    const box = h("div", { class: "hnext" }, h("div", { class: "meta" }, h("span", {}, "つぎにやること")));
    const btn = (ic, name, sub, fn, done) => h("button", { type: "button", class: "hbtn" + (done ? " done" : ""), onclick: fn }, h("span", { class: "hi" }, ic), h("span", {}, h("b", {}, name), h("small", {}, sub)));
    const data = window.AFTER_CLASS || { courses: [] };
    const cc = curCourse(), nl = cc && nextLesson(cc);
    if (nl) box.append(btn("🎬", "授業のあとに：" + cc.grade + " " + lab(nl) + " " + nl.title, OWN + " ・ ほかの回は「授業のあとに」から", () => startAfter(cc, nl)));
    else box.append(btn("🎬", "授業のあとに", (data.courses || []).length ? "問題のある回はすべて済み" : "講座の登録待ち", () => go("after")));
    let dn = false; try { dn = !!(HB.daily[dstr(0)] && HB.daily[dstr(0)].done) } catch (e) { }
    box.append(btn("📅", "今日の一問", dn ? "クリア済み" : "毎日1問、いろいろな単元から", () => { setMode("D"); drawDaily() }, dn));
    let n = 0; try { n = REV.length } catch (e) { }
    if (n) box.append(btn("↩️", "まちがえた問題を復習", n + "問", () => { setMode("L"); RM = true; next() }));
    side.append(box);
  }
  // ホームは別の処理からも描き直されるので、描き直されたら足し直す
  new MutationObserver(() => { const sd = document.querySelector("#keiko .kside"); if (sd && !sd.querySelector(".hnext")) homeNext() })
    .observe($("keiko"), { childList: true, subtree: true });

  /* ---------- はじめの表示 ---------- */
  setView(MODE_VIEW(typeof MODE === "string" ? MODE : "K"));
  syncDock();
  refreshStat();
  homeNext();
})();
