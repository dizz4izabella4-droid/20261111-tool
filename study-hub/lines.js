// 放課後ステータス：キャラクターと台詞（掛け合い）の台本
// 世界観は放課後えいご・放課後さんすうと共有。絵と声は ../hokago-eigo/ を読むだけ（コピーしない）。
//
// ■ 台詞を足すとき
//   HUB_SCENES に { id, pri, when, turns } を1つ足すだけ。コードの変更はいらない。
//   - pri  : 優先度。条件に合う場面のうち pri がいちばん大きいものから1つをランダムに選ぶ
//   - when : 出る条件（全部に合うと候補）。書ける条件は下の「条件の一覧」
//   - turns: 台詞の並び。2つ以上なら掛け合いになり、吹き出しを押すと次の人が話す
//            { who: "mio"|"sora"|"brown", face: "idle"|"laugh"|"question"|… , ja: "日本語", en: "英語（あれば）", clip: "録音の名前（あれば）" }
//            clip は ../hokago-eigo/audio/c/<clip>.mp3。en と同じ英文の録音だけを指定する（違う文の声を当てない）
//   - 台詞の中の {lv} {title} {week} {todo} {app} {away} は、その時の値に置きかわる
//
// ■ 条件の一覧（when に書ける名前）
//   first:true（はじめて開いた）/ levelUp:true（前に開いたときからレベルが上がった）/ noRecord:true（どのアプリにも記録がない）
//   studiedToday:true|false / away:N（最後に勉強した日から N 日以上）/ due:true（復習の出番がある）
//   time:"morning"|"day"|"evening"|"night" / week:N（今週 N 日以上やった）
(function (root) {
  "use strict";
  const CAST = {
    mio: { name: "ミオ", color: "#e06d8a", faces: { idle: "mio-idle", laugh: "mio-laugh", question: "mio-question" } },
    sora: { name: "ソラ", color: "#3d9a7a", faces: { idle: "sora-idle", smile: "sora-smile", talk: "sora-talk" } },
    brown: { name: "ブラウン先生", color: "#a45c7b", faces: { idle: "brown-idle", happy: "brown-happy", think: "brown-think" } }
  };

  const SCENES = [
    // --- レベルが上がった ---
    { id: "lvup-1", pri: 90, when: { levelUp: true }, turns: [
      { who: "mio", face: "laugh", ja: "レベル {lv} になったよ！ 「{title}」だって！", en: "Wow!", clip: "mio-6efe92ee7789" },
      { who: "sora", face: "smile", ja: "やるじゃん。コツコツの結果だな。" }] },
    { id: "lvup-2", pri: 90, when: { levelUp: true }, turns: [
      { who: "brown", face: "happy", ja: "レベル {lv}、おめでとうございます。続けてきた分が、ちゃんと形になっていますね。" },
      { who: "mio", face: "laugh", ja: "次のレベルもいっしょに行こう！" }] },

    // --- はじめて ---
    { id: "first", pri: 80, when: { first: true }, turns: [
      { who: "mio", face: "laugh", ja: "ようこそ、放課後ステータスへ！ ここでは、きみががんばった分が全部ステータスになるんだ。" },
      { who: "sora", face: "talk", ja: "さんすうも、えいごも、数A・数1も、やった分だけ経験値が入る。まちがえても減らないぞ。" },
      { who: "brown", face: "happy", ja: "下がる数字はありません。昨日の自分より少し進めば、それで十分です。" }] },

    // --- まだ何も記録がない ---
    { id: "norecord", pri: 70, when: { noRecord: true }, turns: [
      { who: "mio", face: "question", ja: "まだ記録がないみたい。どれか1つ、5分だけやってみない？" }] },

    // --- しばらく空いた ---
    { id: "away-1", pri: 60, when: { away: 3, studiedToday: false }, turns: [
      { who: "mio", face: "laugh", ja: "おかえり！ {away}日ぶりだね。また来てくれてうれしいな。" },
      { who: "sora", face: "talk", ja: "空いた分は気にすんな。ステータスは減ってないから、今日の1問からでいい。" }] },
    { id: "away-2", pri: 60, when: { away: 7, studiedToday: false }, turns: [
      { who: "brown", face: "think", ja: "少し間が空きましたね。最初は思い出しから始めると、すぐ調子が戻りますよ。" }] },

    // --- 復習の出番 ---
    { id: "due-1", pri: 50, when: { due: true, studiedToday: false }, turns: [
      { who: "mio", face: "question", ja: "{app}に復習の出番が来てるよ。{todo}。" },
      { who: "brown", face: "happy", ja: "忘れかけたころに思い出すのが、いちばん記憶に残ります。" }] },
    { id: "due-2", pri: 50, when: { due: true, studiedToday: false }, turns: [
      { who: "sora", face: "talk", ja: "{app}、{todo}。今やれば、ちょうどいいタイミングだ。" }] },

    // --- 今日はもうやった ---
    { id: "done-1", pri: 40, when: { studiedToday: true }, turns: [
      { who: "mio", face: "laugh", ja: "今日もやったね！ 経験値、ちゃんと入ってるよ。", en: "Great!", clip: "mio-f972718a0a41" }] },
    { id: "done-2", pri: 40, when: { studiedToday: true }, turns: [
      { who: "sora", face: "smile", ja: "今日の分はもう入ってる。続きをやるなら、つきあうぞ。", en: "Great! Let's practice together.", clip: "sora-36a09bc37f85" }] },
    { id: "done-week", pri: 45, when: { studiedToday: true, week: 4 }, turns: [
      { who: "mio", face: "laugh", ja: "今週もう{week}日目！ すごいペースだね。" },
      { who: "sora", face: "talk", ja: "無理はすんなよ。休むのも作戦のうちだ。" }] },

    // --- ふだん（時間帯） ---
    { id: "morning", pri: 10, when: { time: "morning" }, turns: [
      { who: "mio", face: "idle", ja: "おはよう！ 今日も少しずつ進もうね。", en: "Let's do our best today!", clip: "mio-b5974d0ccef7" }] },
    { id: "day", pri: 10, when: { time: "day" }, turns: [
      { who: "brown", face: "idle", ja: "授業の動画を見たら、その回の「授業のあとに」をやると定着しやすいですよ。" }] },
    { id: "evening", pri: 10, when: { time: "evening" }, turns: [
      { who: "mio", face: "idle", ja: "放課後だね！ 今日はどれからやる？" },
      { who: "sora", face: "talk", ja: "迷ったら、いちばん短いやつからでいい。" }] },
    { id: "night", pri: 10, when: { time: "night" }, turns: [
      { who: "sora", face: "idle", ja: "夜は短めでいい。1つやったら、ちゃんと寝ろよ。" }] }
  ];

  root.HUB_CAST = CAST;
  root.HUB_SCENES = SCENES;
})(typeof window !== "undefined" ? window : globalThis);
