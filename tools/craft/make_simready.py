# NVIDIA SimReady Assets（CC-BY-4.0）の USD を、ゲーム用の小さい GLB にする。
# 使い方: python3 -I make_simready.py <取ってきたフォルダ> <物の名前> <出力.glb> <目の数（三角形）>
# 色の絵は 256px の jpg にちぢめる。向きは Z上→Y上。大きさはメートルのまま。
import io, re, sys, numpy as np, trimesh, fast_simplification
from PIL import Image
from pxr import Usd, UsdGeom, UsdShade, Gf
root, name, out, tris = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
import glob
usd = [p for p in glob.glob(f'{root}/{name}/simready_usd/sm_*.usd*')][0]
st = Usd.Stage.Open(usd, Usd.Stage.LoadAll)
mpu = UsdGeom.GetStageMetersPerUnit(st)
cache = UsdGeom.XformCache()
parts = []
for p in st.Traverse(Usd.TraverseInstanceProxies()):
    if not p.IsA(UsdGeom.Mesh): continue
    m = UsdGeom.Mesh(p)
    fc = np.array(m.GetFaceVertexCountsAttr().Get()); fi = np.array(m.GetFaceVertexIndicesAttr().Get())
    pts = np.array(m.GetPointsAttr().Get(), dtype=float)
    M = np.array(cache.GetLocalToWorldTransform(p)).T
    pts = (np.c_[pts, np.ones(len(pts))] @ M.T)[:, :3] * mpu
    pts = np.c_[pts[:, 0], pts[:, 2], -pts[:, 1]]
    f = []; k = 0
    for c in fc:
        for j in range(1, c - 1): f.append((fi[k], fi[k + j], fi[k + j + 1]))
        k += c
    f = np.array(f)
    uvs = np.zeros((len(pts), 2))
    pv = UsdGeom.PrimvarsAPI(p).GetPrimvar('st')
    if pv:
        v = np.array(pv.Get()); idx = pv.GetIndices()
        if len(v) == len(fi) or idx:
            vi = np.array(idx) if idx else np.arange(len(v))
            if len(vi) == len(fi): uvs[fi] = v[vi]            # 角ごと→点ごと（つなぎ目は1つにする）
        elif len(v) == len(pts): uvs = v
    mat = UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
    mname = mat.GetPath().name if mat else ''
    tex = None
    if mat:
        for q in st.Traverse(Usd.TraverseInstanceProxies()):
            pass
        sh = mat.GetPrim()
        for s in Usd.PrimRange(sh, Usd.TraverseInstanceProxies()):
            a = s.GetAttribute('inputs:diffuse_texture') or s.GetAttribute('inputs:file')
            if a and a.Get() and '_alb' in str(a.Get().path): tex = a.Get().resolvedPath or a.Get().path; break
    col = [200, 200, 200]
    if tex:
        try:
            im = Image.open(tex).convert('RGB'); col = list(np.array(im.resize((8, 8))).reshape(-1, 3).mean(0).astype(int))
            im = im.resize((256, 256), Image.LANCZOS)
        except Exception as e: im = None
    else: im = None
    parts.append((pts, f, uvs, im, mname, col))
print('材料', [(q[4], len(q[1])) for q in parts])
meshes = []
total = sum(len(q[1]) for q in parts)
for pts, f, uvs, im, mname, col in parts:
    n = max(60, int(tris * len(f) / total))
    if len(f) > n:
        v2, f2 = fast_simplification.simplify(pts.astype(np.float32), f.astype(np.int32), target_reduction=1 - n / len(f))
        # 絵の座標は、近い点から取りなおす
        from scipy.spatial import cKDTree
        d, i = cKDTree(pts).query(v2); uvs = uvs[i]; pts, f = v2, f2
    mesh = trimesh.Trimesh(pts, f, process=False)
    if im is not None:
        mesh.visual = trimesh.visual.TextureVisuals(uv=uvs * [1, -1] + [0, 1] if False else uvs, material=trimesh.visual.material.PBRMaterial(baseColorTexture=im, metallicFactor=0, roughnessFactor=0.9, name=mname))
    else:
        mesh.visual = trimesh.visual.ColorVisuals(mesh, face_colors=np.array(col + [255], dtype=np.uint8))
    meshes.append(mesh)
sc = trimesh.Scene()
for i, m in enumerate(meshes): sc.add_geometry(m, node_name=f'{parts[i][4] or "m"}')
b = sc.bounds; print('大きさ(m)', (b[1] - b[0]).round(3), '三角形', sum(len(m.faces) for m in meshes))
sc.export(out)
