"""엑셀에서 그 시트의 그 행을 연다. 파일 내용은 바꾸지 않는다."""
import os
import subprocess

from .files import DeskError, script_path
from .run import QUIET, WIN, run

# 값은 환경변수로만 넘긴다. 스크립트 글자는 늘 같고, 큰따옴표가 없어 인자 하나로 그대로 전달된다.
# 매크로는 사용자의 엑셀 보안 설정을 따른다(AutomationSecurity=2).
SCRIPT = r"""
$ErrorActionPreference = 'Stop'
$path = $env:SR_PATH; $sheet = $env:SR_SHEET; $row = [int]$env:SR_ROW
try { $xl = [Runtime.InteropServices.Marshal]::GetActiveObject('Excel.Application') }
catch { $xl = New-Object -ComObject Excel.Application }
$xl.Visible = $true; $xl.UserControl = $true
$wb = $null
foreach ($b in $xl.Workbooks) { if ($b.FullName -eq $path) { $wb = $b } }
if (-not $wb) {
  $old = $xl.AutomationSecurity; $xl.AutomationSecurity = 2
  try { $wb = $xl.Workbooks.Open($path, 0) } finally { $xl.AutomationSecurity = $old }
}
$wb.Activate()
$ws = $null
if ($path -like '*.csv') { $ws = $wb.Worksheets.Item(1) }
else { foreach ($s in $wb.Worksheets) { if ($s.Name -ceq $sheet) { $ws = $s } } }
if (-not $ws) { 'nosheet'; exit }
$ws.Activate()
[void]$ws.Rows.Item($row).Select()
$xl.ActiveWindow.ScrollRow = [Math]::Max(1, $row - 5)
if ($xl.WindowState -eq -4140) { $xl.WindowState = -4143 }
'ok'
try {
  Add-Type -AssemblyName Microsoft.VisualBasic
  $p = Get-Process excel | Where-Object { $_.MainWindowHandle -eq $xl.Hwnd }
  [Microsoft.VisualBasic.Interaction]::AppActivate($p.Id)
} catch {}
"""


def command():
    ps = os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    return [ps, '-NoProfile', '-NonInteractive', '-Command', SCRIPT]


def just_open(path):
    if WIN:
        os.startfile(path)
    else:
        subprocess.Popen(['xdg-open', path], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **QUIET)


def open_row(root, rel, sheet, row, windows=WIN, cmd=None, opener=just_open):
    path = script_path(root, rel)
    if type(row) is not int or not 1 <= row <= 1048576:
        raise DeskError('행 번호가 올바르지 않습니다')
    if not isinstance(sheet, str) or len(sheet) > 100 or any(ord(c) < 32 for c in sheet):
        raise DeskError('시트 이름이 올바르지 않습니다')
    if windows:
        env = dict(os.environ, SR_PATH=path, SR_SHEET=sheet, SR_ROW=str(row))
        r = run(cmd or command(), env=env, timeout=45)
        if b'ok' in r.out:
            return {'ok': True, 'how': 'excel', 'message': '%d행을 열었습니다' % row}
        if b'nosheet' in r.out:
            return {'ok': True, 'how': 'opened', 'message': "'%s' 시트를 찾지 못해 파일만 열었습니다" % sheet}
        if r.late:
            return {'ok': True, 'how': 'opened', 'message': '엑셀에 확인할 창이 떠 있는지 보세요. %d행입니다' % row}
    try:
        opener(path)
    except OSError:
        return {'ok': False, 'how': 'opened', 'message': '파일을 열지 못했습니다'}
    return {'ok': True, 'how': 'opened', 'message': '파일만 열었습니다. %d행을 찾아가세요' % row}
