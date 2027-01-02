import http.client
import json
import os
import threading
import time
import unittest

from test_files import Base, note
from reader import app, browser
from reader.server import Server

PAGE = '<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X"></head><body><script>1</script></body></html>'


class ServerTest(Base):
    def setUp(self):
        super().setUp()
        self.web = os.path.join(self.home, 'web')
        os.mkdir(self.web)
        with open(os.path.join(self.web, 'index.html'), 'w') as f:
            f.write(PAGE)
        self.desk.set_root(self.root)
        self.s = Server(self.desk, 0, self.web)
        threading.Thread(target=self.s.serve_forever, daemon=True).start()
        self.addCleanup(self.s.server_close)
        self.addCleanup(self.s.shutdown)
        self.host = '127.0.0.1:%d' % self.s.port

    def ask(self, method, path, body=None, **head):
        c = http.client.HTTPConnection('127.0.0.1', self.s.port, timeout=5)
        c.putrequest(method, path, skip_host=True)
        h = {'Host': self.host, **{k.replace('_', '-'): v for k, v in head.items()}}
        if body is not None:
            h.setdefault('Content-Length', str(len(body)))
        for k, v in h.items():
            if v is not None:
                c.putheader(k, v)
        c.endheaders(body)
        r = c.getresponse()
        out = r.status, r.read(), dict(r.getheaders())
        c.close()
        return out

    def api(self, name, args=None, **head):
        return self.ask('POST', '/api/' + name, json.dumps(args or {}).encode(), **{'Origin': self.s.origin, 'X_Desk': self.s.token, 'Content_Type': 'application/json', **head})

    def cookie(self):
        return self.ask('GET', self.s.new_url()[len(self.s.origin):])[2]['Set-Cookie'].split(';')[0]

    def test_only_this_pc(self):
        self.assertEqual(self.s.server_address[0], '127.0.0.1')

    def test_key_works_once(self):
        path = self.s.new_url()[len(self.s.origin):]
        code, body, h = self.ask('GET', path)
        self.assertEqual((code, h['Location']), (303, '/'))
        self.assertRegex(h['Set-Cookie'], 'HttpOnly; SameSite=Strict')
        self.assertNotIn(self.s.token, h['Set-Cookie'])
        self.assertEqual(self.ask('GET', path)[0], 403)
        self.assertEqual(self.ask('GET', '/?k=')[0], 403)
        self.assertEqual(self.ask('GET', '/')[0], 403)
        code, body, h = self.ask('GET', '/', Cookie=h['Set-Cookie'].split(';')[0])
        self.assertEqual(code, 200)
        self.assertIn(self.s.token.encode(), body)
        self.assertIn(b'media="print" data-font', body)
        self.assertNotIn('Access-Control-Allow-Origin', h)
        self.assertRegex(h['Content-Security-Policy'], "default-src 'none'.*sha256-")

    def test_pages_from_elsewhere(self):
        ck = self.cookie()
        for h in [{'Host': 'evil.example'}, {'Host': 'localhost:%d' % self.s.port}, {'Host': None}, {'Sec_Fetch_Site': 'cross-site'}, {'Cookie': 'sr%d=x' % self.s.port}]:
            self.assertEqual(self.ask('GET', '/', **{'Cookie': ck, **h})[0], 403, h)

    def test_api_guards(self):
        self.assertEqual(self.api('root')[:2], (200, json.dumps(self.root, ensure_ascii=False).encode()))
        for h in [{'Host': 'evil.example:%d' % self.s.port}, {'Origin': 'https://evil.example'}, {'Origin': 'null'}, {'Origin': None}, {'X_Desk': None}, {'X_Desk': 'x'}, {'X_Desk': '한'.encode()},
                  {'Content_Type': 'text/plain'}, {'Sec_Fetch_Site': 'cross-site'}, {'Sec_Fetch_Site': 'same-site'}]:
            self.assertEqual(self.api('root', **h)[0], 403, h)
        self.assertEqual(self.ask('OPTIONS', '/api/root', Origin='https://evil.example')[0], 501)
        self.assertEqual(self.ask('GET', '/api/root', X_Desk=self.s.token, Cookie=self.cookie())[0], 404)
        self.assertEqual(self.api('root', Content_Length='99999999999')[0], 413)
        self.assertEqual(self.api('root', Content_Length='-5')[0], 413)
        self.assertEqual(self.ask('POST', '/open', b'', X_Nonce='n' * 20, X_Sign='x')[0], 403)

    def test_api(self):
        self.put('1부/가.xlsx', b'\0data')
        self.assertEqual(json.loads(self.api('list')[1])[0]['path'], '1부/가.xlsx')
        self.assertEqual(self.api('read', {'path': '1부/가.xlsx'})[1], b'\0data')
        self.assertEqual(self.api('writeMine', {'name': '민지', 'text': note('민지')})[1], b'true')
        for n, a in [('read', {'path': '../home/settings.json'}), ('read', {}), ('read', []), ('writeMine', {'name': '민지', 'text': '{}'}), ('setRoot', {'path': '없음'}), ('setRoot', {'path': 3})]:
            code, body, _ = self.api(n, a)
            self.assertEqual(code, 400, n)
            self.assertIn('error', json.loads(body))
        self.assertEqual(self.api('save')[0], 404)

    def test_static(self):
        ck = self.cookie()
        self.assertEqual(self.ask('GET', '/desk.js', Cookie=ck)[0], 200)
        self.assertEqual(self.ask('GET', '/desk.js')[0], 403)
        for p in ['/img/../index.html', '/img/%2e%2e/index.html', '/img/..%5c..%5cx', '/index.html', '/server.py', '/img/none.webp']:
            self.assertEqual(self.ask('GET', p, Cookie=ck)[0], 404, p)


