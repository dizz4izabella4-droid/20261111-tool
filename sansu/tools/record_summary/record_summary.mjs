import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const USAGE =
  "使い方: node record_summary.mjs <記録.json> [--sansu <フォルダー>] [--out <出力.md>]";
const NO_AFTER_LINE =
  "（記録がありません。書き出したファイルに「授業のあとに」の記録が入っていない可能性があります）";

function fail(code, message) {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

function compareCodePoint(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseArgs(argv) {
  let sansuDir = null;
  let outPath = null;
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--sansu") {
      if (i + 1 >= argv.length || argv[i + 1] === "--sansu" || argv[i + 1] === "--out") {
        fail(2, USAGE);
      }
      sansuDir = argv[++i];
    } else if (arg === "--out") {
      if (i + 1 >= argv.length || argv[i + 1] === "--sansu" || argv[i + 1] === "--out") {
        fail(2, USAGE);
      }
      outPath = argv[++i];
    } else if (arg.startsWith("-")) {
      fail(2, USAGE);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length !== 1) {
    fail(2, USAGE);
  }

  return { recordPath: positional[0], sansuDir, outPath };
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

function parseBaseDate(dateValue) {
  if (typeof dateValue !== "string" || dateValue.length < 10) {
    return null;
  }
  const dateStr = dateValue.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  // 書き出しの日時は UTC（…Z）。アプリの日別記録は端末の日付（日本時間）なので、日本時間（UTC+9）の日付に直す
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dateValue)) {
    const ms = Date.parse(dateValue);
    if (Number.isFinite(ms)) {
      const jst = new Date(ms + JST_OFFSET_MS);
      return {
        dateStr: formatUtcDate(jst),
        year: jst.getUTCFullYear(),
        month: jst.getUTCMonth() + 1,
        day: jst.getUTCDate(),
      };
    }
  }
  return { dateStr, year, month, day };
}

