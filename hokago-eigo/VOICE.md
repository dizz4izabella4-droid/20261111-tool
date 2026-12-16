# 放課後えいご｜声（音声）の作り方

どのAIでも、この1枚だけで声を作り直せるようにした手順書です。迷ったら番号どおりに進めてください。
（会話の収録音声 `audio/<会話id>.mp3` は別物です。`HANDOFF.md` の「素材」を見る。ここで扱うのは、一文ずつの合成の声 `audio/c/*.mp3` です。）

## 1. 何を作るか

アプリが読み上げる英文を、前もって一文ずつ MP3 にします。アプリは `audio/clips.json`（「話者|英文」→ファイル名）を引き、あればそのファイルを再生します。無い文だけ、端末の合成音声で読みます。

- 出力：`audio/c/<話者>-<12桁>.mp3`（24kHz・モノラル・48kbps）と `audio/clips.json`
- 声のエンジン：Kokoro-82M v1.0（Apache-2.0）。複数の声を割合で混ぜて、キャラの声にする。
- 速度：`SPEED = 0.95`（`tools/build_voices.py`）

## 2. 配役（2026-12-05 決定、追加モジュールは 2026-12-09 に正式化）

配役の正本は `tools/build_voices.py` の `VOICES`。下の表はその写し。食い違ったらコードが正しい。

| 話者キー | 役 | 声の配合 |
|---|---|---|
| `you` | あなた（主人公。リスニング用に声だけ使う。絵には出さない） | am_adam 100% |
| `mio` | ミオ | af_bella 70% ＋ jf_alpha 30% |
| `sora` | ソラ | am_adam 70% ＋ af_heart 30% |
| `brown` | ブラウン先生 | af_jessica 100% |
| `girlB` | アオイ（アプリ内の id は denim）。**単語・例文の収録をこれから増やさない**（日本語の声が元で英語の発音が苦手な設定。すでに録音した分は残す。新しい語は denim を飛ばして割り当てる） | jf_nezumi 50% ＋ jf_tebukuro 50% |
| `girlC` | ヒナタ（アプリ内の id は teal） | af_jessica 30% ＋ jf_tebukuro 70% |

未使用の候補（`RESERVED`）：adultF1 ＝ af_heart、adultF2 ＝ af_bella。

現在は 8151 文（mio 3688、girlB 1228、girlC 1228、brown 1258、you 643、sora 106。2026-12-16）。単語クエストの語彙（高校2047語・ネイティブ325語）の声を含む。アオイ(denim)の語には、聞き流しモード用にミオの声の録音も別に持っている。

## 3. 準備（1回だけ）

1. Python 3.10 以上と `ffmpeg` を用意する。
2. 次を入れる（動作確認ずみの版）：`pip install kokoro-onnx==0.6.1 soundfile` （onnxruntime 1.23、numpy 2.2、phonemizer、espeakng-loader は一緒に入る）。
   - 環境によっては `--break-system-packages` が要る。仮想環境（venv）を使うと安全。
3. モデル2つを、リポジトリの**外**のフォルダに置く（合計約350MB。リポジトリには入れない）。
   - `kokoro-v1.0.onnx`（約325MB）
   - `voices-v1.0.bin`（約28MB）
   - 取得元：`https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx` と同じ場所の `voices-v1.0.bin`（リリースのページ：`.../releases/tag/model-files-v1.1`）
4. ネットワークが制限されている環境では、GitHub のリリースと pip は通ることが多い。Hugging Face は通らないことがある。通らなければ、利用者にモデルを渡してもらう。

## 4. 声を作る手順

英文を足したり直したりしたあとは、必ずこの順に実行する。

1. 最新の `main` を取る（`git pull`）。
2. 追加モジュール（単語クエスト・語順パズル・チャット＋）の台詞を変えたときだけ：
   `python3 hokago-eigo/tools/collect_addon_voices.py`
   → `content/addon-voice-lines.json` が更新される。
3. 作る文の一覧を見る（何も作らない）：
   `python3 hokago-eigo/tools/build_voices.py --models <モデルのフォルダ> --list`
   → 末尾の「N 文」と、各行の話者が想定どおりか見る。「VOICES に声がない話者」と出たら、`VOICES` に足す。
