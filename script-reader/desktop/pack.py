#!/usr/bin/env python3
"""회사 PC로 옮길 zip 하나를 만든다. img/ 가 있으면 함께 넣는다.
  python3 script-reader/desktop/pack.py"""
import hashlib
import json
import os
import re
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
APP, TOP = os.path.dirname(HERE), '대본리더/'
with open(os.path.join(APP, 'index.html'), encoding='utf-8') as f:
    VER = re.search(r'대본 리더 (\d+(?:\.\d+)+)', f.read()).group(1)
OUT = os.path.join(HERE, 'dist', '대본리더_v%s.zip' % VER)


def release(put):
    """앱이 새 버전을 알아보고 받을 목록. 커밋해서 올려야 한다. 이미지는 저장소에 없어 빠진다."""
    L = {}
    for n, p in sorted(put.items()):
        with open(p, 'rb') as f:
            L['사용법.md' if n == 'README.md' else n] = {'src': os.path.relpath(p, APP).replace(os.sep, '/'), 'sha256': hashlib.sha256(f.read()).hexdigest()}
    with open(os.path.join(HERE, 'release.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'version': VER, 'files': L}, f, ensure_ascii=False, indent=1)


def main():
    put = {n: os.path.join(HERE, n) for n in ('대본 리더.pyw', 'README.md')}
    put.update({'reader/' + n: os.path.join(HERE, 'reader', n) for n in os.listdir(os.path.join(HERE, 'reader')) if n.endswith(('.py', '.js', '.png'))})
    put['reader/web/index.html'] = os.path.join(APP, 'index.html')
    release(put)
    for d, _, F in os.walk(os.path.join(APP, 'img')):
        put.update({'reader/web/' + os.path.relpath(os.path.join(d, f), APP).replace(os.sep, '/'): os.path.join(d, f) for f in F})
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in sorted(put):
            z.write(put[n], TOP + ('사용법.md' if n == 'README.md' else n))
    print(OUT, '%.1fMB' % (os.path.getsize(OUT) / 1e6), '이미지 포함' if any('/img/' in n for n in put) else '이미지 없음')


if __name__ == '__main__':
    main()
