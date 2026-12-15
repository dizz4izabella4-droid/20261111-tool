// 架空のサンプル。本物の gen.js と同じく、G・MODS・KISO を const で置く。
let n1 = 0, n2 = 0, n3 = 0;
const G = {
  add: L => { n1++; const a = n1 % 12, b = L; return { q: `${a} + ${b} = ?`, a: a + b, h: 'たす。', e: `${a}+${b}=${a + b}。` }; },
  div: L => { n2++; const b = n2 % 3; return { q: `6 ÷ ${b} = ?`, a: 6 / b, h: 'わる。', e: `6÷${b}=${6 / b}。` }; },
  dec: L => ({ q: '0.1 + 0.2 = ?', a: 0.3, h: '小数点をそろえる。', e: `答えは ${0.1 + 0.2}。` }),
  bad: L => { if (L === 3) throw new Error('L3 は未作成'); return { q: `□ = ${L}`, a: undefined, h: '', e: '' }; }
};
const MODS = [["add", "たし算"], ["div", "わり算"], ["dec", "小数"], ["bad", "作りかけ"]];
const KISO = [{ id: "k1", name: "2の段", gen: () => { n3++; const a = n3 % 9 + 1; return { q: `${a} × 2 = ?`, a: a * 2 + (a === 7 ? 1 : 0), h: '2の段。', e: '' }; } }];
