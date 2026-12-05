# 読み上げ録音（text-to-voice）

好きな英文（日本語の文も可）を入れると、放課後えいごと同じ声（Kokoro-82M・同じ配合・同じ速さ）で読み上げて、録音データ（MP3 / WAV）にする道具です。
使い方は2つあります。

| | ブラウザだけで使う（公開サイト） | 自分のパソコンで server.py を起動 |
|---|---|---|
| 準備 | なし（最初に「声を読み込む」でモデルを約 90MB／310MB ダウンロード。次からはブラウザに保存したものを使う） | Python・ffmpeg・モデル（下の「用意するもの」） |
| 声を作る場所 | このブラウザの中（入れた文はどこにも送らない） | 自分のパソコンの Python |
| 速さ | 1分の音声に数十秒〜数分（端末しだい。GPU が使えれば速い） | 速い |

画面は同じ `index.html` です。開いたときに server.py が見つかればそちらを使い、無ければブラウザで声を作ります。

## ブラウザだけで使う

公開サイト（`https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice/`）を開き、

1. 「声のモデル」で **軽量**（約 90MB・おすすめ）か **高品質**（約 310MB・アプリの音声を作ったのと同じモデル）を選び、「声を読み込む」。
   - 2回目からは自動で読み込みます（ブラウザに保存されているため。消したいときはサイトのデータを削除）。
   - どちらも CPU で動きます（GPU＝WebGPU は端末によって無音や雑音になることがあるため使わない）。
2. 下の「画面の使い方」と同じ。

- パソコンの Chrome・Edge・Safari（新しい版）で使ってください。スマホはメモリが足りずに止まることがあります。
- モデルと部品はインターネットから読み込みます（Hugging Face の `onnx-community/Kokoro-82M-v1.0-ONNX`、jsDelivr の `kokoro-js@1.2.1`・`lamejs@1.2.1`）。リポジトリには入れていません。
- 読みの手直し（`content/voice-fixes.json`）が公開されていれば、それも使います。
- MP3 の音質は 48〜160kbps（24kHz の MP3 の上限が 160kbps のため。server.py 版は 192kbps も選べる）。

声の設定は `tools/build_voices.py` の `VOICES`・`SPEED` です。ブラウザ版は同じ内容を `voices.json` に写して読みます。**配役を変えたら `voices.json` も直してください**（`test_render.py` が食い違いを知らせます）。
アプリ本体のファイルは変えません。

## サーバー版をダウンロードして使う（リポジトリ不要）

ターミナルに1行貼るだけで、uv（Astral 社の Python 準備ツール）が Python 3.12 を用意し、ファイルをホームフォルダの `text-to-voice-server` に入れて `start.py` を動かす（初回は部品とモデル 約400MB）。
ダブルクリックで開くファイル（.command / .bat）は、Mac の「検証できませんでした」で開けないため、2026-12-05 にやめた。ターミナルから取ってきたファイルは止められない。

- Mac / Linux：`curl -fsSL https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice/server-kit/install.sh | bash`
- Windows（PowerShell）：`powershell -ExecutionPolicy Bypass -c "irm https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice/server-kit/install-windows.ps1 | iex"`

終わるときは、画面右上の「⏻ 終了」（`POST /api/quit`。同じ画面からだけ受け付ける）か、ターミナルで control＋C。2回目からも同じ1行（ファイルを新しくして、すぐ起動）。zip を自分で展開した場合は、Python 3.10〜3.13 で `python3 start.py`。
zip は `server-kit/make_kit.py` で作る（`render.py` などを直したら作り直す。`test_render.py` が古い zip を知らせる）。試すときは `TTV_BASE=file:///<このフォルダ>` で取ってくる場所を変えられる。
日本語の行は、`misaki[ja]`（fugashi＋unidic-lite の辞書。約 50MB）で音素にし、`voices.json` の `JA_VOICES` の声で読む。ブラウザ版は `ja/ja-g2p.js`（misaki の ja.py を JavaScript に写したもの。辞書は kuromoji.js の IPADIC、約 18MB を初回に読み込む）。
詳しくは zip の中の `はじめに.txt`。zip は `server-kit/make_kit.py` で作ります（`render.py` などを直したら作り直す。`test_render.py` が古い zip を知らせます）。

## 用意するもの（server.py で使うとき。最初の一回）

`addons/voice-fix/README.md` と同じです。すでに voice-fix が動くなら、追加の準備はありません。

1. Python 3 と ffmpeg（Mac なら `brew install ffmpeg`）
2. `pip install kokoro-onnx==0.6.1 onnxruntime soundfile`
3. モデル2つ（約350MB）を好きなフォルダに置く。**リポジトリには入れない。**
   https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1 から
   `kokoro-v1.0.onnx` と `voices-v1.0.bin`

## 自分のパソコンで使う（server.py）

リポジトリ直下で：

