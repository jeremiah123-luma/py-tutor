"""Pip acting out each unit's idea, as short loops.

  blender -b -P scripts/art/pip3d/clips.py -- <clip> <out folder> [size] [samples] [every nth frame]

Each clip is a function that builds its set and returns how many frames it lasts and what happens on each one. The
last frame leads back into the first.
"""
import math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
from rig import BR, HR, Pip, along, blink_at, coil, ease, lin, shiny, spline, skin_tube, smooth, tube_mesh
from stage import ball, label, lathe, rbox, setup

TAU = 2 * math.pi
CLIPS = {}
clip = lambda f: CLIPS.setdefault(f.__name__, f)
WHITE, INK, GOLD = '#F7F3FF', '#241552', '#FFC93C'
bump = lambda x: math.sin(math.pi * max(0.0, min(1.0, x)))          # up and back down
tri = lambda f, a, b: max(0.0, min(1.0, (f - a) / (b - a)))         # 0..1 between two frames


@clip
def basics(size, spp):
    """A variable: a box with a name on it. Drop a new value in and the old one pops out."""
    setup('#A98BFF', size, spp, cam=(0.2, -11, 6.2), aim=(0.12, 0, 1.28), lens=74)
    p = Pip()
    box = shiny('box', WHITE, rough=0.35, coat=0.3)
    x0 = 1.45
    parts = [rbox((1.5, 0.14, 1.1), box, (x0, -0.68, 0)), rbox((1.5, 0.14, 1.1), box, (x0, 0.68, 0)), rbox((0.14, 1.5, 1.1), box, (x0 - 0.68, 0, 0)),
             rbox((0.14, 1.5, 1.1), box, (x0 + 0.68, 0, 0)), rbox((1.4, 1.4, 0.12), box, (x0, 0, 0))]
    tag = rbox((1.05, 0.06, 0.46), shiny('tag', INK, rough=0.4), (x0, -0.79, 0.32), bevel=0.05)
    t = label('score', shiny('w', '#FFFFFF', glow=0.3), (x0, -0.84, 0.54), 0.33)
    a, b = ball(0.34, shiny('g', GOLD, rough=0.25)), ball(0.34, shiny('pk', '#FF5FA8', rough=0.25))
    N = 120
    base = [(o, o.location.copy()) for o in parts + [tag, t]]

    def frame(f):
        # one ball goes up out of the box and off his way as the other goes in; half a loop later they swap
        for k, o in enumerate((a, b)):
            u = ((f + k * N / 2) % N) / N
            if u < 0.5:      # sitting in the box, then thrown out at the end
                o.location = (x0, 0, 0.5)
            else:            # the arc: box -> over to his nose -> back into the box
                v = (u - 0.5) * 2
                hop = 0.5 - 0.5 * math.cos(TAU * v)
                o.location = (x0 - 1.75 * hop, -0.15 - 0.35 * hop, 0.5 + 2.35 * bump(v) ** 0.75)
            o.rotation_euler = (0, TAU * u * 2, 0)
        land = max(bump((f % 60 - 0) / 9) if f % 60 < 9 else 0, 0)
        for o, at in base:
            o.location = at - Vector((0, 0, 0)); o.scale = (1 + 0.05 * land, 1 + 0.05 * land, 1 - 0.10 * land); o.location.z = at.z * (1 - 0.10 * land)
        v = (f % 60) / 60
        up = bump(v)
        o = b if f < 60 else a
        p.target = tuple(o.location)
        p.pose(coil((-1.25, 0.1, 0), face=0.45, height=1.5 + 0.12 * up, sway=0.08 * math.sin(TAU * v), nod=0.18 * (1 - up) - 0.1 * up),
               happy=0.55 * ease(bump(v) * 1.5), open=0.55 * up, pupil=0.66, blink=blink_at(f % 60, 56))
    return N, frame


