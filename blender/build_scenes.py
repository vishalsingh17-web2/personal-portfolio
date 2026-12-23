"""Renders the desktop page's pictures and scroll sequences from blender/device.blend.

Run from the repository root, after build_device.py:
  Blender --background --python blender/build_scenes.py -- [--only name,name] [--draft out_dir] [--steps n] [--missing]

Everything is in Blender space: x right, y away from the camera, z up. Every scene is lit like a
product photograph: white softboxes, real materials, and nothing that glows. Project stills stand on
coloured paper. Sequences are transparent frames that the page plays as it scrolls; each work
sequence acts out one statement in src/components/site/story.ts.
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
option = lambda name: argv[argv.index(name) + 1] if name in argv else None
only = (option('--only') or '').split(',') if option('--only') else None
draft = option('--draft')
steps = int(option('--steps') or 0)
missing = '--missing' in argv
STILL, QUALITY = 0.05, 87  # how much noise still counts as not moving; WebP quality
OUT = draft or os.path.join(ROOT, 'public/images')
os.makedirs(OUT, exist_ok=True)
rad = math.radians
DW, DH, DR = 2.8665, 6.174, 0.441  # the display, as in build_device.py

bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'blender/device.blend'))
scene = bpy.context.scene
for obj in [o for o in bpy.data.objects if o.type in ('LIGHT', 'CAMERA')]:
    bpy.data.objects.remove(obj)

# The phone becomes a collection that each scene places as often as it needs.
phone = bpy.data.collections.new('phone')
rig = bpy.data.objects['device']
rig.matrix_world = Matrix()
for obj in [rig, *rig.children]:
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    phone.objects.link(obj)
display = next((o for o in phone.objects if o.name.startswith('display')), None)
# Strong rim lights would wash the screen out, so its glass barely reflects.
display.active_material.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.08

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = 'CYCLES'
scene.cycles.use_denoising = scene.cycles.denoising_use_gpu = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Punchy'
scene.view_settings.exposure = 0.75
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    scene.cycles.device = 'GPU'
except Exception as error:
    print('GPU rendering unavailable:', error)

# Even, colourless light from everywhere; the softboxes do the rest.
sky = scene.world.node_tree.nodes['Background']
sky.inputs['Color'].default_value = (1, 0.98, 0.95, 1)
KEY, FILL = (1.0, 0.965, 0.91), (0.93, 0.97, 1.0)


def linear(hex_color):
    channel = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(channel(int(hex_color[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


def material(name, hex_color, roughness=0.4, metallic=0.0, emit=0.0, grain=0.0, scale=60, **extra):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = linear(hex_color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    if emit:
        b.inputs['Emission Color'].default_value = linear(hex_color)
        b.inputs['Emission Strength'].default_value = emit
    for key, value in extra.items():
        b.inputs[key.replace('_', ' ')].default_value = value
    if grain:  # Fine surface wear, so nothing looks moulded from plastic.
        noise, bump = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeBump')
        noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = scale, 8
        bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = grain, 0.02
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], b.inputs['Normal'])
        ramp = nodes.new('ShaderNodeMapRange')
        ramp.inputs['To Min'].default_value, ramp.inputs['To Max'].default_value = roughness * 0.75, min(1, roughness * 1.3)
        links.new(noise.outputs['Fac'], ramp.inputs['Value'])
        links.new(ramp.outputs['Result'], b.inputs['Roughness'])
    return m


def wood(name, pale, dark, roughness=0.42, grain=(0.5, 9, 9)):
    """Straight grain that runs along x, or along z for turned pieces."""
    m = material(name, pale, roughness, Coat_Weight=0.15, Coat_Roughness=0.35)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    where, stretch, noise, ramp = (nodes.new(f'ShaderNode{n}') for n in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB'))
    stretch.inputs['Scale'].default_value = grain
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value, noise.inputs['Distortion'].default_value = 1.6, 9, 0.5
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = linear(dark), linear(pale)
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.34, 0.62
    links.new(where.outputs['Object'], stretch.inputs['Vector'])
    links.new(stretch.outputs['Vector'], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    return m


BOXWOOD = wood('boxwood', 'd3a768', 'b07f42')
TURNED = wood('turned wood', 'd3a768', 'bd8d50', grain=(5, 5, 0.6))
WALNUT = wood('walnut', '6b452c', '43291a')
EBONY = material('ebony', '14110f', 0.24, grain=0.04, scale=40, Coat_Weight=0.5)
IVORY = material('ivory', 'dcc8a0', 0.3, grain=0.04, scale=40, Coat_Weight=0.4)
CARD = material('card', 'efe6d0', 0.72, grain=0.05, scale=90)
MARIGOLD = material('marigold', 'eda51f', 0.38, grain=0.03, scale=60, Coat_Weight=0.25)
RED = material('red', 'c8321f', 0.4, grain=0.03, scale=60, Coat_Weight=0.25)
INK = material('ink', '17211c', 0.6)
STEEL = material('steel', 'b4b7ba', 0.26, 1, grain=0.05, scale=200)
GRAPHITE = material('graphite', '35373a', 0.4, 0.9, grain=0.05, scale=200)
BRASS = material('brass', 'c99a45', 0.24, 1, grain=0.06, scale=30)
RUBBER = material('rubber', '131313', 0.55)
CLAY = material('clay', 'a4532f', 0.8, grain=0.25, scale=30)
SOIL = material('soil', '2a1a10', 0.95, grain=1.0, scale=26)
LEAF = material('leaf', '3f8a34', 0.42, grain=0.2, scale=14, Subsurface_Weight=0.2, Subsurface_Scale=0.06)
BOARD = material('board', '123c2f', 0.35, Coat_Weight=0.5)
LAMP = material('lamp', 'ffb52e', emit=3)

made = []


def keep(obj):
    scene.collection.objects.link(obj)
    made.append(obj)
    return obj


def mesh_from(op, mat, name, **kw):
    op(**kw)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    made.append(obj)
    return obj


def soften(obj, width=0.04, segments=4):
    b = obj.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments, b.limit_method = width, segments, 'ANGLE'
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def slab(size, at, mat, radius=0.3, bevel=0.03, turn=0):
    """Box with rounded vertical corners and soft edges."""
    w, d, h = size
    pts = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(13):
            a = rad(a0 + 90 * i / 12)
            pts.append((cx * (w / 2 - radius) + radius * math.cos(a), cy * (d / 2 - radius) + radius * math.sin(a)))
    n = len(pts)
    verts = [(x, y, z) for z in (-h / 2, h / 2) for x, y in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mesh = bpy.data.meshes.new('slab')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = keep(bpy.data.objects.new('slab', mesh))
    obj.location, obj.rotation_euler = at, (0, 0, turn)
    return soften(obj, bevel)


def device(matrix):
    e = bpy.data.objects.new('phone', None)
    e.instance_type, e.instance_collection = 'COLLECTION', phone
    keep(e)
    e.matrix_world = matrix
    return e


def pose(at, x=0, y=0, z=0):
    return Matrix.Translation(at) @ Euler((rad(x), rad(y), rad(z))).to_matrix().to_4x4()



def light(at, w, h, watts, color=KEY, target=(0, 0, 1)):
    data = bpy.data.lights.new('light', 'AREA')
    data.shape, data.size, data.size_y, data.energy, data.color = 'RECTANGLE', w, h, watts, color
    obj = keep(bpy.data.objects.new('light', data))
    obj.location = at
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.visible_camera = False


def studio(target=(0, 0, 1), power=1.0, ambient=0.22):
    """A large key from the upper left, a weak fill, and a strip behind that draws the edges."""
    sky.inputs['Strength'].default_value = ambient
    light((-6.5, -3.5, 9), 4.5, 4.5, 1500 * power, KEY, target)
    light((8, -6, 5), 5, 5, 190 * power, FILL, target)
    light((4, 7.5, 6.5), 7, 1.2, 620 * power, FILL, target)


def paper(hex_color, back=7.0):
    """A sheet of coloured paper that curves up behind the subject."""
    radius, profile = 5.0, [(-60, 0)]
    profile += [(back + radius * math.sin(rad(a)), radius - radius * math.cos(rad(a))) for a in range(0, 91, 3)] + [(back + radius, 60)]
    mesh = bpy.data.meshes.new('paper')
    mesh.from_pydata([(x, y, z) for y, z in profile for x in (-90, 90)], [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(profile) - 1)])
    mesh.materials.append(material('paper', hex_color, 0.95, grain=0.03, scale=300))
    for p in mesh.polygons:
        p.use_smooth = True
    return keep(bpy.data.objects.new('paper', mesh))


def view(at, target, lens, size, focus=None, fstop=2.8, shift=0.0):
    camera.location = at
    camera.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens, camera.data.shift_x = lens, shift
    camera.data.dof.use_dof = focus is not None
    if focus is not None:
        camera.data.dof.focus_distance = (Vector(focus) - Vector(at)).length
        camera.data.dof.aperture_fstop = fstop
    scene.render.resolution_x, scene.render.resolution_y = size


def screen(name):
    display.hide_render = name is None
    if name:
        tex = next(n for n in display.active_material.node_tree.nodes if n.type == 'TEX_IMAGE')
        tex.image = bpy.data.images.load(os.path.join(ROOT, f'blender/screens/{name}.png'), check_existing=True)


def place(start, matrix):
    """Moves everything made since `start` into position."""
    bpy.context.view_layer.update()
    for obj in made[start:]:
        obj.matrix_world = matrix @ obj.matrix_world


def spin(degrees, axis):
    return Matrix.Rotation(rad(degrees), 4, axis)


def move(x, y, z):
    return Matrix.Translation((x, y, z))


def cylinder(radius, depth, at, mat, bevel=0.03, vertices=96):
    return soften(mesh_from(bpy.ops.mesh.primitive_cylinder_add, mat, 'cylinder', radius=radius, depth=depth, vertices=vertices, location=at), bevel)


def tube(points, radius, mat):
    curve = bpy.data.curves.new('tube', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', radius, 10, True
    s = curve.splines.new('NURBS')
    s.points.add(len(points) - 1)
    for p, co in zip(s.points, points):
        p.co = (*co, 1)
    s.use_endpoint_u, s.order_u, s.resolution_u = True, 3, 24
    curve.materials.append(mat)
    return keep(bpy.data.objects.new('tube', curve))


def turned(profile, at, mat, smooth=2):
    """A lathe-turned piece. Repeat a point in the profile to keep an edge crisp."""
    mesh = bpy.data.meshes.new('turned')
    mesh.from_pydata([(r, 0, z) for r, z in profile], [(i, i + 1) for i in range(len(profile) - 1)], [])
    mesh.materials.append(mat)
    obj = keep(bpy.data.objects.new('turned', mesh))
    obj.location = at
    if smooth:
        sub = obj.modifiers.new('curve', 'SUBSURF')
        sub.levels = sub.render_levels = smooth
    s = obj.modifiers.new('spin', 'SCREW')
    s.steps = s.render_steps = 128
    s.use_smooth_shade, s.use_normal_calculate, s.use_merge_vertices = True, True, True
    return obj


def panel(w, h, depth, at, mat, radius=0.16, bevel=0.03):
    """A slab that stands up and faces the camera."""
    obj = slab((w, h, depth), (0, 0, 0), mat, radius, bevel)
    obj.matrix_world = pose(at, x=90)
    return obj


ease = lambda t: (lambda c: c * c * (3 - 2 * c))(max(0.0, min(1.0, t)))
span = lambda t, a, b: ease((t - a) / (b - a))
mix = lambda a, b, t: a + (b - a) * t

def letters(text, size, mat, matrix, align='CENTER'):
    """Flat lettering in Blender's own font. It reads along x and faces up until `matrix` turns it."""
    curve = bpy.data.curves.new('letters', 'FONT')
    curve.body, curve.size, curve.align_x, curve.align_y = text, size, align, 'CENTER'
    curve.extrude = 0.004
    curve.materials.append(mat)
    obj = keep(bpy.data.objects.new('letters', curve))
    obj.matrix_world = matrix
    return obj


