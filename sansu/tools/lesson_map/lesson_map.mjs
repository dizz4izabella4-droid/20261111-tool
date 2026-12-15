import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const USAGE =
  "使い方: node lesson_map.mjs [--sansu <フォルダー>] [--eigo <フォルダー>] [--out <出力.md>]";

class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.exitCode = code;
  }
}

function parseArgs(argv) {
  let sansu = null;
  let eigo = null;
  let out = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--sansu" || arg === "--eigo" || arg === "--out") {
      if (i + 1 >= argv.length) {
        throw new AppError(2, USAGE);
      }
      const val = argv[i + 1];
      if (val === "" || val.startsWith("--")) {
        throw new AppError(2, USAGE);
      }
      if (arg === "--sansu") sansu = val;
      if (arg === "--eigo") eigo = val;
      if (arg === "--out") out = val;
      i += 1;
    } else {
      throw new AppError(2, USAGE);
    }
  }

  if (sansu === null && eigo === null) {
    throw new AppError(2, USAGE);
  }

  return { sansu, eigo, out };
}

function readTextRequired(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    throw new AppError(1, `読めません: ${filePath}`);
  }
}

function parseSansuData(raw, filePath) {
  const eqIdx = raw.indexOf("=");
  if (eqIdx === -1) {
    throw new AppError(1, `形が違います: ${filePath}`);
  }
  const startIdx = raw.indexOf("{", eqIdx + 1);
  const endIdx = raw.lastIndexOf("}");
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new AppError(1, `形が違います: ${filePath}`);
  }

  let data;
  try {
    data = JSON.parse(raw.slice(startIdx, endIdx + 1));
  } catch {
    throw new AppError(1, `形が違います: ${filePath}`);
  }

  if (!data || typeof data !== "object" || !Array.isArray(data.courses)) {
    throw new AppError(1, `形が違います: ${filePath}`);
  }
  for (const course of data.courses) {
    if (!course || typeof course !== "object" || !Array.isArray(course.lessons)) {
      throw new AppError(1, `形が違います: ${filePath}`);
    }
  }
  return data;
}

function loadAfterGenNames(sansuDir) {
  const filePath = path.join(sansuDir, "after-class-gen.js");
  if (!fs.existsSync(filePath)) {
    return new Set();
  }
  try {
    const code = fs.readFileSync(filePath, "utf8");
    const ctx = vm.createContext({ window: {} });
    vm.runInContext(code, ctx, { filename: filePath });
    const afterGen = ctx.window && ctx.window.AFTER_GEN;
    if (afterGen && typeof afterGen === "object") {
      return new Set(Object.keys(afterGen));
    }
    return new Set();
  } catch (err) {
    const msg = String(err && err.message ? err.message : err).replace(/\r?\n/g, " ");
    process.stderr.write(`出題の名前を読めません: ${msg}\n`);
    return new Set();
  }
}

function loadDrillNames(sansuDir) {
  const genPath = path.join(sansuDir, "gen.js");
  if (!fs.existsSync(genPath)) {
    return { enabled: false, names: new Set() };
  }
  const learningPath = path.join(sansuDir, "learning-data.js");
  try {
    const ctx = vm.createContext({ window: {}, Math, console });
    if (fs.existsSync(learningPath)) {
      const learningCode = fs.readFileSync(learningPath, "utf8");
      vm.runInContext(learningCode, ctx, { filename: learningPath });
    }
    const genCode = fs.readFileSync(genPath, "utf8");
    vm.runInContext(genCode, ctx, { filename: genPath });
    const gObj = vm.runInContext(
      '({G: typeof G!=="undefined"?G:undefined}).G',
      ctx
    );
    const names =
      gObj && typeof gObj === "object" ? new Set(Object.keys(gObj)) : new Set();
    return { enabled: true, names };
  } catch {
    return { enabled: false, names: new Set() };
  }
}

