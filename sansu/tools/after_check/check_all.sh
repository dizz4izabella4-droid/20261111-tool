#!/bin/bash
# 授業のあとにの点検をまとめて走らせる（2026-12-20。答えの検算 recalc.cjs を足した）。sansu/ で  bash tools/after_check/check_all.sh [回数]
# 最後に「合格」と出たときだけ公開する。2026-12-21：読みこみの点検 load_check.cjs を先頭に足した。
cd "$(dirname "$0")/../.." || exit 1
N=${1:-1500}; ng=0
d=$(grep -oE "^  function [a-zA-Z0-9_]+" after-class-gen.js | sort | uniq -d); [ -n "$d" ] && { echo "同じ名前の関数：$d"; ng=1; }
node tools/after_check/load_check.cjs || ng=1
t=$(for f in tests/*.cjs; do node "$f" | tail -1; done); n=$(echo "$t" | grep -c PASS); m=$(ls tests/*.cjs | wc -l); echo "テスト PASS $n / $m"; [ "$n" = "$m" ] || ng=1
a=$(node tools/after_check/after_check.cjs "$N" 2>&1); echo "$a" | grep -E "件" | grep -v "^ "
echo "$a" | grep -E "^(表記の問題|解き方の同じ|解き方に|選択肢が|答えの不一致)" | grep -vE "[^0-9]0 件" | grep -q . && ng=1
r=$(node tools/after_check/recalc.cjs "$N" 2>&1); echo "$r" | grep -E "^(解き方の式|検算のずれ)"; echo "$r" | grep -q "^検算のずれ 0 件" || { echo "$r" | grep -vE "^(解き方の式|検算のずれ|参考)" | head -10; ng=1; }
node tools/after_check/preview_check.cjs 2>&1 | grep -v " OK$"
g=$(cd tools/gen_check && node gen_check.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js | grep "^## 問題が見つかった"); echo "gen_check：$g（2026-12-20 時点は 3 件が前からの分）"
[ $ng = 0 ] && echo "合格" || { echo "不合格"; exit 1; }
