// 読みこみの点検（2026-12-21）。sansu/ で  node tools/after_check/load_check.cjs [回数（既定 300）]
// after-class-gen.js を何度も読みこみ、毎回 AFTER_GEN ができるかを見る。関数の外に「if (Math.random() …) return」が入ると、
// エラーも出ずにときどき読みこみが途中で終わり、ページの「授業のあとに」が出なくなる（2026-12-21 に nijibunsho で見つけた）。
const fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../after-class-gen.js"), "utf8"), N = +process.argv[2] || 300;
let bad = 0;
for (let i = 0; i < N; i++) {
  const ctx = { window: {}, Math, Number, String, console }; vm.createContext(ctx);
  try { vm.runInContext(src, ctx) } catch (e) { bad++; continue }
  if (!ctx.window.AFTER_GEN) bad++;
}
console.log(`読みこみの失敗 ${bad} 件（${N} 回）`);
process.exit(bad ? 1 : 0);
