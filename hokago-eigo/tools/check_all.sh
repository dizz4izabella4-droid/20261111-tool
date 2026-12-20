#!/bin/bash
# 放課後えいごの点検をまとめて走らせる（2026-12-20）。リポジトリ直下か hokago-eigo/ で  bash hokago-eigo/tools/check_all.sh [--quick]
# 出力は1項目1行。最後に「合格」と出たときだけ公開する。落ちた項目だけ、続けて中身（最初の数行）を出す。
# --quick：ブラウザを使うテスト（tests/*.cjs、約3分）を飛ばす。教材の JSON だけ直したときの途中確認用。
cd "$(dirname "$0")/.." || exit 1
ng=0
run() { # 名前 合格の条件（正規表現） コマンド…
  local name=$1 pat=$2; shift 2
  local out; out=$("$@" 2>&1); local code=$?
  local last; last=$(echo "$out" | grep -E "$pat" | tail -1)
  if [ $code = 0 ] && [ -n "$last" ]; then echo "OK   $name：$last"; else echo "NG   $name"; echo "$out" | grep -vE "^(PASS|\[注意\])" | tail -6 | sed 's/^/     /'; ng=1; fi
}
run "教材の検査" "エラー 0" python3 tools/check_content.py
run "授業のあとにの検査" "^エラー 0" python3 tools/check_after_class.py
run "声の検査" "欠け 0.*ファイル無し 0.*食い違う 0" python3 tools/check_voices.py
if [ "$1" != "--quick" ]; then
  for t in tests/*.cjs; do run "テスト $(basename "$t")" "FAIL 0$" node "$t"; done
fi
[ $ng = 0 ] && echo "合格" || { echo "不合格"; exit 1; }
