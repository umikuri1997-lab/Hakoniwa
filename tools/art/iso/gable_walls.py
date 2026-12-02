# 3Dで組んだ壁（windwall3d.py の壁：adobewall・yakiwall・rockwall など）の、屋根の妻（三角の壁）のチップを作る。
# iso_roof.py は、もとの壁のチップ（<壁>:HLR）から妻を作るが、そのチップは、もう chips.js に無い。ここでは、壁の道具（windwall3d.pieces）で、もとの絵を作りなおして使う。
# 使い方：python3 tools/art/iso/gable_walls.py <出力フォルダ> <壁> [<壁>…] [--chips]
import sys,os
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
for p in(os.path.join(A,'iso'),os.path.join(A,'windwall'),os.path.join(A,'bamboowall'),A,os.path.join(A,'..')):sys.path.insert(0,p)
from PIL import Image
import iso_roof as R, windwall3d as WW, bamboowall_art as B
IC=R.IC;res={}
out=sys.argv[1];os.makedirs(out,exist_ok=True)
for wall in [a for a in sys.argv[2:] if not a.startswith('-')]:
    B.TOP,B.FRONT,B.CAP,B.PBODY,B.VS=WW.pieces(wall)
    C2={wall+':HLR':{'g':64,'f':[Image.fromarray(B.part(3))]}}
    top,front=IC.wall_tex(C2,wall)
    for o in('h','v'):
        for t in R.GTYPES:
            for p in(0,1):
                P=R.gable_parts(o,t,p,front,wall)
                if not P:continue
                c=R.crop(R.render(P,outer=False))
                if c:res['iso:%s:gab-%s-%s-%d'%(wall,o,t,p)]=c[:3]
    print('gable',wall,len(res),flush=True)
for k,(im,ax,ay) in res.items():im.save(os.path.join(out,k.replace(':','_')+'.png'))
if '--chips' in sys.argv:IC.to_chips(res);print('chips')
