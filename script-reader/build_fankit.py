#!/usr/bin/env python3
"""카오스 제로 나이트메어 공식 팬 키트에서 대본 리더용 이미지를 만든다.

이미지는 저작물이라 저장소에 올리지 않는다(.gitignore). 필요할 때 이 스크립트로 다시 만든다.
  python3 build_fankit.py [원본 캐시 폴더]   -> img/face, img/cover, img/art, img/eye, img/key
- 출처: https://chaoszeronightmare.onstove.com/ko/fankit/image   (c) Smilegate
- 2차 창작 가이드라인상 공식 로고는 쓸 수 없어, 일러스트의 로고 부분은 잘라 낸다.
필요: Pillow, curl
"""
import io, json, os, struct, subprocess, sys, zipfile, zlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'img')
CACHE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '.fankit-cache'))
API = 'https://api.onstove.com/pub-comm/v1.0/czn/brand/medias?page=1&page_size=100&lang_code=ko&media_type=3'
ZIP = 'https://static-pubcomm.onstove.com/live/czn/upload/zip/'
# 배경이 있는 일러스트(Special_Lobby)의 얼굴 가로 위치, 폭 326 기준. 노출이 많은 그림은 일부러 넣지 않았다(초상으로 대신한다)
ART = dict(zip(*[iter(map(int, '''181 150 182 140 183 150 184 142 185 188 186 155 188 173 189 160 190 130 191 192 193 108 194 130 195 148 196 188 197 165
198 118 199 175 200 180 201 217 202 145 205 145 207 212 209 198 211 152 213 155 336 152 344 140 386 126'''.split()))] * 2))
# 번호: 얼굴 중심 x, y, 크기. 초상을 146x290 안에 맞췄을 때의 좌표
FACE = {r.split()[0]: tuple(map(int, r.split()[1:])) for r in '''180 75 42 44|181 100 25 32|182 68 32 44|183 60 30 40|184 76 25 30|185 82 26 34|186 75 37 46|187 76 33 38|188 66 37 46|189 45 30 44|190 55 35 34|191 85 23 36|192 71 62 34|193 76 33 34|194 66 33 30|195 73 30 28|196 79 52 34|197 60 20 36|198 85 40 34|199 70 23 36|200 93 25 34|201 77 31 36|202 66 35 32|203 90 31 36|204 71 40 28|205 58 30 34|206 75 28 32|207 52 42 36|208 70 29 36|209 77 30 36|210 72 25 28|211 69 58 46|212 78 29 40|213 80 30 34|214 81 32 36|215 71 30 38|216 84 38 26|217 73 28 28|218 72 37 28|336 70 47 44|344 74 32 38|386 71 35 38'''.split('|')}

def get(url, a=None, b=None):
    cmd = ['curl', '-sS', '-f', '-m', '60', url] + (['-r', f'{a}-{b}'] if a is not None else [])
    for _ in range(3):
        p = subprocess.run(cmd, capture_output=True)
        if p.returncode == 0 and (a is None or len(p.stdout) == b - a + 1): return p.stdout
    raise SystemExit(f'받지 못함: {url} {p.stderr[:200]}')

def pick(url, want):
    """압축 파일 전체(20MB 안팎)를 받지 않고 필요한 그림 한 장만 꺼낸다."""
    head = subprocess.run(['curl', '-sSI', '-m', '20', url], capture_output=True, text=True).stdout.lower()
    n = int(head.split('content-length:')[1].split()[0]); t = get(url, max(0, n - 66000), n - 1)
    e = t.rfind(b'PK\5\6'); cnt, size, off = struct.unpack('<HII', t[e + 10:e + 20]); c = get(url, off, off + size - 1); p = 0
    for _ in range(cnt):
        method, = struct.unpack('<H', c[p + 10:p + 12]); csize, = struct.unpack('<I', c[p + 20:p + 24])
        nl, xl, cl = struct.unpack('<HHH', c[p + 28:p + 34]); at, = struct.unpack('<I', c[p + 42:p + 46])
        name = c[p + 46:p + 46 + nl].decode('utf8', 'replace').split('/')[-1].lower(); p += 46 + nl + xl + cl
        if name.startswith(want) and name.endswith('.png'):
            a, b = struct.unpack('<HH', get(url, at, at + 29)[26:30]); d = get(url, at + 30 + a + b, at + 29 + a + b + csize)
            return zlib.decompress(d, -15) if method else d
    raise SystemExit(want + ' 없음: ' + url)