```
python3 hokago-eigo/addons/text-to-voice/server.py --models <モデルのフォルダ>
```

→ ブラウザで http://localhost:8766/ を開く（voice-fix は 8765 なので同時に動かせる）。

### 画面の使い方

1. 読ませたい英文を入れる。
2. 話者・速さ・台詞の間・形式（MP3 / WAV）を選ぶ。
3. 「読ませる」（Ctrl+Enter）。できたらすぐ流れる（ブラウザ版は、できた行から順に流れる）。保存しなくても下の再生ボタンで何度でも聞ける。同じ文・同じ設定でもう一度押すと、作り直さずに頭から流す。下の一覧の行をクリックすると、その台詞から再生。
4. ファイルがほしいときは「音声ファイルを保存」でダウンロード。「区間（JSON）を保存」で、各行の開始・終了時刻も保存できる。

`--stub` を付けると、モデルなしで画面だけ試せます（声の代わりに「ピー」という音）。

## コマンドで使う

```
python3 hokago-eigo/addons/text-to-voice/render.py --models <モデルのフォルダ> --text "Hello! Nice to meet you." -o hello.mp3
python3 hokago-eigo/addons/text-to-voice/render.py --models <モデルのフォルダ> --file script.txt --speaker mio -o talk.mp3 --segments
```

出力ファイルの拡張子（`.mp3` / `.wav`）で形式が決まります。`--segments` を付けると `talk.json` に区間も書きます。
`--speed`（0.6〜1.4）・`--gap`（秒）・`--bitrate`（MP3）・`--no-fixes` は `--help` を見てください。環境変数 `KOKORO_DIR` でも `--models` の代わりになります。

## 台本の書き方

1行が1つの台詞です。行と行のあいだに無音を入れてつなぎます（既定 0.55 秒。話者が替わると +0.2 秒、空行で +0.5 秒。アプリの会話音声と同じ間）。

```
Hello!                      ← 「話者」で選んだ声（既定 you）
mio: Nice to meet you.      ← 「話者名: 」を付けた行だけ、その声で読む
[sora] See you tomorrow.    ← 「[話者名] 」でもよい
[brown]                     ← 話者名だけの行は、以降の行の話者を替える
（空行）                    ← 段落の切れ目
```

- 話者名は `you` / `mio` / `sora` / `brown`。それ以外の「Note: …」などは英文としてそのまま読みます。
- 英数字がない行（`---` など）は読み飛ばします。
- 300文字を超える行は、文ごとに分けて読んでつなぎます（区間は1行ぶん）。1回の上限は 20,000 文字。

## 出力

| 形式 | 中身 |
|---|---|
| MP3 | 24kHz・モノラル・既定 48kbps（アプリの音声と同じ）。音質は 64〜192kbps も選べる |
| WAV | 24kHz・モノラル・16bit |
| 区間 JSON | `{"src", "duration", "segments":[{"index","speaker","text","start","end"}]}`（秒）。MP3 は符号化のため実際の再生位置が数十ミリ秒ずれることがある |

## 手直しとの関係

`content/voice-fixes.json`（voice-fix で作る読みの手直し）に、同じ「話者|英文」があれば、その直しを使います。
アプリで読まれる文と同じ文を入れたときに、アプリと同じ読みになります。使いたくないときは、画面のチェックを外すか `--no-fixes`。
手直しを**書き込む**ことはしません（それは voice-fix の役目です）。

## 点検

```
python3 hokago-eigo/addons/text-to-voice/test_render.py
```

モデルなしで動きます。台本の読み取り、間と区間の計算、WAV / MP3 の出力、入力の拒否、`voices.json` と `build_voices.py` の一致を確かめます。声の出来は確かめません（耳で聴いてください）。

## ファイル

| ファイル | 役目 |
|---|---|
| `render.py` | 台本 → 声 → MP3 / WAV（コマンドとしても、画面からも使う） |
| `server.py` | 画面用のサーバー（`POST /api/render`、`GET /api/config`） |
| `index.html` | 画面（server.py が無ければブラウザ版で動く） |
| `tts-worker.js` | ブラウザ版の声づくり（Web Worker。Kokoro をブラウザで動かす） |
| `voices.json` | ブラウザ版・配布版が読む配役（`build_voices.py` の写し）と、日本語の行の声 `JA_VOICES` |
| `ja/` | ブラウザ版の日本語の読み（`ja-g2p.js`、misaki の表 `hepburn.json`・単語表 `ja-words.txt.gz`。misaki は Apache-2.0） |
| `server-kit/` | 1行起動のスクリプト（`install.sh`・`install-windows.ps1`）、zip に入る `start.py`・`はじめに.txt`、zip を作る `make_kit.py` |
| `text-to-voice-server.zip` | 配布用（サーバー版）。モデルは入っていない |
| `test_render.py` | 点検 |