class AppTest(Base):
    def start(self, port, **k):
        urls, notes = [], []
        t = threading.Thread(target=app.main, args=(notes.append, self.home, port, lambda u, *a: urls.append(u)), kwargs=k, daemon=True)
        t.start()
        end = time.time() + 15
        while not urls and not notes and time.time() < end:
            time.sleep(.05)
        return t, urls, notes

    def port(self):
        import socket
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            return s.getsockname()[1]

    def test_second_start(self):
        port = self.port()
        t, a, _ = self.start(port, first=6)
        t2, b, notes = self.start(port)
        t2.join(10)
        self.assertFalse(t2.is_alive() or notes)
        self.assertEqual(a[0].split('?')[0], b[0].split('?')[0])
        self.assertNotEqual(a, b)
        t.join(20)                                  # 아무도 열지 않으면 꺼진다
        self.assertFalse(t.is_alive())
        self.assertFalse(os.path.exists(os.path.join(self.home, 'run.json')))

    def test_other_version(self):
        from unittest import mock
        port = self.port()
        with mock.patch('reader.server.build', return_value='old'):
            t, a, _ = self.start(port)
        with mock.patch('reader.desk.Desk.live', return_value=True):   # 창이 열려 있으면 알리기만 한다
            t2, b, notes = self.start(port)
            t2.join(10)
            self.assertEqual((b, notes), ([], [app.OTHER]))
        t3, c, notes = self.start(port, first=2)                       # 창이 닫혀 있으면 자리를 넘겨받는다
        t.join(5)
        self.assertFalse(t.is_alive())
        self.assertEqual((len(c), notes), (1, []))
        t3.join(20)

    def test_port_taken(self):
        import socket
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            s.listen()
            _, urls, notes = self.start(s.getsockname()[1])
        self.assertIn('다른 프로그램이', ''.join(notes) or 'late')

    def test_window_command(self):
        c = browser.command('edge.exe', 'http://127.0.0.1:1/?k=a', 'home')
        self.assertIn('--app=http://127.0.0.1:1/?k=a', c)
        self.assertNotRegex(' '.join(c), 'no-sandbox|disable-web-security|remote-debugging')


if __name__ == '__main__':
    unittest.main()
