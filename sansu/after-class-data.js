// さんすう：「授業のあとに」の対応表（東進の授業 → さんすうの出題）
//
// ここには「実際に確認できた講座資料」から書き起こした回だけを入れる。
// 例示や推測の講座名・回・順番は入れない（Dotsの設計メモ 2026-12-14 より）。
// 管理の単位は 学年・教科・月・回・単元名。東進公式カリキュラムの公開表と実際の授業表示がちがうときは、実際の表示を優先する。
//   照合用：中学部 https://www.toshin-online.com/chugaku/hyojun.php ／ 小6 https://www.toshin-online.com/shogaku/sho6.php
// アプリには東進のログイン・動画・成績・生徒情報を持たせない。
// 出題（gen）は after-class-gen.js の「単元に合わせた自作問題」。授業動画の説明順・確認テストとは照合していない。
//   動画を確認できた回だけ videoChecked: true にし、確認テストは実際の案内が取れた回だけ check に書く（今はどちらも無し）。
//
// 書き方
// courses: [{ id, course, grade, subject, source, lessons: [
//   { id: "記録のキー（あとから変えない）", month: "8月", label: "夏期2回", title: "単元名", gen: "after-class-gen.js の名前", count: 10 }
// ]}]
window.AFTER_CLASS = {
  updated: "2026-12-14",
  courses: [
    {
      id: "toshin-chu1-math",
      course: "中1 数学",
      grade: "中1",
      subject: "数学",
      source: "実際の授業一覧で確認できた回（8月の一部・全講一覧ではない）2026-12-14",
      lessons: [
        { id: "2026-08-kaki02", month: "8月", label: "夏期2回", title: "文字式", gen: "moji", count: 10 },
        { id: "2026-08-kaki04", month: "8月", label: "夏期4回", title: "かっこ・小数をふくむ一次方程式", gen: "kakko", count: 10 },
        { id: "2026-08-kaki05", month: "8月", label: "夏期5回", title: "分数をふくむ一次方程式", gen: "bunsu", count: 10 },
        { id: "2026-08-dai29", month: "8月", label: "第29回", title: "一次方程式といろいろな問題", gen: "iroiro", count: 10 },
        { id: "2026-08-dai30", month: "8月", label: "第30回", title: "一次方程式のまとめ", gen: "matome", count: 10 },
        { id: "2026-08-dai31", month: "8月", label: "第31回", title: "ともなって変わる量", gen: "tomonau", count: 10 }
      ]
    }
  ]
};
