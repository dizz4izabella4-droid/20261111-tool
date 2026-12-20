"""「授業のあとに」の対応表（sansu/after-class-data.js）を、資料CSVから作り直す。

使い方（リポジトリ直下で）:  python3 sansu/data/build_after_data.py
- 元データ: sansu/data/toshin-catalog.csv（Dots作成・東進の公開年間表＋POS照合。並びが授業順）
- 回のID: 中学は 学年・区分・回番号（例 chu1-regular-29 / chu1-summer-4）、小6は 学年・月・月内の回（例 sho6-m4-1）
- 問題を割り当てる回は GEN に書いた回だけ。ほかの回は「問題準備中」として一覧に出す
- 一度使った ID は変えない（学習記録のキーになる）。古い ID は LEGACY で新しい ID に移し替える
"""
import csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "toshin-catalog.csv")
OUT = os.path.join(HERE, "..", "after-class-data.js")

GRADE = {"小6": ("sho6", "toshin-sho6-sansu"), "中1": ("chu1", "toshin-chu1-math"), "中2": ("chu2", "toshin-chu2-math"), "中3": ("chu3", "toshin-chu3-math")}

# 回ID → after-class-gen.js の出題。単元に正確に合うものだけ（2026-12-14 時点）
GEN = {
    "chu1-regular-1": "fugo",       # 正の数・負の数（2026-12-17）
    "chu1-regular-2": "daisho",     # 数の大小
    "chu1-regular-3": "kaho",       # 加法
    "chu1-regular-4": "genpo",      # 減法
    "chu1-regular-5": "kagen",      # 加法と減法の混じった計算
    "chu1-regular-6": "joho",       # 乗法
    "chu1-regular-7": "ruijo",      # 累乗
    "chu1-regular-8": "waru",       # 除法
    "chu1-regular-9": "seifu",      # 四則の混じった計算（夏期1回と同じ出題）
    "chu1-regular-10": "riyo",      # 正負の数の利用
    "chu1-regular-13": "tani",      # 代金・単位に関する表し方
    "chu1-regular-14": "wariai",    # 速さ・割合の表し方
    "chu1-regular-15": "atai",      # 面積の表し方、式の値
    "chu1-regular-16": "ichiji",    # 1次式の計算(1)
    "chu1-regular-17": "ichiji",    # 1次式の計算(2)
    "chu1-regular-18": "ichiji",    # 1次式の計算(3)
    "chu1-regular-19": "kisoku",    # 文字式と規則性
    "chu1-regular-21": "toshiki",   # 等式の性質
    "chu1-regular-32": "hen",       # 変域
    "chu1-regular-33": "zahyo",     # 座標
    "chu1-regular-35": "hgraph",    # 比例のグラフ
    "chu1-regular-37": "hngraph",   # 反比例のグラフ
    "chu1-regular-38": "riyo2",     # 比例と反比例の利用①
    "chu1-regular-39": "riyo2",     # 比例と反比例の利用②
    "chu1-regular-40": "hmatome",   # 比例と反比例のまとめ（第32〜39回の出題から混ぜる）
    "chu1-regular-34": "hireiq",    # 比例する量
    "chu1-regular-36": "hanpi",     # 反比例する量
    "chu1-regular-43": "sakuzu",    # 作図のしかた
    "chu1-regular-44": "sakuzu",    # いろいろな作図
    "chu1-regular-49": "ougi",      # おうぎ形
    "chu1-regular-50": "zmatome",   # 平面図形のまとめ（sakuzu・ougi・zahyo から混ぜる）
    "chu1-regular-22": "kihon",     # 方程式の解き方
    "chu1-regular-23": "shobun",    # 小数・分数をふくむ方程式
    "chu1-regular-24": "daikin",    # 代金に関する問題
    "chu1-regular-25": "kabusoku",  # 過不足に関する問題
    "chu1-regular-26": "nenrei",    # 年齢に関する問題
    "chu1-regular-27": "hayasa",    # 速さに関する問題
    "chu1-regular-28": "hirei",     # 比と比例式
    "chu1-summer-1": "seifu",       # 正負の数の四則計算（POS）
    "chu1-summer-2": "moji",        # 文字式（POS）
    "chu1-summer-3": "kihon",       # 一次方程式の解法（POS）
    "chu1-summer-4": "kakko",       # かっこ・小数をふくむ一次方程式（POS。公開表とは単元差）
    "chu1-summer-5": "bunsu",       # 分数をふくむ一次方程式（POS。公開表とは単元差）
    "chu1-regular-29": "iroiro",    # 一次方程式といろいろな問題
    "chu1-regular-30": "matome",    # 一次方程式のまとめ
    "chu1-regular-31": "tomonau",   # ともなって変わる量
    "chu1-regular-11": "hyoki",     # 文字式の表し方(1)（2026-12-18。答えは係数・指数・分母）
    "chu1-regular-12": "hyoki",     # 文字式の表し方(2)
    "chu1-regular-20": "kankei",    # 関係を表す式（等式・不等式）
    "chu1-regular-71": "fmatome",   # 1年のまとめ：正負の数
    "chu1-regular-72": "mmatome",   # 1年のまとめ：文字式
    "chu1-regular-73": "eqmatome1", # 1年のまとめ：一次方程式①（解き方）
    "chu1-regular-74": "eqmatome2", # 1年のまとめ：一次方程式②（文章題）
    "chu1-regular-75": "hmatome",   # 1年のまとめ：比例と反比例
    "chu1-regular-76": "zmatome",   # 1年のまとめ：平面図形①
    "chu1-regular-77": "zmatome",   # 1年のまとめ：平面図形②
    "chu1-regular-51": "tamen",     # 多面体（2026-12-18）
    "chu1-regular-52": "tamen",     # いろいろな立体
    "chu1-regular-55": "kaitentai", # 回転体
    "chu1-regular-57": "tenkai",    # 立体の展開図
    "chu1-regular-58": "hyomen",    # 立体の表面積
    "chu1-regular-59": "taiseki",   # 立体の体積
    "chu1-regular-60": "kmatome",   # 空間図形のまとめ
    "chu1-regular-78": "kmatome",   # 1年のまとめ：空間図形①
    "chu1-regular-79": "kmatome",   # 1年のまとめ：空間図形②
    "chu1-regular-61": "dosu",      # 度数の分布（2026-12-18）
    "chu1-regular-62": "ruiseki",   # ヒストグラムと度数折れ線
    "chu1-regular-63": "sotai",     # 相対度数
    "chu1-regular-64": "daihyo",    # モードとメジアン
    "chu1-regular-65": "kinji",     # 近似値
    "chu1-regular-66": "yuko",      # 有効数字
    "chu1-regular-67": "hyohon",    # 標本調査の利用
    "chu1-regular-68": "smatome",   # 資料の活用のまとめ①
    "chu1-regular-69": "smatome",   # 資料の活用のまとめ②
    "chu1-regular-70": "smatome",   # 資料の活用のまとめ
    "chu1-regular-80": "smatome",   # 1年のまとめ：資料の活用，標本調査
    "chu1-regular-41": "taisho",    # 図形の移動（線対称・点対称）（2026-12-18）
    "chu1-regular-42": "ensessen",  # 図形の移動（円と対称）
    "chu1-regular-45": "sakuzu2",   # 作図の利用①
    "chu1-regular-46": "sakuzu2",   # 作図の利用②
    "chu1-regular-47": "kaiten",    # 平行移動・回転移動
    "chu1-regular-48": "taishoido", # 対称移動
    "chu1-regular-53": "ichi",      # 立体のいろいろな見方①
    "chu1-regular-54": "ichi",      # 立体のいろいろな見方②
    "chu1-regular-56": "toei",      # 投影図
    "chu2-regular-1": "shikika",    # 中2 式の加減(1)（2026-12-18）
    "chu2-regular-2": "shikika",    # 式の加減(2)
    "chu2-regular-3": "bunpai",     # 分配法則の利用
    "chu2-regular-4": "bunshiki",   # 分数を含む式の計算
    "chu2-regular-5": "tanko",      # 単項式の乗法と除法
    "chu2-regular-6": "shikiatai",  # 式の値
    "chu2-regular-7": "henkei",     # 等式の変形
    "chu2-regular-8": "shomei",     # 式による証明
    "chu2-regular-9": "zukeiri",    # 図形への利用
    "chu2-regular-10": "skmatome",  # 式の計算のまとめ
    "chu2-regular-71": "skmatome",  # 1年のまとめ：式の計算
    "chu2-regular-11": "renkai",    # 連立方程式とその解
    "chu2-regular-12": "renkagen",     # 加減法
    "chu2-regular-13": "dainyu",    # 代入法
    "chu2-regular-14": "renkakko",  # かっこ・小数をふくむ連立方程式
    "chu2-regular-15": "renbunsu",  # 分数をふくむ連立方程式
    "chu2-summer-1": "renmatome",   # 夏期講習 連立方程式の解法
    "chu2-summer-2": "renmatome",
    "chu2-regular-72": "renmatome", # 1年のまとめ：連立方程式
    "chu2-regular-73": "renmatome",
    "chu2-regular-16": "nedan",     # 値・個数・値段に関する問題
    "chu2-regular-17": "hayasa2",   # 速さに関する問題
    "chu2-regular-18": "zogen",     # 増減に関する問題
    "chu2-regular-19": "wariai2",   # 割合に関する問題
    "chu2-regular-20": "shokuen",   # 食塩水に関する問題
    "chu2-summer-3": "nedan",       # 夏期講習 代金・個数の問題
    "chu2-summer-4": "hayasa2",     # 夏期講習 速さの問題
    "chu2-summer-5": "riyomatome",  # 夏期講習 割合の問題
    "chu2-regular-21": "ichijikansu",    # 一次関数
    "chu2-regular-22": "henka",     # 一次関数の値の変化
    "chu2-regular-23": "katamuki",  # グラフの傾きと切片
    "chu2-regular-24": "yomikaki",  # 一次関数のグラフの書き方・読み方
    "chu2-regular-25": "katazahyo", # 傾きと座標がわかるとき
    "chu2-regular-26": "nitento",   # 2点の座標がわかるとき
    "chu2-regular-27": "hoteigraph",# 方程式とグラフ
    "chu2-regular-28": "kouten",    # 連立方程式とグラフ
    "chu2-regular-29": "kansuriyo", # 一次関数の利用①
    "chu2-regular-30": "kansuriyo", # 一次関数の利用②
    "chu2-regular-74": "kansumatome", # 1年のまとめ：一次関数
    "chu2-regular-75": "kansumatome",
    "chu2-regular-31": "heikosen",  # 平行線と角(1)
    "chu2-regular-32": "heikosen",
    "chu2-regular-33": "heikosen",
    "chu2-regular-34": "sankakukaku", # 三角形の内角と外角
    "chu2-regular-35": "sankakukaku",
    "chu2-regular-36": "takakkei",  # 多角形の内角と外角
    "chu2-regular-37": "takakkei",
    "chu2-regular-38": "kakudo",    # 角の大きさを求める
    "chu2-regular-39": "kakudo",
    "chu2-regular-40": "kakumatome",# 平行線と角、多角形と角 まとめ
    "chu2-regular-76": "kakumatome",# 1年のまとめ：平行線と角
    "chu2-regular-61": "okoriyasusa", # ことがらの起こりやすさ
    "chu2-regular-62": "okoriyasusa",
    "chu2-regular-63": "kakuritsu", # 確率とその求め方
    "chu2-regular-64": "kakuritsu",
    "chu2-regular-65": "kakuritsu",
    "chu2-regular-66": "iroirokaku",    # いろいろな確率
    "chu2-regular-67": "iroirokaku",
    "chu2-regular-68": "iroirokaku",
    "chu2-regular-69": "shibun",    # 四分位範囲
    "chu2-regular-70": "kakumatome2", # 確率のまとめ
    "chu2-regular-80": "kakumatome2", # 1年のまとめ：確率
    "chu2-regular-41": "godo",
    "chu2-regular-42": "godo",
    "chu2-regular-43": "godojoken",
    "chu2-regular-44": "godojoken",
    "chu2-regular-45": "godojoken",
    "chu2-regular-46": "godojoken",
    "chu2-regular-47": "nitohen",
    "chu2-regular-48": "nitohen",
    "chu2-regular-49": "chokkaku",
    "chu2-regular-50": "chokkaku",
    "chu2-regular-51": "heikoshihen",
    "chu2-regular-52": "heikoshihen",
    "chu2-regular-53": "naru",
    "chu2-regular-54": "naru",
    "chu2-regular-55": "naru",
    "chu2-regular-56": "tokubetsu",
    "chu2-regular-57": "tokubetsu",
    "chu2-regular-58": "tokubetsu",
    "chu2-regular-59": "menseki",
    "chu2-regular-60": "menseki",
    "chu2-regular-77": "godomatome",
    "chu2-regular-78": "godomatome",
    "chu2-regular-79": "shihenmatome",
    "chu3-regular-1": "takoshiki",
    "chu3-regular-2": "jouho",
    "chu3-regular-3": "kousiki1",
    "chu3-regular-4": "kousiki2",
    "chu3-regular-5": "shikitenkai",
    "chu3-regular-6": "inbun",
    "chu3-regular-7": "inbun1",
    "chu3-regular-8": "inbun2",
    "chu3-regular-9": "iroinbun",
    "chu3-regular-10": "kufu",
    "chu3-summer-5": "tenkaimatome",  # 夏期 乗法公式の利用・複雑な計算
    "chu3-regular-11": "heihokon",
    "chu3-regular-12": "kondaisho",
    "chu3-regular-13": "soinsukon",
    "chu3-regular-14": "konjojo",
    "chu3-regular-15": "yuurika",
    "chu3-regular-16": "kongen",
    "chu3-regular-17": "bunpaikon",
    "chu3-regular-18": "yuri",
    "chu3-regular-19": "kinjichi",
    "chu3-regular-20": "konmatome",
    "chu3-summer-1": "soinsukon",
    "chu3-summer-2": "yuurika",
    "chu3-summer-3": "konjojo",
    "chu3-summer-4": "kongen",
    "chu3-regular-21": "nijihotei",
    "chu3-regular-22": "inbunkai",
    "chu3-regular-23": "heihokai",
    "chu3-regular-24": "henkei2",
    "chu3-regular-25": "kainokoshiki",
    "chu3-regular-26": "kazumon",
    "chu3-regular-27": "zukeimon",
    "chu3-regular-28": "nijibunsho",
    "chu3-regular-29": "nijibunsho",
    "chu3-regular-30": "nijimatome",
    "chu3-regular-31": "nijikansu",
    "chu3-regular-32": "nijigraph",
    "chu3-regular-33": "nijigraph",
    "chu3-regular-34": "heniki",
    "chu3-regular-35": "nijiwariai",
    "chu3-regular-36": "nijiriyo",
    "chu3-regular-37": "nijiriyo",
    "chu3-regular-38": "nijiriyo",
    "chu3-regular-39": "iroirokansu",
    "chu3-regular-40": "nijikmatome",
    "chu3-regular-41": "soji",
    "chu3-regular-42": "soji",
    "chu3-regular-43": "sojijoken",
    "chu3-regular-44": "sojijoken",
    "chu3-regular-45": "sankakuhi",
    "chu3-regular-46": "sankakuhi",
    "chu3-regular-47": "chuten",
    "chu3-regular-48": "heikosenhi",
    "chu3-regular-49": "menseki2",
    "chu3-regular-50": "rittaihi",  # 相似な立体（2026-12-20。第49回は平面図形だけの menseki2）
    "chu3-regular-51": "sessen",
    "chu3-regular-52": "engen",
    "chu3-regular-53": "enshukaku",
    "chu3-regular-54": "enshuteiri",
    "chu3-regular-55": "enshugyaku",
    "chu3-regular-56": "enriyo",
    "chu3-regular-57": "ensoji",
    "chu3-regular-58": "enmatome",
    "chu3-regular-59": "enmatome",
    "chu3-regular-60": "enmatome",
    "chu3-regular-61": "sanhei",
    "chu3-regular-62": "sanheigyaku",
    "chu3-regular-63": "sanheizukei",
    "chu3-regular-64": "sanheiheimen",
    "chu3-regular-65": "sanheimenseki",
    "chu3-regular-66": "orikaeshi",
    "chu3-regular-67": "taikakusen",
    "chu3-regular-68": "rittai",
    "chu3-regular-69": "saitan",
    "chu3-regular-70": "kirikuchi",
    "chu3-regular-71": "tenkaimatome",
    "chu3-regular-72": "konmatome",
    "chu3-regular-73": "nijimatome",
    "chu3-regular-74": "nijibunsho",
    "chu3-regular-75": "nijikmatome",
    "chu3-regular-76": "sojimatome",
    "chu3-regular-77": "enmatome",
    "chu3-regular-78": "sanheimatome",
    "chu3-regular-79": "sannenmatome",
    "chu3-regular-80": "sannenmatome",
    "sho6-m4-1": "s6senta",
    "sho6-m4-2": "s6senta",
    "sho6-m4-3": "s6tenta",
    "sho6-m4-4": "s6tenta",
    "sho6-m4-5": "s6moji",
    "sho6-m4-6": "s6moji",
    "sho6-m4-7": "s6moji",
    "sho6-m5-1": "s6moji",
    "sho6-m5-2": "s6bunseisu",  # 分数 × 整数・分数 ÷ 整数（2026-12-20。分数 × 分数は第4回から）
    "sho6-m5-3": "s6bunseisu",  # 同上（分数 ÷ 分数は6月から）
    "sho6-m5-4": "s6bunkake",
    "sho6-m5-5": "s6bunkake",
    "sho6-m5-6": "s6bunkake",
    "sho6-m5-7": "s6bunkake",
    "sho6-m6-1": "s6bunkake",
    "sho6-m6-2": "s6bunkake",
    "sho6-m6-3": "s6bunwari",
    "sho6-m6-4": "s6bunwari",
    "sho6-m6-5": "s6bunwari",
    "sho6-m6-6": "s6bunwari",
    "sho6-m6-7": "s6bunwari",
    "sho6-m7-1": "s6bunwari",
    "sho6-m7-2": "s6konzai",
    "sho6-m7-3": "s6konzai",
    "sho6-m7-4": "s6bai",
    "sho6-m7-5": "s6bai",
    "sho6-m7-6": "s6bunmatome",
    "sho6-m7-7": "s6bunmatome",
    "sho6-m8-6": "s6hi",
    "sho6-m8-7": "s6hi",
    "sho6-m8-8": "s6hitoshii",
    "sho6-m9-1": "s6hitoshii",
    "sho6-m9-2": "s6hiriyo",
    "sho6-m9-3": "s6hiriyo",
    "sho6-m9-4": "s6himatome",
    "sho6-m9-5": "s6himatome",
    "sho6-m9-6": "s6kakudai",
    "sho6-m9-7": "s6kakudai",
    "sho6-m10-1": "s6kakudai",
    "sho6-m10-2": "s6kakudai",
    "sho6-m10-3": "s6enmen",
    "sho6-m10-4": "s6enmen",
    "sho6-m10-5": "s6enmen",
    "sho6-m10-6": "s6enmen",
    "sho6-m10-7": "s6taiseki",
    "sho6-m11-1": "s6taiseki",
    "sho6-m11-2": "s6taiseki",
    "sho6-m11-3": "s6taiseki",
    "sho6-m11-4": "s6hirei",
    "sho6-m11-5": "s6hirei",
    "sho6-m11-6": "s6hirei",
    "sho6-m11-7": "s6hirei",
    "sho6-m12-1": "s6hirei",
    "sho6-m12-2": "s6hirei",
    "sho6-m12-3": "s6hirei",
    "sho6-m12-4": "s6hanpi",
    "sho6-m12-5": "s6hanpi",
    "sho6-m12-6": "s6hanpi",
    "sho6-m12-7": "s6hanpi",
    "sho6-m1-1": "s6hhmatome",
    "sho6-m1-2": "s6narabe",
    "sho6-m1-3": "s6narabe",
    "sho6-m1-4": "s6narabe",
    "sho6-m1-5": "s6narabe",
    "sho6-m1-6": "s6narabe",
    "sho6-m1-7": "s6narabe",
    "sho6-m2-1": "s6narabe",
    "sho6-m2-2": "s6narabe",
    "sho6-m2-3": "s6data",
    "sho6-m2-4": "s6data",
    "sho6-m2-5": "s6data",
    "sho6-m2-6": "s6data",
    "sho6-m2-7": "s6data",
    "sho6-m3-1": "s6data",
    "sho6-m3-2": "s6data",
    "sho6-m3-3": "s6data",
    "sho6-m3-4": "s6matome",
    "sho6-m3-5": "s6matome",
    "sho6-m3-6": "s6matome",
    "sho6-m3-7": "s6matome",
}

