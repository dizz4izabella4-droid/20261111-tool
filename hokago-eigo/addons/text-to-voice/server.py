#!/usr/bin/env python3
"""テキスト読み上げ録音ツールのサーバー。

    python3 hokago-eigo/addons/text-to-voice/server.py --models <モデルのフォルダ>
    → http://localhost:8766/ を開く

声を作る部分は render.py（コマンドと共通）。ここは画面とのやりとりだけ。
--stub を付けるとモデルなしで動く（声の代わりに正弦波。画面の確認用）。
"""
import argparse
import base64
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.dont_write_bytecode = True

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import render  # noqa: E402
from render import build_voices  # noqa: E402

LOOPBACK = ('127.0.0.1', 'localhost', '[::1]')
MIME = {'mp3': 'audio/mpeg', 'wav': 'audio/wav'}


def api_config(engine):
    return {
        'speakers': list(build_voices.VOICES),
        'baseSpeed': build_voices.SPEED,
        'speedRange': render.SPEED_RANGE,
        'gap': render.GAP,
        'maxChars': render.MAX_CHARS,
        'bitrates': render.MP3_BITRATES,
        'stub': engine.stub,
    }


def api_render(engine, body):
    if not isinstance(body, dict):
        raise render.BadInput('本文はオブジェクトにしてください')
    try:
        speed = float(body.get('speed', 1.0))
        gap = float(body.get('gap', render.GAP))
    except (TypeError, ValueError):
        raise render.BadInput('速さと間は数にしてください')
    fmt = body.get('format', 'mp3')
    data, segs, dur = render.render(engine, body.get('text'), body.get('speaker', 'you'), speed, gap,
                                    fmt, body.get('bitrate', '48k'), bool(body.get('useFixes', True)))
    return {'mime': MIME[fmt], 'format': fmt, 'duration': dur, 'size': len(data), 'segments': segs,
            'audio': base64.b64encode(data).decode('ascii')}


def make_handler(engine, loopback_only, quit_server=None):
    class H(BaseHTTPRequestHandler):
        def log_message(self, fmt, *a):
            if os.environ.get('TEXT_TO_VOICE_LOG'):
                super().log_message(fmt, *a)

        def send(self, code, data, ctype='application/json; charset=utf-8'):
            if not isinstance(data, bytes):
                data = json.dumps(data, ensure_ascii=False).encode('utf-8')
            self.send_response(code)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(data)

        def host_ok(self):
            """自分のパソコンだけで使うとき、別のサイトのページからの呼び出し（DNS リバインディング）を断る。"""
            if not loopback_only:
                return True
            host = (self.headers.get('Host') or '').rsplit(':', 1)[0]
            return host in LOOPBACK

        def do_GET(self):
            if not self.host_ok():
                return self.send(403, {'error': 'forbidden'})
            p = self.path.split('?')[0]
            if p in ('/', '/index.html'):
                with open(os.path.join(HERE, 'index.html'), 'rb') as f:
                    return self.send(200, f.read(), 'text/html; charset=utf-8')
            if p == '/api/config':
                return self.send(200, api_config(engine))
            self.send(404, {'error': 'not found'})

        def do_POST(self):
            if not self.host_ok():
                return self.send(403, {'error': 'forbidden'})
            p = self.path.split('?')[0]
            if p == '/api/quit':
                # 画面の「終了」ボタン。ほかのサイトのページから止められないよう、この画面（同じ出どころ）からだけ受け付ける
                origin = self.headers.get('Origin') or ''
                host = self.headers.get('Host') or ''
                if origin and origin.split('://', 1)[-1] != host:
                    return self.send(403, {'error': 'forbidden'})
                self.send(200, {'ok': True})
                if quit_server:
                    threading.Thread(target=quit_server, daemon=True).start()
                return
            try:
                n = int(self.headers.get('Content-Length') or 0)
                if n > 4 * render.MAX_CHARS:
                    raise render.BadInput('送られたデータが大きすぎます')
                body = json.loads(self.rfile.read(n).decode('utf-8') or 'null')
                if p == '/api/render':
                    return self.send(200, api_render(engine, body))
                self.send(404, {'error': 'not found'})
            except render.BadInput as e:
                self.send(400, {'error': str(e)})
            except ValueError as e:
                self.send(400, {'error': f'JSON として読めません：{e}'})
            except Exception as e:  # noqa: BLE001
                self.send(500, {'error': f'{type(e).__name__}: {e}'})
    return H


def main():
    ap = argparse.ArgumentParser(description='テキスト読み上げ録音ツール')
    ap.add_argument('--models', default=os.environ.get('KOKORO_DIR', ''), help='kokoro-v1.0.onnx と voices-v1.0.bin のフォルダ')
    ap.add_argument('--port', type=int, default=8766)
    ap.add_argument('--host', default='127.0.0.1')
    ap.add_argument('--stub', action='store_true', help='モデルなしで動かす（正弦波。画面の確認用）')
    a = ap.parse_args()
    print('読み込み中…', flush=True)
    try:
        engine = render.Engine(a.models, stub=a.stub)
    except FileNotFoundError as e:
        sys.exit(str(e))
    srv = None

    def quit_server():
        print('\n画面の「終了」が押されたので、止めます。', flush=True)
        srv.shutdown()
    srv = ThreadingHTTPServer((a.host, a.port), make_handler(engine, a.host in ('127.0.0.1', 'localhost', '::1'), quit_server))
    print(f'http://localhost:{a.port}/ を開いてください' + ('（--stub：本物の声ではありません）' if a.stub else ''), flush=True)
    print('終わるときは、画面の「⏻ 終了」を押すか、この窓で control キーを押しながら C。', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    srv.server_close()
    print('止めました。この窓は閉じて大丈夫です。', flush=True)


if __name__ == '__main__':
    main()
