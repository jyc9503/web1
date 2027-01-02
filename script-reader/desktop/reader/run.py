"""다른 프로그램을 실행한다. 셸을 거치지 않고, 검은 창을 띄우지 않고, 제한 시간이 지나면 자식까지 끝낸다."""
import os
import signal
import subprocess

WIN = os.name == 'nt'
QUIET = {'creationflags': 0x08000000} if WIN else {'start_new_session': True}   # CREATE_NO_WINDOW


class Result:
    def __init__(self, code, out=b'', err=b'', late=False):
        self.code, self.out, self.late = code, out, late
        self.err = err.decode('utf-8', 'replace')

    @property
    def text(self):
        return self.out.decode('utf-8', 'replace').strip()


def run(args, data=None, timeout=60, env=None, cwd=None):
    try:
        p = subprocess.Popen(args, stdin=subprocess.PIPE if data is not None else subprocess.DEVNULL,
                             stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, cwd=cwd, **QUIET)
    except OSError as e:
        return Result(127, err=str(e).encode())
    try:
        out, err = p.communicate(data, timeout=timeout)
        return Result(p.returncode, out, err)
    except subprocess.TimeoutExpired:
        if WIN:
            taskkill = os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'System32', 'taskkill.exe')
            subprocess.run([taskkill, '/T', '/F', '/PID', str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **QUIET)
        else:
            os.killpg(p.pid, signal.SIGKILL)
        p.kill()
        try:
            p.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            pass
        return Result(124, late=True)