# 2026-12-14 に公開した最初の6講の記録キー → 新しいキー
LEGACY = {
    "toshin-chu1-math#2026-08-kaki02": "toshin-chu1-math#chu1-summer-2",
    "toshin-chu1-math#2026-08-kaki04": "toshin-chu1-math#chu1-summer-4",
    "toshin-chu1-math#2026-08-kaki05": "toshin-chu1-math#chu1-summer-5",
    "toshin-chu1-math#2026-08-dai29": "toshin-chu1-math#chu1-regular-29",
    "toshin-chu1-math#2026-08-dai30": "toshin-chu1-math#chu1-regular-30",
    "toshin-chu1-math#2026-08-dai31": "toshin-chu1-math#chu1-regular-31",
}

rows = list(csv.DictReader(open(SRC, encoding="utf-8")))
courses, seen = {}, set()
for r in rows:
    g = r["学年"]
    if g not in GRADE: sys.exit("知らない学年: " + g)
    code, cid = GRADE[g]
    m, kubun, no = int(r["月"]), r["区分"], int(r["回番号"])
    if code == "sho6":
        lid = f"sho6-m{m}-{no}"
        label = f"夏期講習{'①②③④⑤⑥⑦⑧'[no - 1]}" if kubun == "summer" else f"{m}月 第{no}回"
    else:
        lid = f"{code}-{kubun}-{no}"
        label = f"夏期{no}回" if kubun == "summer" else f"第{no}回"
    if lid in seen: sys.exit("IDの重複: " + lid)
    seen.add(lid)
    pub, pos = r["公開表の単元"].strip(), r["POSの単元"].strip()
    les = {"id": lid, "month": f"{m}月", "kubun": kubun, "no": no, "label": label,
           "title": pos or pub, "status": r["照合状態"]}
    if pos and pos != pub: les["pubTitle"] = pub
    if lid in GEN: les["gen"] = GEN[lid]; les["count"] = 10
    c = courses.setdefault(cid, {"id": cid, "course": f"{g} {r['教科']}", "grade": g, "subject": r["教科"], "url": r["出典"], "lessons": []})
    c["lessons"].append(les)

for k in GEN:
    if k not in seen: sys.exit("GEN の回が資料にない: " + k)
data = {"updated": "2026-12-14", "source": "Dots作成の資料（東進の公開年間表 4月〜翌3月、中1数学7・8月はPOSと照合）。動画内の説明順・確認テストは未照合",
        "legacy": LEGACY, "courses": list(courses.values())}
head = """// さんすう：「授業のあとに」の対応表（自動生成：sansu/data/build_after_data.py。直接書きかえない）
// 元データ: sansu/data/toshin-catalog.csv。公開表と実際の授業表示がちがうときは実際の表示（POS）を優先。
// 出題（gen）は after-class-gen.js の「単元に合わせた自作問題」。授業動画の説明順・確認テストとは照合していない。
// アプリには東進のログイン・動画・成績・生徒情報を持たせない。
"""
open(OUT, "w", encoding="utf-8").write(head + "window.AFTER_CLASS = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")
print({c["grade"]: len(c["lessons"]) for c in courses.values()}, "問題あり", sum(1 for c in courses.values() for l in c["lessons"] if "gen" in l))
