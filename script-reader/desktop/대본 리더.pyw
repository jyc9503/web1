# 더블클릭하면 대본 리더가 열립니다.
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True


def alert(text):
    try:
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, text, '대본 리더', 0x40)
    except Exception:
        if sys.stderr:
            sys.stderr.write(text + '\n')


if sys.version_info < (3, 9):
    alert('파이썬 3.9 이상이 필요합니다.')
elif not os.path.isdir(os.path.join(HERE, 'reader')):
    alert('압축을 먼저 푼 뒤 실행하세요.')
else:
    from reader import app
    try:
        app.main(alert)
    except Exception as e:
        alert('대본 리더를 열지 못했습니다.\n\n%s: %s' % (type(e).__name__, e))
