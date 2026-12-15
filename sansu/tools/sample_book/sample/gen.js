// 架空のサンプル。本物と同じく G・MODS・KISO を const で置く。
let n = 0;
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const G = {
  add: L => { n++; return { q: `${n} + ${L} = ?`, a: n + L, h: 'たす。', e: `【解き方】\n① ${n} に ${L} をたす。\n\n② 答えは ${n + L}。` }; },
  pick: L => { const a = R(1, 3); return { q: `${a} は奇数ですか?`, a: a % 2 ? 0 : 1, mc: ['はい', 'いいえ'], h: '2 でわってみる。', e: '' }; }
};
const MODS = [["add", "たし算"], ["pick", "えらぶ"]];
const KISO = [{ id: "k0", name: "作りかけ", gen: () => { throw new Error('まだ無い'); } }];
