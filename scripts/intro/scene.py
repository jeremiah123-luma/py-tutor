# The computer the intro plays inside: a retro desktop on a desk on a salt flat at dusk, and one slow push in.
#   blender -b -P computer.py -- <out.png> <progress 0..1> <screen.png|none> [width] [samples]
import bpy, bmesh, math, random, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
# progress can also be 'from:to:of', to film a run of frames into a folder
OUT, SCREEN = A[0], A[2]
RUN = [int(x) for x in A[1].split(':')] if ':' in A[1] else None
P = 0.5 if RUN else float(A[1])
WID, SAMP = int(A[3]) if len(A) > 3 else 960, int(A[4]) if len(A) > 4 else 96
TALL = len(A) > 5 and A[5] == 'tall'  # a phone held upright
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection; rnd = random.Random(4)

# ---------- materials ----------
def srgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)
def mat(name, hexc, rough=0.5, metal=0.0, bump=0.0, scale=60, mottled=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = srgb(hexc); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = srgb(hexc); b.inputs['Emission Strength'].default_value = emit
    if bump or mottled:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        if bump:
            n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.01
            nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        if mottled:
            n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 6
            r = nt.nodes.new('ShaderNodeValToRGB'); c = srgb(hexc)
            r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[1].position = 0.72
            r.color_ramp.elements[0].color = tuple(x * (1 - mottled) for x in c[:3]) + (1,); r.color_ramp.elements[1].color = c
            nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return m
CASE = mat('case', '#D8CDB4', 0.52, bump=0.12, scale=70, mottled=0.13)
CASE2 = mat('case2', '#C9BDA3', 0.55, bump=0.12, scale=70, mottled=0.1)
KEY, KEY2 = mat('key', '#E4DCC8', 0.5), mat('key2', '#B9AF9B', 0.5)
PINK, SKY, GOLD = mat('pink', '#E58BBB', 0.5), mat('sky', '#86ACDF', 0.5), mat('gold', '#E8B23A', 0.5)
DARK, RIM = mat('dark', '#16141A', 0.6), mat('rim', '#1B191F', 0.35)
CUP = mat('cup', '#F2EFEA', 0.35); WOODP = mat('pencil', '#E9A81E', 0.42); TIPW = mat('tipwood', '#D9B384', 0.7)
CABLE = mat('cable', '#0E0D10', 0.5); LED = mat('led', '#6BF3A8', 0.4, emit=5)

def wood():
    m = mat('wood', '#4A2A20', 0.38); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.5, 7, 7)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = 0.7
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[1].position = 0.7
    r.color_ramp.elements[0].color = srgb('#2A1512'); r.color_ramp.elements[1].color = srgb('#6B3D2B')
    for a, z in ((tc.outputs['Object'], mp.inputs[0]), (mp.outputs[0], n.inputs[0]), (n.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs['Base Color'])): nt.links.new(a, z)
    return m
WOOD = wood()

# ---------- shapes ----------
def obj(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); col.objects.link(o)
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o
def bev(o, w, seg=4, angle=35):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle); b.harden_normals = False
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True; return o
def outline(w, h, r, bow=0.0, n=14):
    # a rounded rectangle whose sides bow outward a little, like an old tube
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cz + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    out = []
    for k, (x, z) in enumerate(pts):
        nx, nz = pts[(k + 1) % len(pts)]; steps = 10 if math.hypot(nx - x, nz - z) > r else 1
        out += [(x + (nx - x) * s / steps, z + (nz - z) * s / steps) for s in range(steps)]
    return [(x * (1 + bow * (1 - (2 * z / h) ** 2)), z * (1 + bow * (1 - (2 * x / w) ** 2))) for x, z in out]
