# 放課後えいご 引き継ぎ

中学英語に苦手意識がある子向けの、会話を聞いて学ぶWebアプリ（試作）。設計の全体は `DESIGN.md`。

**公開前の点検は1行で**（2026-12-20）：`bash hokago-eigo/tools/check_all.sh`（教材・授業のあとに・声の検査とテスト7本、約4分。1項目1行で、最後が「合格」なら公開してよい）。教材の JSON だけ直した途中の確認は `--quick`（数秒）。スマホ画面の崩れの見回りは、リポジトリ直下で `python3 devcheck/phone_check.py hokago-eigo`。

## 動かし方

リポジトリ直下で `python3 -m http.server 8000` → http://localhost:8000/hokago-eigo/
（ファイルを直接開くと教材の JSON を読めない）

## 改修してよい範囲

- このフォルダの中だけで完結している。サイト共通の `common/`・`shared/` は使っていない。
- 教材を増やす・直すだけなら `content/` の JSON だけを触る（コードの変更は不要）。

## つなぎ目（形を変えるときは使っている側も直す）

| つなぎ目 | 使っている所 |
|---|---|
| 会話 JSON の項目（`DESIGN.md` 3章の表） | `js/app.js`・`js/store.js`・`tools/check_content.py` |
| `map.json` の item id | 会話 JSON の `items`・`marks`・`focus`、`chat.json` |
| `catalog.json` の `characters` のキー（you/mio/sora/brown） | 会話 JSON の `speaker`、`tools/build_audio.py` の `SAY_VOICES` |
| 挿絵の名前（`scene.art`）と `data-obj` | `js/art.js` の `scenes`（新しい場面を足すならここ） |
| 効果音の名前（`sfx`） | `js/sfx.js` の `PRESETS` |
| 保存キー `hokagoEigo.state` | `js/store.js`。名前を変えると利用者の記録が消えるので変えない |

## 教材を一話追加する

1. `python3 hokago-eigo/tools/new_episode.py e05-xxxx`
2. `content/episodes/e05-xxxx.json` を書く（新しい表現は `content/map.json` の items にも）
3. `python3 hokago-eigo/tools/check_content.py` → エラー 0
4. 人の確認（英語の自然さ・段階・*it* の指す物・話者の交代）
5. 音声：Mac で `python3 hokago-eigo/tools/build_audio.py e05-xxxx`（または `--rec フォルダ`）→ `audio/e05-xxxx.mp3` と区間が入る
6. `node hokago-eigo/tests/smoke.cjs`

## 素材

- 音楽室の挿絵とミオの小窓は添付画像を切り分けた WebP（`assets/scenes/`・`assets/portraits/`）。その他の場面と、二本のギターなどを区別する見取り図はインラインSVG（`js/art.js`）。効果音は Web Audio で合成（`js/sfx.js`）。
- 添付10枚を51点に分割し、4点を使用・47点を保管。元画像は `assets/archive/originals/`、未使用の分割画像は `assets/archive/panels/`。アプリは保管画像を読み込まない。
- `assets/manifest.json` に元画像名・SHA256・切り出し座標・採用状況・理由を記録。詳細は `assets/README.md`。
- ミオはギター演奏画像に合わせて紫の服・オレンジ色の髪の子を採用。小窓の `idle/listen/shy` は通常顔、`talk/surprised` は問いかけ顔、`smile` は笑顔を使う。素材のない表情を口形として捏造しない。
- 収録音声は `audio/<会話id>.mp3`（64kbps モノラル、30秒で約240KB）。

## 確認用スクリプト

- `python3 hokago-eigo/tools/check_content.py`（教材の検査）
- `node hokago-eigo/tests/smoke.cjs`（ヘッドレス Chromium で通し確認。合成音声は偽物に差し替え、収録音声の経路は ffmpeg の試験音で確かめる）
- iPhone Safari の実機確認は `DESIGN.md` 4章の表を使う。

## 追加部品（addons/、2026-12-05 に追加）

