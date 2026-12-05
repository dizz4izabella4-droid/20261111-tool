// 読み上げ録音：ブラウザの中で声を作る係（Web Worker）。
// 公開サイトなど、server.py が無いときに index.html から使う。
// 声の作り方は tools/build_voices.py（Python の kokoro-onnx）に合わせている：
//   - 声の配合：各声のスタイル表を割合で足す（build_voices.py の VOICES。voices.json に写してある）
//   - スタイル行：音素の数 n のとき n-1 行目（kokoro-onnx と同じ。kokoro-js の既定は n 行目なので差し替える）
//   - 音素が 510 を超えたら区切りで分けて読み、文末 0.25 秒・句の切れ目 0.1 秒の無音でつなぐ
//   - 前後の無音を切る（librosa の trim と同じ計算。top_db 60）
// モデルは Hugging Face の onnx-community/Kokoro-82M-v1.0-ONNX を初回だけ読み込み、ブラウザに保存される。
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const VOICE_URL = n => `https://huggingface.co/${MODEL}/resolve/main/voices/${n}.bin`;
const VOICE_CACHE = 'hokagoEigo.textToVoice.voices';   // 同じサイトの他作品とかぶらない名前
const SR = 24000;
const MAX_PHONEMES = 510;
const SENTENCE_MARKS = '.!?…', CLAUSE_MARKS = ',;:';
const SENTENCE_PAUSE = 0.25, CLAUSE_PAUSE = 0.1;

let tts = null, Tensor = null, tokenize = null, lastPhonemes = '';
const styles = {};   // 話者 → Float32Array(510*256)

async function voiceData(name) {
  const url = VOICE_URL(name);
  let cache = null;
  try { cache = await caches.open(VOICE_CACHE); const hit = await cache.match(url); if (hit) return new Float32Array(await hit.arrayBuffer()); } catch (e) { /* 保存できない環境 */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`声のデータを読めません：${name}（${res.status}）`);
  const buf = await res.arrayBuffer();
  if (cache) { try { await cache.put(url, new Response(buf.slice(0))); } catch (e) { /* 容量不足など */ } }
  return new Float32Array(buf);
}

async function blend(spec) {
  let out = null;
  for (const [name, w] of spec) {
    const v = await voiceData(name);
    if (!out) out = new Float32Array(v.length);
    if (v.length !== out.length) throw new Error(`声のデータの大きさが違います：${name}`);
    for (let i = 0; i < v.length; i++) out[i] += w * v[i];
  }
  return out;
}

// ---- 音素の分け方（kokoro_onnx/chunker.py と同じ） ----
const BOUNDARIES = [/(?<=[.!?…])\s+/, /(?<=[,;:])\s+/, /\s+/];
function* atoms(ph, max, level = 0) {
  if (ph.length <= max) { if (ph) yield ph; return; }
  for (let i = level; i < BOUNDARIES.length; i++) {
    const pieces = ph.split(BOUNDARIES[i]);
    if (pieces.length > 1) { for (const p of pieces) yield* atoms(p.trim(), max, i + 1); return; }
  }
  for (let s = 0; s < ph.length; s += max) yield ph.slice(s, s + max);
}
function pack(lengths, limit) {
  const out = []; let start = 0, size = 0;
  lengths.forEach((len, i) => {
    const cand = i === start ? len : size + 1 + len;
    if (cand > limit && i > start) { out.push([start, i]); start = i; size = len; } else size = cand;
  });
  if (lengths.length) out.push([start, lengths.length]);
  return out;
}
function splitPhonemes(ph, max = MAX_PHONEMES) {
  const a = [...atoms(ph.trim(), max)];
  if (!a.length) return [];
  const lens = a.map(x => x.length), fewest = pack(lens, max).length;
  let lo = Math.max(...lens), hi = max;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (pack(lens, mid).length <= fewest) hi = mid; else lo = mid + 1; }
  return pack(lens, lo).map(([s, e]) => a.slice(s, e).join(' '));
}
function pauseAfter(ph) {
  const m = ph.trimEnd().slice(-1);
  return SENTENCE_MARKS.includes(m) ? SENTENCE_PAUSE : CLAUSE_MARKS.includes(m) ? CLAUSE_PAUSE : 0;
}

