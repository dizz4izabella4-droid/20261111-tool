// 放課後えいご「授業のあとに」対応表の検査（制作・検査専用。学習画面は読み込みません）。
// content/after-class.json を読むだけで、書き換えません。
import fs from "node:fs";
import path from "node:path";

const USAGE = "使い方: node eigo_lesson_map.mjs --eigo <放課後えいごのフォルダー> [--out <出力.md>]";
const GRADES = [1, 2, 3];

class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.exitCode = code;
  }
}

function parseArgs(argv) {
  let eigo = null;
  let out = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--sansu") {
      throw new AppError(2, "このツールはえいご専用です（--sansu は使えません）。\n" + USAGE);
    }
    if (arg === "--eigo" || arg === "--out") {
      const val = argv[i + 1];
      if (val === undefined || val === "" || val.startsWith("--")) throw new AppError(2, USAGE);
      if (arg === "--eigo") {
        if (eigo !== null) throw new AppError(2, USAGE);
        eigo = val;
      } else {
        if (out !== null) throw new AppError(2, USAGE);
        out = val;
      }
      i += 1;
    } else {
      throw new AppError(2, USAGE);
    }
  }
  if (eigo === null) throw new AppError(2, USAGE);
  return { eigo, out };
}

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim() !== "";
const isGrade = (v) => Number.isInteger(v) && GRADES.includes(v);
const isPosInt = (v) => Number.isInteger(v) && v >= 1;

function realOrSelf(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    // まだ無いファイルは、親フォルダーの実体＋ファイル名で比べる
    try {
      return path.join(fs.realpathSync(path.dirname(path.resolve(p))), path.basename(p));
    } catch {
      return path.resolve(p);
    }
  }
}

