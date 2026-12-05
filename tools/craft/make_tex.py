"""ブロックのゲーム（craft/）の面の絵を作る。
もとは、はこにわぐらしの地面・床の絵（tools/art/textures/game。ゲームのチップの写し）と、CC0 のテクスチャ。
1ブロック＝32ドット（ゲームの1マスと同じ）。どの絵も、そのままくりかえしてつながる。
動かし方：python3 tools/craft/make_tex.py  → craft/tex/*.png
"""
import os, random
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T = os.path.join(ROOT, 'tools/art/textures')
G = os.path.join(T, 'game')
OUT = os.path.join(ROOT, 'craft/tex')
os.makedirs(OUT, exist_ok=True)


def load(p):
    return Image.open(p).convert('RGBA')


def mix(names, n=4, seed=1):
    """1マスの絵（どの順でもつながる物）を n×n にならべる。"""
    rnd = random.Random(seed)
    tiles = [load(os.path.join(G, f)) for f in names]
    im = Image.new('RGBA', (32 * n, 32 * n))
    for y in range(n):
        for x in range(n):
            im.paste(rnd.choice(tiles), (x * 32, y * 32))
    return im


def shrink(path, px, crop=None):
    """大きなCC0の絵を、色の平均でドットの大きさにちぢめる（くりかえしてつながるまま）。"""
    im = load(path)
    if crop:
        im = im.crop(crop)
    return im.resize((px, px), Image.BOX)


def save(im, name):
    im.save(os.path.join(OUT, name + '.png'))


grass = load(os.path.join(G, 'tex-grass.png'))
dirt = mix(['ground_%d.png' % i for i in range(8)], 4, 7)
save(grass, 'grass')
save(dirt, 'dirt')
save(load(os.path.join(G, 'tex-dry.png')), 'dry')
save(load(os.path.join(G, 'tex-granite.png')), 'granite')
save(load(os.path.join(G, 'stone_2x2.png')), 'cobble')
save(mix(['gravel_%d.png' % i for i in range(4)], 4, 3), 'gravel')
save(mix(['path_%d.png' % i for i in range(4)], 4, 5), 'path')
save(load(os.path.join(G, 'tex-planks.png')), 'planks')
save(load(os.path.join(G, 'brick_2x2.png')), 'brick')
save(load(os.path.join(G, 'stonefloor_4x4.png')), 'stonefloor')
save(load(os.path.join(G, 'herrfloor_2x2.png')), 'herrfloor')
save(load(os.path.join(G, 'carpet.png')), 'carpet')
save(load(os.path.join(G, 'tex-water.png')), 'water')

# 丸太：横は木の皮（Bark001。すじが横むきなので、たてにまわす）、上下は木目（Wood049）
bark = load(os.path.join(T, 'bark001.png')).rotate(90, expand=True)
bark = bark.crop((0, 0, min(bark.size), min(bark.size))).resize((64, 64), Image.BOX)
save(bark, 'log')
save(shrink(os.path.join(T, 'wood049.png'), 64), 'logtop')

# 葉：Moss002 をちぢめ、暗い所をすきまにする（ブロックの葉のふつうの作り）
leaf = shrink(os.path.join(T, 'moss002.png'), 64)
px = leaf.load()
lum = sorted(sum(px[x, y][:3]) for y in range(64) for x in range(64))
cut = lum[len(lum) * 3 // 10]  # いちばん暗い3わりを、すきまに
for y in range(64):
    for x in range(64):
        r, g, b, a = px[x, y]
        if r + g + b < cut:
            px[x, y] = (r, g, b, 0)
save(leaf, 'leaves')

# 草のブロックの横：土の上に、草地のふちをぎざぎざにかさねる（1ブロックの高さ32×はば128）
side = Image.new('RGBA', (128, 32))
for i in range(4):
    side.paste(dirt.crop((i * 32, 0, i * 32 + 32, 32)), (i * 32, 0))
rnd = random.Random(11)
gp = grass.load()
sp = side.load()
for x in range(128):
    depth = 5 + rnd.choice([0, 1, 1, 2, 3])
    for y in range(depth):
        sp[x, y] = gp[x % 224, y]
    sp[x, depth] = tuple(int(c * .8) for c in gp[x % 224, depth][:3]) + (255,)
save(side, 'grass_side')
print('ok', sorted(os.listdir(OUT)))