- `addons/parent.html`：保護者・先生ページ（記録の保存・復元、学習のようす）。`backup.js`・`report.js` を使う。
- `addons/episode-editor.html`：会話一本の JSON を作るフォーム。出力後は `tools/check_content.py` を通す。
- `addons/art/`：画像の依頼文づくりと取り込み（`art-studio.html`）、点検（`art_check.py`）。
- `js/art.js` は `assets/art-index.json` を読む（`addons/art/wire_art.py` で接続済み）。無い画像は従来の画像・SVG にもどる。
- 会話は e01〜e20。e17〜e20（中3の文法）は英語の段階・自然さを人が確認していない。e05〜e20 の収録音声はない（合成音声）。

## 音声（Kokoro、2026-12-05）

- **声の作り方の手順書は `VOICE.md`**（配役表・準備・手順・検査 `tools/check_voices.py`）。声を作る前に読む。
- `tools/build_voices.py`：アプリが読み上げる英文（約400）を一文ずつ MP3 にし、`audio/clips.json` に対応表を書く。配役は中の `VOICES`。手順は冒頭の説明。
- 追加モジュール（`addons/vocab-quest.html`・`sentence-builder.html`・`chat-plus.html`）も、`addons/voice-clips.js` で同じ `audio/clips.json` の声を鳴らす（無い文は端末の読み上げ）。台詞の一覧は `tools/collect_addon_voices.py` → `content/addon-voice-lines.json`、`build_voices.py` がそれも集める。配役：アオイ（denim）＝`girlB`、ヒナタ（teal）＝`girlC`（2026-12-09）。
- チャット＋では、相手の台詞は出たら自動で話す（最初に画面に触れてから）。主人公の返事もリスニング用に `you` の声で読む（返事→相手の台詞の順）。自由入力の文だけは前もって作れないので端末の読み上げ。挿絵には主人公を描かない。

## 小窓のミオの暮らし（2026-12-09）

- `js/life.js` が `content/life.json` を読む。端末の時刻・曜日・月で時間帯（朝・授業中・昼休み・放課後・休みの日・夕方・寝る前・ねている）を決め、表情を20〜35秒ごとに変え、3回に1回くらい英語のひとりごとを吹き出しに出す。吹き出しを押すとその一言を声つきで言ってから、いつもの会話に入る。
- 会話の再生中・小窓を開いているとき・タブが裏のときは動かない（`app.js` の `canAct`）。
- 前回見た時刻は `hokagoEigo.state` の `aff.lastSeen`。1時間以上あけて戻ると「Welcome back!」など（`returns`）。その日最初のあいさつがあるときは、あいさつを優先。
- 23〜6時はねている（ふちが暗く z z）。押すと「Huh? Oh, it's you!」で起きる。
- ひとりごとの英文は人が未確認。直したら `build_voices.py` で声を作り直す。`check_content.py` が表情名と時間帯の抜けを検査する。
- `addons/voice-fix/`：一文ずつ試聴して読みを直すツール（自分のパソコンで動かす）。直した内容は `content/voice-fixes.json` に保存し、`build_voices.py` が読む。
- `addons/text-to-voice/`：好きな英文を同じ声で読ませて MP3／WAV にする道具。公開サイトではブラウザの中で声を作る（`tts-worker.js`、配役は `voices.json` に写してある）。自分のパソコンでは `server.py`（画面）・`render.py`（コマンド）でも使える。ダウンロード用のサーバー版 `text-to-voice-server.zip` は `server-kit/make_kit.py` で作る（`render.py`・`server.py`・`index.html` を直したら作り直す）。`build_voices.py` の `VOICES`・`SPEED` を読むだけで、アプリ本体・`voice-fixes.json` は書き換えない。
- アプリ側（`js/player.js` が clips.json を引く）はまだ組み込んでいない。

## アプリの声（2026-12-05 組み込み）

