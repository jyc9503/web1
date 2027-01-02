"""진짜 git 으로 확인한다. 서버(bare) 하나, 작가와 기획자들의 복제본."""
import json
import os
import subprocess
import threading
import unittest

from test_files import Base, note
from reader import git as G
from reader.desk import Desk

ENV = dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1')
BR = '시나리오/본편'


def op(i, upd=1, memo=''):
    return {'id': i, 'upd': upd, 'memo': memo, 'at': 1}


class GitBase(Base):
    sub = '대본 모음'

    def setUp(self):
        super().setUp()
        os.environ.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1')
        self.base = os.path.dirname(self.root)
        self.bare = os.path.join(self.base, 'server.git')
        self.sh(self.base, 'init', '-q', '--bare', '-b', BR, self.bare)
        self.w = self.clone('작가')
        for n in '가나다':
            self.file(self.w, n + '.xlsx', n + '1')
        self.file(self.w, '../밖.txt', 'out')
        self.commit(self.w, 'first')
        self.a, self.b = self.clone('a'), self.clone('b')
        self.A, self.B = self.app(self.a, '민지'), self.app(self.b, '철수')

    def sh(self, cwd, *a, ok=True):
        r = subprocess.run(['git', '-c', 'core.quotepath=false', *a], cwd=cwd, env=ENV, capture_output=True, text=True)
        if ok and r.returncode:
            raise AssertionError(r.stderr)
        return r.stdout.strip() if ok else r

    def clone(self, name):
        p = os.path.join(self.base, name)
        self.sh(self.base, 'clone', '-q', self.bare, p)
        self.sh(p, 'config', 'user.name', name)
        self.sh(p, 'config', 'user.email', name + '@example.invalid')
        os.makedirs(os.path.join(p, self.sub), exist_ok=True)
        return p

    def file(self, repo, rel, text):
        p = os.path.normpath(os.path.join(repo, self.sub, rel))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf8') as f:
            f.write(text)
        return p

    def text(self, repo, rel):
        with open(os.path.join(repo, self.sub, rel), encoding='utf8') as f:
            return f.read()

    def commit(self, repo, msg='m', push=True):
        self.sh(repo, 'add', '-A')
        self.sh(repo, 'commit', '-qm', msg)
        if push:
            self.sh(repo, 'push', '-q', '-u', 'origin', 'HEAD:' + BR)

    def app(self, repo, me, n='1'):
        home = os.path.join(self.base, 'home-' + os.path.basename(repo) + n)
        os.makedirs(home, exist_ok=True)
        d = Desk(home)
        d.set_root(os.path.join(repo, self.sub))
        d.me = me
        return d

    def say(self, d, *ops, **k):
        d.write(d.me, note(d.me, opinions=list(ops), **k))
        return d.git().push(d.me)

    def server(self, me):
        r = self.sh(self.bare, 'show', '%s:%s/_의견/%s.json' % (BR, self.sub, me), ok=False)
        return json.loads(r.stdout) if r.returncode == 0 else None

    def state(self, repo):
        """사용자의 작업 상태 전부. 앱이 건드리면 달라진다."""
        tree = {}
        for d, _, F in os.walk(repo):
            if '.git' not in d.split(os.sep):
                for f in F:
                    with open(os.path.join(d, f), 'rb') as h:
                        tree[os.path.relpath(os.path.join(d, f), repo)] = h.read()
        return tree, self.sh(repo, 'rev-parse', 'HEAD'), self.sh(repo, 'ls-files', '-s'), self.sh(repo, 'status', '--porcelain'), self.sh(repo, 'branch'), self.sh(repo, 'stash', 'list')


