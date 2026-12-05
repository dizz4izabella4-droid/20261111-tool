#!/usr/bin/env python3
"""読み上げ録音（サーバー版）の起動係。start-mac.command / start-windows.bat から呼ばれる。

初回だけ：
  1. このフォルダに Python の作業環境（.venv）を作り、部品（kokoro-onnx など）を入れる
  2. 声のモデル 2 つ（約 340MB）を models/ にダウンロードする
そのあと server.py を起動し、ブラウザで http://localhost:8766/ を開く。
2回目からはすぐ起動する。やり直したいときは .venv と models を消す。
"""
import os
import subprocess
import sys
import time
import urllib.request
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
VENV = os.path.join(HERE, '.venv')
MODELS = os.path.join(HERE, 'models')
PORT = 8766
PACKAGES = ['kokoro-onnx==0.6.1', 'soundfile', 'lameenc', 'misaki[ja]==0.7.4']   # misaki[ja] は日本語の読み（辞書 約50MB）
BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
FILES = {'kokoro-v1.0.onnx': 300_000_000, 'voices-v1.0.bin': 25_000_000}   # 名前: おおよその最小サイズ（途中で切れた判定用）


def say(msg):
    print(msg, flush=True)


def venv_python():
    return os.path.join(VENV, 'Scripts', 'python.exe') if os.name == 'nt' else os.path.join(VENV, 'bin', 'python')


def setup_venv():
    py = venv_python()
    ok = os.path.join(VENV, '.installed')
    want = '\n'.join(PACKAGES)
    if os.path.isfile(ok) and open(ok, encoding='utf-8').read() == want:
        return py
    say('【初回の準備 1/2】部品を入れています（数分かかります）…')
    if not os.path.isfile(py):
        subprocess.check_call([sys.executable, '-m', 'venv', VENV])
    subprocess.check_call([py, '-m', 'pip', 'install', '--disable-pip-version-check', '-q', '--upgrade', 'pip'])
    subprocess.check_call([py, '-m', 'pip', 'install', '--disable-pip-version-check', *PACKAGES])
    with open(ok, 'w', encoding='utf-8') as f:   # 部品の一覧を覚えておき、増えたら次の起動で入れ直す
        f.write(want)
    return py


def download_models():
    os.makedirs(MODELS, exist_ok=True)
    for name, least in FILES.items():
        path = os.path.join(MODELS, name)
        if os.path.isfile(path) and os.path.getsize(path) >= least:
            continue
        say(f'【初回の準備 2/2】声のモデルをダウンロード中：{name}')
        tmp = path + '.part'
        with urllib.request.urlopen(BASE + name) as r, open(tmp, 'wb') as f:
            total = int(r.headers.get('Content-Length') or 0)
            got, last = 0, 0
            while True:
                b = r.read(1 << 20)
                if not b:
                    break
                f.write(b)
                got += len(b)
                if time.time() - last > 1:
                    last = time.time()
                    print(f'\r  {got >> 20} / {total >> 20} MB', end='', flush=True)
        print()
        if os.path.getsize(tmp) < least:
            os.remove(tmp)
            raise RuntimeError(f'{name} のダウンロードが途中で切れました。もう一度起動してください')
        os.replace(tmp, path)


def main():
    if not ((3, 10) <= sys.version_info[:2] <= (3, 13)):
        sys.exit(f'Python 3.10〜3.13 が要ります（いまは {sys.version.split()[0]}）。'
                 'https://www.python.org/downloads/ から 3.12 などを入れてください。')
    try:
        py = setup_venv()
        download_models()
    except (subprocess.CalledProcessError, OSError, RuntimeError) as e:
        sys.exit(f'\n準備に失敗しました：{e}\nインターネットにつながっているか確かめて、もう一度起動してください。')
    say(f'\n起動します。ブラウザで http://localhost:{PORT}/ を開きます')
    proc = subprocess.Popen([py, os.path.join(HERE, 'server.py'), '--models', MODELS, '--port', str(PORT)])
    time.sleep(4)
    if proc.poll() is None and not os.environ.get('TEXT_TO_VOICE_NO_BROWSER'):
        webbrowser.open(f'http://localhost:{PORT}/')
    try:
        proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
        proc.wait()
    sys.exit(0)


if __name__ == '__main__':
    main()
