// eigo_lesson_map.mjs の自己検査（架空データだけ）。  node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOOL = path.join(ROOT, "eigo_lesson_map.mjs");

const run = (args, cwd = ROOT) => {
  const r = spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8", cwd });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

function fixture(data, raw) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eigo-lm-"));
  fs.mkdirSync(path.join(dir, "content"));
  const file = path.join(dir, "content", "after-class.json");
  fs.writeFileSync(file, raw ?? JSON.stringify(data));
  return { dir, file };
}
const Q = (id) => ({ id, t: "blank" });
const S = (o) => ({ grade: 1, month: 4, kind: "regular", no: 1, title: "t", units: ["a"], ...o });
const U = (o) => ({ id: "a", grade: 1, title: "A", questions: [Q(`${o.id ?? "a"}1`)], ...o });
const good = () => ({ totals: { 1: 1, 2: 0, 3: 0 }, sessions: [S({})], units: [U({})] });
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

test("同梱サンプルが sample_report.md と一致する", () => {
  const r = run(["--eigo", "sample/eigo"]);
  assert.equal(r.out, fs.readFileSync(path.join(ROOT, "sample_report.md"), "utf8"));
  assert.equal(r.code, 3); // 誤りがあるサンプルなので 3
});

test("正常なデータは誤り 0 件・終了コード 0", () => {
  const { dir } = fixture(good());
  const r = run(["--eigo", dir]);
  assert.equal(r.code, 0);
  assert.match(r.out, /判定：誤り 0 件、注意 0 件/);
  assert.match(r.out, /\| 1年 \| 1 \| 1 \| 0 \| 0 \|/);
});

test("空データは警告つき（なし だけで終わらない）", () => {
  const { dir } = fixture({ totals: {}, sessions: [], units: [] });
  const r = run(["--eigo", dir]);
  assert.equal(r.code, 3);
  assert.match(r.out, /警告：授業の回（sessions）が 1 件もありません/);
  assert.match(r.out, /警告：単元（units）が 1 件もありません/);
});

test("学年なし・対応外の学年が学年不明として誤りに出る", () => {
  const d = good();
  d.sessions.push(S({ grade: undefined, no: 2 }), S({ grade: 9, no: 3 }), S({ grade: "1", no: 4 }));
  const r = run(["--eigo", fixtureDir(d)]);
  assert.equal(r.code, 3);
  assert.match(r.out, /\| 学年不明 \| 3 \| 0 \| 0 \| 3 \|/);
  assert.match(r.out, /grade が 1・2・3 の整数ではありません/);
  assert.doesNotMatch(r.out, /undefined年/);
});
function fixtureDir(d) {
  return fixture(d).dir;
}

test("参照切れ・単元id重複・idなし・同じ回の重複を誤りにする", () => {
  const d = good();
  d.sessions.push(S({ no: 2, units: ["nothing"] }), S({ no: 1, title: "dup" }));
  d.units.push(U({ title: "second a", questions: [] }), { title: "noid", questions: [Q("z")] });
  d.totals[1] = 3;
  const r = run(["--eigo", fixtureDir(d)]);
  assert.match(r.out, /単元「nothing」が無い/);
  assert.match(r.out, /単元「a」：id が重複/);
  assert.match(r.out, /units\[2\]（noid）：id がありません/);
  assert.match(r.out, /同じ回が重複しています/);
  // 重複した単元は最初のものを使うので、問題ありの回が準備中に化けない
  assert.match(r.out, /\| 1年 \| 3 \| 2 \| 0 \| 1 \|/);
});

test("壊れた問題だけの単元は問題ありにならない", () => {
  const d = good();
  d.units = [U({ questions: [{}, null, "x", 5] })];
  const r = run(["--eigo", fixtureDir(d)]);
  assert.match(r.out, /\| 1年 \| 1 \| 0 \| 0 \| 1 \|/);
  assert.match(r.out, /問題 1 番目に id か t/);
});

test("問題idの重複・questions不正・unitsが配列でない回", () => {
  const d = good();
  d.units = [U({ questions: [Q("q"), Q("q")] }), U({ id: "b", questions: "oops" })];
  d.sessions = [S({ units: "a" })];
  const r = run(["--eigo", fixtureDir(d)]);
  assert.match(r.out, /問題「q」：id が重複/);
  assert.match(r.out, /単元「b」：questions が配列ではありません/);
  assert.match(r.out, /units が配列ではありません/);
});

