// 追加モジュール用：前もって作った声（../audio/clips.json と ../audio/c/*.mp3）を鳴らす。
// 声が無い文（自由入力など、前もって作れない文）は、その文だけ端末の合成音声で読む。
//   HokagoVoice.play('mio', ['word', 'Example sentence.'], 0.94, fallback)  … 同じ話者で続けて読む
//   HokagoVoice.seq([{ speaker: 'you', text: '...' }, { speaker: 'mio', text: '...' }], 0.94)  … 話者を替えて続けて読む
(function () {
  'use strict';
  var base = new URL('../audio/', document.currentScript.src).href;
  var map = null, audio = null, seqId = 0;
  var ready = fetch(base + 'clips.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { map = (j && j.clips) || null; })
    .catch(function () {});
  function find(sp, t) { return map ? map[sp + '|' + String(t).trim()] || null : null; }
  function el() {
    if (!audio) { audio = new Audio(); audio.preload = 'auto'; audio.setAttribute('playsinline', ''); }
    return audio;
  }
  function stop() {
    seqId++;
    if (audio) audio.pause();
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
  }
  function tts(text, rate, done) {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) { done(); return; }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = rate || 0.92;
    u.onend = done; u.onerror = done;
    speechSynthesis.speak(u);
  }
  // items: [{ speaker, text }]。戻り値：1つ目を前もって作った声で鳴らせたら true
  function seq(items, rate, onDone) {
    items = (items || []).filter(function (x) { return x && String(x.text || '').trim(); });
    stop();
    var my = seqId, a = el(), i = 0;
    var speed = rate && rate < 0.85 ? 0.75 : 1;   // 「ゆっくり」は再生速度を下げる（声の高さは保つ）
    function next() {
      if (my !== seqId) return;
      if (i >= items.length) { if (onDone) onDone(); return; }
      var it = items[i], f = find(it.speaker, it.text);
      var go = function () { if (my !== seqId) return; i++; setTimeout(next, 300); };
      if (!f) { tts(String(it.text).trim(), rate, go); return; }
      a.onended = go;
      a.src = base + f;
      a.playbackRate = speed;
      if ('preservesPitch' in a) a.preservesPitch = true;
      var p = a.play();
      if (p && p.catch) p.catch(function () { if (my === seqId) tts(String(it.text).trim(), rate, go); });
    }
    next();
    return !!(items[0] && find(items[0].speaker, items[0].text));
  }
  function play(speaker, texts, rate, fallback) {
    var list = (Array.isArray(texts) ? texts : [texts]).map(function (s) { return String(s).trim(); }).filter(Boolean);
    if (!list.length || list.some(function (t) { return !find(speaker, t); })) { stop(); if (fallback) fallback(); return false; }
    return seq(list.map(function (t) { return { speaker: speaker, text: t }; }), rate);
  }
  window.HokagoVoice = { play: play, seq: seq, stop: stop, ready: ready };
})();
