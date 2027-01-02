"""git 으로 의견을 나눈다.

작업 폴더를 망치지 않는 것이 가장 중요하다. stash, rebase, reset, checkout, 강제 푸시, 브랜치 전환은 쓰지 않는다.
- 받기: fetch 한 뒤 --ff-only 로만. 수정했거나 열려 있는 파일이 걸리면 아무것도 바꾸지 않는다.
- 올리기: 받아 온 upstream 위에 임시 index 로 커밋을 만들어 그것만 올린다. 작업 폴더, index, 로컬 커밋은 그대로다.
- 아직 올리지 않은 내 의견은 작업 폴더가 아니라 앱 폴더(hold)에 둔다.
  작업 폴더에 두면 나중에 같은 파일을 받을 때 git 이 '추적하지 않는 파일이 있다'며 받기를 막는다.
"""
import glob
import json
import os
import re
import shutil
import tempfile
import threading

from . import files
from .files import DeskError, NOTES
from .run import WIN, run

OFF = ['core.quotepath=false', 'core.fsmonitor=false', 'core.splitIndex=false', 'index.sparse=false', 'gc.auto=0', 'maintenance.auto=false',
       'merge.autoStash=false', 'submodule.recurse=false']
BUSY = ('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'BISECT_LOG')


def find_git():
    """PATH 의 git, 없으면 자주 쓰는 프로그램에 들어 있는 git."""
    for d in os.environ.get('PATH', '').split(os.pathsep):   # shutil.which 는 윈도우에서 현재 폴더를 먼저 본다
        p = os.path.join(d, 'git.exe' if WIN else 'git')
        if os.path.isabs(d) and os.path.isfile(p) and os.access(p, os.X_OK):
            return p
    L = os.environ.get('LOCALAPPDATA', '')
    for pat in [os.path.join(os.environ.get(k) or '-', r'Git\cmd\git.exe') for k in ('ProgramFiles', 'ProgramW6432', 'ProgramFiles(x86)')] + [
            os.path.join(L or '-', p) for p in (r'Programs\Git\cmd\git.exe', r'Atlassian\SourceTree\git_local\cmd\git.exe',
                                                r'Atlassian\SourceTree\git_local\bin\git.exe', r'Fork\gitInstance\*\cmd\git.exe',
                                                r'GitHubDesktop\app-*\resources\app\git\cmd\git.exe')]:
        hit = sorted(glob.glob(pat))
        if hit:
            return hit[-1]
    return None


def in_repo(root):
    p = os.path.abspath(root)
    while True:
        if os.path.exists(os.path.join(p, '.git')):
            return True
        up = os.path.dirname(p)
        if up == p:
            return False
        p = up


def explain(r):
    """git 오류를 쉬운 말로."""
    e = r.err.lower()
    has = lambda *w: any(x in e for x in w)
    if r.late:
        return '응답이 없어 멈췄습니다. 네트워크나 사내망(VPN)을 확인하세요'
    if has('dubious ownership'):
        return '이 폴더의 주인이 다른 계정입니다. 평소 쓰는 git 프로그램에서 이 폴더를 먼저 여세요'
    if has('host key verification'):
        return '처음 접속하는 서버입니다. 평소 쓰는 git 프로그램에서 한 번 받은 뒤 다시 하세요'
    if has('authentication failed', 'could not read username', 'could not read password', 'terminal prompts disabled', 'permission denied (', 'logon failed', 'cannot prompt', 'returned error: 401', 'returned error: 403', 'access denied'):
        return 'git 로그인이 필요하거나 권한이 없습니다. 평소 쓰는 git 프로그램에서 한 번 받은 뒤 다시 하세요'
    if has('could not resolve host', 'unable to access', 'connection', 'timed out', 'could not read from remote', 'does not appear to be a git repository', 'early eof'):
        return 'git 서버에 연결하지 못했습니다. 네트워크나 사내망(VPN)을 확인하세요'
    if has('.lock'):
        return '다른 git 프로그램이 작업 중입니다. 끝난 뒤 다시 하세요'
    return 'git 작업에 실패했습니다. 평소 쓰는 git 프로그램에서 상태를 확인하세요'


def names(paths, n=3):
    L = [p.rsplit('/', 1)[-1] for p in paths]
    return ', '.join(L[:n]) + (' 외 %d개' % (len(L) - n) if len(L) > n else '')


def is_open(path):
    """엑셀 등이 열어 둔 파일인가. 윈도우에서 열린 파일을 받으면 중간에 실패해 폴더가 반만 바뀐다."""
    if not os.path.isfile(path):
        return False
    if not WIN:
        return os.path.exists(os.path.join(os.path.dirname(path), '~$' + os.path.basename(path)))
    import ctypes
    from ctypes import wintypes as w
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.CreateFileW.argtypes = [w.LPCWSTR, w.DWORD, w.DWORD, w.LPVOID, w.DWORD, w.DWORD, w.HANDLE]
    k.CreateFileW.restype = w.HANDLE
    k.CloseHandle.argtypes = [w.HANDLE]
    h = k.CreateFileW(path, 0x80000000, 0, None, 3, 0, None)   # 읽기만, 공유 없이 열어 본다
    if h == w.HANDLE(-1).value:
        return ctypes.get_last_error() in (32, 33)
    k.CloseHandle(h)
    return False


def loses(mine, theirs):
    """내 파일로 덮으면 서버의 내 의견이 사라지거나 옛것으로 돌아가는가."""
    try:
        a, b = json.loads(files.decode(mine)), json.loads(files.decode(theirs))
        recs = lambda d, k, key, t: {x[key]: x.get(t) or 0 for x in d.get(k) or []}
        gone = {x['id'] for x in a.get('gone') or []}
        dead = {x['id'] for x in b.get('gone') or []}
        for k in ('opinions', 'replies'):
            m = recs(a, k, 'id', 'upd')
            if any(i not in gone and m.get(i, -1) < u for i, u in recs(b, k, 'id', 'upd').items()) or dead & set(m):   # 지운 것은 나중에 고쳤더라도 지운 것이다
                return True
        m = recs(a, 'states', 'on', 'at')
        return any(m.get(i, -1) < t for i, t in recs(b, 'states', 'on', 'at').items())
    except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
        return False   # 서버 파일이 망가져 있으면 지킬 내용이 없다. 이전 내용은 git 기록에 남는다


class Git:
    def __init__(self, root, hold, exe=None):
        self.root, self.hold, self.exe = root, hold, exe or find_git()
        self.lock, self.net = threading.RLock(), threading.Lock()

    # ---- 실행
    def git(self, *args, data=None, timeout=60, index=None, cwd=None):
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_') or k in ('GIT_SSH', 'GIT_SSH_COMMAND', 'GIT_EXEC_PATH') or k.startswith('GIT_CONFIG')}
        # 로그인 창을 띄우지 않는다. 없는 프로그램을 적어 두면 묻지 않고 바로 실패한다
        env.update(GIT_TERMINAL_PROMPT='0', GIT_ASKPASS='script-reader-no-prompt', GCM_INTERACTIVE='never', GIT_OPTIONAL_LOCKS='0', LC_ALL='C', LANGUAGE='C')
        if args[0] in ('fetch', 'push', 'lfs') and not env.get('GIT_SSH') and not env.get('GIT_SSH_COMMAND') and not self.conf('core.sshCommand'):
            env['GIT_SSH_COMMAND'] = 'ssh -oBatchMode=yes'
        if index:
            env['GIT_INDEX_FILE'] = index
        opt = [x for c in OFF for x in ('-c', c)]
        return run([self.exe, *opt, *args], data, timeout, env, cwd or self.root)

    def must(self, *args, **k):
        r = self.git(*args, **k)
        if r.code:
            raise DeskError(explain(r))
        return r

    def conf(self, key):
        return self.git('config', '--get', key).text

    # ---- 상태
    def where(self):
        """저장소와 브랜치를 확인한다. 쓸 수 없으면 이유를 담아 DeskError."""
        if not in_repo(self.root):
            raise DeskError('git 폴더가 아닙니다. 의견은 이 폴더의 %s에 바로 저장됩니다' % NOTES)
        if not self.exe:
            raise DeskError('git을 찾지 못했습니다. git을 설치한 뒤 앱을 다시 여세요')
        self.top = self.must('rev-parse', '--show-toplevel').out.decode('utf-8', 'replace').rstrip('\r\n')
        self.prefix = self.git('rev-parse', '--show-prefix').out.decode('utf-8', 'replace').rstrip('\r\n')
        self.branch = self.git('symbolic-ref', '--short', '-q', 'HEAD').text
        if not self.branch:
            raise DeskError('지금 브랜치가 선택되어 있지 않습니다. git 프로그램에서 시나리오 브랜치를 고르세요')
        self.remote, self.ref = self.conf('branch.%s.remote' % self.branch), self.conf('branch.%s.merge' % self.branch)
        if not self.remote or self.remote == '.' or not self.ref.startswith('refs/heads/'):
            raise DeskError("'%s' 브랜치가 서버와 연결되어 있지 않습니다. git 프로그램에서 서버 브랜치와 연결하세요" % self.branch)

    def up(self):
        """마지막으로 받아 온 서버 브랜치의 커밋. 없으면 ''."""
        return self.git('rev-parse', '--verify', '-q', '@{u}^{commit}').text

    def fetch(self, timeout=60):
        with self.net:
            r = self.git('fetch', '--quiet', '--no-tags', '--no-recurse-submodules', self.remote, self.ref, timeout=timeout)
        if r.code:
            if "couldn't find remote ref" in r.err:
                raise DeskError("서버에 '%s' 브랜치가 없습니다" % self.ref[11:])
            raise DeskError(explain(r))
        u = self.up()
        if not u:
            raise DeskError('서버 브랜치를 찾지 못했습니다. 평소 쓰는 git 프로그램에서 한 번 받으세요')
        return u

    def look(self):
        """화면과 상관없이 가끔 부르는 새 소식 확인. 바뀐 커밋 이름을 돌려준다."""
        with self.lock:
            self.where()
        return self.fetch(30)   # 느릴 수 있어 화면의 다른 요청을 막지 않는다

    def notes_at(self, commit):
        """그 커밋의 의견 파일 {파일 이름: 내용}."""
        r = self.git('ls-tree', '-z', '-l', commit, '--', self.prefix + NOTES + '/', cwd=self.top)
        ids = {}
        for line in r.out.decode('utf-8', 'replace').split('\0'):
            m = re.match(r'100\d+ blob (\w+) +(\d+)\t(.*)', line, re.S)
            n = m and m[3].rsplit('/', 1)[-1]
            if n and files.is_note(n) and int(m[2]) <= files.MAX_NOTE and len(ids) < files.MAX_PEOPLE:
                ids[n] = m[1]
        out, b, i = {}, self.git('cat-file', '--batch', data='\n'.join(ids.values()).encode() + b'\n').out if ids else b'', 0
        for n in ids:
            head, _, _ = b[i:i + 200].partition(b'\n')
            if not re.match(rb'\w+ blob \d+$', head):
                break
            i += len(head) + 1
            size = int(head.split()[2])
            out[n] = b[i:i + size]
            i += size + 1
        return out

    def people(self):
        """서버에 올라온 의견(마지막으로 확인한 때)과 아직 올리지 않은 내 의견."""
        with self.lock:
            out = []
            try:
                self.where()
                u = self.up()
                out = [{'file': n, 'text': files.decode(t)} for n, t in self.notes_at(u).items()] if u else []
            except DeskError:
                pass
            return out + files.read_notes(self.hold)

    def held(self, name):
        try:
            with open(os.path.join(self.hold, files.note_name(name)), 'rb') as f:
                return f.read()
        except OSError:
            return None

    def status(self, me):
        with self.lock:
            s = {'ok': False, 'branch': '', 'remote': '', 'behind': 0, 'mine': False, 'message': ''}
            try:
                self.where()
                s.update(ok=True, branch=self.branch, remote='%s/%s' % (self.remote, self.ref[11:]))
                u, mine, file = self.up(), self.held(me) if me else None, files.note_name(me) if me else ''
                if u:
                    here = self.prefix or '.'
                    # 내가 올린 의견은 이미 보고 있으므로 받을 것으로 세지 않는다
                    skip = [':(top,exclude,literal)' + self.prefix + NOTES + '/' + file] if file else []
                    s['behind'] = int(self.git('rev-list', '--count', 'HEAD..' + u, '--', here, *skip, cwd=self.top).text or 0)
                if mine:
                    sent = self.notes_at(u).get(file) if u else None
                    s['mine'] = norm(mine) != norm(sent) if sent is not None else not empty(mine)
            except DeskError as e:
                s['message'] = str(e)
            return s

    # ---- 받기
    def pull(self):
        with self.lock:
            try:
                return {'ok': True, 'message': self._pull()}
            except DeskError as e:
                return {'ok': False, 'message': str(e)}

    def _pull(self):
        self.where()
        if any(os.path.exists(os.path.join(self.root, self.git('rev-parse', '--git-path', b).text)) for b in BUSY):
            raise DeskError('끝나지 않은 git 작업이 있습니다. 평소 쓰는 git 프로그램에서 먼저 마치세요')
        u = self.fetch()
        ahead, behind = (self.must('rev-list', '--left-right', '--count', 'HEAD...' + u).text.split() + ['0'])[:2]
        if behind == '0':
            return '이미 최신입니다'
        if ahead != '0':
            raise DeskError('내 PC에 커밋만 하고 올리지 않은 것이 있어 대본은 받지 않았습니다. 평소 쓰는 git 프로그램에서 받으세요. 팀 의견은 볼 수 있습니다')
        split = lambda r: {p for p in r.out.decode('utf-8', 'replace').split('\0') if p}
        new = split(self.must('diff', '--name-only', '--no-renames', '-z', 'HEAD', u, cwd=self.top))
        edited = split(self.must('diff', '--name-only', '--no-renames', '-z', 'HEAD', cwd=self.top))
        added = split(self.must('diff', '--name-only', '--no-renames', '--diff-filter=A', '-z', 'HEAD', u, cwd=self.top))
        extra = {p for p in added if os.path.lexists(os.path.join(self.top, p))}
        clash = sorted(new & (edited | extra))
        if clash:
            raise DeskError('내가 고치고 있는 파일이 서버에서도 바뀌어 받지 않았습니다: %s. 평소 쓰는 git 프로그램에서 받으세요' % names(clash))
        opened = sorted(p for p in new if is_open(os.path.join(self.top, p)))
        if opened:
            raise DeskError('열려 있는 파일이 있어 받지 않았습니다: %s. 저장하고 닫은 뒤 다시 누르세요' % names(opened))
        # LFS 파일은 먼저 내려받아 둔다. 합치는 중에 내려받다 끊기면 폴더가 반만 바뀐다
        if self.git('grep', '-q', 'filter=lfs', u, '--', ':(glob)**/.gitattributes', cwd=self.top).code == 0 and self.git('lfs', 'version').code == 0:
            self.must('lfs', 'fetch', self.remote, u, timeout=900)
        r = self.git('merge', '--ff-only', '--quiet', '--no-stat', u, timeout=1800, cwd=self.top)
        if r.code:
            if self.git('rev-parse', 'HEAD').text != u and ('would be overwritten' in r.err or 'not possible to fast-forward' in r.err.lower()):
                raise DeskError('내가 고친 내용과 겹쳐 받지 않았습니다. 평소 쓰는 git 프로그램에서 받으세요')
            raise DeskError(explain(r))
        n = sum(files.is_script(p.rsplit('/', 1)[-1]) for p in new if p.startswith(self.prefix))
        return '대본 %d개를 새로 받았습니다' % n if n else '새로 받았습니다'

    # ---- 올리기
    def push(self, me):
        with self.lock:
            try:
                return {'ok': True, 'message': self._push(me)}
            except NeedMerge as e:
                return {'ok': False, 'merge': True, 'message': str(e)}
            except DeskError as e:
                return {'ok': False, 'message': str(e)}

    def _push(self, me):
        mine = self.held(me) if me else None
        if not mine:
            raise DeskError('올릴 의견이 없습니다')
        self.where()
        if not self.conf('user.name') or not self.conf('user.email'):
            raise DeskError('git에 이름과 이메일이 없습니다. 평소 쓰는 git 프로그램의 설정에서 먼저 넣으세요')
        file = files.note_name(me)
        path = self.prefix + NOTES + '/' + file
        self.check_hooks(path, mine)
        for _ in range(5):
            u = self.fetch()
            there = self.notes_at(u)
            files.check_twin(file, there)
            blob = self.must('hash-object', '-w', '--stdin', '--path=' + path, data=mine, cwd=self.top).text
            old = self.git('ls-tree', '-z', u, '--', path, cwd=self.top).text
            if blob in old:
                return '이미 올라가 있습니다'
            if file in there and loses(mine, there[file]):
                raise NeedMerge('다른 기기에서 올린 내 의견이 있습니다. 합친 뒤 다시 올리세요')
            r = self.send(u, blob, path, me)
            if not r.code:
                return "'%s' 브랜치에 올렸습니다" % self.ref[11:]
            out = r.out.decode('utf-8', 'replace') + r.err
            if '[remote rejected]' in out and 'lock' not in out and 'failed to update ref' not in out:
                raise DeskError('서버가 받지 않았습니다. 이 브랜치에 올릴 권한이 있는지 확인하세요')
            if not re.search(r'fetch first|non-fast-forward|stale info|lock|failed to update ref', out):
                raise DeskError('올리기 전 검사를 통과하지 못했습니다. 평소 쓰는 git 프로그램에서 확인하세요' if self.hook('pre-push') and 'failed to push' in out and '[' not in out else explain(r))
        raise DeskError('다른 사람이 계속 올리고 있습니다. 잠시 뒤 다시 하세요')

    def send(self, u, blob, path, me):
        """u 바로 위에 내 파일 하나만 바뀐 커밋을 만들어 올린다. 임시 index 라 사용자의 index 는 그대로다."""
        tmp = tempfile.mkdtemp(prefix='script-reader-')
        try:
            ix = os.path.join(tmp, 'index')
            self.must('read-tree', u, index=ix, cwd=self.top, timeout=300)
            self.must('update-index', '--add', '-z', '--index-info', data=('100644 %s\t%s\0' % (blob, path)).encode(), index=ix, cwd=self.top)
            tree = self.must('write-tree', index=ix, cwd=self.top).text
            msg = os.path.join(tmp, 'message')
            with open(msg, 'w', encoding='utf-8', newline='\n') as f:
                f.write('대본 의견: %s\n' % me)
            if self.hook('commit-msg'):
                r = self.git('hook', 'run', 'commit-msg', '--', msg, index=ix, cwd=self.top)
                if r.code:
                    raise DeskError('커밋 메시지 규칙에 걸려 올리지 못했습니다. 담당자에게 확인하세요')
            sign = ['-S'] if self.conf('commit.gpgSign').lower() in ('true', 'yes', 'on', '1') else []
            c = self.git('commit-tree', *sign, tree, '-p', u, '-F', msg)
            if c.code:
                raise DeskError('커밋을 만들지 못했습니다. git의 이름, 이메일, 서명 설정을 확인하세요')
            return self.git('push', '--porcelain', '--no-follow-tags', '--recurse-submodules=no', self.remote, '%s:%s' % (c.text, self.ref), timeout=180)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def hook(self, name):
        p = os.path.join(self.root, self.git('rev-parse', '--git-path', 'hooks/' + name).text)
        return os.path.isfile(p) and (WIN or os.access(p, os.X_OK))

    def check_hooks(self, path, mine):
        """커밋 전 검사(pre-commit)는 작업 폴더를 바꿀 수 있어 앱이 돌리지 않는다. 건너뛰지도 않고 사람에게 넘긴다."""
        if self.hook('pre-commit'):
            files.write_note(os.path.join(self.root, NOTES), path.rsplit('/', 1)[-1], mine)
            raise DeskError('이 저장소는 커밋 전 검사가 있어 앱에서 올릴 수 없습니다. 평소 쓰는 git 프로그램에서 %s 파일을 커밋하세요' % path)


class NeedMerge(DeskError):
    pass


def norm(b):
    return files.decode(b).replace('\r\n', '\n')


def empty(b):
    try:
        d = json.loads(files.decode(b))
        return not any(d.get(k) for k in ('opinions', 'replies', 'states', 'gone'))
    except (ValueError, AttributeError, RecursionError):
        return True
