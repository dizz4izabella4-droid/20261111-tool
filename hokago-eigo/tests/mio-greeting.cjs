// Standalone selection/storage checks: node hokago-eigo/tests/mio-greeting.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, e.message); }
};
(async () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/mio-greeting.js'), 'utf8');
  const { pickMioGreeting: pick, visitMioGreeting: visit } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/mio-greetings.json'), 'utf8'));
  const now = new Date(2026, 11, 12, 12, 0);
  const state = (date, id = '') => ({ lastVisitDate: date, lastLineId: id });
  const category = (d, s, input = data) => pick(d, s, input)?.line.category;
  check('eight exact placeholders and empty voices', () => {
    assert.equal(data.version, 1); assert.equal(data.lines.length, 8);
    assert.equal(new Set(data.lines.map(l => l.category)).size, 8);
    for (const l of data.lines) {
      assert.equal(l.en, `(placeholder ${l.category})`);
      assert.equal(l.ja, l.en); assert.equal(l.voice, '');
    }
  });
  for (const [date, expected] of [[null, 'first_visit'], ['2026-12-12', 'same_day'], ['2026-12-11', 'daytime'], ['2026-12-10', 'away_2to6'], ['2026-12-06', 'away_2to6'], ['2026-12-05', 'away_7plus'], ['2026-11-01', 'away_7plus']]) {
    check(`visit priority ${date}`, () => assert.equal(category(now, date === null ? null : state(date)), expected));
  }
  for (const [h, m, expected] of [[0, 0, 'night'], [4, 59, 'night'], [5, 0, 'morning'], [9, 59, 'morning'], [10, 0, 'daytime'], [16, 59, 'daytime'], [17, 0, 'evening'], [21, 59, 'evening'], [22, 0, 'night'], [23, 59, 'night']]) {
    check(`local time ${h}:${m}`, () => assert.equal(category(new Date(2026, 11, 12, h, m), state('2026-12-11')), expected));
  }
  check('calendar date changes before 24 hours elapse', () => assert.equal(category(new Date(2026, 11, 12, 0, 1), state('2026-12-11')), 'night'));
  check('month boundary', () => assert.equal(category(new Date(2026, 11, 1, 12), state('2026-11-29')), 'away_2to6'));
  check('year boundary', () => assert.equal(category(new Date(2027, 0, 1, 12), state('2026-12-25')), 'away_7plus'));
  check('leap day', () => assert.equal(category(new Date(2028, 2, 1, 12), state('2028-02-28')), 'away_2to6'));
  check('spring daylight-saving boundary', () => assert.equal(category(new Date(2026, 2, 9, 0, 1), state('2026-03-08')), 'night'));
  check('fall daylight-saving boundary', () => assert.equal(category(new Date(2026, 10, 2, 0, 1), state('2026-11-01')), 'night'));
  check('new state uses local date and picked id without mutating inputs', () => {
    const s = Object.freeze(state('2026-12-11'));
    const result = pick(new Date(2026, 11, 12, 0, 30), s, data);
    assert.deepEqual(result.newState, { lastVisitDate: '2026-12-12', lastLineId: result.line.id });
    assert.equal(s.lastVisitDate, '2026-12-11');
  });
  const extra = { ...data.lines.find(l => l.category === 'same_day'), id: 'same_day_02' };
  const multiple = { lines: [...data.lines, extra] };
  check('no repeat with two lines', () => {
    for (let i = 0; i < 50; i++) assert.equal(pick(now, state('2026-12-12', 'same_day_01'), multiple).line.id, 'same_day_02');
    assert.equal(pick(now, state('2026-12-12', 'same_day_02'), multiple).line.id, 'same_day_01');
  });
  check('single line may repeat', () => assert.equal(pick(now, state('2026-12-12', 'same_day_01'), data).line.id, 'same_day_01'));
  check('random choice stays within category', () => {
    const original = Math.random;
    try {
      Math.random = () => 0; assert.equal(pick(now, state('2026-12-12'), multiple).line.id, 'same_day_01');
      Math.random = () => 0.999; assert.equal(pick(now, state('2026-12-12'), multiple).line.id, 'same_day_02');
    } finally { Math.random = original; }
  });
  check('empty priority category falls back to local time', () => assert.equal(category(now, null, { lines: data.lines.filter(l => l.category !== 'first_visit') }), 'daytime'));
  check('fallback also avoids repeat', () => {
    const daytime = data.lines.find(l => l.category === 'daytime');
    assert.equal(pick(now, state('2026-12-05', daytime.id), { lines: [daytime, { ...daytime, id: 'daytime_02' }] }).line.id, 'daytime_02');
  });
  check('empty fallback returns null', () => assert.equal(pick(now, null, { lines: data.lines.filter(l => l.category === 'night') }), null));
  check('empty or missing data returns null', () => { assert.equal(pick(now, null, { lines: [] }), null); assert.equal(pick(now, null, null), null); });
  check('invalid and future dates use local time', () => {
    for (const date of ['bad', '2026-02-30', '2026-12-13']) assert.equal(category(now, state(date)), 'daytime');
  });
  let saved = {};
  global.localStorage = { getItem: key => saved[key] ?? null, setItem: (key, value) => { saved[key] = value; } };
  check('new key only and state persists', () => {
    saved = { 'hokagoEigo.state': 'existing' };
    assert.equal(visit(now, data).line.category, 'first_visit');
    assert.equal(visit(now, data).line.category, 'same_day');
    assert.equal(saved['hokagoEigo.state'], 'existing');
    assert.deepEqual(JSON.parse(saved['hokagoEigo.mioGreeting']), { lastVisitDate: '2026-12-12', lastLineId: 'same_day_01' });
  });
  check('corrupt saved state behaves as null', () => {
    for (const raw of ['{', 'null', '[]', '{"lastVisitDate":"2026-02-30","lastLineId":"x"}']) {
      saved = { 'hokagoEigo.mioGreeting': raw };
      assert.equal(visit(now, data).line.category, 'first_visit');
    }
  });
  check('read denied behaves as null', () => {
    global.localStorage = { getItem() { throw Error('denied'); } };
    assert.equal(visit(now, data).line.category, 'first_visit');
  });
  check('write denied behaves as null', () => {
    global.localStorage = { getItem: () => JSON.stringify(state('2026-12-12')), setItem() { throw Error('denied'); } };
    assert.equal(visit(now, data).line.category, 'first_visit');
  });
  check('unavailable storage does not throw', () => { delete global.localStorage; assert.equal(visit(now, data).line.category, 'first_visit'); });
  console.log(`PASS ${pass} / FAIL ${fail}`);
  process.exitCode = fail ? 1 : 0;
})();
