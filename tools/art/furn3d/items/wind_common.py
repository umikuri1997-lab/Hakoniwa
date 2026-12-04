# 風の物（kazami・kazaana・kazaanab）の設計図の共通の部分。組み方は tools/art/handoff3d/wind_objects.py（床の中心が原点・南と上が正）。
# 置くマスの左上を (0,0) にそろえるため、まん中を (.5,.5) へずらして Scene に足す。大きさは、組み方の寸法のまま（遊具の SCALE はかけない）。
from ride_common import *
import wind_objects as WO
def putw(sc,make,cx=.5,cy=.5,**kw):
    n0=len(sc.t);m=Model();m.sc=sc;make(m,**kw);d=__import__('numpy').array([cx,cy,0.0])
    for i in range(n0,len(sc.t)):
        a,b,c,col,pid=sc.t[i];sc.t[i]=(a+d,b+d,c+d,col,pid)
def hole_base(m,blocked):
    """くさび石のあいだのすきまから、穴の底がすけないように、石の輪を下にしく"""
    m.lathe([(.24,0),(.44,0),(.44,.12),(.25,.12)],WO.STONE[0],surface="stone")
    WO.hole(m,blocked)