- 台詞・ヒント・参加・小窓の英文は、前もって作った声（`audio/c/*.mp3`、対応表 `audio/clips.json`）で鳴らす。表に無い文は端末の合成音声で読む。設定の「音声」を「端末の合成音声」にすると表を使わない。
- 作り方：`python3 hokago-eigo/tools/build_voices.py --models <Kokoroモデルのフォルダ>`。**英文を足したり直したりしたら、必ず実行して audio/ もコミットする**（しないと、その文だけ端末の声になる）。配役は build_voices.py の `VOICES`。
- 配役：あなた＝am_adam、ミオ＝af_bella 70％＋jf_alpha 30％、ソラ＝am_adam 70％＋af_heart 30％、ブラウン先生＝af_jessica。
- 読みの手直しは `addons/voice-fix/`（直した内容は `content/voice-fixes.json`）。まだ手直しは入っていない。
- 再生は `js/player.js` の `clips`（一つの audio 要素を使い回す。タップ中に無音を鳴らして iOS の再生許可を取る）。

## 聞き流しモード（2026-12-12）
- `addons/vocab-listen.html`：選んだレベル・ジャンルの単語を 英語（既存の録音）→日本語訳（端末の ja-JP 読み上げ）で続けて流す。日本語の録音は作っていない。
- 語彙とジャンルは `content/vocab-listen.json`。語を足したら `python3 hokago-eigo/tools/build_vocab_listen.py` を再実行（ジャンルは日本語の意味と GENRE_WORDS で機械的に付く。直すときは GENRE_WORDS / FORCE に足す）。
- 確認は `node hokago-eigo/tests/listen.cjs`（ヘッドレス）。iPhone 実機のロック中の挙動は未確認。

## 開発者モード（2026-12-12）
- 右下の小さなアイコン（🛠／オンのとき DEV）で、全部の会話ロックとミオの話の出る条件（会話を聞いた・好感度・日数）を無視する。`?dev=1` を付けて開くと、端末を変えても一発でオン、`?dev=0` でオフ。
- 鍵は `hokagoEigo.dev`（進み具合の `hokagoEigo.state` とは別。記録を消しても残る）。実装は `js/store.js` の `devMode()` / `setDev()`、アイコンは `js/app.js` の `setupDev()`。
- 確認：`node hokago-eigo/tests/devmode.cjs`（ヘッドレス）。

## 好感度が下がる選択肢（ミオの会話）
- `content/chat.json` の選択肢に `points`（-3〜3の整数）を書ける。マイナスなら選んだ直後に好感度が下がる（下限0。一日の増加上限 DAILY_CAP には関係なく下がる）。`js/store.js` の `completeTalk` が処理し、`js/app.js` の `mioPick` が「ミオは少し悲しそう…」を表示する。
- 現在の追加先：t_hi・t_music・t_snack（各-1）、c_after_e01（-2）。ストーリー用フラグは立てない（選択肢に flags を付けない）。
- 下がって段階の条件（minLevel）を割ると、その段階向けの会話は一時的に出なくなり、再び上がれば戻る。
- 返事の声は build_voices.py が chat.json から拾う（ミオ＝reply、you＝選択肢）。

## 場面ドリル（ミオの小窓 出張版）`addons/scene-drill.html`
- 台本は `content/scene-drill.txt`（形式は冒頭に記載）。`python3 tools/build_scene_drill.py` で `content/scene-drill.json` を作る（検査つき。JSONは手で直さない）。18場面×5問。各問は a（自然）・b（通じるがそっけない）・c（不自然・失礼）の3択で、選ぶと解説とミオの反応が出る。
- 声は `tools/collect_addon_voices.py` が台本から集める（NPC＝mio、選択肢＝you、反応＝mio）。足したら Mac で build_voices → check_voices 欠け0。
- レア演出：①日本語ミオ（8種。`!jp`。かなで表示し、声は英語の声がローマ字を読む＝日本語が不慣れな感じ）②セリフ忘れ③ひそひそヒント④3連続⑤全問ぴったり。1場面に1回まで。`?rare=jp:hello|giggle|hint|streak` で強制（`?rare=none` でレアなし。テスト用）、`?scene=<id>` で直接開始。
- 保存：`sceneDrill.state`（星・図鑑・設定）。本体の記録・好感度とは独立。
- 確認：`tests/drill.cjs`（ヘッドレスのみ。実機・耳での確認は未実施）。

