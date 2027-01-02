"""앱을 켠다. 이미 켜져 있으면 그 창을 앞으로 가져온다."""
import http.client
import json
import os
import secrets
import subprocess
import sys
import threading
import time

from . import browser, files, update
from .desk import Desk
from .run import QUIET
from .server import PORT, Server, build, sign

BUSY = '다른 프로그램이 대본 리더의 자리(포트 %d)를 쓰고 있습니다.\nPC를 다시 켠 뒤 실행하세요. 계속되면 담당자에게 이 문구를 보여 주세요.'
OTHER = '다른 버전의 대본 리더가 켜져 있습니다.\n열려 있는 대본 리더 창을 닫고 다시 실행하세요.'


def home_dir():
    base = os.environ.get('LOCALAPPDATA') or os.environ.get('XDG_DATA_HOME') or os.path.join(os.path.expanduser('~'), '.local', 'share')
    p = os.path.join(base, 'script-reader')
    os.makedirs(p, mode=0o700, exist_ok=True)
    return p


def ask_running(home, port):
    """켜져 있는 대본 리더에 새 주소를 부탁한다. 대본 리더가 아니면 None."""
    try:
        with open(os.path.join(home, 'run.json'), encoding='utf-8') as f:
            token = json.load(f)['token']
        n = secrets.token_urlsafe(24)
        c = http.client.HTTPConnection('127.0.0.1', port, timeout=5)
        c.request('POST', '/open', headers={'X-Nonce': n, 'X-Build': build(), 'X-Sign': sign(token, 'open' + n)})
        r = json.loads(c.getresponse().read(10000))
        c.close()
        return r if secrets.compare_digest(r['sign'], sign(token, 'ok' + n)) else None
    except (OSError, ValueError, KeyError, TypeError, AttributeError, http.client.HTTPException):
        return None


def main(alert, home=None, port=PORT, show=browser.show, **stay):
    home, key = home or home_dir(), os.environ.pop('SCRIPT_READER_NEXT', '')
    desk = Desk(home)
    old, miss = False, 0
    for _ in range(28):   # 막 꺼지거나 막 켜지는 중일 수 있다. 1.1 까지는 창을 닫고도 20초쯤 남아 있다
        try:
            server = Server(desk, port)
            break
        except OSError:
            r = ask_running(home, port)
            miss = 0 if r else miss + 1
            old = bool(r) and r.get('build') != build()   # 1.1 까지는 build 를 보내지 않는다
            if old and r['live']:
                return alert(OTHER)
            if r and not old:
                if not (r['live'] and browser.focus()):
                    show(r['url'], home, desk)
                return
            if miss > 3:
                return alert(BUSY % port)
            time.sleep(1)
    else:
        return alert(OTHER)
    run = os.path.join(home, 'run.json')
    files.replace(run, json.dumps({'token': server.token}).encode())
    if os.name != 'nt':
        os.chmod(run, 0o600)
    if key:   # 업데이트로 다시 켜졌다. 열려 있던 창이 이 열쇠로 들어온다
        server.keys[key] = time.time() + 120
    threading.Thread(target=server.serve_forever, daemon=True).start()
    threading.Thread(target=desk.watch, daemon=True).start()
    if not key:
        show(server.new_url(), home, desk)
    desk.stay(**stay)
    with desk.git().lock if desk.repo else threading.Lock():   # 받거나 올리는 중이면 끝날 때까지 기다린다
        server.shutdown()
        os.unlink(run)   # 자리를 내준 뒤에 지우면 이어 켜진 앱의 것을 지울 수 있다
        server.server_close()
    if desk.next:
        subprocess.Popen([sys.executable, os.path.join(update.TOP, '대본 리더.pyw')], env={**os.environ, 'SCRIPT_READER_NEXT': desk.next}, cwd=update.TOP,
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **QUIET)