function formatUtcDate(dt) {
  const y = String(dt.getUTCFullYear()).padStart(4, "0");
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadNames(sansuDir) {
  const skillNames = new Map();
  const lessonNames = new Map();

  if (!sansuDir) {
    return { skillNames, lessonNames };
  }

  try {
    const sandbox = { window: {}, Math, console };
    const ctx = vm.createContext(sandbox);

    const learningDataPath = path.join(sansuDir, "learning-data.js");
    if (fs.existsSync(learningDataPath)) {
      const code = fs.readFileSync(learningDataPath, "utf8");
      vm.runInContext(code, ctx, { filename: learningDataPath });
    }

    const genPath = path.join(sansuDir, "gen.js");
    if (fs.existsSync(genPath)) {
      const code = fs.readFileSync(genPath, "utf8");
      vm.runInContext(code, ctx, { filename: genPath });
    }

    const extracted = vm.runInContext(
      '({MODS: typeof MODS!=="undefined"?MODS:undefined, KISO: typeof KISO!=="undefined"?KISO:undefined})',
      ctx
    );

    if (Array.isArray(extracted.MODS)) {
      for (const m of extracted.MODS) {
        if (Array.isArray(m) && m.length >= 2) {
          for (let L = 1; L <= 3; L++) {
            skillNames.set(`${m[0]}${L}`, `${m[1]} L${L}`);
          }
        }
      }
    }

    if (Array.isArray(extracted.KISO)) {
      for (const k of extracted.KISO) {
        if (k && typeof k.id === "string" && typeof k.name === "string") {
          skillNames.set(k.id, k.name);
        }
      }
    }

    const afterClassPath = path.join(sansuDir, "after-class-data.js");
    if (fs.existsSync(afterClassPath)) {
      const code = fs.readFileSync(afterClassPath, "utf8");
      vm.runInContext(code, ctx, { filename: afterClassPath });
    }

    const courses = sandbox.window?.AFTER_CLASS?.courses;
    if (Array.isArray(courses)) {
      for (const course of courses) {
        if (!course || !Array.isArray(course.lessons)) {
          continue;
        }
        const courseId = course.id;
        const courseName = course.course ?? "";
        for (const lesson of course.lessons) {
          if (!lesson) {
            continue;
          }
          const lessonKeyPart = lesson.id ?? lesson.no;
          if (courseId == null || lessonKeyPart == null) {
            continue;
          }
          const label = lesson.label ?? `第${lesson.no}講`;
          const title = lesson.title ?? "";
          lessonNames.set(`${courseId}#${lessonKeyPart}`, `${courseName} ${label} ${title}`);
        }
      }
    }
  } catch (err) {
    const msg = err && typeof err.message === "string" ? err.message : String(err);
    process.stderr.write(`名前を読めません: ${msg}\n`);
    skillNames.clear();
    lessonNames.clear();
  }

  return { skillNames, lessonNames };
}

function formatSkillName(id, skillNames) {
  return skillNames.has(id) ? `${skillNames.get(id)}（${id}）` : id;
}

function calcMedianSec(hist) {
  const times = [];
  for (const item of hist) {
    if (Array.isArray(item) && item[0] === 1 && typeof item[1] === "number" && Number.isFinite(item[1])) {
      times.push(item[1]);
    }
  }
  if (times.length === 0) {
    return "—";
  }
  times.sort((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  const medianMs = times.length % 2 === 1 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
  return `${(medianMs / 1000).toFixed(1)} 秒`;
}

function buildReport(baseInfo, v4, afterData, skillNames, lessonNames) {
  const lines = [];
  const baseDate = baseInfo.dateStr;
  const startDate = formatUtcDate(new Date(Date.UTC(baseInfo.year, baseInfo.month - 1, baseInfo.day - 13)));

  lines.push(`# さんすうの記録の要約（書き出し ${baseDate}）`);
  lines.push("");

  // 最近 14 日
  lines.push(`## 最近 14 日（${startDate} 〜 ${baseDate}）`);
  lines.push("");

  const daysObj = isPlainObject(v4.days) ? v4.days : {};
  const recentDays = Object.entries(daysObj)
    .filter(([dateKey, entry]) => dateKey >= startDate && dateKey <= baseDate && isPlainObject(entry))
    .sort(([a], [b]) => compareCodePoint(a, b));

  if (recentDays.length === 0) {
    lines.push("（なし）");
  } else {
    let totalQ = 0;
    let totalOk = 0;
    for (const [, entry] of recentDays) {
      totalQ += entry.q ?? 0;
      totalOk += entry.ok ?? 0;
    }
    const totalAcc = totalQ > 0 ? `${Math.round((totalOk / totalQ) * 100)}%` : "—";
    lines.push(`取り組んだ日 ${recentDays.length} 日、合計 ${totalQ} 問、正答 ${totalAcc}`);
    lines.push("");
    for (const [dateKey, entry] of recentDays) {
      const mmdd = dateKey.slice(5);
      const sets = entry.sets ?? 0;
      const q = entry.q ?? 0;
      const ok = entry.ok ?? 0;
      const accText = q > 0 ? `${Math.round((ok / q) * 100)}%（${ok}/${q}）` : "—";
      lines.push(`- ${mmdd}：${sets} セット、${q} 問、正答 ${accText}`);
    }
  }
  lines.push("");

  // 技能
  lines.push("## 技能");
  lines.push("");

  const skillsObj = isPlainObject(v4.skills) ? v4.skills : {};
  const activeSkills = Object.entries(skillsObj)
    .filter(([, s]) => isPlainObject(s) && (s.n ?? 0) >= 1)
    .sort(([a], [b]) => compareCodePoint(a, b));

  const weakSkills = [];

  if (activeSkills.length === 0) {
    lines.push("（なし）");
  } else {
    lines.push("| 技能 | ★ | 解いた数 | 直近の正答率 | 時間の中央値 | 印 |");
    lines.push("|---|---|---|---|---|---|");

    for (const [id, s] of activeSkills) {
      const hist = Array.isArray(s.hist) ? s.hist : [];
      const total = hist.length;
      const okCount = hist.filter((h) => Array.isArray(h) && h[0] === 1).length;
      const accText = total > 0 ? `${Math.round((okCount / total) * 100)}%（${okCount}/${total}）` : "—";
      const medianText = calcMedianSec(hist);

      const marks = [];
      if (s.rusty === true) {
        marks.push("さびつき");
      }
      if (typeof s.due === "string" && s.due.length >= 10 && s.due.slice(0, 10) <= baseDate) {
        marks.push("復習");
      }
      const markText = marks.length > 0 ? marks.join("・") : "—";

      lines.push(
        `| ${formatSkillName(id, skillNames)} | ${s.star ?? 0} | ${s.n} | ${accText} | ${medianText} | ${markText} |`
      );

      if (total >= 5 && okCount / total < 0.7) {
        weakSkills.push({ id, okCount, total, rate: okCount / total });
      }
    }
  }
  lines.push("");

  // 苦手
  weakSkills.sort((a, b) => a.rate - b.rate || compareCodePoint(a.id, b.id));
  lines.push(`## 苦手（直近 5 問以上で、正答率 70% 未満）（${weakSkills.length} 件）`);
  lines.push("");
  if (weakSkills.length === 0) {
    lines.push("（なし）");
  } else {
    for (const s of weakSkills) {
      lines.push(
        `- ${formatSkillName(s.id, skillNames)}：${Math.round(s.rate * 100)}%（${s.okCount}/${s.total}）`
      );
    }
  }
  lines.push("");

  // 間違いの多い問題の型
  const typesObj = isPlainObject(v4.types) ? v4.types : {};
  const missTypes = Object.entries(typesObj)
    .filter(([, t]) => isPlainObject(t) && (t.n ?? 0) >= 5 && (t.miss ?? 0) * 10 >= (t.n ?? 0) * 3)
    .map(([key, t]) => ({
      key,
      n: t.n,
      miss: t.miss ?? 0,
      rate: (t.miss ?? 0) / t.n,
    }))
    .sort((a, b) => b.rate - a.rate || b.n - a.n || compareCodePoint(a.key, b.key))
    .slice(0, 10);

  lines.push(`## 間違いの多い問題の型（5 回以上、間違い 30% 以上、上位 10）（${missTypes.length} 件）`);
  lines.push("");
  if (missTypes.length === 0) {
    lines.push("（なし）");
  } else {
    for (const t of missTypes) {
      lines.push(`- ${t.key}：間違い ${t.miss}/${t.n}（${Math.round(t.rate * 100)}%）`);
    }
  }
  lines.push("");

  // 授業のあとに
  lines.push("## 授業のあとに");
  lines.push("");
  if (!afterData) {
    lines.push(NO_AFTER_LINE);
  } else {
    const doneObj = isPlainObject(afterData.done) ? afterData.done : {};
    const allDone = Object.entries(doneObj)
      .filter(([, item]) => isPlainObject(item))
      .map(([key, item]) => ({
        key,
        d: typeof item.d === "string" ? item.d : "",
        ok: item.ok ?? 0,
        n: item.n ?? 0,
        times: item.times ?? 0,
      }))
      .sort((a, b) => compareCodePoint(b.d, a.d) || compareCodePoint(a.key, b.key));

    if (allDone.length === 0) {
      lines.push("（なし）");
    } else {
      lines.push(`終えた回 ${allDone.length} 回（新しい順に 10 回まで。正答 70% 未満に △）`);
      lines.push("");
      for (const item of allDone.slice(0, 10)) {
        const mmdd = item.d.slice(5, 10);
        const name = lessonNames.has(item.key) ? lessonNames.get(item.key) : item.key;
        const mark = item.n > 0 && item.ok / item.n < 0.7 ? " △" : "";
        lines.push(`- ${mmdd} ${name}：${item.ok}/${item.n}（${item.times} 回目）${mark}`);
      }
    }
  }

  return `${lines.join("\n")}\n`;
}

function main() {
  const { recordPath, sansuDir, outPath } = parseArgs(process.argv.slice(2));

  let raw;
  try {
    raw = fs.readFileSync(recordPath, "utf8");
  } catch {
    fail(1, `読めません: ${recordPath}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    fail(1, `さんすうの記録ではありません: ${recordPath}`);
  }

  if (!isPlainObject(data) || data.app !== "sansu" || !isPlainObject(data.keys)) {
    fail(1, `さんすうの記録ではありません: ${recordPath}`);
  }

  let v4;
  if (typeof data.keys["sansu.v4"] !== "string") {
    fail(1, "sansu.v4 が読めません");
  }
  try {
    v4 = JSON.parse(data.keys["sansu.v4"]);
  } catch {
    fail(1, "sansu.v4 が読めません");
  }
  if (!isPlainObject(v4)) {
    fail(1, "sansu.v4 が読めません");
  }

  const baseInfo = parseBaseDate(data.date);
  if (!baseInfo) {
    fail(1, "書き出しの日付が読めません");
  }

  let afterData = null;
  if (typeof data.keys["sansu.after"] === "string") {
    try {
      const parsedAfter = JSON.parse(data.keys["sansu.after"]);
      if (isPlainObject(parsedAfter)) {
        afterData = parsedAfter;
      }
    } catch {
      afterData = null;
    }
  }

  const { skillNames, lessonNames } = loadNames(sansuDir);
  const report = buildReport(baseInfo, v4, afterData, skillNames, lessonNames);

  if (outPath !== null) {
    try {
      fs.writeFileSync(outPath, report, "utf8");
    } catch {
      fail(1, `書けません: ${outPath}`);
    }
  } else {
    process.stdout.write(report);
  }
}

main();
