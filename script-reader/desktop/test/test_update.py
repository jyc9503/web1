import hashlib
import json
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, D)
from reader import update
from reader.files import DeskError

APP = os.path.dirname(D)
PAGE = '<small>대본 리더 %s</small>'


class UpdateTest(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.t)
        os.makedirs(self.t + '/reader/web')
        self.put('reader/web/index.html', PAGE % '1.2.0')
        self.put('reader/app.py', 'x = 1')
        self.new = {'reader/web/index.html': (PAGE % '1.10.0').encode(), 'reader/app.py': b'x = 2', 'reader/more.py': b'y = 1'}
        self.man = None
        for k, f in (('get', self.get), ('heads', lambda: list(update.REFS))):
            p = mock.patch.object(update, k, f)
            p.start()
            self.addCleanup(p.stop)

    def put(self, n, s):
        with open(os.path.join(self.t, n), 'w', encoding='utf-8') as f:
            f.write(s)

    def text(self, n):
        with open(os.path.join(self.t, n), encoding='utf-8') as f:
            return f.read()

    def get(self, ref, path):
        if ref == 'master':
            raise OSError
        if path.endswith('release.json'):
            return json.dumps(self.man or {'version': '1.10.0', 'files': {n: {'src': n, 'sha256': hashlib.sha256(b).hexdigest()} for n, b in self.new.items()}}).encode()
        return self.new[path]

    def test_apply(self):
        self.assertEqual(update.check(self.t), {'on': True, 'version': '1.10.0'})
        self.assertEqual(update.apply(self.t), '1.10.0')
        self.assertEqual((self.text('reader/app.py'), self.text('reader/more.py')), ('x = 2', 'y = 1'))
        self.assertEqual(update.check(self.t), {'on': True, 'version': None})

    def test_all_or_nothing(self):
        real, n = update.replace, []

        def fail(p, b):
            n.append(p)
            if len(n) == 3:
                raise DeskError('잠김')
            real(p, b)
        with mock.patch.object(update, 'replace', fail), self.assertRaises(DeskError):
            update.apply(self.t)
        self.assertEqual((self.text('reader/app.py'), update.now(self.t)), ('x = 1', '1.2.0'))
        self.assertFalse(os.path.exists(self.t + '/reader/more.py'))

    def test_bad_files(self):
        ok = hashlib.sha256(b'x').hexdigest()
        for files in ({'../x.py': {'src': 'a', 'sha256': ok}}, {'reader/../x.py': {'src': 'a', 'sha256': ok}}, {'reader/app.py': {'src': 'reader/app.py', 'sha256': ok}}, {}):
            self.man = {'version': '9.0', 'files': files}
            with self.assertRaises(DeskError):
                update.apply(self.t)
        self.man, self.new['reader/app.py'] = None, b'x ='
        with self.assertRaises(DeskError):
            update.apply(self.t)
        self.assertEqual(self.text('reader/app.py'), 'x = 1')

    def test_off_in_git(self):
        os.mkdir(self.t + '/.git')
        self.assertEqual(update.check(self.t), {'on': False})
        with self.assertRaises(DeskError):
            update.apply(self.t)

    def test_release_is_fresh(self):
        """고친 뒤 pack.py 를 돌리지 않고 올리면 아무도 업데이트할 수 없다."""
        with open(os.path.join(D, 'release.json'), encoding='utf-8') as f:
            m = json.load(f)
        for n, x in m['files'].items():
            self.assertTrue(update.NAMES.match(n), n)
            with open(os.path.join(APP, x['src']), 'rb') as f:
                self.assertEqual(hashlib.sha256(f.read()).hexdigest(), x['sha256'], n + ': python3 desktop/pack.py 를 다시 돌리세요')


if __name__ == '__main__':
    unittest.main()
