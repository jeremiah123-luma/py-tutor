# The reward chest, in the same chrome as the lesson art: four levels, and the lid swinging open frame by frame.
#   blender -b -P scripts/art/chest3d.py -- <outdir> [size] [samples] [levels] [frames]
# Writes <outdir>/chest-<level>-<frame>.png, all framed the same so they can be swapped in place.
import os, sys, math
args = sys.argv[sys.argv.index('--') + 1:]
OUTDIR, SIZE, SAMP = args[0], args[1] if len(args) > 1 else '600', args[2] if len(args) > 2 else '96'
LEVELS = [int(x) for x in (args[3] if len(args) > 3 else '0,1,2,3').split(',')]
SWING = [0, 9, 24, 43, 62, 78, 92, 100]
FRAMES = [int(x) for x in (args[4] if len(args) > 4 else '0,1,2,3,4,5,6,7').split(',')]
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'lesson_art.py')).read().split('# ---------- build ----------')[0]
sys.argv = ['x', '--', 'chestopen', '/tmp/x.png', SIZE, SAMP]
__file__ = os.path.join(here, 'lesson_art.py')
exec(compile(src, __file__, 'exec'))
import bpy

def metal(name, rgb, rough=0.22, glow=0.0, metallic=0.75):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Metallic'].default_value = metallic; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = glow
    return m
G = gold()
BODY = [metal('steel', (0.30, 0.29, 0.42), 0.3), metal('sky', (0.06, 0.32, 0.95), 0.2, 0.12), metal('violet', (0.27, 0.09, 0.93), 0.2, 0.16), MAT]
TRIM = [metal('iron', (0.62, 0.60, 0.74), 0.28), metal('silver', (0.80, 0.90, 1.0), 0.16, 0.12), G, G]
INSIDE = metal('inside', (0.05, 0.02, 0.10), 0.6, metallic=0)

W, D, H, t = 1.9, 1.15, 0.8, 0.12
body, trim = [], []
def add(lst, o): lst.append(o); return o
add(body, box((W, D, t), (0, 0, -H + 0.06), bevel=0.05))
for a in ((W, t, H), (0, -D / 2 + t / 2, -H / 2)), ((W, t, H), (0, D / 2 - t / 2, -H / 2)), ((t, D, H), (-W / 2 + t / 2, 0, -H / 2)), ((t, D, H), (W / 2 - t / 2, 0, -H / 2)):
    add(body, box(a[0], a[1], bevel=0.05))
box((W - 2 * t, D - 2 * t, 0.02), (0, 0, -H + 0.2), bevel=0, mat=INSIDE)
# a hollow barrel lid: outer shell, inner shell and two end caps
n, r = 32, D / 2
def arch(g, y0): return [(r - g * math.cos(math.pi * i / n), 0.78 * g * math.sin(math.pi * i / n) + y0) for i in range(n + 1)]
shell = [(0, 0)] + arch(r, 0.1) + [(D, 0)] + [(D - t, 0)] + arch(r - t, 0.1)[::-1] + [(t, 0)]
lidparts = [add(body, prism(shell, W, bevel=0.03))]
for x in (-W / 2 + t / 2, W / 2 - t / 2): lidparts.append(add(body, prism([(0.02, 0)] + arch(r - 0.02, 0.1) + [(D - 0.02, 0)], t, (0, 0, x), bevel=0.02)))
band = [(-0.05, -0.01)] + arch(r + 0.055, 0.1) + [(D + 0.05, -0.01), (D - 0.02, -0.01)] + arch(r - 0.02, 0.1)[::-1] + [(0.02, -0.01)]
for x in (-0.62, 0.62): lidparts.append(add(trim, prism(band, 0.18, (0, 0, x), bevel=0.025)))
hinge = bpy.data.objects.new('hinge', None); col.objects.link(hinge); hinge.location = (0, D / 2, 0.02)
turn = bpy.data.objects.new('turn', None); col.objects.link(turn); turn.parent = hinge; turn.rotation_euler = Euler((X90, 0, -X90))
for o in lidparts: o.parent = turn
parts.append(hinge)
for x in (-0.62, 0.62):
    add(trim, box((0.18, 0.1, H + 0.05), (x, -D / 2, -H / 2), bevel=0.035))
    add(trim, box((0.18, D + 0.06, 0.08), (x, 0, -H), bevel=0.03))