def prism(points, depth, mat, bevel=0.02):
    """Extrudes a flat outline upwards from z = 0."""
    n = len(points)
    mesh = bpy.data.meshes.new('prism')
    mesh.from_pydata([(x, y, z) for z in (0, depth) for x, y in points], [],
                     [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    mesh.materials.append(mat)
    obj = keep(bpy.data.objects.new('prism', mesh))
    if bevel:
        soften(obj, bevel, 3)
    for p in mesh.polygons:
        p.use_smooth = False
    return obj


def ball(radius, at, mat, stretch=(1, 1, 1)):
    obj = mesh_from(bpy.ops.mesh.primitive_uv_sphere_add, mat, 'ball', radius=radius, location=at, segments=48, ring_count=24)
    obj.scale = stretch
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def between(a, b, profile, mat):
    """A turned piece that runs from a to b. The profile gives (radius, share of the length)."""
    a, b = Vector(a), Vector(b)
    length = (b - a).length
    obj = turned([(r, t * length) for r, t in profile], (0, 0, 0), mat, 1)
    obj.matrix_world = Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return obj


WIDE = (2000, 1250)
STAND = Matrix.Rotation(rad(90), 4, 'X')  # turns something flat to face the camera


# Stills: the subject stands on the right, the words go on the left.

def storage():
    """A stack of drives."""
    paper('d8cdb4')
    studio((0, 0, 1), 1.0)
    for i, mat in enumerate((GRAPHITE, STEEL, GRAPHITE, STEEL, GRAPHITE)):
        start = len(made)
        z = 0.27 + i * 0.5
        slab((2.3, 3.2, 0.42), (0, 0, z), mat, 0.2, 0.05)
        slab((2.32, 3.22, 0.02), (0, 0, z), RUBBER, 0.2, 0.004)
        slab((0.26, 0.04, 0.035), (-.8, -1.59, z + 0.09), LAMP, 0.015, 0.005)
        for x in (0.55, 0.82):
            slab((0.18, 0.04, 0.07), (x, -1.59, z - 0.1), RUBBER, 0.015, 0.005)
        place(start, spin(30 + (0, 3, -2, 4, -5)[i], 'Z'))
    tube([(1.5, -1.0, 0.62), (2.1, -1.9, 0.6), (2.6, -2.3, 0.06), (4.6, -2.9, 0.06), (9, -1.5, 0.06)], 0.05, RUBBER)
    view((-1.6, -13, 4.4), (0, 0, 1.2), 56, WIDE, focus=(-.4, -1.4, 1.2), fstop=2, shift=-0.17)


def coin_mesh(mat):
    mesh = bpy.data.meshes.new('coin')
    n = 360
    ring = lambda r, z, notch=0.0: [((r - (notch if i % 3 == 0 else 0)) * math.cos(math.tau * i / n), (r - (notch if i % 3 == 0 else 0)) * math.sin(math.tau * i / n), z) for i in range(n)]
    rings = [ring(0.56, -.075), ring(0.58, -.1), ring(0.66, -.1), ring(0.68, -.08, .012), ring(0.68, .08, .012), ring(0.66, .1), ring(0.58, .1), ring(0.56, .075)]
    faces = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(rings) - 1) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + i for i in range(n))]
    mesh.from_pydata([v for r in rings for v in r], [], faces)
    mesh.materials.append(mat)
    return mesh


