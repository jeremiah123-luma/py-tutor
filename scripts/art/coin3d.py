# A gold >_ coin turning once, 12 frames:  blender -b -P scripts/art/coin3d.py -- <outdir> [size] [samples]
import os, sys, math
args = sys.argv[sys.argv.index('--') + 1:]
OUTDIR, SIZE, SAMP = args[0], args[1] if len(args) > 1 else '200', args[2] if len(args) > 2 else '64'
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'lesson_art.py')).read().split('# ---------- build ----------')[0]
sys.argv = ['x', '--', 'coins', '/tmp/x.png', SIZE, SAMP]; __file__ = os.path.join(here, 'lesson_art.py')
exec(compile(src, __file__, 'exec'))
G = gold()
cyl(0.5, 0.12, (0, 0, 0), (X90, 0, 0), 0.03, 96, mat=G)
for y in (-0.06, 0.06): torus(0.42, 0.045, (0, y, 0), (X90, 0, 0), mat=G)
def bar(a, b, y):
    dx, dz = b[0] - a[0], b[1] - a[1]
    box((math.hypot(dx, dz) + 0.08, 0.05, 0.085), ((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), (0, -math.atan2(dz, dx), 0), 0.02, G)
for y, s in ((-0.075, 1), (0.075, -1)):
    bar((-0.2 * s, 0.15), (-0.03 * s, 0), y); bar((-0.03 * s, 0), (-0.2 * s, -0.15), y); bar((0.05 * s, -0.15), (0.21 * s, -0.15), y)
root = bpy.data.objects.new('root', None); col.objects.link(root)
for o in parts:
    if o.parent is None: o.parent = root
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 1.08
co = bpy.data.objects.new('cam', cam); col.objects.link(co); sc.camera = co; co.location = (0, -8, 0); co.rotation_euler = (X90, 0, 0)
def light(loc, colr, power, size):
    L = bpy.data.lights.new('l', 'AREA'); L.energy = power; L.color = colr[:3]; L.size = size
    o = bpy.data.objects.new('l', L); col.objects.link(o); o.location = loc; o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
light((-1.6, -2.4, 2.2), (1, 1, 1, 1), 110, 1.4); light((2.4, -1.4, -0.6), HOT, 60, 2); light((0.4, 1.6, 2.4), VIOLET, 120, 2)
for f in range(12):
    root.rotation_euler = Euler((math.radians(10), 0, f / 12 * math.tau)); sc.render.filepath = os.path.join(OUTDIR, f'coin-{f}.png'); bpy.ops.render.render(write_still=True)
