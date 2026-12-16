// 放課後ステータス：各アプリの記録を「読むだけ」で集計する。
// どのアプリの保存データも書き換えない。読めない・壊れている記録は「まだ記録なし」として扱う。
// get(key) は localStorage の値を JSON として返す関数（テストでは偽の記録を渡す）。
(function (root) {
  "use strict";
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
  // 放課後えいごの「日の番号」（UTC 1970-01-01 からの日数）→ YYYY-MM-DD
  const fromNum = n => { const d = new Date(n * 864e5); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); };
  const toNum = s => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  // "2026/12/5" → "2026-12-05"
  const slash = s => { const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(String(s || "")); return m ? m[1] + "-" + pad(m[2]) + "-" + pad(m[3]) : null; };
  const obj = v => (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
  const arr = v => Array.isArray(v) ? v : [];
  const num = v => (typeof v === "number" && isFinite(v)) ? v : 0;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const lastOf = days => Object.keys(days).filter(k => days[k] > 0).sort().pop() || null;
  const addTo = (days, d, n) => { if (d && n > 0) days[d] = (days[d] || 0) + n; };

  // さんすうの段位（engine.js の RANKS と同じ表。★の合計で決まる）
  const RANKS = [[0, "10級"], [3, "9級"], [6, "8級"], [10, "7級"], [14, "6級"], [18, "5級"], [23, "4級"], [28, "3級"], [34, "2級"], [40, "1級"],
    [47, "初段"], [55, "二段"], [65, "三段"], [77, "四段"], [91, "五段"], [107, "六段"], [125, "七段"], [145, "八段"], [170, "九段"], [200, "十段"]];
  const rankOf = t => { let r = RANKS[0][1]; RANKS.forEach(x => { if (t >= x[0]) r = x[1]; }); return r; };

  // 共通の記録帳（studyHub.log）から、あるアプリの日ごとの数
  function logDays(log, app) {
    const out = {};
    for (const [d, v] of Object.entries(obj(obj(log).days))) addTo(out, d, num(obj(obj(v)[app]).n));
    return out;
  }

  function sansu(get, today) {
    const v4 = obj(get("sansu.v4")), hb = obj(get("sansu.habit")), sp = obj(get("sansu.sp")), af = obj(get("sansu.after"));
    const days = {};
    const hlog = obj(hb.log), vdays = obj(v4.days), sdays = obj(sp.days);
    for (const d of new Set([...Object.keys(hlog), ...Object.keys(vdays)])) addTo(days, d, Math.max(num(hlog[d]), num(obj(vdays[d]).q)));
    for (const [d, x] of Object.entries(sdays)) addTo(days, d, num(obj(x).n));
    const skills = Object.values(obj(v4.skills)).map(obj);
    const stars = sum(skills.map(s => num(s.star)));
    const star5 = skills.filter(s => num(s.star) >= 5).length;
    const keikoDue = skills.filter(s => num(s.star) >= 4 && s.due && s.due <= today).length;
    const sk = Object.values(obj(sp.sk)).map(obj);
    const pass = sk.filter(r => r.pass).length, prov = sk.filter(r => r.prov && !r.pass).length;
    const spDue = sk.filter(r => r.due && r.due <= today).length;
    const after = Object.values(obj(af.done)).map(obj);
    const total = sum(Object.values(days));
    return {
      id: "sansu", has: total > 0 || stars > 0 || sk.length > 0, days, lastDay: lastOf(days),
      exp: total, mastered: pass + star5,
      stats: { calc: stars + pass * 5 + prov * 2 },
      due: spDue + keikoDue,
      todo: [spDue && `今日の学習の「思い出し」が ${spDue}段`, keikoDue && `稽古の復習が ${keikoDue}技能`].filter(Boolean),
      facts: [
        ["段位", `${rankOf(stars)}（★${stars}）`],
        ["今日の学習", sk.length ? `合格 ${pass}段・仮合格 ${prov}段（全15段）` : "まだ"],
        ["授業のあとに", after.length ? `${after.length}回分（のべ ${sum(after.map(a => num(a.times) || 1))}回）` : "まだ"],
        ["解いた問題", `${total}問（記録が残っている日の合計）`]
      ]
    };
  }

  function eigo(get, today, episodesTotal) {
    const st = obj(get("hokagoEigo.state")), ac = obj(get("hokagoEigo.afterClass")), vq = obj(get("hokagoEigo.vocabQuest.v1")),
      sd = obj(get("sceneDrill.state"));
    const tn = toNum(today);
    const days = {};
    for (const l of arr(st.log)) { const x = obj(l); if (typeof x.day === "number") addTo(days, fromNum(x.day - num(st.dayOffset)), 1); }
    const recs = Object.values(obj(ac.records)).map(obj);
    for (const r of recs) addTo(days, slash(r.date), 1);
    const eps = Object.values(obj(st.episodes)).map(obj);
    const done = eps.filter(e => e.done).length, listens = sum(eps.map(e => num(e.listens)));
    const items = Object.values(obj(st.items)).map(obj);
    const met = items.filter(i => i.introDay != null).length, growing = items.filter(i => num(i.stage) >= 1).length;
    const itemDue = items.filter(i => i.due != null && i.due <= tn).length;
    const qs = Object.values(obj(ac.qs)).map(obj);
    const wk = qs.filter(q => q.wk).length, acDue = qs.filter(q => q.due != null && q.due <= tn - num(ac.dayOffset)).length;
    const mastered = arr(vq.mastered).length, recalled = arr(vq.recalled).length;
    const drillStars = sum(Object.values(obj(sd.best)).map(num));
    return {
      id: "eigo", has: done > 0 || listens > 0 || recs.length > 0 || mastered > 0 || drillStars > 0, days, lastDay: lastOf(days),
      exp: listens * 3 + sum(items.map(i => num(i.heard))) + sum(qs.map(q => num(q.n))) + mastered + recalled + drillStars * 2,
      mastered: wk,
      stats: { listen: done * 5 + Math.min(listens, done * 3 + 10) + drillStars, words: growing * 2 + wk * 2 + mastered + recalled },
      due: itemDue + acDue,
      todo: [itemDue && `会話の表現の出番が ${itemDue}個`, acDue && `授業のあとにの復習が ${acDue}問`].filter(Boolean),
      facts: [
        ["会話", `聞き終えた ${done}${episodesTotal ? "／" + episodesTotal : ""}話（聞いた回数 ${listens}回）`],
        ["表現", `出会った ${met}個・覚えかけ ${growing}個`],
        ["授業のあとに", recs.length ? `${recs.length}回分・1週間あけて自力で正解 ${wk}問` : "まだ"],
        ["単語クエスト", mastered || recalled ? `覚えた ${mastered}語・思い出せた ${recalled}語` : "まだ"],
        ["場面ドリル", drillStars ? `★${drillStars}` : "まだ"]
      ]
    };
  }

  function mathA(get, today, log) {
    const stamps = obj(get("math-a-stamps"));
    const total = num(obj(obj(obj(log).meta).mathA).lessons) || 39;
    const vals = Object.values(stamps).map(num).filter(v => v > 0);
    const got = vals.length, perfect = vals.filter(v => v >= 2).length;
    const days = logDays(log, "mathA");
    const n = sum(Object.values(days));
    return {
      id: "mathA", has: got > 0 || n > 0, days, lastDay: lastOf(days),
      exp: got * 10 + perfect * 5 + n * 3, mastered: 0,
      stats: { geo: got * 5 + perfect * 3 },
      due: 0, todo: [],
      facts: [["スタンプ", `${got}／${total}講（全問正解の★ ${perfect}）`], ["取り組んだ日", `${Object.keys(days).length}日（記録をつけ始めてから）`]]
    };
  }

  function mathI(get, today, log) {
    const seen = obj(get("mathI.seen")), quiz = obj(get("mathI.quiz")), hb = obj(get("mathI.habit"));
    const m = obj(obj(obj(log).meta).mathI);
    const steps = sum(Object.values(seen).map(a => arr(a).length)), ok = Object.values(quiz).filter(Boolean).length;
    const days = logDays(log, "mathI");
    // 記録帳ができる前の日：めあて達成日（mathI.habit.days）だけは「取り組んだ日」として数える
    for (const d of arr(hb.days)) if (typeof d === "string" && !days[d]) days[d] = 3;
    const n = sum(Object.values(days));
    return {
      id: "mathI", has: steps > 0 || ok > 0 || n > 0, days, lastDay: lastOf(days),
      exp: steps * 2 + ok * 5 + n, mastered: 0,
      stats: { func: steps + ok * 3 },
      due: 0, todo: [],
      facts: [["進んだ場面", `${steps}${m.steps ? "／" + m.steps : ""}場面`], ["確認問題", `正解 ${ok}${m.quiz ? "／" + m.quiz : ""}問`],
        ["めあて達成", `${arr(hb.days).length}日（最長連続 ${num(hb.best)}日）`]]
    };
  }

  // 全体：経験値・レベル・能力値・習慣
  const LV = L => 15 * L * (L - 1);            // レベル L に必要な経験値の合計（Lv2=30, Lv5=300, Lv10=1350）
  function levelOf(exp) { let L = 1; while (L < 99 && exp >= LV(L + 1)) L++; return { lv: L, from: LV(L), to: LV(L + 1) }; }
  const TITLES = [[1, "放課後の見習い"], [3, "がんばり屋の一年生"], [5, "放課後の常連"], [8, "図書室のぬし"], [12, "学年の挑戦者"],
    [16, "放課後の勇者"], [20, "学びの達人"], [30, "知恵の賢者"], [40, "伝説の放課後"]];
  const titleOf = lv => { let t = TITLES[0][1]; TITLES.forEach(x => { if (lv >= x[0]) t = x[1]; }); return t; };
  const STEPS = [10, 25, 50, 100, 200, 400, 800, 1600, 3200];
  function stepOf(v) { let lo = 0; for (const s of STEPS) { if (v < s) return { lo, hi: s }; lo = s; } return { lo, hi: lo * 2 }; }

  function weekStart(today) { const d = new Date(today + "T12:00:00"); const w = (d.getDay() + 6) % 7; return addDays(today, -w); }

  function collect(get, today, opt = {}) {
    const log = get("studyHub.log");
    const apps = [sansu(get, today), eigo(get, today, opt.episodesTotal), mathA(get, today, log), mathI(get, today, log)];
    const all = {};
    for (const a of apps) for (const [d, n] of Object.entries(a.days)) addTo(all, d, n);
    const active = Object.keys(all).filter(d => all[d] > 0).sort();
    const ws = weekStart(today);
    const thisWeek = active.filter(d => d >= ws && d <= today).length;
    const lastWeek = active.filter(d => d >= addDays(ws, -7) && d < ws).length;
    const stats = Object.assign({}, ...apps.map(a => a.stats), { grit: active.length });
    return {
      today, apps, all, active, thisWeek, lastWeek, studiedToday: (all[today] || 0) > 0,
      lastDay: active[active.length - 1] || null,
      exp: sum(apps.map(a => a.exp)), mastered: sum(apps.map(a => a.mastered)), stats
    };
  }

  const api = { collect, levelOf, titleOf, stepOf, rankOf, ymd, addDays, fromNum, toNum, weekStart, LV };
  if (typeof module === "object" && module.exports) module.exports = api; else root.HubRead = api;
})(typeof window !== "undefined" ? window : globalThis);
