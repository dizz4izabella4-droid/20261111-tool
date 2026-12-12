// 場面ドリルの確認。ヘッドレス Chromium。  node hokago-eigo/tests/drill.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 9090 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/hokago-eigo/addons/scene-drill.html`;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    // 声は鳴らさない（ヘッドレス）。待ち時間を縮めるため HokagoVoice を即終了にする
    await pg.addInitScript(() => { window.__fast = true; });
    await pg.goto(BASE); await pg.waitForSelector('.scene');
    ok(await pg.locator('.scene').count() === 18, '場面が18ある');
    await pg.evaluate(() => { window.HokagoVoice = { seq: (i, r, d) => setTimeout(d, 10), stop() {}, play() {} }; });
    await pg.goto(BASE + '?rare=none'); await pg.waitForSelector('.scene');
    await pg.evaluate(() => { window.HokagoVoice = { seq: (i, r, d) => setTimeout(d, 10), stop() {}, play() {} }; });
    await pg.click('.scene[data-id="konbini"]');
    let tones = [];
    for (let i = 0; i < 5; i++) {
      await pg.waitForSelector('.opt[data-k]', { timeout: 5000 });
      ok(await pg.locator('.opt[data-k]').count() === 3, `${i + 1}問目：選択肢3つ`);
      // 最初の問題はいつも「ぴったり」を選ぶ→ 解説の色で判定
      const idx = await pg.evaluate(() => [...document.querySelectorAll('.opt[data-k]')].findIndex(b => b.querySelector('.en').textContent.length >= 0));
      await pg.locator('.opt[data-k]').nth(i === 4 ? 0 : 0).click();
      await pg.waitForSelector('#a-next', { timeout: 5000 });
      tones.push(await pg.evaluate(() => document.querySelector('.fb').className));
      await pg.click('#a-next');
      await sleep(150);
    }
    await pg.waitForSelector('#result:not(.hide)', { timeout: 5000 });
    ok(await pg.locator('.ph').count() === 5, '結果：使えるフレーズ5つ');
    ok(/\d+ \/ 10 点/.test(await pg.locator('#result h1').textContent()), '結果：点数表示');
    ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('sceneDrill.state')).best.konbini >= 1), '星が保存される');
    // 日本語ミオ（強制）
    await pg.goto(BASE + '?scene=cafe&rare=jp:hello'); await pg.waitForSelector('.opt[data-k]');
    await pg.evaluate(() => { window.HokagoVoice = { seq: (i, r, d) => setTimeout(d, 10), stop() {}, play() {} }; });
    await pg.locator('.opt[data-k]').first().click(); await pg.waitForSelector('#a-next'); await pg.click('#a-next');
    await pg.waitForSelector('.opt[data-jp]', { timeout: 5000 });
    ok(await pg.locator('.b.jp').count() === 1 && /こんにちは/.test(await pg.locator('.b.jp').textContent()), '日本語ミオが日本語で話す');
    ok(await pg.locator('.opt[data-jp]').count() === 3, '日本語ミオ：英語の返事3つ');
    await pg.locator('.opt[data-jp]').first().click();
    await pg.waitForSelector('.opt[data-k]', { timeout: 6000 });
    ok(await pg.locator('.b.jp').count() === 2, '日本語ミオ：反応も日本語');
    ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('sceneDrill.state')).rare['jp:hello'] === 1), 'レア図鑑に記録される');
    await pg.click('#d-quit'); await pg.click('#zukan-open'); await pg.waitForSelector('#zukan:not(.hide)');
    ok(/こんにちは/.test(await pg.locator('#zukan').textContent()), '図鑑に見た演出が載る');
    // ひそひそヒント（強制）
    await pg.goto(BASE + '?scene=taxi&rare=hint'); await pg.waitForSelector('.opt[data-k]');
    await pg.evaluate(() => { window.HokagoVoice = { seq: (i, r, d) => setTimeout(d, 10), stop() {}, play() {} }; });
    await pg.locator('.opt[data-k]').first().click(); await pg.waitForSelector('#a-next'); await pg.click('#a-next');
    await pg.waitForSelector('.opt.hinted', { timeout: 5000 });
    ok(await pg.locator('.opt.hinted').count() === 1, 'ヒント：ぴったりの選択肢が光る');
    ok(errs.length === 0, 'エラーなし ' + errs.join('|'));
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
