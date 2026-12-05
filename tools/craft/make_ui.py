#!/usr/bin/env python3
"""はこにわクラフトの画面のわくの絵（角が段々の9スライス・ドットの丸）を作り、craft/ui.css に書く。
色は tools/ui/colors.md の役目ごとの色。  python3 tools/craft/make_ui.py"""
import urllib.parse, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'craft', 'ui.css')

def svg(rows, pal):
    """rows：1字が1ドットの絵。pal：字→色。同じ色の横ならびを1つの四角にする"""
    h, w = len(rows), len(rows[0])
    by = {}
    for y, r in enumerate(rows):
        assert len(r) == w, (r, w)
        x = 0
        while x < w:
            c = r[x]; x0 = x
            while x < w and r[x] == c: x += 1
            if c in pal: by.setdefault(c, []).append(f'M{x0} {y}h{x - x0}v1h-{x - x0}z')
    body = ''.join(f'<path d="{"".join(d)}" fill="{pal[c]}"/>' for c, d in by.items())
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{body}</svg>'
    return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe='') + '")'

# パネル：段々の角・ふち1ドット・下に紙のかげ1ドット
PANEL = [
    '...#####...',
    '.##ppppp##.',
    '.#ppppppp#.',
    '#ppppppppp#',
    '#ppppppppp#',
    '#ppppppppp#',
    '#ppppppppp#',
    '.#ppppppp#.',
    '.##ppppp##.',
    '.s.#####.s.',
    '..sssssss..',
]
# ボタン：こいふち・上は明るく下は少し暗い・上のふちに明るい線・左上に白い光・下に2ドットのかげ
BTN = [
    '..#####..',
    '.#hhhhh#.',
    '#hwaaaaa#',
    '#aaaaaaa#',
    '#aaaaaaa#',
    '#bbbbbbb#',
    '#bbbbbbb#',
    '.#bbbbb#.',
    's.#####.s',
    'sssssssss',
    '.sssssss.',
]
# おしたボタン：へこんだわく（上がこい）・かげなし
BTN_DOWN = [
    '..#####..',
    '.#ddddd#.',
    '#ddddddd#',
    '#bbbbbbb#',
    '#bbbbbbb#',
    '#bbbbbbb#',
    '#bbbbbbb#',
    '.#bbbbb#.',
    '..#####..',
    '.........',
    '.........',
]
# マス：へこんだ四角（上と左がこく、下と右が明るい）
SLOT = [
    'ddddddl',
    'dgggggl',
    'dgggggl',
    'dgggggl',
    'dgggggl',
    'dgggggl',
    'dllllll',
]

def disc(n, pal_fn):
    """ドットの丸。pal_fn(中からのきょり0〜1, y0〜1) → 字"""
    rows = []
    c = (n - 1) / 2; r = n / 2
    for y in range(n):
        row = ''
        for x in range(n):
            d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / r
            row += pal_fn(d, y / (n - 1)) if d <= 1.0 else '.'
        rows.append(row)
    return rows

P_PANEL = {'#': '#a8743f', 'p': '#f4e9d2', 's': 'rgba(138,106,69,.35)'}
P_BTN = {'#': '#7a4f2b', 'h': '#fffaf0', 'w': '#ffffff', 'a': '#f6ead0', 'b': '#e6d2ab', 's': '#c7a676'}
P_BTN_DOWN = {'#': '#7a4f2b', 'd': '#c7a676', 'b': '#e6d2ab'}
P_PRI = {'#': '#5a3a1e', 'h': '#e2b47e', 'w': '#f6dcb4', 'a': '#c99257', 'b': '#a8743f', 's': '#80532a'}
P_PRI_DOWN = {'#': '#5a3a1e', 'd': '#80532a', 'b': '#a8743f'}
P_SLOT = {'d': '#b49a72', 'g': '#dccaa6', 'l': '#fbf3df'}
P_ROW = {'#': '#e9d8b4', 'p': '#e9d8b4'}

ring = lambda d, y: '#' if d > 0.86 else ('a' if y < 0.5 else 'b')
RING_PAL = {'#': 'rgba(90,58,30,.8)', 'a': 'rgba(246,234,208,.72)', 'b': 'rgba(230,210,171,.72)'}
RING_DOWN = {'#': 'rgba(90,58,30,.8)', 'a': 'rgba(199,166,118,.85)', 'b': 'rgba(230,210,171,.85)'}
pad = lambda d, y: '#' if d > 0.9 else 'a'
PAD_PAL = {'#': 'rgba(255,250,240,.75)', 'a': 'rgba(40,30,15,.22)'}
knob = lambda d, y: 'a'
KNOB_PAL = {'a': 'rgba(255,250,240,.85)'}

css = f"""/* tools/craft/make_ui.py が作る。手でなおさない */
:root{{
--f-panel:{svg(PANEL, P_PANEL)};
--f-btn:{svg(BTN, P_BTN)};
--f-btn-down:{svg(BTN_DOWN, P_BTN_DOWN)};
--f-pri:{svg(BTN, P_PRI)};
--f-pri-down:{svg(BTN_DOWN, P_PRI_DOWN)};
--f-slot:{svg(SLOT, P_SLOT)};
--f-row:{svg([r for r in PANEL[:9]], P_ROW)};
--i-ring:{svg(disc(16, ring), RING_PAL)};
--i-ring-down:{svg(disc(16, ring), RING_DOWN)};
--i-pad:{svg(disc(24, pad), PAD_PAL)};
--i-knob:{svg(disc(9, knob), KNOB_PAL)};
}}
"""
open(OUT, 'w').write(css)
print('wrote', os.path.relpath(OUT), len(css))
