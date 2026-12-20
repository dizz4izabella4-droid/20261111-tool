// 開発者モード（全解放）の確認。ヘッドレス Chromium。  node hokago-eigo/tests/devmode.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8990 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/hokago-eigo/`;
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
    const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(BASE + '#/learn'); await pg.waitForSelector('.ep-card', { state: 'attached' }); await pg.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));  // 会話一覧は「まなぶ」の Part の中（2026-12-16 の画面見直し後）
    const locked0 = await pg.locator('.ep-list .ep-card.locked').count();
    const total = await pg.locator('.ep-list .ep-card').count();
    const nEp = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../content/catalog.json'), 'utf8')).episodes.length;  // 会話の数は catalog.json から（会話が増えても直さなくてよい）
    ok(locked0 > 0 && total === nEp, `新しい端末ではロックされた会話がある: ${locked0}/${total}`);
    ok(await pg.locator('#dev-toggle').isVisible(), '右下に小さなアイコンがある');
    const box = await pg.locator('#dev-toggle').boundingBox();
    ok(box.width <= 30 && box.x + box.width > 360 && (box.y < 60 || box.y + box.height > 760), `右の隅（上か下）・小さい: ${Math.round(box.width)}px`);
    await pg.click('#dev-toggle'); await sleep(300);
    const locked1 = await pg.locator('.ep-list .ep-card.locked').count();
    ok(locked1 === 0, '押すと全部の会話が解放される');
    ok(await pg.locator('#dev-toggle').textContent() === 'DEV', 'オン表示（DEV）');
    // ロックだった会話を実際に開ける
    const lastId = await pg.locator('.ep-list .ep-card').last().getAttribute('data-ep');
    await pg.locator('.ep-list .ep-card').last().evaluate(e => e.click()); await sleep(500);  // 下のタブが重なることがあるので要素を直接押す
    ok(pg.url().includes('#/ep/' + lastId), '最後の会話も開ける: ' + lastId);
    // 記録を消しても、鍵は別なので残る
    await pg.evaluate(() => localStorage.removeItem('hokagoEigo.state'));
    await pg.goto(BASE + '#/learn'); await pg.reload(); await pg.waitForSelector('.ep-card', { state: 'attached' }); await pg.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    ok(await pg.locator('.ep-list .ep-card.locked').count() === 0, '記録を消してもオンのまま');
    // 切る
    await pg.click('#dev-toggle'); await sleep(300);
    ok(await pg.locator('.ep-list .ep-card.locked').count() === locked0, 'もう一度押すと元のロックに戻る');
    // ?dev=1 で別環境でも一発
    const p2 = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
    await p2.goto(BASE + '?dev=1#/learn'); await p2.waitForSelector('.ep-card', { state: 'attached' });
    ok(await p2.locator('.ep-list .ep-card.locked').count() === 0 && await p2.locator('#dev-toggle.on').count() === 1, '?dev=1 で最初から全解放');
    await p2.goto(BASE + '?dev=0#/learn'); await p2.waitForSelector('.ep-card', { state: 'attached' });
    ok(await p2.locator('.ep-list .ep-card.locked').count() === locked0, '?dev=0 で解除');
    // ミオの小窓が重ならない
    await p2.goto(BASE + '?dev=1'); await p2.waitForSelector('.mio-face');
    const mf = await p2.locator('.mio-face').boundingBox(), db = await p2.locator('#dev-toggle').boundingBox();
    const overlap = !(mf.x + mf.width < db.x || db.x + db.width < mf.x || mf.y + mf.height < db.y || db.y + db.height < mf.y);
    ok(!overlap, 'ミオの小窓とアイコンが重ならない');
    // 開発者モードでミオの話が増える
    await p2.click('.mio-face'); await sleep(600);
    ok(await p2.locator('.mio-panel').count() === 1, 'ミオの小窓が開く（開発者モード）');
    // 好感度：一日に増えるのは2まで（開発者モードでは制限なし）
    const p3 = await (await b.newContext()).newPage();
    await p3.goto(BASE + '#/learn'); await p3.waitForSelector('.ep-card', { state: 'attached' });
    const r = await p3.evaluate(async () => {
      const S = await import('./js/store.js'); S.load();
      const o = { flags: [] }; const out = [];
      for (const id of ['x1', 'x2', 'x3', 'x4']) out.push(S.completeTalk({ id, points: 1 }, o, false));
      const normal = { gained: out, points: S.get().aff.points };
      S.setDev(true);
      const g2 = S.completeTalk({ id: 'x5', points: 1 }, o, false); S.setDev(false);
      return { normal, dev: g2 };
    });
    ok(JSON.stringify(r.normal.gained) === '[1,1,0,0]' && r.normal.points === 2, '好感度：一日2まで ' + JSON.stringify(r.normal));
    ok(r.dev === 1, '好感度：開発者モードは制限なし');
    // 好感度が下がる選択肢：下がる／0未満にならない／一日の上限に関係なく下がる
    const p4 = await (await b.newContext()).newPage();
    await p4.goto(BASE + '#/learn'); await p4.waitForSelector('.ep-card', { state: 'attached' });
    const d = await p4.evaluate(async () => {
      const S = await import('./js/store.js'); S.load();
      const up = { flags: [] }, down = { flags: [], points: -1 };
      S.completeTalk({ id: 'y1', points: 1 }, up, false); S.completeTalk({ id: 'y2', points: 1 }, up, false);
      const a = S.get().aff.points;
      const g1 = S.completeTalk({ id: 'y3', points: 1 }, down, false); const b1 = S.get().aff.points;
      S.completeTalk({ id: 'y4', points: 1 }, { points: -2 }, false); S.completeTalk({ id: 'y5', points: 1 }, { points: -2 }, false);
      return { a, g1, b1, end: S.get().aff.points };
    });
    ok(d.a === 2 && d.g1 === -1 && d.b1 === 1 && d.end === 0, '好感度ダウン：下がる・0未満にならない ' + JSON.stringify(d));
    ok(errs.length === 0, 'エラーなし ' + errs.join('|'));
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
