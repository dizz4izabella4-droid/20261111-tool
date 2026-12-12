// 聞き流しモードの通し確認（ヘッドレス Chromium・偽の読み上げ）。実機 iPhone の代わりにはならない。
//   node hokago-eigo/tests/listen.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8890 + Math.floor(Math.random() * 100);
const URL = `http://localhost:${PORT}/hokago-eigo/addons/vocab-listen.html`;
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
    const n0 = await pg.textContent('#count');
    ok(/語が対象/.test(n0), '対象の語数が出る: ' + n0);
    // レベル=高校、ジャンル=体・健康・医療
    await pg.selectOption('#o-voice', 'mio');   // 初期は「その単語の担当の声」。ここでミオだけに絞る
    ok(await pg.locator('#avatar').count() === 1, '話者の顔が出る枠がある');
    await pg.selectOption('#lv', 'high');
    await pg.click('#genres .chip:nth-child(3)');
    const n1 = await pg.textContent('#count');
    ok(/語が対象/.test(n1) && n1 !== n0, 'レベルとジャンルで絞れる: ' + n1);
    await pg.selectOption('#o-voice', 'all');
    const n2 = await pg.textContent('#count');
    ok(parseInt(n2) > parseInt(n1), 'ぜんぶの声にすると増える: ' + n2);
    await pg.selectOption('#o-voice', 'mio');
    await pg.check('#o-ex');
    await pg.click('#play');
    await sleep(5000);
    const r = await pg.evaluate(() => ({ src: window.__src, sp: window.__spoken }));
    ok(r.src.length >= 4 && r.src.every(s => /audio\/c\/mio-/.test(s)), '英語はミオの録音: ' + r.src.length + '本');
    ok(r.sp.length >= 3 && r.sp.every(x => x[0] === 'ja-JP' && x[1] === 'Kyoko'), '日本語は端末の ja-JP の声: ' + r.sp.length + '回');
    // 順番：英単語→日本語→英例文→日本語
    const ev = await pg.evaluate(() => window.__ev.map(e => e[0] + ':' + (/mio-/.test(e[1]) ? 'en' : 'sil') + ':' + e[2]));
    ok(/en:false/.test(ev[0]) && /sil:true/.test(ev[1]) && /en:false/.test(ev[2]) && /sil:true/.test(ev[3]), '順番 英→日→英例文→日: ' + ev.slice(0, 4).join(' '));
    // 一時停止と続きから
    await pg.click('#play');
    const lab = await pg.textContent('#play');
    const cur = await pg.evaluate(() => JSON.parse(localStorage.getItem('vocabListen.state')).cur);
    ok(/続きから/.test(lab) && cur, '一時停止→「続きから」と位置の保存: ' + cur);
    const before = await pg.evaluate(() => window.__src.length);
    await sleep(600);
    ok((await pg.evaluate(() => window.__src.length)) === before, '一時停止中は鳴らない');
    // 再読み込みしても続きから
    await pg.reload(); await pg.waitForSelector('#genres .chip');
    ok(/続きから/.test(await pg.textContent('#play')), '再読み込み後も「続きから」');
    ok(await pg.evaluate(() => document.getElementById('lv').value) === 'high', '選んだレベルが残る');
    await pg.click('#play'); await sleep(900);
    const sp2 = await pg.evaluate(() => window.__src[0]);
    ok(!!sp2, '続きから再生できる');
    await pg.click('#next'); await pg.click('#prev');
    await pg.click('#play');
    ok(errs.length === 0, 'エラーなし ' + errs.join('|'));

    // 日本語が出ない（ロック中を想定）：英語だけ続ける
    const p2 = await ctx.newPage();
    await p2.addInitScript(INIT, 'silent');
    await p2.addInitScript(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); });
    await p2.goto(URL); await p2.waitForSelector('#genres .chip');
    await p2.click('#play');
    await sleep(6500);
    const st = await p2.evaluate(() => ({ n: window.__src.length, sp: window.__spoken.length, status: document.getElementById('status').textContent }));
    ok(st.n >= 3 && st.sp === 0 && /英語だけ/.test(st.status), '日本語が出ないとき英語だけ続け、理由を表示: n=' + st.n + ' ' + st.status);
    // 止める設定
    const p3 = await ctx.newPage();
    await p3.addInitScript(INIT, 'silent');
    await p3.addInitScript(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); });
    await p3.goto(URL); await p3.waitForSelector('#genres .chip');
    await p3.selectOption('#o-hidden', 'stop');
    await p3.click('#play'); await sleep(4000);
    const st3 = await p3.evaluate(() => ({ lab: document.getElementById('play').textContent, warn: document.getElementById('warn').textContent }));
    ok(/続きから/.test(st3.lab) && /止めました/.test(st3.warn), '「止める」設定では止まって理由を表示');
    // 日本語音声なし：英語に置き換えない
    const p4 = await ctx.newPage();
    await p4.addInitScript(INIT, 'ok'); await p4.addInitScript(() => { window.__novoice = true; });
    await p4.goto(URL); await p4.waitForSelector('#genres .chip');
    await p4.click('#play'); await sleep(1500);
    const st4 = await p4.evaluate(() => ({ sp: window.__spoken.length, s: document.getElementById('status').textContent, n: window.__src.length }));
    ok(st4.sp === 0 && /日本語の音声が無い/.test(st4.s) && st4.n > 0, '日本語音声が無い端末：英語の声で代用しない');
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