class Push(GitBase):
    def test_only_my_file_and_nothing_else_moves(self):
        self.file(self.a, '가.xlsx', '수정 중')               # 저장만 한 것
        self.file(self.a, '나.xlsx', '올릴 준비')
        self.sh(self.a, 'add', self.sub + '/나.xlsx')          # index 에 올린 것
        self.file(self.a, '비밀 메모.txt', '개인')             # 추적하지 않는 것
        self.file(self.a, '다.xlsx', '커밋만')
        self.sh(self.a, 'commit', '-qm', 'local', '--', self.sub + '/다.xlsx')   # 커밋만 하고 안 올린 것
        before = self.state(self.a)
        r = self.say(self.A, op('1'))
        self.assertEqual(r, {'ok': True, 'message': "'%s' 브랜치에 올렸습니다" % BR})
        self.assertEqual(self.state(self.a), before)
        self.assertEqual(self.sh(self.bare, 'log', '-1', '--name-only', '--format=%an', BR).split('\n'), ['a', '', self.sub + '/_의견/민지.json'])
        self.assertEqual(self.sh(self.bare, 'rev-list', '--count', BR), '2')
        self.assertEqual(self.server('민지')['opinions'], [op('1')])
        self.assertIn('이미', self.A.git().push('민지')['message'])

    def test_same_time(self):
        apps = [self.app(self.clone('p%d' % i), '사람%d' % i) for i in range(4)]
        out = []
        T = [threading.Thread(target=lambda d=d: out.append(self.say(d, op(d.me)))) for d in apps]
        [t.start() for t in T], [t.join() for t in T]
        self.assertTrue(all(r['ok'] for r in out), out)
        for d in apps:
            self.assertEqual(self.server(d.me)['opinions'], [op(d.me)])
        self.assertEqual(self.sh(self.bare, 'rev-list', '--count', '--merges', BR), '0')

    def test_other_device_is_not_overwritten(self):
        A2 = self.app(self.clone('a2'), '민지')
        self.assertTrue(self.say(self.A, op('1', 5, '새것'))['ok'])
        for ops in ([op('2')], [op('1', 1, '옛것'), op('2')]):
            r = self.say(A2, *ops)
            self.assertEqual((r['ok'], r.get('merge')), (False, True))
            self.assertEqual(self.server('민지')['opinions'], [op('1', 5, '새것')])
        self.assertTrue(any('새것' in p['text'] for p in A2.people()))      # 화면이 합칠 수 있다
        self.assertTrue(self.say(A2, op('1', 5, '새것'), op('2'))['ok'])
        self.assertTrue(self.say(A2, op('2'), gone=[{'id': '1', 'at': 9}])['ok'])   # 지운 것은 지운 대로
        self.assertTrue(self.say(self.A, op('1', 99, '늦게 고침'), op('2')).get('merge'))
        self.assertTrue(self.say(self.A, op('1', 5, '새것'), op('2')).get('merge'))  # 지운 것이 되살아나지 않는다

    def test_problems(self):
        d, g = self.A, self.A.git()
        self.assertEqual(g.push('민지')['message'], '올릴 의견이 없습니다')
        d.write('민지', note('민지', opinions=[op('1')]))
        self.sh(self.a, 'config', '--unset', 'user.email')
        self.assertIn('이메일', g.push('민지')['message'])
        self.sh(self.a, 'config', 'user.email', 'a@example.invalid')
        self.sh(self.a, 'remote', 'set-url', 'origin', os.path.join(self.base, 'nowhere.git'))
        self.assertIn('연결하지', g.push('민지')['message'])
        self.assertIsNone(self.server('민지'))

    def hook(self, repo, name, body):
        h = os.path.join(repo, 'hooks' if repo == self.bare else '.git/hooks', name)
        os.makedirs(os.path.dirname(h), exist_ok=True)
        with open(h, 'w') as f:
            f.write('#!/bin/sh\n' + body)
        os.chmod(h, 0o755)
        return h

    def test_hooks_are_respected(self):
        h = self.hook(self.a, 'pre-push', 'exit 1\n')
        r = self.say(self.A, op('1'))
        self.assertIn('검사', r['message'])
        os.unlink(h)
        h = self.hook(self.a, 'commit-msg', 'grep -q TICKET "$1" || exit 1\n')
        self.assertIn('메시지 규칙', self.A.git().push('민지')['message'])
        os.unlink(h)
        h = self.hook(self.bare, 'pre-receive', 'exit 1\n')
        self.assertIn('권한', self.A.git().push('민지')['message'])
        self.assertIsNone(self.server('민지'))
        os.unlink(h)
        self.hook(self.a, 'pre-commit', 'exit 1\n')
        r = self.A.git().push('민지')
        self.assertIn('커밋 전 검사', r['message'])
        self.assertTrue(os.path.isfile(os.path.join(self.a, self.sub, '_의견', '민지.json')))   # 직접 커밋할 수 있게 내어 둔다
        self.assertIsNone(self.server('민지'))

    def test_twin_name(self):
        self.B.me = 'Kim'
        self.assertTrue(self.say(self.B, op('1'))['ok'])
        self.A.me = 'kim'
        self.assertIn('거의 같은', self.say(self.A, op('2'))['message'])


