import fs from 'node:fs';
import vm from 'node:vm';

const USAGE =
  '使い方: node sample_book.mjs <js>... [--each 3] [--seed 1] [--only <技能名>]... [--out <出力.md>]';

function fail(code, message) {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

function parsePositiveInt(raw, optionName) {
  if (!/^\d+$/.test(raw)) {
    fail(2, `${optionName} は1以上の整数で指定してください`);
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1) {
    fail(2, `${optionName} は1以上の整数で指定してください`);
  }
  return n;
}

function formatLines(text) {
  if (typeof text !== 'string') return '';
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ／ ');
}

function parseArgs(argv) {
  const jsFiles = [];
  const only = [];
  let eachRaw;
  let seedRaw;
  let out = null;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--each') {
      if (i + 1 >= argv.length) fail(2, USAGE);
      eachRaw = argv[++i];
    } else if (arg === '--seed') {
      if (i + 1 >= argv.length) fail(2, USAGE);
      seedRaw = argv[++i];
    } else if (arg === '--only') {
      if (i + 1 >= argv.length) fail(2, USAGE);
      only.push(argv[++i]);
    } else if (arg === '--out') {
      if (i + 1 >= argv.length) fail(2, USAGE);
      out = argv[++i];
    } else if (arg.startsWith('-')) {
      fail(2, USAGE);
    } else {
      jsFiles.push(arg);
    }
  }

  if (jsFiles.length === 0) {
    fail(2, USAGE);
  }

  const each = eachRaw === undefined ? 3 : parsePositiveInt(eachRaw, '--each');
  const seed = seedRaw === undefined ? 1 : parsePositiveInt(seedRaw, '--seed');

  return { jsFiles, each, seed, only, out };
}

const { jsFiles, each, seed, only, out } = parseArgs(process.argv.slice(2));

let s = seed >>> 0;
const random = () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const seededMath = Object.create(Math);
seededMath.random = random;

const ctx = vm.createContext({
  Math: seededMath,
  window: {},
  console,
});

for (const filePath of jsFiles) {
  let code;
  try {
    code = fs.readFileSync(filePath, 'utf8');
  } catch {
    fail(1, `読めません: ${filePath}`);
  }
  try {
    vm.runInContext(code, ctx, { filename: filePath });
  } catch (err) {
    const msg =
      err && typeof err.message === 'string' && err.message !== ''
        ? err.message
        : String(err);
    fail(1, `読み込みで止まりました: ${filePath}: ${msg}`);
  }
}

const { G, MODS, KISO } = vm.runInContext(
  '({G: typeof G!=="undefined"?G:undefined, MODS: typeof MODS!=="undefined"?MODS:undefined, KISO: typeof KISO!=="undefined"?KISO:undefined})',
  ctx
);

const allSkills = [];

if (G && typeof G === 'object' && Array.isArray(MODS)) {
  for (const m of MODS) {
    if (!Array.isArray(m) || typeof G[m[0]] !== 'function') continue;
    for (const L of [1, 2, 3]) {
      allSkills.push({
        id: `${m[0]}${L}`,
        label: `${m[1]} L${L}`,
        gen: () => G[m[0]](L),
      });
    }
  }
}

if (Array.isArray(KISO)) {
  for (const k of KISO) {
    if (!k || typeof k !== 'object' || typeof k.gen !== 'function') continue;
    allSkills.push({
      id: String(k.id),
      label: String(k.name ?? ''),
      gen: () => k.gen(),
    });
  }
}

const afterGen = ctx.window && ctx.window.AFTER_GEN;
if (afterGen && typeof afterGen === 'object') {
  for (const name of Object.keys(afterGen)) {
    if (typeof afterGen[name] !== 'function') continue;
    allSkills.push({
      id: `ac:${name}`,
      label: '授業のあとに',
      gen: () => afterGen[name](),
    });
  }
}

if (allSkills.length === 0) {
  fail(1, '出題の関数が見つかりません');
}

let targetSkills = allSkills;
if (only.length > 0) {
  const idSet = new Set(allSkills.map((sk) => sk.id));
  for (const name of only) {
    if (!idSet.has(name)) {
      fail(2, `技能が見つかりません: ${name}`);
    }
  }
  const onlySet = new Set(only);
  targetSkills = allSkills.filter((sk) => onlySet.has(sk.id));
}

const lines = [
  `# 問題の見本帳（技能 ${targetSkills.length}／${allSkills.length}、各 ${each} 問まで、乱数の種 ${seed}）`,
];

const maxTries = each * 40;

for (const skill of targetSkills) {
  lines.push('');
  lines.push(`## ${skill.id}（${skill.label}）`);
  lines.push('');

  const items = [];
  const seen = new Set();
  let errorMsg = null;

  for (let i = 0; i < maxTries && items.length < each; i++) {
    let res;
    try {
      res = skill.gen();
    } catch (err) {
      errorMsg =
        err && typeof err.message === 'string' && err.message !== ''
          ? err.message
          : String(err);
      break;
    }

    if (!res || typeof res !== 'object' || Array.isArray(res)) continue;
    if (typeof res.q !== 'string' || res.q.trim().length === 0) continue;
    if (seen.has(res.q)) continue;

    seen.add(res.q);
    items.push(res);
  }

  if (errorMsg !== null) {
    lines.push(`（作れませんでした：${errorMsg}）`);
  } else if (items.length === 0) {
    lines.push('（問題になる返り値がありませんでした）');
  } else {
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      lines.push(`${idx + 1}. ${item.q}`);
      if (Array.isArray(item.mc)) {
        const hasChoice =
          item.a !== undefined &&
          item.a !== null &&
          item.mc[item.a] !== undefined;
        const ans = hasChoice ? String(item.mc[item.a]) : String(item.a);
        lines.push(
          `   - 選択肢：${item.mc.map((v) => String(v)).join(' ／ ')}（答え ${ans}）`
        );
      } else {
        lines.push(`   - 答え：${String(item.a)}`);
      }
      const hint = formatLines(item.h);
      if (hint) {
        lines.push(`   - ヒント：${hint}`);
      }
      const exp = formatLines(item.e);
      if (exp) {
        lines.push(`   - 解き方：${exp}`);
      }
    }

    if (items.length < each) {
      lines.push('');
      lines.push(`（違う問題は ${items.length} 問だけでした）`);
    }
  }
}

const output = `${lines.join('\n')}\n`;

if (out !== null) {
  try {
    fs.writeFileSync(out, output, 'utf8');
  } catch {
    fail(1, `書けません: ${out}`);
  }
} else {
  process.stdout.write(output);
}
