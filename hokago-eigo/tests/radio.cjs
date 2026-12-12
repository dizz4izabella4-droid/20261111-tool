// 会話ラジオ（場面ドリルの聞き流し）の確認。ヘッドレス Chromium・偽の読み上げ。実機の代わりにはならない。
//   node hokago-eigo/tests/radio.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 9290 + Math.floor(Math.random() * 100);
const URL = `http://localhost:${PORT}/hokago-eigo/addons/scene-radio.html`;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const INIT = (mode) => {
  window.__src = []; window.__spoken = []; window.__ev = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const s = this.src || ''; window.__ev.push(['play', s.slice(-30), this.loop]);
    if (!/blob:/.test(s)) { window.__src.push(s); const el = this; setTimeout(() => el.onended && el.onended(), 120); }
    return Promise.resolve();
  };
  window.__mode = mode || 'ok';
  class U { constructor(t) { this.text = t; } }
  window.SpeechSynthesisUtterance = U;
  let cur = null, t1 = null;
  const synth = {
    getVoices: () => window.__novoice ? [] : [{ name: 'Kyoko', lang: 'ja-JP' }, { name: 'Samantha', lang: 'en-US' }],
    speak(u) { cur = u; if (window.__mode === 'silent') return; t1 = setTimeout(() => { window.__spoken.push([u.lang, u.voice && u.voice.name, u.text]); u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 60); }, 30); },
    cancel() { clearTimeout(t1); cur = null; }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.addInitScript(INIT, 'ok');
    await pg.goto(URL); await pg.waitForSelector('#genres .chip');
    ok(await pg.locator('#genres .chip').count() === 18, '場面チップが18ある');
    ok(/18 場面・108 本/.test(await pg.textContent('#count')), '全部で108本（18×(1+5)）: ' + await pg.textContent('#count'));
    await pg.click('#genres .chip:nth-child(1)');
    ok(/1 場面・6 本/.test(await pg.textContent('#count')), '場面を絞れる: ' + await pg.textContent('#count'));
    await pg.check('#o-note');
    await pg.click('#play');
    await sleep(9000);
    const r = await pg.evaluate(() => ({ src: window.__src, sp: window.__spoken }));
    ok(r.src.length >= 4 && r.src.every(s => /audio\/c\/(mio|you)-/.test(s)), '英語はミオとあなたの録音: ' + r.src.length + '本');
    ok(r.src.some(s => /audio\/c\/you-/.test(s)) && r.src.some(s => /audio\/c\/mio-/.test(s)), 'ミオ→あなた の両方が流れる');
    ok(r.sp.length >= 3 && r.sp.every(x => x[0] === 'ja-JP' && x[1] === 'Kyoko'), '日本語は端末の ja-JP の声: ' + r.sp.length + '回');
    ok(await pg.textContent('#t-en') !== '「はじめる」を押してください', '画面が進む');
    await pg.click('#play'); await sleep(300);
    ok(/続きから/.test(await pg.textContent('#play')), '一時停止→続きから');
    ok(errs.length === 0, 'エラーなし ' + errs.join('|'));
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
