#!/bin/bash
# 読み上げ録音（サーバー版）を Mac / Linux で起動する。ターミナルに次の1行を貼って Enter：
#   curl -fsSL https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice/server-kit/install.sh | bash
# 1. uv（Python の準備をする道具。Astral 社、無料）が無ければ入れる
# 2. 読み上げ録音のファイルを ~/text-to-voice-server に入れる（あれば新しくする。models と .venv は残す）
# 3. uv が Python 3.12 を用意して start.py を動かす（初回は部品とモデル 約400MB をダウンロード）
# ターミナルから取ってくるので、Mac の「検証できませんでした」の警告は出ない。2回目からも同じ1行で起動する。
set -euo pipefail
BASE="${TTV_BASE:-https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice}"
DIR="$HOME/text-to-voice-server"
say() { printf '\n%s\n' "$*"; }

UV="$(command -v uv || true)"
[ -z "$UV" ] && [ -x "$HOME/.local/bin/uv" ] && UV="$HOME/.local/bin/uv"
if [ -z "$UV" ]; then
  say "【準備】uv（Python を用意する道具）を入れています…"
  curl -LsSf https://github.com/astral-sh/uv/releases/latest/download/uv-installer.sh | env UV_NO_MODIFY_PATH=1 sh >/dev/null
  UV="$HOME/.local/bin/uv"
fi

say "【準備】読み上げ録音のファイルを $DIR に入れています…"
TMP="$(mktemp -d)"
curl -fsSL "$BASE/text-to-voice-server.zip" -o "$TMP/kit.zip"
mkdir -p "$DIR"
( cd "$TMP" && unzip -oq kit.zip && cp -R text-to-voice-server/. "$DIR/" )
rm -rf "$TMP"

cd "$DIR"
exec "$UV" run --no-project --python 3.12 python start.py
