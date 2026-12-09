// 追加モジュール用：前もって作った声（../audio/clips.json と ../audio/c/*.mp3）を鳴らす。
// 声が無い文・読み込み前・再生に失敗したときは、渡された fallback（端末の合成音声）を使う。
// 使い方：HokagoVoice.play('mio', ['word', 'Example sentence.'], 0.94, () => 端末の読み上げ)
(function () {
  'use strict';
  var base = new URL('../audio/', document.currentScript.src).href;
  var map = null, audio = null, seq = 0;
  fetch(base + 'clips.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { map = (j && j.clips) || null; })
    .catch(function () {});
  function find(sp, t) { return map ? map[sp + '|' + String(t).trim()] || null : null; }
  function el() {
    if (!audio) { audio = new Audio(); audio.preload = 'auto'; audio.setAttribute('playsinline', ''); }
    return audio;
  }
  function stop() {
    seq++;
    if (audio) audio.pause();
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
  }
  // 戻り値：前もって作った声で鳴らしたら true
  function play(speaker, texts, rate, fallback) {
    var list = (Array.isArray(texts) ? texts : [texts]).map(function (s) { return String(s).trim(); }).filter(Boolean);
    var files = list.map(function (t) { return find(speaker, t); });
    if (!files.length || files.some(function (f) { return !f; })) { if (fallback) fallback(); return false; }
    stop();
    var my = seq, a = el(), i = 0;
    var speed = rate && rate < 0.85 ? 0.75 : 1;   // 「ゆっくり」は再生速度を下げる（声の高さは保つ）
    function next() {
      if (my !== seq || i >= files.length) return;
      a.onended = function () { i++; setTimeout(next, 250); };
      a.src = base + files[i];
      a.playbackRate = speed;
      if ('preservesPitch' in a) a.preservesPitch = true;
      var p = a.play();
      if (p && p.catch) p.catch(function () { if (my === seq && i === 0 && fallback) fallback(); });
    }
    next();
    return true;
  }
  window.HokagoVoice = { play: play, stop: stop };
})();
