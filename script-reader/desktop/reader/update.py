"""새 버전을 공개 저장소에서 받아 바꿔 넣는다. 받기만 하고 대본이나 의견은 보내지 않는다.
앱을 git 폴더 안에 두면(회사) 꺼진다. 그때는 그 git 이 앱을 나눠 준다."""
import hashlib
import json
import os
import re
import secrets
import threading
import urllib.parse
import urllib.request

from . import git
from .files import DeskError, replace

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.dirname(HERE)
FROM = 'https://raw.githubusercontent.com/jyc9503/web1/%s/script-reader/'
REFS = ('main', 'claude/funny-planck-k4cvm3')   # 둘 중 높은 버전을 쓴다
NAMES = re.compile(r'(대본 리더\.pyw|사용법\.md|reader/[a-z_]+\.(py|js|png)|reader/web/index\.html)\Z')
OFF = '새 버전을 확인하지 못했습니다. 인터넷 연결을 확인하세요'
LOCK = threading.Lock()


def on(top=TOP):
    return os.path.isfile(os.path.join(top, 'reader', 'web', 'index.html')) and not git.in_repo(top)


def num(v):
    return tuple(int(x) for x in v.split('.')) if re.fullmatch(r'\d+(\.\d+){1,3}', v or '') else ()


def now(top=TOP):
    with open(os.path.join(top, 'reader', 'web', 'index.html'), encoding='utf-8') as f:
        return re.search(r'대본 리더 (\d+(?:\.\d+)+)', f.read()).group(1)


def get(ref, path, mark, limit=5 << 20):
    with urllib.request.urlopen(FROM % ref + urllib.parse.quote(path) + '?v=' + mark, timeout=15) as r:
        b = r.read(limit + 1)
    if len(b) > limit:
        raise ValueError('너무 큰 파일')
    return b


def latest():
    best = None
    for ref in REFS:
        try:
            m = json.loads(get(ref, 'desktop/release.json', secrets.token_hex(4)))
            if num(m['version']) and (not best or num(m['version']) > num(best[1]['version'])):
                best = ref, m
        except (OSError, ValueError, KeyError, TypeError):
            pass
    return best


def check(top=TOP):
    if not on(top):
        return {'on': False}
    b = latest()
    if not b:
        raise DeskError(OFF)
    return {'on': True, 'version': b[1]['version'] if num(b[1]['version']) > num(now(top)) else None}


def fetch():
    b = latest()
    if not b:
        raise DeskError(OFF)
    ref, m = b
    out = {}
    try:
        for name, f in m['files'].items():
            if not NAMES.match(name) or '..' in f['src'].split('/'):
                raise ValueError(name)
            data = get(ref, f['src'], f['sha256'][:12])
            if hashlib.sha256(data).hexdigest() != f['sha256']:   # 올라가는 중이면 파일끼리 버전이 섞일 수 있다
                raise ValueError(name)
            if name.endswith(('.py', '.pyw')):
                compile(data, name, 'exec')
            out[name] = data
        if 'reader/web/index.html' not in out or 'reader/app.py' not in out:
            raise ValueError('빠진 파일')
    except OSError:
        raise DeskError('내려받지 못했습니다. 인터넷 연결을 확인하세요')
    except (ValueError, KeyError, TypeError, AttributeError, SyntaxError):
        raise DeskError('새 버전이 아직 준비되지 않았습니다. 몇 분 뒤 다시 하세요')
    return m['version'], out


def apply(top=TOP):
    """모두 받아 확인한 뒤에 바꾼다. 하나라도 바꾸지 못하면 전부 되돌린다."""
    if not on(top):
        raise DeskError('여기서는 업데이트할 수 없습니다')
    with LOCK:
        version, new = fetch()
        old = {}
        try:
            for name, data in new.items():
                p = os.path.join(top, *name.split('/'))
                try:
                    with open(p, 'rb') as f:
                        was = f.read()
                except FileNotFoundError:
                    was = None
                if was != data:
                    replace(p, data)
                    old[p] = was
        except (OSError, DeskError):
            for p, was in old.items():
                try:
                    os.unlink(p) if was is None else replace(p, was)
                except (OSError, DeskError):
                    pass
            raise DeskError('파일을 바꾸지 못했습니다. 대본 리더 폴더에 쓸 수 있는지 확인하세요')
    return version