function buildSansuSection(sansuDir) {
  const dataPath = path.join(sansuDir, "after-class-data.js");
  const raw = readTextRequired(dataPath);
  const data = parseSansuData(raw, dataPath);

  const genNames = loadAfterGenNames(sansuDir);
  const drillInfo = loadDrillNames(sansuDir);

  const tableRows = [];
  const refErrors = [];
  const dupIdLines = [];
  const statusLines = [];
  const pendingLines = [];
  const validLessonKeys = new Set();

  for (const course of data.courses) {
    const courseName = course.course ?? "";
    const courseId = course.id ?? "";
    const lessons = course.lessons;

    let readyCount = 0;
    let pendingCount = 0;
    let brokenCount = 0;

    const idToLabels = new Map();
    const statusCounts = new Map();
    const pendingItems = [];

    for (const lesson of lessons) {
      const label =
        lesson.label !== undefined && lesson.label !== null && lesson.label !== ""
          ? String(lesson.label)
          : `第${lesson.no}講`;
      const title = lesson.title ?? "";

      const keyPart =
        lesson.id !== undefined && lesson.id !== null && lesson.id !== ""
          ? lesson.id
          : lesson.no;
      validLessonKeys.add(`${courseId}#${keyPart}`);

      if (lesson.id !== undefined && lesson.id !== null && lesson.id !== "") {
        const key = String(lesson.id);
        if (!idToLabels.has(key)) {
          idToLabels.set(key, []);
        }
        idToLabels.get(key).push(label);
      }

      const st =
        lesson.status !== undefined && lesson.status !== null && lesson.status !== ""
          ? String(lesson.status)
          : "（未設定）";
      statusCounts.set(st, (statusCounts.get(st) || 0) + 1);

      const hasProblems =
        Array.isArray(lesson.problems) && lesson.problems.length > 0;
      const hasGen = typeof lesson.gen === "string" && lesson.gen.length > 0;
      const hasValidGen = hasGen && genNames.has(lesson.gen);
      const drills = Array.isArray(lesson.drill) ? lesson.drill : [];
      const hasDrill = drills.length > 0;
      const hasValidDrill =
        hasDrill &&
        (!drillInfo.enabled ||
          drills.some(
            (d) => d && typeof d.k === "string" && drillInfo.names.has(d.k)
          ));

      if (hasProblems || hasValidGen || hasValidDrill) {
        readyCount += 1;
      } else if (hasGen || hasDrill) {
        brokenCount += 1;
      } else {
        pendingCount += 1;
        if (pendingItems.length < 5) {
          const itemText = [lesson.month, label, title].filter(Boolean).join(" ");
          pendingItems.push(itemText);
        }
      }

      if (hasGen && !genNames.has(lesson.gen)) {
        refErrors.push(
          `- ${courseName} ${label} ${title}：gen「${lesson.gen}」が after-class-gen.js に無い`
        );
      }
      if (drillInfo.enabled && hasDrill) {
        for (const d of drills) {
          const k = d && d.k !== undefined ? String(d.k) : "";
          if (!drillInfo.names.has(k)) {
            refErrors.push(
              `- ${courseName} ${label} ${title}：drill「${k}」が gen.js に無い`
            );
          }
        }
      }
    }

    tableRows.push(
      `| ${courseName} | ${lessons.length} | ${readyCount} | ${pendingCount} | ${brokenCount} |`
    );

    for (const [id, labels] of idToLabels.entries()) {
      if (labels.length >= 2) {
        dupIdLines.push(`- ${courseName}：${id}（${labels.join("、")}）`);
      }
    }

    if (statusCounts.size > 0) {
      const parts = Array.from(statusCounts.entries()).map(
        ([st, cnt]) => `${st} ${cnt}`
      );
      statusLines.push(`- ${courseName}：${parts.join("、")}`);
    } else {
      statusLines.push(`- ${courseName}：（なし）`);
    }

    if (pendingItems.length > 0) {
      pendingLines.push(`- ${courseName}：${pendingItems.join("、")}`);
    } else {
      pendingLines.push(`- ${courseName}：（なし）`);
    }
  }

  if (data.legacy && typeof data.legacy === "object") {
    for (const [fromId, toId] of Object.entries(data.legacy)) {
      if (!validLessonKeys.has(String(toId))) {
        refErrors.push(`- legacy「${fromId}」：行き先「${toId}」が無い`);
      }
    }
  }

  const lines = [];
  lines.push(`## さんすう（${sansuDir}）`);
  lines.push("");
  if (!drillInfo.enabled) {
    lines.push("（gen.js を読めないので drill は調べていません）");
    lines.push("");
  }
  lines.push("| 講座 | 全回 | 問題あり | 準備中 | 参照切れ |");
  lines.push("|---|---|---|---|---|");
  lines.push(...tableRows);
  lines.push("");
  lines.push(`### 参照の誤り（${refErrors.length} 件）`);
  lines.push("");
  lines.push(...(refErrors.length > 0 ? refErrors : ["（なし）"]));
  lines.push("");
  lines.push(`### 同じ id の回（${dupIdLines.length} 件）`);
  lines.push("");
  lines.push(...(dupIdLines.length > 0 ? dupIdLines : ["（なし）"]));
  lines.push("");
  lines.push("### 照合状態");
  lines.push("");
  lines.push(...(statusLines.length > 0 ? statusLines : ["（なし）"]));
  lines.push("");
  lines.push("### 準備中の最初の回（講座ごとに 5 回まで）");
  lines.push("");
  lines.push(...(pendingLines.length > 0 ? pendingLines : ["（なし）"]));

  return lines;
}