def finance():
    """Coins stacked into a rising chart."""
    paper('1f5a45')
    studio((0, 0, 1), 1.05)
    random.seed(4)
    brass, steel = coin_mesh(BRASS), coin_mesh(STEEL)
    for i, count in enumerate((2, 5, 4, 8, 12)):
        for c in range(count):
            coin = keep(bpy.data.objects.new('coin', steel if i in (1, 3) else brass))
            coin.location = ((i - 2) * 1.42 + random.uniform(-.045, .045), (i - 2) * 0.5 + random.uniform(-.045, .045), 0.1 + c * 0.204)
            coin.rotation_euler = (0, 0, random.uniform(0, 6))
    view((-3.6, -10.5, 3.6), (0.2, 0, 1.05), 39, WIDE, focus=(0.9, 0, 1.0), fstop=2, shift=-0.23)


def farm():
    """A seedling and the sensor that reads its soil."""
    paper('d9a441')
    studio((0, 0, 1.6), 1.0)
    turned([(0, 0), (1.0, 0), (1.0, 0), (1.05, .06), (1.3, 1.35), (1.3, 1.35), (1.45, 1.35), (1.45, 1.35), (1.5, 1.72), (1.5, 1.72), (1.36, 1.74), (1.3, 1.5), (0, 1.5)], (0, 0, 0), CLAY, 2)
    ground = mesh_from(bpy.ops.mesh.primitive_circle_add, SOIL, 'soil', radius=1.32, vertices=96, fill_type='TRIFAN', location=(0, 0, 1.58))
    sub = ground.modifiers.new('fine', 'SUBSURF')
    sub.subdivision_type, sub.levels, sub.render_levels = 'SIMPLE', 5, 6
    tex = bpy.data.textures.new('clods', 'CLOUDS')
    tex.noise_scale, tex.noise_depth = 0.16, 3
    bump = ground.modifiers.new('clods', 'DISPLACE')
    bump.texture, bump.strength, bump.texture_coords = tex, 0.2, 'GLOBAL'
    tube([(-.2, 0, 1.5), (-.26, 0, 2.3), (-.15, 0, 3.0), (-.18, 0, 3.7)], 0.05, LEAF)
    leaf((-.18, 0, 3.65), -14, 1.55, 0.62)
    leaf((-.18, 0, 3.65), 168, 1.4, 0.8)
    leaf((-.16, 0, 3.05), 62, 0.95, 0.95)
    leaf((-.16, 0, 2.95), 236, 0.95, 0.85)
    start = len(made)
    panel(0.62, 0.8, 0.05, (0, 0, 1.4), BOARD, 0.05, 0.01)
    for x in (-.16, .16):
        panel(0.16, 1.4, 0.05, (x, 0, 0.35), BOARD, 0.05, 0.01)
        panel(0.09, 1.2, 0.056, (x, 0, 0.4), BRASS, 0.03, 0.005)
    panel(0.2, 0.18, 0.09, (-.1, -.03, 1.38), RUBBER, 0.02, 0.01)
    panel(0.05, 0.05, 0.07, (.2, -.03, 1.3), LAMP, 0.01, 0.005)
    place(start, move(.72, -.45, 1.0) @ spin(12, 'Z') @ spin(7, 'Y'))
    slab((1.5, .8, .07), (3.1, -1.0, .06), BOARD, .06, .01)
    slab((.5, .5, .08), (3.0, -1.0, .13), STEEL, .03, .01)
    slab((.05, .05, .05), (3.6, -1.2, .12), LAMP, .01, .005)
    for i in range(12):
        for y in (-1.34, -.66):
            slab((.05, .05, .1), (2.46 + i * .115, y, .12), BRASS, .01, .004)
    for i, mat in enumerate((RED, RUBBER, CARD)):
        tube([(.8 + i * .08, -.45, 2.72), (1.0 + i * .09, -.45, 3.2), (1.9 + i * .08, -.7, 2.9), (2.2 + i * .06, -1.0, 1.0), (2.46 + i * .115, -.9, .5), (2.46 + i * .115, -.66, .15)], 0.026, mat)
    view((-2.0, -13, 4.6), (0.75, 0, 2.05), 49, WIDE, focus=(0, -.4, 2.4), fstop=2, shift=-0.15)


def leaf(at, yaw, length, lift):
    rows, cols, verts = 40, 17, []
    for r in range(rows):
        t = r / (rows - 1)
        half = 0.30 * length * math.sin(math.pi * t ** 0.72) ** 0.85 if 0 < t < 1 else 0.002
        for c in range(cols):
            s = c / (cols - 1) * 2 - 1
            vein = 0.012 * math.cos(t * 46 + abs(s) * 7) * (1 - abs(s))
            verts.append((t * length, s * half, lift * math.sin(t * 2.5) * length * 0.5 + abs(s) ** 1.3 * half * 0.42 + vein))
    faces = [(r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c) for r in range(rows - 1) for c in range(cols - 1)]
    mesh = bpy.data.meshes.new('leaf')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(LEAF)
    obj = keep(bpy.data.objects.new('leaf', mesh))
    obj.location, obj.rotation_euler = at, (0, 0, rad(yaw))
    obj.modifiers.new('thickness', 'SOLIDIFY').thickness = 0.014
    for p in mesh.polygons:
        p.use_smooth = True