function insideDir(file, dir) {
  const rel = path.relative(realOrSelf(dir), realOrSelf(file));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function loadJson(eigoDir) {
  const dataPath = path.join(eigoDir, "content", "after-class.json");
  let raw;
  try {
    raw = fs.readFileSync(dataPath, "utf8");
  } catch {
    throw new AppError(1, `読めません: ${dataPath}`);
  }
  let data;
  try {
    data = JSON.parse(raw.replace(/^﻿/, ""));
  } catch {
    throw new AppError(1, `形が違います: ${dataPath}`);
  }
  if (!isObj(data) || !Array.isArray(data.sessions) || !Array.isArray(data.units)) {
    throw new AppError(1, `形が違います: ${dataPath}`);
  }
  return data;
}

function sessionLabel(s) {
  const month = Number.isInteger(s.month) ? `${s.month}月` : "（月なし）";
  const no = s.no === undefined ? "（番号なし）" : s.no;
  let kind;
  if (s.kind === "regular") kind = `第${no}回`;
  else if (s.kind === "summer") kind = `夏期第${no}回`;
  else kind = `${s.kind === undefined ? "（種類なし）" : s.kind} ${no}回`;
  return `${month} ${kind}`;
}

function analyze(data) {
  const shapeErrors = [];
  const refErrors = [];
  const dupSessions = [];

  // 単元
  const unitMap = new Map();
  const unitIdsSeen = new Set();
  const questionIds = new Set();
  data.units.forEach((unit, idx) => {
    const where = `units[${idx}]`;
    if (!isObj(unit)) {
      shapeErrors.push(`${where}：辞書ではありません`);
      return;
    }
    const title = typeof unit.title === "string" ? unit.title : "";
    if (!isText(unit.id)) {
      shapeErrors.push(`${where}（${title}）：id がありません`);
      return;
    }
    const uid = unit.id;
    if (unitIdsSeen.has(uid)) shapeErrors.push(`単元「${uid}」：id が重複しています`);
    unitIdsSeen.add(uid);
    if (!isGrade(unit.grade)) {
      shapeErrors.push(`単元「${uid}」：grade が 1・2・3 の整数ではありません（${JSON.stringify(unit.grade)}）`);
    }
    let valid = 0;
    let invalid = 0;
    if (!Array.isArray(unit.questions)) {
      invalid += 1;
      shapeErrors.push(`単元「${uid}」：questions が配列ではありません`);
    } else {
      unit.questions.forEach((q, qi) => {
        if (!isObj(q) || !isText(q.id) || !isText(q.t)) {
          invalid += 1;
          shapeErrors.push(`単元「${uid}」：問題 ${qi + 1} 番目に id か t（種類）がありません`);
          return;
        }
        if (questionIds.has(q.id)) {
          invalid += 1;
          shapeErrors.push(`問題「${q.id}」：id が重複しています`);
        }
        questionIds.add(q.id);
        valid += 1;
      });
    }
    // 同じ id の単元が複数あるときは最初のものを使う（あとのものは重複として報告済み）
    if (!unitMap.has(uid)) unitMap.set(uid, { unit, validQuestions: valid, invalid: invalid + (isGrade(unit.grade) ? 0 : 1) });
  });

  // totals
  const totals = isObj(data.totals) ? data.totals : null;
  if (totals === null) {
    shapeErrors.push("totals（学年ごとの回数）がありません");
  } else {
    for (const [k, v] of Object.entries(totals)) {
      if (!GRADES.includes(Number(k)) || String(Number(k)) !== k) {
        shapeErrors.push(`totals「${k}」：1・2・3 以外の学年です`);
      } else if (!Number.isInteger(v) || v < 0) {
        shapeErrors.push(`totals「${k}」：回数が 0 以上の整数ではありません（${JSON.stringify(v)}）`);
      }
    }
  }

  // 回
  const stats = new Map();
  const statOf = (key) => {
    if (!stats.has(key)) stats.set(key, { total: 0, ready: 0, pending: 0, broken: 0, pendingItems: [] });
    return stats.get(key);
  };
  const usedUnitIds = new Set();
  const sessionKeys = new Map();
  const higherUnit = [];
  let lowerCount = 0;

  data.sessions.forEach((session, idx) => {
    const where = `sessions[${idx}]`;
    if (!isObj(session)) {
      shapeErrors.push(`${where}：辞書ではありません`);
      statOf("不明").total += 1;
      statOf("不明").broken += 1;
      return;
    }
    const label = sessionLabel(session);
    const title = typeof session.title === "string" ? session.title : "";
    const gradeOk = isGrade(session.grade);
    const gradeKey = gradeOk ? String(session.grade) : "不明";
    const stat = statOf(gradeKey);
    stat.total += 1;
    const desc = `${gradeOk ? `${session.grade}年` : "学年不明"} ${label} ${title}`.trim();

    let shapeBad = false;
    const bad = (msg) => {
      shapeBad = true;
      shapeErrors.push(`${desc}：${msg}`);
    };
    if (!gradeOk) bad(`grade が 1・2・3 の整数ではありません（${JSON.stringify(session.grade)}）`);
    if (!Number.isInteger(session.month) || session.month < 1 || session.month > 12) bad("month が 1〜12 の整数ではありません");
    if (!isText(session.kind)) bad("kind（regular／summer など）がありません");
    if (!isPosInt(session.no)) bad("no（回の番号）が 1 以上の整数ではありません");
    if (!isText(session.title)) bad("title がありません");

    if (gradeOk && isText(session.kind) && isPosInt(session.no)) {
      const key = `${session.grade}/${session.kind}/${session.no}`;
      if (sessionKeys.has(key)) dupSessions.push(`${session.grade}年 ${label}：${sessionKeys.get(key)} と同じ回が重複しています`);
      else sessionKeys.set(key, `${title}`);
    }

    let unitIds;
    if (Array.isArray(session.units)) {
      unitIds = session.units;
    } else {
      bad("units が配列ではありません");
      unitIds = [];
    }

    let missing = false;
    let unitBad = false;
    let questionCount = 0;
    for (const rawUid of unitIds) {
      const uid = typeof rawUid === "string" ? rawUid : JSON.stringify(rawUid);
      const info = typeof rawUid === "string" ? unitMap.get(rawUid) : undefined;
      if (info === undefined) {
        missing = true;
        refErrors.push(`${desc}：単元「${uid}」が無い`);
        continue;
      }
      usedUnitIds.add(rawUid);
      questionCount += info.validQuestions;
      if (info.invalid > 0) unitBad = true;
      const ug = info.unit.grade;
      if (gradeOk && isGrade(ug)) {
        if (ug > session.grade) higherUnit.push(`${desc}：${ug}年の単元「${rawUid}」を使っています`);
        else if (ug < session.grade) lowerCount += 1;
      }
    }

    if (missing || shapeBad || unitBad) {
      stat.broken += 1;
    } else if (questionCount >= 1) {
      stat.ready += 1;
    } else {
      stat.pending += 1;
      if (stat.pendingItems.length < 5) stat.pendingItems.push(`${label} ${title}`);
    }
  });

  // 回数の食い違い（学年は 1〜3 を必ず見る）
  const mismatches = [];
  for (const g of GRADES) {
    const key = String(g);
    const has = totals !== null && Object.prototype.hasOwnProperty.call(totals, key);
    const count = stats.has(key) ? stats.get(key).total : 0;
    if (!has) {
      if (totals !== null && count > 0) mismatches.push(`${g}年：totals に無い（sessions は ${count} 回）`);
    } else if (totals[key] !== count) {
      mismatches.push(`${g}年：totals は ${totals[key]} 回、sessions は ${count} 回`);
    }
  }

  // 使われていない単元
  const unused = [];
  for (const [uid, info] of unitMap) {
    if (!usedUnitIds.has(uid)) unused.push(`${uid}（${typeof info.unit.title === "string" ? info.unit.title : ""}）`);
  }

  return { stats, shapeErrors, refErrors, dupSessions, mismatches, unused, higherUnit, lowerCount, data };
}

function render(eigoDir, a) {
  const { stats, shapeErrors, refErrors, dupSessions, mismatches, unused, higherUnit, lowerCount, data } = a;
  const errors = shapeErrors.length + refErrors.length + dupSessions.length + mismatches.length;
  const cautions = unused.length + higherUnit.length;
  const warnings = [];
  if (data.sessions.length === 0) warnings.push("授業の回（sessions）が 1 件もありません。下の「なし」は問題なしの意味ではありません。");
  if (data.units.length === 0) warnings.push("単元（units）が 1 件もありません。下の「なし」は問題なしの意味ではありません。");

  const keys = [...GRADES.map(String).filter((g) => stats.has(g)), ...(stats.has("不明") ? ["不明"] : [])];
  const rows = keys.map((g) => {
    const s = stats.get(g);
    return `| ${g === "不明" ? "学年不明" : `${g}年`} | ${s.total} | ${s.ready} | ${s.pending} | ${s.broken} |`;
  });

  const list = (items) => (items.length > 0 ? items.map((x) => `- ${x}`) : ["（なし）"]);
  const L = [];
  L.push("# 授業と復習の対応表（えいご）", "");
  L.push(`## えいご（${eigoDir}）`, "");
  L.push(`**判定：誤り ${errors} 件、注意 ${cautions} 件**（このツールが見る項目の範囲です。問題の中身や英文の正しさは見ていません）`, "");
  for (const w of warnings) L.push(`**警告：${w}**`, "");
  L.push("| 学年 | 全回 | 問題あり | 準備中 | 参照切れ・形の誤り |", "|---|---|---|---|---|", ...rows, "");
  L.push(`### 参照の誤り（${refErrors.length} 件）`, "", ...list(refErrors), "");
  L.push(`### データの形の誤り（${shapeErrors.length} 件）`, "", ...list(shapeErrors), "");
  L.push(`### 同じ回の重複（${dupSessions.length} 件）`, "", ...list(dupSessions), "");
  L.push(`### 回数の食い違い（${mismatches.length} 件）`, "", ...list(mismatches), "");
  L.push(`### 使われていない単元（${unused.length} 件）`, "", ...list(unused), "");
  L.push(
    `### 回の学年より上の単元を使う回（${higherUnit.length} 件）`,
    "",
    `（回の学年より下の単元を使う回は ${lowerCount} 回あります。復習として使うことがあるので一覧にしていません）`,
    "",
    ...list(higherUnit),
    ""
  );
  L.push("### 準備中の最初の回（学年ごとに 5 回まで）", "");
  if (keys.length === 0) L.push("（なし）");
  for (const g of keys) {
    const items = stats.get(g).pendingItems;
    L.push(`- ${g === "不明" ? "学年不明" : `${g}年`}：${items.length > 0 ? items.join("、") : "（なし）"}`);
  }
  return { text: `${L.join("\n")}\n`, errors, warnings: warnings.length };
}

function main() {
  const { eigo, out } = parseArgs(process.argv.slice(2));
  const dataPath = path.join(eigo, "content", "after-class.json");
  if (out !== null && (realOrSelf(out) === realOrSelf(dataPath) || insideDir(out, eigo))) {
    throw new AppError(2, `出力先が放課後えいごのフォルダーの中です（データの上書きを防ぎました）: ${out}`);
  }
  const data = loadJson(eigo);
  const result = render(eigo, analyze(data));
  if (out !== null) {
    try {
      fs.writeFileSync(out, result.text, "utf8");
    } catch {
      throw new AppError(1, `書けません: ${out}`);
    }
  } else {
    process.stdout.write(result.text);
  }
  // 誤りか警告があるときは 3（表は出したうえで）。問題なしのときだけ 0。
  process.exitCode = result.errors > 0 || result.warnings > 0 ? 3 : 0;
}

try {
  main();
} catch (err) {
  if (err instanceof AppError) {
    process.stderr.write(`${err.message}\n`);
    process.exit(err.exitCode);
  }
  process.stderr.write(`${String(err && err.message ? err.message : err).replace(/\r?\n/g, " ")}\n`);
  process.exit(1);
}
