// 放課後さんすう「今日の学習」：技能の階段（小学校の計算 → 中1 数と式）
// 1つの技能 = 例題の手順・穴埋め・4段ヒント・一手の理由・よくある誤答（種類つき）・図 を持つ問題を作る関数。
// 設計の考え方は data/specialist-research.json（完成例題 → 穴埋め → 自力 → まぜる → 日をあけて確かめる）。
// 問題はすべてオリジナル。数値は毎回変わる。答えは1つの数（整数・小数・分数）。
(function () {
  "use strict";
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nz = (a, b) => { let v; do { v = R(a, b) } while (!v); return v };
  const pick = a => a[R(0, a.length - 1)];
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), lcm = (a, b) => a / gcd(a, b) * b;
  const ms = n => n < 0 ? "−" + (-n) : String(n);
  const P = n => n < 0 ? "(−" + (-n) + ")" : String(n);
  const Ps = n => n < 0 ? "(−" + (-n) + ")" : "(+" + n + ")";
  const tm = n => (n < 0 ? " − " : " + ") + Math.abs(n);
  const cx = (a, v = "x") => (a < 0 ? "−" : "") + (Math.abs(a) === 1 ? "" : Math.abs(a)) + v;
  const tcx = (a, v = "x") => (a < 0 ? " − " : " + ") + (Math.abs(a) === 1 ? "" : Math.abs(a)) + v;
  const dec = v => String(Math.round(v * 1000) / 1000).replace(/^-/, "−");
  const fr = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : (n / g) + "/" + (d / g) };
  // 手順：t の「#」に b が入る（穴埋めでは # が空欄になる）。b がない手順は穴埋めにならない
  const S = (t, b, vs) => ({ t, b, vs });
  // よくある誤答：v=その答え、type=誤答の種類、msg=声かけ、pre=戻る技能（type が prerequisite のとき）
  const T = (v, type, msg, pre) => ({ v, type, msg, pre });

  const SK = {};
  const add = o => { SK[o.id] = o };

  /* ========== 小学校 ========== */
  add({ id: "e_add", stage: "小", name: "くり上がり・くり下がり", method: "10のまとまりを作ってたす・ひく", pre: [],
    why: { q: "一の位をたして10をこえたら、どうする？", c: ["十の位に1くり上げる", "そのまま2けたで書く", "10をすてる"], a: 0 },
    gen() {
      if (Math.random() < .55) {
        let a, b; do { a = R(14, 78); b = R(6, 39) } while (a % 10 + b % 10 < 10 || a + b > 120 || b === 10 - a % 10);
        const up = 10 - a % 10, rest = b - up, s = a + b;
        return { q: `${a} + ${b} = ?`, a: s,
          steps: [S(`${a} から、ちょうど ${a + up} まではあと #`, up, 1), S(`${b} を ${up} と # に分ける`, rest, 1), S(`${a + up} に のこりの ${rest} をたして #`, s, 2)],
          hints: ["一の位どうしをたすと10をこえるかな？", "数直線で、まず ちょうどの10（" + (a + up) + "）まで進もう", `最初の一手：${a} + ${up} = ${a + up}`, `${a} + ${up} = ${a + up}、${a + up} + ${rest} = ${s}。答えは ${s}`],
          traps: [T(s - 10, "execution", "くり上がりの1をわすれたかも。一の位が10をこえたら、十の位に1ふえるよ。"), T(a - b, "strategy_choice", "たし算の問題だよ。記号（＋）をもう一度見てみよう。")],
          vis: { type: "line", min: Math.floor(a / 10) * 10 - 2, max: Math.ceil(s / 10) * 10 + 2, start: a, hops: [up, rest] } };
      }
      let a, b; do { a = R(21, 95); b = R(6, 49) } while (a % 10 === 0 || a % 10 >= b % 10 || b >= a || a - b < 3);
      const down = a % 10, rest = b - down, s = a - b;
      return { q: `${a} − ${b} = ?`, a: s,
        steps: [S(`${a} から ${down} ひくと、ちょうど #`, a - down, 1), S(`${b} を ${down} と # に分ける`, rest, 1), S(`${a - down} から のこりの ${rest} をひいて #`, s, 2)],
        hints: ["一の位どうしで ひけるかな？ひけないときは十の位から借りる", "数直線で、まず ちょうどの10（" + (a - down) + "）までもどろう", `最初の一手：${a} − ${down} = ${a - down}`, `${a} − ${down} = ${a - down}、${a - down} − ${rest} = ${s}。答えは ${s}`],
        traps: [T(s + 10, "execution", "くり下がりで十の位を1へらすのをわすれたかも。"), T(a + b, "strategy_choice", "ひき算の問題だよ。記号（−）をもう一度見てみよう。")],
        vis: { type: "line", min: Math.floor(s / 10) * 10 - 2, max: Math.ceil(a / 10) * 10 + 2, start: a, hops: [-down, -rest] } };
    } });

  add({ id: "e_mul", stage: "小", name: "かけ算（九九と2けた×1けた）", method: "分けてかける", pre: ["e_add"],
    why: { q: "23×4 を 20×4 と 3×4 に分けるのはなぜ？", c: ["九九で計算できる形にするため", "答えを大きくするため", "順番を入れかえるため"], a: 0 },
    gen() {
      if (Math.random() < .4) {
        const a = R(3, 9), b = R(3, 9);
        return { q: `${a} × ${b} = ?`, a: a * b,
          steps: [S(`${a} が ${b} こ分。${a}の段を思い出す`), S(`${a} × ${b - 1} = # に、もう ${a} をたす`, a * (b - 1), 1), S(`${a * (b - 1)} + ${a} = #`, a * b, 2)],
          hints: [`${a} が いくつ分かな？`, `ブロックを ${b} 列ならべて数えよう`, `最初の一手：${a} × ${b - 1} = ${a * (b - 1)}（1つ前の九九）`, `${a} × ${b} = ${a * b}`],
          traps: [T(a + b, "representation", "たし算になっているよ。「×」は「いくつ分」。"), T(a * b + a, "execution", "九九がひとつずれたかも。" + a + "の段をとなえてみよう。"), T(a * b - a, "execution", "九九がひとつずれたかも。" + a + "の段をとなえてみよう。")],
          vis: { type: "blocks", rows: b, cols: a } };
      }
      const t = R(1, 4), o = R(1, 9), a = t * 10 + o, b = R(2, 9);
      return { q: `${a} × ${b} = ?`, a: a * b,
        steps: [S(`${a} を ${t * 10} と ${o} に分ける`), S(`${t * 10} × ${b} = #`, t * 10 * b, 1), S(`${o} × ${b} = #`, o * b, 2), S(`${t * 10 * b} + ${o * b} = #`, a * b, 3)],
        hints: [`${a} は 十の位と一の位に分けられるね`, `${a} を「${t * 10}」と「${o}」の2つのかたまりにしてかけよう`, `最初の一手：${t * 10} × ${b} = ${t * 10 * b}`, `${t * 10 * b} + ${o * b} = ${a * b}`],
        traps: [T(t * 10 * b + o, "execution", "一の位にもかけるのをわすれたかも。"), T(t * b * 10 + o * b - 10, "execution", "くり上がりを確かめよう。"), T(a + b, "representation", "たし算になっているよ。")],
        vis: { type: "split", a, b, t: t * 10, o } };
    } });

  add({ id: "e_div", stage: "小", name: "わり算（九九でわる）", method: "かけ算の逆を考える", pre: ["e_mul"],
    why: { q: `わり算 24 ÷ 6 の答えを見つけるには？`, c: ["6 × □ = 24 の □ をさがす", "24 × 6 を計算する", "24 − 6 を計算する"], a: 0 },
    gen() {
      const b = R(2, 9), k = R(2, 12), a = b * k;
      return { q: `${a} ÷ ${b} = ?`, a: k,
        steps: [S(`${b} × □ = ${a} になる □ をさがす`), S(`${b} の段で ${a} になるのは ${b} × #`, k, 1), S(`答えは #`, k, 1)],
        hints: [`${a} を ${b} こずつ分けると、何組できる？`, `ブロックを ${b} こずつの列にならべよう`, `最初の一手：${b} の段をとなえて ${a} をさがす`, `${b} × ${k} = ${a} なので ${a} ÷ ${b} = ${k}`],
        traps: [T(a - b, "representation", "ひき算になっているよ。わり算は「何こずつ分けられるか」。"), T(a * b, "representation", "かけ算になっているよ。わり算はかけ算の逆。"), T(k + 1, "execution", "九九を1つずらして確かめてみよう。"), T(k - 1, "execution", "九九を1つずらして確かめてみよう。")],
        vis: { type: "blocks", rows: k, cols: b, note: `${b}こずつ ${k}列` } };
    } });

  add({ id: "e_dec", stage: "小", name: "小数のたし算・かけ算", method: "小数点をそろえる・整数にしてもどす", pre: ["e_mul"],
    why: { q: "1.2 × 3 を 12 × 3 = 36 と計算したあと、どうする？", c: ["小数点を1つ左にずらして 3.6", "そのまま 36", "小数点を右にずらして 360"], a: 0 },
    gen() {
      if (Math.random() < .5) {
        const a = R(11, 89), b = R(11, 89), s = a + b; // 十分の一
        return { q: `${dec(a / 10)} + ${dec(b / 10)} = ?`, a: s / 10,
          steps: [S(`小数点の位置をそろえて、0.1 が何こか考える：${a} こと ${b} こ`), S(`${a} + ${b} = #（0.1 が # こ）`, s, 1), S(`小数点をつけて #`, s / 10, 2)],
          hints: ["小数点の位置をそろえて、たてに書こう", "0.1 が何こ分かで考えると、整数のたし算になる", `最初の一手：${a} + ${b} = ${s}`, `0.1 が ${s} こなので ${dec(s / 10)}`],
          traps: [T(s, "execution", "小数点をつけわすれたかも。"), T(s / 100, "execution", "小数点の位置を確かめよう。")],
          vis: { type: "none" } };
      }
      const a = R(11, 49), b = R(2, 9), s = a * b;
      return { q: `${dec(a / 10)} × ${b} = ?`, a: s / 10,
        steps: [S(`小数点をとって ${a} × ${b} を計算する：#`, s, 1), S(`もとの小数は小数点の下が1けた。だから答えも1けたもどして #`, s / 10, 2)],
        hints: ["小数点をいったん取って、整数のかけ算にしよう", "小数点の下が何けたあるか数えておこう", `最初の一手：${a} × ${b} = ${s}`, `${s} の小数点を1けたもどして ${dec(s / 10)}`],
        traps: [T(s, "execution", "小数点をもどしわすれたかも。"), T(s / 100, "execution", "もどすけた数は、もとの小数の小数点の下のけた数と同じ。")],
        vis: { type: "none" } };
    } });

  add({ id: "e_frac", stage: "小", name: "分数の大きさ（約分）", method: "分子と分母を同じ数でわる", pre: ["e_div"],
    why: { q: "分子と分母を同じ数でわっても大きさが変わらないのはなぜ？", c: ["同じ大きさを、まとめ直して数えただけだから", "数が小さくなるから", "分母だけが変わるから"], a: 0 },
    gen() {
      let n, d, g; do { d = R(4, 12); n = R(1, d - 1); g = gcd(n, d) } while (g === 1);
      const k = pick([...Array(g).keys()].map(i => i + 1).filter(x => x > 1 && g % x === 0)), n2 = n / k, d2 = d / k;
      return { q: `${n}/${d} = □/${d2}　□ にあてはまる数は？`, a: n2,
        steps: [S(`分母が ${d} から ${d2} になった。÷ #`, k, 1), S(`分子も同じ数でわる：${n} ÷ ${k} = #`, n2, 2)],
        hints: ["分母がどう変わったかを見よう", "帯の図で、同じ大きさになる分け方をくらべよう", `最初の一手：${d} ÷ ${d2} = ${k}`, `分子も ${k} でわって ${n2}。${n}/${d} = ${n2}/${d2}`],
        traps: [T(n, "execution", "分子もわるのをわすれたかも。分母と分子は同じ数でわる。"), T(n - (d - d2), "representation", "ひき算ではなく、同じ数でわる（まとめ直す）よ。")],
        vis: { type: "frac", bars: [[n, d], [n2, d2]] } };
    } });

  add({ id: "e_fadd", stage: "小", name: "分母がちがう分数のたし算・ひき算", method: "通分してからたす・ひく", pre: ["e_frac"],
    why: { q: "1/2 + 1/3 をするとき、まず分母をそろえるのはなぜ？", c: ["同じ大きさの「1こ分」にそろえないと数えられないから", "分母をたすため", "答えを小さくするため"], a: 0 },
    gen() {
      let b, d; do { b = R(2, 6); d = R(2, 6) } while (b === d);
      const a = R(1, b - 1), c = R(1, d - 1), L = lcm(b, d), sub = Math.random() < .4 && a / b > c / d;
      const A = a * L / b, C = c * L / d, top = sub ? A - C : A + C;
      return { q: `${a}/${b} ${sub ? "−" : "+"} ${c}/${d} = ?（分数で答えよう）`, a: top / L, s: fr(top, L),
        steps: [S(`分母 ${b} と ${d} をそろえる。そろえた分母は #`, L, 1), S(`${a}/${b} = #/${L}`, A, 1), S(`${c}/${d} = #/${L}`, C, 2), S(`${A} ${sub ? "−" : "+"} ${C} = # なので ${fr(top, L)}`, top, 3)],
        hints: ["分母がちがうね。そのままでは たせないよ", "帯の図で、両方を同じ細かさに切りそろえよう", `最初の一手：${b} と ${d} の最小公倍数は ${L}`, `${A}/${L} ${sub ? "−" : "+"} ${C}/${L} = ${top}/${L}${fr(top, L) !== top + "/" + L ? " = " + fr(top, L) : ""}`],
        traps: [T((sub ? a - c : a + c) / (sub ? Math.abs(b - d) : b + d), "prerequisite", "分母どうしも計算したかも。分数は「1こ分の大きさ（分母）」をそろえてから分子を数えるよ。", "e_frac"), T((sub ? a - c : a + c) / L, "execution", "分子もそろえた分母に合わせて変えよう（" + a + "/" + b + " = " + A + "/" + L + "）。")],
        vis: { type: "frac", bars: [[a, b], [c, d], [A, L], [C, L]] } };
    } });

  add({ id: "e_pct", stage: "小", name: "割合（もとにする量）", method: "もとにする量を1（100%）とする", pre: ["e_dec"],
    why: { q: "割合の問題で、まず「もとにする量」を決めるのはなぜ？", c: ["%は、もとにする量を100としたときの大きさだから", "計算を速くするため", "答えを整数にするため"], a: 0 },
    gen() {
      const base = pick([200, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000]), p = pick([10, 20, 25, 30, 40, 50, 60, 75]), v = base * p / 100;
      if (Math.random() < .5) return { q: `${base}円の ${p}% は何円？`, a: v, s: v + "円",
        steps: [S(`もとにする量は ${base}円（これが 100%）`), S(`${p}% を小数にすると #`, p / 100, 1), S(`${base} × ${dec(p / 100)} = #`, v, 2)],
        hints: ["「〜の」の前にあるのが、もとにする量", "帯の図：全体が100%。そのうち " + p + "% はどこまで？", `最初の一手：${p}% = ${dec(p / 100)}`, `${base} × ${dec(p / 100)} = ${v}（円）`],
        traps: [T(base * p, "representation", "% を小数（÷100）にしていないかも。"), T(base - v, "interpretation", "それは「引いたあと」の金額。問題は「" + p + "% は何円」だよ。")],
        vis: { type: "bar", p, base } };
      return { q: `${v}円は ${base}円の 何% ？`, a: p, s: p + "%",
        steps: [S(`もとにする量は ${base}円`), S(`${v} ÷ ${base} = #（割合を小数で）`, p / 100, 1), S(`100 をかけて %にする：#`, p, 2)],
        hints: ["「〜の何%」の「〜」が、もとにする量", "帯の図：" + base + "円を100%として、" + v + "円はどこまで？", `最初の一手：${v} ÷ ${base}`, `${v} ÷ ${base} = ${dec(p / 100)} → ${p}%`],
        traps: [T(p / 100, "interpretation", "小数のまま。%にするには100をかけよう。"), T(Math.round(base / v * 100), "representation", "わる順番が逆かも。もとにする量でわるよ。")],
        vis: { type: "bar", p, base } };
    } });

  /* ========== 中1 ========== */
  add({ id: "c_pm_add", stage: "中1", name: "正負の数のたし算・ひき算", method: "数直線で右へ・左へ動く", pre: ["e_add"],
    why: { q: "「−(−3)」が「+3」になるのはなぜ？", c: ["ひくことは、反対の数をたすことと同じだから", "マイナスが2つで消えるきまりだから（理由はない）", "3が大きいから"], a: 0 },
    gen() {
      const a = nz(-9, 9), b = nz(-9, 9), sub = Math.random() < .45, mv = sub ? -b : b, s = a + mv;
      return { q: `${ms(a)} ${sub ? "−" : "+"} ${Ps(b)} = ?`, a: s,
        steps: [sub ? S(`ひき算は、ひく数の符号を変えてたす：${ms(a)} + ${Ps(-b)}`) : S(`${ms(a)} の場所から出発する`), S(`${mv > 0 ? "右" : "左"}へ # 動く`, Math.abs(mv), 1), S(`着いたところは #`, s, 1)],
        hints: [sub ? "ひき算は「ひく数の符号を変えてたす」に直せるよ" : "数直線のどこから出発する？", "数直線で、+ なら右、− なら左へ動こう", `最初の一手：${sub ? `${ms(a)} + ${Ps(-b)} に直す` : `${ms(a)} から ${mv > 0 ? "右" : "左"}へ ${Math.abs(mv)}`}`, `${ms(a)}${mv > 0 ? " + " : " − "}${Math.abs(mv)} = ${ms(s)}`],
        traps: [T(a - mv, "execution", "動く向きが反対かも。" + (sub ? "ひき算は符号を変えてたすよ。" : "")), T(-s, "execution", "答えの符号を確かめよう。数直線で0より右？左？"), T(Math.abs(a) + Math.abs(b), "prerequisite", "符号を無視して大きさだけたしたかも。", "e_add")],
        vis: { type: "line", min: Math.min(a, s, 0) - 2, max: Math.max(a, s, 0) + 2, start: a, hops: [mv], zero: true } };
    } });

  add({ id: "c_pm_mul", stage: "中1", name: "正負の数のかけ算・わり算", method: "符号を先に決めてから計算", pre: ["c_pm_add", "e_div"],
    why: { q: "(−3) × (−4) の答えの符号は？その理由は？", c: ["＋。負の数が偶数こだから", "−。マイナスがあるから", "＋。大きいほうの符号だから"], a: 0 },
    gen() {
      if (Math.random() < .5) {
        const a = nz(-9, 9), b = nz(-9, 9), v = a * b, neg = (a < 0) + (b < 0);
        return { q: `${P(a)} × ${P(b)} = ?`, a: v,
          steps: [S(`負の数は ${neg} こ → 答えの符号は ${neg % 2 ? "−" : "＋"}`), S(`大きさは ${Math.abs(a)} × ${Math.abs(b)} = #`, Math.abs(v), 1), S(`符号をつけて #`, v, 2)],
          hints: ["まず負の数がいくつあるか数えよう", "符号の表：同じ符号どうし→＋、ちがう符号→−", `最初の一手：答えの符号は ${neg % 2 ? "−" : "＋"}`, `${ms(v)}`],
          traps: [T(-v, "execution", "符号が反対。負の数が何こあるか数え直そう。"), T(a + b, "strategy_choice", "たし算になっているよ。")],
          vis: { type: "none" } };
      }
      const b = nz(-9, 9), k = nz(-9, 9), a = b * k;
      return { q: `${P(a)} ÷ ${P(b)} = ?`, a: k,
        steps: [S(`符号を先に：${(a < 0) === (b < 0) ? "同じ符号 → ＋" : "ちがう符号 → −"}`), S(`大きさは ${Math.abs(a)} ÷ ${Math.abs(b)} = #`, Math.abs(k), 1), S(`符号をつけて #`, k, 2)],
        hints: ["わり算も、かけ算と同じ符号のきまり", "符号と大きさを分けて考えよう", `最初の一手：答えの符号は ${k < 0 ? "−" : "＋"}`, `${ms(k)}`],
        traps: [T(-k, "execution", "符号が反対。同じ符号なら＋、ちがえば−。"), T(a * b, "representation", "かけ算になっているよ。")],
        vis: { type: "none" } };
    } });

  add({ id: "c_mix", stage: "中1", name: "四則の混じった計算・累乗", method: "計算の順番（累乗→×÷→＋−）", pre: ["c_pm_mul"],
    why: { q: "5 − 2 × 3 で、先に 2 × 3 を計算するのはなぜ？", c: ["かけ算はたし算・ひき算より先にするきまりだから", "左から順に計算するから", "数が小さいから"], a: 0 },
    gen() {
      if (Math.random() < .5) {
        const a = nz(-9, 12), b = nz(-6, 6), c = nz(-6, 6), v = a - b * c;
        return { q: `${ms(a)} − ${P(b)} × ${P(c)} = ?`, a: v,
          steps: [S(`かけ算が先：${P(b)} × ${P(c)} = #`, b * c, 1), S(`${ms(a)} − ${P(b * c)} = #`, v, 2)],
          hints: ["どこから計算するか、先に決めよう", "かけ算の部分に下線を引いてみよう", `最初の一手：${P(b)} × ${P(c)} = ${ms(b * c)}`, `${ms(a)} − ${P(b * c)} = ${ms(v)}`],
          traps: [T((a - b) * c, "strategy_choice", "左から計算したかも。かけ算が先だよ。"), T(a + b * c, "execution", "ひく数の符号を確かめよう。")],
          vis: { type: "none" } };
      }
      const a = R(2, 5), kind = R(0, 1), b = nz(-9, 9), base = kind ? -(a * a) : a * a, v = base + b;
      return { q: `${kind ? "−" + a + "²" : "(−" + a + ")²"}${tm(b)} = ?`, a: v,
        steps: [S(kind ? `−${a}² は ${a}×${a} に − をつける：#` : `(−${a})² は (−${a})×(−${a})：#`, base, 1), S(`${ms(base)}${tm(b)} = #`, v, 2)],
        hints: ["2乗するのは、どこまで？かっこがあるかないかを見よう", kind ? `−${a}² は「−(${a}×${a})」` : `(−${a})² は「(−${a})×(−${a})」`, `最初の一手：${kind ? "−" + a + "²" : "(−" + a + ")²"} = ${ms(base)}`, `${ms(base)}${tm(b)} = ${ms(v)}`],
        traps: [T(-base + b, "execution", kind ? "−" + a + "² は、" + a + "だけを2乗して − をつけるよ。" : "(−" + a + ")² は負の数どうしのかけ算なので＋。")],
        vis: { type: "none" } };
    } });

  add({ id: "c_sub", stage: "中1", name: "式に数を代入する", method: "文字に数を入れる（負の数はかっこ）", pre: ["c_mix"],
    why: { q: "x = −3 を 2x に入れるとき、かっこをつけるのはなぜ？", c: ["2×(−3) と、かけ算だとはっきりさせるため", "見た目をきれいにするため", "答えを＋にするため"], a: 0 },
    gen() {
      const a = nz(-6, 6), b = nz(-9, 9), x = nz(-5, 5), v = a * x + b;
      return { q: `x = ${ms(x)} のとき、${cx(a)}${tm(b)} の値は？`, a: v,
        steps: [S(`x のところに ${P(x)} を入れる：${ms(a)} × ${P(x)}${tm(b)}`), S(`かけ算が先：${ms(a)} × ${P(x)} = #`, a * x, 1), S(`${ms(a * x)}${tm(b)} = #`, v, 2)],
        hints: [`${cx(a)} は「${ms(a)} × x」のこと`, `x を ${P(x)} に置きかえた式を書いてみよう`, `最初の一手：${ms(a)} × ${P(x)} = ${ms(a * x)}`, `${ms(a * x)}${tm(b)} = ${ms(v)}`],
        traps: [T(-a * x + b, "execution", "負の数をかけるときの符号を確かめよう。"), T(a + x + b, "representation", cx(a) + " は「" + ms(a) + "×x」。たし算ではないよ。")],
        vis: { type: "none" } };
    } });

  add({ id: "c_lin", stage: "中1", name: "文字式の計算（同類項・かっこ）", method: "x の項どうし・数どうしをまとめる", pre: ["c_sub"],
    why: { q: "3x + 2 + 4x で、3x と 4x はまとめられるのに 2 とはまとめられないのはなぜ？", c: ["文字の部分がちがう（x の項と数の項）から", "2 が小さいから", "まとめてもよいが、きまりで分ける"], a: 0 },
    gen() {
      if (Math.random() < .5) {
        const a = nz(-7, 7), b = nz(-9, 9), c = nz(-7, 7), d = nz(-9, 9); if (a + c === 0 || b + d === 0) return SK.c_lin.gen();
        const askX = Math.random() < .5;
        return { q: `${cx(a)}${tm(b)}${tcx(c)}${tm(d)} をまとめたとき、${askX ? "x の係数" : "数の項"}は？`, a: askX ? a + c : b + d,
          steps: [S(`x の項：${cx(a)}${tcx(c)} = ${cx(a + c)}（係数 #）`, a + c, 1), S(`数の項：${ms(b)}${tm(d)} = #`, b + d, 2)],
          hints: ["x がついている項と、数だけの項に分けよう", "x の項に○、数の項に△をつけてみよう", `最初の一手：${cx(a)}${tcx(c)} = ${cx(a + c)}`, `まとめると ${cx(a + c)}${tm(b + d)}`],
          traps: [T(askX ? a + c + b + d : b + d + a + c, "representation", "x の項と数の項をいっしょにしたかも。"), T(askX ? a - c : b - d, "execution", "符号ごとたそう。")],
          vis: { type: "none" } };
      }
      const m = pick([-4, -3, -2, 2, 3, 4, 5]), a = nz(-6, 6), b = nz(-9, 9), askX = Math.random() < .5;
      return { q: `${m < 0 ? "−" + (-m) : m}(${cx(a)}${tm(b)}) を計算したとき、${askX ? "x の係数" : "数の項"}は？`, a: askX ? m * a : m * b,
        steps: [S(`${ms(m)} を かっこの中の両方にかける`), S(`${ms(m)} × ${cx(a)} = ${cx(m * a)}（係数 #）`, m * a, 1), S(`${ms(m)} × ${P(b)} = #`, m * b, 2)],
        hints: ["かっこの外の数は、中の全部の項にかかる", "矢印を2本かいて、2つの項にかけよう", `最初の一手：${ms(m)} × ${cx(a)} = ${cx(m * a)}`, `${cx(m * a)}${tm(m * b)}`],
        traps: [askX ? T(a, "execution", "x の項にもかけよう。") : T(b, "execution", "数の項にもかけよう。"), T(askX ? -m * a : -m * b, "execution", "負の数をかけると符号が変わるよ。")],
        vis: { type: "none" } };
    } });

  add({ id: "c_eq1", stage: "中1", name: "方程式の解き方（基本）", method: "てんびん：両辺に同じことをする", pre: ["c_lin"],
    why: { q: "3x + 2 = 11 で、両辺から 2 をひいてよいのはなぜ？", c: ["てんびんの両側から同じ重さをとっても、つり合ったままだから", "2 がじゃまだから", "左側だけひけばよいから"], a: 0 },
    gen() {
      if (Math.random() < .6) {
        const a = R(2, 7), x = nz(-6, 9), b = nz(-12, 12), c = a * x + b;
        return { q: `${cx(a)}${tm(b)} = ${ms(c)}　x は？`, a: x,
          steps: [S(`両辺から ${ms(b)} を${b > 0 ? "ひく" : "たす（−" + (-b) + " をひく）"}：${cx(a)} = #`, c - b, 1), S(`両辺を ${a} でわる：x = #`, x, 2), S(`確かめ：${a} × ${P(x)}${tm(b)} = ${ms(c)} ✓`, undefined, 3)],
          hints: ["x を ひとりにしたい。じゃまなのはどれ？", "てんびんの図：両側に同じことをすれば、つり合ったまま", `最初の一手：両辺から ${ms(b)} を${b > 0 ? "ひく" : "とりのぞく（" + (-b) + " をたす）"}`, `${cx(a)} = ${ms(c - b)}、x = ${ms(x)}`],
          traps: [T((c + b) / a, "execution", "数を移すとき、符号を変え忘れたかも。"), T(c - b, "execution", "最後に x の係数 " + a + " でわろう。"), T(c / a - b, "strategy_choice", "わる前に、まず数の項を移そう。")].filter(t => Number.isFinite(t.v)),
          vis: { type: "balance", frames: [[`${cx(a)}${tm(b)}`, ms(c)], [cx(a), ms(c - b)], ["x", ms(x)]] } };
      }
      const a = R(3, 9), x = nz(-6, 8); let c = R(1, a - 1); const b = nz(-12, 12), d = a * x + b - c * x; if (!d) return SK.c_eq1.gen();
      return { q: `${cx(a)}${tm(b)} = ${cx(c)}${tm(d)}　x は？`, a: x,
        steps: [S(`両辺から ${cx(c)} をひく：${cx(a - c)}${tm(b)} = ${ms(d)}`), S(`両辺から ${ms(b)} をとる：${cx(a - c)} = #`, d - b, 1), S(`両辺を ${a - c} でわる：x = #`, x, 2)],
        hints: ["x の項を片方に、数をもう片方に集めよう", "てんびんの図：両側から同じものをとる", `最初の一手：両辺から ${cx(c)} をひく`, `${cx(a - c)} = ${ms(d - b)}、x = ${ms(x)}`],
        traps: [T((d + b) / (a - c), "execution", "移項で符号を変え忘れたかも。"), T((d - b) / (a + c), "execution", "x の項を移すときも符号が変わるよ。")].filter(t => Number.isFinite(t.v) && t.v !== x),
        vis: { type: "balance", frames: [[`${cx(a)}${tm(b)}`, `${cx(c)}${tm(d)}`], [`${cx(a - c)}${tm(b)}`, ms(d)], [cx(a - c), ms(d - b)], ["x", ms(x)]] } };
    } });

  // 中1の後半2段は「授業のあとに」の出題（after-class-gen.js）を手順に分けて使う
  function fromAG(name, extra) {
    const p = window.AFTER_GEN[name]();
    const lines = String(p.e).split("【ポイント】")[0].split("\n").filter(l => /^[①-⑧]/.test(l)).map(l => l.replace(/^[①-⑧]\s*/, ""));
    const steps = lines.map((t, i) => S(t, undefined, i + 1));
    // 最後の手順の答えを穴にする（x = 5 / 5（人）など）
    const last = steps.length - 1, ans = String(p.a).replace("-", "−");
    const re = new RegExp("(x = |= )" + ans.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![0-9.])");
    if (last >= 0 && re.test(steps[last].t)) { steps[last].t = steps[last].t.replace(re, "$1#"); steps[last].b = p.a }
    const point = (String(p.e).split("【ポイント】")[1] || "").trim();
    return { q: p.q, a: p.a, s: p.s, steps, hints: [p.h, extra.pic, "最初の一手：" + (lines[0] || ""), lines.join(" → ") + (point ? "（" + point + "）" : "")], traps: [], vis: { type: "none" } };
  }
  add({ id: "c_eq2", stage: "中1", name: "かっこ・小数・分数の方程式", method: "かっこを外す・10倍する・分母をはらう", pre: ["c_eq1", "e_fadd"],
    why: { q: "0.3x + 1.2 = 0.9 を解くとき、両辺を10倍するのはなぜ？", c: ["小数をなくして整数の方程式にするため", "x を10倍の大きさにするため", "左辺だけ10倍すればよいから"], a: 0 },
    gen() { return fromAG(pick(["kakko", "bunsu"]), { pic: "まず式の形を見る：かっこ？小数？分数？それぞれ「整数のふつうの形」に直す一手がある" }) } });
  add({ id: "c_word", stage: "中1", name: "文章題を方程式で解く", method: "求めるものを x とおき、等しい関係を式にする", pre: ["c_eq1"],
    why: { q: "文章題で、まず何を x とおく？", c: ["問題が「求めなさい」と言っているもの", "問題に出てくるいちばん大きい数", "わからないので適当に決める"], a: 0 },
    gen() { return fromAG(pick(["daikin", "kabusoku", "nenrei", "hayasa", "iroiro"]), { pic: "線分図や表に、わかっている数と x を書きこんでから式にしよう" }) } });

  const LADDER = ["e_add", "e_mul", "e_div", "e_dec", "e_frac", "e_fadd", "e_pct", "c_pm_add", "c_pm_mul", "c_mix", "c_sub", "c_lin", "c_eq1", "c_eq2", "c_word"];

  /* ========== チャレンジ（応用・少しだけ） ========== */
  const CH = {
    base: { name: "割合の基準をそろえる", gen() {
      const p = pick([10, 20, 25, 40, 50]), up = pick([10, 20, 25, 50]), v = (100 - p) * (100 + up) / 100;
      return { q: `ある品物を ${p}% 引きにし、その値段からさらに ${up}% 上げた。最終の値段は、もとの値段の何% ？`, a: v, s: v + "%",
        look: { q: "まず何に注目する？", c: ["2回の%は、もとにする量がちがう", "引いて上げるので、差し引き " + (up - p > 0 ? "+" : "") + ms(up - p) + "% と考える", "数字の大きいほう"], a: 0 },
        hints: ["1回目と2回目で、100% にしている値段はちがう", "もとの値段を100（または1）として、倍率でかけよう", `最初の一手：${p}% 引き → ${dec((100 - p) / 100)} 倍`, `${dec((100 - p) / 100)} × ${dec((100 + up) / 100)} = ${dec(v / 100)} → ${v}%`],
        check: { q: "答えを確かめるには？", c: ["もとの値段を100円などにして、実際に計算してみる", "答えが100%に近いからよしとする", "見直さない"], a: 0 },
        traps: [T(100 - p + up, "strategy_choice", "%をそのまま足し引きしたかも。2回目の基準は「引いたあとの値段」だよ。")] };
    } },
    counter: { name: "反例さがし", gen() {
      const it = pick([
        { claim: "x² は いつも x より大きい", c: ["x = 1/2", "x = 3", "x = 10"], a: 0, why: "(1/2)² = 1/4 で、1/2 より小さい" },
        { claim: "2つの数をかけると、いつも もとの数より大きくなる", c: ["0.5 × 4", "3 × 4", "10 × 2"], a: 0, why: "0.5 × 4 = 2 で、4 より小さい" },
        { claim: "負の数から負の数をひくと、いつも負の数になる", c: ["(−2) − (−5)", "(−5) − (−2)", "(−3) − (−3)・(−1) − (−0.5)"], a: 0, why: "(−2) − (−5) = 3 で正の数" },
        { claim: "奇数と奇数をたすと、いつも奇数になる", c: ["3 + 5", "2 + 4", "1 + 2"], a: 0, why: "3 + 5 = 8 で偶数" }]);
      return { q: `「${it.claim}」は正しい？　正しくないことを示す例（反例）を選ぼう`, mc: it.c, a: it.a, s: it.c[it.a],
        look: { q: "まず何に注目する？", c: ["「いつも」と書いてある → 1つでも成り立たない例があれば正しくない", "ふつうの数で何回か確かめれば正しい", "問題の数字の大きさ"], a: 0 },
        hints: ["「いつも」は、1つでも例外があればくずれる", "0、負の数、分数、1 など、はしっこの数を試そう", "最初の一手：小さい数や分数を入れてみる", it.why],
        check: { q: "反例を見つけたあと、どう確かめる？", c: ["その例を実際に計算して、主張と合わないことを見る", "ほかの例でも合うか探す", "見つけたらおわり"], a: 0 }, traps: [] };
    } },
    pattern: { name: "小さい場合から規則を見つける", gen() {
      const k = pick([3, 4, 5]), n = R(8, 20), v = (k - 1) * n + 1;
      const shape = k === 3 ? "三角形" : k === 4 ? "正方形" : "五角形";
      return { q: `マッチぼうで${shape}を横に1つずつつなげて並べる（となりと1本を共有）。${shape}を ${n} こ並べるとき、マッチぼうは何本？`, a: v, s: v + "本",
        look: { q: "まず何に注目する？", c: ["1こ・2こ・3このときの本数と、1こ増えると何本増えるか", `${n} こを全部かいて数える`, "1こ分の本数 × " + n], a: 0 },
        hints: ["1こ、2こ、3このときを表にしよう", `表：1こ→${k}本、2こ→${2 * k - 1}本、3こ→${3 * k - 2}本`, `最初の一手：1こ増えるごとに ${k - 1} 本ずつ増える`, `最初の1本 + ${k - 1} × ${n} = ${v}（本）`],
        check: { q: "式を確かめるには？", c: ["n = 1, 2, 3 を入れて、表の本数と合うか見る", "答えが大きいのでよしとする", "見直さない"], a: 0 },
        traps: [T(k * n, "strategy_choice", "共有している辺を2回数えたかも。1こ増えると何本増える？")] };
    } }
  };

  window.SP_SKILLS = { SK, LADDER, CH };
})();