// ---- 前後の無音を切る（kokoro_onnx/trim.py = librosa.effects.trim と同じ） ----
function trim(y, topDb = 60, frameLength = 2048, hop = 512) {
  const n = y.length, half = frameLength >> 1;
  const frames = 1 + Math.floor(n / hop);
  const rms = new Float64Array(frames);
  // 先頭と末尾に frameLength/2 の 0 を足した信号を、hop ずつずらして二乗平均
  const sq = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sq[i + 1] = sq[i] + y[i] * y[i];
  let max = 0;
  for (let f = 0; f < frames; f++) {
    const a = Math.max(0, f * hop - half), b = Math.min(n, f * hop - half + frameLength);
    rms[f] = Math.sqrt(Math.max(0, sq[b] - sq[a]) / frameLength);
    if (rms[f] > max) max = rms[f];
  }
  const amin = 1e-10, ref = 10 * Math.log10(Math.max(amin, max * max));
  let first = -1, last = -1;
  for (let f = 0; f < frames; f++) {
    const db = 10 * Math.log10(Math.max(amin, rms[f] * rms[f])) - ref;
    if (db > -topDb) { if (first < 0) first = f; last = f; }
  }
  if (first < 0) return y.subarray(0, 0);
  return y.subarray(first * hop, Math.min(n, (last + 1) * hop));
}

async function infer(ph, style, speed) {
  const { input_ids } = tokenize(ph, { truncation: false });
  const n = input_ids.dims.at(-1) - 2;                       // 前後の区切り記号を除いた音素の数
  if (n <= 0) throw new Error('読める音素がありません');
  const row = Math.min(n, 510) - 1;
  const s = style.slice(row * 256, row * 256 + 256);
  const { waveform } = await tts.model({
    input_ids, style: new Tensor('float32', s, [1, 256]), speed: new Tensor('float32', [speed], [1]),
  });
  return trim(waveform.data);
}

async function create(speaker, text, phonemes, speed) {
  const style = styles[speaker];
  if (!style) throw new Error(`話者がありません：${speaker}`);
  let ph = phonemes;
  if (!ph) { await tts.generate(text, { voice: 'af_heart', speed }); ph = lastPhonemes; }   // af_heart は en-us の指定のため（声は使わない）
  ph = ph.split(/\s+/).filter(Boolean).join(' ');
  const batches = splitPhonemes(ph);
  if (!batches.length) throw new Error(`読める音がありません：${text}`);
  const parts = [];
  for (let i = 0; i < batches.length; i++) {
    parts.push(await infer(batches[i], style, speed));
    if (i < batches.length - 1) { const p = pauseAfter(batches[i]); if (p) parts.push(new Float32Array(Math.floor(p * SR))); }
  }
  const len = parts.reduce((a, p) => a + p.length, 0), out = new Float32Array(len);
  let peak = 0; for (const p of parts) for (let i = 0; i < p.length; i++) { const v = Math.abs(p[i]); if (!(v <= 1e9)) throw new Error('声の計算に失敗しました（数値が壊れています）。「読み込み直す」を押してください'); if (v > peak) peak = v; }
  if (peak < 1e-3) throw new Error('声が無音になりました。「読み込み直す」を押してください');
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function load({ dtype, device, voices }) {
  tts = await KokoroTTS.from_pretrained(MODEL, {
    dtype, device,
    progress_callback: p => { if (p.status === 'progress') postMessage({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total }); },
  });
  const orig = tts.tokenizer;
  tokenize = (s, o) => orig(s, o);
  // generate() は「文字 → 音素 → 番号」のあと generate_from_ids を呼ぶ。音素だけ受け取り、声は上の create で作る。
  tts.tokenizer = s => { lastPhonemes = s; return { input_ids: null }; };
  tts.generate_from_ids = async () => null;
  Tensor = orig('a').input_ids.constructor;
  let i = 0;
  for (const [sp, spec] of Object.entries(voices)) {
    postMessage({ type: 'voices', done: i++, total: Object.keys(voices).length });
    styles[sp] = await blend(spec);
  }
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'load') {
      await load(m);
      postMessage({ type: 'ready', device: m.device });
    } else if (m.type === 'synth') {
      const audio = await create(m.speaker, m.text, m.phonemes, m.speed);
      postMessage({ type: 'audio', id: m.id, audio }, [audio.buffer]);
    }
  } catch (e) {
    postMessage({ type: 'error', id: m.id, error: String(e && e.message || e) });
  }
};