## 会話ラジオ `addons/scene-radio.html`
- 場面ドリルの聞き流し版。`content/scene-drill.json` を読み、場面ごとに「ミオの導入→（各問）ミオの台詞→あなたの『ぴったり』の答え→ミオの反応→（任意）ひとこと解説」を自動で流す。声は既存の mio／you の録音（新しい録音は不要）。日本語訳・解説は聞き流しモードと同じ仕組み（端末の ja-JP のみ。英語の声で代用しない。ロック中は設定どおり飛ばす／止める）。
- 作りは `vocab-listen.html` の写し（再生・日本語・ロック対応のコードは同じ）。直すときは両方に反映する。保存キー `sceneRadio.state`。
- 確認：`tests/radio.cjs`（ヘッドレスの偽音声のみ。iPhoneのロック中の挙動は未確認）。

### 聞き流しモードの声（2026-12-12 変更）
初期設定を「その単語の担当の声（ミオ・アオイ・ヒナタ・ブラウン先生）」にし、画面に話者の名前と顔を出す。以前に保存した設定（ミオだけ）も、一度だけ担当の声に戻す（`ver:2`）。「ミオの声だけ」は選べば使える。

## 授業のあとに `addons/after-class.html`（2026-12-14）
- 塾の授業動画（東進オンライン学校 標準講座・英語 中1〜中3）を見たあとの単元別復習。学年→月→回で5問前後（まとめの回は6〜8問）。
- 回の一覧は `tools/after_class_src/course.csv`（利用者側で公式サイトの表示から抽出・確認した公開表）。授業画面（POS）で題名が違う回は `pos_titles.csv` で上書きする（中1の第27・29〜31回）。問題は同じ場所の `base.json`・`g1〜g3.txt`、回と単元の対応は `tools/build_after_class.py` の `MAP`。
- 直したら `python3 hokago-eigo/tools/build_after_class.py` → `python3 hokago-eigo/tools/check_after_class.py` → `node hokago-eigo/tests/after.cjs`。`content/after-class.json` は手で直さない。
- 全255回が対応済み（2026-12-15）。中3の作文・英検3級対策・高校入試（総合）は `tools/after_class_src/long.py`（本文つき）。
- 保存キー `hokagoEigo.afterClass`：`records`（回ごと。`first`＝初回、`week`＝初回から7日以上あとの最初の点）、`qs`（問題ごと。`st` 段階・`due` 次の出番・`lastOk`・`wk`＝1週間以上あけて自力で正解）。`dayOffset` はテスト用。保護者ページの保存・復元（`backup.js` の `EXTRA`）と学習のようす（`report.js` の `afterClass`）に含まれる。
- 復習の間隔は 1・3・7・14・30日（`INTERVALS`）。1回目でまちがえると答えは出さず、解説の正解語を伏せたヒント（語順は最初の語を置く）を出す。ヒント後の正解は点数・段階に入れず翌日に戻す。最後にまちがえた問題だけ見直しの周（点数外）。
- 「今日の復習」は期限の来た問題を最大10問、単元名を出さずに混ぜる。「到達表」は単元ごとに まだ／練習中／定着中／身についた（`wk` が8割以上）。
- 正しい英文は 🔊 で聞ける（`voice-clips.js`）。台詞は `tools/collect_addon_voices.py` が集めるので、Mac で build_voices を回せば前もって作った声になる。
- 問題の英文は人の確認前。読み上げの音声はない。

## 予定を決めよう `addons/plan-talk.html`（2026-12-15）
- 相手（ミオ・ソラ）だけが知っている予定を英語で聞き出し、カレンダーと照らして曜日・時刻を決め、確認の一文を並べ替えで送る。5場面×3通り（毎回どれかが出る）。「Could you say that again?」で相手がゆっくり言い直す。字幕を出さない設定あり。
- 教材は `tools/build_plan_talk.py` が `content/plan-talk.json` を作る（台詞は全部ここで書き出す）。保存 `hokagoEigo.planTalk`（保護者ページの保存・復元に含む）。
- 確認：`node hokago-eigo/tests/stage2.cjs`

