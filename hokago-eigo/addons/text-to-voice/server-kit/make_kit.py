#!/usr/bin/env python3
"""配布用 zip（../text-to-voice-server.zip）を作る。

    python3 hokago-eigo/addons/text-to-voice/server-kit/make_kit.py

text-to-voice の render.py・server.py・index.html・voices.json・README.md と、この server-kit の起動ファイルを
1 つのフォルダ（text-to-voice-server/）にまとめる。モデルは入れない（初回に start.py がダウンロードする）。
render.py などを直したら、これを走らせて zip も作り直す（test_render.py が食い違いを知らせる）。
"""
import os
import sys
import zipfile

KIT = os.path.dirname(os.path.abspath(__file__))
TTV = os.path.dirname(KIT)
OUT = os.path.join(TTV, 'text-to-voice-server.zip')
TOP = 'text-to-voice-server/'
FROM_TTV = ['render.py', 'server.py', 'index.html', 'voices.json', 'README.md']
FROM_KIT = ['はじめに.txt', 'start.py', 'start-mac.command', 'start-windows.bat']
EXEC = {'start-mac.command', 'start.py'}
STAMP = (2026, 1, 1, 0, 0, 0)   # 中身が同じなら zip も同じバイト列になるように


def entries():
    for n in FROM_TTV:
        yield n, os.path.join(TTV, n)
    for n in FROM_KIT:
        yield n, os.path.join(KIT, n)


def build(path=OUT):
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, src in entries():
            zi = zipfile.ZipInfo(TOP + name, STAMP)
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = ((0o755 if name in EXEC else 0o644) | 0o100000) << 16
            zi.flag_bits |= 0x800   # 名前は UTF-8
            with open(src, 'rb') as f:
                z.writestr(zi, f.read())
    return path


if __name__ == '__main__':
    p = build()
    print(f'{os.path.relpath(p)}：{os.path.getsize(p) // 1024} KB')
    sys.exit(0)
