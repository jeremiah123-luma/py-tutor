import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *; from rig import *
import bpy
out = sys.argv[-1]
sc = setup('#FFD98A', size=900, samples=48, cam=(0, -10.5, 6), aim=(0, 0, 0.9))
a, b, c = Pip(), Pip(), Pip()
a.pose(coil((-1.9, 0, 0), face=-0.25), tongue=1)
b.pose(coil((0.15, 0.5, 0), face=0.0, sway=0.1), happy=1, open=1, pupil=0.75)
c.pose(coil((2.1, 0, 0), face=0.35, nod=0.2), worry=1, pupil=0.4, look=(-0.6, 0.3))
sc.render.filepath = out
import time; t = time.time(); bpy.ops.render.render(write_still=True); print('SECS', time.time() - t)
