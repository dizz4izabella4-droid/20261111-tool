// 小窓のミオの暮らし。content/life.json に従って、利用者の端末の時刻・曜日・月に合わせて過ごす。
// - 表情（していること）をときどき変える。季節の表情もまじる。
// - ときどき英語のひとりごと（吹き出し）。ねている時間は言わない。
// - 久しぶりに来たら「おかえり」などの一言。
// 画面の状態（会話の再生中・小窓を開いている・タブが裏）は hooks.canAct() で app.js が判断する。

const rand = a => a[Math.floor(Math.random() * a.length)];

export function createLife(data, hasFace, hooks) {
  if (!data || !Array.isArray(data.slots)) return null;
  let timer = null, ticks = 0, lastMurmur = '', lastFace = '';

  function slotAt(d = new Date()) {
    const h = d.getHours(), wd = d.getDay(), weekend = wd === 0 || wd === 6;
    const inHours = s => s.from <= s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to;
    const dayOk = s => s.days === 'all' || (s.days === 'weekend') === weekend;
    return data.slots.find(s => dayOk(s) && inHours(s)) || data.slots.find(inHours) || data.slots[0];
  }
  function seasonFaces(d = new Date()) {
    const m = d.getMonth() + 1;
    return (data.seasons || []).find(s => s.months.includes(m))?.faces || [];
  }
  function face(slot = slotAt()) {
    let pool = slot.faces.filter(hasFace);
    if (!slot.asleep && Math.random() < 0.2) pool = seasonFaces().filter(hasFace).concat(pool.slice(0, 1));
    if (pool.length > 1) pool = pool.filter(f => f !== lastFace);
    lastFace = rand(pool) || 'idle';
    return lastFace;
  }
  function murmur(slot = slotAt()) {
    let pool = (slot.murmurs || []).filter(m => m.en && m.en !== lastMurmur);
    if (!pool.length) return null;
    const m = rand(pool); lastMurmur = m.en;
    return m;
  }
  // 前回見てから何時間たったかで、戻ってきたときの一言を選ぶ
  function returnLine(hoursAway) {
    if (!(hoursAway >= 0)) return null;
    return (data.returns || []).find(r => hoursAway >= r.minHours) || null;
  }
  function tick() {
    timer = setTimeout(tick, 18000 + Math.random() * 17000);
    if (!hooks.canAct()) return;
    ticks++;
    const slot = slotAt();
    hooks.slot(slot);
    // 3回に1回くらい、ひとりごと
    const m = !slot.asleep && ticks % 3 === 0 && Math.random() < 0.8 ? murmur(slot) : null;
    if (m) hooks.murmur(m);
    else hooks.setFace(face(slot));
  }
  return {
    slotAt, face, murmur, returnLine,
    get asleep() { return !!slotAt().asleep; },
    wake: data.wake || null,
    start() { if (!timer) timer = setTimeout(tick, 15000); },
    stop() { clearTimeout(timer); timer = null; }
  };
}