def chat():
    """Three tin cans on one string: a group chat."""
    paper('2b4a5a')
    studio((0, 0, .8), 1.05)
    knot = Vector((0.1, -.1, .75))
    for x, y, yaw, band in ((-1.6, -1.1, 205, CARD), (2.5, -.9, -28, MARIGOLD), (.7, 2.6, 78, RED)):
        start = len(made)
        ribs = [(.8 + (.018 if i % 2 else 0), .12 + i * .05) for i in range(5)] + [(.8 + (.018 if i % 2 else 0), 1.68 + i * .05) for i in range(5)]
        turned([(0, .06), (.74, .06), (.74, .06), (.76, 0), (.82, 0), (.82, .06), (.8, .1)] + ribs + [(.8, 1.94), (.83, 1.98), (.83, 2.02), (.78, 2.02), (.77, 1.98), (.77, .1), (0, .1)], (0, 0, 0), STEEL, 1)
        turned([(.812, .42), (.812, .42), (.812, 1.6), (.812, 1.6)], (0, 0, 0), band, 0)
        place(start, move(x, y, .83) @ spin(yaw, 'Z') @ spin(90, 'Y'))
        away = Vector((x, y, .83))
        tube([away + (knot - away).normalized() * -.1, away.lerp(knot, .5) - Vector((0, 0, .1)), knot], .025, IVORY)
    ball(.075, knot, IVORY)
    view((-2.4, -12.5, 6.2), (0.75, 0, .7), 35, WIDE, focus=(0, -.8, .9), fstop=2.4, shift=-0.2)


def fall():
    """A fall in four stages, acted out by jointed wooden figures."""
    paper('a63a26')
    studio((0, 0, 1.4), 1.1)
    # Angles run clockwise from straight up: lean, head, then (upper, lower) for two legs and two arms.
    stages = [(-3.3, 3, 0, (162, 176), (198, 214), (204, 188), (156, 132)),
              (-1.4, 27, 34, (168, 214), (214, 236), (112, 84), (138, 104)),
              (0.9, 60, 48, (222, 246), (244, 274), (100, 78), (124, 92)),
              (3.8, 89, 78, (268, 270), (272, 306), (82, 70), (108, 88))]
    for x, *angles in stages:
        figure(x, *angles)
    view((.2, -17, 4.2), (1.2, 0, 1.3), 39, WIDE, focus=(0.6, -.4, 1.4), fstop=2.8, shift=-0.17)


def figure(x, lean, head, leg, leg2, arm, arm2):
    start = len(made)
    way = lambda a: Vector((math.sin(rad(a)), 0, math.cos(rad(a))))
    limb = [(.0, 0), (.09, .03), (.12, .2), (.105, .55), (.075, .93), (0, 1)]
    hip = Vector((0, 0, 0))
    waist, chest = hip + way(lean) * .32, hip + way(lean) * 1.12
    between(hip - way(lean) * .22, waist, [(0, 0), (.2, .06), (.29, .45), (.25, .85), (0, 1)], TURNED)
    ball(.15, waist, TURNED)
    between(waist + way(lean) * .04, chest + way(lean) * .1, [(0, 0), (.19, .05), (.27, .4), (.33, .75), (.24, .95), (0, 1)], TURNED)
    ball(.095, chest + way(lean) * .17, TURNED)
    neck = chest + way(lean) * .2
    between(neck, neck + way(head) * .56, [(0, 0), (.12, .06), (.19, .4), (.215, .68), (.13, .95), (0, 1)], TURNED)
    side = Vector((0, .19, 0))
    for sign, (upper, lower) in ((-1, leg), (1, leg2)):
        a = hip + side * sign * .8 - way(lean) * .12
        b = a + way(upper) * .82
        c = b + way(lower) * .8
        for p, r in ((a, .12), (b, .105), (c, .08)):
            ball(r, p, TURNED)
        between(a, b, [(r * 1.25, t) for r, t in limb], TURNED)
        between(b, c, limb, TURNED)
        toe = way(lower - 82)
        between(c - toe * .08 + way(lower) * .07, c + toe * .34 + way(lower) * .09, [(0, 0), (.09, .1), (.095, .5), (.06, .92), (0, 1)], TURNED)
    for sign, (upper, lower) in ((-1, arm), (1, arm2)):
        a = chest + side * sign * 1.95 - way(lean) * .04
        b = a + way(upper) * .6
        c = b + way(lower) * .56
        for p, r in ((a, .11), (b, .085), (c, .065)):
            ball(r, p, TURNED)
        between(a, b, limb, TURNED)
        between(b, c, [(r * .82, t) for r, t in limb], TURNED)
        between(c, c + way(lower) * .27, [(0, 0), (.06, .15), (.08, .5), (.05, .9), (0, 1)], TURNED)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    low = min((o.evaluated_get(graph).matrix_world @ Vector(c)).z for o in made[start:] for c in o.evaluated_get(graph).bound_box)
    place(start, move(x, 0, -low))


def chess():
    """The puzzle's answer: a rook on the back rank."""
    paper('1f5a45', 24).location.z = -.2
    studio((0, 1, 1), 1.0, 0.2)
    base = [(0, 0), (.56, 0), (.56, 0), (.58, .1), (.5, .2), (.5, .26), (.42, .32), (.36, .36)]
    pawn = base + [(.24, .6), (.18, 1.0), (.18, 1.0), (.32, 1.06), (.32, 1.12), (.18, 1.18), (.3, 1.32), (.34, 1.5), (.28, 1.68), (.12, 1.8), (0, 1.82)]
    king = base + [(.28, .8), (.22, 1.5), (.24, 1.9), (.24, 1.9), (.42, 1.98), (.42, 2.05), (.28, 2.12), (.3, 2.3), (.42, 2.75), (.42, 2.75), (.36, 2.82), (.14, 2.94), (.1, 3.0), (0, 3.02)]
    rook = base + [(.32, .7), (.27, 1.2), (.3, 1.45), (.3, 1.45), (.46, 1.52), (.46, 1.58), (.42, 1.62), (.44, 1.7), (.45, 2.02), (.45, 2.02), (.32, 2.02), (.32, 2.02), (.3, 1.84), (.3, 1.84), (0, 1.84)]
    green = material('square', '1f5a45', 0.45, grain=0.04, scale=200)
    for x in range(-14, 14):
        for y in range(-4, 14):
            slab((1.5, 1.5, 0.2), (x * 1.5, y * 1.5, -.1), CARD if (x + y) % 2 else green, 0.012, 0.004)
    turned(king, (3.0, 1.5, 0), EBONY)
    slab((.09, .09, .42), (3.0, 1.5, 3.2), EBONY, .02, .015)
    slab((.3, .09, .09), (3.0, 1.5, 3.24), EBONY, .02, .015)
    for x in (1.5, 3.0, 4.5):
        turned(pawn, (x, 0, 0), EBONY)
    turned(rook, (0, 1.5, 0), IVORY)
    for a in range(4):
        cut = slab((1.2, .16, .3), (0, 1.5, 2.05), RUBBER, .01, .002, rad(a * 45))
        cut.hide_render = True
        boolean = made[-2 - a].modifiers.new('cut', 'BOOLEAN')
        boolean.object, boolean.solver = cut, 'EXACT'
    view((-3.4, -8.6, 3.2), (1.3, 1.0, 1.25), 42, WIDE, focus=(0, 1.2, 1.5), fstop=1.4, shift=-0.1)