def loft(name, rings, m, cap=(True, True)):
    # rings: [(y, outline)] front to back
    bm = bmesh.new(); vs = [[bm.verts.new((x, y, z)) for x, z in ring] for y, ring in rings]; n = len(vs[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap[0]: bm.faces.new(vs[0][::-1])
    if cap[1]: bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(name, bm, m)
def box(name, size, at, m, b=0.03, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); o = obj(name, bm, m); o.location = at
    return bev(o, b, seg) if b else o
def cyl(name, r1, r2, h, at, m, seg=48, b=0.0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h); o = obj(name, bm, m); o.location = at
    return bev(o, b, 3) if b else o
def cut(o, tool):
    # cut first, then round the edges and even out the shading
    m = o.modifiers.new('cut', 'BOOLEAN'); m.object = tool; m.solver = 'EXACT'; tool.hide_render = True
    o.modifiers.move(len(o.modifiers) - 1, sum(x.type == 'BOOLEAN' for x in o.modifiers) - 1); return o
def tubeline(name, pts, r, m):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for bp, p in zip(s.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); col.objects.link(o); cu.materials.append(m); return o

TOP = 7.2  # the desk's surface
# ---------- desk ----------
box('top', (12.6, 6.4, 0.26), (0.55, 0.2, TOP - 0.13), WOOD, 0.07, 4)
box('apron', (11.0, 5.2, 0.55), (0.55, 0.3, TOP - 0.52), WOOD, 0.03)
for sx in (-1, 1):
    for sy in (-1, 1):
        l = cyl('leg', 0.15, 0.26, 7.0, (0.55 + sx * 5.35, 0.3 + sy * 2.45, TOP - 3.72), WOOD, 32, 0.02); l.rotation_euler = (math.radians(sy * 3.0), math.radians(-sx * 3.6), 0)

# ---------- the case under the screen ----------
CW, CH, CD, CY = 4.55, 1.12, 4.1, 0.35
cz = TOP + 0.05 + CH / 2; FY = CY - CD / 2  # its front face
case = box('case', (CW, CD, CH), (0, CY, cz), CASE, 0.055, 4)
for i in range(5): cut(case, box('vent', (1.62, 0.3, 0.032), (-1.2, FY, cz + 0.17 - i * 0.115), DARK, 0))
box('ventback', (1.8, 0.05, 0.7), (-1.2, FY + 0.12, cz - 0.05), DARK, 0)
for z in (cz + 0.235, cz - 0.235):
    cut(case, box('bay', (1.62, 0.16, 0.4), (1.2, FY, z), DARK, 0))
    dv = box('drive', (1.58, 0.1, 0.36), (1.2, FY + 0.045, z), CASE2, 0.018)
    cut(dv, box('slot', (1.14, 0.2, 0.05), (1.1, FY, z + 0.03), DARK, 0)); box('slotback', (1.2, 0.02, 0.09), (1.1, FY + 0.085, z + 0.03), DARK, 0)
    box('lever', (0.13, 0.09, 0.21), (1.79, FY - 0.03, z + 0.02), KEY, 0.02); box('dled', (0.06, 0.02, 0.026), (0.6, FY - 0.006, z - 0.1), DARK, 0.004)
for x in (-1.9, 1.9):
    for y in (-1.4, 1.9): cyl('foot', 0.16, 0.16, 0.06, (x, y + CY * 0, TOP + 0.03), DARK)

# ---------- the screen ----------
MZ = cz + CH / 2 + 0.24 + 1.72; MY = FY + 0.42  # its middle, and its front face
MW, MH = 3.86, 3.44
cyl('neck', 1.12, 1.0, 0.16, (0, CY + 0.1, cz + CH / 2 + 0.08), CASE2, 64, 0.02); box('plinth', (2.44, 2.3, 0.14), (0, CY + 0.05, cz + CH / 2 + 0.19), CASE2, 0.03)
shell = loft('shell', [(MY + 0.0, outline(MW, MH, 0.36, 0.004)), (MY + 0.95, outline(MW, MH, 0.36, 0.004)), (MY + 1.05, outline(MW - 0.12, MH - 0.12, 0.34)), (MY + 2.5, outline(MW * 0.74, MH * 0.72, 0.3)), (MY + 2.9, outline(MW * 0.7, MH * 0.68, 0.28))], CASE)
bev(shell, 0.075, 6, 40)
OW, OH, OZ = 2.98, 2.28, 0.25  # the opening, set a little above the middle
def lift(o, z): return [(x, y + z) for x, y in o]
hole = loft('hole', [(MY - 0.2, lift(outline(OW + 0.2, OH + 0.2, 0.33, 0.012), OZ)), (MY + 0.24, lift(outline(OW - 0.06, OH - 0.06, 0.27, 0.014), OZ)), (MY + 0.7, lift(outline(OW - 0.06, OH - 0.06, 0.27, 0.014), OZ))], DARK)
shell.modifiers.move(len(shell.modifiers) - 1, 0) if False else None
m = shell.modifiers.new('cut', 'BOOLEAN'); m.object = hole; m.solver = 'EXACT'; hole.hide_render = True
shell.modifiers.move(2, 0)
for o in (shell, hole): o.location.z = MZ
# a dark ring round the glass, then the glass, bulging towards us
rim = loft('rim', [(MY + 0.2, lift(outline(OW - 0.03, OH - 0.03, 0.28, 0.014), OZ)), (MY + 0.2, lift(outline(OW - 0.14, OH - 0.14, 0.24, 0.016), OZ)), (MY + 0.34, lift(outline(OW - 0.18, OH - 0.18, 0.22, 0.016), OZ))], RIM, (False, False)); rim.location.z = MZ
GW, GH = OW - 0.12, OH - 0.12
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('uv'); N = 48; g = []
for j in range(N + 1):
    for i in range(N + 1):
        u, v = i / N * 2 - 1, j / N * 2 - 1; g.append(bm.verts.new((u * GW / 2, MY + 0.31 - 0.13 * (1 - 0.5 * (u * u + v * v)), v * GH / 2 + OZ)))
for j in range(N):
    for i in range(N):
        f = bm.faces.new((g[j * (N + 1) + i], g[j * (N + 1) + i + 1], g[(j + 1) * (N + 1) + i + 1], g[(j + 1) * (N + 1) + i]))
        for l in f.loops: l[uvl].uv = (l.vert.co.x / GW + 0.5, (l.vert.co.z - OZ) / GH + 0.5)
GL = mat('glass', '#07070A', 0.09); glass = obj('glass', bm, GL); glass.location.z = MZ
if SCREEN != 'none':
    nt = GL.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(SCREEN); t.extension = 'EXTEND'
    nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
# two knobs, the light, and our mark
bz = MZ - MH / 2 + 0.36
for x in (0.98, 1.24):
    k = cyl('knob', 0.085, 0.075, 0.11, (x, MY - 0.03, bz), CASE2, 40, 0.012); k.rotation_euler = (math.radians(90), 0, 0)
box('led', (0.052, 0.03, 0.052), (1.54, MY - 0.004, bz), LED, 0.006)
def stroke(pts, w, y=MY - 0.006):
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, z1 - z0); o = box('mark', (L + w * 0.5, 0.014, w), ((x0 + x1) / 2, y, (z0 + z1) / 2), DARK, 0.004); o.rotation_euler = (0, -math.atan2(z1 - z0, x1 - x0), 0)
X0 = -1.56; stroke([(X0, bz + 0.075), (X0 + 0.095, bz), (X0, bz - 0.075)], 0.036); stroke([(X0 + 0.125, bz - 0.08), (X0 + 0.235, bz - 0.08)], 0.036)

# ---------- keyboard ----------
kb = loft('kb', [(-0.72, [(-2.2, 0), (2.2, 0), (2.2, 0.15), (-2.2, 0.15)]), (0.72, [(-2.2, 0), (2.2, 0), (2.2, 0.33), (-2.2, 0.33)])], CASE); bev(kb, 0.035, 3); KY = FY - 1.05; kb.location = (0, KY, TOP + 0.02)
rows = [[1] * 13 + [2], [1.5] + [1] * 12 + [1.5], [1.8] + [1] * 11 + [2.2], [2.3] + [1] * 10 + [2.7], [1.5, 1.2, 1.2, 6.2, 1.2, 1.2, 2.5]]
unit = 4.1 / 15.2
for j, row in enumerate(rows):
    x = -2.05; y = KY + 0.5 - j * 0.245; tot = sum(row); s = 4.1 / tot
    for i, w in enumerate(row):
        m = PINK if (j, i) == (0, 13) else SKY if (j, i) == (2, 12) else GOLD if (j, i) == (4, 0) else KEY2 if w > 1.05 and w < 6 else KEY
        z = TOP + 0.02 + 0.15 + (y - (KY - 0.72)) / 1.44 * 0.18 + 0.05
        k = box('k', (w * s - 0.035, 0.205, 0.11), (x + w * s / 2, y, z), m, 0.022, 2); k.rotation_euler = (math.radians(7), 0, 0); x += w * s

# ---------- cup and pencils ----------
CX, CYY = 4.35, -0.75
cup = cyl('cup', 0.37, 0.4, 0.98, (CX, CYY, TOP + 0.49), CUP, 64, 0.02); cut(cup, cyl('cupin', 0.33, 0.355, 0.98, (CX, CYY, TOP + 0.56), DARK, 64))
for i, (a, r, tilt, h, c) in enumerate(((0.3, 0.2, 11, 1.62, WOODP), (1.5, 0.17, 8, 1.8, WOODP), (2.7, 0.2, 12, 1.55, mat('p2', '#8B5CF6', 0.42)), (3.8, 0.18, 9, 1.72, WOODP), (5.1, 0.2, 13, 1.6, mat('p3', '#E46FA9', 0.42)))):
    d = Vector((math.cos(a) * math.sin(math.radians(tilt)), math.sin(a) * math.sin(math.radians(tilt)), math.cos(math.radians(tilt)))); base = Vector((CX + math.cos(a) * r * 0.4, CYY + math.sin(a) * r * 0.4, TOP + 0.08)); q = d.to_track_quat('Z', 'Y')
    for nm, r1, r2, lo, hi, mt in (('body', 0.052, 0.052, 0, h, c), ('cone', 0.052, 0.016, h, h + 0.15, TIPW), ('lead', 0.0165, 0.003, h + 0.15, h + 0.2, DARK)):
        o = cyl(nm, r1, r2, hi - lo, base + d * (lo + hi) / 2, mt, 6 if nm == 'body' else 24); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q
        if nm == 'body':
            for p in o.data.polygons: p.use_smooth = False
# ---------- cable: off the back of the desk and away over the flat ----------
tubeline('cable', [(-2.0, 2.2, TOP + 0.4), (-2.75, 1.7, TOP + 0.12), (-2.6, 3.2, TOP + 0.08), (-0.5, 3.5, TOP - 0.1), (1.7, 3.6, 4.0), (2.2, 4.0, 0.06), (5, 6, 0.05), (9, 5.5, 0.05), (13, 9, 0.05), (15.5, 17, 0.05), (19, 27, 0.05), (18.5, 44, 0.05), (27, 80, 0.05), (32, 160, 0.05), (52, 320, 0.05)], 0.055, CABLE)

# ---------- ground ----------
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=4000); GR = mat('ground', '#B9A9B4', 0.92); gnd = obj('ground', bm, GR, False)
nt = GR.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); tc = nt.nodes.new('ShaderNodeTexCoord')
vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 0.55
wn = nt.nodes.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.8; wn.inputs['Detail'].default_value = 5; ad = nt.nodes.new('ShaderNodeVectorMath'); ad.operation = 'ADD'
sl = nt.nodes.new('ShaderNodeVectorMath'); sl.operation = 'SCALE'; sl.inputs['Scale'].default_value = 1.4
nt.links.new(tc.outputs['Object'], wn.inputs[0]); nt.links.new(wn.outputs[1], sl.inputs[0]); nt.links.new(tc.outputs['Object'], ad.inputs[0]); nt.links.new(sl.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], vo.inputs['Vector'])
rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = 0.0; rp.color_ramp.elements[1].position = 0.07; rp.color_ramp.elements[0].color = (0.42, 0.42, 0.42, 1); rp.color_ramp.elements[1].color = (1, 1, 1, 1); nt.links.new(vo.outputs[0], rp.inputs[0])
fn = nt.nodes.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 5; fn.inputs['Detail'].default_value = 8; nt.links.new(tc.outputs['Object'], fn.inputs[0])
fr = nt.nodes.new('ShaderNodeValToRGB'); fr.color_ramp.elements[0].position = 0.3; fr.color_ramp.elements[1].position = 0.7; fr.color_ramp.elements[0].color = srgb('#B3A3B4'); fr.color_ramp.elements[1].color = srgb('#EADBE0'); nt.links.new(fn.outputs[0], fr.inputs[0])
mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(rp.outputs[0], mx.inputs[1]); nt.links.new(mx.outputs[0], b.inputs['Base Color'])
bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.12; mm = nt.nodes.new('ShaderNodeVectorMath'); mm.operation = 'ADD'; nt.links.new(rp.outputs[0], mm.inputs[0]); nt.links.new(fn.outputs[0], mm.inputs[1]); nt.links.new(mm.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
# low islands on the horizon
HL = mat('hill', '#3A2F55', 1.0)
for x0, x1, h in ((-1500, -760, 17), (-690, -520, 7), (90, 900, 19), (1150, 1700, 12)):
    bm = bmesh.new(); n = 60; a = []; z = 0
    for i in range(n + 1):
        t = i / n; z = h * math.sin(math.pi * t) ** 0.7 * (0.72 + 0.18 * math.sin(t * 9 + x0) + 0.1 * math.sin(t * 23)); a.append((bm.verts.new((x0 + (x1 - x0) * t, 2600, max(0, z))), bm.verts.new((x0 + (x1 - x0) * t, 2600, -2))))
    for (p, q), (r, s) in zip(a, a[1:]): bm.faces.new((p, q, s, r))
    obj('hill', bm, HL)

# ---------- dusk ----------
w = bpy.data.worlds.new('dusk'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0; mr.inputs['From Max'].default_value = 0.6; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'
stops = ((0.0, '#6470AC'), (0.075, '#7A72B4'), (0.15, '#B07BB4'), (0.235, '#D995B4'), (0.36, '#D3AAC0'), (0.56, '#A9A3CB'), (0.8, '#7C86BD'), (1.0, '#5A68A6'))
e = r.color_ramp.elements; e[0].position, e[0].color = stops[0][0], srgb(stops[0][1]); e[1].position, e[1].color = stops[-1][0], srgb(stops[-1][1])
for p, c in stops[1:-1]: n = e.new(p); n.color = srgb(c)
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 3; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 9); nm = nt.nodes.new('ShaderNodeMath'); nm.operation = 'MULTIPLY_ADD'; nm.inputs[1].default_value = 0.07; nm.inputs[2].default_value = -0.035; am = nt.nodes.new('ShaderNodeMath'); am.operation = 'ADD'
for a, z in ((tc.outputs['Generated'], sx.inputs[0]), (sx.outputs['Z'], mr.inputs[0]), (tc.outputs['Generated'], mp.inputs[0]), (mp.outputs[0], nz.inputs[0]), (nz.outputs[0], nm.inputs[0]), (mr.outputs[0], am.inputs[0]), (nm.outputs[0], am.inputs[1]), (am.outputs[0], r.inputs[0]), (r.outputs[0], bg.inputs[0])): nt.links.new(a, z)
bg.inputs[1].default_value = 1.05
def area(at, to, size, power, c):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = srgb(c)[:3]; o = bpy.data.objects.new('a', l); col.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False
area((-17, -20, 22), (0, 0, 9), 12, 4600, '#FFD9C2'); area((19, 9, 15), (0, 0, 9), 9, 2100, '#C9A8FF')

# ---------- the push in ----------
def lerp(a, b, k): return a + (b - a) * k
END = MZ + OZ
def at(p):
    # distance shrinks by the same share each moment, so the push feels steady
    d0, d1 = (22.0, 1.45) if TALL else (34.0, 2.1); k = p * p * (3 - 2 * p); d = d0 * (d1 / d0) ** k; q = 1 - (1 - k) ** 1.6
    return d, lerp(8.0, END, q), lerp(0.155, 0.0, min(1, k * 1.25))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); col.objects.link(co); sc.camera = co