@clip
def strings_lists(size, spp):
    """A list: things in a row, each with a number, counted from 0."""
    setup('#F98BC4', size, spp, cam=(0, -11.5, 6.6), aim=(0, -0.3, 1.02), lens=74)
    p = Pip()
    cols = ['#8B5CF6', '#4C9BFF', '#FFC93C', '#35CFA0', '#FF6B8B']
    cubes = []
    for i, c in enumerate(cols):
        x = (i - 2) * 1.02
        q = rbox((0.88, 0.88, 0.88), shiny('c' + c, c, rough=0.3), (x, -1.35, 0), bevel=0.14)
        t = label(str(i), shiny('w', '#FFFFFF', glow=0.3), (x, -1.82, 0.44), 0.55)
        cubes.append((q, t, x))
    N = 150

    def frame(f):
        # he looks along the row, 0 to 4, then sweeps back
        u = f / N
        at = 4 * (tri(f, 6, 114) if f <= 114 else 1 - ease(tri(f, 118, 148)))
        for i, (q, t, x) in enumerate(cubes):
            j = bump((f - (6 + i * 27 - 8)) / 18) if f <= 122 else 0
            q.location.z = 0.62 * j; t.location.z = 0.44 + 0.62 * j
            s = 1 + 0.10 * j
            q.scale = (s, s, s); t.scale = (s, s, s); t.location.y = -1.35 - 0.46 * s
        hx = (at - 2) * 0.55
        p.target = ((at - 2) * 1.02, -1.35, 0.9)
        beat = bump(((f - 6) % 27) / 27) if f <= 114 else 0
        p.pose(coil((0, 0.75, 0), face=(at - 2) * 0.17, height=1.62 + 0.05 * beat, sway=hx, nod=0.22 + 0.10 * (1 - beat), reach=0.5),
               pupil=0.62, happy=0.4 * beat, smile=1, tongue=bump((f - 122) / 22) if f > 122 else 0, blink=blink_at(f, 118, 146))
    return N, frame