for s in (-1, 1): add(trim, box((W + 0.05, 0.09, 0.1), (0, s * D / 2, -0.03), bevel=0.035))
for s in (-1, 1): add(trim, box((0.09, D + 0.05, 0.1), (s * W / 2, 0, -0.03), bevel=0.035))
# the lock is our >_ mark
add(trim, box((0.46, 0.12, 0.42), (0, -D / 2 - 0.06, -0.22), bevel=0.09))
def bar(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    box((math.hypot(dx, dz) + 0.05, 0.05, 0.055), ((a[0] + b[0]) / 2, -D / 2 - 0.125, (a[1] + b[1]) / 2), (0, -math.atan2(dz, dx), 0), 0.022, DARK)
bar((-0.13, -0.13), (-0.02, -0.22)); bar((-0.02, -0.22), (-0.13, -0.31)); bar((0.03, -0.31), (0.14, -0.31))
for i in range(46):
    cyl(0.17, 0.06, (rnd.uniform(-0.68, 0.68), rnd.uniform(-0.32, 0.32), -0.3 + rnd.uniform(0, 0.24)), (rnd.uniform(-0.55, 0.55), rnd.uniform(-0.55, 0.55), 0), 0.018, 40, mat=G)

root = bpy.data.objects.new('root', None); col.objects.link(root)
for o in parts:
    if o.parent is None: o.parent = root
root.rotation_euler = Euler([math.radians(d) for d in (22, 0, 24)])
def bounds():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in col.all_objects:
        if o.type == 'MESH': e = o.evaluated_get(dg); pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
    return pts
pts = []
for d in SWING: hinge.rotation_euler = Euler((math.radians(-d), 0, 0)); pts += bounds()
lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
mid = (lo + hi) / 2; span = max(hi.x - lo.x, hi.z - lo.z) * 1.06
sc.render.resolution_x = sc.render.resolution_y = RES
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = span
co = bpy.data.objects.new('cam', cam); col.objects.link(co); sc.camera = co
co.location = (mid.x, mid.y - 12, mid.z); co.rotation_euler = (X90, 0, 0)
def light(loc, colr, power, size):
    L = bpy.data.lights.new('l', 'AREA'); L.energy = power; L.color = colr[:3]; L.size = size
    o = bpy.data.objects.new('l', L); col.objects.link(o); o.location = mid + Vector(loc) * span
    o.rotation_euler = (mid - o.location).to_track_quat('-Z', 'Y').to_euler()
k = span * span
light((-1.6, -2.4, 2.2), (1, 1, 1, 1), 90 * k, 1.2 * span); light((2.4, -1.0, -0.6), HOT, 110 * k, 2 * span)
light((-2.2, -0.6, -1.8), SKY, 120 * k, 2 * span); light((0.4, 1.6, 2.4), VIOLET, 170 * k, 2 * span)
P = bpy.data.lights.new('inner', 'POINT'); P.color = (1, 0.72, 0.25); P.shadow_soft_size = 0.25
po = bpy.data.objects.new('inner', P); col.objects.link(po); po.parent = root; po.location = (0, 0, 0.12)
for lv in LEVELS:
    for lst, mat in ((body, BODY[lv]), (trim, TRIM[lv])):
        for o in lst: o.data.materials.clear(); o.data.materials.append(mat)
    for f in FRAMES:
        hinge.rotation_euler = Euler((math.radians(-SWING[f]), 0, 0)); P.energy = 34 * min(1, SWING[f] / 60)
        sc.render.filepath = os.path.join(OUTDIR, f'chest-{lv}-{f}.png'); bpy.ops.render.render(write_still=True)