def cached(path, make):
    path = os.path.join(CACHE, path)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True); d = make(); open(path, 'wb').write(d)
    return path

def build(it):
    s = str(it['seq'])
    if s not in FACE: return it['title'] if 'big_zip' in it['file_name'] else None
    x, y, z = FACE[s]; m = Image.open(cached(f'ch/{s}_portrait.png', lambda: pick(it['file_name'], 'portrait'))).convert('RGBA')
    k = max(m.width / 146, m.height / 290); cut = lambda a, b, c, d: m.crop(tuple(round(v * k) for v in (a, b, c, d)))
    cut(x - z / 2, y - z / 2, x + z / 2, y + z / 2).resize((192, 192), Image.LANCZOS).save(f'{OUT}/face/{s}.webp', quality=84)
    if int(s) in ART:
        a = Image.open(cached(f'ch/{s}_special_lobby.png', lambda: pick(it['file_name'], 'special_lobby'))).convert('RGB')
        w = a.height * 3 / 4; x0 = min(max(ART[int(s)] * a.width / 326 - w / 2, 0), a.width - w)
        a.crop((round(x0), 0, round(x0 + w), a.height)).resize((360, 480), Image.LANCZOS).save(f'{OUT}/cover/{s}.webp', quality=82)
        a.resize((1100, round(a.height * 1100 / a.width)), Image.LANCZOS).save(f'{OUT}/art/{s}.webp', quality=78)
    c = cut(x - 1.2 * z, y - .95 * z, x + 1.2 * z, y + 2.25 * z).resize((360, 480), Image.LANCZOS)
    eye = Image.open(cached(f'th/{s}.img', lambda: get(it['thumbnail']))).convert('RGB'); eye.thumbnail((1000, 1000))
    eye = eye.crop(eye.convert('L').point(lambda v: 255 * (v > 24)).getbbox())          # 위아래 검은 띠 제거
    r, g, b = eye.resize((1, 1), Image.BOX).getpixel((0, 0)); bg = Image.new('RGB', (1, 2))
    bg.putpixel((0, 0), tuple(v * 3 // 4 for v in (r, g, b))); bg.putpixel((0, 1), tuple(v // 4 for v in (r, g, b)))
    bg = bg.resize((360, 480), Image.BILINEAR).convert('RGBA'); bg.alpha_composite(c); int(s) in ART or bg.convert('RGB').save(f'{OUT}/cover/{s}.webp', quality=80)
    eye.resize((900, round(eye.height * 900 / eye.width)), Image.LANCZOS).save(f'{OUT}/eye/{s}.webp', quality=78)

for d in ('face', 'cover', 'art', 'eye', 'key'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
items = json.loads(get(API))['value']['list']
with ThreadPoolExecutor(4) as ex: new = [n for n in ex.map(build, items) if n]
# 공식 캐릭터가 나오지 않는 대본의 표지. 로고가 없는 부분만 자른다 (x, y, 폭, 높이는 1600x900 기준)
for n, (f, u, x, y, w, k) in enumerate([('chaos.zip', 'CZN_Chaos_Illustration_KR.zip', 545, 0, 540, 720), ('half.zip', 'Half-Anniversary_KR.zip', 1050, 130, 510, 680), ('chaos.zip', 'CZN_Chaos_Illustration_KR.zip', 1100, 0, 480, 640)]):
    z = zipfile.ZipFile(cached(f, lambda: get(ZIP + u))); m = Image.open(io.BytesIO(z.read(z.namelist()[0]))).convert('RGB')
    m.crop((x, y, x + w, y + k)).resize((540, 720), Image.LANCZOS).save(f'{OUT}/key/{n}.webp', quality=80)
print('ART =', json.dumps({k: min(100, max(0, round((v - 97) / 1.32))) for k, v in ART.items()}, separators=(',', ':')))
print('KIT =', json.dumps({i['title']: i['seq'] for i in items if str(i['seq']) in FACE}, ensure_ascii=False, separators=(',', ':')))
print('얼굴 좌표가 없는 항목(새 캐릭터면 FACE 에 추가):', new)