function formatEigoLabel(session) {
  let kindPart;
  if (session.kind === "regular") {
    kindPart = `第${session.no}回`;
  } else if (session.kind === "summer") {
    kindPart = `夏期第${session.no}回`;
  } else {
    kindPart = `${session.kind} ${session.no}回`;
  }
  return `${session.month}月 ${kindPart}`;
}

function compareGrades(a, b) {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
    return na - nb;
  }
  return String(a).localeCompare(String(b));
}

function buildEigoSection(eigoDir) {
  const dataPath = path.join(eigoDir, "content", "after-class.json");
  const raw = readTextRequired(dataPath);

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new AppError(1, `形が違います: ${dataPath}`);
  }

  if (
    !data ||
    typeof data !== "object" ||
    !Array.isArray(data.sessions) ||
    !Array.isArray(data.units)
  ) {
    throw new AppError(1, `形が違います: ${dataPath}`);
  }

  const unitMap = new Map();
  for (const unit of data.units) {
    if (unit && typeof unit === "object" && unit.id !== undefined) {
      unitMap.set(String(unit.id), unit);
    }
  }

  const usedUnitIds = new Set();
  const gradeStats = new Map();
  const refErrors = [];

  for (const session of data.sessions) {
    const gradeKey = String(session.grade);
    if (!gradeStats.has(gradeKey)) {
      gradeStats.set(gradeKey, {
        total: 0,
        ready: 0,
        pending: 0,
        broken: 0,
        pendingItems: [],
      });
    }
    const stat = gradeStats.get(gradeKey);
    stat.total += 1;

    const label = formatEigoLabel(session);
    const title = session.title ?? "";
    const unitIds = Array.isArray(session.units) ? session.units : [];

    let hasMissing = false;
    let questionCount = 0;

    for (const rawUid of unitIds) {
      const uid = String(rawUid);
      if (unitMap.has(uid)) {
        usedUnitIds.add(uid);
        const u = unitMap.get(uid);
        if (Array.isArray(u.questions)) {
          questionCount += u.questions.length;
        }
      } else {
        hasMissing = true;
        refErrors.push(
          `- ${gradeKey}年 ${label} ${title}：単元「${uid}」が無い`
        );
      }
    }

    if (hasMissing) {
      stat.broken += 1;
    } else if (questionCount >= 1) {
      stat.ready += 1;
    } else {
      stat.pending += 1;
      if (stat.pendingItems.length < 5) {
        stat.pendingItems.push(`${label} ${title}`);
      }
    }
  }

  const sessionGrades = Array.from(gradeStats.keys()).sort(compareGrades);
  const tableRows = sessionGrades.map((g) => {
    const s = gradeStats.get(g);
    return `| ${g}年 | ${s.total} | ${s.ready} | ${s.pending} | ${s.broken} |`;
  });

  const totalsObj =
    data.totals && typeof data.totals === "object" ? data.totals : {};
  const allGrades = Array.from(
    new Set([...Object.keys(totalsObj), ...sessionGrades])
  ).sort(compareGrades);

  const mismatchLines = [];
  for (const g of allGrades) {
    const hasTotal = Object.prototype.hasOwnProperty.call(totalsObj, g);
    const totalVal = hasTotal ? totalsObj[g] : undefined;
    const sessionCount = gradeStats.has(g) ? gradeStats.get(g).total : 0;
    if (!hasTotal || totalVal !== sessionCount) {
      const totalDisplay = hasTotal ? `${totalVal} 回` : "—";
      mismatchLines.push(
        `- ${g}年：totals は ${totalDisplay}、sessions は ${sessionCount} 回`
      );
    }
  }

  const unusedLines = [];
  for (const unit of data.units) {
    if (!unit || typeof unit !== "object") continue;
    const uid = String(unit.id);
    if (!usedUnitIds.has(uid)) {
      unusedLines.push(`- ${uid}（${unit.title ?? ""}）`);
    }
  }

  const pendingLines = sessionGrades.map((g) => {
    const items = gradeStats.get(g).pendingItems;
    return items.length > 0
      ? `- ${g}年：${items.join("、")}`
      : `- ${g}年：（なし）`;
  });

  const lines = [];
  lines.push(`## えいご（${eigoDir}）`);
  lines.push("");
  lines.push("| 学年 | 全回 | 問題あり | 準備中 | 参照切れ |");
  lines.push("|---|---|---|---|---|");
  lines.push(...tableRows);
  lines.push("");
  lines.push(`### 参照の誤り（${refErrors.length} 件）`);
  lines.push("");
  lines.push(...(refErrors.length > 0 ? refErrors : ["（なし）"]));
  lines.push("");
  lines.push(`### 回数の食い違い（${mismatchLines.length} 件）`);
  lines.push("");
  lines.push(...(mismatchLines.length > 0 ? mismatchLines : ["（なし）"]));
  lines.push("");
  lines.push(`### 使われていない単元（${unusedLines.length} 件）`);
  lines.push("");
  lines.push(...(unusedLines.length > 0 ? unusedLines : ["（なし）"]));
  lines.push("");
  lines.push("### 準備中の最初の回（学年ごとに 5 回まで）");
  lines.push("");
  lines.push(...(pendingLines.length > 0 ? pendingLines : ["（なし）"]));

  return lines;
}

function main() {
  const { sansu, eigo, out } = parseArgs(process.argv.slice(2));
  const sections = [];

  if (sansu !== null) {
    sections.push(buildSansuSection(sansu));
  }
  if (eigo !== null) {
    sections.push(buildEigoSection(eigo));
  }

  const lines = ["# 授業と復習の対応表"];
  for (const section of sections) {
    lines.push("");
    lines.push(...section);
  }
  const output = `${lines.join("\n")}\n`;

  if (out !== null) {
    try {
      fs.writeFileSync(out, output, "utf8");
    } catch {
      throw new AppError(1, `書けません: ${out}`);
    }
  } else {
    process.stdout.write(output);
  }
}

try {
  main();
} catch (err) {
  if (err instanceof AppError) {
    process.stderr.write(`${err.message}\n`);
    process.exit(err.exitCode);
  }
  const msg = String(err && err.message ? err.message : err).replace(/\r?\n/g, " ");
  process.stderr.write(`${msg}\n`);
  process.exit(1);
}
