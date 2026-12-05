#!/bin/bash
# 読み上げ録音（サーバー版）：Mac ではこのファイルをダブルクリック
cd "$(dirname "$0")" || exit 1
for p in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$p" >/dev/null 2>&1 && "$p" -c 'import sys; sys.exit(0 if (3,10) <= sys.version_info[:2] <= (3,13) else 1)' 2>/dev/null; then
    exec "$p" start.py
  fi
done
echo "Python 3.10〜3.13 が見つかりません。https://www.python.org/downloads/ から入れてください。"
read -r -p "Enter で閉じます"
