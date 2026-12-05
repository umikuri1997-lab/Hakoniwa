#!/usr/bin/env python3
"""はこにわクラフト（craft/）のブロックの面の絵を、コードで作る（ドットでない、ぬった感じの絵）。
1ブロック＝128px。どの絵も256px（2ブロックぶん）で、くりかえしてつながる。水の絵（water.png）は作らない。
動かし方：python3 tools/craft/make_tex.py  → craft/tex/*.png
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'craft/tex')
N = 256          # 絵の大きさ（2ブロック）
B = 128          # 1ブロック
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)


def noise(cells, seed, cy=None):
    """くりかえしてつながる、なめらかなノイズ（0〜1）。cells＝こうしの数"""
    cy = cy or cells
    g = np.random.RandomState(seed).rand(cy, cells).astype(np.float32)
    fx, fy = xx * cells / N, yy * cy / N
    x0, y0 = np.floor(fx).astype(int), np.floor(fy).astype(int)
    u, v = fx - x0, fy - y0
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    x1, y1 = (x0 + 1) % cells, (y0 + 1) % cy
    x0 %= cells; y0 %= cy
    return g[y0, x0] * (1 - u) * (1 - v) + g[y0, x1] * u * (1 - v) + g[y1, x0] * (1 - u) * v + g[y1, x1] * u * v


def fbm(cells, seed, oct=4, cy=None):
    t = 0; a = 1; s = 0
    for i in range(oct):
        t = t + noise(cells << i, seed + i * 17, (cy << i) if cy else None) * a; s += a; a *= 0.5
    return t / s


def voronoi(n, seed, jit=1.0, grid=None):
    """くりかえしてつながるボロノイ。かえす物：いちばん近い点までのきょり・2ばんめとの差（0がさかいめ）・点の番号"""
    r = np.random.RandomState(seed)
    if grid:
        gx, gy = grid
        px = (np.tile(np.arange(gx), gy) + 0.5 + (r.rand(gx * gy) - 0.5) * jit) * N / gx
        py = (np.repeat(np.arange(gy), gx) + 0.5 + (r.rand(gx * gy) - 0.5) * jit) * N / gy
    else:
        px, py = r.rand(n) * N, r.rand(n) * N
    d1 = np.full((N, N), 1e9, np.float32); d2 = d1.copy(); idn = np.zeros((N, N), int)
    for i, (x, y) in enumerate(zip(px, py)):
        dx = np.abs(xx - x); dx = np.minimum(dx, N - dx)
        dy = np.abs(yy - y); dy = np.minimum(dy, N - dy)
        d = np.hypot(dx, dy)
        m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); idn = np.where(m, i, idn); d1 = np.where(m, d, d1)
    return d1, d2 - d1, idn


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(t, cols):
    """t（0〜1）を、色のならびでぬる"""
    cols = np.array(cols, np.float32); k = len(cols) - 1
    t = np.clip(t, 0, 1) * k; i = np.minimum(t.astype(int), k - 1); f = (t - i)[..., None]
    return cols[i] * (1 - f) + cols[i + 1] * f


def painted(t, steps=5, soft=0.35):
    """ノイズを、ふででぬったような、ゆるい段にする"""
    q = t * steps; f = q - np.floor(q)
    return (np.floor(q) + ss(0.5 - soft, 0.5 + soft, f)) / steps


def per_id(idn, seed, lo=0.0, hi=1.0):
    r = np.random.RandomState(seed).rand(idn.max() + 1).astype(np.float32)
    return lo + r[idn] * (hi - lo)


# ノーマルマップ（<名前>_n.png）を作る面と、でこぼこの強さ。高さは、形のわかる絵（石だたみ・レンガ・板 など）は作るときの形（LASTH）から、ほかは絵の明るさから
NRM = {'grass': 1.2, 'grass_side': 1.4, 'dirt': 1.8, 'granite': 2.2, 'cobble': 3.2, 'gravel': 2.6, 'path': 1.4, 'dry': 2.0, 'sand': 1.2, 'snow': 0.8,
       'planks': 2.4, 'log': 2.8, 'logtop': 1.6, 'leaves': 2.0, 'brick': 3.0, 'stonefloor': 2.6, 'herrfloor': 2.2, 'carpet': 1.0,
       'woodpath': 2.4, 'hwall': 2.2, 'logwall': 3.0, 'plaster': 0.9}
LASTH = [None]


def tblur(a, r):
    """つなぎめをまたいで、ぼかす"""
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8), 'L')
    big = Image.new('L', (N * 3, N * 3))
    for j in range(3):
        for i in range(3):
            big.paste(im, (i * N, j * N))
    return np.asarray(big.filter(ImageFilter.GaussianBlur(r)).crop((N, N, N * 2, N * 2)), np.float32) / 255


def save_normal(h, name, k):
    """高さ（0〜1）→ ノーマルマップ。絵の上が v の大きいほう（three.js の読み方）"""
    h = tblur(h, 1.0)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    n = np.dstack([-dx * k * 4, dy * k * 4, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * 0.5 + 0.5) * 255).round().astype(np.uint8), 'RGB').save(os.path.join(OUT, name + '_n.png'))


def save(rgb, name, alpha=None, blur=0.6):
    hh, LASTH[0] = LASTH[0], None
    if name in NRM:
        if hh is None:
            hh = norm(np.clip(rgb, 0, 255) @ np.array([0.3, 0.59, 0.11], np.float32))
        save_normal(hh, name, NRM[name])
    a = np.clip(rgb, 0, 255).astype(np.uint8)
    im = Image.fromarray(a, 'RGB')
    if blur:   # つなぎめをまたいで、少しだけぼかす
        big = Image.new('RGB', (N * 3, N * 3))
        for j in range(3):
            for i in range(3):
                big.paste(im, (i * N, j * N))
        im = big.filter(ImageFilter.GaussianBlur(blur)).crop((N, N, N * 2, N * 2))
    if alpha is not None:
        im.putalpha(Image.fromarray(np.clip(alpha * 255, 0, 255).astype(np.uint8), 'L'))
    im.save(os.path.join(OUT, name + '.png'))


def norm(t):
    return (t - t.min()) / (t.max() - t.min() + 1e-6)


def grass_rgb(seed=1):
    t = painted(norm(fbm(4, seed, 4)), 5)
    c = ramp(t, [(92, 150, 58), (112, 172, 64), (128, 188, 72), (150, 204, 86)])
    # 草の葉：短い明るい線と暗い線
    r = np.random.RandomState(seed + 5)
    lay = np.zeros((N, N), np.float32)
    for _ in range(520):
        x, y, L, s = r.randint(N), r.randint(N), r.randint(5, 11), r.choice([-1.0, 1.0]) * r.uniform(0.5, 1)
        lean = r.uniform(-0.35, 0.35)
        for k in range(L):
            lay[(y - k) % N, int(x + lean * k) % N] += s * (1 - k / L)
    lay = (np.asarray(Image.fromarray(np.clip(lay * 60 + 128, 0, 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(0.8)), np.float32) - 128) / 60
    return c * (1 + 0.16 * np.clip(lay, -1, 1))[..., None]


def dirt_rgb(seed=2, cols=((118, 84, 56), (140, 102, 70), (158, 118, 82), (172, 132, 94))):
    t = painted(norm(fbm(5, seed, 4)), 4)
    c = ramp(t, cols)
    d1, e, idn = voronoi(70, seed + 3)
    peb = (1 - ss(2.5, 5.5, d1)) * (per_id(idn, seed + 4) > 0.45)
    shade = per_id(idn, seed + 6, -0.2, 0.22)
    return c * (1 + peb * shade)[..., None]


def stone_rgb(seed=3, base=((112, 114, 116), (132, 133, 134), (150, 150, 148), (166, 165, 160))):
    t = painted(norm(fbm(3, seed, 5)), 5, 0.45)
    c = ramp(t, base)
    d1, e, idn = voronoi(18, seed + 2)
    crack = 1 - ss(0.0, 2.2, e)
    crack *= ss(0.45, 0.6, noise(6, seed + 8))          # ひびは、ところどころ
    speck = ss(0.78, 0.9, noise(64, seed + 9)) * 0.06
    return c * (1 - 0.3 * crack + speck)[..., None]


def cells_rgb(n, seed, cols, gap=3.0, mortar=(96, 92, 88), grid=None, jit=0.8, bevel=7.0):
    """石だたみ・砂利：ボロノイの石と、そのあいだのみぞ"""
    d1, e, idn = voronoi(n, seed, jit, grid)
    tone = per_id(idn, seed + 1)
    c = ramp(tone, cols) * (0.93 + 0.14 * norm(fbm(8, seed + 2, 3)))[..., None]
    top = ss(gap, gap + bevel, e)                       # 石のふちは少し暗く、まん中は明るい
    c = c * (0.8 + 0.2 * top)[..., None]
    m = ss(gap - 1.2, gap, e)[..., None]
    LASTH[0] = ss(gap - 1.2, gap + bevel, e) * (0.85 + 0.15 * tone)
    return np.array(mortar, np.float32) * (1 - m) + c * m


def planks_rgb(seed, cols, rows=8, dark=0.55):
    """木の板：横むきの板。木目は横にのびたノイズ。板ごとに色がちがい、つぎめがずれる"""
    h = N / rows
    row = np.floor(yy / h).astype(int)
    r = np.random.RandomState(seed)
    tone = r.rand(rows).astype(np.float32)[row]
    grain = norm(fbm(3, seed + 1, 4, cy=48))
    grain = np.take_along_axis(grain, ((xx + r.randint(0, N, rows)[row]) % N).astype(int), 1)
    c = ramp(np.clip(tone * 0.6 + grain * 0.5, 0, 1), cols)
    fy = yy - row * h
    seam = 1 - ss(0.0, 2.0, np.minimum(fy, h - fy))
    off = r.randint(0, N, rows)[row]
    fx = (xx + off) % B
    end = 1 - ss(0.0, 1.6, np.minimum(fx, B - fx))
    hi = ss(h - 5, h - 2, h - fy) * 0 + (1 - ss(2.0, 5.0, fy)) * 0.08   # 板の上のふちの明るさ
    LASTH[0] = (1 - np.maximum(seam, end)) * (0.8 + 0.2 * grain)
    return c * (1 - dark * np.maximum(seam, end) + hi)[..., None]


def grid_rgb(seed, cols, cw, chh, gap, mortar, shift=0.5):
    """レンガ・石の床：ます目。shift＝行ごとのずれ（ますのはばの割合）"""
    row = np.floor(yy / chh).astype(int)
    fx = xx + (row % 2) * cw * shift
    col = np.floor(fx / cw).astype(int) % int(N / cw)
    idn = row * 64 + col
    r = np.random.RandomState(seed).rand(64 * 64).astype(np.float32)
    tone = r[idn]
    lx, ly = fx % cw, yy % chh
    e = np.minimum(np.minimum(lx, cw - lx), np.minimum(ly, chh - ly))
    c = ramp(np.clip(tone * 0.75 + norm(fbm(6, seed + 1, 3)) * 0.35, 0, 1), cols)
    c = c * (0.86 + 0.14 * ss(gap, gap + 6, e))[..., None]
    m = ss(gap - 1.0, gap + 0.4, e)[..., None]
    mc = np.array(mortar, np.float32) * (0.94 + 0.1 * noise(32, seed + 3))[..., None]
    LASTH[0] = ss(gap - 1.0, gap + 3.0, e) * (0.88 + 0.12 * norm(fbm(12, seed + 5, 3)))
    return mc * (1 - m) + c * m


os.makedirs(OUT, exist_ok=True)
grass = grass_rgb()
dirt = dirt_rgb()
save(grass, 'grass')
save(dirt, 'dirt')

# 草のブロックの横：土の上に、草がたれる（ふちは、ゆるい波）
edge = 26 + 16 * norm(fbm(10, 21, 3))[0] + 7 * np.sin(np.arange(N) * 2 * np.pi * 9 / N)
side = np.zeros((N, N, 3), np.float32)
for by in range(2):
    y = yy - by * B
    m = (ss(-1.5, 1.5, edge[None, :] - y) * (y >= 0) * (y < B))[..., None]
    sh = (ss(0, 7, y - edge[None, :]) * 0.3 + 0.7)[..., None]          # 草のすぐ下は、かげ
    part = dirt * sh * (1 - m) + grass * (0.9 + 0.1 * ss(0, 14, edge[None, :] - y))[..., None] * m
    sel = ((y >= 0) & (y < B))[..., None]
    side = np.where(sel, part, side)
save(side, 'grass_side')

save(stone_rgb(), 'granite')
save(cells_rgb(0, 4, [(104, 104, 104), (128, 127, 124), (150, 148, 142), (166, 162, 154)], grid=(4, 4), jit=0.75), 'cobble')
def gravel_rgb(seed=11):
    """砂利：大小ばらばらの まるい小石が、すきまなくつまった地面。小石ごとに、色（灰・あたたかい茶・青みの灰）・形（少しつぶれた だ円）・かたむきがちがう。
    高さは小石のてっぺんがもりあがり、まわりのすきまは暗い。上から光をあてる"""
    r = np.random.RandomState(seed)
    # 点を置く：大きい小石から、たがいにかさならない（くりかえしてつながる）ように
    pts = []
    for rad, cnt in ((11, 34), (8, 90), (6, 190), (4.4, 380), (3.2, 500)):
        tries = 0; got = 0
        while got < cnt and tries < cnt * 120:
            tries += 1
            x, y = r.rand() * N, r.rand() * N
            ok = True
            for (qx, qy, qr, *_) in pts:
                dx = abs(x - qx); dx = min(dx, N - dx); dy = abs(y - qy); dy = min(dy, N - dy)
                if np.hypot(dx, dy) < (rad + qr) * 0.74: ok = False; break
            if ok: pts.append((x, y, rad * (0.85 + r.rand() * 0.35), r.rand() * np.pi, 0.7 + r.rand() * 0.25)); got += 1
    PAL = [(120, 118, 114), (142, 138, 130), (164, 158, 146), (182, 174, 158), (150, 136, 116), (128, 118, 106), (134, 138, 142), (172, 166, 156), (104, 102, 100), (156, 148, 136)]
    H = np.zeros((N, N), np.float32); col = np.zeros((N, N, 3), np.float32)
    col[:] = (62, 58, 54)
    for (x, y, rad, ang, flat) in pts:
        c = np.array(PAL[r.randint(len(PAL))], np.float32) * (0.9 + r.rand() * 0.2)
        ca, sa = np.cos(ang), np.sin(ang)
        for oy in (-N, 0, N):
            for ox in (-N, 0, N):
                cx, cy = x + ox, y + oy
                if cx < -rad * 2 or cx > N + rad * 2 or cy < -rad * 2 or cy > N + rad * 2: continue
                x0, x1, y0, y1 = int(max(0, cx - rad * 1.6)), int(min(N, cx + rad * 1.6 + 1)), int(max(0, cy - rad * 1.6)), int(min(N, cy + rad * 1.6 + 1))
                if x0 >= x1 or y0 >= y1: continue
                gx, gy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
                u = (gx * ca + gy * sa) / rad; v = (-gx * sa + gy * ca) / (rad * flat)
                q = 1 - (u * u + v * v)
                m = q > 0
                h = np.where(m, np.sqrt(np.clip(q, 0, 1)) * (0.55 + rad / 22), 0)
                top = m & (h > H[y0:y1, x0:x1])
                # 光：左上から。球の傾きから
                nx = -u / np.maximum(np.sqrt(np.clip(q, 1e-3, 1)), 0.35); ny = -v / np.maximum(np.sqrt(np.clip(q, 1e-3, 1)), 0.35)
                lam = np.clip(0.62 + 0.34 * (-(u * 0.55 + v * 0.45)) + 0.28 * np.sqrt(np.clip(q, 0, 1)), 0.35, 1.35)
                spk = np.clip((np.sqrt(np.clip(q, 0, 1)) - 0.82) * 4, 0, 1) * 0.12   # てっぺんの、ほんの少しのつや
                edge = np.clip(q * 5, 0, 1)   # ふちは暗く（小石どうしのすきま）
                c3 = (c[None, None, :] * lam[..., None] * (0.55 + 0.45 * edge[..., None]) + spk[..., None] * 255)
                reg = col[y0:y1, x0:x1]; reg[top] = c3[top]; H[y0:y1, x0:x1] = np.where(top, h, H[y0:y1, x0:x1])
    # こまかい砂つぶ
    g = r.rand(N, N).astype(np.float32); col *= (0.93 + 0.14 * g)[..., None] * 1.18   # 昼の光でも小石が見えるように、少し明るく
    LASTH[0] = norm(H)
    return col


save(gravel_rgb(), 'gravel')
save(dirt_rgb(6, ((176, 134, 94), (192, 150, 108), (206, 164, 120), (216, 176, 132))), 'path')
# かわいた土：うすいひび
dry = dirt_rgb(7, ((196, 158, 114), (210, 172, 128), (222, 186, 142), (232, 198, 156)))
_, e, _ = voronoi(0, 8, 0.9, (5, 5))
save(dry * (1 - 0.32 * (1 - ss(0.0, 2.0, e)))[..., None], 'dry')
# 砂：風のすじ
t = painted(norm(fbm(3, 9, 4)), 4)
rip = np.sin((yy + 14 * fbm(3, 10, 3)) * 2 * np.pi * 10 / N) * 0.5 + 0.5
save(ramp(t, [(214, 194, 140), (226, 208, 154), (236, 220, 168), (244, 230, 184)]) * (0.965 + 0.05 * rip)[..., None] * (1 + ss(0.8, 0.92, noise(96, 11)) * 0.05)[..., None], 'sand')
# 雪
t = painted(norm(fbm(3, 12, 4)), 4)
save(ramp(t, [(212, 226, 240), (228, 238, 247), (240, 246, 251), (250, 252, 254)]), 'snow')
save(planks_rgb(13, [(150, 108, 68), (172, 128, 84), (192, 148, 100), (208, 166, 116)]), 'planks')

# 丸太の横：たてのすじ（木の皮）
g = norm(fbm(24, 14, 4, cy=3))
groove = 1 - ss(0.0, 0.16, np.abs(norm(fbm(14, 15, 3, cy=2)) - 0.5))
bark = ramp(painted(g, 4), [(84, 62, 44), (104, 78, 54), (124, 94, 66), (140, 108, 78)]) * (1 - 0.34 * groove)[..., None]
save(bark, 'log')
# 丸太の上：年輪（1ブロックごと）
lx, ly = xx % B - B / 2 + 0.5, yy % B - B / 2 + 0.5
rad = np.hypot(lx, ly) + 3 * (fbm(6, 16, 3) - 0.5) * 2
ring = np.sin(rad * 2 * np.pi / 9) * 0.5 + 0.5
top = ramp(0.25 + ring * 0.5, [(160, 120, 76), (188, 148, 98), (212, 174, 122)])
rim = ss(B / 2 - 9, B / 2 - 6, np.maximum(np.abs(lx), np.abs(ly)))[..., None]
save(top * (1 - rim) + bark * 0.9 * rim, 'logtop')

# 葉：まるい葉のかさなり（すきまは透明）
d1, e, idn = voronoi(0, 17, 0.9, (9, 9))
leaf = ramp(per_id(idn, 18) * 0.7 + 0.3 * ss(0, 12, e), [(46, 96, 40), (66, 124, 48), (88, 150, 58), (116, 176, 70)])
hole = (per_id(idn, 19) < 0.24).astype(np.float32)
LASTH[0] = ss(0, 10, e)
save(leaf, 'leaves', alpha=1 - hole * ss(0.5, 2.0, e), blur=0.5)

save(grid_rgb(20, [(160, 84, 60), (180, 98, 70), (196, 112, 80), (208, 128, 94)], 64, 32, 3.0, (214, 200, 180)), 'brick')
save(grid_rgb(21, [(140, 140, 140), (158, 157, 154), (174, 172, 168), (188, 186, 180)], 64, 64, 2.5, (112, 110, 106), shift=0), 'stonefloor')

# ヘリンボーンの床：2まいずつ、たて・よこを入れかえた板
cell = 64
cx, cy = np.floor(xx / cell).astype(int), np.floor(yy / cell).astype(int)
horiz = (cx + cy) % 2 == 0
u = np.where(horiz, yy % cell, xx % cell); v = np.where(horiz, xx % cell, yy % cell)
strip = np.floor(u / 16).astype(int)
tone = np.random.RandomState(22).rand(16, 16, 4).astype(np.float32)[cy % 16, cx % 16, strip]
e = np.minimum(np.minimum(u % 16, 16 - u % 16), np.minimum(v, cell - v))
gr = norm(fbm(40, 23, 3, cy=4)); gr = np.where(horiz, gr, gr.T)
herr = ramp(np.clip(tone * 0.7 + gr * 0.4, 0, 1), [(84, 44, 26), (106, 58, 34), (128, 74, 44), (146, 90, 56)])
LASTH[0] = ss(0.3, 2.2, e) * (0.8 + 0.2 * gr)
save(herr * (0.62 + 0.38 * ss(0.3, 2.2, e))[..., None], 'herrfloor')

# じゅうたん：織り目と、ひし形のもよう
wv = (np.sin(xx * np.pi / 2) * np.sin(yy * np.pi / 2)) * 0.04
dia = np.abs((xx % 64) - 32) + np.abs((yy % 64) - 32)
pat = ss(20, 22, dia) - ss(26, 28, dia)
car = ramp(painted(norm(fbm(4, 24, 3)), 3) * 0.5 + 0.25, [(160, 70, 70), (184, 92, 86), (200, 112, 100)])
save(car * (1 + wv + 0.12 * pat)[..., None], 'carpet', blur=0.4)

# 木の道：道のむきに、ほそい板をならべた（planks をたてに。板のあいだは少しすきま）
woodcols = [(142, 100, 62), (164, 120, 78), (184, 140, 94), (200, 158, 110)]
save(planks_rgb(31, woodcols, rows=8, dark=0.6).transpose(1, 0, 2), 'woodpath')
# 木の壁：たての板。板ごとに色が少しちがう
save(planks_rgb(32, [(176, 132, 88), (196, 152, 104), (214, 172, 122), (226, 188, 140)], rows=4, dark=0.5).transpose(1, 0, 2), 'hwall')
# 丸太の壁：よこむきの丸太を、つみかさねた（1ブロックに2本）
lr = np.floor(yy / 64).astype(int); fy = (yy % 64) / 64
gl = norm(fbm(24, 33, 4, cy=3)); gl = np.take_along_axis(gl, ((xx + np.random.RandomState(34).randint(0, N, 8)[lr]) % N).astype(int), 1)
round_ = np.sin(np.clip(fy, 0, 1) * np.pi)
lg = ramp(np.clip(gl * 0.7 + 0.15, 0, 1), [(96, 70, 48), (120, 88, 60), (142, 106, 74), (160, 124, 90)]) * (0.55 + 0.5 * round_)[..., None]
LASTH[0] = round_ * (0.85 + 0.15 * gl)
save(lg, 'logwall')
# しっくいの壁：あたたかい白。こてのあと
pl = ramp(painted(norm(fbm(4, 35, 4)), 4, 0.5), [(222, 214, 198), (232, 225, 210), (240, 234, 220), (246, 241, 230)])
save(pl * (1 + 0.04 * (noise(48, 36) - 0.5))[..., None], 'plaster')
# よぞらの壁：夜空の色。小さな星
sk = ramp(norm(yy + 30 * fbm(3, 37, 3)) * 0.8 + 0.1, [(24, 30, 70), (38, 48, 98), (58, 66, 124)])
st = ss(0.93, 0.97, noise(48, 38)) + 0.6 * ss(0.96, 0.99, noise(96, 39))
save(np.clip(sk + st[..., None] * np.array([210, 200, 150], np.float32), 0, 255), 'yozora')

# ドア：1まいの絵の左はんぶん（128px×256px）が木のドア、右はんぶんが よぞらのドア（ダークチェリーに、小さな窓）。下のマスが下の128px
def door_rgb(planks, frame, knob, win=False):
    x, y = xx % 128, yy
    c = planks_rgb(41 if not win else 42, planks, rows=4, dark=0.5).transpose(1, 0, 2)
    e = np.minimum(np.minimum(x, 127 - x), np.minimum(y, 255 - y))
    fr = 1 - ss(9, 11, e)                                   # ふち
    mid = 1 - ss(1.5, 3.0, np.abs(y - 128))                  # 真ん中のよこの板
    c = c * (1 - fr[..., None]) + np.array(frame, np.float32) * fr[..., None] * (0.9 + 0.2 * noise(32, 43))[..., None]
    c = c * (1 - 0.45 * mid[..., None] * (1 - fr)[..., None])
    kd = np.hypot(x - 104, y - 140)                         # ノブ
    c = np.where((kd < 7)[..., None], np.array(knob, np.float32), c)
    c = np.where(((kd >= 7) & (kd < 9))[..., None], c * 0.55, c)
    if win:
        wm = (np.abs(x - 64) < 24) & (np.abs(y - 64) < 30)
        gl = ramp(0.35 + 0.4 * ss(-30, 30, (x - 64) - (y - 64)), [(120, 150, 190), (190, 215, 235)])
        wf = (np.abs(x - 64) < 27) & (np.abs(y - 64) < 33)
        c = np.where(wf[..., None], np.array(frame, np.float32) * 0.8, c); c = np.where(wm[..., None], gl, c)
        cross = (np.abs(x - 64) < 1.6) | (np.abs(y - 64) < 1.6)
        c = np.where((wm & cross)[..., None], np.array(frame, np.float32) * 0.8, c)
    return c
wd = door_rgb([(142, 100, 62), (164, 120, 78), (184, 140, 94), (200, 158, 110)], (118, 78, 46), (226, 190, 96))
yd = door_rgb([(70, 38, 44), (88, 48, 54), (104, 58, 62), (122, 70, 72)], (54, 28, 34), (214, 196, 150), win=True)
door = np.where((xx < 128)[..., None], wd, np.roll(yd, 128, axis=1))
save(door, 'door', blur=0.0)
# ガラス：すきとおった青。ななめの光のすじ
gx = (xx + yy) % 128
glass_a = 0.30 + 0.22 * (ss(36, 40, gx) - ss(52, 56, gx)) + 0.1 * (ss(70, 72, gx) - ss(78, 80, gx))
save(np.dstack([170 + 60 * glass_a, 205 + 40 * glass_a, 235 + 15 * glass_a]).astype(np.float32), 'glass', alpha=glass_a, blur=0.4)

# ---- 絵のある家具（furn.js の DECO）：ラグ・カーテン・額 ----
# ひしがたラグ：クリーム色の地に、赤いふちとひし形のもよう。両はしに ふさ
u = xx / N; v = yy / N
weave = 1 + 0.035 * np.sin(xx * np.pi) * np.sin(yy * np.pi)
dia = np.abs(u - 0.5) + np.abs(v - 0.5)
bord = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
rug = np.zeros((N, N, 3), np.float32)
rug[:] = ramp(painted(norm(fbm(5, 51, 3)), 3) * 0.5 + 0.35, [(226, 208, 176), (236, 220, 188), (244, 230, 202)])
for lo, hi, col in [(0.0, 0.07, (160, 58, 52)), (0.07, 0.09, (232, 214, 180)), (0.09, 0.15, (96, 112, 84))]:
    m = ss(lo - 0.004, lo + 0.004, bord) * (1 - ss(hi - 0.004, hi + 0.004, bord)) if lo else (1 - ss(hi - 0.004, hi + 0.004, bord))
    rug = rug * (1 - m[..., None]) + np.array(col, np.float32) * m[..., None]
d1 = (np.abs(dia - 0.26) < 0.045) & (bord > 0.17); d2 = (dia < 0.15) & (bord > 0.17)
rug = np.where(d1[..., None], np.array((172, 70, 60), np.float32), rug)
rug = np.where(d2[..., None], np.array((200, 140, 90), np.float32), rug)
rug = np.where(((dia < 0.06) & (bord > 0.17))[..., None], np.array((120, 130, 96), np.float32), rug)
save(rug * weave[..., None] * (0.97 + 0.06 * noise(64, 52))[..., None], 'rug1', blur=0)
# ほしぞらのラグ：夜空の色、金色のふち、星
sky = ramp(0.2 + 0.5 * norm(fbm(3, 53, 3)), [(22, 28, 66), (36, 44, 92), (54, 62, 122)])
star = ss(0.95, 0.985, noise(40, 54)) + 0.5 * ss(0.97, 0.995, noise(80, 55))
hs = np.clip(sky + star[..., None] * np.array((220, 210, 150), np.float32), 0, 255)
for lo, hi, col in [(0.0, 0.05, (214, 178, 84)), (0.05, 0.065, (34, 40, 84))]:
    m = ss(lo - 0.004, lo + 0.004, bord) * (1 - ss(hi - 0.004, hi + 0.004, bord)) if lo else (1 - ss(hi - 0.004, hi + 0.004, bord))
    hs = hs * (1 - m[..., None]) + np.array(col, np.float32) * m[..., None]
save(hs * weave[..., None], 'hoshirug', blur=0)
# カーテン：やわらかい緑の布。たてのすじ
cu = (xx % 128) / 128
cur = ramp(painted(norm(fbm(6, 56, 3)), 3, 0.5) * 0.4 + 0.3 + 0.2 * (0.5 + 0.5 * np.cos(cu * 2 * np.pi * 4)), [(120, 156, 118), (146, 182, 138), (170, 204, 156)])
save(cur * (1 + 0.04 * np.sin(yy * np.pi))[..., None], 'curtain1', blur=0.4)
# 葉っぱの額：木のわくの中に、うすい紙と、大きな葉
fx_, fy_ = (xx - 128) / 128, (128 - yy) / 128
paper = np.zeros((N, N, 3), np.float32); paper[:] = ramp(painted(norm(fbm(4, 57, 3)), 3) * 0.4 + 0.5, [(232, 224, 196), (240, 234, 208), (246, 242, 222)])
lx_, ly_ = fx_ * 0.9 + fy_ * 0.35, fy_ * 0.9 - fx_ * 0.35
leaf_m = (lx_ / 0.62) ** 2 + (ly_ / 0.34) ** 2 < 1
vein = (np.abs(ly_) < 0.012) & (np.abs(lx_) < 0.6)
sidev = (np.abs(np.abs(ly_) - np.abs(lx_) * 0.45 - 0.02) < 0.01) & (np.abs(lx_) < 0.5)
lcol = ramp(0.3 + 0.5 * (ly_ + 0.34) / 0.68, [(70, 124, 62), (100, 156, 74)])
pic = np.where(leaf_m[..., None], lcol, paper)
pic = np.where(((vein | sidev) & leaf_m)[..., None], np.array((180, 214, 130), np.float32), pic)
fr = np.minimum(np.minimum(xx, N - 1 - xx), np.minimum(yy, N - 1 - yy))
frame = planks_rgb(58, [(110, 74, 44), (134, 92, 56), (156, 110, 68), (176, 128, 82)], rows=4, dark=0.4)
inner = fr > 32
pic = np.where(inner[..., None], pic, frame)
pic = np.where(((fr > 28) & (fr <= 32))[..., None], pic * 0.55, pic)
save(pic, 'paint2', blur=0)
# 水面のさざ波のノーマルマップ（2まいを、ちがう向きに流してかさねて使う）
save_normal(norm(fbm(6, 71, 4)) * 0.6 + 0.4 * (1 - np.abs(norm(fbm(9, 72, 3)) * 2 - 1)), 'ripple', 3.0)
print('ok', sorted(os.listdir(OUT)))
