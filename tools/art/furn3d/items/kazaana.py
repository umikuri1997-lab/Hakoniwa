# 風穴（kazaana）：クォータービューの3D（1マス）。8つのくさび石で囲った、風がふき出す穴（組み方は handoff3d/wind_objects.py の hole）。
from wind_common import *
ID='kazaana';GRAD=True;TONE5=True;DITHER=0;STREAK=(.22,.13);MERGE=0;SZ=(1,1);FRAMES=1;BOTTOM=63
VIEWS=[('kazaana',0)]
CENTER=(.5,.5,.1);PBOX=[(.5+sx*.45,.5+sy*.45,z) for sx in(-1,1) for sy in(-1,1) for z in(0,.2)]
def PARTS():return []
def EXTRA(sc):putw(sc,hole_base,blocked=False)
