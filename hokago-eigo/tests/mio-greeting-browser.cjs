// Uses the app's existing Playwright setup. Optional CHROME_PATH / MIO_SCREENSHOT_DIR.
// node hokago-eigo/tests/mio-greeting-browser.cjs
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/mio-greetings.json')));
let pass = 0, fail = 0;
const check = (name, condition) => { if (condition) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } };
const PORT = 9000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}/hokago-eigo/`;
const initAudio = mode => {
  const NativeAudio = window.Audio;
  window.__greetingPlays = 0; window.__greetingPauses = 0;
  window.Audio = function (src) {
    if (!src?.endsWith('mio-greeting-test.mp3')) return new NativeAudio(src);
    const audio = {
      play() {
        window.__greetingPlays++;
        if (mode === 'blocked' && window.__greetingPlays === 1) return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
        if (mode === 'missing') { queueMicrotask(() => audio.onerror?.()); return Promise.reject(new DOMException('missing', 'NotSupportedError')); }
        if (mode === 'delayed') return new Promise((resolve, reject) => { window.__rejectGreeting = reject; });
        return Promise.resolve();
      },
      pause() { window.__greetingPauses++; }, removeAttribute() {}, load() {}
    };
    window.__greetingAudio = audio;
    return audio;
  };
};
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch(BASE)).ok) break; } catch {}
      await new Promise(r => setTimeout(r, 100));
    }
    browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
    const errors = [];
    async function pageFor({ width = 390, height = 844, mode, input, hash = '', storage } = {}) {
      const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'Asia/Tokyo', reducedMotion: 'reduce', colorScheme: 'light' });
      if (mode) await ctx.addInitScript(initAudio, mode);
      if (storage) await ctx.addInitScript(storage);
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      if (input) await page.route('**/content/mio-greetings.json', r => r.fulfill({ json: input }));
      await page.clock.install({ time: new Date('2026-12-12T12:00:00+09:00') });
      await page.clock.pauseAt(new Date('2026-12-12T12:00:01+09:00'));
      await page.goto(BASE + hash);
      await page.waitForSelector('.ep-card, #ep-main, .g-row');
      return page;
    }
    const bubble = p => p.locator('.mio-greeting');
    async function noOverlap(page) {
      return page.evaluate(() => {
        const b = document.querySelector('.mio-greeting').getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight &&
          [...document.querySelectorAll('button, a[href]')].filter(el => !el.closest('#mio')).every(el => {
            const r = el.getBoundingClientRect();
            return !r.width || !r.height || r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
          });
      });
    }
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const p = await pageFor({ width, height });
      await bubble(p).waitFor();
      check(`${width}x${height}: English and smaller Japanese`, await p.locator('.mio-greeting-text').evaluate(el => el.querySelector('[lang=en]').textContent === '(placeholder first_visit)' && el.querySelector('[lang=ja]').textContent === '(placeholder first_visit)' && parseFloat(getComputedStyle(el.querySelector('small')).fontSize) < parseFloat(getComputedStyle(el.querySelector('.en')).fontSize)));
      check(`${width}x${height}: no button overlap or clipping`, await noOverlap(p));
      check(`${width}x${height}: bubble attached to Mio`, await p.locator('#mio').evaluate(el => el.parentElement.className === 'mio-greeting-slot' && !!el.querySelector('.mio-face') && getComputedStyle(el).position === 'relative'));
      check(`${width}x${height}: empty voice has no speaker`, await p.locator('.mio-greeting-speaker').count() === 0);
      if (process.env.MIO_SCREENSHOT_DIR) {
        fs.mkdirSync(process.env.MIO_SCREENSHOT_DIR, { recursive: true });
        await p.screenshot({ path: path.join(process.env.MIO_SCREENSHOT_DIR, `home-${width}x${height}.png`) });
      }
      await p.locator('.mio-greeting-text').click();
      check(`${width}x${height}: tap closes without opening chat`, await bubble(p).count() === 0 && await p.locator('.mio-panel').count() === 0);
      await p.locator('[data-go="#/map"]').click(); await p.waitForSelector('.g-row');
      await p.locator('.nav [data-go="#/"]').click(); await p.waitForSelector('.ep-card');
      check(`${width}x${height}: does not repeat on home navigation`, await bubble(p).count() === 0);
      await p.context().close();
    }
    {
      const p = await pageFor(); await bubble(p).waitFor();
      await p.clock.runFor(7999);
      check('still visible before 8 seconds', await bubble(p).count() === 1);
      await p.clock.runFor(1);
      check('closes automatically at 8 seconds', await bubble(p).count() === 0);
      await p.reload(); await bubble(p).waitFor();
      check('next page load uses same_day', (await bubble(p).innerText()).includes('(placeholder same_day)'));
      await p.locator('.rec .ep-card').first().click(); await p.waitForSelector('#ep-main');
      check('lesson navigation removes greeting and reserved row', await bubble(p).count() === 0 && await p.locator('.mio-greeting-slot').count() === 0);
      await p.clock.runFor(8000);
      check('greeting stays absent during lesson', await bubble(p).count() === 0);
      await p.context().close();
    }
    {
      const p = await pageFor({ hash: '#/ep/e01-guitar' });
      check('direct lesson load does not show or save greeting', await bubble(p).count() === 0 && await p.evaluate(() => localStorage.getItem('hokagoEigo.mioGreeting')) === null);
      await p.locator('.nav [data-go="#/"]').click(); await bubble(p).waitFor();
      check('first home visit after lesson shows greeting', true);
      await p.context().close();
    }
    for (const storage of [
      () => { Storage.prototype.getItem = () => { throw Error('denied'); }; },
      () => { Storage.prototype.setItem = () => { throw Error('full'); }; }
    ]) {
      const p = await pageFor({ storage }); await bubble(p).waitFor();
      check('storage failure shows first_visit without crashing', (await bubble(p).innerText()).includes('(placeholder first_visit)'));
      await p.context().close();
    }
    {
      const p = await pageFor({ input: { version: 1, lines: [] } });
      check('empty data shows nothing', await bubble(p).count() === 0);
      await p.context().close();
    }
    const voiced = { ...data, lines: data.lines.map(l => ({ ...l, voice: 'audio/c/mio-greeting-test.mp3' })) };
    for (const mode of ['ok', 'blocked', 'missing', 'delayed']) {
      const p = await pageFor({ mode, input: voiced }); await bubble(p).waitFor();
      check(`${mode}: voice attempted once automatically`, await p.evaluate(() => window.__greetingPlays) === 1);
      if (mode === 'blocked') {
        await p.locator('.mio-greeting-speaker').waitFor();
        await p.locator('.mio-greeting-speaker').click();
        await p.waitForFunction(() => !document.querySelector('.mio-greeting-speaker'));
        check('speaker tap plays once and keeps bubble open', await p.evaluate(() => window.__greetingPlays) === 2 && await bubble(p).count() === 1);
        // A file error arriving after a policy rejection removes the retry button.
        await p.evaluate(() => window.__greetingAudio.onerror());
        check('late file error leaves text only', await p.locator('.mio-greeting-speaker').count() === 0 && await bubble(p).count() === 1);
      } else if (mode === 'missing') {
        check('failed file leaves text only without error message', await p.locator('.mio-greeting-speaker').count() === 0 && (await bubble(p).innerText()).trim() === '(placeholder first_visit)\n(placeholder first_visit)');
      } else {
        check(`${mode}: no speaker initially`, await p.locator('.mio-greeting-speaker').count() === 0);
      }
      await p.locator('.rec .ep-card').first().click(); await p.waitForSelector('#ep-main');
      if (mode === 'delayed') await p.evaluate(() => window.__rejectGreeting(new DOMException('blocked', 'NotAllowedError')));
      check(`${mode}: lesson has no greeting or continuing audio`, await bubble(p).count() === 0 && (mode === 'missing' || mode === 'blocked' || await p.evaluate(() => window.__greetingPauses) === 1));
      await p.context().close();
    }
    {
      const p = await pageFor({ width: 390, input: { ...data, lines: data.lines.map(l => ({ ...l, en: l.en.repeat(10), ja: l.ja.repeat(10) })) } });
      await bubble(p).waitFor();
      check('long replacement lines wrap without covering buttons', await noOverlap(p));
      await p.context().close();
    }
    check('no page errors', errors.length === 0);
    assert.equal(errors.length, 0, errors.join('\n'));
  } catch (e) { fail++; console.log('FAIL exception', e.stack); }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(`PASS ${pass} / FAIL ${fail}`); process.exitCode = fail ? 1 : 0;
})();
