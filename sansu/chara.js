// さんすう：応援キャラ（放課後えいごのミオ・ソラ・ブラウン先生）
// 正解したときに、ときどき誰かが顔を出して応援する。選択はなし・ランダム（声の多いミオが多め）。
// 絵と声は放課後えいごのファイルを読みに行くだけ（コピーしない）。記録・★・ごほうびには一切さわらない。
// 時間を計っているあいだ（稽古のセット中・ドリル中）は出さない。音は「🔊 音」の設定に従う。
(function () {
  "use strict";
  const BASE = "../hokago-eigo/";
  const IMG = n => BASE + "assets/portraits/" + n + ".webp";
  const SND_URL = f => BASE + "audio/c/" + f + ".mp3";

  // [英語（録音済みの声）, 吹き出しの日本語, 音声ファイル]
  const CHARS = {
    mio: {
      name: "ミオ", color: "#e06d8a", w: 55, faces: ["mio-laugh", "mio-idle"],
      lines: [
        ["Great!", "いいね！", "mio-f972718a0a41"],
        ["Perfect!", "完ぺき！", "mio-98fa22d7a48e"],
        ["Nice! You did well.", "ナイス！よくできたね。", "mio-3d81f94f1b0e"],
        ["Yes, that's right!", "そう、正解！", "mio-97a705951ab7"],
        ["Your answer is correct.", "答え、合ってるよ。", "mio-1f79947487c8"],
        ["Wow!", "わあ！", "mio-6efe92ee7789"],
        ["Wow! You're a natural!", "すごい！センスあるね！", "mio-e47877434921"],
        ["Great! Let's do our best.", "いいね！このままがんばろう。", "mio-cfaee0e6c026"],
        ["Good!", "いい感じ！", "mio-8496cf6aa27d"],
        ["Oh, nice!", "おっ、いいね！", "mio-0a377fc18a4a"],
        ["Really? That's cool!", "えっ、かっこいい！", "mio-88689a992d1d"],
        ["Let's do our best today!", "今日もがんばろう！", "mio-b5974d0ccef7"]
      ]
    },
    sora: {
      name: "ソラ", color: "#3d9a7a", w: 25, faces: ["sora-smile", "sora-talk"],
      lines: [
        ["Great!", "やるじゃん。", "sora-e8fc4d6d783c"],
        ["Great! Let's practice together.", "いいね。いっしょに練習しよう。", "sora-36a09bc37f85"],
        ["Sure.", "うん、合ってる。", "sora-2feb5548050c"]
      ]
    },
    brown: {
      name: "ブラウン先生", color: "#a45c7b", w: 20, faces: ["brown-happy"],
      lines: [
        ["Go ahead.", "その調子。次へ進みましょう。", "brown-3ef32ffa38b0"],
        ["Sure. Go ahead.", "ええ、正解です。どんどん進みましょう。", "brown-12e88a684701"]
      ]
    }
  };

  const css = `
.chara{position:fixed;z-index:65;left:calc(var(--navw,0px) + 18px);bottom:18px;display:flex;align-items:flex-end;gap:10px;pointer-events:none;opacity:0;transform:translateY(24px);transition:opacity .25s,transform .3s cubic-bezier(.2,1.4,.4,1)}
.chara.on{opacity:1;transform:none;pointer-events:auto}
.chara img{width:132px;height:auto;max-height:190px;object-fit:contain;border:3px solid var(--cc);border-radius:16px;background:var(--card);box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer}
.chara .cb{position:relative;margin-bottom:56px;background:var(--card);color:var(--ink);border:2px solid var(--cc);border-radius:16px;padding:10px 14px;max-width:260px;box-shadow:0 4px 14px rgba(0,0,0,.12);cursor:pointer}
.chara .cb:before{content:"";position:absolute;left:-10px;bottom:16px;border:8px solid transparent;border-right-color:var(--cc);border-left:0}
.chara .cb b{display:block;font-size:12px;color:var(--cc)}
.chara .cb p{margin:2px 0 0;font-size:17px;font-weight:700;line-height:1.4}
.chara .cb small{display:block;margin-top:2px;font-size:12px;color:var(--sub)}
@media (max-width:959px){.chara{left:8px;bottom:calc(var(--tabh,0px) + 8px)}.chara img{width:92px}.chara .cb{margin-bottom:36px;max-width:200px}.chara .cb p{font-size:15px}}
@media (prefers-reduced-motion:reduce){.chara{transition:none;transform:none}}
@media print{.chara{display:none!important}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);

  const box = document.createElement("div");
  box.className = "chara"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  const img = document.createElement("img"); img.alt = "";
  const cb = document.createElement("div"); cb.className = "cb";
  box.append(img, cb); document.body.append(box);

  let since = 99, last = "", hideT = null, au = null;
  const r = n => Math.floor(Math.random() * n);
  const soundOn = () => { try { return typeof SND === "undefined" ? true : !!SND } catch (e) { return true } };
  const timing = () => document.body.classList.contains("kplaying") || document.body.classList.contains("learning-timed");

  function pickChar() {
    const ks = Object.keys(CHARS), tot = ks.reduce((a, k) => a + CHARS[k].w, 0);
    let x = Math.random() * tot;
    for (const k of ks) { x -= CHARS[k].w; if (x < 0) return k }
    return "mio";
  }
  function hide() { box.classList.remove("on"); clearTimeout(hideT); hideT = null; if (au) { try { au.pause() } catch (e) { } au = null } }
  box.onclick = hide;

  function show(key) {
    const c = CHARS[key || pickChar()];
    let line, tries = 0;
    do { line = c.lines[r(c.lines.length)]; tries++ } while (line[2] === last && c.lines.length > 1 && tries < 5);
    last = line[2];
    box.style.setProperty("--cc", c.color);
    img.src = IMG(c.faces[r(c.faces.length)]);
    img.onerror = () => { img.style.display = "none" }; img.style.display = "";
    cb.innerHTML = "";
    const b = document.createElement("b"); b.textContent = c.name;
    const p = document.createElement("p"); p.textContent = line[1];
    const s = document.createElement("small"); s.textContent = line[0]; s.lang = "en";
    cb.append(b, p, s);
    clearTimeout(hideT);
    box.classList.add("on");
    let ms = 2600;
    if (soundOn()) {
      try {
        if (au) au.pause();
        au = new Audio(SND_URL(line[2])); au.volume = .9;
        au.play().catch(() => { });
        au.onloadedmetadata = () => { if (au && isFinite(au.duration)) { clearTimeout(hideT); hideT = setTimeout(hide, Math.max(2200, au.duration * 1000 + 1200)) } };
      } catch (e) { }
    }
    hideT = setTimeout(hide, ms);
  }

  // 正解したときに呼ぶ。毎回は出さない（だいたい3〜4問に1回。続けて出ない・5問空いたら出る）
  function correct(o) {
    if (timing()) return;
    since++;
    const often = o && o.often; // 「今日の学習」では多めに（苦手な子ほど、小さな成功を見逃さない）
    if (since < (often ? 1 : 2)) return;
    if (since >= (often ? 3 : 5) || Math.random() < (often ? 0.45 : 0.3)) { since = 0; show() }
  }

  window.SansuChara = { correct, show, hide, chars: Object.keys(CHARS) };
})();
