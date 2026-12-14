// 授業のあとに の確認。ヘッドレス Chromium。  node hokago-eigo/tests/after.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'after-class.json'), 'utf8'));
const Q = Object.fromEntries(DATA.units.flatMap(u => u.questions.map(q => [q.id, q])));
const PORT = 9190 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/hokago-eigo/`;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function solve(pg, wrongFirst) {
  for (let i = 0; ; i++) {
    const q = Q[await pg.getAttribute('.card[data-q]', 'data-q')];
    const wrong = wrongFirst && i === 0;
    if (q.t === 'order') {
      const words = wrong ? q.words.slice().reverse() : q.words;
      for (const w of words) await pg.locator('[data-word]').filter({ hasText: new RegExp('^' + w.replace(/[.?*+^$()|[\]\\]/g, '\\$&') + '$') }).first().click();
      await pg.click('[data-check]');
    } else {
      const want = q.choices[wrong ? 1 : 0];
      const all = await pg.locator('[data-choice]').allTextContents();
      await pg.locator('[data-choice]').nth(all.indexOf(want)).click();
    }
    const last = (await pg.textContent('[data-next]')) === '結果を見る';
    await pg.click('[data-next]');
    if (last) return pg.textContent('#result h2');
  }
}
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const b = await chromium.launch();
  try {
    const sess = (g, kind, no) => DATA.sessions.findIndex(s => s.grade === g && s.kind === kind && s.no === no);
    for (const [name, viewport] of [['PC', { width: 1280, height: 800 }], ['スマホ', { width: 375, height: 667 }]]) {
      const ctx = await b.newContext({ viewport });
      const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', e => errs.push(String(e)));
      await pg.goto(BASE);
      await pg.click('a[href="addons/after-class.html"]');
      await pg.waitForSelector('[data-grade]');
      const before = await pg.evaluate(() => localStorage.getItem('hokagoEigo.state'));
      for (const g of [1, 2, 3]) {
        await pg.click(`[data-grade="${g}"]`);
        const all = DATA.sessions.filter(s => s.grade === g);
        let shown = 0, closed = 0;
        for (const m of [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3]) {
          await pg.click(`[data-month="${m}"]`);
          shown += await pg.locator('.list button').count();
          closed += await pg.locator('.list button:disabled').count();
        }
        ok(shown === 85 && closed === all.filter(s => !s.units.length).length, `${name}: 中${g} 85回が並び、未対応 ${closed}回は押せない`);
      }
      // 学年ごとに 通常回・夏期講習・まとめ を一つずつ解く
      for (const [g, month, kind, no] of [[1, 4, 'regular', 1], [1, 8, 'summer', 1], [2, 1, 'regular', 60], [2, 4, 'regular', 7], [3, 5, 'regular', 11], [3, 6, 'regular', 15]]) {
        await pg.click(`[data-grade="${g}"]`); await pg.click(`[data-month="${month}"]`);
        await pg.click(`[data-s="${sess(g, kind, no)}"]`);
        const r = await solve(pg, false);
        ok(/^(\d+)問中 \1問 正解$/.test(r), `${name}: 中${g} ${kind} 第${no}回 ${r}`);
        await pg.click('#result [data-quit]');
      }
      await pg.click('[data-grade="1"]'); await pg.click('[data-month="4"]');
      await pg.click(`[data-s="${sess(1, 'regular', 1)}"]`);
      ok(/問中 \d+問 正解/.test(await solve(pg, true)), `${name}: まちがえても結果が出る`);
      ok(await pg.locator('#result li').count() === 1, `${name}: 見直す文が出る`);
      await pg.reload(); await pg.waitForSelector('[data-s]');
      ok(/練習 2回/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 1)}"]`)), `${name}: 再読込後も記録が残る`);
      ok(!/練習 \d/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 2)}"]`)), `${name}: 別の回の記録と混ざらない`);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: 横にはみ出さない`);
      ok(await pg.evaluate(() => localStorage.getItem('hokagoEigo.state')) === before, `${name}: 本体の記録は変わらない`);
      await pg.click('text=今日の会話へもどる'); await pg.waitForSelector('#addon-title');
      // POS題名の4回：回IDはそのまま、題名と問題が題材に合い、以前の記録も残る
      await pg.click('a[href="addons/after-class.html"]'); await pg.waitForSelector('[data-grade]');
      await pg.evaluate(() => { const r = JSON.parse(localStorage.getItem('hokagoEigo.afterClass')); r.records['1-regular-29'] = { tries: 3, last: 2, best: 4, total: 4, date: '2026/12/14' }; localStorage.setItem('hokagoEigo.afterClass', JSON.stringify(r)); });
      await pg.reload(); await pg.waitForSelector('[data-grade]');
      for (const [month, no, unit, word] of [[7, 27, 'date', '曜日・日付'], [8, 29, 'intro', '自己紹介'], [8, 30, 'shop', 'お店の場所'], [8, 31, 'order', '注文']]) {
        await pg.click('[data-grade="1"]'); await pg.click(`[data-month="${month}"]`);
        const btn = `[data-s="${sess(1, 'regular', no)}"]`;
        const text = await pg.textContent(btn);
        ok(text.includes(word) && (no !== 29 || text.includes('練習 3回')), `${name}: 第${no}回の題名${no === 29 ? 'と以前の記録' : ''}`);
        await pg.click(btn);
        ok((await pg.getAttribute('.card[data-q]', 'data-q')).startsWith(unit + '-'), `${name}: 第${no}回は ${unit} の問題`);
        await solve(pg, false); await pg.click('#result [data-quit]');
      }
      await pg.reload(); await pg.waitForSelector('[data-s]');
      const keys = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('hokagoEigo.afterClass')).records));
      ok(['1-regular-1', '1-regular-27', '1-regular-29', '1-regular-30', '1-regular-31'].every(k => keys.includes(k)), `${name}: 再読込後も回ごとの記録が残る`);
      await pg.click('text=今日の会話へもどる'); await pg.waitForSelector('#addon-title');
      ok(errs.length === 0, `${name}: 本体に戻れる・エラーなし ${errs.join('|')}`);
      await ctx.close();
    }
    // 全単元の全問が画面で解けること
    const pg = await b.newPage(); await pg.goto(BASE + 'addons/after-class.html'); await pg.waitForSelector('[data-s]');
    const bad = await pg.evaluate(() => {
      const out = [];
      for (const u of D.units) for (const q of u.questions) {
        run = { s: 0, id: 't', label: '', qs: [q], i: 0, ok: 0, miss: [] }; ask();
        if (q.t === 'order') {
          for (const w of q.words) [...view.querySelectorAll('[data-word]')].find(b => b.textContent === w).click();
          view.querySelector('[data-check]').click();
        } else [...view.querySelectorAll('[data-choice]')].find(b => b.textContent === q.choices[0]).click();
        if (run.ok !== 1) out.push(q.id);
      }
      return out;
    });
    ok(bad.length === 0, `全問が正解にできる ${bad.join(',')}`);
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