test("totals の欠け・不正・食い違い・対応外キー", () => {
  const d = good();
  d.totals = { 1: "1", 2: 5, 7: 1 };
  const r = run(["--eigo", fixtureDir(d)]);
  assert.match(r.out, /totals「1」：回数が 0 以上の整数ではありません/);
  assert.match(r.out, /totals「7」：1・2・3 以外の学年/);
  assert.match(r.out, /2年：totals は 5 回、sessions は 0 回/);
  const none = good();
  delete none.totals;
  assert.match(run(["--eigo", fixtureDir(none)]).out, /totals（学年ごとの回数）がありません/);
});

test("回の学年より上の単元は注意に出し、下の単元は件数だけ", () => {
  const d = good();
  d.units.push(U({ id: "hi", grade: 3 }), U({ id: "lo", grade: 1 }));
  d.sessions = [S({ grade: 2, units: ["hi"] }), S({ grade: 2, no: 2, units: ["lo"] })];
  d.totals = { 1: 0, 2: 2, 3: 0 };
  const r = run(["--eigo", fixtureDir(d)]);
  assert.match(r.out, /3年の単元「hi」を使っています/);
  assert.match(r.out, /下の単元を使う回は 1 回/);
  assert.match(r.out, /判定：誤り 0 件、注意 \d 件/);
});

test("実データ風の構造（夏期・中3）でも誤り 0 件", () => {
  const d = {
    totals: { 1: 1, 2: 1, 3: 1 },
    sessions: [S({ units: ["a"] }), S({ grade: 2, kind: "summer", units: ["b"] }), S({ grade: 3, units: ["c"] })],
    units: [U({}), U({ id: "b", grade: 2 }), U({ id: "c", grade: 3, passages: { p: { lines: [["x", "Hi."]] } } })],
  };
  const r = run(["--eigo", fixtureDir(d)]);
  assert.equal(r.code, 0, r.out);
});

test("--out はデータを上書きしない（同じファイル・同じフォルダーの中は拒否）", () => {
  const { dir, file } = fixture(good());
  const before = sha(file);
  for (const target of [file, path.join(dir, "content", "report.md"), path.join(dir, "report.md")]) {
    const r = run(["--eigo", dir, "--out", target]);
    assert.equal(r.code, 2, target);
    assert.match(r.err, /上書きを防ぎました/);
  }
  assert.equal(sha(file), before);
  assert.equal(fs.readdirSync(path.join(dir, "content")).length, 1);
});

test("--out を別の場所にすると書き出し、データは変わらない", () => {
  const { dir, file } = fixture(good());
  const before = sha(file);
  const out = path.join(os.tmpdir(), `eigo-lm-out-${process.pid}.md`);
  const r = run(["--eigo", dir, "--out", out]);
  assert.equal(r.code, 0);
  assert.equal(r.out, "");
  assert.match(fs.readFileSync(out, "utf8"), /^# 授業と復習の対応表（えいご）/);
  assert.equal(sha(file), before);
  fs.rmSync(out);
});

test("シンボリックリンク経由の --out もデータを上書きしない", { skip: process.platform === "win32" }, () => {
  const { dir, file } = fixture(good());
  const link = path.join(os.tmpdir(), `eigo-lm-link-${process.pid}.md`);
  fs.symlinkSync(file, link);
  const before = sha(file);
  const r = run(["--eigo", dir, "--out", link]);
  fs.rmSync(link);
  assert.equal(r.code, 2);
  assert.equal(sha(file), before);
});

test("読めない・壊れた・形の違うデータは終了コード 1", () => {
  assert.equal(run(["--eigo", path.join(os.tmpdir(), "no-such-eigo-dir")]).code, 1);
  assert.equal(run(["--eigo", fixture(null, "").dir]).code, 1);
  assert.equal(run(["--eigo", fixture(null, "not json").dir]).code, 1);
  assert.equal(run(["--eigo", fixture([1, 2]).dir]).code, 1);
  assert.equal(run(["--eigo", fixture({ sessions: [] }).dir]).code, 1);
});

test("BOM付きJSONは読める", () => {
  const { dir } = fixture(null, `﻿${JSON.stringify(good())}`);
  assert.equal(run(["--eigo", dir]).code, 0);
});

test("使い方の誤り・さんすう指定は終了コード 2", () => {
  for (const args of [[], ["--eigo"], ["--eigo", "--out", "x"], ["--eigo", "a", "--eigo", "b"], ["--bogus"], ["--sansu", "x"]]) {
    assert.equal(run(args).code, 2, args.join(" "));
  }
  assert.match(run(["--sansu", "x"]).err, /えいご専用/);
});
