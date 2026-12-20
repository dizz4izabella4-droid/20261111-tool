// 予定を決めよう・聞き取りの原因ボタン・単語の逆向き の確認。ヘッドレス Chromium。  node hokago-eigo/tests/stage2.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 9290 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/hokago-eigo/`;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mute = () => { window.HokagoVoice = { seq: (i, r, d) => d && setTimeout(d, 5), play() { return false; }, stop() {}, ready: Promise.resolve() }; };
// 正しい選び方：カレンダー（R.v）と今の段階から答えを決める
async function playPlan(pg, wrongOnce) {
  let missed = false;
  for (let k = 0; k < 40; k++) {
    const st = await pg.evaluate(() => {
      if (R.step === 'done') return { done: true };
      if (R.step === 'final') return { final: R.v.final.split(' '), fixed: R.fixed };
      const v = R.v; let want;
      if (R.step === 'askDay') { const d = v.days.find(d => !R.asked.has(d.day)); want = R.opts.findIndex(o => o.d === d); }
      else if (R.step === 'decideDay') want = R.opts.findIndex(o => o.k === (R.day.you ? 'sorry' : 'great'));
      else if (R.step === 'time') want = R.opts.findIndex(o => o.t === v.youFrom);
      else if (R.step === 'agree') want = R.opts.findIndex(o => o.k === 'ok');
      return { step: R.step, want, n: R.opts.length };
    });
    if (st.done) return;
    if (st.final) {
      for (const w of st.final.slice(st.fixed)) await pg.locator('[data-word]').filter({ hasText: new RegExp('^' + w.replace(/[.?]/g, '\\$&') + '$') }).first().click();
      await pg.click('[data-send]'); continue;
    }
    if (wrongOnce && !missed && st.step === 'time') { missed = true; await pg.click(`[data-o="${(st.want + 1) % st.n}"]`); ok(await pg.isVisible('.fb.ng'), '予定：まちがえるとカレンダーの指摘'); }
    await pg.click(`[data-o="${st.want}"]`);
  }
}
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const b = await chromium.launch();
  try {
    for (const [name, viewport] of [['PC', { width: 1280, height: 800 }], ['スマホ', { width: 375, height: 667 }]]) {
      const ctx = await b.newContext({ viewport });
      const pg = await ctx.newPage(); await pg.addInitScript(mute);
      const errs = []; pg.on('pageerror', e => errs.push(String(e)));
      await pg.goto(BASE + '#/learn'); await pg.click('a[href="addons/plan-talk.html"]'); await pg.waitForSelector('[data-sc]');
      const n = await pg.locator('[data-sc]').count();
      ok(n === 5, `${name} 予定：場面が5つ`);
      for (let i = 0; i < n; i++) {
        await pg.click(`[data-sc="${i}"]`); await playPlan(pg, i === 0);
        ok(await pg.isVisible('#done'), `${name} 予定：場面${i + 1} 予定が決まる`);
        await pg.click('#done ~ .row [data-home]');
      }
      // 聞き返しと字幕なし
      await pg.click('[data-subs="0"]'); await pg.click('[data-sc="0"]');
      ok(/字幕なし/.test(await pg.textContent('.log')), `${name} 予定：字幕なしで相手の英文を伏せる`);
      await pg.click('[data-repeat]'); ok(await pg.evaluate(() => R.rep === 1 && R.log.at(-2).en === 'Could you say that again?'), `${name} 予定：聞き返すと言い直す`);
      await playPlan(pg, false); await pg.click('#done ~ .row [data-home]');
      await pg.reload(); await pg.waitForSelector('[data-sc]');
      ok(/字幕なしでクリア/.test(await pg.textContent('[data-sc="0"]')) && /聞き返し 1回/.test(await pg.textContent('[data-sc="0"]')), `${name} 予定：記録が残る`);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} 予定：横にはみ出さない`);
      // 単語クエストの逆向き
      await pg.goto(BASE + 'addons/vocab-quest.html'); await pg.waitForSelector('.choice-btn');
      await pg.selectOption('#dir-sel', 'je'); await pg.waitForSelector('.choice-btn');
      const word = await pg.textContent('#quiz-word');
      ok(/[ぁ-んァ-ン一-龥]/.test(word) && /英語で言うと/.test(await pg.textContent('#quiz-pos')), `${name} 単語：意味から英語を選ぶ`);
      const en = await pg.evaluate(() => deck[qIdx].w);
      await pg.locator('.choice-btn').filter({ hasText: new RegExp('^' + en + '$') }).first().click();
      ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('hokagoEigo.vocabQuest.v1')).recalled.length === 1), `${name} 単語：英語で思い出せた数を記録`);
      ok(await pg.textContent('#recall-num') === '1', `${name} 単語：数を表示`);
      await pg.reload(); await pg.waitForSelector('.choice-btn');
      ok(await pg.inputValue('#dir-sel') === 'je', `${name} 単語：向きを覚えている`);
      ok(errs.length === 0, `${name}：エラーなし ${errs.join('|')}`);
      await ctx.close();
    }
    // 会話の「？わからない」：つまずきの原因と、字幕を隠して聞き直す
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { window.speechSynthesis && (speechSynthesis.speak = u => setTimeout(() => u.onend && u.onend(), 20)); });
    await pg.goto(BASE + '#/ep/e01-guitar'); await pg.waitForSelector('[data-act="help"]', { timeout: 15000 });
    await pg.locator('[data-act="help"]').nth(2).click(); await pg.waitForSelector('.box.cause');
    ok(await pg.locator('[data-act="cause"]').count() === 3, '会話：原因のボタンが3つ');
    await pg.click('[data-act="cause"][data-c="word"]');
    ok(await pg.evaluate(() => document.getElementById('hb-words').classList.contains('focus')) && /知らない単語/.test(await pg.textContent('#cause-tip')), '会話：知らない単語→ことばに案内');
    await pg.click('[data-act="cause"][data-c="meaning"]');
    ok(await pg.evaluate(() => document.getElementById('hb-meaning').classList.contains('focus')), '会話：意味→意味に案内');
    ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('hokagoEigo.state')).episodes['e01-guitar'].causes.word === 1), '会話：原因を記録');
    await pg.click('[data-act="help-nosub"]');
    ok(await pg.locator('#line-l3 [data-act="reveal"]').count() === 1, '会話：字幕を隠して聞き直す');
    await pg.click('#line-l3 [data-act="reveal"]');
    ok(await pg.locator('#line-l3 .en-big').count() === 1, '会話：押すと英文が出る');
    ok(errs.length === 0, '会話：エラーなし ' + errs.join('|'));
  } finally { await b.close(); srv.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exit(fail ? 1 : 0);
})();
