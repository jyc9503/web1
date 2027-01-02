"""폴더 선택 창. 고른 폴더를 UTF-8 로 출력한다."""
import os
import sys

try:
    if os.name == 'nt':
        import ctypes
        ctypes.windll.shcore.SetProcessDpiAwareness(1)
except (OSError, AttributeError):
    pass
try:
    import tkinter
    from tkinter import filedialog
    w = tkinter.Tk()
except Exception:
    sys.exit(3)
w.withdraw()
w.attributes('-topmost', True)
p = filedialog.askdirectory(parent=w, title='대본 폴더 선택', initialdir=sys.argv[1] or None, mustexist=True)
sys.stdout.buffer.write((p or '').encode())
