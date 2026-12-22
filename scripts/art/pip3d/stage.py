"""The set every clip shares: a plain bright floor, soft light, a camera looking down like a toy photograph."""
import math
import bpy
import bmesh
from mathutils import Vector
from rig import inp, lin, shiny


def setup(floor, size=720, samples=40, cam=(0, -12, 7.6), aim=(0, 0, 0.75), lens=62, light=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 5
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = size, size * 3 // 4
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.86, 0.84, 1, 1)
    bg.inputs['Strength'].default_value = 0.42 * light
    m = shiny('floor', floor, rough=0.9, coat=0, glow=0.0)
    bpy.ops.mesh.primitive_plane_add(size=4000)
    bpy.context.active_object.data.materials.append(m)
    def area(loc, power, size_, color):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = power * light; l.size = size_; l.color = color
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    # one sun for an even floor with soft shadows, two big panels only for the shine on him
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = 2.05 * light; s.angle = math.radians(16); s.color = (1, 0.97, 0.92)
    so = bpy.data.objects.new('sun', s); sc.collection.objects.link(so); so.rotation_euler = (math.radians(38), math.radians(-24), math.radians(-14))
    area((-5, -5, 7), 130, 2.6, (1, 1, 1))
    area((5.5, 3.5, 5), 150, 3, (1, 0.82, 0.95))
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.clip_end = 5000
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); sc.camera = o
    o.location = cam
    o.rotation_euler = (Vector(aim) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    return sc


def rbox(size, mat, loc=(0, 0, 0), bevel=0.08, rot=(0, 0, 0), name='box', middle=False):
    """A box with soft edges. loc is the middle of its underside, or of the whole box with middle=True."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, 0 if middle else size[2] / 2), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.49), segments=6, profile=0.5, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    return ob


def ball(r, mat, loc=(0, 0, 0), name='ball'):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=loc)
    o = bpy.context.active_object; o.name = name
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat)
    return o


def lathe(profile, mat, loc=(0, 0, 0), seg=96, square=0.0, name='lathe'):
    """Spin a list of (radius, z) round the middle. square 0..1 pushes the circle towards a rounded square."""
    n = len(profile)
    def rad(a):
        if not square: return 1
        p = 2 + 3 * square
        return (abs(math.cos(a)) ** p + abs(math.sin(a)) ** p) ** (-1 / p)
    v = [(r * rad(a) * math.cos(a), r * rad(a) * math.sin(a), z) for r, z in profile for a in (2 * math.pi * j / seg for j in range(seg))]
    f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f)
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.location = loc
    return ob


def label(text, mat, loc, size=0.5, rot=(math.radians(90), 0, 0), depth=0.012):
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.size = size; c.extrude = depth; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.bevel_depth = 0.0
    try:
        c.font = bpy.data.fonts.load(FONT)
    except Exception as e:
        print('font', e)
    c.materials.append(mat)
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o


FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