# Sequences: t runs from 0 to 1 as the page scrolls.

def turn(t):
    """The opening: the phone comes round from its back to its lit screen."""
    screen('overview')
    sky.inputs['Strength'].default_value = 0.35
    light((-6, -4, 5), 3, 7, 1100, KEY, (0, 0, 0))
    light((6, 3, 2), 1.4, 9, 900, KEY, (0, 0, 0))
    light((-5, 4, 1), 1.0, 9, 620, FILL, (0, 0, 0))
    e = ease(t)
    device(spin(mix(-13, 0, e), 'Y') @ spin(mix(-14, 0, e), 'X') @ spin(mix(208, 344, e), 'Z'))
    view((0, -21, 0), (0, 0, 0), 100, (1100, 1400))


def table(aim=(0, 0, 1.0), lens=66, at=(-4.6, -13.5, 7.4)):
    """What the work sequences share: one light, one angle, and a surface that only shows shadows."""
    studio((0, 0, .8), 0.95, 0.3)
    mesh_from(bpy.ops.mesh.primitive_plane_add, CARD, 'table', size=60).is_shadow_catcher = True
    view(at, aim, lens, (1040, 832))


def calendar(t):
    """An event lands on its day, and the reminder rings."""
    table((0.15, 0, 1.75), 66)
    start = len(made)
    slab((5.0, 4.3, .1), (0, 0, 0), CARD, .1, .02)
    slab((5.0, .62, .02), (0, 1.82, .055), BOARD, .08, .004)
    letters('Events', .36, CARD, move(-2.2, 1.8, .07), 'LEFT')
    for day in range(31):
        col, row = (day + 2) % 7, (day + 2) // 7
        x, y = (col - 3) * .66, 1.12 - row * .68
        slab((.58, .6, .012), (x, y, .055), IVORY, .05, .003)
        letters(str(day + 1), .25, INK, move(x, y, .066))
    p = span(t, .12, .55)
    tile = len(made)
    slab((.64, .66, .14), (0, 0, 0), MARIGOLD, .07, .03)
    letters('17', .3, INK, move(0, 0, .075))
    x, y = ((16 + 2) % 7 - 3) * .66, 1.12 - ((16 + 2) // 7) * .68
    place(tile, move(x + (1 - p) * 1.4, y - (1 - p) * .4, .13 + (1 - p) * 3.4) @ spin((1 - p) * 38, 'Z') @ spin((1 - p) * -34, 'X') @ Matrix.Scale(mix(1.5, 1, p), 4))
    for i in range(11):
        ring = mesh_from(bpy.ops.mesh.primitive_torus_add, BRASS, 'ring', major_radius=.2, minor_radius=.025, major_segments=48)
        ring.matrix_world = move((i - 5) * .42, 2.12, 0) @ spin(90, 'Y')
    lean = spin(68, 'X')
    place(start, move(-.35, .3, 2.12) @ lean)
    slab((4.6, 1.5, .16), (-.35, .75, .08), WALNUT, .08, .03)
    press = span(t, .66, .72) - span(t, .74, .8)
    shake = math.sin(t * 90) * 5 * span(t, .7, .74) * (1 - span(t, .86, 1))
    start = len(made)
    turned([(0, .1), (.78, .1), (.78, .1), (.76, .3), (.6, .62), (.32, .82), (0, .88)], (0, 0, 0), BRASS, 2)
    cylinder(.07, .2, (0, 0, .95 - press * .07), STEEL, .01)
    cylinder(.13, .06, (0, 0, 1.06 - press * .07), STEEL, .02)
    place(start, move(2.55, -1.5, .02) @ spin(shake, 'Y'))
    cylinder(.86, .12, (2.55, -1.5, .06), EBONY, .03)


def live(t):
    """A small pill opens into a live update that keeps counting."""
    table((0, 0, 1.35), 66, (-3.6, -14, 5.4))
    p, inside, run = span(t, .08, .36), span(t, .3, .5), max(0, min(1, (t - .42) / .5))
    w, h, z = mix(2.1, 6.2, p), mix(.8, 2.3, p), 1.75
    panel(w, h, .3, (0, 0, z), EBONY, mix(.38, .62, p), .07)
    front = -.158
    for x in (-.62, .62):
        slab((.3, .7, z - h / 2 + .12), (x, .1, (z - h / 2 + .12) / 2 + .1), BRASS, .06, .03)
    slab((3.4, 1.3, .2), (0, .1, .1), WALNUT, .1, .04)
    if inside < .1:
        return
    start = len(made)
    tag = prism([(-.62, 0), (-.24, .42), (.62, .42), (.62, -.42), (-.24, -.42)], .09, MARIGOLD, .03)
    cylinder(.09, .02, (-.3, 0, .1), EBONY, .004)
    letters('%', .52, INK, move(.18, 0, .096))
    place(start, move(-2.1, front, z + .22) @ STAND @ spin(-12, 'Z') @ Matrix.Scale(inside, 4))
    letters('Drops and Deals', .47, CARD, move(-1.12, front, z + .42) @ STAND @ Matrix.Scale(inside, 4), 'LEFT')
    letters('live now', .33, MARIGOLD, move(-1.12, front, z - .06) @ STAND @ Matrix.Scale(inside, 4), 'LEFT')
    panel(5.0 * inside, .16, .04, (0, front, z - .66), GRAPHITE, .075 * inside, .01)
    if run > .02:
        length = max(.17, 5.0 * run)
        panel(length, .16, .06, (-2.5 + length / 2, front - .02, z - .66), MARIGOLD, .075, .02)


def query(t):
    """Out of everything on the server, only the pieces the screen asked for come over."""
    table((0, 0, .7), 64)
    slab((6.6, 2.3, .22), (0, 1.0, .11), WALNUT, .12, .04)
    slab((6.6, 1.35, .22), (0, -1.45, .11), WALNUT, .12, .04)
    letters('server', .34, CARD, move(-3.0, 1.0, .226), 'LEFT')
    letters('app', .34, CARD, move(-3.0, -1.45, .226), 'LEFT')
    asked = {(0, 1): 0, (2, 0): 1, (3, 1): 2}
    for i in range(3):
        cylinder(.42, .02, (-.6 + i * 1.3, -1.45, .225), EBONY, .004)
    for col in range(5):
        for row in range(2):
            x, y = -1.3 + col * 1.02, .5 + row
            cylinder(.42, .02, (x, y, .225), EBONY, .004)
            i = asked.get((col, row))
            if i is None:
                cylinder(.37, .15, (x, y, .305), BOXWOOD, .03)
                continue
            p = span(t, .12 + i * .2, .46 + i * .2)
            cylinder(.37, .15, (mix(x, -.6 + i * 1.3, p), mix(y, -1.45, p), .305 + math.sin(p * math.pi) * 1.25), MARIGOLD, .03)


def faster(t):
    """The wait gets shorter, and so does the load on the device."""
    table((.1, 0, 1.75), 57, (-3.4, -14.5, 5.4))
    start = len(made)
    turned([(0, -.3), (1.95, -.3), (2.1, -.2), (2.12, .1), (2.05, .24), (1.9, .27), (1.86, .2), (1.86, .1), (1.86, .1), (0, .1)], (0, 0, 0), STEEL, 2)
    turned([(0, .15), (1.86, .15)], (0, 0, 0), CARD, 0)
    for i in range(60):
        big = i % 5 == 0
        tick = slab((.05 if big else .025, .24 if big else .12, .012), (0, 1.62 if big else 1.68, .16), INK, .008, .002)
        tick.matrix_world = spin(-i * 6, 'Z') @ move(*tick.location)
    angle = mix(306, 84, ease((t - .1) / .8))
    prism([(0, 0)] + [(1.4 * math.sin(rad(a)), 1.4 * math.cos(rad(a))) for a in [angle * i / 90 for i in range(90, -1, -1)]], .02, MARIGOLD, 0).location.z = .152
    hand = slab((.06, 1.9, .03), (0, .62, .21), INK, .02, .006)
    hand.matrix_world = spin(-angle, 'Z') @ move(*hand.location)
    cylinder(.13, .1, (0, 0, .22), BRASS, .02)
    for a, r, length in ((0, .2, .5), (42, .13, .3), (-42, .13, .3)):
        between((2.05 * math.sin(rad(a)), 2.05 * math.cos(rad(a)), 0), ((2.05 + length) * math.sin(rad(a)), (2.05 + length) * math.cos(rad(a)), 0),
                [(0, 0), (r * .6, .0), (r * .6, .45), (r, .45), (r * 1.1, .5), (r * 1.1, .95), (r, 1), (0, 1)], STEEL)
    loop = mesh_from(bpy.ops.mesh.primitive_torus_add, STEEL, 'loop', major_radius=.36, minor_radius=.05, major_segments=64)
    loop.location = (0, 2.86, 0)
    place(start, move(-1.75, 0, 1.78) @ spin(78, 'X') @ spin(-6, 'Y') @ Matrix.Scale(.82, 4))
    slab((2.2, 1.2, .2), (-1.75, .1, .1), WALNUT, .1, .04)
    slab((3.7, 1.0, .62), (2.0, .1, .31), WALNUT, .08, .04)
    for i, (label, first, last) in enumerate((('memory', .86, .42), ('CPU', .94, .34), ('battery', .78, .3))):
        x, level = .82 + i * 1.18, mix(first, last, span(t, .16 + i * .12, .64 + i * .12))
        panel(.74, 2.5, .12, (x, .2, 1.84), CARD, .12, .03)
        panel(.5, 2.26 * level, .1, (x, .12, .73 + 1.13 * level), MARIGOLD, .08, .03)
        letters(label, .29, CARD, move(x, -.405, .32) @ STAND)


def flagged(t):
    """One problem gets a flag, and a thread to each team that can help."""
    table((.05, .2, .65), 66)
    slab((3.2, 2.5, .2), (0, -.55, .1), WALNUT, .12, .04)
    spot = (1, 0)
    for col in range(5):
        for row in range(4):
            if (col, row) != spot:
                cylinder(.17, .16, ((col - 2) * .56, -1.4 + row * .56, .27), BOXWOOD, .03)
    x, y = (spot[0] - 2) * .56, -1.4 + spot[1] * .56
    up = span(t, .06, .3)
    cylinder(.17, .16, (x, y, .27), RED, .03)
    if up > .01:
        cylinder(.03, 1.15 * up, (x, y, .3 + .575 * up), STEEL, .005)
        flag = prism([(0, 0), (.72, .22), (0, .46)], .03, RED, .006)
        flag.matrix_world = move(x + .02, y, .3 + 1.15 * up - .48) @ STAND
    for i, (tx, ty, label) in enumerate(((-2.75, 1.5, 'product'), (.35, 2.25, 'QA'), (2.95, 1.1, 'backend'))):
        p = span(t, .32 + i * .16, .58 + i * .16)
        lit = span(t, .54 + i * .16, .64 + i * .16)
        slab((1.85, .8, .8), (tx, ty, .4), BOXWOOD, .08, .04)
        letters(label, .36, INK, move(tx, ty - .405, .4) @ STAND)
        cylinder(.16, .1, (tx, ty, .82 + lit * .04), MARIGOLD if lit > .5 else EBONY, .02)
        if p > .02:
            a, b = Vector((x, y, .42)), Vector((tx, ty, .92))
            high = lambda s: a.lerp(b, s) + Vector((0, 0, math.sin(s * math.pi) * .55))
            tube([high(p * s / 14) for s in range(15)], .03, RED)


def agents(t):
    """Open questions go in, an agent works on them, and they come out answered."""
    table((.1, 0, 1.0), 54, (-4.6, -13.5, 6.4))
    slab((8.6, 1.5, .34), (0, 0, .17), WALNUT, .1, .05)
    slab((8.3, 1.15, .06), (0, 0, .36), RUBBER, .02, .01)
    busy = False
    for i in range(3):
        x = mix(-1.35 - i * 1.15, 3.55 - i * 1.15, max(0, min(1, (t - .06) / .84)))
        busy = busy or abs(x) < .75
        done = x > 0
        slab((.84, .84, .84), (x, 0, .82), MARIGOLD if done else CARD, .1, .05)
        if done:
            tick = prism([(-.25, .02), (-.17, .1), (-.06, -.02), (.19, .24), (.27, .16), (-.06, -.18)], .03, INK, .004)
            tick.matrix_world = move(x, -.42, .8) @ STAND
        else:
            letters('?', .62, RED, move(x, -.425, .82) @ STAND)
    for y in (-.72, .72):
        slab((1.7, .16, 1.7), (0, y, .85), EBONY, .05, .03)
    slab((1.9, 1.75, .22), (0, 0, 1.76), EBONY, .1, .05)
    letters('agent', .46, CARD, move(0, -.805, .98) @ STAND)
    cylinder(.2, .12, (0, 0, 1.93), BRASS, .02)
    ball(.17, (0, 0, 2.05), LAMP if busy else GRAPHITE)


def forms(t):
    """A description on paper becomes a form, one part for each line."""
    table((.1, 0, 1.75), 62)
    start = len(made)
    slab((2.7, 3.7, .05), (0, 0, 0), CARD, .08, .01)
    rows = ('{ "form": [', '"name",', '"amount",', '"agree",', '"send"', '] }')
    done = [span(t, .06 + i * .22, .3 + i * .22) for i in range(4)]
    for i, line in enumerate(rows):
        inner = 0 < i < 5
        if inner and done[i - 1] > .02:
            slab((2.1 * min(1, done[i - 1] * 3), .42, .012), (-1.02 + 1.05 * min(1, done[i - 1] * 3), 1.4 - i * .56, .03), MARIGOLD, .04, .003)
        letters(line, .3, INK, move(-.92 if inner else -1.12, 1.4 - i * .56, .04), 'LEFT')
    place(start, move(-1.95, .2, 1.95) @ spin(74, 'X') @ spin(0, 'Y'))
    slab((2.5, .9, .14), (-1.95, .35, .07), WALNUT, .06, .03)
    start = len(made)
    slab((2.9, 3.9, .14), (0, 0, 0), BOXWOOD, .16, .04)
    parts = []
    for i, p in enumerate(done):
        if p < .02:
            continue
        begin, y = len(made), 1.35 - i * .88
        if i < 2:
            slab((2.4, .66, .12), (0, 0, 0), CARD, .1, .025)
            letters(('Name', 'Amount')[i], .25, INK, move(-1.02, 0, .064), 'LEFT')
        elif i == 2:
            slab((2.4, .66, .12), (0, 0, 0), CARD, .1, .025)
            letters('Agree', .25, INK, move(-1.02, 0, .064), 'LEFT')
            slab((.62, .32, .05), (.72, 0, .07), BOARD, .155, .01)
            cylinder(.12, .06, (.87, 0, .11), CARD, .01)
        else:
            slab((2.4, .72, .16), (0, 0, 0), MARIGOLD, .12, .03)
            letters('Send', .28, INK, move(0, 0, .084))
        far = 1 - p
        parts.append((begin, len(made), move(far * -3.5, mix(y, .84 - i * .56, far), .13 + math.sin(p * math.pi) * 1.1 + far * .1) @ spin(math.sin(p * math.pi) * -9, 'Z') @ Matrix.Scale(mix(1, .72, far), 4)))
    bpy.context.view_layer.update()
    for a, b, matrix in parts:
        for obj in made[a:b]:
            obj.matrix_world = matrix @ obj.matrix_world
    place(start, move(1.6, .3, 2.02) @ spin(74, 'X'))
    slab((2.6, .9, .14), (1.6, .45, .07), WALNUT, .06, .03)


def payment(t):
    """The gate is shut, the coin rolls back, and the second try goes through."""
    table((.1, 0, .9), 62, (-9.5, -10.5, 6.6))
    slab((7.4, 1.3, .3), (0, 0, .15), WALNUT, .1, .05)
    for y in (-.24, .24):
        slab((7.2, .14, .16), (0, y, .38), BOXWOOD, .03, .02)
    for y in (-.5, .5):
        cylinder(.08, 2.9, (.9, y * 1.3, 1.6), STEEL, .02)
        ball(.13, (.9, y * 1.3, 3.1), BRASS)
    lift = span(t, .5, .64)
    slab((.1, 1.1, 1.0), (.9, 0, .98 + lift * 1.5), MARIGOLD if lift > .5 else RED, .03, .02)
    x = mix(-3.1, .16, ease(t / .28)) if t < .28 else mix(.16, -1.7, ease((t - .28) / .22)) if t < .5 else mix(-1.7, 3.0, ease((t - .6) / .36))
    coin = keep(bpy.data.objects.new('coin', coin_mesh(BRASS)))
    coin.matrix_world = move(x, 0, .3 + .68) @ spin(math.degrees(x / .68), 'Y') @ spin(90, 'X') @ Matrix.Diagonal((1, 1, 1.4, 1))
    letters('pay', .3, CARD, move(-3.3, -.655, .16) @ STAND, 'LEFT')
    letters('paid', .3, CARD, move(3.3, -.655, .16) @ STAND, 'RIGHT')


def release(t):
    """Tip the first domino and the rest of the release does itself."""
    table((.2, 0, .95), 61, (-7.0, -12.5, 6.6))
    count, gap, thick, height = 8, .74, .22, 1.7
    rest = math.degrees(math.acos(thick / gap))
    for i in range(count):
        begun = .06 + i * .085
        angle = (90 if i == count - 1 else rest) * max(0, min(1, (t - begun) / .2)) ** 1.8
        start = len(made)
        slab((thick, 1.0, height), (-thick / 2, 0, height / 2), MARIGOLD if i == 0 else EBONY if i % 2 else BOXWOOD, .04, .03)
        if i == 0:
            letters('push', .34, INK, Matrix(((0, 0, -1, -thick - .002), (-1, 0, 0, 0), (0, 1, 0, height * .62), (0, 0, 0, 1))))
        place(start, move((i - count / 2) * gap - .55, 0, .02) @ spin(angle, 'Y'))
    up = span(t, .78, .92)
    slab((1.9, 1.3, .8), (3.75, 0, .4), WALNUT, .08, .04)
    letters('release', .42, CARD, move(3.75, -.655, .4) @ STAND)
    cylinder(.035, 1.5 * up + .02, (3.75, 0, .8 + .75 * up), STEEL, .005)
    flag = prism([(0, 0), (.95, .29), (0, .58)], .03, MARIGOLD, .006)
    flag.matrix_world = move(3.78, 0, .82 + 1.5 * up - .58 * up) @ STAND @ Matrix.Scale(max(.02, up), 4)


def locked(t):
    """The lid shuts, the lock closes and the key turns."""
    table((0, -.6, 1.4), 62)
    w, d, h = 4.2, 2.6, 1.7
    slab((w, d, .14), (0, 0, .07), WALNUT, .05, .02)
    for sw, sd, x, y in ((w, .16, 0, -d / 2 + .08), (w, .16, 0, d / 2 - .08), (.16, d, -w / 2 + .08, 0), (.16, d, w / 2 - .08, 0)):
        slab((sw, sd, h), (x, y, h / 2), WALNUT, .04, .02)
    slab((2.6, 1.5, .8), (0, 0, .55), MARIGOLD, .1, .05)
    letters('app', .8, INK, move(0, 0, .955))
    lid = len(made)
    slab((w + .08, d + .08, .34), (0, -d / 2, .17), WALNUT, .06, .03)
    slab((.5, .05, .75), (0, -d - .07, -.02), BRASS, .06, .01)
    place(lid, move(0, d / 2, h) @ spin(-68 * (1 - span(t, .02, .42)), 'X'))
    for x in (-1.5, 1.5):
        slab((.3, .05, .5), (x, -d / 2 - .02, .5), BRASS, .06, .01)
    near, shut, key = span(t, .34, .56), span(t, .56, .7), span(t, .76, .94)
    front, z = -d / 2 - .32 - (1 - near) * 1.7, h - .95
    panel(1.15, 1.0, .36, (0, front, z), BRASS, .16, .05)
    up = (1 - shut) * .34
    tube([(-.34, front, z + .3 + up), (-.34, front, z + .85 + up), (-.3, front, z + 1.12 + up), (0, front, z + 1.24 + up), (.3, front, z + 1.12 + up), (.34, front, z + .85 + up), (.34, front, z + (.3 if shut > .5 else .62) + up)], .085, STEEL)
    start = len(made)
    slab((.09, .55, .07), (0, -.28, 0), STEEL, .02, .01)
    bow = mesh_from(bpy.ops.mesh.primitive_torus_add, STEEL, 'bow', major_radius=.22, minor_radius=.05)
    bow.location = (0, -.72, 0)
    place(start, move(0, front - .18, z - .12) @ spin(90 * key, 'Y'))


def clear():
    for obj in made:
        bpy.data.objects.remove(obj)
    made.clear()
    screen(None)
    for shapes in (bpy.data.meshes, bpy.data.curves):
        for shape in [x for x in shapes if not x.users]:
            shapes.remove(shape)


def blur(values, reach):
    for axis in (0, 1):
        total = np.cumsum(np.pad(values, [(reach + 1, reach) if i == axis else (0, 0) for i in (0, 1)], 'edge'), axis, np.float64)
        values = (np.take(total, range(2 * reach + 1, total.shape[axis]), axis) - np.take(total, range(total.shape[axis] - 2 * reach - 1), axis)) / (2 * reach + 1)
    return values


def tidy(path, quality=70):
    """Smooths the shadow and drops its faint outer haze. Render noise in there triples the file size."""
    image = bpy.data.images.load(path)
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)
    alpha = pixels[..., 3]
    shadow = ((pixels[..., :3].max(2) < 0.05) & (alpha < 0.85)).astype(np.float32)

    soft, weight = alpha * shadow, shadow
    for _ in range(3):
        soft, weight = blur(soft, 5), blur(weight, 5)
    smooth = np.clip((soft / np.maximum(weight, 1e-4) - 0.1) / 0.9, 0, 1)
    pixels[..., 3] = np.where(shadow > 0, np.round(smooth * 127) / 127, alpha)
    pixels[shadow > 0, :3] = 0
    image.pixels.foreach_set(pixels.ravel())
    image.save(filepath=path, quality=quality)
    bpy.data.images.remove(image)


