# はこにわクラフトの家具の形：はこにわぐらしの家具の3Dの設計図（tools/art/furn3d/items/<id>.py・木箱は tools/art/crate3d）を、
# そのまま三角形にして craft/furn/<id>.json に書き出す。ドット絵に写す前の、同じ3Dの形（スキル model3d-pixel の設計図）。
# 使い方：python3 tools/craft/make_furn.py [id ...]（なければ IDS ぜんぶ）
# 書き出す物：{"v":[x,y,z,...]（1000倍の整数。three.js の向き：x＝東・y＝上・z＝南。置くマスの左上・地面が0）, "c":[三角形ごとの色の番号], "p":[[r,g,b,はる絵＋材質],...]}
import sys,os,json
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.join(HERE,'..','..');ART=os.path.join(ROOT,'tools','art')
sys.path.insert(0,os.path.join(ART,'furn3d'));sys.path.insert(0,os.path.join(ART,'furn3d','items'));sys.path.insert(0,os.path.join(ART,'crate3d'))
import furn3d as F
IDS=['wbench','crate','matyard','bed','loom','chair','table','taru','stool','bench','campfire','torch',
     'pouf','achair','ltable','tub','cooktable','sink','niguruma','kabebukuro','asabukuro','makidana','monstera','shelf1','wshelf','signpost','noren','parasol','slide','sandbox','seesaw','dtable','yorubed','composter','jar','swing','temple']
def tris(iid):
    if iid=='temple':
        import temple,types;M=types.SimpleNamespace(PARTS=lambda:temple.PARTS_T(False))   # 神殿は部品の表だけ（建てる形）
    elif iid=='crate':
        import crate_parts,types;M=types.SimpleNamespace(PARTS=crate_parts.parts)   # 木箱は部品の表だけ（crate3d.py は写す道具）
    else:
        M=F.load(iid)
        if hasattr(M,'FR'):M.FR=0   # 動く物は1コマめ
    sc,_=F.scene(M,0)
    return sc
# はる絵の種類（furn3d.scene の Tex の span・flow で見分ける）→ 0 なし・1 木目・2 石・3 しっくい・4 金属・5 木の皮。材質 'metal'・'glass' などは +10・+20
def texk(t):
    if t is None:return 0
    return {(2.0,10):1,(1.0,2):2,(0.5,1):2,(2.0,3):3,(1.0,3):4}.get((t.span,t.flow),5)
MATK={'metal':10,'shinym':10,'glass':20,'glassc':20,'gwater':20,'clear':20,'flat':30}
SHIFT={'temple':(1.0,1.3)}   # 神殿は、像のマスの左上が (0,0) の設計図。まわりをふくむ 3×2 の左上が (0,0) になるようずらす
def run(iid):
    sc=tris(iid);T=sc.t;pal={};V=[];C=[]
    sx,sy=SHIFT.get(iid,(0,0))
    for a,b,c,col,pid in T:
        k=tuple(int(round(x)) for x in col[:3])+(texk(sc.tx.get(pid))+MATK.get(sc.mt.get(pid),0),)
        if k not in pal:pal[k]=len(pal)
        for p in(a,b,c):V+= [int(round((p[0]+sx)*1000)),int(round(p[2]*1000)),int(round((p[1]+sy)*1000))]
        C.append(pal[k])
    out={'v':V,'c':C,'p':[list(k) for k in pal]}   # p：[r,g,b,はる絵＋材質]
    with open(os.path.join(ROOT,'craft','furn',iid+'.json'),'w') as f:json.dump(out,f,separators=(',',':'))
    print(iid,len(C),'三角形',len(pal),'色')
for iid in sys.argv[1:] or IDS:run(iid)
# はる絵（木目・石・しっくい・金属）：明るさのちがいだけを 256×256 の1まいの4つの色の所（R 木目・G 石・B しっくい・A 金属）に。128 がもとの色（もとは CC0。tools/art/textures/README.md）
def grain():
    import numpy as np
    from PIL import Image
    ch=[]
    for k,amp in(('wood049',2.2),('rock030',1.6),('plaster001',2.5),('metal032',1.6)):
        im=Image.open(os.path.join(ART,'textures',k+'.png')).convert('L').resize((256,256),Image.BOX)
        a=np.asarray(im,float);a=128+(a-a.mean())*amp;ch.append(np.clip(a,0,255).astype(np.uint8))
    Image.fromarray(np.stack(ch,-1),'RGBA').save(os.path.join(ROOT,'craft','tex','fgrain.png'));print('fgrain.png')
if not sys.argv[1:]:grain()
