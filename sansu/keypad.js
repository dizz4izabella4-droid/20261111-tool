/* 放課後さんすう：スマホ・タブレット用の答えキー（2026-12-16）
   iPhone の数字キーボードには「−」も「/」も無く、負の数と分数が入力できないため、答えの欄の下に自前のキーを出す。
   指で操作する端末（pointer:coarse）だけで動く。PC の入力は変えない。
   答えの入力欄を新しく作ったら、下の SEL に足すだけでキーが付く（Enter キーで採点できる欄であること）。 */
(() => {
  "use strict";
  if (!window.matchMedia || !matchMedia("(pointer:coarse)").matches) return;
  const SEL = '#in,#dIn,#dyIn,#apIn,input.spin1,input[aria-label="確認問題の答え"]';
  const KEYS = ["7", "8", "9", "⌫", "4", "5", "6", "/", "1", "2", "3", "−", "0", ".", "決定"]; // 稽古のキーと同じ並び
  const NAME = { "⌫": "1文字消す", "/": "分数の線", "−": "マイナス", ".": "小数点", "決定": "答える" };
  const st = document.createElement("style");
  st.textContent = `.anspad{width:100%;flex-basis:100%;margin-top:8px}.anspad[hidden]{display:none}.anspad .kpad{margin-top:4px}.anspad .kpad button{margin:0;padding:10px 0;min-height:48px;line-height:1.2}.anspad .knote{margin:0;flex:1}.anspad .ahead{display:flex;gap:8px;align-items:center}.anspad .amemo{font-size:13px;padding:6px 10px;flex:none;touch-action:manipulation}body.anspad-on .sxfab{display:none!important}`;
  // ヒント・パス・やめるを1行に（iPhone SE の幅で文字が2行に折れていた。2026-12-20）
  st.textContent += `body.anspad-on #drill .row button{white-space:nowrap;padding-left:12px;padding-right:12px}`;
  document.head.append(st);

  const pads = new Map();
  function press(inp, c) {
    if (inp.disabled) return;
    if (c === "決定") { inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); return }
    let s = inp.selectionStart, e = inp.selectionEnd; const len = inp.value.length;
    if (document.activeElement !== inp || s == null) s = e = len;
    if (c === "⌫") { if (s === e) s = Math.max(0, s - 1); inp.setRangeText("", s, e, "end") }
    else inp.setRangeText(c, s, e, "end");
    inp.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function attach(inp) {
    inp.setAttribute("inputmode", "none"); // 端末のキーボードを出さない
    if (/分数/.test(inp.placeholder)) inp.placeholder = "答え";
    const pad = document.createElement("div"); pad.className = "anspad";
    const note = document.createElement("p"); note.className = "knote"; note.textContent = "分数は 3/4、マイナスは −3";
    const grid = document.createElement("div"); grid.className = "kpad";
    for (const c of KEYS) {
      const b = document.createElement("button"); b.type = "button"; b.className = c === "決定" ? "p kok" : "s"; b.textContent = c;
      if (NAME[c]) b.setAttribute("aria-label", NAME[c]);
      b.addEventListener("pointerdown", ev => ev.preventDefault()); b.addEventListener("mousedown", ev => ev.preventDefault()); // 入力欄のカーソルを保つ
      b.addEventListener("click", ev => { ev.stopPropagation(); press(inp, c) });
      grid.append(b);
    }
    const head = document.createElement("div"); head.className = "ahead"; head.append(note);
    const memo = document.querySelector(".sxfab"); // 右下の「計算メモ」はキーに重なるので、キーがある間はここに置く（tools.js のボタンを押すだけ）
    if (memo && !inp.closest("dialog")) {
      const m = document.createElement("button"); m.type = "button"; m.className = "s amemo"; m.textContent = "✏️ 計算メモ";
      m.addEventListener("click", ev => { ev.stopPropagation(); memo.click() }); head.append(m);
    }
    pad.append(head, grid);
    (inp.closest(".row,.learning-actions") || inp.closest("ol") || inp).after(pad);
    pads.set(inp, pad);
    if (inp.id === "dIn") requestAnimationFrame(() => fit(inp, pad));
  }
  // ドリルで新しい問題が出たら、「決定」キーがちょうど画面の下に入るところまでスクロールする（2026-12-20）。
  // 動かす量は最小にするので、問題文の先頭が見えていればそのまま。両方は入らない長い問題では、決定キーと問題文の終わり（番号選びの選択肢）が見える
  function fit(inp, pad) {
    const ok = pad.querySelector(".kok"); if (!ok || !pad.offsetParent) return;
    const d = ok.getBoundingClientRect().bottom - innerHeight + 8;
    if (d > 0) scrollBy(0, d);
  }
  function sync() {
    for (const [inp, pad] of pads) if (!inp.isConnected) { pad.remove(); pads.delete(inp) }
    document.querySelectorAll(SEL).forEach(inp => { if (!pads.has(inp)) attach(inp); const pad = pads.get(inp); if (pad.hidden !== inp.disabled) pad.hidden = inp.disabled });
    const on = [...pads.values()].some(p => p.offsetParent); if (document.body.classList.contains("anspad-on") !== on) document.body.classList.toggle("anspad-on", on);
  }
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "data-view", "style"] });
  sync();
})();
