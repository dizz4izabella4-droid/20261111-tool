// 日本語の文 → Kokoro の音素（ブラウザ版）。
// サーバー版が使う misaki 0.7.4 の ja.py（JAG2P。Apache-2.0、https://github.com/hexgrad/misaki）を JavaScript に写したもの。
// 違い：形態素解析は fugashi＋unidic-lite の代わりに kuromoji.js（IPADIC）を使う。数字の読み（num2kana）は同じ規則で書き直した。
// 読みの辞書（約 18MB）は初めて日本語を読むときに jsDelivr から読み込む（ブラウザが保存する）。
(function () {
  const KUROMOJI = 'https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/build/kuromoji.js';
  const DICT = 'https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/';
  const HERE = new URL('.', document.currentScript ? document.currentScript.src : location.href).href;
  let ready = null, tokenizer = null, TABLE = null, WORDS = null;

  const SUTEGANA = new Set('ゃゅょぁぃぅぇぉ');
  const ODORI = new Set('〃々ゝゞヽ');
  const EXT = ['ㇰク', 'ㇱシ', 'ㇲス', 'ㇳト', 'ㇴヌ', 'ㇵハ', 'ㇶヒ', 'ㇷフ', 'ㇸヘ', 'ㇹホ', 'ㇺム', 'ㇻラ', 'ㇼリ', 'ㇽル', 'ㇾレ', 'ㇿロ'];

  function loadScript(src) {
    return new Promise((ok, ng) => {
      const s = document.createElement('script'); s.src = src;
      s.onload = ok; s.onerror = () => ng(new Error('日本語の部品（kuromoji）を読めません'));
      document.head.appendChild(s);
    });
  }
  async function loadWords() {
    const res = await fetch(HERE + 'ja-words.txt.gz');
    if (!res.ok) throw new Error('日本語の単語表を読めません');
    const text = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text();
    return new Set(text.split('\n').map(s => s.trim()).filter(Boolean));
  }
  function load() {
    if (!ready) {
      ready = (async () => {
        const [, tbl, words] = await Promise.all([
          window.kuromoji ? null : loadScript(KUROMOJI),
          fetch(HERE + 'hepburn.json').then(r => r.json()),
          loadWords(),
        ]);
        TABLE = tbl.HEPBURN; WORDS = words;
        tokenizer = await new Promise((ok, ng) => kuromoji.builder({ dicPath: DICT }).build((e, t) => e ? ng(new Error('日本語の辞書を読めません')) : ok(t)));
      })();
      ready.catch(() => { ready = null; });
    }
    return ready;
  }

  // ---- 数字の読み（misaki/num2kana.py と同じ規則） ----
  const D = { 0: 'ゼロ', 1: 'いち', 2: 'に', 3: 'さん', 4: 'よん', 5: 'ご', 6: 'ろく', 7: 'なな', 8: 'はち', 9: 'きゅう' };
  function under10000(n) {
    const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10;
    let s = '';
    if (th) s += th === 1 ? 'せん' : th === 3 ? 'さんぜん' : th === 8 ? 'はっせん' : D[th] + 'せん';
    if (h) s += h === 1 ? 'ひゃく' : h === 3 ? 'さんびゃく' : h === 6 ? 'ろっぴゃく' : h === 8 ? 'はっぴゃく' : D[h] + 'ひゃく';
    if (t) s += t === 1 ? 'じゅう' : D[t] + 'じゅう';
    if (o) s += D[o];
    return s;
  }
  function num2kana(str) {
    const digits = str.replace(/^0+(?=\d)/, '');
    if (digits.length > 16) return [...digits].map(c => D[c]).join('');
    let n = BigInt(digits);
    if (n === 0n) return D[0];
    const units = ['', 'まん', 'おく', 'ちょう'];
    let out = '', i = 0;
    while (n > 0n) {
      const part = Number(n % 10000n);
      if (part) out = under10000(part) + units[i] + out;
      n /= 10000n; i++;
    }
    return out;
  }

  function normalize(text) {
    text = text.replace(/[〜～](?=\d)/g, 'から');
    text = text.replace(/(?<=[\u3040-\u30ff])[〜～](?!\d)/g, 'ー');   // 「よ〜」の波線は伸ばす音
    for (const e of EXT) text = text.split(e[0]).join(e[1]);
    text = text.normalize('NFKC');   // 全角英数→半角、半角カナ→全角（mojimoji と同じ結果）
    return (text.match(/\d+|\D+/g) || []).map(t => /^\d+$/.test(t) ? ' ' + num2kana(t) : t).join('');
  }
  const kata2hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const isAscii = s => /^[\x00-\x7f]*$/.test(s);

  // fugashi の char_type に合わせる：辞書にある語とカタカナは 6、記号は 3、そのほかの未知語は 0（読まない）
  function charType(tok) {
    if (tok.word_type === 'KNOWN') return 6;
    const c = tok.surface_form[0] || '';
    if (/[゠-ヿ]/.test(c)) return 6;
    if (/[぀-ゟ]/.test(c)) return 6;
    if (/[\p{L}\p{N}]/u.test(c)) return /[A-Za-z]/.test(c) ? 5 : 2;
    return 3;
  }

  function addDakuten(k) {
    const i = 'かきくけこさしすせそたちつてとはひふへほ'.indexOf(k);
    return i < 0 ? null : 'がぎぐげござじずぜぞだぢづでどばびぶべぼ'[i];
  }
  function single(pk, kk, nk) {
    if (ODORI.has(kk)) {
      if ('ゝヽ'.includes(kk)) return pk || '';
      if ('ゞヾ'.includes(kk)) { if (!pk) return ''; const v = addDakuten(pk); return v ? TABLE[v] : ''; }
      return '';
    }
    if (pk && (pk + kk) in TABLE) return TABLE[pk + kk];
    if (nk && (kk + nk) in TABLE) return '';
    if (nk && SUTEGANA.has(nk)) { if (kk === 'っ') return ''; return (TABLE[kk] || '').slice(0, -1) + TABLE[nk]; }
    if (SUTEGANA.has(kk)) return '';
    if (kk === 'ー') return 'ː';
    if (kk === 'っ') return 'ʔ';
    if (kk === 'ん') {
      const t = TABLE[nk];
      if (t) {
        if ('mpb'.includes(t[0])) return 'm';
        if ('kɡ'.includes(t[0])) return 'ŋ';
        if (['ɲ', 'ʨ', 'ʥ'].some(p => t.startsWith(p))) return 'ɲ';
        if ('ntdɾz'.includes(t[0])) return 'n';
      }
      return 'ɴ';
    }
    return TABLE[kk] || '';
  }
  function romajiWord(w) {
    if (isAscii(w.surface)) return w.surface;
    if (w.type === 3) return [...w.surface].map(c => TABLE[c] ?? c).join('');
    if (w.type !== 6) return '';
    const h = [...w.hira]; let out = '';
    h.forEach((c, i) => { out += single(i > 0 ? h[i - 1] : null, c, i < h.length - 1 ? h[i + 1] : null); });
    return out;
  }
  function romajiTokens(words) {
    const groups = [];
    for (let i = 0; i < words.length;) {
      let z = words.findIndex((w, k) => k > i && w.type !== words[i].type); if (z < 0) z = words.length;
      let j = null;
      for (let k = z; k > i; k--) if (WORDS.has(words.slice(i, k).map(w => w.surface).join(''))) { j = k; break; }
      if (j === null) { groups.push([words[i]]); i++; } else { groups.push(words.slice(i, j)); i = j; }
    }
    const ws = groups.map(g => ({ surface: g.map(w => w.surface).join(''), hira: g.map(w => w.hira).join(''), type: g[0].type }));
    const out = [];
    for (const w of ws) {
      const po = out[out.length - 1], roma = romajiWord(w), tok = { s: roma, sp: false };
      // Python の「x in '...'」は部分文字列の判定（空文字も当てはまる）なので includes で同じにする
      if ('「『«'.includes(w.surface) || '(['.includes(roma)) { if (po) po.sp = true; }
      else if ('」』»'.includes(w.surface) || ']).,?!:'.includes(roma)) { if (po) po.sp = false; tok.sp = true; }
      else if (roma === ' ') tok.sp = false;
      else tok.sp = true;
      out.push(tok);
    }
    return out.map(t => t.s.split('っ').join('') + (t.sp ? ' ' : '')).join('');
  }

  // IPADIC の発音は伸ばす音を「ウ」「イ」のまま書くことがあるので、unidic（サーバー版）と同じ「ー」に寄せる
  const O_ROW = 'おこそとのほもよろごぞどぼぽょぉ', E_ROW = 'えけせてねへめれげぜでべぺぇ', I_ROW = 'いきしちにひみりぎじぢびぴぃ', U_ROW = 'うくすつぬふむゆるぐずづぶぷゅぅ';
  function lengthen(h, keepLast) {
    const a = [...h];
    for (let i = 1; i < a.length; i++) {
      if (keepLast && i === a.length - 1) break;   // 動詞の終わりの「う」（思う・言う）は伸ばさない
      const p = a[i - 1], c = a[i];
      if ((c === 'う' && (O_ROW.includes(p) || U_ROW.includes(p))) || (c === 'い' && (E_ROW.includes(p) || (I_ROW.includes(p) && i === a.length - 1 && !keepLast)))) a[i] = 'ー';
    }
    return a.join('');
  }

  async function g2p(text) {
    await load();
    if (!text) return '';
    const toks = tokenizer.tokenize(normalize(text));
    const words = toks.map((t, k) => {
      const type = charType(t);
      const pron = [t.pronunciation, t.reading].find(x => x && x !== '*') || t.surface_form;
      let hira = kata2hira(pron);
      if (type === 6 && /[\u3040-\u30ff]/.test(hira)) {
        hira = lengthen(hira, t.pos === '動詞');
        // 「弾こ｜う」「ましょ｜う」のように、伸ばす「う」が別の語に分かれたとき
        const prev = k > 0 ? kata2hira(toks[k - 1].pronunciation || toks[k - 1].reading || '') : '';
        if (hira === 'う' && t.pos === '助動詞' && prev && O_ROW.includes(prev.slice(-1))) hira = 'ー';
      }
      return { surface: t.surface_form, hira, type };
    });
    let ps = romajiTokens(words).trim().replace(/\s+/g, ' ').replace(/\(/g, '«').replace(/\)/g, '»');
    ps = ps.replace(/(?<![!",.:;?»—…”]) (?=ʔ)|(?<=ʔ) (?!["«“])/g, '');
    return ps;
  }

  window.JaG2P = { load, g2p, isJapanese: s => /[぀-ヿ㐀-鿿豈-﫿々〆ｦ-ﾟ]/.test(s) };
})();
