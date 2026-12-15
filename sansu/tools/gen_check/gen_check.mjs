#!/usr/bin/env node
// 放課後さんすう：問題の検算機（ローカル補助ツール）
// 注意：入力する JS は自分で管理する信頼済みのローカル出題コードだけを対象にしてください。
// Node.js の vm モジュールは未知のコードを安全に実行できる隔離環境（セキュリティサンドボックス）ではありません。

import fs from 'node:fs';
import vm from 'node:vm';

const USAGE = '使い方: node gen_check.mjs <js>... [--n 2000] [--minkinds 10] [--seed 1] [--out <出力.md>]';
const BAD_DISPLAY_TOKENS = ['undefined', 'NaN', 'Infinity', '[object Object]'];
const FLOAT_ERROR_RE = /\d\.\d*?(?:0{6,}[1-9]|9{6,}\d)/;
const ARITH_RE = /^\s*(\u2212?\d+(?:\.\d+)?)\s*([+\u2212×÷])\s*(\u2212?\d+(?:\.\d+)?)\s*=\s*\?\s*$/;
const ISSUE_ORDER = [
  '例外',
  '形の誤り',
  '答えが数でない',
  '表示の誤り',
  '誤差の表示',
  '答えの食い違い',
];

function fail(code, message) {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

function parsePositiveInt(optName, value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    fail(2, `${optName} は1以上の整数で指定してください`);
  }
  const num = Number(value);
  if (!Number.isSafeInteger(num) || num < 1) {
    fail(2, `${optName} は1以上の整数で指定してください`);
  }
  return num;
}

function parseArgs(argv) {
  const files = [];
  let n = 2000;
  let minkinds = 10;
  let seed = 1;
  let outPath = null;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--n' || arg === '--minkinds' || arg === '--seed' || arg === '--out') {
      if (i + 1 >= argv.length) {
        fail(2, USAGE);
      }
      const val = argv[++i];
      if (arg === '--n') {
        n = parsePositiveInt('--n', val);
      } else if (arg === '--minkinds') {
        minkinds = parsePositiveInt('--minkinds', val);
      } else if (arg === '--seed') {
        seed = parsePositiveInt('--seed', val);
      } else if (arg === '--out') {
        if (val === '') {
          fail(2, USAGE);
        }
        outPath = val;
      }
    } else if (arg.startsWith('-')) {
      fail(2, USAGE);
    } else {
      files.push(arg);
    }
  }

  if (files.length === 0) {
    fail(2, USAGE);
  }

  return { files, n, minkinds, seed, outPath };
}

function errorMessage(err) {
  if (err && typeof err.message === 'string' && err.message.length > 0) {
    return err.message;
  }
  return String(err);
}

function createMulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function parseNumberToken(token) {
  return Number(token.replace('\u2212', '-'));
}

function computeArith(lhs, op, rhs) {
  if (op === '+') return lhs + rhs;
  if (op === '\u2212') return lhs - rhs;
  if (op === '×') return lhs * rhs;
  if (op === '÷') return lhs / rhs;
  return NaN;
}

function stringifyBadShape(val) {
  try {
    const s = JSON.stringify(val);
    return s === undefined ? 'undefined' : s;
  } catch {
    return String(val);
  }
}

function checkSkill(skill, n) {
  const counts = Object.create(null);
  const examples = Object.create(null);
  const kinds = new Set();

  const record = (name, example) => {
    if (!counts[name]) {
      counts[name] = 0;
      examples[name] = example;
    }
    counts[name] += 1;
  };

  for (let i = 0; i < n; i++) {
    let res;
    try {
      res = skill.fn();
    } catch (err) {
      record('例外', errorMessage(err));
      continue;
    }

    if (typeof res !== 'object' || res === null || typeof res.q !== 'string' || res.q.length === 0) {
      record('形の誤り', stringifyBadShape(res));
      continue;
    }

    kinds.add(res.q);

    const aIsFinite = typeof res.a === 'number' && Number.isFinite(res.a);
    const aIsValidMc = Array.isArray(res.mc) && Number.isInteger(res.a) && res.a >= 0 && res.a < res.mc.length;
    if (!aIsFinite && !aIsValidMc) {
      record('答えが数でない', res.q);
    }

    const texts = [res.q, res.h, res.e].filter((v) => typeof v === 'string');

    for (const text of texts) {
      if (BAD_DISPLAY_TOKENS.some((tok) => text.includes(tok))) {
        record('表示の誤り', text);
        break;
      }
    }

    for (const text of texts) {
      if (FLOAT_ERROR_RE.test(text)) {
        record('誤差の表示', text);
        break;
      }
    }

    const m = ARITH_RE.exec(res.q);
    if (m && aIsFinite) {
      const lhs = parseNumberToken(m[1]);
      const op = m[2];
      const rhs = parseNumberToken(m[3]);
      const v = computeArith(lhs, op, rhs);
      if (Number.isFinite(v) && Math.abs(v - res.a) > 1e-6 * Math.max(1, Math.abs(v))) {
        record('答えの食い違い', `${res.q}（答え ${String(res.a)}、計算 ${String(v)}）`);
      }
    }
  }

  return {
    id: skill.id,
    label: skill.label,
    counts,
    examples,
    kindsCount: kinds.size,
  };
}