@clip
def branching(size, spp):
    """if and else: the road splits, and only one side gets taken."""
    setup('#7CC0FF', size, spp, cam=(0, -10.5, 9.2), aim=(0, 0.35, 0.2), lens=62)
    p = Pip(length=4.6, scale=0.82)
    road = shiny('road', WHITE, rough=0.55, coat=0)
    lanes = {}
    for side in (-1, 1):
        ctrl = [(0, 14, 0), (0, 9, 0), (0, 5, 0), (0, 2.6, 0), (0.5 * side, 1.3, 0), (1.35 * side, 0.3, 0), (2.0 * side, -1.0, 0), (2.4 * side, -3.2, 0), (2.7 * side, -7, 0), (2.8 * side, -13, 0)]
        line = spline(ctrl, 500)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
        lanes[side] = (line, d)
        o = tube_mesh('road', len(line), 24, road)
        skin_tube(o, line + np.array([0, 0, 0.03 * side]), np.full(len(line), 0.62), (0, 0, 1))
        o.scale.z = 0.16
    post = shiny('post', INK)
    rbox((0.12, 0.12, 0.9), post, (0, -1.5, 0), bevel=0.05)
    signs = {}
    for side, txt, c in ((-1, 'if', '#22B573'), (1, 'else', '#FF7A59')):
        q = rbox((0.98, 0.14, 0.52), shiny('s' + txt, c, rough=0.35), (0.56 * side, -1.52, 0.7), bevel=0.07)
        t = label(txt, shiny('w', '#FFFFFF', glow=0.3), (0.56 * side, -1.6, 0.96), 0.38)
        signs[side] = (q, t)
    N = 156
    span = 15.5

    def frame(f):
        side = -1 if f < N / 2 else 1
        u = (f % (N // 2)) / (N / 2)
        line, d = lanes[side]
        s = 6.4 + span * u
        path = lambda x: [np.interp(max(0, x), d, line[:, i]) for i in range(3)]
        for k, (q, t) in signs.items():
            j = bump((u - 0.22) / 0.34) if k == side else 0
            q.location.z = 0.7 + 0.28 * j; t.location.z = 0.96 + 0.28 * j
            q.scale = t.scale = (1 + 0.16 * j,) * 3
        P = along(path, s, 5.0, lift=0.42, wiggle=0.10, k=0.82)
        P[:, 2] += 0.08
        p.pose(P, pupil=0.62, happy=0.5 * ease((u - 0.45) * 4), look=(-0.7 * side * ease((u - 0.15) * 5) * (1 - ease((u - 0.5) * 4)), 0.35), tongue=bump((u - 0.05) / 0.2))
    return N, frame


@clip
def for_loops(size, spp):
    """A for loop: the same lap, again and again."""
    setup('#FFD166', size, spp, cam=(0, -12, 8.8), aim=(0, 0, 0.62), lens=62)
    p = Pip(length=5.4, scale=1.02)
    stone = shiny('stone', '#EDE6FF', rough=0.6, coat=0.05)
    rbox((6.6, 6.6, 0.16), stone, (0, 0, 0), bevel=0.05, rot=(0, 0, math.radians(45)))
    prof = [(0.0, 0.42), (0.8, 0.43), (1.5, 0.52), (2.05, 0.78), (2.38, 1.16), (2.5, 1.42), (2.56, 1.5), (2.66, 1.53), (3.0, 1.53), (3.1, 1.5), (3.15, 1.42), (3.17, 1.3), (3.17, 0.1)]
    lathe(prof, stone, square=0.35)
    rim = shiny('rim', '#8B5CF6', rough=0.2, coat=0.6)
    r2 = tube_mesh('rim', 200, 16, rim)
    p_ = 2 + 3 * 0.35
    R = lambda a: (abs(math.cos(a)) ** p_ + abs(math.sin(a)) ** p_) ** (-1 / p_)
    a = np.linspace(0, TAU * 1.004, 200)
    skin_tube(r2, np.array([[2.6 * R(x) * math.cos(x), 2.6 * R(x) * math.sin(x), 1.545] for x in a]), np.full(200, 0.06), (0, 0, 1))
    N = 72

    def frame(f):
        # up on the wall of the bowl, leaning in, like a skater
        a0 = TAU * f / N - math.pi * 0.5
        def path(d):
            x = a0 - d / 1.82
            rr = 1.74 + 0.10 * math.sin(3 * x)
            return [rr * R(x) * math.cos(x), rr * R(x) * math.sin(x), 0.66]
        P = along(path, 0, 6.0, lift=0.30, k=1.02)
        n = np.array([-math.cos(a0), -math.sin(a0), 1.35])   # his up leans towards the middle
        rad = np.linalg.norm(P[:, :2], axis=1)[:, None]
        head = (1 - smooth((np.linspace(0, 6, len(P)) - 0.3) / 1.6))[:, None]
        P[:, :2] *= 1 - 0.13 * head / 1
        p.pose(P, up=n, pupil=0.66, happy=0.35, open=0.5, tongue=0.5 + 0.3 * math.sin(TAU * f / N * 3), look=(0.25, 0.1))
    return N, frame


@clip
def functions(size, spp):
    """A function: something goes in, the machine works, something comes out."""
    setup('#8FE3C4', size, spp, cam=(0.3, -11.5, 6.0), aim=(0.5, 0, 1.18), lens=66)
    p = Pip()
    shell = shiny('m', '#7C4DFF', rough=0.28, coat=0.6); cream = shiny('cream', WHITE, rough=0.4)
    X = 1.35
    body = rbox((2.1, 1.5, 1.5), shell, (X, 0.2, 0), bevel=0.24)
    face = rbox((1.3, 0.1, 0.62), cream, (X, -0.58, 0.6), bevel=0.05)
    t = label('def', shiny('ink', INK), (X, -0.645, 0.91), 0.46)
    fun = lathe([(0.18, 0), (0.22, 0.12), (0.56, 0.62), (0.6, 0.66), (0.62, 0.62), (0.3, 0.08)], shiny('gold', GOLD, rough=0.25), (X - 0.45, 0.2, 1.5))
    out = lathe([(0.0, 0.05), (0.33, 0.05), (0.36, 0), (0.42, 0), (0.44, 0.06), (0.44, 0.5)], cream, (X + 0.86, 0.2, 0.62)); out.rotation_euler = (0, math.radians(90), 0)
    inn = ball(0.27, shiny('pink', '#FF5FA8', rough=0.25))
    star = rbox((0.56, 0.56, 0.56), shiny('goldc', GOLD, rough=0.22), bevel=0.1, middle=True)
    N = 120
    base = [(o, o.location.copy()) for o in (body, face, t, fun, out)]

    def frame(f):
        # 0-34 the ball flies from his tail into the funnel, 34-66 the machine shakes, 66-100 a gold cube comes out
        u = tri(f, 4, 34)
        a, b = Vector((-0.75, -0.7, 0.9)), Vector((X - 0.45, 0.2, 2.0))
        inn.location = a.lerp(b, u) + Vector((0, 0, 1.35 * bump(u)))
        k = 1 - ease(tri(f, 33, 38)) if f < 100 else ease(tri(f, 104, 114))
        inn.scale = (k + .001,) * 3
        if f >= 100: inn.location = a
        work = bump(tri(f, 34, 68))
        shake = 0.05 * work * math.sin(f * 1.9)
        for o, at in base:
            o.location = at + Vector((shake, 0, 0))
            o.scale = (1 + 0.05 * work * math.sin(f * 0.95), 1, 1 - 0.06 * work * math.sin(f * 0.95))
            if o is not body: o.location.z = at.z * o.scale.z
        v = tri(f, 66, 96)
        go = Vector((X + 0.9 + 1.0 * ease(v), 0.2 - 0.55 * v, 0.28 + max(0.0, 0.42 * (1 - (v / .6) ** 2)) + 0.16 * bump((v - .6) / .4)))
        star.location = go
        star.rotation_euler = (0, math.radians(180) * ease(v), math.radians(25) * v)
        s = ease(tri(f, 66, 72)) * (1 - ease(tri(f, 110, 118)))
        star.scale = (s + .001,) * 3
        p.target = tuple(inn.location) if f < 36 else tuple(star.location) if 64 < f < 108 else (X, 0, 1.0) if f < 108 else None
        joy = bump(tri(f, 72, 112))
        p.pose(coil((-1.4, 0.15, 0), face=0.42, height=1.5 + 0.10 * bump(u) + 0.16 * abs(math.sin(f * 0.22)) * joy, sway=0.05 * work * math.sin(f * 0.6), nod=0.05),
               happy=joy, open=0.75 * joy, pupil=0.62 + 0.10 * joy, blink=blink_at(f, 50, 116))
    return N, frame


@clip
def while_loops(size, spp):
    """A while loop: he keeps going for as long as the sign says True."""
    setup('#FFA0B4', size, spp, cam=(7.6, -9.6, 5.6), aim=(0.15, 0.1, 1.0), lens=70)
    p = Pip(length=5.0, scale=0.92)
    belt = shiny('belt', INK, rough=0.55, coat=0); cream = shiny('cream', WHITE, rough=0.4)
    rbox((5.4, 1.75, 0.42), cream, (0, 0, 0), bevel=0.2)
    rbox((5.05, 1.3, 0.08), belt, (0, 0, 0.38), bevel=0.03)
    marks = [rbox((0.12, 1.12, 0.03), shiny('mk', '#8B5CF6', glow=0.2), (0, 0, 0.45), bevel=0.01) for _ in range(6)]
    for y in (-0.0,): rbox((0.12, 0.12, 2.0), shiny('post', INK), (-1.1, 1.25, 0), bevel=0.05)
    turn = math.radians(38)
    sign = rbox((1.55, 0.18, 0.74), shiny('on', '#1FB86B', rough=0.3, glow=0.12), (-1.1, 1.25, 1.95), bevel=0.12); sign.rotation_euler.z = turn
    word = label('True', shiny('w', '#FFFFFF', glow=0.4), (-1.1 + math.sin(turn) * 0.1, 1.25 - math.cos(turn) * 0.1, 2.32), 0.46, rot=(math.radians(90), 0, turn))
    N = 72

    def frame(f):
        u = f / N
        for i, m in enumerate(marks):
            m.location.x = 2.4 - ((i / 6 + u) % 1) * 4.8
        P = along(lambda d: [d, 0.0, 0.42], 1.95, 5.0, lift=0.50, wiggle=0.20, phase=-TAU * 2 * u, k=0.92)
        step = math.sin(TAU * 2 * u)
        P[:, 1] += 0.07 * step * (1 - smooth(np.linspace(0, 5, len(P)) / 1.6))
        P[:, 2] += 0.05 * abs(math.sin(TAU * 2 * u)) * (1 - smooth(np.linspace(0, 5, len(P)) / 1.6))
        glow = 1 + 0.035 * abs(math.sin(TAU * u))
        sign.scale = word.scale = (glow,) * 3
        p.pose(P, pupil=0.66, happy=0.35, open=0.55, tongue=0.55 + 0.3 * math.sin(TAU * 2 * u), blink=blink_at(f, 40))
    return N, frame


@clip
def files(size, spp):
    """A file: pages kept in a drawer. Open it, read it, close it."""
    setup('#7FE0B5', size, spp, cam=(0, -11.5, 6.4), aim=(0.1, 0, 1.72), lens=72)
    p = Pip(length=5.2, scale=0.86)
    shell = shiny('cab', '#6D42F0', rough=0.3, coat=0.5); front = shiny('fr', '#9A7BFF', rough=0.3); cream = shiny('cream', WHITE, rough=0.55); gold = shiny('gold', GOLD, rough=0.25)
    W, D = 2.5, 1.7
    rbox((W, 0.14, 2.1), shell, (0, 1.55, 0)); rbox((0.14, D, 2.1), shell, (-W / 2, 0.75, 0)); rbox((0.14, D, 2.1), shell, (W / 2, 0.75, 0))
    rbox((W + 0.14, D + 0.1, 0.14), shell, (0, 0.75, 2.02)); rbox((W, D, 0.12), shell, (0, 0.75, 0.0)); rbox((W, D, 0.1), shell, (0, 0.75, 1.0))
    rbox((W - 0.22, 0.14, 0.84), front, (0, -0.1, 0.13), bevel=0.05); rbox((0.6, 0.12, 0.12), gold, (0, -0.22, 0.5))
    drawer = [(rbox((W - 0.2, 0.14, 0.86), front, bevel=0.05), (0, -0.1, 1.12)), (rbox((0.6, 0.12, 0.12), gold), (0, -0.22, 1.52)),
              (rbox((0.08, 1.5, 0.6), front), (-W / 2 + 0.2, 0.65, 1.16)), (rbox((0.08, 1.5, 0.6), front), (W / 2 - 0.2, 0.65, 1.16)), (rbox((W - 0.4, 1.5, 0.08), front), (0, 0.65, 1.14)),
              (label('notes.txt', shiny('w', '#FFFFFF', glow=0.3), (0, 0, 0), 0.24), (0, -0.19, 1.78))]
    page = rbox((0.95, 0.05, 1.15), cream, bevel=0.02); lines = [rbox((0.62 if i < 3 else 0.4, 0.03, 0.06), shiny('ln', '#8B5CF6'), bevel=0.01) for i in range(4)]
    N = 150

    def frame(f):
        o = ease(tri(f, 6, 30)) * (1 - ease(tri(f, 122, 144)))
        for q, at in drawer:
            q.location = Vector(at) + Vector((0, -1.45 * o, 0))
        up = ease(tri(f, 24, 48)) * (1 - ease(tri(f, 104, 126)))
        # he comes up out of the drawer with the page, reads it out, and goes back down
        base = np.array([0.0, 0.72 - 1.45 * o, 0])
        z = 1.62 + 1.42 * up
        sw = 0.10 * math.sin(f * 0.10) * up
        ctrl = [base + [sw, -0.80, z - 0.1], base + [sw, -0.42, z - 0.06], base + [sw, -0.02, z - 0.1], base + [sw * .5, 0.16, z - 0.65], base + [0, 0.10, z - 1.3], base + [0.35, 0.2, 1.45],
                base + [0.75, 0.0, 1.42], base + [0.6, -0.45, 1.42], base + [-0.1, -0.5, 1.42], base + [-0.7, -0.3, 1.42], base + [-0.7, 0.3, 1.42]]
        ctrl = [np.maximum(c, [-9, -9, 1.42]) for c in ctrl]
        p.hide(o < 0.02)
        page.hide_render = up < 0.03
        for l in lines: l.hide_render = up < 0.03
        read = bump(tri(f, 48, 106))
        p.pose(spline(ctrl), pupil=0.62, happy=0.45 * read, open=0.35 * read * (0.5 + 0.5 * math.sin(f * 0.55)), blink=blink_at(f, 58, 100), look=(0.35 * math.sin(f * 0.25) * read, 0))
        pg = Vector(base + [0.98 + sw * .5, -0.35, z - 1.25 + 0.05 * math.sin(f * .1)])
        page.location = pg; page.rotation_euler = (0, math.radians(8 + 4 * math.sin(f * .1)), math.radians(-6))
        for i, l in enumerate(lines):
            a = page.rotation_euler.y; h = 0.92 - i * 0.2
            l.location = pg + Vector((math.sin(a) * h - (0.0 if i < 3 else 0.11), -0.04 + 0.0, math.cos(a) * h)); l.rotation_euler = page.rotation_euler
    return N, frame


@clip
def dictionaries(size, spp):
    """A dictionary: say the key, that door opens, there is its value."""
    setup('#B79CFF', size, spp, cam=(0, -12.2, 5.4), aim=(0, 0, 1.6), lens=80)
    p = Pip(length=3.4, scale=0.78)
    wall = shiny('wall', WHITE, rough=0.45); inside = shiny('in', INK, rough=0.8, coat=0)
    keys = [('tea', '#35CFA0'), ('pie', '#FF6B8B'), ('jam', '#FFC93C'), ('egg', '#4C9BFF')]
    S, G = 1.35, 0.16
    spots = [(-1, 1), (1, 1), (-1, 0), (1, 0)]
    full = 2 * S + 3 * G
    rbox((full, 0.16, full), wall, (0, 1.75, 0.05), bevel=0.05)
    for x in (-1, 0, 1): rbox((G, 1.8, full), wall, (x * (S + G), 0.85, 0.05), bevel=0.06)
    for z in (0, 1, 2): rbox((full, 1.8, G), wall, (0, 0.85, 0.05 + z * (S + G)), bevel=0.06)
    rbox((full - .1, 0.05, full - .1), inside, (0, 1.62, 0.1))
    doors = []
    for (sx, sz), (k, c) in zip(spots, keys):
        cx, cz = sx * (S + G) / 2, 0.05 + G + sz * (S + G)
        e = bpy.data.objects.new('hinge', None); bpy.context.scene.collection.objects.link(e); e.location = (cx + sx * S / 2, -0.06, cz)
        q = rbox((S - 0.04, 0.12, S - 0.04), shiny('d' + k, c, rough=0.3), (-sx * S / 2, 0, 0.02), bevel=0.05); q.parent = e
        t = label(k, shiny('ink', INK), (-sx * S / 2, -0.075, S * 0.56), 0.46); t.parent = e
        n = ball(0.075, shiny('gold', GOLD, rough=0.2)); n.location = (-sx * (S - 0.2), -0.11, S * 0.42); n.parent = e
        doors.append((e, sx, cx, cz))
    order = [1, 2, 0, 3]
    ONE = 48
    N = ONE * 4

    def frame(f):
        which = order[f // ONE]; u = f % ONE
        o = ease(tri(u, 2, 13)) * (1 - ease(tri(u, 36, 47)))
        for i, (e, sx, cx, cz) in enumerate(doors):
            e.rotation_euler.z = (sx * math.radians(112) * o) if i == which else 0
        e, sx, cx, cz = doors[which]
        out = ease(tri(u, 8, 20)) * (1 - ease(tri(u, 30, 41)))
        y = 0.95 - 1.42 * out
        zz = cz + 0.62 + 0.05 * math.sin(u * 0.4) * out
        P = spline([(cx, y - 0.42, zz + 0.05), (cx, y, zz), (cx, y + 0.45, zz - 0.03), (cx, max(y + 1.0, 0.7), zz - 0.22), (cx + .1, 1.2, cz + 0.28), (cx - .25, 1.0, cz + 0.24)])
        p.hide(out < 0.01)
        p.L = 3.4
        p.pose(P, pupil=0.64, happy=0.6 * bump(tri(u, 16, 34)), open=0.7 * bump(tri(u, 15, 33)), blink=blink_at(u, 13), look=(0.2 * -sx * out, 0))
    return N, frame


@clip
def classes(size, spp):
    """A class: one mould, as many little Pips as you like."""
    setup('#8CC4FF', size, spp, cam=(0, -11.8, 6.4), aim=(0.35, 0, 1.38), lens=66)
    minis = [Pip(length=5.0, scale=0.44) for _ in range(3)]
    p = Pip()
    cream = shiny('cream', WHITE, rough=0.4); pur = shiny('press', '#7C4DFF', rough=0.28, coat=0.6); gold = shiny('gold', GOLD, rough=0.25)
    X = 0.25
    rbox((5.6, 1.15, 0.34), cream, (1.95, -0.35, 0), bevel=0.12)
    marks = [rbox((0.10, 1.0, 0.03), shiny('mk', '#8B5CF6', glow=0.1), (0, -0.35, 0.33), bevel=0.01) for _ in range(8)]
    rbox((0.24, 0.24, 2.9), cream, (X, 0.62, 0), bevel=0.06)
    rbox((0.5, 1.3, 0.24), cream, (X, 0.05, 2.75), bevel=0.08)
    rod = rbox((0.18, 0.18, 1.3), gold, (X, -0.35, 1.9), bevel=0.05)
    head = rbox((1.22, 1.1, 0.72), pur, (X, -0.35, 1.7), bevel=0.16)
    t = label('Pip', shiny('w', '#FFFFFF', glow=0.3), (X, -0.93, 2.05), 0.36)
    N = 84
    STEP = 1.75

    def frame(f):
        go = ease(tri(f, 44, 78))         # the belt moves one place along
        down = ease(tri(f, 6, 18)) * (1 - ease(tri(f, 26, 40)))
        dz = -1.22 * down
        for o, z in ((rod, 1.9), (head, 1.72), (t, 2.08)): o.location.z = z + dz
        for i, m in enumerate(marks): m.location.x = -0.8 + ((i * 0.7 + STEP * go * 0.8) % 5.6)
        for i, q in enumerate(minis):
            place = i + go
            born = 1 if i else ease(tri(f, 18, 24))
            x = X + STEP * place
            q.hide(born < 0.5)
            pop = 1 + (0.18 * bump(tri(f, 26, 40)) if i == 0 else 0)
            hop = 0.12 * bump(tri(f, 26, 40)) if i == 0 else 0
            q.pose(coil((x, -0.30, 0.34 + hop), height=1.5 * pop, face=0.10, k=0.44, sway=0.06 * math.sin(TAU * f / N + i)), pupil=0.68, happy=0.4 if i else 0.7 * bump(tri(f, 28, 60)),
                   blink=blink_at(f, 60 + i * 6))
        p.target = (X, -0.35, 1.0) if f < 46 else tuple(minis[0].c)
        p.pose(coil((-1.95, 0.2, 0), face=0.5, height=1.55 - 0.16 * down, nod=0.10 * down, sway=0.04 * math.sin(TAU * f / N)), pupil=0.64, happy=0.6 * bump(tri(f, 26, 70)), open=0.6 * bump(tri(f, 26, 66)), blink=blink_at(f, 78))
    return N, frame


@clip
def exceptions(size, spp):
    """try and except: he slips, and something is there to catch him."""
    setup('#FF9FB0', size, spp, cam=(0, -12.6, 5.6), aim=(0, 0, 2.28), lens=62)
    p = Pip(length=5.6, scale=0.84)
    pur = shiny('ring', '#7C4DFF', rough=0.25, coat=0.6); cream = shiny('cream', WHITE, rough=0.4)
    ring = tube_mesh('ring', 120, 20, pur)
    a = np.linspace(0, TAU * 1.004, 120)
    skin_tube(ring, np.array([[1.75 * math.cos(x), 1.75 * math.sin(x), 0.95] for x in a]), np.full(120, 0.14), (0, 0, 1))
    for i in range(6):
        x = TAU * i / 6; rbox((0.18, 0.18, 0.95), cream, (1.72 * math.cos(x), 1.72 * math.sin(x), 0), bevel=0.06)
    rings, seg = 24, 96
    mat = shiny('net', '#FFE08A', rough=0.5, coat=0.1)
    net = lathe([(1.7 * i / (rings - 1) + 1e-4, 0) for i in range(rings)], mat, seg=seg)
    base = np.array([v.co[:] for v in net.data.vertices]); rr = np.linalg.norm(base[:, :2], axis=1)
    t = label('except', shiny('w', '#FFFFFF', glow=0.3), (0, -1.93, 0.95), 0.34)
    N = 60

    def frame(f):
        u = f / N
        # up in the air for most of it, then a deep soft landing
        air = 0.74
        if u < air:
            v = u / air; z = 0.98 + 1.95 * 4 * v * (1 - v); dip = 0.10 * math.sin(v * 26) * math.exp(-v * 7)
        else:
            v = (u - air) / (1 - air); z = 0.98 - 0.52 * bump(v); dip = 0.52 * bump(v)
        co = base.copy(); co[:, 2] = 0.95 - dip * (1 - smooth(rr / 1.72)) ** 0.8
        net.data.vertices.foreach_set('co', co.ravel()); net.data.update()
        sq = bump((u - air) / (1 - air)) if u > air else 0
        fly = bump(u / air) if u < air else 0
        # stretched on the way up, squashed as he lands
        P = coil((0, 0, z), height=1.42 + 0.35 * fly - 0.42 * sq, face=0.0, k=0.84, sway=0.08 * math.sin(TAU * u), turn=0.0, nod=0.1 * sq)
        p.pose(P, pupil=0.36 + 0.34 * (1 - fly) if u < 0.4 else 0.66, happy=0.85 * ease((u - 0.38) * 4) * (1 - 0.6 * sq), open=0.35 + 0.65 * fly, blink=blink_at(f, 52, n=5))
    return N, frame


@clip
def str_methods(size, spp):
    """A string method: the same thing goes in and a changed copy comes out."""
    setup('#FFB3DC', size, spp, cam=(6.6, -9.6, 6.0), aim=(0.35, 0, 1.0), lens=70)
    p = Pip(length=5.0, scale=0.9)
    pur = shiny('arch', '#7C4DFF', rough=0.25, coat=0.6); cream = shiny('cream', WHITE, rough=0.55, coat=0)
    rbox((14, 1.3, 0.08), cream, (0, 0, 0), bevel=0.03)
    arch = tube_mesh('arch', 100, 24, pur)
    a = np.linspace(0, math.pi, 60)
    line = np.vstack([[[0, -1.02, z] for z in np.linspace(0, 0.95, 20)], [[0, -1.02 * math.cos(x), 1.0 + 1.02 * math.sin(x)] for x in a], [[0, 1.02, z] for z in np.linspace(0.95, 0, 20)]])
    skin_tube(arch, line, np.full(100, 0.27), (1, 0, 0))
    sign = rbox((0.16, 1.8, 0.54), shiny('gold', GOLD, rough=0.25), (0, 0, 2.2), bevel=0.06);     t = label('.upper()', shiny('ink', INK), (0.09, 0, 2.45), 0.36, rot=(math.radians(90), 0, math.radians(90)))
    gold = np.array(lin('#FFC21F')); amber = np.array(lin('#FF8A1F'))

    def paint(v, col):
        on = smooth((v[:, 0] + 0.05) / 0.1)[:, None]      # everything past the arch comes out gold
        new = gold * (1 - smooth((0.35 - v[:, 2]) / 0.5)[:, None] * 0.4) + amber * smooth((0.35 - v[:, 2]) / 0.5)[:, None] * 0.4
        return col * (1 - on) + new * on
    p.paint = paint
    N = 110

    def frame(f):
        u = f / N
        s = -4.6 + 14.2 * u
        P = along(lambda d: [d, 0.0, 0.08], s, 5.0, lift=0.42, wiggle=0.16, phase=0.6, k=0.9)
        j = bump((u - 0.26) / 0.42)
        sign.location.z = 2.2 + 0.07 * j * math.sin(f * 0.8); t.location.z = sign.location.z + 0.25
        p.target = None
        p.pose(P, pupil=0.62, happy=0.6 * ease((u - 0.42) * 5), tongue=bump((u - 0.12) / 0.16), open=0.4 * bump((u - 0.42) / 0.4))
    return N, frame


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    name, out = argv[0], argv[1]
    size, spp, every = int(argv[2]) if len(argv) > 2 else 720, int(argv[3]) if len(argv) > 3 else 40, int(argv[4]) if len(argv) > 4 else 1
    os.makedirs(out, exist_ok=True)
    n, frame = CLIPS[name](size, spp)
    t0 = time.time()
    for f in range(0, n, every):
        path = os.path.join(out, f'{name}-{f:04d}.png')
        if every == 1 and os.path.exists(path): continue
        frame(f)
        bpy.context.view_layer.update()
        bpy.context.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
    print('SECS', name, n, round(time.time() - t0, 1))
