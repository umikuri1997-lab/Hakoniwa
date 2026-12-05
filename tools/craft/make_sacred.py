# はこにわクラフトの御神木：ゲームの3Dのモデル（tools/art/models/tripo/sacred_stump.glb）を、5つの段階に分けて craft/sacred/stages.glb に書く。
# 分け方は tools/art/sacred-tree/sacred_tripo.py と同じ：点のつながりで かたまりにして、場所で4つ（LB 育った木・RB 切り株・LF 若木の生えた切り株・RF 芽の出た切り株）。
# 切り株・芽・若葉・若木は、どれも同じ切り株（RB）に、芽（RF の小さなかたまり）・若木（LF の切り株以外）を、切り株の大きさ・場所をそろえてのせる。
# 書く物：stage0 切り株・stage1 芽・stage2 若葉（芽を1.8倍）・stage3 若木・stage4 御神木。足もとが y=0・幹のまん中が x=z=0・大きさは マス（切り株のはば 2.3・木のはば 5.6）。
import os, sys, numpy as np, trimesh
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
GLB = os.path.join(ROOT, 'tools', 'art', 'models', 'tripo', 'sacred_stump.glb')
STUMPW, TREEW, LEAFK = 2.30, 5.60, 1.8
m = trimesh.load(GLB, force='mesh')
v = np.asarray(m.vertices, float); F = np.asarray(m.faces); UV = np.asarray(m.visual.uv, float); mat = m.visual.material
_, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); F2 = inv[F]; n = inv.max() + 1
e = np.concatenate([F2[:, [0, 1]], F2[:, [1, 2]]]); _, lab = cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False); fl = lab[F2[:, 0]]
tex = np.asarray(mat.baseColorTexture.convert('RGB'), float)
def fcol(fi):   # 面の色（テクスチャの色）
    u = UV[F[fi]].mean(1); x = np.clip((u[:, 0] * (tex.shape[1] - 1)).astype(int), 0, tex.shape[1] - 1); y = np.clip(((1 - u[:, 1]) * (tex.shape[0] - 1)).astype(int), 0, tex.shape[0] - 1); return tex[y, x].mean(0)
comps = []
for i in np.unique(fl):
    s = np.where(fl == i)[0]; p = v[F[s]].reshape(-1, 3); c = fcol(s); q = p.mean(0)
    kind = 'glow' if c[0] > 215 and c[1] > 200 else 'leaf' if c[1] > c[0] else 'wood'
    grp = ('L' if q[0] < 0 else 'R') + ('B' if q[2] < 0 else 'F')   # glTF は z が手前
    ext = p.max(0) - p.min(0)
    if grp[0] == 'L' and ext.max() < 0.035: kind = 'glow'
    comps.append(dict(f=s, kind=kind, grp=grp, lo=p.min(0), hi=p.max(0), vol=float(np.prod(ext + 1e-6))))
def faces_of(cs): return np.concatenate([c['f'] for c in cs]) if cs else np.zeros(0, int)
def stump_of(g):   # グループのいちばん大きな木の部分＝切り株
    w = [c for c in comps if c['grp'] == g and c['kind'] == 'wood']; return max(w, key=lambda c: c['vol'])
def rest_of(g):   # 切り株・光のつぶ以外
    st = stump_of(g); return [c for c in comps if c['grp'] == g and c is not st and c['kind'] != 'glow']
def box(cs):
    lo = np.min([c['lo'] for c in cs], 0); hi = np.max([c['hi'] for c in cs], 0); return lo, hi
def sub(idx, M=None):
    ff = F[idx]; vv, ii = np.unique(ff.reshape(-1), return_inverse=True); P = v[vv].copy(); T = UV[vv]
    if M is not None: P = P @ M[0].T + M[1]
    return P, ii.reshape(-1, 3), T
# 基準：RB の切り株の底のまん中・はば
RB = stump_of('RB'); rlo, rhi = RB['lo'], RB['hi']; rc = np.array([(rlo[0] + rhi[0]) / 2, rlo[1], (rlo[2] + rhi[2]) / 2]); rw = max(rhi[0] - rlo[0], rhi[2] - rlo[2])
def mapping(g, k=1.0):   # グループ g の切り株 → RB の切り株 にそろえる変換（拡大 s・移動）
    st = stump_of(g); lo, hi = st['lo'], st['hi']; c = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); w = max(hi[0] - lo[0], hi[2] - lo[2]); s = rw / w
    # x' = s*(x - c) + rc（足もとをそろえる）。k：のせる物だけの拡大（足もとの中心まわり）
    return s, c
def piece(g, k=1.0):
    s, c = mapping(g); idx = faces_of(rest_of(g)); P, I, T = sub(idx)
    P = (P - c) * s * k + rc; return P, I, T
parts = {}
def add(name, plist):
    P = []; I = []; T = []; o = 0
    for p, i, t in plist: P.append(p); I.append(i + o); T.append(t); o += len(p)
    parts[name] = (np.concatenate(P), np.concatenate(I), np.concatenate(T))
rb = sub(RB['f']); 
bud = piece('RF'); sap = piece('LF')
add('stage0', [rb]); add('stage1', [rb, bud]); add('stage2', [rb, piece('RF', LEAFK)]); add('stage3', [rb, sap])
LB = [c for c in comps if c['grp'] == 'LB' and c['kind'] != 'glow']; lo, hi = box(LB); lc = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); lw = max(hi[0] - lo[0], hi[2] - lo[2])
add('stage4', [sub(faces_of(LB))])
# 大きさ（マス）・中心を原点・足もとを0。切り株はば STUMPW・木 TREEW
def fin(name, P, base, w, W):
    s = W / w; return (P - base) * s
scn = trimesh.Scene()
for name in ['stage0', 'stage1', 'stage2', 'stage3']:
    P, I, T = parts[name]; scn.add_geometry(trimesh.Trimesh(vertices=fin(name, P, rc, rw, STUMPW), faces=I, visual=trimesh.visual.TextureVisuals(uv=T, material=mat), process=False), geom_name=name, node_name=name)
P, I, T = parts['stage4']; scn.add_geometry(trimesh.Trimesh(vertices=fin('stage4', P, lc, lw, TREEW), faces=I, visual=trimesh.visual.TextureVisuals(uv=T, material=mat), process=False), geom_name='stage4', node_name='stage4')
out = os.path.join(ROOT, 'craft', 'sacred', 'stages.glb'); os.makedirs(os.path.dirname(out), exist_ok=True); scn.export(out)
for k in parts: print(k, len(parts[k][1]), '面')
print(os.path.getsize(out) // 1024, 'KB', [ (c['grp'], c['kind'], len(c['f'])) for c in comps if c['kind'] != 'glow'][:12])