class Pull(GitBase):
    def test_round_trip(self):
        """올린 사람, 받은 사람, 작가 모두 앱과 평소 git 으로 계속 받을 수 있다."""
        for n in range(3):
            self.assertTrue(self.say(self.A, op('a%d' % n), *[op('a%d' % i) for i in range(n)])['ok'])
            self.assertTrue(self.say(self.B, op('b%d' % n), *[op('b%d' % i) for i in range(n)])['ok'])
            self.assertEqual(self.sh(self.a, 'status', '--porcelain'), '')
            if n == 1:
                self.sh(self.a, 'pull', '-q', '--ff-only')             # 평소 쓰는 프로그램으로 받기
            self.assertTrue(self.A.git().pull()['ok'])
            self.assertEqual(self.sh(self.a, 'status', '--porcelain'), '')
            self.assertEqual(len(json.loads(self.text(self.a, '_의견/철수.json'))['opinions']), n + 1)
            self.sh(self.w, 'pull', '-q', '--ff-only')
            self.file(self.w, '가.xlsx', '가%d' % (n + 2))
            self.commit(self.w)
        self.assertEqual(self.A.git().pull(), {'ok': True, 'message': '대본 1개를 새로 받았습니다'})
        self.assertEqual(self.text(self.a, '가.xlsx'), '가4')
        self.assertEqual(self.A.git().pull()['message'], '이미 최신입니다')

    def test_see_opinions_without_pull(self):
        self.say(self.B, op('1', memo='보임'))
        self.A.git().look()
        self.assertTrue(any('보임' in p['text'] for p in self.A.people()))
        self.assertFalse(os.path.exists(os.path.join(self.a, self.sub, '_의견')))

    def refuse(self, word):
        before = self.state(self.a)
        r = self.A.git().pull()
        self.assertFalse(r['ok'], r)
        self.assertIn(word, r['message'])
        self.assertEqual(self.state(self.a), before)

    def test_edited_excel_is_kept(self):
        self.file(self.w, '가.xlsx', '서버')
        self.file(self.w, '나.xlsx', '서버')
        self.commit(self.w)
        self.file(self.a, '가.xlsx', '내가 고치는 중')
        self.refuse('고치고 있는')
        self.sh(self.a, 'add', '-A')
        self.refuse('고치고 있는')

    def test_other_edits_survive(self):
        self.file(self.w, '나.xlsx', '서버')
        self.commit(self.w)
        self.file(self.a, '가.xlsx', '내가 고치는 중')
        self.file(self.a, '다.xlsx', '올릴 준비')
        self.sh(self.a, 'add', self.sub + '/다.xlsx')
        self.sh(self.a, 'config', 'merge.autoStash', 'true')
        self.assertTrue(self.A.git().pull()['ok'])
        self.assertEqual([self.text(self.a, n + '.xlsx') for n in '가나다'], ['내가 고치는 중', '서버', '올릴 준비'])
        self.assertEqual(self.sh(self.a, 'diff', '--cached', '--name-only'), self.sub + '/다.xlsx')

    def test_open_in_excel(self):
        self.file(self.w, '가.xlsx', '서버')
        self.commit(self.w)
        self.file(self.a, '~$가.xlsx', '')
        self.refuse('열려 있는')

    def test_untracked_clash(self):
        self.file(self.w, '새것.xlsx', '서버')
        self.commit(self.w)
        self.file(self.a, '새것.xlsx', '내 것')
        self.refuse('고치고 있는')

    def test_diverged(self):
        self.file(self.w, '가.xlsx', '서버')
        self.commit(self.w)
        self.file(self.a, '나.xlsx', '내 커밋')
        self.commit(self.a, push=False)
        self.refuse('커밋만 하고')
        self.assertTrue(self.say(self.A, op('1'))['ok'])      # 그래도 의견은 올라간다
        self.assertEqual(self.sh(self.bare, 'show', '%s:%s/나.xlsx' % (BR, self.sub)), '나1')

    def test_unfinished_work(self):
        self.file(self.w, '가.xlsx', '서버')
        self.commit(self.w)
        with open(os.path.join(self.a, '.git', 'MERGE_HEAD'), 'w') as f:
            f.write(self.sh(self.a, 'rev-parse', 'HEAD') + '\n')
        self.refuse('끝나지 않은')

    def test_locked_index(self):
        self.file(self.w, '가.xlsx', '서버')
        self.commit(self.w)
        open(os.path.join(self.a, '.git', 'index.lock'), 'w').close()
        self.refuse('다른 git 프로그램')

    def test_autocrlf(self):
        self.sh(self.a, 'config', 'core.autocrlf', 'true')
        self.A.write('민지', note('민지', opinions=[op('1')]).replace(', ', ',\n'))
        self.assertTrue(self.A.git().push('민지')['ok'])
        self.assertFalse(self.A.git().status('민지')['mine'])
        self.assertTrue(self.A.git().pull()['ok'])
        with open(os.path.join(self.a, self.sub, '_의견', '민지.json'), newline='') as f:
            self.assertIn('\r\n', f.read())
        self.assertEqual(self.sh(self.a, 'status', '--porcelain'), '')
        self.assertIn('이미', self.A.git().push('민지')['message'])

    def test_lfs(self):
        if self.sh(self.a, 'lfs', 'version', ok=False).returncode:
            self.skipTest('git-lfs 없음')
        for r in (self.w, self.a):
            self.sh(r, 'lfs', 'install', '--local')
        self.sh(self.w, 'lfs', 'track', '*.xlsx')
        self.file(self.w, '큰 대본.xlsx', 'LFS 내용')
        self.commit(self.w)
        self.assertTrue(self.say(self.A, op('1'))['ok'])        # pre-push hook(lfs) 도 지난다
        r = self.A.git().pull()
        self.assertTrue(r['ok'], r)
        self.assertEqual(self.text(self.a, '큰 대본.xlsx'), 'LFS 내용')
        self.assertEqual(self.sh(self.a, 'status', '--porcelain'), '')


