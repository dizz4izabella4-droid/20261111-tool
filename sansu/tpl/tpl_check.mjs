import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse, compile, format } = require("./tpl_engine.js");

const USAGE =
  "使い方: node tpl_check.mjs <テンプレートのファイル>... [--n 200] [--show 2] [--seed 1] [--out <出力.md>]";
const BAD_DISPLAY_RE = /(undefined|NaN|Infinity)/;

function fail(code, msg) {
  process.stderr.write(msg + "\n");
  process.exit(code);
}

function parseIntArg(opt, raw, min) {
  const re = min === 0 ? /^\d+$/ : /^[1-9]\d*$/;
  if (!re.test(raw)) {
    const label = min === 0 ? "0以上" : "1以上";
    fail(2, `${opt} は${label}の整数で指定してください`);
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < min) {
    const label = min === 0 ? "0以上" : "1以上";
    fail(2, `${opt} は${label}の整数で指定してください`);
  }
  return num;
}

function parseArgs(argv) {
  const files = [];
  let n = 200;
  let show = 2;
  let seed = 1;
  let outPath = null;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--n" || arg === "--show" || arg === "--seed" || arg === "--out") {
      if (i + 1 >= argv.length) {
        fail(2, USAGE);
      }
      const val = argv[++i];
      if (arg === "--n") {
        n = parseIntArg("--n", val, 1);
      } else if (arg === "--show") {
        show = parseIntArg("--show", val, 0);
      } else if (arg === "--seed") {
        seed = parseIntArg("--seed", val, 1);
      } else if (arg === "--out") {
        outPath = val;
      }
    } else if (arg.startsWith("-")) {
      fail(2, USAGE);
    } else {
      files.push(arg);
    }
  }

  if (files.length === 0) {
    fail(2, USAGE);
  }

  return { files, n, show, seed, outPath };
}

function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findBadDisplay(item) {
  if (BAD_DISPLAY_RE.test(item.q)) return item.q;
  if (BAD_DISPLAY_RE.test(item.h)) return item.h;
  if (BAD_DISPLAY_RE.test(item.e)) return item.e;
  return null;
}

function formatAnswer(a) {
  const nStr = format.n(a);
  if (!Number.isInteger(a)) {
    const fStr = format.frac(a);
    if (fStr !== nStr) {
      return `${nStr}（${fStr}）`;
    }
  }
  return nStr;
}

const { files, n, show, seed, outPath } = parseArgs(process.argv.slice(2));

const parsedFiles = [];
for (const filePath of files) {
  let text;
  try {
    text = fs.readFileSync(filePath, "utf8");
  } catch (_) {
    fail(1, `読めません: ${filePath}`);
  }
  parsedFiles.push({ filePath, result: parse(text) });
}

let totalTemplates = 0;
let okTemplates = 0;
const allErrors = [];
const okList = [];

for (const { filePath, result } of parsedFiles) {
  totalTemplates += result.templates.length;
  for (const err of result.errors) {
    allErrors.push({ filePath, line: err.line, msg: err.msg, id: err.id });
  }
  for (const tpl of result.templates) {
    if (tpl.ok) {
      okTemplates++;
      okList.push(tpl);
    }
  }
}

const random = makeRandom(seed);
const lines = [];

lines.push(
  `# テンプレートの検査（ファイル ${files.length}、テンプレート ${totalTemplates}、使えるもの ${okTemplates}、各 ${n} 問、乱数の種 ${seed}）`
);
lines.push("");
lines.push(`## 書き方の誤り（${allErrors.length} 件）`);
lines.push("");

if (allErrors.length === 0) {
  lines.push("（なし）");
} else {
  for (const err of allErrors) {
    const idLabel = err.id !== null ? err.id : "(id なし)";
    lines.push(`- ${err.filePath}:${err.line}：${err.msg}（${idLabel}）`);
  }
}

lines.push("");
lines.push("## テンプレートごとの結果");

if (okList.length === 0) {
  lines.push("");
  lines.push("（なし）");
} else {
  for (const tpl of okList) {
    const gen = compile(tpl, random);
    const seenQ = new Set();
    const samples = [];
    let failed = 0;
    let badDisplayCount = 0;
    let firstBadDisplay = null;

    for (let i = 0; i < n; i++) {
      const item = gen();
      if (item === null) {
        failed++;
        continue;
      }
      const bad = findBadDisplay(item);
      if (bad !== null) {
        badDisplayCount++;
        if (firstBadDisplay === null) {
          firstBadDisplay = bad;
        }
      }
      if (!seenQ.has(item.q)) {
        seenQ.add(item.q);
        if (samples.length < show) {
          samples.push(item);
        }
      }
    }

    lines.push("");
    const titleSuffix = tpl.title ? `（${tpl.title}）` : "";
    lines.push(`### ${tpl.id}${titleSuffix}`);
    lines.push("");
    lines.push(`- 違う問題：${seenQ.size} 種類`);
    if (failed >= 1) {
      lines.push(`- 作れなかった：${failed} 回（条件に合う組が見つからない）`);
    }
    if (badDisplayCount >= 1) {
      lines.push(`- 表示の誤り：${badDisplayCount} 問　例「${firstBadDisplay}」`);
    }
    if (samples.length >= 1) {
      lines.push("- 見本：");
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        lines.push(`  ${i + 1}. ${s.q} → 答え ${formatAnswer(s.a)}`);
        if (s.e !== "") {
          const eJoined = s.e.split("\n").join(" ／ ");
          lines.push(`     解き方：${eJoined}`);
        }
      }
    }
  }
}

const output = lines.join("\n") + "\n";

if (outPath !== null) {
  try {
    fs.writeFileSync(outPath, output, "utf8");
  } catch (_) {
    fail(1, `書けません: ${outPath}`);
  }
} else {
  process.stdout.write(output);
}