## 会話の「？わからない」につまずきの原因（2026-12-15）
- 「知らない単語」「聞き取れない」「意味がつながらない」を選ぶと、合う助け（ことば／ゆっくり＋区切り／意味）に案内し、`hokagoEigo.state` の `episodes[id].causes` に数える。「字幕を隠して、もう一度聞く」でその一文だけ英文を伏せて再生（`EV.noSubLine`）。

## 単語クエストの向き（2026-12-15）
- 「意味 → 英語（思い出す）」を選べる（`vocabQuest.dir`）。正解は `hokagoEigo.vocabQuest.v1` の `recalled` に入れ、「覚えた単語」とは別に数える。

## 授業のあとに：長文・聞き取り・作文（2026-12-15）
- 問題の形に `read`（本文を読む）・`listen`（音だけで聞く。ヒントか答えのあとで英文と訳が出る）・`write`（自分で書き、お手本とチェック項目で自分で確かめる。全部チェックで正解、足りなければヒント扱い）を追加。本文は単元の `passages`。
- 中3：第29〜31回＝作文、第32〜38回＝英検3級（語い・会話文・長文・ライティング・リスニング2種・面接）、第39回＝文法の総まとめ、第53〜73回＝読解＆リスニング12組を順に（英作文つきの回は英作文5組も）。
- 声：本文の話者は brown（ナレーション）・mio・sora・you。`collect_addon_voices.py` → Mac で `build_voices.py` → `check_voices.py`。2026-12-16 に未作成だった940文を作成（全8151文そろった）。日本語の文（問題文の一部）は声を作らず端末の読み上げ（`collect_addon_voices.py` が除外）。

## 制作支援ツール（2026-12-15。アプリは読み込まない）
- `tools/word_level/`：問題の英文を学年つき単語表と突き合わせる（`python3 hokago-eigo/tools/word_level/word_level.py hokago-eigo/content/after-class.json --words <単語表.txt>`）。**学年別の実単語表は未制作**（同梱は架空サンプルのみ）。
- `tools/lesson_map/`：「授業のあとに」の回と単元の対応を表にする（`node hokago-eigo/tools/lesson_map/eigo_lesson_map.mjs --eigo hokago-eigo`）。誤りが 0 件・警告なしのときだけ終了コード 0。
- **必ず使うものではありません。** 授業のあとにの回・単元を増やしたり直したりして対応表が心配なとき（`lesson_map`）、問題の英文の学年が気になるとき（`word_level`。学年別単語表ができてから）に、必要に応じて使ってください。普段の確認は `check_after_class.py`。
- どちらも読むだけ（`--out` が入力と同じ場所なら止まる）。使い方・見る範囲・自己テストは各フォルダーの `README.md`。`content/after-class.json` は引き続き `build_after_class.py` で作り、検査は `check_after_class.py` を使う（この2つは別物）。
- 同じ内容を実験の `eigo-dev/` で ZIP 配布している（架空サンプルのみ同梱）。

## 画面構成の全面見直し（2026-12-16）
- 下のタブ4つ：ホーム `#/`／まなぶ `#/learn`／さがす `#/map`（文法・できること・登場人物の3タブ）／きろく `#/log`。900px以上（PC）は同じ4つが上のメニューになり、ホームは2列、会話画面は幅720pxで中央寄せ。会話画面（`#/ep/…`）では下のタブを隠す（body.in-ep）。
- ホーム＝「今日の一歩」大カード（おすすめ1本）＋ふくしゅう＋つづきから＋進み具合。会話一覧はまなぶへ移した。
- まなぶ＝追加レッスン8つのタイル（`js/app.js` の `LESSONS` 配列に足すだけで増やせる。アイコンは `js/icons.js`、絵は `assets/scenes/light/` の既存画像）＋会話20話を5話ずつ（Part）に分けて折りたたみ。
- アイコンは自作SVG（`js/icons.js`）。外部の素材は使っていないので表示義務なし。
- 追加レッスンを増やすときは `LESSONS` に1件足す（href・アイコン名・題・説明・タイル画像名）。
- テスト（`tests/smoke.cjs`）は新しい画面に合わせてある：ホームの最初のおすすめは `.hero`、会話一覧は `#/learn`。
- 保存名 `hokagoEigo.state`・教材・音声・URL は変えていない。
