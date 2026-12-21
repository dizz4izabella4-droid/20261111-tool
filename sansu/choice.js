// 番号で答える問題の表示（2026-12-21）。問題文の「番号で答える。（1：…　2：…）」を、選択肢1つずつの行に分けて見せる。
// 問題のデータ（p.q）は変えない（記録のキー・復習の照合に使っているため）。表示のときだけ分ける。
// ChoiceQ.html(q)：表示用の HTML（エスケープ済み）。ChoiceQ.ans(p)：答えの表示（番号選びは「2（ない）」のように言葉もつける）。
// 選択肢の行を押すと、その番号が答えの欄に入る（採点はしない。「答える」は自分で押す）。
(function () {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function parts(q) {
    const m = String(q).match(/^([\s\S]*?番号で答える。?)\s*（(1：[\s\S]*)）\s*$/); if (!m) return null;
    const opts = m[2].split(/　+(?=\d+：)/).map(s => s.trim());
    if (opts.length < 2 || !opts.every((s, i) => s.startsWith((i + 1) + "："))) return null;
    return { stem: m[1], opts };
  }
  function html(q) {
    const r = parts(q); if (!r) return esc(q);
    return esc(r.stem) + '<span class="qopts">' + r.opts.map(o => '<span class="qopt">' + esc(o) + "</span>").join("") + "</span>";
  }
  function ans(p) {
    const a = p.s != null && p.s !== "" ? p.s : p.a, r = parts(p.q), o = r && r.opts[+p.a - 1];
    return o ? a + "（" + o.replace(/^\d+：/, "") + "）" : String(a);
  }
  document.addEventListener("click", e => {
    const o = e.target.closest && e.target.closest(".qopt"); if (!o) return;
    const box = o.closest(".card") || o.closest("#drill") || document, inp = box.querySelector("#in,#dIn,#dyIn");
    const n = (o.textContent.match(/^(\d+)：/) || [])[1]; if (!inp || !n || inp.disabled) return;
    inp.value = n; inp.dispatchEvent(new Event("input", { bubbles: true }));
    o.parentNode.querySelectorAll(".qopt").forEach(x => x.classList.toggle("sel", x === o));
  });
  window.ChoiceQ = { parts, html, ans };
})();
