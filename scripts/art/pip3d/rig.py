"""Pip in 3D: one smooth tube whose thick end is his head, posed from code, one frame at a time.

A pose is a list of points from his snout back to his tail. Everything else (thickness, colour, the face) follows.
"""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HR, BR = 0.47, 0.215     # head and body thickness
HEAD = 0.52              # from the tip of the snout to the middle of the head
SEG = 48


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


VIOLET, PINK, SKY, LILAC = (np.array(lin(c)) for c in ('#7C3AED', '#F0389A', '#3E93F7', '#C9A8FF'))
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
ease = lambda x: float(smooth(x))


# ---------- materials ----------
def inp(node, *names):
    return next(node.inputs[n] for n in names if n in node.inputs)


def shiny(name, color=None, rough=0.3, coat=0.5, attr=None, glow=0.0, metal=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    inp(b, 'Coat Weight').default_value = coat
    inp(b, 'Coat Roughness').default_value = 0.12
    if attr:
        a = nt.nodes.new('ShaderNodeAttribute')
        a.attribute_name = attr
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(a.outputs['Color'], inp(b, 'Emission Color'))
        inp(b, 'Subsurface Weight').default_value = 0.0
    else:
        c = lin(color) if isinstance(color, str) else color
        b.inputs['Base Color'].default_value = c
        inp(b, 'Emission Color').default_value = c
    inp(b, 'Emission Strength').default_value = glow
    return m


class Eye:
    """A white ball. The pupil, its two lights and the lids are drawn by the material, so both eyes always match."""

    def __init__(self, side):
        self.side = side
        me = bpy.data.meshes.new('eye')
        self.ob = bpy.data.objects.new('eye', me)
        bpy.context.scene.collection.objects.link(self.ob)
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        m = bpy.data.materials.new(f'eye{side}')
        m.use_nodes = True
        me.materials.append(m)
        nt = m.node_tree
        N, L = nt.nodes, nt.links
        b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Roughness'].default_value = 0.18
        inp(b, 'Coat Weight').default_value = 0.0
        tc = N.new('ShaderNodeTexCoord')
        nv = N.new('ShaderNodeVectorMath'); nv.operation = 'NORMALIZE'
        L.new(tc.outputs['Object'], nv.inputs[0])
        self.vals = {}

        def value(key):
            v = N.new('ShaderNodeValue'); self.vals[key] = v; return v.outputs[0]

        def vec(key):
            c = N.new('ShaderNodeCombineXYZ'); self.vals[key] = c; return c.outputs[0]

        def math_(op, a, b2=None, c=None):
            n = N.new('ShaderNodeMath'); n.operation = op
            for i, x in enumerate((a, b2, c)):
                if x is None: continue
                if isinstance(x, (int, float)): n.inputs[i].default_value = x
                else: L.new(x, n.inputs[i])
            return n.outputs[0]

        def disc(key):  # 1 inside a round spot centred on direction `key`
            d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
            L.new(nv.outputs[0], d.inputs[0]); L.new(vec(key), d.inputs[1])
            return math_('MULTIPLY_ADD', math_('SUBTRACT', d.outputs['Value'], value(key + '_c')), 90, 0.5)

        def mix(prev, col, fac):
            n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.clamp_factor = True
            L.new(fac, n.inputs[0])
            if isinstance(prev, tuple): n.inputs[6].default_value = prev
            else: L.new(prev, n.inputs[6])
            n.inputs[7].default_value = col
            return n.outputs[2]

        c = mix((0.95, 0.95, 0.97, 1), lin('#130A26'), disc('look'))
        c = mix(c, (1, 1, 1, 1), disc('hi'))
        c = mix(c, (0.9, 0.9, 1, 1), disc('lo'))
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(nv.outputs[0], sep.inputs[0])
        x, z = sep.outputs['X'], sep.outputs['Z']
        skin = tuple(VIOLET * np.array([0.9, 0.9, 0.95, 1]))
        # upper lid: z above a line that can tilt; lower lid: a cheek pushing up in a curve
        # a blink's lid is an arch, like the smiling eyes: a straight one drops at the nose first, and that is a frown
        arched = math_('MULTIPLY_ADD', math_('MULTIPLY', x, x), value('arch'), value('top'))
        top = math_('SUBTRACT', z, math_('MULTIPLY_ADD', x, value('tilt'), arched))
        low = math_('SUBTRACT', math_('SUBTRACT', value('low'), math_('MULTIPLY', math_('MULTIPLY', x, x), 0.55)), z)
        lid = math_('MAXIMUM', top, low)
        c = mix(c, lin('#3B1488'), math_('MULTIPLY_ADD', math_('ADD', lid, 0.05), 40, 0.5))   # the lash line
        c = mix(c, skin, math_('MULTIPLY_ADD', lid, 40, 0.5))
        # shut: one dark line where the lids meet
        seam = math_('MULTIPLY_ADD', math_('SUBTRACT', 0.075, math_('ABSOLUTE', top)), 40, 0.5)
        c = mix(c, lin('#2A0E63'), math_('MULTIPLY', math_('MINIMUM', math_('MAXIMUM', seam, 0.0), 1.0), value('shut')))
        L.new(c, b.inputs['Base Color']); L.new(c, inp(b, 'Emission Color'))
        inp(b, 'Emission Strength').default_value = 0.22

    def set(self, look, pupil, top, low, tilt, arch=0.0, shut=0.0):
        self.vals['arch'].outputs[0].default_value = arch
        self.vals['shut'].outputs[0].default_value = float(shut)
        look = Vector(look).normalized()
        side = look.cross(Vector((0, 0, 1))).normalized()
        up = side.cross(look)
        ang = pupil
        def spot(key, d, a):
            for i, v in enumerate(d): self.vals[key].inputs[i].default_value = v
            self.vals[key + '_c'].outputs[0].default_value = math.cos(a)
        spot('look', look, ang)
        spot('hi', (look - side * math.tan(ang * 0.42) + up * math.tan(ang * 0.46)).normalized(), ang * 0.30)
        spot('lo', (look + side * math.tan(ang * 0.42) - up * math.tan(ang * 0.42)).normalized(), ang * 0.15)
        self.vals['top'].outputs[0].default_value = top
        self.vals['low'].outputs[0].default_value = low
        self.vals['tilt'].outputs[0].default_value = tilt * self.side


def tube_mesh(name, rings, seg, mat):
    me = bpy.data.meshes.new(name)
    v = np.zeros((rings * seg + 2, 3))
    f = []
    for i in range(rings - 1):
        for j in range(seg):
            k = (j + 1) % seg
            f.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
    a, b = rings * seg, rings * seg + 1
    for j in range(seg):
        k = (j + 1) % seg
        f.append((a, k, j)); f.append((b, (rings - 1) * seg + j, (rings - 1) * seg + k))
    me.from_pydata(v.tolist(), [], f)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def resample(pts, n, length=None):
    pts = np.asarray(pts, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    s = np.linspace(0, min(length or d[-1], d[-1]), n)
    return np.stack([np.interp(s, d, pts[:, i]) for i in range(3)], 1), s


def spline(ctrl, n=400):
    """A smooth line through the points (centripetal Catmull-Rom)."""
    p = np.asarray(ctrl, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    m = max(4, n // (len(p) - 3))
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1:i + 3]
        t0 = 0; t1 = t0 + max(1e-6, np.linalg.norm(p1 - p0)) ** .5; t2 = t1 + max(1e-6, np.linalg.norm(p2 - p1)) ** .5; t3 = t2 + max(1e-6, np.linalg.norm(p3 - p2)) ** .5
        t = np.linspace(t1, t2, m, endpoint=(i == len(p) - 3))[:, None]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.vstack(out)


def skin_tube(ob, pts, radii, up, wide=None):
    """Wrap a tube round a line. Returns each ring's (side, up) so a face can sit on it."""
    n, seg = len(pts), len(ob.data.vertices) // len(pts)
    seg = (len(ob.data.vertices) - 2) // n
    tan = np.gradient(pts, axis=0)
    tan /= np.linalg.norm(tan, axis=1)[:, None] + 1e-9
    u = np.array(up, float)
    u = u - tan[0] * u.dot(tan[0]); u /= np.linalg.norm(u) + 1e-9
    ups = [u]
    for i in range(1, n):
        u = u - tan[i] * u.dot(tan[i]); u /= np.linalg.norm(u) + 1e-9
        ups.append(u)
    ups = np.array(ups)
    side = np.cross(tan, ups)
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    w = np.ones(n) if wide is None else wide
    ring = pts[:, None] + (side[:, None] * (np.cos(a)[None, :, None] * w[:, None, None]) + ups[:, None] * np.sin(a)[None, :, None]) * radii[:, None, None]
    v = np.vstack([ring.reshape(-1, 3), pts[0], pts[-1]])
    ob.data.vertices.foreach_set('co', v.ravel())
    ob.data.update()
    return side, ups, tan, v


class Pip:
    RINGS = 170

    def __init__(self, length=6.3, scale=1.0):
        self.L, self.k = length, scale
        mat = shiny('pip-skin', attr='col', rough=0.34, coat=0.45, glow=0.16)
        self.body = tube_mesh('pip', self.RINGS, SEG, mat)
        self.faces = [tuple(q.vertices) for q in self.body.data.polygons]
        self.body.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        self.eyes = [Eye(-1), Eye(1)]
        dark = shiny('pip-dark', '#2B0F4F', rough=0.5, coat=0)
        red = shiny('pip-tongue', '#FF3355', rough=0.35, glow=0.15)
        self.mouth = tube_mesh('mouth', 24, 12, dark)
        self.gape = tube_mesh('gape', 14, 32, dark)
        self.tongue = [tube_mesh('tongue', 14, 12, red) for _ in range(3)]
        self.fangs = [tube_mesh('fang', 14, 20, shiny('pip-fang', '#FFFFFF', rough=0.2, glow=0.25)) for _ in range(2)]
        self.nose = [tube_mesh('nose', 6, 12, dark) for _ in range(2)]
        self.target = None  # a point to look at; None is the camera
        self.paint = None   # optional: f(points, colours) -> colours, for a scene that repaints him

    def parts(self):
        return [self.body, self.mouth, self.gape, *self.tongue, *self.fangs, *self.nose, *(e.ob for e in self.eyes)]

    def watch(self):
        return bpy.context.scene.camera.location if self.target is None else Vector(self.target)

    def hide(self, on):
        for o in self.parts():
            o.hide_render = on

    def pose(self, pts, up=(0, 0, 1), look=(0, 0), pupil=0.62, blink=0.0, happy=0.0, worry=0.0, sleepy=0.0, smile=1.0, open=0.0, tongue=0.0, squash=1.0):
        """pts: snout to tail. look: (-1..1 sideways, -1..1 up). pupil: how big, in radians. The rest are 0..1."""
        k = self.k
        P, d = resample(pts, self.RINGS, self.L * k)
        L = d[-1]; d = d / k; Lk = L / k
        # rings crowd towards both ends, so the round caps are round
        t = np.linspace(0, 1, self.RINGS)
        t = np.where(t < .5, 2 * t * t * .5 + t * .5, 1 - (2 * (1 - t) ** 2 * .5 + (1 - t) * .5))
        s = t * Lk
        P = np.stack([np.interp(s, d, P[:, i]) for i in range(3)], 1); d = s
        head = HR * np.sqrt(np.clip(1 - ((HEAD - d) / HEAD) ** 2, 0, 1))
        neck = BR + (HR - BR) * (1 - smooth((d - HEAD) / 0.85))
        r = np.where(d < HEAD, head, neck)
        tail = Lk - d
        r = np.where(tail < 0.9, r * (0.74 + 0.26 * smooth(tail / 0.9)), r)
        r = np.where(tail < 0.17, r * np.sqrt(np.clip(1 - ((0.17 - tail) / 0.17) ** 2, 0, 1)), r)
        wide = 1 + 0.07 * np.exp(-((d - 0.42) / 0.3) ** 2)   # a jaw a little wider than it is tall
        side, ups, tan, v = skin_tube(self.body, P, np.maximum(r, 1e-4) * k, up, wide)

        # colour runs along him: violet head, pink neck, violet, then a blue tail
        stops = [(0, VIOLET), (0.75, VIOLET), (1.35, PINK), (2.5, PINK), (3.3, (VIOLET + PINK) / 2), (4.1, SKY), (9, SKY)]
        f = Lk / 5.4 if Lk > 4 else 0.8
        xs = [a * f if a > 1.35 else a for a, _ in stops]
        cr = np.stack([np.interp(d, xs, [c[i] for _, c in stops]) for i in range(4)], 1)
        col = np.repeat(cr[:, None], SEG, 1)
        a = np.linspace(0, 2 * math.pi, SEG, endpoint=False)
        # a paler snout: the lower front of the head
        pale = np.exp(-((d - 0.16) / 0.24) ** 2)[:, None] * smooth((0.35 - np.sin(a)) / 0.9)[None, :] * 0.6
        col = col * (1 - pale[..., None]) + LILAC * pale[..., None]
        col = np.vstack([col.reshape(-1, 4), col[0].mean(0), cr[-1]])
        if self.paint is not None:
            col = self.paint(v, col)
        self.body.data.color_attributes['col'].data.foreach_set('color', col.ravel())

        # ---- the face: everything hangs off the middle of the head ----
        i = int(np.argmin(abs(d - HEAD)))
        c, fw, U = Vector(P[i]), -Vector(tan[max(1, i // 2)]).normalized(), Vector(ups[i])
        U = (U - fw * U.dot(fw)).normalized()
        R = fw.cross(U)
        self.c, self.fw, self.U, self.R = c, fw, U, R
        tree = BVHTree.FromPolygons([Vector(x) for x in v], self.faces[: SEG * int(np.argmin(abs(d - 1.2)))])   # his head only, never the tail

        def on(x, y, lift=0.0):
            """The spot on his face at (x to his left/right, y up), found by shooting a ray back at the head."""
            o = c + (R * x + U * y + fw * 0.62) * k   # just in front of him, so nothing else gets in the way
            hit = tree.ray_cast(o, -fw, 1.5 * k)
            q = hit[0] if hit[0] else c + (R * x + U * y) * k
            return q + fw * lift * k

        er = 0.185 * k
        close = max(blink, sleepy)
        top = (1.15 - 0.42 * worry) * (1 - close) - 1.25 * close * 0.85
        low = -1.2 + (1.05 * happy) + (0.25 * blink * (1 - happy))
        if blink > sleepy:      # both lids meet a little below the middle, along the same arch
            top = (1.15 - 0.42 * worry) * (1 - blink) - 0.12 * blink
            low = max(-1.2 + 1.05 * happy, -1.2 + 1.2 * blink)
        for e in self.eyes:
            m = Matrix((R, -fw, U)).transposed().to_4x4()   # its own x is Pip's side, -y is forward, z is up
            m.translation = c + (R * 0.183 * e.side + U * 0.165 + fw * 0.315) * k
            e.ob.matrix_world = m @ Matrix.Diagonal((er, er * 0.86, er * 1.05, 1))
            # he looks at you unless told otherwise, as far as eyes can turn
            you = m.to_3x3().transposed() @ (self.watch() - m.translation).normalized()
            lx = max(-0.34, min(0.34, you.x * 0.8)) + look[0] * 0.42
            lz = max(-0.22, min(0.42, you.z * 0.8)) + look[1] * 0.36
            e.set((lx, -1, lz), pupil * (1 + 0.12 * happy), top, low, -0.28 * worry, -0.55 * blink, smooth((close - 0.7) / 0.25) if blink > sleepy else 0.0)

        # the smile: a line laid on the face
        w, dip = 0.215 * (0.75 + 0.25 * smile), 0.085 * smile
        y0 = -0.105 if open < 0.05 else -0.10
        xs = np.linspace(-w, w, 24)
        line = np.array([on(x, y0 - dip * (1 - (x / w) ** 2) , 0.004) for x in xs])
        rad = np.full(24, 0.017 * k); rad[[0, -1]] = 0.008 * k
        skin_tube(self.mouth, line, rad, fw)
        # an open mouth: a dark half moon under the smile
        g = np.array([on(x, y0 - dip * (1 - (x / w) ** 2) - 0.085 * open * (1 - (x / (w * 0.75)) ** 2), -0.012) for x in np.linspace(-w * 0.62, w * 0.62, 14)])
        gr = 0.001 * k + 0.085 * k * open * np.sqrt(np.clip(1 - np.linspace(-1, 1, 14) ** 2, 0, 1))
        skin_tube(self.gape, g, gr, fw)
        # two small soft fangs hanging from the smile
        for o, sgn in zip(self.fangs, (-1, 1)):
            x = 0.088 * sgn
            y = y0 - dip * (1 - (x / w) ** 2)
            q = np.linspace(0, 1, 14)
            root, end = on(x, y + 0.004, 0.0), on(x * 0.97, y - 0.072, 0.012)
            skin_tube(o, np.array([root.lerp(end, float(a)) for a in q]), 0.027 * k * np.sqrt(np.clip(1 - q ** 3, 0, 1)) + 1e-4, R)
        # forked tongue: out by `tongue`
        base = on(0, y0 - dip, -0.03)
        n = max(tongue, 0.001)
        stem = [base + (fw * 0.24 * q - U * 0.10 * q * q) * n * k for q in np.linspace(0, 1, 14)]
        skin_tube(self.tongue[0], np.array(stem), np.full(14, 0.026 * k * min(1, tongue * 6) + 1e-4), U)
        for j, sgn in ((1, -1), (2, 1)):
            tip = stem[-1]
            fork = [tip + (fw * 0.10 * q + R * sgn * 0.075 * q + U * 0.015 * q) * n * k for q in np.linspace(-0.1, 1, 14)]
            rr = 0.022 * k * min(1, tongue * 6) * np.sqrt(np.clip(1 - np.linspace(0, 1, 14) ** 4, 0, 1)) + 1e-4
            skin_tube(self.tongue[j], np.array(fork), rr, U)
        for o, sgn in zip(self.nose, (-1, 1)):
            q = on(0.052 * sgn, 0.005, 0.0)
            skin_tube(o, np.array([q + fw * z * k for z in np.linspace(-0.01, 0.004, 6)]), np.array([1, 1, 1, .9, .6, .05]) * 0.016 * k, U)


# ---------- poses ----------
def coil(at=(0, 0, 0), face=0.0, height=1.55, sway=0.0, lean=0.0, reach=0.55, nod=0.0, tail=None, turn=0.0, k=1.0, drop=0.0):
    """Sat in his coil with his head up. face: which way he looks (0 is towards the camera, radians, + is his left).
    sway and lean move the head, reach is how far it hangs forward, nod tips it down."""
    f = np.array([math.sin(face), -math.cos(face), 0]); s = np.array([math.cos(face), math.sin(face), 0]); z = np.array([0, 0, 1.0])
    top = z * (height - drop) + s * sway + f * lean
    ctrl = [top + f * (reach + 0.44) + z * (0.10 - nod * 0.5), top + f * reach + z * (0.06 - nod * 0.12), top + f * (reach - 0.44) - z * 0.04,
            top * 0.70 + f * (-0.30) + s * (-0.10 + sway * .4) - z * 0.04, z * (0.62 - drop * .2) - f * 0.22 + s * 0.10, z * 0.30 + s * 0.42 - f * 0.12]
    rr = 0.64
    n = 14
    for i in range(1, n):
        a = 0.15 + i / (n - 1) * 1.95 * math.pi + turn
        ctrl.append(s * rr * math.cos(a) * 1.1 - f * rr * math.sin(a) + z * (BR + 0.09 * max(0, 1 - i / 4)))
    if tail is not None:   # a tail tip that waves in the air: `tail` is a list of extra points
        ctrl = ctrl[:-3] + [np.array(p, float) for p in tail]
    return spline(np.array(ctrl) * k + np.array(at, float), 420)


def along(path, s, L, lift=0.0, wiggle=0.0, phase=0.0, k=1.0):
    """Slithering: the piece of `path` (a function of distance) from s back to s - L, head raised by `lift`."""
    d = np.linspace(0, L, 300)
    p = np.array([path(s - x) for x in d], float)
    q = np.array([path(s - x - 0.01) for x in d], float)
    t = p - q; t[:, 2] = 0; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    sd = np.stack([-t[:, 1], t[:, 0], np.zeros(len(t))], 1)
    p += sd * (wiggle * np.sin((s - d) * 2.6 + phase) * smooth((d - 0.9) / 1.2))[:, None]
    p[:, 2] += (BR + (HR - BR) * (1 - smooth((d / k - HEAD) / 0.85))) * k + lift * (1 - smooth((d / k - 0.5) / 1.5))
    return p


def blink_at(f, *frames, n=3):
    """How shut the eyes are at frame f, for a blink centred on each frame."""
    return max([0.0] + [max(0.0, 1 - abs(f - b) / n) for b in frames])
