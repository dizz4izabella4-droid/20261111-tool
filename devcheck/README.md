# devcheck（全作品共通の点検。アプリは読み込まない、2026-12-20）

リポジトリ直下で実行する。どちらも読むだけで、ファイルは変えない。

- `python3 devcheck/storage_keys.py [--all]`：ブラウザに保存する名前（localStorage・sessionStorage・IndexedDB）が、2つ以上の作品でぶつかっていないか。0件なら終了コード 0。わざと共有している名前は中の `SHARED` に書く。このリポジトリの中だけを見る（同じサイトのほかのリポジトリは見ていない）。
- `python3 devcheck/phone_check.py 作品フォルダ名やページ… [--out 画像の置き場所] [--devices …]`：iPhone SE・iPhone 13・iPad の画面で開き、ページのエラー・横のはみ出し（不合格）と、ボタンの文字の折れ・押しにくい小さいボタン（注意）を文字で出す。見るページの一覧は中の `PAGES`。Playwright が要る（Chromium がなければ google-chrome を使う）。公開ページが開けない環境では `PHONE_BASE=http://127.0.0.1:18765/` とし、リポジトリ直下で `python3 -m http.server 18765 --bind 127.0.0.1`。

結果は文字で読めるようにしてあるので、画像（--out）は不合格や注意のページだけ開けばよい。