4. 作る：
   `python3 hokago-eigo/tools/build_voices.py --models <モデルのフォルダ>`
   - すでにあるファイルは作り直さない（文・声の配合・速度・手直しが同じなら同じファイル名になる）。新しい文だけが作られる。
   - 目安：19文で約10秒、165文で約1分。
   - 声の配合や `SPEED` を変えたときだけ `--all` を付けて全部作り直す。
5. 検査する（モデル不要）：
   `python3 hokago-eigo/tools/check_voices.py`
   → 「欠け 0／ファイル無し 0／食い違い 0」で終了コード 0 なら合格。
6. 教材と画面の検査：
   `python3 hokago-eigo/tools/check_content.py`（エラー 0）
   `node hokago-eigo/tests/smoke.cjs`（FAIL 0）
7. `audio/c/` と `audio/clips.json` を**一緒に**コミットする。
   - 手順 4 の終わりに「使われなくなったファイル」が出たら、消してよい。消す前に利用者に知らせる。

## 4.5 単語を足す（単語クエストの高校・ネイティブ）

1. `content/vocab-high.txt`（高校）か `content/vocab-native.txt`（ネイティブ）の**末尾に**1行足す。形：`英単語|品詞|日本語の意味|例文|例文の日本語訳`。途中に入れない（行の順で担当キャラ＝声のファイル名が決まる）。
2. `python3 hokago-eigo/tools/build_vocab_extra.py` → `content/vocab-extra.json` ができる。「エラー」が出たら直す（重複・項目不足など）。
3. `python3 hokago-eigo/tools/collect_addon_voices.py`
4. 手順 4 の「声を作る」以降（3 → 7）を行う。
- 現在：高校 197 語、ネイティブ 162 語。英語・日本語・例文は AI が書いたもので、人の目では確かめていない。

## 5. 守ること

- `audio/clips.json` は手で直さない。必ず `build_voices.py` に書かせる。
- 声のファイル名は文と配合から決まる。**配合や速度を変えると全ファイルの名前が変わる**ので、変えるときは利用者の了解を取り、`--all` で作り直して全部コミットする。
- 新しい話者を足すときは、`VOICES` に足し、話者キーを英数字にする。台詞を拾う場所（`build_voices.py` の `collect()`、追加モジュールは `collect_addon_voices.py`）も合わせる。
- 主人公（`you`）の声はリスニングに必要。絵には主人公を描かない。
- 作った声は耳で聴かない限り「良い」と言い切らない。確認の欄には「検査は通った／耳では未確認」と正直に書く。
- 1ファイル 25MB を超えるものを作らない（声は1本数十KB）。

## 6. 読みの手直し

読み間違いは `content/voice-fixes.json`（`"話者|英文"` → `sayAs`・`phonemes`・`speedScale`）で直す。ファイルは今は無い（手直しなし）。作るときの形は `build_voices.py` の `load_fixes()` と、`DESIGN.md` の「音声」を見る。直したら手順 4 を実行する。
試聴して直す道具（`addons/voice-fix/`）と、好きな英文を同じ声で読む道具（`addons/text-to-voice/`）は、このリポジトリには入っていない。

## 7. うまくいかないとき

- 実行がすぐ終わって何も作られない → 文も配合も前と同じ。正常。
- 一部の文だけ端末の声で鳴る → その文が `clips.json` に無い。手順 4 を実行し、手順 5 で確かめる。
- 作業環境で、バックグラウンドの処理が呼び出しの終了で止まる → 手順 4 は前面で実行する（165文でも約1分）。
- ダウンロードが途中で切れる → `curl -C -` で続きから取り直す。
- `git pull` が止まる（手元に変更あり） → `git fetch` のあと、利用者に確認してから `git reset --hard origin/main`。

## 8. 納品

- push できる場合：利用者が「公開」と言ってから、`main` に push する。
- push できない場合：`AGENTS.md` の「push できない環境での納品」に従い、`audio/c/` の新しいファイルと `audio/clips.json` と変更した台詞のファイルを `files/` に入れて zip にする。
