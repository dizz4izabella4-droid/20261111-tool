// 架空のサンプル。本物と同じく window.AFTER_GEN に出題の関数を置く。
(function () {
  let c = 0;
  window.AFTER_GEN = {
    moji: () => { c++; return { q: `x = ${c % 5} のとき、2x の値は?`, a: 2 * (c % 5), h: '代入する。', e: '2 × x を計算する。' }; },
    empty: () => null
  };
})();
