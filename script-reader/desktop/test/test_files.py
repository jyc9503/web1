import json
import os
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from reader import excel, files
from reader.desk import Desk
from reader.files import DeskError


def note(by, **k):
    return json.dumps({'app': 'script-reader', 'v': 1, 'by': by, 'opinions': [], 'replies': [], 'states': [], 'gone': [], **k}, ensure_ascii=False)


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.root, self.home = os.path.join(t.name, '대본 폴더'), os.path.join(t.name, 'home')
        os.makedirs(os.path.join(self.root, '1부'))
        os.mkdir(self.home)
        self.desk = Desk(self.home)

    def put(self, rel, data=b'x'):
        p = os.path.join(self.root, *rel.split('/'))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'wb') as f:
            f.write(data)
        return p


class Paths(Base):
    def test_bad_paths(self):
        self.put('a.xlsx')
        outside = os.path.join(os.path.dirname(self.root), 'secret.xlsx')
        open(outside, 'w').close()
        os.symlink(outside, os.path.join(self.root, 'link.xlsx'))
        os.symlink(os.path.dirname(self.root), os.path.join(self.root, 'dir'))
        for p in ['../secret.xlsx', '1부/../../secret.xlsx', outside, '/etc/passwd', 'C:/x.xlsx', 'C:\\x.xlsx', '..\\secret.xlsx', '//srv/x.xlsx', '', '.', '1부//a.xlsx',
                  'link.xlsx', 'dir/secret.xlsx', 'con.xlsx', 'NUL.csv', 'com1 .csv', 'LPT9.xlsx', 'a.xlsx:x.csv', 'a.xlsx.', 'a.xlsx ', 'a\0.xlsx', 'a|b.csv', 'a"b.csv',
                  '~$a.xlsx', 'a.txt', '1부', None, 5, ['a.xlsx'], 'x' * 3000 + '.csv', 'none.xlsx']:
            with self.assertRaises(DeskError, msg=repr(p)):
                files.read_script(self.root, p)
        self.assertEqual(files.read_script(self.root, 'a.xlsx'), b'x')

    def test_scan(self):
        for p in ['a.xlsx', '1부/나.XLSM', '1부/깊은 곳/다.csv', '~$a.xlsx', 'b.txt', 'old.xls', '.git/z.csv', '.svn/z.csv', '_의견/k.csv']:
            self.put(p)
        os.symlink(self.root, os.path.join(self.root, '1부', 'loop'))
        L = files.scan(self.root)
        self.assertEqual([f['path'] for f in L], ['1부/깊은 곳/다.csv', '1부/나.XLSM', 'a.xlsx'])
        self.assertEqual(set(L[0]), {'path', 'name', 'size', 'mtime'})

    def test_many(self):
        for i in range(3000):
            self.put('많음/%d/%d.xlsx' % (i % 50, i))
        self.assertEqual(len(files.scan(self.root)), 3000)

    def test_lfs_pointer(self):
        self.put('a.xlsx', b'version https://git-lfs.github.com/spec/v1\noid sha256:0\n')
        with self.assertRaisesRegex(DeskError, '내려받지'):
            files.read_script(self.root, 'a.xlsx')


