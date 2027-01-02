"""127.0.0.1 에만 여는 작은 서버. 다른 웹사이트나 프로그램이 대본에 손대지 못하게 모든 요청을 검사한다."""
import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import socket
import socketserver
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

from . import files
from .files import DeskError

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 47615   # 화면의 저장소가 주소마다 따로라 바꾸면 전에 저장한 내용이 보이지 않는다
MAX_BODY = files.MAX_NOTE * 2 + (1 << 20)
TYPES = {'.webp': 'image/webp', '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png'}
NOPE = '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>대본 리더</title><p style="font:16px sans-serif;margin:40px">이 창을 닫고 대본 리더를 다시 실행하세요.</p>'


def web_dir():
    p = os.path.join(HERE, 'web')   # 나눠 주는 zip 안의 자리. 저장소에서는 script-reader/
    return p if os.path.isdir(p) else os.path.dirname(os.path.dirname(HERE))


def build(web=None):
    """화면 파일이 같은 버전인지 가리는 짧은 값."""
    with open(os.path.join(web or web_dir(), 'index.html'), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:16]


def sign(token, what):
    return hmac.new(token.encode(), what.encode(), hashlib.sha256).hexdigest()


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != 'nt'   # 윈도우에서는 켜면 두 프로그램이 같은 포트를 쓸 수 있다

    def __init__(self, desk, port=PORT, web=None):
        self.desk, self.web, self.token = desk, web or web_dir(), secrets.token_urlsafe(32)
        self.keys, self.lock = {}, threading.Lock()
        super().__init__(('127.0.0.1', port), Handler)
        self.port = self.server_address[1]
        self.build = build(self.web)   # 켤 때의 화면. 켜 둔 채 파일을 덮어쓰면 달라진다
        self.origin = 'http://127.0.0.1:%d' % self.port

    def server_bind(self):
        if os.name == 'nt':
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        socketserver.TCPServer.server_bind(self)   # HTTPServer 것은 PC 이름을 찾느라 몇 초 걸릴 때가 있다
        self.server_name, self.server_port = '127.0.0.1', self.server_address[1]

    def handle_error(self, request, address):
        pass   # 창을 닫아 끊긴 연결

    def new_url(self):
        """한 번만 쓸 수 있는 주소. 열면 쿠키로 바꾸고 주소에서는 지운다."""
        k = secrets.token_urlsafe(24)
        with self.lock:
            self.keys = {a: t for a, t in self.keys.items() if t > time.time()}
            self.keys[k] = time.time() + 120
        return '%s/?k=%s' % (self.origin, k)

    def use_key(self, k):
        with self.lock:
            return self.keys.pop(k, 0) > time.time()

    def page(self):
        """index.html 에 desk.js 를 끼운다. 글꼴은 인터넷이 막혀 있어도 화면이 멈추지 않게 나중에 입힌다."""
        with open(os.path.join(self.web, 'index.html'), encoding='utf-8') as f:
            h = f.read()
        codes = re.findall(r'<script>(.*?)</script>', h, re.S)
        h = re.sub(r'(<link\b[^>]*fonts\.googleapis\.com/css[^>]*?)>', r'\1 media="print" data-font>', h)
        # 브라우저의 번역과 맞춤법 검사는 글을 밖으로 보낼 수 있어 끈다
        h = h.replace('<html ', '<html translate="no" spellcheck="false" ', 1)
        h = h.replace('</head>', '<meta name="google" content="notranslate"><link rel="icon" href="/icon.png"><meta name="desk-token" content="%s"><script src="/desk.js"></script></head>' % self.token, 1)
        allow = ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(c.encode()).digest()).decode() for c in codes)
        csp = ("default-src 'none'; script-src 'self' %s; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; "
               "img-src 'self' blob: data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" % allow)
        return h.encode(), csp


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    server_version, sys_version = 'script-reader', ''
    timeout = 120

    def log_message(self, *a):
        pass

    def reply(self, code, body=b'', kind='application/json', **head):
        self.send_response(code)
        for k, v in {'Content-Type': kind, 'Content-Length': str(len(body)), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
                     'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin',
                     'Cross-Origin-Opener-Policy': 'same-origin', **{k.replace('_', '-'): v for k, v in head.items()}}.items():
            self.send_header(k, v)
        if code >= 400:
            self.close_connection = True   # 읽지 않은 본문이 남아 있을 수 있다
            self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(body)

    def json(self, v, code=200):
        self.reply(code, json.dumps(v, ensure_ascii=False).encode('utf-8', 'replace'))

    def deny(self):
        self.reply(403, NOPE.encode(), TYPES['.html'])

    def host_ok(self):
        return self.headers.get_all('Host') == ['127.0.0.1:%d' % self.server.port]   # DNS rebinding 차단

    def same(self, a, b):
        return hmac.compare_digest((a or '').encode(), b.encode())

    def cookie_ok(self):
        want = 'sr%d=' % self.server.port
        return any(c.strip().startswith(want) and self.same(c.strip()[len(want):], sign(self.server.token, 'cookie')) for c in (self.headers.get('Cookie') or '').split(';'))

    def do_GET(self):
        s, u = self.server, urlsplit(self.path)
        if not self.host_ok():
            return self.deny()
        if u.path == '/' and u.query:
            if not s.use_key(parse_qs(u.query).get('k', [''])[0]):
                return self.deny()
            return self.reply(303, Location='/', Set_Cookie='sr%d=%s; HttpOnly; SameSite=Strict; Path=/' % (s.port, sign(s.token, 'cookie')))
        if not self.cookie_ok() or self.headers.get('Sec-Fetch-Site', 'none') not in ('none', 'same-origin'):
            return self.deny()
        if u.path == '/':
            body, csp = s.page()
            return self.reply(200, body, TYPES['.html'], Content_Security_Policy=csp)
        rel = unquote(u.path[1:])
        try:
            if rel in ('desk.js', 'icon.png'):
                path = os.path.join(HERE, rel)
            elif rel.startswith('img/'):
                path = files.inside(s.web, rel)
            else:
                raise DeskError('')
            with open(path, 'rb') as f:
                body = f.read()
        except (DeskError, OSError):
            return self.reply(404)
        ext = os.path.splitext(path)[1]
        self.reply(200, body, TYPES.get(ext) or mimetypes.guess_type(path)[0] or 'application/octet-stream', **({'Cache_Control': 'max-age=3600'} if rel.startswith('img/') else {}))

    def do_POST(self):
        s, h, name = self.server, self.headers, self.path[5:]
        if not self.host_ok():
            return self.deny()
        if self.path == '/open':   # 두 번째로 실행된 대본 리더가 보낸다. 열쇠를 아는지 서로 확인한다
            n = h.get('X-Nonce') or ''
            if 'Origin' in h or not 16 <= len(n) <= 100 or not self.same(h.get('X-Sign'), sign(s.token, 'open' + n)):
                return self.deny()
            if h.get('X-Build') not in (None, s.build) and not s.desk.live():
                s.desk.quit = True   # 창이 닫힌 이전 버전은 새 버전에 자리를 내준다
            return self.json({'sign': sign(s.token, 'ok' + n), 'url': s.new_url(), 'live': s.desk.live(), 'build': s.build})
        if (h.get('Origin') != s.origin or h.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or not self.same(h.get('X-Desk'), s.token)
                or h.get('Content-Type') != 'application/json' or not self.path.startswith('/api/')):
            return self.deny()
        try:
            size = int(h.get('Content-Length') or -1)
            if not 0 <= size <= MAX_BODY:
                return self.json({'error': '내용이 너무 큽니다'}, 413)
            a = json.loads(self.rfile.read(size))
            if name == 'events':
                return self.events(str(a.get('w')))
            f = s.desk.api.get(name)
            if not f:
                return self.json({'error': '없는 기능입니다'}, 404)
            r = f(a)
        except DeskError as e:
            return self.json({'error': str(e)}, 400)
        except (KeyError, TypeError, ValueError, AttributeError, RecursionError):
            return self.json({'error': '잘못된 요청입니다'}, 400)
        except OSError:
            return self.json({'error': '폴더나 파일을 열지 못했습니다. 네트워크 드라이브라면 연결을 확인하세요'}, 500)
        self.reply(200, r, 'application/octet-stream') if isinstance(r, bytes) else self.json(r)

    def events(self, w):
        """창 하나가 열려 있는 동안 이어지는 응답."""
        self.close_connection = True
        self.send_response(200)
        for k, v in (('Content-Type', 'text/plain'), ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'), ('Connection', 'close')):
            self.send_header(k, v)
        self.end_headers()
        d = self.server.desk
        key = object()
        seen = d.join(key, w)
        try:
            while True:
                now = d.wait(seen, 10)
                if now is None:
                    return
                self.wfile.write(b'change\n' if now != seen else b'.\n')
                seen = now
        except OSError:
            pass
        finally:
            d.leave(key)
