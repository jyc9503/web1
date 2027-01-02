"""Edge 나 Chrome 을 주소창 없는 창으로 연다. 없으면 기본 브라우저."""
import os
import shutil
import subprocess
import webbrowser

from .run import WIN

EXE = [(r'Microsoft\Edge\Application\msedge.exe', 'msedge.exe'), (r'Google\Chrome\Application\chrome.exe', 'chrome.exe')]


def find():
    if not WIN:
        return next(filter(None, map(shutil.which, ('microsoft-edge', 'google-chrome', 'chromium'))), None)
    import winreg
    for rel, exe in EXE:
        for k in ('ProgramFiles(x86)', 'ProgramFiles', 'ProgramW6432', 'LOCALAPPDATA'):
            p = os.path.join(os.environ.get(k) or '-', rel)
            if os.path.isfile(p):
                return p
        for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
            try:
                p = winreg.QueryValue(hive, r'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths' + '\\' + exe).strip('"')
                if os.path.isfile(p):
                    return p
            except OSError:
                pass
    return None


def command(exe, url, home):
    # 전용 프로필을 쓴다. 평소 브라우저의 기록을 지워도 대본과 의견이 남고, 확장 프로그램이 대본을 읽지 못한다
    return [exe, '--app=' + url, '--user-data-dir=' + os.path.join(home, 'browser'), '--no-first-run', '--no-default-browser-check', '--disable-background-mode',
            '--disable-sync', '--disable-features=Translate']   # 번역하면 대본이 밖으로 나간다


def show(url, home, desk=None):
    """처음 쓴 브라우저를 계속 쓴다. 브라우저가 바뀌면 저장한 내용이 보이지 않는다."""
    exe = desk.opt.get('browser') if desk else None
    if not exe or not os.path.isfile(exe):
        exe = find()
        if exe and desk:
            desk.save(browser=exe)
    if exe:
        try:
            p = subprocess.Popen(command(exe, url, home), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
            if p.wait(3) == 0:   # 이미 켜져 있던 브라우저에 넘기고 끝난 경우
                return
        except subprocess.TimeoutExpired:
            return
        except OSError:
            pass
    webbrowser.open(url)


def focus():
    """이미 열린 대본 리더 창을 앞으로 가져온다."""
    if not WIN:
        return False
    import ctypes
    from ctypes import wintypes as w
    u, hit = ctypes.WinDLL('user32'), []

    @ctypes.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)
    def each(h, _):
        t, c = ctypes.create_unicode_buffer(200), ctypes.create_unicode_buffer(100)
        u.GetWindowTextW(w.HWND(h), t, 200)
        u.GetClassNameW(w.HWND(h), c, 100)
        if u.IsWindowVisible(w.HWND(h)) and t.value.startswith('대본 리더') and c.value.startswith('Chrome_WidgetWin'):
            hit.append(h)
        return True
    u.EnumWindows(each, 0)
    if not hit:
        return False
    h = w.HWND(hit[0])
    if u.IsIconic(h):
        u.ShowWindow(h, 9)
    return bool(u.SetForegroundWindow(h))