function buildReport(results, n, minkinds, seed) {
  const bad = [];
  const ok = [];

  for (const r of results) {
    const hasIssue = ISSUE_ORDER.some((name) => r.counts[name] > 0) || r.kindsCount < minkinds;
    if (hasIssue) {
      bad.push(r);
    } else {
      ok.push(r);
    }
  }

  const lines = [];
  lines.push(`# 問題の検算（技能 ${results.length}、各 ${n} 問、乱数の種 ${seed}）`);
  lines.push('');
  lines.push(`## 問題が見つかった技能（${bad.length} 件）`);
  lines.push('');

  if (bad.length === 0) {
    lines.push('（なし）');
  } else {
    bad.forEach((r, idx) => {
      if (idx > 0) {
        lines.push('');
      }
      lines.push(`### ${r.id}（${r.label}）`);
      for (const name of ISSUE_ORDER) {
        if (r.counts[name] > 0) {
          lines.push(`- ${name}：${r.counts[name]} 問　例「${r.examples[name]}」`);
        }
      }
      if (r.kindsCount < minkinds) {
        lines.push(`- 種類が少ない：${r.kindsCount} 種類（${minkinds} 未満）`);
      }
    });
  }

  lines.push('');
  lines.push(`## 問題が見つからなかった技能（${ok.length} 件）`);
  lines.push('');

  if (ok.length === 0) {
    lines.push('（なし）');
  } else {
    lines.push(ok.map((r) => r.id).join('、'));
  }

  return `${lines.join('\n')}\n`;
}

function main() {
  const { files, n, minkinds, seed, outPath } = parseArgs(process.argv.slice(2));

  const sandboxMath = Object.create(Math);
  sandboxMath.random = createMulberry32(seed);
  const sandboxWindow = {};
  const context = vm.createContext({
    Math: sandboxMath,
    window: sandboxWindow,
    console,
  });

  for (const filePath of files) {
    let code;
    try {
      code = fs.readFileSync(filePath, 'utf8');
    } catch {
      fail(1, `読めません: ${filePath}`);
    }

    try {
      vm.runInContext(code, context, { filename: filePath });
    } catch (err) {
      fail(1, `読み込みで止まりました: ${filePath}: ${errorMessage(err)}`);
    }
  }

  const extracted = vm.runInContext(
    '({G: typeof G!=="undefined"?G:undefined, MODS: typeof MODS!=="undefined"?MODS:undefined, KISO: typeof KISO!=="undefined"?KISO:undefined})',
    context
  );
  const { G, MODS, KISO } = extracted;
  const AFTER_GEN = sandboxWindow.AFTER_GEN;

  const skills = [];

  if (G && typeof G === 'object' && Array.isArray(MODS)) {
    for (const m of MODS) {
      if (!Array.isArray(m) || typeof G[m[0]] !== 'function') {
        continue;
      }
      for (const L of [1, 2, 3]) {
        skills.push({
          id: `${m[0]}${L}`,
          label: `${m[1]} L${L}`,
          fn: () => G[m[0]](L),
        });
      }
    }
  }

  if (Array.isArray(KISO)) {
    for (const k of KISO) {
      if (!k || typeof k.gen !== 'function') {
        continue;
      }
      skills.push({
        id: String(k.id),
        label: String(k.name),
        fn: () => k.gen(),
      });
    }
  }

  if (AFTER_GEN && typeof AFTER_GEN === 'object') {
    for (const name of Object.keys(AFTER_GEN)) {
      if (typeof AFTER_GEN[name] !== 'function') {
        continue;
      }
      skills.push({
        id: `ac:${name}`,
        label: '授業のあとに',
        fn: () => AFTER_GEN[name](),
      });
    }
  }

  if (skills.length === 0) {
    fail(1, '出題の関数が見つかりません');
  }

  const results = skills.map((skill) => checkSkill(skill, n));
  const report = buildReport(results, n, minkinds, seed);

  if (outPath !== null) {
    try {
      fs.writeFileSync(outPath, report, 'utf8');
    } catch {
      fail(1, `書けません: ${outPath}`);
    }
  } else {
    process.stdout.write(report);
  }
}

main();
