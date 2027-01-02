"""window.desk 의 실제 동작."""
import hashlib
import json
import os
import secrets
import subprocess
import sys
import threading
import time

from . import excel, files, git, update
from .files import DeskError, NOTES
from .run import run

HERE = os.path.dirname(os.path.abspath(__file__))


class Desk:
    def __init__(self, home):
        self.home, self.cv, self.streams, self.version = home, threading.Condition(), {}, 0
        self.closed, self.left, self.ticks, self.own, self.picking = False, False, 0, {}, threading.Lock()
        self.opt = {}
        try:
            with open(os.path.join(home, 'settings.json'), encoding='utf-8') as f:
                self.opt = dict(json.load(f))
        except (OSError, ValueError, TypeError):
            pass
        self.repo = None
        self.api = {'root': lambda a: self.root(), 'pickRoot': lambda a: self.pick(), 'setRoot': lambda a: self.set_root(a['path']),
                    'list': lambda a: files.scan(self.need()), 'read': lambda a: files.read_script(self.need(), a['path']),
                    'people': lambda a: self.people(), 'writeMine': lambda a: self.write(a['name'], a['text']),
                    'git': lambda a: self.git().status(self.opt.get('me')), 'pull': lambda a: self.git().pull(), 'push': lambda a: self.git().push(self.opt.get('me')),
                    'openRow': lambda a: excel.open_row(self.need(), a['path'], a['sheet'], a['row']), 'bye': lambda a: self.bye(str(a['w'])),
                    'checkUpdate': lambda a: update.check(), 'update': lambda a: self.renew()}

    def save(self, **k):
        self.opt.update(k)
        files.replace(os.path.join(self.home, 'settings.json'), json.dumps(self.opt, ensure_ascii=False, indent=1).encode())

    # ---- 폴더
    def root(self):
        r = self.opt.get('root')
        return r if r and os.path.isdir(r) else None

    def need(self):
        r = self.root()
        if not r:
            raise DeskError('대본 폴더를 찾을 수 없습니다. 폴더를 다시 고르세요' if self.opt.get('root') else '대본 폴더를 먼저 고르세요')
        return r

    def set_root(self, path):
        path = os.path.abspath(path.strip().strip('"')) if os.path.isabs(path.strip().strip('"')) else ''
        if os.path.basename(path) == NOTES:
            path = os.path.dirname(path)
        if not path or not os.path.isdir(path):
            raise DeskError('폴더를 찾을 수 없습니다')
        self.save(root=path)
        return path

    def pick(self):
        """폴더 선택 창. 취소하면 None, 창을 띄울 수 없으면 False."""
        if not self.picking.acquire(blocking=False):
            return None
        try:
            r = run([sys.executable, '-I', os.path.join(HERE, 'pick.py'), self.root() or ''], timeout=900)
            if r.late:
                return None
            if r.code:
                return False
            return self.set_root(r.text) if r.text else None
        finally:
            self.picking.release()

    # ---- 의견
    def git(self):
        root = self.need()
        if not self.repo or self.repo.root != root:
            hold = os.path.join(self.home, 'hold', hashlib.sha256(os.path.normcase(os.path.realpath(root)).encode('utf-8', 'surrogatepass')).hexdigest()[:16])
            self.repo = git.Git(root, hold)
        return self.repo

    def people(self):
        L = files.read_notes(os.path.join(self.need(), NOTES))
        if git.in_repo(self.need()):
            L += self.git().people()
        return [dict(t) for t in dict.fromkeys(tuple(x.items()) for x in L)]   # 같은 내용은 한 번만

    def write(self, name, text):
        file, data = files.check_mine(name, text)
        root, here = self.need(), os.path.join(self.need(), NOTES)
        if git.in_repo(root):   # 올리기 전까지는 앱 폴더에 둔다. 이유는 git.py
            files.check_twin(file, [x['file'] for x in files.read_notes(here)])
            files.write_note(self.git().hold, file, data)
        else:
            st = os.stat(files.write_note(here, file, data))
            self.own[NOTES + '/' + file] = (st.st_size, st.st_mtime_ns)
        if self.opt.get('me') != file[:-5]:
            self.save(me=file[:-5])
        return True

    # ---- 열려 있는 창
    def join(self, key, w):
        with self.cv:
            self.streams[key] = w
            self.left = False
            self.cv.notify_all()
            return self.version

    def leave(self, key):
        with self.cv:
            if self.streams.pop(key, None):
                self.ticks = 0
            self.cv.notify_all()

    def bye(self, w):
        with self.cv:
            self.left = True
            self.ticks = 0
            self.streams = {k: v for k, v in self.streams.items() if v != w}
        return True

    quit, next = False, None

    def renew(self):
        """새 버전을 넣고 다시 켠다. 열린 창은 돌려준 열쇠로 새 앱에 이어진다."""
        v = update.apply()
        self.next = secrets.token_urlsafe(24)
        return {'version': v, 'key': self.next}

    def live(self):
        return bool(self.streams)

    def changed(self):
        with self.cv:
            self.version += 1
            self.cv.notify_all()

    def wait(self, seen, timeout):
        with self.cv:
            self.cv.wait_for(lambda: self.closed or self.version != seen, timeout)
            return None if self.closed else self.version

    def stay(self, closed=20, lost=3 * 3600, first=600):
        """창이 닫히면 돌아온다. 새로고침은 금방 다시 이어지고, 절전이나 잠든 탭은 닫았다는 말이 없어 오래 기다린다.
        벽시계가 아니라 깨어 있던 시간만 센다."""
        ever = False
        while True:
            time.sleep(1)
            with self.cv:
                if self.next:
                    self.closed = True
                    self.cv.notify_all()
                    return
                if self.streams:
                    ever, self.ticks = True, 0
                    continue
                self.ticks += 1
                if self.quit or self.ticks >= (closed if self.left else lost if ever else first):
                    self.closed = True
                    self.cv.notify_all()
                    return

    # ---- 감시
    def snapshot(self, root):
        d = {f['path']: (f['size'], f['mtime']) for f in files.scan(root)}
        try:
            with os.scandir(os.path.join(root, NOTES)) as it:
                for e in it:
                    if files.is_note(e.name):
                        st, p = e.stat(follow_symlinks=False), NOTES + '/' + e.name
                        v = (st.st_size, st.st_mtime_ns)
                        d[p] = None if self.own.get(p) == v else v   # 내가 쓴 것은 바뀜으로 치지 않는다
        except OSError:
            pass
        return d

    def watch(self, every=2.0, news=300):
        """폴더가 바뀌고 잠잠해지면 알린다. 가끔 서버의 새 의견도 확인한다."""
        root = told = last = commit = None
        ask, quiet = 0, False
        while not self.closed:
            begin = time.monotonic()
            r = self.root() if self.live() else None
            if r:
                try:
                    now = self.snapshot(r)
                except OSError:
                    now = last
                if r != root:
                    root, told, commit, ask, quiet = r, now, None, 0, False
                elif now != told and now == last:
                    if diff(told, now):
                        self.changed()
                    told = now
                last = now
                if begin >= ask and not quiet and git.in_repo(r):
                    ask = begin + news
                    try:
                        u = self.git().look()
                        if u != commit:
                            self.changed()
                        commit = u
                    except DeskError:
                        quiet = True   # 로그인이 안 되는 서버를 계속 두드리지 않는다. 받기를 누르면 다시 알려 준다
            time.sleep(max(every, min((time.monotonic() - begin) * 3, 60)))   # 폴더가 크거나 느리면 덜 자주 본다


def diff(a, b):
    """내가 쓴 의견 파일(None)만 다르면 바뀐 것이 아니다."""
    return any(b.get(k, 0) is not None and a.get(k, 0) != b.get(k, 0) for k in {*(a or {}), *b})
