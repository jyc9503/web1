"""대본 폴더 안의 파일만 다룬다. 화면에서 온 경로와 남이 만든 파일 이름은 믿지 않는다."""
import json
import os
import re
import stat
import tempfile
import time
import unicodedata

NOTES = '_의견'
SCRIPTS = ('.xlsx', '.xlsm', '.csv')
MAX_SCRIPT, MAX_NOTE, MAX_FILES, MAX_PEOPLE = 200 << 20, 20 << 20, 20000, 200
BAD = re.compile(r'[<>:"/\\|?*\x00-\x1f\x7f]')
RESERVED = re.compile(r'(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])\s*(\..*)?$', re.I)


class DeskError(Exception):
    """화면에 그대로 보여 줄 수 있는 오류."""


def good_name(s):
    """윈도우에서도 안전한 파일 이름 하나인가."""
    return (isinstance(s, str) and 0 < len(s) <= 255 and not BAD.search(s) and s[-1] not in '. '
            and not RESERVED.match(s) and not any(0xD800 <= ord(c) < 0xE000 for c in s))


def is_link(path):
    st = os.lstat(path)
    return stat.S_ISLNK(st.st_mode) or getattr(st, 'st_reparse_tag', 0) == 0xA0000003   # 윈도우 정션


def is_script(name):
    return name.lower().endswith(SCRIPTS) and not name.startswith('~$')


def inside(root, rel):
    """root 안의 상대 경로(/ 구분)를 절대 경로로 바꾼다. 중간에 링크가 있으면 거절한다."""
    parts = rel.split('/') if isinstance(rel, str) and len(rel) < 2000 else ['']
    if not all(good_name(p) for p in parts):
        raise DeskError('열 수 없는 경로입니다')
    path = root
    for p in parts:
        path = os.path.join(path, p)
        if os.path.lexists(path) and is_link(path):
            raise DeskError('열 수 없는 경로입니다')
    return path


def script_path(root, rel):
    path = inside(root, rel)
    if not is_script(rel.rsplit('/', 1)[-1]):
        raise DeskError('대본 파일이 아닙니다')
    if not os.path.isfile(path):
        raise DeskError('파일이 없습니다. 이름이 바뀌었거나 지워졌습니다')
    return path


def scan(root):
    """대본 목록. 읽지 못하는 폴더는 건너뛴다."""
    out, todo = [], ['']
    while todo and len(out) < MAX_FILES:
        rel = todo.pop()
        try:
            with os.scandir(os.path.join(root, rel)) as it:
                entries = list(it)
        except OSError:
            continue
        for e in entries:
            if e.name.startswith('.') or not good_name(e.name):
                continue
            try:
                if is_script(e.name):
                    if e.is_file(follow_symlinks=False):
                        st = e.stat(follow_symlinks=False)
                        out.append({'path': rel + e.name, 'name': e.name, 'size': st.st_size, 'mtime': int(st.st_mtime * 1000)})
                elif e.is_dir(follow_symlinks=False) and not (rel == '' and e.name == NOTES) and not is_link(e.path):
                    todo.append(rel + e.name + '/')
            except OSError:
                continue
    return sorted(out, key=lambda f: f['path'])


def read_script(root, rel):
    path = script_path(root, rel)
    if os.path.getsize(path) > MAX_SCRIPT:
        raise DeskError('파일이 너무 큽니다')
    try:
        with open(path, 'rb') as f:
            data = f.read(MAX_SCRIPT)
    except PermissionError:
        raise DeskError('다른 프로그램이 파일을 쓰고 있습니다. 닫은 뒤 다시 여세요')
    if data.startswith(b'version https://git-lfs'):
        raise DeskError('아직 내려받지 않은 파일입니다. git 프로그램에서 LFS 파일을 받으세요')
    return data


# ---- 의견 파일
def note_name(name):
    """사람 이름 -> 의견 파일 이름."""
    n = unicodedata.normalize('NFC', name).strip() if isinstance(name, str) else ''
    if not good_name(n + '.json') or not good_name(n) or len(n) > 40 or n[0] in '.~':
        raise DeskError('이름에 쓸 수 없는 글자가 있습니다')
    return n + '.json'


def is_note(name):
    return name.lower().endswith('.json') and name[0] not in '.~' and good_name(name)


def fold(name):
    return unicodedata.normalize('NFC', name).casefold()


def check_twin(file, others):
    """윈도우에서 같은 파일이 되는, 글자만 다른 이름이 이미 있으면 막는다."""
    for o in others:
        if o != file and fold(o) == fold(file):
            raise DeskError("'%s'과 이름이 거의 같은 사람이 있습니다. 내 이름을 바꾸세요" % o[:-5])


def check_mine(name, text):
    """내 이름의 의견 파일 내용만 받는다."""
    file = note_name(name)
    data = text.encode('utf-8', 'replace') if isinstance(text, str) else b''
    if len(data) > MAX_NOTE:
        raise DeskError('의견 파일이 너무 큽니다')
    try:
        d = json.loads(data)
        ok = d['app'] == 'script-reader' and note_name(d['by']) == file
    except (ValueError, KeyError, TypeError, RecursionError):
        ok = False
    if not ok:
        raise DeskError('내 의견 파일이 아닙니다')
    return file, data


def decode(data):
    return data.decode('utf-8-sig', 'replace')


def read_notes(folder):
    out = []
    try:
        if is_link(folder):
            return out
        for n in sorted(os.listdir(folder)):
            p = os.path.join(folder, n)
            if is_note(n) and not is_link(p) and os.path.isfile(p) and os.path.getsize(p) <= MAX_NOTE and len(out) < MAX_PEOPLE:
                with open(p, 'rb') as f:
                    out.append({'file': n, 'text': decode(f.read(MAX_NOTE))})
    except OSError:
        pass
    return out


def write_note(folder, file, data):
    """임시 파일에 다 쓴 뒤 바꿔치기한다. 내용이 같으면 쓰지 않는다."""
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, file)
    if is_link(folder) or (os.path.lexists(path) and (is_link(path) or not os.path.isfile(path))):
        raise DeskError('의견 폴더에 쓸 수 없습니다')
    check_twin(file, os.listdir(folder))
    try:
        with open(path, 'rb') as f:
            if f.read() == data:
                return path
    except OSError:
        pass
    replace(path, data)
    return path


def replace(path, data):
    fd, tmp = tempfile.mkstemp(prefix='.', suffix='.tmp', dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        if os.name != 'nt':
            os.chmod(tmp, 0o644)
        for wait in (.05, .1, .2, .4, .8, None):   # 백신이나 git 프로그램이 잠깐 잡고 있을 수 있다
            try:
                os.replace(tmp, path)
                return
            except PermissionError:
                if wait is None:
                    raise DeskError('의견 파일을 다른 프로그램이 쓰고 있습니다. 잠시 뒤 다시 하세요')
                time.sleep(wait)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
