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
const rx = w => new RegExp('^' + w.replace(/[.?*+^$()|[\]\\]/g, '\\$&') + '$');
async function answer(pg, q, wrong) {
  if (q.t === 'write') {
    await pg.fill('#wr', 'I like the school festival.'); await pg.click('[data-compare]');
    const boxes = pg.locator('[data-chk]'); const n = await boxes.count();
    for (let k = 0; k < n; k++) if (!(wrong && k === 0)) await boxes.nth(k).check();
    await pg.click('[data-wdone]'); return;
  }
  if (q.t === 'order') {
    const fixed = await pg.locator('.slots .fixed').count();
    const words = wrong ? q.words.slice().reverse() : q.words.slice(fixed);
    for (const w of words) await pg.locator('[data-word]').filter({ hasText: rx(w) }).first().click();
    await pg.click('[data-check]');
  } else {
    const all = await pg.locator('[data-choice]').allTextContents();
    await pg.locator('[data-choice]').nth(all.indexOf(q.choices[wrong ? 1 : 0])).click();
  }
}
// wrongFirst: 最初の問題で1回まちがえ、ヒントを見てから正解する。見直しの周も最後まで解く
async function solve(pg, wrongFirst) {
  for (let i = 0; ; i++) {
    const q = Q[await pg.getAttribute('.card[data-q]', 'data-q')];
    if (wrongFirst && i === 0 && q.t !== 'write') { await answer(pg, q, true); await pg.waitForSelector('.fb.hint'); }
    if (!(await pg.isVisible('[data-next]'))) await answer(pg, q, false);
    const last = (await pg.textContent('[data-next]')) === '結果を見る';
    await pg.click('[data-next]');
    if (last) return pg.textContent('#result h2');
  }
}
const setDay = (pg, n) => pg.evaluate(n => { const r = JSON.parse(localStorage.getItem('hokagoEigo.afterClass')); r.dayOffset = n; localStorage.setItem('hokagoEigo.afterClass', JSON.stringify(r)); }, n);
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
      await pg.goto(BASE + '#/learn');  // 2026-12-16 の画面見直しで、追加レッスンへの入口は「まなぶ」に移った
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
      const r1 = await solve(pg, true);
      ok(/^(\d+)問中 (\d+)問 正解$/.test(r1) && +r1.match(/中 (\d+)/)[1] === +r1.match(/^(\d+)/)[1] - 1, `${name}: ヒントで正解は点数に入らない ${r1}`);
      ok(await pg.locator('#result li').count() === 1, `${name}: 見直す文が出る`);
      await pg.reload(); await pg.waitForSelector('[data-s]');
      ok(/練習 2回/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 1)}"]`)), `${name}: 再読込後も記録が残る`);
      ok(!/練習 \d/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 2)}"]`)), `${name}: 別の回の記録と混ざらない`);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: 横にはみ出さない`);
      ok(await pg.evaluate(() => localStorage.getItem('hokagoEigo.state')) === before, `${name}: 本体の記録は変わらない`);
      await pg.click('text=今日の会話へもどる'); await pg.waitForSelector('.hero'); await pg.goto(BASE + '#/learn');  // 本体のホーム（2026-12-16 の画面見直し後）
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
      await pg.click('text=今日の会話へもどる'); await pg.waitForSelector('.hero');
      ok(errs.length === 0, `${name}: 本体に戻れる・エラーなし ${errs.join('|')}`);
      await ctx.close();
    }
    // 間隔をあけた復習・1週間後の点・到達表・保護者ページ
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
      const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', e => errs.push(String(e)));
      await pg.goto(BASE + 'addons/after-class.html'); await pg.waitForSelector('#today');
      ok(!(await pg.isVisible('[data-review]')), '復習：最初は今日の復習がない');
      await pg.click('[data-month="4"]'); await pg.click(`[data-s="${sess(1, 'regular', 2)}"]`);
      await solve(pg, false); await pg.click('#result [data-quit]');
      ok(/明日/.test(await pg.textContent('#today')), '復習：次は明日と出る');
      await setDay(pg, 1); await pg.reload(); await pg.waitForSelector('#today');
      ok(await pg.isVisible('[data-review]'), '復習：翌日に今日の復習が出る');
      ok(/復習日/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 2)}"]`)), '復習：回に復習日の印');
      await pg.click('[data-review]');
      ok(/^今日の復習/.test(await pg.textContent('#view .sub')) && !/自分のこと|相手のこと/.test(await pg.textContent('#view .sub')), '復習：単元名を出さない');
      ok(/問中 \d+問 正解/.test(await solve(pg, false)), '復習：解ける'); await pg.click('#result [data-quit]');
      ok(/3日後/.test(await pg.textContent('#today')), '復習：正解すると次は3日後');
      await setDay(pg, 8); await pg.reload(); await pg.waitForSelector('#today');
      ok(/1週間後の確かめができます/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 2)}"]`)), '1週間後：確かめの案内');
      await pg.click(`[data-s="${sess(1, 'regular', 2)}"]`); await solve(pg, false); await pg.click('#result [data-quit]');
      ok(/初回 4\/4・1週間後 4\/4/.test(await pg.textContent(`[data-s="${sess(1, 'regular', 2)}"]`)), '1週間後：初回と分けて記録');
      await pg.click('[data-tab="map"]');
      ok(/身についた/.test(await pg.textContent('[data-u="you"]')), '到達表：1週間あけて正解した単元が「身についた」');
      ok(/中1　身についた 1／/.test(await pg.textContent('h3')), '到達表：学年ごとの数');
      await pg.click('[data-u="be12"]'); ok((await pg.getAttribute('.card[data-q]', 'data-q')).startsWith('be12-'), '到達表：単元から練習できる');
      await pg.click('[data-quit]');
      // まちがえると翌日に戻る
      await pg.click('[data-u="heshe"]'); await solve(pg, true);
      ok(await pg.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('hokagoEigo.afterClass')).qs).some(([k, v]) => k.startsWith('heshe') && v.n === 1 && v.ok === 0)), 'ヒントで正解した問題は正解扱いにしない');
      // 保護者ページ（本体の記録があるときに表示）
      await pg.evaluate(() => localStorage.setItem('hokagoEigo.state', JSON.stringify({ v: 1, settings: {}, episodes: {}, items: {}, flags: {}, aff: { points: 0 }, log: [] })));
      await pg.goto(BASE + 'addons/parent.html'); await pg.click('#rep'); await pg.waitForSelector('#out table');
      const out = await pg.textContent('#out');
      ok(/授業のあと/.test(out) && /4\/4/.test(out), '保護者ページに授業のあとの記録');
      ok(await pg.evaluate(async () => { const B = await import('./backup.js'); return !!JSON.parse(B.exportText()).extra['hokagoEigo.afterClass']; }), '保存ファイルに授業のあとの記録が入る');
      ok(errs.length === 0, '復習まわり：エラーなし ' + errs.join('|'));
      await ctx.close();
    }
    // 中3：作文・英検・読解＆リスニングの回
    {
      const pg = await b.newPage({ viewport: { width: 375, height: 700 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
      await pg.addInitScript(() => { window.__said = []; const v = { seq(items) { window.__said.push(items.map(x => x.speaker + '|' + x.text)); }, play() {}, stop() {} }; Object.defineProperty(window, 'HokagoVoice', { get: () => v, set() {} }); });
      await pg.goto(BASE + 'addons/after-class.html'); await pg.waitForSelector('[data-grade]');
      await pg.click('[data-grade="3"]');
      for (const m of [8, 9, 12, 1, 2]) { await pg.click(`[data-month="${m}"]`); ok(await pg.locator('.list button:disabled').count() === 0, `中3 ${m}月：未対応の回がない`); }
      for (const [m, no] of [[8, 29], [9, 32], [9, 36], [9, 38], [12, 55], [2, 73]]) {
        await pg.click(`[data-month="${m}"]`); await pg.click(`[data-s="${sess(3, 'regular', no)}"]`);
        const r = await solve(pg, true);
        ok(/問中 \d+問 正解/.test(r), `中3 第${no}回 ${r}`); await pg.click('#result [data-quit]');
      }
      // 聞き取り：最初は英文を出さず、音を流す。まちがえると英文が出る
      await pg.click('[data-month="9"]'); await pg.click(`[data-s="${sess(3, 'regular', 37)}"]`);
      ok(/英文は、ヒントか答えのあとで出ます/.test(await pg.textContent('.passage')) && (await pg.evaluate(() => __said.length)) >= 1, '聞き取り：英文を伏せて音を流す');
      const q = Q[await pg.getAttribute('.card[data-q]', 'data-q')];
      await answer(pg, q, true); await pg.waitForSelector('.fb.hint');
      ok(/Question|Mio|Sora|Ms\. Brown|Sorry|Did|The|You/.test(await pg.textContent('.passage')) && !/英文は、ヒント/.test(await pg.textContent('.passage')), '聞き取り：ヒントで英文が出る');
      await pg.click('[data-quit]');
      // 作文：チェックが足りないと「もう少し」で、点数に入らない
      await pg.click('[data-month="8"]'); await pg.click(`[data-s="${sess(3, 'regular', 30)}"]`);
      for (;;) { const qq = Q[await pg.getAttribute('.card[data-q]', 'data-q')]; if (qq.t === 'write') { await answer(pg, qq, true); break; } await answer(pg, qq, false); await pg.click('[data-next]'); }
      ok(/もう少し/.test(await pg.textContent('#fb')), '作文：チェックが足りないと「もう少し」');
      await pg.fill('#wr', 'x').catch(() => {}); ok(await pg.getAttribute('#wr', 'readonly') !== null, '作文：くらべたあとは書いた文が残る');
      ok(errs.length === 0, '中3の新しい形：エラーなし ' + errs.join('|'));
      await pg.close();
    }
    // 全単元の全問が画面で解けること
    const pg = await b.newPage(); await pg.goto(BASE + 'addons/after-class.html'); await pg.waitForSelector('[data-s]');
    const bad = await pg.evaluate(() => {
      const out = [];
      for (const u of D.units) for (const q of u.questions) {
        run = { s: 0, id: 't', label: '', qs: [q], i: 0, ok: 0, miss: [] }; ask();
        if (q.t === 'write') {
          view.querySelector('[data-compare]').click(); view.querySelectorAll('[data-chk]').forEach(c => { c.checked = true; }); view.querySelector('[data-wdone]').click();
        } else if (q.t === 'order') {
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