class Notes(Base):
    def setUp(self):
        super().setUp()
        self.desk.set_root(self.root)
        self.dir = os.path.join(self.root, '_의견')

    def test_write(self):
        self.assertTrue(self.desk.write('민지', note('민지')))
        self.assertEqual(os.listdir(self.dir), ['민지.json'])
        self.assertEqual(self.desk.people(), [{'file': '민지.json', 'text': note('민지')}])
        before = os.stat(os.path.join(self.dir, '민지.json')).st_mtime_ns
        self.desk.write('민지', note('민지'))
        self.assertEqual(os.stat(os.path.join(self.dir, '민지.json')).st_mtime_ns, before)

    def test_refuse(self):
        self.desk.write('Kim', note('Kim'))
        for name, text in [('민지', note('철수')), ('민지', '{}'), ('민지', 'x'), ('민지', '[]'), ('../a', note('../a')), ('a/b', note('a/b')), ('con', note('con')),
                           ('', note('')), ('.a', note('.a')), ('kim', note('kim')), ('민지', None), (None, note('x')), ('a' * 50, note('a' * 50)), ('민지', '[' * 100000)]:
            with self.assertRaises(DeskError, msg=repr(name)):
                self.desk.write(name, text)
        self.assertEqual(os.listdir(self.dir), ['Kim.json'])

    def test_links(self):
        target = os.path.join(self.home, 'target')
        open(target, 'w').close()
        os.mkdir(self.dir)
        os.symlink(target, os.path.join(self.dir, '민지.json'))
        with self.assertRaises(DeskError):
            self.desk.write('민지', note('민지'))
        self.assertEqual((os.path.getsize(target), self.desk.people()), (0, []))

    def test_strange_files_ignored(self):
        for n in ['a.json.mine', '.b.json', 'c.txt']:
            self.put('_의견/' + n)
        self.put('_의견/깨짐.json', b'\xff\xfe{')
        self.assertEqual([p['file'] for p in self.desk.people()], ['깨짐.json'])

    def test_watch(self):
        d = self.desk
        d.join(1, 'w')
        threading.Thread(target=d.watch, args=(.05,), daemon=True).start()
        self.addCleanup(setattr, d, 'closed', True)
        d.wait(0, .3)
        d.write('민지', note('민지'))
        self.assertEqual(d.wait(0, .6), 0)        # 내가 쓴 것
        self.put('_의견/철수.json')
        self.assertEqual(d.wait(0, 3), 1)
        self.put('새 대본.xlsx')
        self.assertEqual(d.wait(1, 3), 2)
        self.put('_의견/민지.json', b'changed elsewhere')
        self.assertEqual(d.wait(2, 3), 3)
        self.assertEqual(d.wait(3, .5), 3)


class Excel(Base):
    def test_values_go_by_env(self):
        rel, sheet = "1부/a'; calc & $(x) `b`.xlsx", "시트'; Remove-Item * #"
        path = self.put(rel)
        code = "import os;e=os.environ;open(e['SR_PATH']+'.seen','w',encoding='utf8').write('|'.join([e['SR_PATH'],e['SR_SHEET'],e['SR_ROW']]));print('ok')"
        r = excel.open_row(self.root, rel, sheet, 42, windows=True, cmd=[sys.executable, '-c', code])
        self.assertEqual(r['how'], 'excel')
        with open(path + '.seen', encoding='utf8') as f:
            self.assertEqual(f.read(), '|'.join([path, sheet, '42']))

    def test_command_is_constant(self):
        c = excel.command()
        self.assertEqual(c[-2:], ['-Command', excel.SCRIPT])
        self.assertNotIn('"', excel.SCRIPT)
        self.assertNotRegex(' '.join(c), r'(?i)bypass|encoded|\.Save')

    def test_fallback_and_checks(self):
        self.put('a.xlsx')
        opened = []
        self.assertEqual(excel.open_row(self.root, 'a.xlsx', 's', 1, windows=True, cmd=['/none'], opener=opened.append)['how'], 'opened')
        self.assertEqual(len(opened), 1)
        for a in [('a.xlsx', 's', 0), ('a.xlsx', 's', '1; x'), ('a.xlsx', 's', True), ('a.xlsx', 's', 2 << 20), ('a.xlsx', 'a\nb', 1), ('a.xlsx', None, 1), ('../a.xlsx', 's', 1)]:
            with self.assertRaises(DeskError, msg=repr(a)):
                excel.open_row(self.root, *a, windows=True, cmd=['/none'], opener=opened.append)
        self.assertEqual(len(opened), 1)


class Life(Base):
    """창이 닫힐 때만 꺼진다."""
    def go(self, act, **t):
        d, done = self.desk, threading.Event()
        threading.Thread(target=lambda: (d.stay(**{'closed': 2, 'lost': 60, 'first': 60, **t}), done.set()), daemon=True).start()
        act(d)
        return done

    def test_close(self):
        self.assertTrue(self.go(lambda d: (d.join(1, 'w'), d.bye('w'))).wait(6))

    def test_refresh(self):
        def act(d):
            d.join(1, 'w'), d.bye('w'), d.leave(1), d.join(2, 'x')
        self.assertFalse(self.go(act).wait(4))

    def test_sleep(self):
        def act(d):
            d.join(1, 'w')
            threading.Event().wait(1.5)
            d.leave(1)                  # 닫았다는 말 없이 끊김
        self.assertFalse(self.go(act).wait(4))


if __name__ == '__main__':
    unittest.main()
