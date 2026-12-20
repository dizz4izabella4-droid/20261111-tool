"""ブラウザに保存する名前（localStorage・sessionStorage・IndexedDB）が、作品どうしでぶつかっていないかを見る（2026-12-20）。

使い方：リポジトリ直下で  python3 devcheck/storage_keys.py [--all]
- 全作品が同じサイトで動くので、同じ名前を2つの作品が使うと記録を上書きし合う（AGENTS.md「ブラウザに保存する名前は作品ごとに分ける」）。
- 作品（いちばん上のフォルダ）ごとに、使っている名前を集める。名前が変数のときは、同じファイルの const/let/var の文字列をたどる。
  `名前${…}` のように後ろが変わるものは、前の固定部分（例 sansu.best.）で比べる。
- 結果：①2つ以上の作品が同じ名前を使っている（ぶつかり。直すときは既存の名前は変えず、新しい方を変える）②作品名で始まらない名前（参考。既存のものは変えない）。
- --all で全部の名前の一覧も出す。①が0件なら終了コード 0。
- 見られるのはこのリポジトリだけ。同じサイトのほかのリポジトリ（20261111・-game・-lab）の名前は見ていない。
"""
import os, re, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {".git", "node_modules", "devcheck", "tools", "tests", "archive", "_src"}
STR = r"""(?:"([^"\\]*)"|'([^'\\]*)'|`([^`\\]*)`)"""  # 文字列（中身は 3 つの組のどれか）
sv = lambda m, i: next(g for g in m.groups()[i:i + 3] if g is not None)
CALL = re.compile(r"(localStorage|sessionStorage)\s*\.\s*(getItem|setItem|removeItem)\s*\(\s*([^,)]+)")
IDB = re.compile(r"indexedDB\s*\.\s*open\s*\(\s*([^,)]+)")
BRACKET = re.compile(r"(localStorage|sessionStorage)\s*\[\s*([^\]]+)\]")
DECL = re.compile(r"(?<![\w$.])([A-Za-z_$][\w$]*)\s*[=:]\s*" + STR)  # NAME = "…"・NAME: "…"（カンマで並んだ宣言もふくむ）


# わざと全作品で共有している名前（ぶつかりに数えない）
SHARED = {"izGameBase.orient": "ゲームの共通部品（apply_game_base.py が各作品に埋めこむ）の画面の向きの設定。全作品で同じ設定を使うため"}


def resolve(arg, consts):  # 名前の候補（リスト）。たどれなければ []
    arg = arg.strip()
    m = re.fullmatch(STR, arg)
    if m:
        s = sv(m, 0)
        return [s.split("${")[0] + ("*" if "${" in s else "")]
    m = re.match(STR + r"\s*\+", arg)
    if m: return [sv(m, 0) + "*"]
    if re.fullmatch(r"[A-Za-z_$][\w$]*", arg): return sorted(consts.get(arg, ()))
    m = re.match(r"([A-Za-z_$][\w$]*)\s*\+\s*" + STR, arg)
    if m: return [c + sv(m, 1) for c in consts.get(m.group(1), ())]
    m = re.match(r"([A-Za-z_$][\w$]*)\s*\+", arg)
    if m: return [c + "*" for c in consts.get(m.group(1), ())]
    return []


def main():
    use = collections.defaultdict(lambda: collections.defaultdict(set))  # 名前 → 作品 → ファイル
    unknown = collections.defaultdict(set)
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in SKIP]
        for fn in fns:
            if not fn.endswith((".js", ".html", ".mjs")): continue
            p = os.path.join(dp, fn); rel = os.path.relpath(p, ROOT); work = rel.split(os.sep)[0] if os.sep in rel else "(直下)"
            try: src = open(p, encoding="utf-8").read()
            except Exception: continue
            consts = collections.defaultdict(set)
            for m in DECL.finditer(src):
                v = sv(m, 1)
                if re.search(r"\s*:\s*$", src[m.start(1) + len(m.group(1)):m.start(1) + len(m.group(1)) + 3].split('"')[0].split("'")[0]) and not re.search(r"key|KEY|Key", m.group(1)): continue  # 「k: "calc"」のようなふつうの項目は名前とみなさない
                if re.fullmatch(r"[A-Za-z][\w.\-]*(\$\{.*)?", v): consts[m.group(1)].add(v.split("${")[0] + ("*" if "${" in v else ""))
            for kind, rx, gi in (("ls", CALL, 3), ("idb", IDB, 1), ("ls", BRACKET, 2)):
                for m in rx.finditer(src):
                    ks = resolve(m.group(gi), consts)
                    if not ks: unknown[work].add(rel + "：" + m.group(gi).strip()[:30]); continue
                    for k in ks: use[("IndexedDB:" if kind == "idb" else "") + k][work].add(rel)
    clash = {k: v for k, v in use.items() if len(v) > 1 and k not in SHARED}
    # 前の固定部分（* 付き）が、ほかの作品の名前の頭と重なるもの
    for k, v in use.items():
        if not k.endswith("*"): continue
        for k2, v2 in use.items():
            if k2 != k and k2.startswith(k[:-1]) and set(v2) - set(v): clash.setdefault(k + " ⇔ " + k2, {**v, **v2})
    print(f"作品 {len({w for v in use.values() for w in v})} 個・名前 {len(use)} 個を集めた")
    for k, why in SHARED.items():
        if k in use: print(f"共有（意図どおり）：{k}（{'、'.join(sorted(use[k]))}）…{why}")
    print(f"① 2つ以上の作品で同じ名前：{len(clash)} 件")
    for k, v in sorted(clash.items()): print(f"  {k}：" + "、".join(f"{w}（{', '.join(sorted(fs))}）" for w, fs in sorted(v.items())))
    odd = sorted(k for k, v in use.items() if k not in SHARED and not any(k.replace("IndexedDB:", "").lower().startswith(re.sub(r"[-_]", "", w).lower()[:4]) for w in v))
    print(f"② 作品名で始まらない名前（参考）：{len(odd)} 件")
    for k in odd: print(f"  {k}：{'、'.join(sorted(use[k]))}")
    if unknown:
        print("名前をたどれなかった呼び出し（参考。関数の引数などで名前が渡されるもの）：")
        for w, f in sorted(unknown.items()): print(f"  {w}：" + "、".join(sorted(f)[:6]) + (" …" if len(f) > 6 else ""))
    if "--all" in sys.argv:
        print("全部の名前：")
        for k in sorted(use): print(f"  {k}：{'、'.join(sorted(use[k]))}")
    sys.exit(1 if clash else 0)


main()