def edge_fade(w, h):
    """Fades a frame out towards its edges, so a long shadow does not end in a straight line."""
    x, y = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h
    across = np.clip(np.minimum(x, 1 - x) / .05, 0, 1)
    up = np.clip(np.minimum(y / .12, (1 - y) / .07), 0, 1)  # rows run from the bottom up
    return np.outer(up, across).astype(np.float32)


def steady(folder, reach=8):
    """Surfaces that do not move get the same pixels in every frame. Render noise differs from frame to frame,
    which shows as shimmer once the frames play; each pixel is averaged over its neighbours in time for as long
    as the area around it stays put."""
    paths = sorted(os.path.join(folder, f) for f in os.listdir(folder) if f.endswith('.webp'))
    raw = []
    for path in paths:
        image = bpy.data.images.load(path)
        w, h = image.size
        pixels = np.empty(w * h * 4, np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(h, w, 4)
        pixels[..., :3] *= pixels[..., 3:]
        raw.append(pixels)
        bpy.data.images.remove(image)
    same = {}

    def likeness(i, j):
        key = (min(i, j), max(i, j))
        if key not in same:
            moved = blur(np.abs(raw[i] - raw[j]).max(2), 3)
            same[key] = np.exp(-(moved / STILL) ** 4).astype(np.float32)
        return same[key]

    for i, path in enumerate(paths):
        total, count = raw[i].copy(), np.ones((h, w), np.float32)
        for step in (1, -1):
            keep = np.ones((h, w), np.float32)
            for j in range(i + step, i + step * (reach + 1), step):
                if not 0 <= j < len(raw):
                    break
                keep = np.minimum(keep, likeness(i, j))
                total += raw[j] * keep[..., None]
                count += keep
        total /= count[..., None]
        total[..., :3] /= np.maximum(total[..., 3:], 1e-4)
        if os.path.basename(folder) != 'turn':
            total[..., 3] *= edge_fade(w, h)
        image = bpy.data.images.load(path)
        image.pixels.foreach_set(np.clip(total, 0, 1).ravel())
        image.save(filepath=path, quality=QUALITY)
        bpy.data.images.remove(image)
        for key in [k for k in same if k[0] < i]:
            del same[key]


def render(path, transparent, samples):
    settings = scene.render.image_settings
    settings.file_format, settings.quality = 'WEBP', 80 if transparent else 84
    settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.render.film_transparent = transparent
    scene.cycles.samples = 40 if draft else samples
    scene.render.resolution_percentage = 50 if draft else 100
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    if transparent:
        tidy(path)


def still(build):
    clear()
    build()
    render(os.path.join(OUT, f'{build.__name__}.webp'), False, 256)


def sequence(build, count):
    folder = os.path.join(OUT, build.__name__)
    os.makedirs(folder, exist_ok=True)
    for i in range(steps or count):
        if missing and os.path.exists(os.path.join(folder, f'{i:02d}.webp')):
            continue
        clear()
        build(i / ((steps or count) - 1))
        render(os.path.join(folder, f'{i:02d}.webp'), True, 24)
    steady(folder)


jobs = {f.__name__: lambda f=f: still(f) for f in (storage, finance, fall, farm, chat, chess)}
jobs['turn'] = lambda: sequence(turn, 95)
for act in (live, calendar, faster, query, flagged, agents, forms, payment, release, locked):
    jobs[act.__name__] = lambda f=act: sequence(f, 59)
for name, job in jobs.items():
    if not only or name in only:
        job()
