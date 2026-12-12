const KEY = 'hokagoEigo.mioGreeting';

function localDate(now) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function calendarDay(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const [y, m, d] = date.split('-').map(Number);
  const utc = new Date(0);
  utc.setUTCFullYear(y, m - 1, d);
  utc.setUTCHours(0, 0, 0, 0);
  return utc.toISOString().slice(0, 10) === date ? utc.getTime() / 86400000 : NaN;
}

// Calendar dates are converted to UTC ordinals only after extracting local fields.
// This keeps midnight and daylight-saving changes independent of elapsed hours.
export function pickMioGreeting(now, state, data) {
  const date = localDate(now), h = now.getHours();
  const time = h >= 5 && h < 10 ? 'morning' : h < 17 && h >= 10 ? 'daytime' : h >= 17 && h < 22 ? 'evening' : 'night';
  const days = state ? calendarDay(date) - calendarDay(state.lastVisitDate) : NaN;
  const category = state === null ? 'first_visit' : days >= 7 ? 'away_7plus' : days >= 2 ? 'away_2to6' : days === 0 ? 'same_day' : time;
  const lines = Array.isArray(data?.lines) ? data.lines : [];
  let pool = lines.filter(l => l.category === category);
  if (!pool.length) pool = lines.filter(l => l.category === time);
  if (!pool.length) return null;
  if (pool.length >= 2) pool = pool.filter(l => l.id !== state?.lastLineId);
  const line = pool[Math.floor(Math.random() * pool.length)];
  return { line, newState: { lastVisitDate: date, lastLineId: line.id } };
}

export function visitMioGreeting(now, data) {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    const state = saved && Number.isFinite(calendarDay(saved.lastVisitDate)) && typeof saved.lastLineId === 'string' ? saved : null;
    const result = pickMioGreeting(now, state, data);
    if (result) localStorage.setItem(KEY, JSON.stringify(result.newState));
    return result;
  } catch {
    return pickMioGreeting(now, null, data);
  }
}

// Owns only the new home greeting. Existing chat and lesson audio stay separate.
export function createMioGreeting(data, changed) {
  let used = false, line = null, timer = null, audio = null, speaker = false;
  function close() {
    clearTimeout(timer);
    if (audio) { audio.onerror = null; audio.pause(); audio.removeAttribute('src'); audio.load(); }
    audio = null; line = null; speaker = false;
    const root = document.querySelector('#mio');
    if (root?.classList.contains('mio-greeting-host')) {
      root.classList.remove('mio-greeting-host');
      document.querySelector('#sheet-root').before(root);
    }
    document.querySelector('.mio-greeting-slot')?.remove();
  }
  function play() {
    const current = audio;
    if (!current) return;
    try {
      Promise.resolve(current.play()).then(() => {
        if (audio === current) { speaker = false; changed(); }
      }).catch(e => {
        if (audio === current) { speaker = e.name === 'NotAllowedError'; changed(); }
      });
    } catch { speaker = false; changed(); }
  }
  return {
    get active() { return !!line; },
    close,
    show() {
      if (used) return;
      used = true;
      const result = visitMioGreeting(new Date(), data);
      if (!result) return;
      line = result.line;
      const slot = document.createElement('div');
      slot.className = 'mio-greeting-slot';
      document.querySelector('#view').prepend(slot);
      timer = setTimeout(() => { close(); changed(); }, 8000);
      if (typeof line.voice === 'string' && line.voice.trim()) {
        const current = audio = new Audio(line.voice);
        current.onerror = () => {
          if (audio === current) { audio = null; speaker = false; changed(); }
        };
        play();
      }
    },
    attach(root) {
      if (!line) return;
      const slot = document.querySelector('.mio-greeting-slot');
      if (!slot) return;
      slot.append(root);
      root.classList.add('mio-greeting-host');
      const bubble = document.createElement('div');
      bubble.className = 'mio-greeting';
      bubble.setAttribute('role', 'status');
      const text = document.createElement('button');
      text.type = 'button'; text.className = 'mio-greeting-text';
      text.setAttribute('aria-label', `${line.en} ${line.ja}（閉じる）`);
      const en = document.createElement('span');
      en.lang = 'en'; en.className = 'en'; en.textContent = line.en;
      const ja = document.createElement('small');
      ja.lang = 'ja'; ja.textContent = line.ja;
      text.append(en, ja); bubble.append(text);
      bubble.onclick = () => { close(); changed(); };
      if (speaker) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'mio-greeting-speaker';
        button.textContent = '🔊'; button.setAttribute('aria-label', 'あいさつの音声を再生');
        button.onclick = e => { e.stopPropagation(); play(); };
        bubble.append(button);
      }
      root.prepend(bubble);
    }
  };
}
