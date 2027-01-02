#!/usr/bin/env python3
"""index.html 을 폰용 웹앱 폴더 pwa/dist/ 로 만든다. 올리지는 않는다.
  python3 script-reader/pwa/build.py [--img]
--img 는 공식 이미지를 함께 넣는다. 아무나 볼 수 있는 곳에 올릴 때는 쓰지 않는다."""
import hashlib
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP, OUT = os.path.dirname(HERE), os.path.join(HERE, 'dist')
HEAD = """<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="대본 리더"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#151216" media="(prefers-color-scheme:dark)">
<meta name="robots" content="noindex"><meta name="google" content="notranslate"><script src="pwa.js" defer></script></head>"""
MANIFEST = {'id': './', 'name': '대본 리더', 'short_name': '대본 리더', 'lang': 'ko', 'start_url': './', 'scope': './', 'display': 'standalone',
            'background_color': '#ffffff', 'theme_color': '#ffffff',
            'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                      {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def write(name, text):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    shutil.copytree(os.path.join(HERE, 'icons'), os.path.join(OUT, 'icons'))
    if '--img' in sys.argv:
        shutil.copytree(os.path.join(APP, 'img'), os.path.join(OUT, 'img'))
    write('index.html', read(os.path.join(APP, 'index.html')).replace('</head>', HEAD, 1))
    write('manifest.webmanifest', json.dumps(MANIFEST, ensure_ascii=False, indent=1))
    shutil.copy(os.path.join(HERE, 'pwa.js'), OUT)
    files, h = [], hashlib.sha256(read(os.path.join(HERE, 'sw.js')).encode())
    for d, dirs, F in os.walk(OUT):
        dirs.sort()
        for n in sorted(F):
            p = os.path.join(d, n)
            files.append(os.path.relpath(p, OUT).replace(os.sep, '/'))
            with open(p, 'rb') as f:
                h.update(files[-1].encode() + f.read())
    write('sw.js', read(os.path.join(HERE, 'sw.js')).replace('__VERSION__', h.hexdigest()[:12]).replace('[/*FILES*/]', json.dumps(files)))
    print(OUT, len(files) + 1, '개 파일', '버전', h.hexdigest()[:12])


if __name__ == '__main__':
    main()
