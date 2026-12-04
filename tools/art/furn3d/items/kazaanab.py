# ふさがった風穴（kazaanab）：クォータービューの3D（1マス）。石の山でふさがった風穴。
from wind_common import *
ID='kazaanab';GRAD=True;TONE5=True;DITHER=0;STREAK=(.22,.13);MERGE=0;SZ=(1,1);FRAMES=1;BOTTOM=63
VIEWS=[('kazaanab',0)]
CENTER=(.5,.5,.1);PBOX=[(.5+sx*.45,.5+sy*.45,z) for sx in(-1,1) for sy in(-1,1) for z in(0,.2)]
def PARTS():return []
def EXTRA(sc):putw(sc,hole_base,blocked=True)