class Status(GitBase):
    def st(self):
        return self.A.git().status('민지')

    def test_counts(self):
        self.assertEqual(self.st(), {'ok': True, 'branch': BR, 'remote': 'origin/' + BR, 'behind': 0, 'mine': False, 'message': ''})
        self.A.write('민지', note('민지'))
        self.assertFalse(self.st()['mine'])
        self.A.write('민지', note('민지', opinions=[op('1')]))
        self.assertTrue(self.st()['mine'])
        self.A.git().push('민지')
        self.assertEqual((self.st()['mine'], self.st()['behind']), (False, 0))    # 내가 올린 것은 받을 것이 아니다
        self.say(self.B, op('2'))
        self.A.git().look()
        self.assertEqual(self.st()['behind'], 1)

    def test_reasons(self):
        self.sh(self.a, 'checkout', '-q', '-b', '새 가지'.replace(' ', '-'))
        self.assertIn('연결되어 있지', self.st()['message'])
        self.sh(self.a, 'checkout', '-q', '--detach')
        self.assertIn('브랜치가 선택되어', self.st()['message'])
        for f in ('pull', 'push'):
            self.assertFalse(getattr(self.A.git(), f)(*(['민지'] if f == 'push' else []))['ok'])
        self.A.git().exe = None
        self.assertIn('git을 설치', self.st()['message'])
        self.desk.set_root(self.root)
        self.assertIn('git 폴더가 아닙니다', self.desk.git().status('민지')['message'])

    def test_never_dangerous(self):
        with open(G.__file__, encoding='utf8') as f:
            src = f.read()
        self.assertNotRegex(src, r"(git|must)\('(stash|rebase|reset|checkout|switch|restore|clean|pull|add|commit|rm)'|--force|'-f'|\+refs")

    def test_slow_server_times_out(self):
        h = os.path.join(self.base, 'slow.sh')
        with open(h, 'w') as f:
            f.write('#!/bin/sh\nsleep 30\n')
        os.chmod(h, 0o755)
        g = self.A.git()
        g.where()
        self.sh(self.a, 'config', 'remote.origin.uploadpack', h)
        with self.assertRaisesRegex(G.DeskError, '응답이 없어'):
            g.fetch(1)


class Root(GitBase):
    """저장소 맨 위가 대본 폴더인 경우."""
    sub = '.'

    def server(self, me):
        return json.loads(self.sh(self.bare, 'show', '%s:_의견/%s.json' % (BR, me)))

    def test_top(self):
        self.assertTrue(self.say(self.A, op('1'))['ok'])
        self.assertEqual(self.server('민지')['opinions'], [op('1')])
        self.assertTrue(self.B.git().pull()['ok'])
        self.assertEqual(self.B.git().status('철수')['behind'], 0)
        self.assertEqual(len(self.B.people()), 1)


if __name__ == '__main__':
    unittest.main()
