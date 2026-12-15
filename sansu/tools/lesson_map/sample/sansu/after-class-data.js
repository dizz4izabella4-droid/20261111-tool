// 架空のサンプル。本物と同じく window.AFTER_CLASS に JSON の形で置く。
window.AFTER_CLASS = {
 "updated": "2026-12-15",
 "legacy": { "c1#old": "c1#l2", "c1#gone": "c1#l9" },
 "courses": [
  { "id": "c1", "course": "中1 数学", "lessons": [
   { "id": "l1", "month": "4月", "label": "第1回", "title": "正の数", "status": "照合済み", "gen": "seifu" },
   { "id": "l2", "month": "4月", "label": "第2回", "title": "負の数", "status": "照合済み", "gen": "fusu" },
   { "id": "l3", "month": "5月", "label": "第3回", "title": "文字式", "status": "公開表のみ", "drill": [{ "k": "alg", "L": 1 }, { "k": "zzz", "L": 1 }] },
   { "id": "l4", "month": "5月", "label": "第4回", "title": "方程式", "status": "公開表のみ" },
   { "id": "l4", "month": "6月", "label": "第5回", "title": "比例", "status": "公開表のみ", "problems": [{ "q": "1 + 1 = ?", "a": 2 }] }
  ]},
  { "id": "c2", "course": "中2 数学", "lessons": [
   { "id": "m1", "month": "4月", "label": "第1回", "title": "式の計算", "status": "公開表のみ", "drill": [{ "k": "zzz", "L": 2 }] }
  ]}
 ]
};
