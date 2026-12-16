"""_src/text.md から ../index.html を作る。使い方: python3 _src/build.py （pandoc が必要）"""
import re, subprocess, pathlib
here = pathlib.Path(__file__).resolve().parent
h = subprocess.run(['pandoc', str(here/'text.md'), '-f', 'gfm', '-t', 'html', '--wrap=none'],
                   capture_output=True, text=True, check=True).stdout
ids = {}
def h1(m):
    t = re.sub('<[^>]+>', '', m.group(1))
    c = re.match(r'第(\d+)章|付録([A-E])', t)
    i = ('ch' + c.group(1) if c.group(1) else 'ap' + c.group(2)) if c else 'top'
    ids[t] = i
    return f'<h1 id="{i}">{m.group(1)}</h1>'
h = re.sub(r'<h1[^>]*>(.*?)</h1>', h1, h, flags=re.S)
h = re.sub(r'<h3[^>]*>目次</h3>', '<h3 id="toc">目次</h3>', h)
n = 0
def li(m):
    global n
    i = ids.get(re.sub('<[^>]+>', '', m.group(1)).strip())
    if not i: return m.group(0)
    n += 1
    return f'<li><a href="#{i}">{m.group(1)}</a></li>'
h = re.sub(r'<li>([^<]*)</li>', li, h)
assert n == len(ids) - 1, (n, len(ids))
h = h.replace('<table>', '<div class="tw"><table>').replace('</table>', '</table></div>')
(here.parent/'index.html').write_text('''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>刑法　作為不作為</title>
<style>
html{scroll-behavior:smooth}
body{font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","游ゴシック","Meiryo","メイリオ","Noto Sans JP",sans-serif;line-height:1.9;color:#1f2933;background:#fff;max-width:820px;margin:0 auto;padding:28px 20px 96px;overflow-wrap:anywhere}
a{color:#2b6cb0}
h1{font-size:1.55rem;line-height:1.5;border-bottom:3px solid #2b6cb0;padding-bottom:.4em;margin-top:2.6em}
h1#top{margin-top:.8em}
h2{font-size:1.25rem;line-height:1.5;border-left:6px solid #2b6cb0;padding-left:.6em;margin-top:2.2em}
h3{font-size:1.06rem;margin-top:1.9em}
h4{font-size:1rem}
h1,h2,h3{scroll-margin-top:12px}
hr{border:0;border-top:1px solid #cbd5e0;margin:2.4em 0}
blockquote{margin:1.2em 0;padding:.4em 1.2em;background:#f4f8fd;border-left:4px solid #90b4dc}
.tw{overflow-x:auto;margin:1.2em 0}
table{border-collapse:collapse;width:100%;min-width:520px;font-size:.93rem;line-height:1.7}
th,td{border:1px solid #cbd5e0;padding:.5em .7em;text-align:left;vertical-align:top}
th{background:#ebf4ff}
pre{background:#f7f8fa;border:1px solid #dde3ea;border-radius:6px;padding:1em;overflow-x:auto;line-height:1.7;font-size:.88rem;overflow-wrap:normal}
code{font-family:inherit}
.totoc{position:fixed;right:16px;bottom:16px;background:#2b6cb0;color:#fff;text-decoration:none;font-size:.9rem;padding:.55em 1em;border-radius:999px}
@media print{.totoc,.back{display:none}body{max-width:none;padding:0}h1{break-before:page}h1#top{break-before:auto}}
</style></head><body>
<a class="back" href="../../20261111/">← 勉強の作品一覧</a>
''' + h + '''<a class="totoc" href="#toc">目次</a>
</body></html>
''', encoding='utf-8')
print('OK', n)
