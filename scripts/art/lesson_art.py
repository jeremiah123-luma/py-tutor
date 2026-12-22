# Lesson art for py-tutor: chunky chrome objects and code glyphs in our violet / pink / sky, on a clear background.
# Render one piece:   blender -b -P scripts/art/lesson_art.py -- <piece> <out.png> [size] [samples]
#   <piece> is an object name from OBJECTS below (key, folder, gear, ...) or "glyph:<text>" for 3D code text.
# Render them all with scripts/art/render_all.sh.
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Euler, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PIECE = argv[0] if argv else 'key'
OUT = argv[1] if len(argv) > 1 else '/tmp/piece.png'
RES = int(argv[2]) if len(argv) > 2 else 640
SAMPLES = int(argv[3]) if len(argv) > 3 else 96
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, 'fonts', 'GeistMono-Bold.ttf')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection
rnd = random.Random(PIECE)

# ---------- render ----------
sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('GPU not available, using CPU', e)
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = RES
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'

# py-tutor's palette, as linear colour
def lin(hex_):
    def f(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    h = hex_.lstrip('#')
    return (f(int(h[0:2], 16)), f(int(h[2:4], 16)), f(int(h[4:6], 16)), 1)

VIOLET, LILAC, PINK, SKY, PERI, ROSE = lin('#A78BFA'), lin('#C4B5FD'), lin('#F9A8D4'), lin('#93C5FD'), lin('#A5B4FC'), lin('#FBCFE8')
HOT = lin('#EC4899')   # deeper pink and violet: the shadow side of the same colours
DEEP = lin('#4C1D95')  # a darker violet, only for the shadow side of the chrome
INK = (0.004, 0.004, 0.006, 1)

def ramp(nt, stops):
    n = nt.nodes.new('ShaderNodeValToRGB')
    cr = n.color_ramp
    cr.interpolation = 'B_SPLINE'
    while len(cr.elements) > 1:
        cr.elements.remove(cr.elements[-1])
    cr.elements[0].position, cr.elements[0].color = stops[0]
    for p, c in stops[1:]:
        e = cr.elements.new(p)
        e.color = c
    return n

# ---------- world: only seen in reflections. Bands of our colours with dark gaps, so the chrome has contrast ----------
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
nt = w.node_tree
bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
tc = nt.nodes.new('ShaderNodeTexCoord')
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 1.15
noise.inputs['Detail'].default_value = 1.5
noise.inputs['Distortion'].default_value = 1.6
nt.links.new(tc.outputs['Generated'], noise.inputs['Vector'])
wr = ramp(nt, [(0.0, INK), (0.28, INK), (0.38, DEEP), (0.46, VIOLET), (0.52, PINK), (0.58, INK), (0.64, SKY), (0.72, DEEP), (0.80, INK), (0.90, HOT), (1.0, VIOLET)])
nt.links.new(noise.outputs['Fac'], wr.inputs['Fac'])
nt.links.new(wr.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.9

# ---------- the chrome ----------
def chrome(name='chrome', shift=0.0, rough=0.24):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.42
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.5; nz.inputs['Detail'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1.6
    nt.links.new(nz.outputs['Fac'], mul.inputs[0])
    nt.links.new(lw.outputs['Facing'], add.inputs[0]); nt.links.new(mul.outputs[0], add.inputs[1])
    off = nt.nodes.new('ShaderNodeMath'); off.operation = 'ADD'; off.inputs[1].default_value = shift
    nt.links.new(add.outputs[0], off.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'
    nt.links.new(off.outputs[0], fr.inputs[0])
    cr = ramp(nt, [(0.0, PINK), (0.18, VIOLET), (0.36, SKY), (0.52, DEEP), (0.68, HOT), (0.84, LILAC), (1.0, PINK)])
    nt.links.new(fr.outputs[0], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = 1.0
    bsdf.inputs['Roughness'].default_value = rough
    return m

def dark():
    m = bpy.data.materials.new('dark'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.012, 0.01, 0.02, 1)
    b.inputs['Roughness'].default_value = 0.35
    return m

MAT = chrome(shift=rnd.random())
DARK = dark()
parts = []

# ---------- little modelling kit ----------
def finish(o, mat=None, bevel=0.06, smooth=True, subsurf=0):
    o.data.materials.append(mat or MAT)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = 5; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    if subsurf:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = subsurf
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    parts.append(o)
    return o

def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    return o

def place(o, loc, rot, scale):
    o.location = loc; o.rotation_euler = Euler(rot); o.scale = scale
    return o

def box(size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.08, mat=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    return finish(place(mesh_obj('box', bm), loc, rot, size), mat, bevel)

def cyl(r=0.5, h=1, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.05, seg=64, mat=None, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return finish(place(mesh_obj('cyl', bm), loc, rot, (1, 1, 1)), mat, bevel)

def ball(r=0.5, loc=(0, 0, 0), mat=None, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r)
    return finish(place(mesh_obj('ball', bm), loc, (0, 0, 0), scale), mat, 0)

def torus(R=0.6, r=0.14, loc=(0, 0, 0), rot=(0, 0, 0), arc=360, mat=None, start=0):
    # a ring (or part of one) in the XY plane, built as a swept circle with round ends
    bm = bmesh.new()
    n = max(8, int(64 * arc / 360)); m = 20
    rings = []
    for i in range(n + (0 if arc == 360 else 1)):
        a = math.radians(start) + math.radians(arc) * i / n
        c = Vector((math.cos(a) * R, math.sin(a) * R, 0)); out = c.normalized()
        rings.append([bm.verts.new(c + out * (math.cos(2 * math.pi * j / m) * r) + Vector((0, 0, math.sin(2 * math.pi * j / m) * r))) for j in range(m)])
    cnt = len(rings)
    for i in range(cnt if arc == 360 else cnt - 1):
        a, b = rings[i], rings[(i + 1) % cnt]
        for j in range(m):
            bm.faces.new((a[j], a[(j + 1) % m], b[(j + 1) % m], b[j]))
    o = finish(place(mesh_obj('torus', bm), loc, rot, (1, 1, 1)), mat, 0)
    if arc != 360:  # round caps
        for a in (math.radians(start), math.radians(start + arc)):
            cap = ball(r, (0, 0, 0), mat)
            cap.parent = o; cap.location = (math.cos(a) * R, math.sin(a) * R, 0)
    return o

def cone(r=0.3, h=0.6, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.04):
    return cyl(r, h, loc, rot, bevel, 48, mat, r2=0.0001)

def prism(points, depth=0.3, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.06, mat=None):
    # a flat outline (list of (x, y)) pushed out along Z
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, -depth / 2)) for x, y in points]
    hi = [bm.verts.new((x, y, depth / 2)) for x, y in points]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    k = len(points)
    for i in range(k):
        bm.faces.new((lo[i], lo[(i + 1) % k], hi[(i + 1) % k], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(place(mesh_obj('prism', bm), loc, rot, (1, 1, 1)), mat, bevel)

def text(body, extrude=0.1, bevel=0.016, loc=(0, 0, 0), rot=(0, 0, 0), size=1.0, mat=None):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body
    cu.font = bpy.data.fonts.load(FONT)
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.size = size; cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = 6
    cu.space_character = 1.0
    tmp = bpy.data.objects.new('text', cu); col.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    o = bpy.data.objects.new('text', me); col.objects.link(o)
    place(o, loc, rot, (1, 1, 1))
    return finish(o, mat, 0)

X90 = math.radians(90)

# ---------- the objects. Each is built facing the camera (camera looks along +Y; X is right, Z is up) ----------
def o_key():
    torus(0.42, 0.13, (-0.75, 0, 0), (X90, 0, 0))
    cyl(0.1, 1.5, (0.35, 0, 0), (0, X90, 0), 0.03)
    box((0.16, 0.18, 0.34), (0.75, 0, -0.22), bevel=0.04)
    box((0.16, 0.18, 0.24), (1.0, 0, -0.17), bevel=0.04)

def o_padlock():
    box((1.3, 0.5, 1.0), (0, 0, -0.35), bevel=0.16)
    torus(0.38, 0.11, (0, 0, 0.15), (X90, 0, 0), arc=180)
    cyl(0.11, 0.3, (-0.38, 0, 0.1), bevel=0)
    cyl(0.11, 0.3, (0.38, 0, 0.1), bevel=0)
    cyl(0.13, 0.1, (0, -0.26, -0.27), (X90, 0, 0), 0.02, mat=DARK)
    box((0.1, 0.1, 0.3), (0, -0.26, -0.45), bevel=0.03, mat=DARK)

def o_folder():
    box((1.7, 0.16, 1.15), (0, 0.1, 0), bevel=0.07)
    box((0.7, 0.16, 0.3), (-0.5, 0.1, 0.62), bevel=0.07)
    box((1.7, 0.14, 1.0), (0, -0.12, -0.08), (math.radians(-9), 0, 0), bevel=0.07)

def o_page():
    box((1.25, 0.1, 1.6), bevel=0.06)
    for i, wdt in enumerate((0.85, 0.85, 0.6, 0.85, 0.45)):
        box((wdt, 0.06, 0.09), (-0.425 + wdt / 2 - 0.0, -0.07, 0.5 - i * 0.25), bevel=0.03, mat=DARK)

def o_box():
    t = 0.1
    box((1.3, 1.3, t), (0, 0, -0.6), bevel=0.04)
    for sx, sy, lx, ly in ((1.3, t, 0, -0.6), (1.3, t, 0, 0.6), (t, 1.3, -0.6, 0), (t, 1.3, 0.6, 0)):
        box((sx, sy, 1.2), (lx, ly, 0), bevel=0.04)
    box((0.55, t, 0.3), (0, -0.67, 0.05), bevel=0.03, mat=DARK)  # the label on the front

def o_tag():
    pts = [(-0.9, 0), (-0.45, 0.5), (0.9, 0.5), (0.9, -0.5), (-0.45, -0.5)]
    prism(pts, 0.16, rot=(X90, 0, 0), bevel=0.07)
    torus(0.13, 0.05, (-0.52, -0.02, 0), (X90, 0, 0), mat=DARK)
    torus(0.45, 0.035, (-0.95, 0, 0.1), (X90, 0, 0), arc=250)

def o_loop():
    # a ring in the XZ plane with a gap, and an arrowhead that follows the ring round
    torus(0.75, 0.15, rot=(X90, 0, 0), arc=285, start=60)
    a = math.radians(345)
    cone(0.36, 0.62, (math.cos(a) * 0.75 - math.sin(a) * 0.2, 0, math.sin(a) * 0.75 + math.cos(a) * 0.2), (0, -a, 0))

def o_fork():
    cyl(0.12, 0.9, (0, 0, -0.65), bevel=0)
    for s in (-1, 1):
        cyl(0.12, 1.0, (s * 0.38, 0, 0.12), (0, s * math.radians(48), 0), bevel=0)
        cone(0.28, 0.48, (s * 0.84, 0, 0.53), (0, s * math.radians(48), 0))
    ball(0.17, (0, 0, -0.2))

def o_gear():
    cyl(0.62, 0.3, rot=(X90, 0, 0), bevel=0.04)
    for i in range(8):
        a = 2 * math.pi * i / 8
        box((0.3, 0.3, 0.3), (math.cos(a) * 0.72, 0, math.sin(a) * 0.72), (0, -a, 0), bevel=0.05)
    cyl(0.24, 0.34, rot=(X90, 0, 0), bevel=0.03, mat=DARK)

def o_magnifier():
    torus(0.55, 0.12, (-0.2, 0, 0.25), (X90, 0, 0))
    cyl(0.5, 0.04, (-0.2, 0.02, 0.25), (X90, 0, 0), 0, mat=DARK)
    cyl(0.12, 0.85, (0.52, 0, -0.5), (0, math.radians(-45), 0), 0.04)

def o_dice():
    box((1.2, 1.2, 1.2), bevel=0.2)
    def pip(p):
        ball(0.11, p, DARK)
    for x, z in ((-0.3, 0.3), (0.3, -0.3), (0, 0)):
        pip((x, -0.6, z))
    for x, y in ((-0.3, -0.3), (0.3, 0.3), (-0.3, 0.3), (0.3, -0.3)):
        pip((x, y, 0.6))
    for y, z in ((-0.3, 0.3), (0.3, -0.3)):
        pip((0.6, y, z))

def o_pencil():
    cyl(0.2, 1.5, (0, 0, 0.15), bevel=0.02, seg=6)
    cone(0.2, 0.45, (0, 0, -0.82), (math.pi, 0, 0), bevel=0)
    cone(0.075, 0.17, (0, 0, -0.965), (math.pi, 0, 0), mat=DARK, bevel=0)
    cyl(0.21, 0.14, (0, 0, 0.95), bevel=0.02, mat=DARK)
    cyl(0.2, 0.22, (0, 0, 1.1), bevel=0.07)

def o_beads():
    for i in range(4):
        box((0.5, 0.5, 0.5), (-0.9 + i * 0.6, 0, 0), (0, 0, 0), bevel=0.12)
    cyl(0.05, 2.5, rot=(0, X90, 0), bevel=0, mat=DARK)

def o_nest():
    # three square frames, one inside the next
    for i, sz in enumerate((1.7, 1.1, 0.5)):
        t = 0.17 - i * 0.02; y = 0.28 - i * 0.28
        if i == 2:
            box((sz, 0.3, sz), (0, y, 0), bevel=0.12)
            continue
        for sx, sz_, lx, lz in ((sz, t, 0, sz / 2 - t / 2), (sz, t, 0, -sz / 2 + t / 2), (t, sz, -sz / 2 + t / 2, 0), (t, sz, sz / 2 - t / 2, 0)):
            box((sx, 0.3, sz_), (lx, y, lz), bevel=0.06)

def o_bubble():
    box((1.6, 0.4, 1.0), (0, 0, 0.15), bevel=0.3)
    prism([(-0.25, 0), (0.25, 0), (-0.3, -0.5)], 0.3, (-0.25, 0, -0.33), (X90, 0, 0), 0.06)
    for i in range(3):
        ball(0.09, (-0.4 + i * 0.4, -0.22, 0.15), DARK)

def o_stop():
    pts = [(math.cos(math.radians(22.5 + 45 * i)) * 0.8, math.sin(math.radians(22.5 + 45 * i)) * 0.8) for i in range(8)]
    prism(pts, 0.26, rot=(X90, 0, 0), bevel=0.07)
    box((0.85, 0.1, 0.2), (0, -0.14, 0), bevel=0.05, mat=DARK)

def o_coins():
    for i in range(4):
        cyl(0.55, 0.16, (rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05), -0.45 + i * 0.2), bevel=0.05)
    cyl(0.55, 0.16, (0.72, 0, -0.1), (X90 * 0.9, 0, math.radians(20)), bevel=0.05)

def o_plus():
    box((1.4, 0.4, 0.42), bevel=0.12)
    box((0.42, 0.4, 1.4), bevel=0.12)

def o_check():
    pts = [(-0.75, 0.05), (-0.45, 0.35), (-0.15, 0.05), (0.55, 0.75), (0.85, 0.45), (-0.15, -0.55)]
    prism(pts, 0.32, rot=(X90, 0, 0), bevel=0.09)

def o_sparkle():
    def star(R, r, loc, d):
        pts = []
        for i in range(8):
            a = math.pi / 4 * i + math.pi / 2
            q = R if i % 2 == 0 else r
            pts.append((math.cos(a) * q, math.sin(a) * q))
        prism(pts, d, loc, (X90, 0, 0), 0.05)
    star(0.85, 0.24, (-0.15, 0, -0.1), 0.3)
    star(0.42, 0.12, (0.72, 0, 0.62), 0.2)

def o_pie():
    pts = [(0, 0)] + [(math.cos(math.radians(a)) * 0.85, math.sin(math.radians(a)) * 0.85) for a in range(0, 301, 6)]
    prism(pts, 0.3, rot=(math.radians(70), 0, math.radians(-150)), bevel=0.05)
    wedge = [(0, 0)] + [(math.cos(math.radians(a)) * 0.85, math.sin(math.radians(a)) * 0.85) for a in range(306, 355, 6)]
    prism(wedge, 0.3, (0.18, -0.1, 0.16), (math.radians(70), 0, math.radians(-150)), bevel=0.05)

def o_link():
    torus(0.5, 0.13, (-0.38, 0, 0), (X90, 0, 0)).scale = (1.25, 1, 1)
    torus(0.5, 0.13, (0.38, 0, 0), (math.radians(20), 0, 0)).scale = (1.25, 1, 1)

def o_stairs():
    for i in range(4):
        box((0.42, 0.7, 0.3 + i * 0.3), (-0.63 + i * 0.42, 0, -0.45 + i * 0.15), bevel=0.05)

def o_copies():
    for i, (x, z, s) in enumerate(((-0.55, 0.3, 0.7), (0.45, 0.45, 0.55), (0.1, -0.5, 0.62))):
        box((s, s, s), (x, i * 0.2 - 0.2, z), (0.3 * i, 0.4, 0.2 * i), bevel=0.14)

def o_return():
    # out along the top, round the bend, and back with an arrowhead
    cyl(0.12, 1.0, (0.05, 0, 0.36), (0, X90, 0), bevel=0)
    ball(0.12, (-0.45, 0, 0.36))
    torus(0.36, 0.12, (0.55, 0, 0), (X90, 0, 0), arc=180, start=-90)
    cyl(0.12, 0.75, (0.18, 0, -0.36), (0, X90, 0), bevel=0)
    cone(0.32, 0.56, (-0.42, 0, -0.36), (0, -X90, 0))

# ---------- objects for the rest of the app (score screens, Home cards, sign-in) ----------
def o_stopwatch():
    cyl(0.72, 0.3, (0, 0, -0.12), (X90, 0, 0), bevel=0.07)
    torus(0.72, 0.09, (0, -0.02, -0.12), (X90, 0, 0))
    cyl(0.13, 0.26, (0, 0, 0.72), bevel=0.04)
    torus(0.17, 0.05, (0, 0, 0.98), (X90, 0, 0))
    cyl(0.09, 0.2, (0.6, 0, 0.5), (0, math.radians(45), 0), bevel=0.03)
    box((0.09, 0.06, 0.52), (0.13, -0.19, 0.09), (0, math.radians(30), 0), bevel=0.03, mat=DARK)
    ball(0.1, (0, -0.17, -0.12), DARK)

def o_eye():
    up = [(math.cos(math.radians(a)) * 1.0, math.sin(math.radians(a)) * 1.0 - 0.62) for a in range(142, 37, -6)]
    pts = up + [(x, -y) for x, y in reversed(up)]
    prism(pts, 0.3, rot=(X90, 0, 0), bevel=0.08)
    ball(0.33, (0, -0.1, 0), DARK)
    ball(0.1, (0.1, -0.4, 0.1))

def o_trophy():
    cyl(0.28, 0.72, (0, 0, 0.32), bevel=0.06, r2=0.6)
    torus(0.26, 0.07, (0.4, 0, 0.36), (X90, 0, 0), arc=210, start=-115)
    torus(0.26, 0.07, (-0.4, 0, 0.36), (X90, 0, 0), arc=210, start=85)
    cyl(0.09, 0.36, (0, 0, -0.2), bevel=0.02)
    cyl(0.36, 0.14, (0, 0, -0.42), bevel=0.05)
    box((0.95, 0.7, 0.2), (0, 0, -0.6), bevel=0.06)

def o_star():
    pts = []
    for i in range(10):
        a = math.pi / 5 * i + math.pi / 2
        q = 0.9 if i % 2 == 0 else 0.42
        pts.append((math.cos(a) * q, math.sin(a) * q))
    prism(pts, 0.36, rot=(X90, 0, 0), bevel=0.12)

def o_target():
    torus(0.82, 0.1, rot=(X90, 0, 0))
    torus(0.47, 0.1, rot=(X90, 0, 0))
    ball(0.2)

def tube(a, b, r=0.17):
    # a round bar from a to b (points in the picture plane: x right, z up), with round ends
    a = Vector((a[0], 0, a[1])); b = Vector((b[0], 0, b[1])); d = b - a
    c = cyl(r, d.length, tuple((a + b) / 2), bevel=0)
    c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    ball(r, tuple(a)); ball(r, tuple(b))

def gold():
    m = bpy.data.materials.new('gold'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (1, 0.55, 0.05, 1); b.inputs['Metallic'].default_value = 0.85; b.inputs['Roughness'].default_value = 0.24
    e = b.inputs.get('Emission Color')
    if e: e.default_value = (1, 0.45, 0.03, 1); b.inputs['Emission Strength'].default_value = 0.35
    return m

def chest(open_):
    G = gold(); W, D, H = 1.9, 1.15, 0.8
    if open_:   # an empty tub, so the coins have somewhere to sit
        t = 0.12
        box((W, D, t), (0, 0, -H + 0.06), bevel=0.05)
        box((W, t, H), (0, -D / 2 + t / 2, -H / 2), bevel=0.05); box((W, t, H), (0, D / 2 - t / 2, -H / 2), bevel=0.05)
        box((t, D, H), (-W / 2 + t / 2, 0, -H / 2), bevel=0.05); box((t, D, H), (W / 2 - t / 2, 0, -H / 2), bevel=0.05)
    else:
        box((W, D, H), (0, 0, -H / 2), bevel=0.1)
    # the lid: half a barrel, hinged along the back edge
    n = 28; r = D / 2
    arc = [(r - r * math.cos(math.pi * i / n), 0.72 * r * math.sin(math.pi * i / n) + 0.1) for i in range(n + 1)]
    lid = prism([(0, 0.0)] + arc + [(D, 0.0)], W, bevel=0.05)
    bands = [prism([(-0.04, -0.02)] + [(D / 2 - (r + 0.05) * math.cos(math.pi * i / n), (0.72 * r + 0.05) * math.sin(math.pi * i / n) + 0.1) for i in range(n + 1)] + [(D + 0.04, -0.02)], 0.17, (0, 0, x), bevel=0.03, mat=G) for x in (-0.62, 0.62)]
    hinge = bpy.data.objects.new('hinge', None); col.objects.link(hinge)
    for o in [lid] + bands: o.parent = hinge
    # outline X runs from the back edge to the front, outline Y is up, depth is along the chest
    hinge.rotation_euler = Euler((math.radians(-68) if open_ else 0, 0, 0)); hinge.location = (0, D / 2, 0.02)
    turn = bpy.data.objects.new('turn', None); col.objects.link(turn); turn.parent = hinge
    turn.rotation_euler = Euler((X90, 0, -X90))
    for o in [lid] + bands: o.parent = turn
    parts.append(hinge)
    for x in (-0.62, 0.62): box((0.17, D + 0.08, H + 0.04), (x, 0, -H / 2), bevel=0.04, mat=G) if not open_ else box((0.17, 0.1, H + 0.04), (x, -D / 2, -H / 2), bevel=0.04, mat=G)
    box((0.36, 0.12, 0.42), (0, -D / 2 - 0.05, -0.1 if not open_ else -0.24), bevel=0.05, mat=G)
    cyl(0.055, 0.06, (0, -D / 2 - 0.12, -0.08 if not open_ else -0.22), (X90, 0, 0), 0.01, mat=DARK)
    if open_:
        for i in range(34):
            cyl(0.21, 0.07, (rnd.uniform(-0.68, 0.68), rnd.uniform(-0.3, 0.3), -0.22 + rnd.uniform(0, 0.28)), (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), 0), 0.02, 40, mat=G)

def o_chest(): chest(False)
def o_chestopen(): chest(True)

def o_logo():
    # the py-tutor mark: >_
    tube((-0.8, 0.55), (-0.1, 0.0), 0.23); tube((-0.1, 0.0), (-0.8, -0.55), 0.23)
    tube((0.25, -0.55), (0.85, -0.55), 0.23)

OBJECTS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('o_')}

# ---------- build ----------
if PIECE.startswith('glyph:'):
    text(PIECE[6:], rot=(X90, 0, 0))
    tilt = (math.radians(rnd.uniform(-12, -4)), math.radians(rnd.uniform(-7, 7)), math.radians(rnd.choice((-1, 1)) * rnd.uniform(10, 18)))
elif PIECE in OBJECTS:
    OBJECTS[PIECE]()
    tilt = (math.radians(rnd.uniform(-24, -10)), math.radians(rnd.uniform(-18, 18)), math.radians(rnd.uniform(-34, 34)))
    FIXED = {'box': (34, 6, 30), 'nest': (-12, 6, -30), 'loop': (-14, 10, -24), 'return': (-16, -8, 18), 'stairs': (-16, 0, -28),
             'stopwatch': (-10, 6, -18), 'eye': (-8, 4, -14), 'trophy': (-12, 4, -22), 'star': (-10, 8, 16), 'target': (-8, 0, -20), 'logo': (-8, 0, -10), 'chest': (20, 0, 26), 'chestopen': (24, 0, 26)}
    if PIECE in FIXED:
        tilt = tuple(math.radians(d) for d in FIXED[PIECE])
else:
    sys.exit(f'unknown piece {PIECE}; objects: {sorted(OBJECTS)}')

# hang every top-level part on one pivot, tilt it, and fit it in the frame
root = bpy.data.objects.new('root', None); col.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root
root.rotation_euler = Euler(tilt)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
pts = []
for o in col.all_objects:
    if o.type != 'MESH': continue
    e = o.evaluated_get(dg)
    pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
wdt, hgt = (hi.x - lo.x) * 1.1, (hi.z - lo.z) * 1.1
mid, span = (lo + hi) / 2, max(wdt, hgt)
# the picture is as wide and tall as the piece: objects fill RES on their long side, glyphs are RES/2.4 tall per line
if PIECE.startswith('glyph:'):
    sc.render.resolution_y = int(RES / 2.4); sc.render.resolution_x = max(8, int(RES / 2.4 * wdt / hgt))
else:
    sc.render.resolution_x = int(RES * wdt / span); sc.render.resolution_y = int(RES * hgt / span)

cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = span
co = bpy.data.objects.new('cam', cam); col.objects.link(co); sc.camera = co
co.location = (mid.x, mid.y - 12, mid.z); co.rotation_euler = (X90, 0, 0)

# lights: one soft white key for the highlight, coloured rims from our palette
def light(loc, colr, power, size=4):
    L = bpy.data.lights.new('l', 'AREA'); L.energy = power; L.color = colr[:3]; L.size = size
    o = bpy.data.objects.new('l', L); col.objects.link(o); o.location = mid + Vector(loc) * span
    o.rotation_euler = (mid - o.location).to_track_quat('-Z', 'Y').to_euler()
k = span * span
light((-1.6, -2.4, 2.2), (1, 1, 1, 1), 90 * k, 1.2 * span)
light((2.4, -1.0, -0.6), HOT, 160 * k, 2 * span)
light((-2.2, -0.6, -1.8), SKY, 140 * k, 2 * span)
light((0.4, 1.6, 2.4), VIOLET, 200 * k, 2 * span)

sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