co.rotation_euler = (math.radians(90), 0, 0); cam.lens = 35; cam.clip_end = 9000; cam.clip_start = 0.05; cam.dof.use_dof = True
def frame(p):
    d, h, sh = at(p); co.location = (0, MY - d, h); cam.shift_y = sh; cam.dof.focus_distance = d + 0.2; cam.dof.aperture_fstop = lerp(1.6, 0.9, p) * 0.1
    b = next(n for n in LED.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Strength'].default_value = 5 * min(1, max(0, (p - 0.05) / 0.02))
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
try:
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for dv in pr.devices: dv.use = dv.type != 'CPU'
    sc.cycles.device = 'GPU'
except Exception as ex: print('cpu', ex)
sc.cycles.samples = SAMP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x = WID; sc.render.resolution_y = WID * 16 // 9 if TALL else WID * 9 // 16; sc.render.resolution_percentage = 100
for v in ('AgX', 'Filmic', 'Standard'):
    try: sc.view_settings.view_transform = v; break
    except TypeError: pass
sc.render.image_settings.file_format = 'PNG'; sc.render.use_persistent_data = True
if RUN:
    import os
    for i in range(RUN[0], RUN[1]):
        f = f'{OUT}/{i:04d}.png'
        if os.path.exists(f): continue
        frame(i / (RUN[2] - 1)); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
else:
    frame(P); sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
