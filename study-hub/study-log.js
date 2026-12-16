// 放課後ステータス：取り組みの記録帳（各アプリが読み込む小さな部品）
// 保存先は localStorage の "studyHub.log"。各アプリの記録（★・スタンプなど）には一切さわらない。
// 使い方：StudyLog.add("mathA", "open", lessonId)  … その日の取り組みを1つ数える（同じ日・同じ key は1回だけ）
//         StudyLog.meta("mathA", { lessons: 39 })    … 全体の数など、ハブが割合を出すための情報
// ファイルが読めない・保存できない環境では何もしない（アプリの動きは変わらない）。
(function () {
  "use strict";
  var KEY = "studyHub.log", KEEP = 400;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  function day() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && o.v === 1 && o.days) { o.meta = o.meta || {}; return o; } } catch (e) { }
    return { v: 1, days: {}, meta: {} };
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function add(app, kind, key) {
    try {
      var o = load(), t = day(), d = o.days[t] || (o.days[t] = {}), a = d[app] || (d[app] = { n: 0, k: {} });
      if (key != null) { var id = kind + ":" + key, u = a.u || (a.u = []); if (u.indexOf(id) >= 0) return; u.push(id); }
      a.n++; a.k[kind] = (a.k[kind] || 0) + 1;
      var ks = Object.keys(o.days).sort(); while (ks.length > KEEP) delete o.days[ks.shift()];
      save(o);
    } catch (e) { }
  }
  function meta(app, m) { try { var o = load(); o.meta[app] = Object.assign({}, o.meta[app] || {}, m); save(o); } catch (e) { } }
  window.StudyLog = { add: add, meta: meta, KEY: KEY };
})();
