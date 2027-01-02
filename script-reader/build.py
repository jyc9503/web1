#!/usr/bin/env python3
"""src/ 를 합쳐 index.html 한 파일을 만든다. index.html 은 직접 고치지 않는다.
  python3 script-reader/build.py"""
import glob, os
H = os.path.dirname(os.path.abspath(__file__)); rd = lambda p: open(os.path.join(H, p), encoding='utf8').read()
js = ''.join(rd(p) for p in sorted(glob.glob(os.path.join(H, 'src', '*.js'))))   # 파일 이름의 번호 순서
out = rd('src/app.html').replace('/*CSS*/', rd('src/style.css'), 1).replace('/*JS*/', js, 1)
open(os.path.join(H, 'index.html'), 'w', encoding='utf8').write(out); print('index.html', len(out))
