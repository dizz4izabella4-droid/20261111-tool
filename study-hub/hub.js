/* 自作部分のみ：無許可の情報取得・抽出・分析・再現・再利用・改変・公開等は許諾しません。例外・正規制作AIの許諾範囲はRIGHTS参照。 Original portions only: unauthorized information acquisition, extraction, analysis, reproduction, reuse, modification or publication is not permitted where authorization is required. Ordinary play, existing permissions, third-party licenses, legal/GitHub rights and authorized production agents are unaffected. RIGHTS: https://github.com/dizz4izabella4-droid/20261111-tool/blob/main/RIGHTS.md */
// 放課後ステータス：画面
// 記録は readers.js が各アプリの保存データを「読むだけ」で集計する。ハブ自身が書くのは "studyHub.state"
// （前回のレベル・いちばん高かった値・音の設定）だけ。ステータスは前回より下がって見えないよう、最高値を覚えておく。
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = window.HubRead, CAST = window.HUB_CAST, SCENES = window.HUB_SCENES;
  const PORTRAIT = n => "../hokago-eigo/assets/portraits/" + n + ".webp";
  const CLIP = n => "../hokago-eigo/audio/c/" + n + ".mp3";

  const APPS = {
    sansu: { name: "放課後さんすう", url: "../sansu/", icon: "🧮", color: "#d9822b" },
    eigo: { name: "放課後えいご", url: "../hokago-eigo/", icon: "🎧", color: "#e06d8a" },
    mathA: { name: "数A", url: "../math-a/math-a.html", icon: "📐", color: "#2f7d62" },
    mathI: { name: "数１", url: "../math-i/", icon: "📈", color: "#3d6fb3" }
  };
  const STATS = [
    { k: "calc", name: "計算力", icon: "🧮", from: "放課後さんすう", tip: "★と、今日の学習の合格・仮合格" },
    { k: "geo", name: "図形・確率", icon: "📐", from: "数A", tip: "スタンプと、全問正解の★" },
    { k: "func", name: "式と関数", icon: "📈", from: "数１", tip: "進んだ場面と、確認問題の正解" },
    { k: "listen", name: "英語・聞く", icon: "🎧", from: "放課後えいご", tip: "聞き終えた会話と、場面ドリルの★" },
    { k: "words", name: "英語・ことば", icon: "💬", from: "放課後えいご", tip: "覚えかけの表現・覚えた単語・1週間あけて解けた問題" },
    { k: "grit", name: "根気", icon: "🔥", from: "全部", tip: "勉強した日の合計（休んでも減らない）" }
  ];

  // ---- ハブ自身の記録 ----
  const SKEY = "studyHub.state";
  let HS = { v: 1, visits: 0, seenLv: 0, best: { exp: 0, mastered: 0, stats: {} }, sound: true };
  try { const o = JSON.parse(localStorage.getItem(SKEY) || "null"); if (o && o.v === 1) HS = Object.assign(HS, o, { best: Object.assign(HS.best, o.best || {}) }); } catch (e) { }
  const saveHS = () => { try { localStorage.setItem(SKEY, JSON.stringify(HS)); } catch (e) { } };
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };

  let episodesTotal = 0, D = null, prevLv = 0, firstVisit = false;

  function compute() {
    const today = R.ymd(new Date());
    D = R.collect(get, today, { episodesTotal });
    // 最高値を覚えて、下がって見えないようにする（各アプリ側で古い日の記録が消えても経験値は残る）
    HS.best.exp = Math.max(HS.best.exp || 0, D.exp);
    HS.best.mastered = Math.max(HS.best.mastered || 0, D.mastered);
    for (const s of STATS) HS.best.stats[s.k] = Math.max(HS.best.stats[s.k] || 0, D.stats[s.k] || 0);
    D.view = { exp: HS.best.exp, mastered: HS.best.mastered, stats: HS.best.stats };
    D.level = R.levelOf(D.view.exp);
  }

  // ---- 画面 ----
  function renderStatus() {
    const L = D.level, pct = Math.min(100, Math.round((D.view.exp - L.from) / Math.max(1, L.to - L.from) * 100));
    $("lv").textContent = L.lv;
    $("title").textContent = R.titleOf(L.lv);
    $("expbar").style.width = pct + "%";
    $("exptext").textContent = `経験値 ${D.view.exp}（次のレベルまで あと ${Math.max(0, L.to - D.view.exp)}）`;
    $("mastered").textContent = D.view.mastered;
    $("week").textContent = D.thisWeek;
    $("weekdots").innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = R.addDays(R.weekStart(D.today), i), on = (D.all[d] || 0) > 0, fut = d > D.today;
      return `<i class="${on ? "on" : ""}${fut ? " fut" : ""}${d === D.today ? " td" : ""}" title="${d}">${"月火水木金土日"[i]}</i>`;
    }).join("");
    $("stats").innerHTML = STATS.map(s => {
      const v = D.view.stats[s.k] || 0, st = R.stepOf(v), p = Math.round((v - st.lo) / Math.max(1, st.hi - st.lo) * 100);
      return `<div class="stat" title="${esc(s.tip)}"><div class="sh"><span class="si">${s.icon}</span><b>${esc(s.name)}</b><span class="sv">${v}</span></div>
        <div class="bar"><i style="width:${p}%"></i></div><small>${esc(s.from)}・次の目標 ${st.hi}</small></div>`;
    }).join("");
  }

  function renderApps() {
    const ordered = D.apps.slice().sort((a, b) => (b.due > 0) - (a.due > 0));
    $("apps").innerHTML = ordered.map(a => {
      const m = APPS[a.id], last = a.lastDay ? (a.lastDay === D.today ? "今日" : dayAgo(a.lastDay)) : "まだ";
      const todo = a.todo.length ? `<ul class="todo">${a.todo.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="calm">${a.has ? "復習の出番はまだです" : "まだ記録がありません"}</p>`;
      return `<a class="app${a.due ? " due" : ""}" href="${m.url}" style="--ac:${m.color}"><div class="ah"><span class="ai">${m.icon}</span><b>${esc(m.name)}</b><small>最後：${last}</small></div>${todo}<span class="go">ひらく →</span></a>`;
    }).join("");
  }
  const dayAgo = d => { const n = Math.round((new Date(D.today + "T12:00:00") - new Date(d + "T12:00:00")) / 864e5); return n === 1 ? "きのう" : n + "日前"; };

  // ---- キャラクター（掛け合い） ----
  let turns = [], ti = 0, audio = null;
  function timeOf() { const h = new Date().getHours(); return h >= 5 && h < 11 ? "morning" : h < 15 ? "day" : h < 21 ? "evening" : "night"; }
  function ctx() {
    const dueApp = D.apps.find(a => a.due > 0);
    const away = D.lastDay ? Math.round((new Date(D.today + "T12:00:00") - new Date(D.lastDay + "T12:00:00")) / 864e5) : 0;
    return {
      first: firstVisit, levelUp: prevLv > 0 && D.level.lv > prevLv, noRecord: !D.apps.some(a => a.has),
      studiedToday: D.studiedToday, away, due: !!dueApp, time: timeOf(), week: D.thisWeek,
      vars: { lv: D.level.lv, title: R.titleOf(D.level.lv), week: D.thisWeek, away, app: dueApp ? APPS[dueApp.id].name : "", todo: dueApp ? dueApp.todo[0] : "" }
    };
  }
  function match(w, c) {
    for (const [k, v] of Object.entries(w || {})) {
      if (k === "away" || k === "week") { if (!(c[k] >= v)) return false; }
      else if (c[k] !== v) return false;
    }
    return true;
  }
  function pickScene() {
    const c = ctx(), ok = SCENES.filter(s => match(s.when, c));
    if (!ok.length) return { turns: [{ who: "mio", face: "idle", ja: "今日もいっしょにがんばろう！" }], c };
    const top = Math.max(...ok.map(s => s.pri || 0)), best = ok.filter(s => (s.pri || 0) === top);
    return { turns: best[Math.floor(Math.random() * best.length)].turns, c };
  }
  const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? "");
  function showTurn(play) {
    const t = turns[ti], who = CAST[t.who] || CAST.mio;
    $("pic").src = PORTRAIT((who.faces && who.faces[t.face]) || Object.values(who.faces)[0]);
    $("pic").alt = who.name;
    $("chara").style.setProperty("--cc", who.color);
    $("cname").textContent = who.name;
    $("cline").textContent = fill(t.ja, ctx().vars);
    $("cen").textContent = t.en || "";
    $("cnext").textContent = ti < turns.length - 1 ? "▼ 押すと続き" : "";
    if (play && HS.sound && t.clip) { try { if (audio) audio.pause(); audio = new Audio(CLIP(t.clip)); audio.play().catch(() => { }); } catch (e) { } }
  }
  function startScene() { turns = pickScene().turns; ti = 0; showTurn(false); }
  function nextTurn() { if (ti < turns.length - 1) { ti++; showTurn(true); } else showTurn(true); }

  // ---- 取り組みのようす（開発者モード・保護者向け） ----
  function renderDev() {
    const days = [...Array(14)].map((_, i) => R.addDays(D.today, i - 13));
    const head = `<tr><th></th>${days.map(d => `<th class="${d === D.today ? "td" : ""}">${+d.slice(5, 7)}/${+d.slice(8)}<br><small>${"日月火水木金土"[new Date(d + "T12:00:00").getDay()]}</small></th>`).join("")}<th>14日計</th></tr>`;
    const unit = { sansu: "問", eigo: "回", mathA: "回", mathI: "回" };
    const rows = D.apps.map(a => {
      const v = days.map(d => a.days[d] || 0), t = v.reduce((x, y) => x + y, 0);
      return `<tr><th>${esc(APPS[a.id].name)}<small>（${unit[a.id]}）</small></th>${v.map((n, i) => `<td class="${n ? "on" : ""}${days[i] === D.today ? " td" : ""}">${n || ""}</td>`).join("")}<td class="sum">${t}</td></tr>`;
    }).join("");
    const act = days.map(d => (D.all[d] || 0) > 0 ? "●" : "・");
    const facts = D.apps.map(a => `<div class="fact" style="--ac:${APPS[a.id].color}"><h4>${APPS[a.id].icon} ${esc(APPS[a.id].name)}<small>最後に取り組んだ日：${a.lastDay || "—"}</small></h4><dl>${a.facts.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join("")}</dl></div>`).join("");
    $("devbody").innerHTML = `
      <div class="kpi"><div><b>${D.thisWeek}</b>日<small>今週やった日</small></div><div><b>${D.lastWeek}</b>日<small>先週やった日</small></div>
      <div><b>${D.active.length}</b>日<small>記録のある日の合計</small></div><div><b>${D.lastDay ? (D.lastDay === D.today ? "今日" : D.lastDay) : "—"}</b><small>最後に勉強した日</small></div></div>
      <h3>直近14日の取り組み</h3>
      <div class="tw"><table class="grid">${head}${rows}<tr class="act"><th>勉強した日</th>${act.map(x => `<td>${x}</td>`).join("")}<td></td></tr></table></div>
      <p class="note">さんすうは解いた問題の数、えいごは会話を聞いた・ヒント・確かめなどの回数（授業のあとには、その日に最後にやった回を1つと数える）、数A・数１はその日に開いた講・進んだ場面・確認問題の数です。数A・数１は、この記録をつけ始めた日から数えます。</p>
      <h3>アプリごとの進み具合</h3><div class="facts">${facts}</div>
      <p class="note">記録は、この端末のブラウザの中だけにあります。別の端末やブラウザで勉強した分は入りません。各アプリの記録は読むだけで、ここから変えることはありません。</p>`;
  }
  function openDev() { renderDev(); $("dev").hidden = false; $("devclose").focus(); }
  function closeDev() { $("dev").hidden = true; $("devbtn").focus(); }

  // ---- 起動 ----
  function render() { compute(); renderStatus(); renderApps(); if (!$("dev").hidden) renderDev(); }
  function boot() {
    firstVisit = !HS.visits;
    prevLv = HS.seenLv || 0;
    render();
    startScene();
    if (D.level.lv > prevLv && prevLv > 0) { $("status").classList.add("lvup"); setTimeout(() => $("status").classList.remove("lvup"), 2400); }
    HS.visits = (HS.visits || 0) + 1; HS.seenLv = D.level.lv; saveHS();
    $("chara").addEventListener("click", nextTurn);
    $("chara").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nextTurn(); } });
    $("snd").textContent = HS.sound ? "🔊" : "🔈";
    $("snd").onclick = () => { HS.sound = !HS.sound; $("snd").textContent = HS.sound ? "🔊" : "🔈"; $("snd").setAttribute("aria-pressed", String(HS.sound)); saveHS(); };
    $("snd").setAttribute("aria-pressed", String(HS.sound));
    $("devbtn").onclick = openDev;
    $("devclose").onclick = closeDev;
    $("dev").addEventListener("click", e => { if (e.target === $("dev")) closeDev(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("dev").hidden) closeDev(); });
    // 別のタブで勉強して戻ってきたら集計し直す（レベルの記録はそのまま）
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { render(); HS.seenLv = Math.max(HS.seenLv, D.level.lv); saveHS(); } });
    if (/[?&]dev=1\b/.test(location.search)) openDev();
    fetch("../hokago-eigo/content/catalog.json").then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.episodes)) { episodesTotal = j.episodes.length; render(); } }).catch(() => { });
  }
  boot();
})();
