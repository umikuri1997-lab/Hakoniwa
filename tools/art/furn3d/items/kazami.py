# かざみ（kazami）：クォータービューの3D（1マス）。石の台に木の柱・金属の矢（風の向きをさす。4つの向き：前・右・後ろ・左。組み方は handoff3d/wind_objects.py の vane）。
from wind_common import *
ID='kazami';GRAD=True;TONE5=True;DITHER=0;STREAK=(.22,.13);MERGE=0;SZ=(1,1);FRAMES=1;BOTTOM=63
VIEWS=[('kazami',0),('kazami>1',1),('kazami>2',2),('kazami>3',3)]
CENTER=(.5,.5,.3);PBOX=[(.5+sx*.35,.5+sy*.35,z) for sx in(-1,1) for sy in(-1,1) for z in(0,.7)]
def PARTS():return []
def EXTRA(sc):putw(sc,WO.vane)
