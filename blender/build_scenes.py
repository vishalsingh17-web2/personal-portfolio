"""Renders the desktop page's pictures and scroll sequences from blender/device.blend.

Run from the repository root, after build_device.py:
  Blender --background --python blender/build_scenes.py -- [--only name,name] [--draft out_dir] [--steps n]

Everything is in Blender space: x right, y away from the camera, z up. Every scene shares one
light: a warm dusk strip behind on the right and a cool one on the left, against near black.
Stills are full pictures. Sequences are transparent frames that the page plays as it scrolls.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
option = lambda name: argv[argv.index(name) + 1] if name in argv else None
only = (option('--only') or '').split(',') if option('--only') else None
draft = option('--draft')
steps = int(option('--steps') or 0)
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
scene.cycles.film_transparent_glass = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU'
except Exception as error:
    print('GPU rendering unavailable:', error)

# The sky: a dusk glow on the horizon that fades to the page's own near black.
tree = scene.world.node_tree
sky = tree.nodes['Background']
sky.inputs['Strength'].default_value = 1
where, split = tree.nodes.new('ShaderNodeTexCoord'), tree.nodes.new('ShaderNodeSeparateXYZ')
glow = tree.nodes.new('ShaderNodeValToRGB')
tree.links.new(where.outputs['Generated'], split.inputs[0])
above = tree.nodes.new('ShaderNodeMath')
above.operation = 'ABSOLUTE'
tree.links.new(split.outputs['Z'], above.inputs[0])
tree.links.new(above.outputs[0], glow.inputs['Fac'])
tree.links.new(glow.outputs['Color'], sky.inputs['Color'])
NIGHT = (0.0009, 0.0021, 0.0060)
glow.color_ramp.interpolation = 'EASE'
glow.color_ramp.elements.new(0.055)
glow.color_ramp.elements[2].position = 0.21


def horizon(color, strength=1.0):
    for element, amount in zip(glow.color_ramp.elements, (strength, strength * 0.3, 0)):
        element.color = tuple(n + c * amount for n, c in zip(NIGHT, color)) + (1,)


WARM, COOL, PLAIN = (1.0, 0.42, 0.16), (0.16, 0.42, 1.0), (1.0, 0.93, 0.86)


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


FLOOR = material('floor', '0b0d12', 0.34, grain=0.12, scale=9)
ALUMINIUM = material('aluminium', '8d9299', 0.34, 1, grain=0.05, scale=240)
GRAPHITE = material('graphite', '2b2e34', 0.38, 1, grain=0.05, scale=240)
GOLD = material('gold', 'd9a441', 0.24, 1, grain=0.08, scale=30)
SILVER = material('silver', 'b9bcc2', 0.22, 1, grain=0.08, scale=30)
RUBBER = material('rubber', '0c0d10', 0.55)
EBONY = material('ebony', '0b0a0a', 0.2, grain=0.04, scale=40, Coat_Weight=0.6)
IVORY = material('ivory', 'd8c7a6', 0.3, grain=0.04, scale=40, Coat_Weight=0.4)
SOIL = material('soil', '1d120b', 0.95, grain=1.0, scale=26)
LEAF = material('leaf', '2f7a2c', 0.4, grain=0.25, scale=14, Subsurface_Weight=0.2, Subsurface_Scale=0.06)
BOARD = material('board', '0a1f1a', 0.35, Coat_Weight=0.5)
GLASS = material('glass', '7fb0ff', 0.28, Transmission_Weight=0.82, IOR=1.35)
GLOW_BLUE = material('glow blue', '1f7dff', emit=2.2)
GLOW_WARM = material('glow warm', 'ff5a1c', emit=1.25)
WALLPAPER = material('wallpaper', '000000', 0.3)
GLOW_WHITE = material('glow white', 'dfe9ff', emit=1.3)

# The phone's own dusk, for the work sequences.
tree = WALLPAPER.node_tree
place_, fade = tree.nodes.new('ShaderNodeTexCoord'), tree.nodes.new('ShaderNodeValToRGB')
axis = tree.nodes.new('ShaderNodeSeparateXYZ')
tree.links.new(place_.outputs['Generated'], axis.inputs[0])
tree.links.new(axis.outputs['Y'], fade.inputs['Fac'])
tree.links.new(fade.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Emission Color'])
tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1
fade.color_ramp.elements[0].color, fade.color_ramp.elements[1].color = (0.20, 0.035, 0.008, 1), (0.002, 0.006, 0.022, 1)
fade.color_ramp.elements[1].position = 0.75
fade.color_ramp.elements.new(0.32).color = (0.030, 0.014, 0.030, 1)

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






def light(at, w, h, watts, color=PLAIN, target=(0, 0, 1)):
    data = bpy.data.lights.new('light', 'AREA')
    data.shape, data.size, data.size_y, data.energy, data.color = 'RECTANGLE', w, h, watts, color
    obj = keep(bpy.data.objects.new('light', data))
    obj.location = at
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.visible_camera = obj.visible_transmission = False


def dusk(target=(0, 0, 1), power=1.0, sky_color=(0.36, 0.075, 0.022)):
    horizon(sky_color)
    light((5.5, 6.5, 4.5), 1.6, 8, 1500 * power, WARM, target)
    light((-6.5, 3.5, 4), 1.2, 7, 700 * power, COOL, target)
    light((-2, -5, 9), 5, 3, 420 * power, PLAIN, target)


def floor():
    mesh_from(bpy.ops.mesh.primitive_plane_add, FLOOR, 'floor', size=4000)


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

WIDE = (2000, 1250)


# Stills: the subject stands on the right, the words go on the left.

def storage():
    """Drives stacked on a phone: the first server was a spare Android."""
    screen(None)
    floor()
    dusk((0, 0, 0.8), 1.5, (0.05, 0.10, 0.30))
    turn = 28
    device(spin(turn, 'Z') @ move(0, 0, 0.17) @ spin(-90, 'X'))
    start = len(made)
    for i, mat in enumerate((GRAPHITE, ALUMINIUM, GRAPHITE, ALUMINIUM)):
        z = 0.62 + i * 0.5
        slab((2.1, 3.0, 0.4), (0, 0, z), mat, 0.2, 0.05)
        slab((2.12, 3.02, 0.02), (0, 0, z), RUBBER, 0.2, 0.004)
        slab((0.3, 0.04, 0.035), (-.72, -1.49, z + 0.1), GLOW_BLUE if i % 2 else GLOW_WARM, 0.015, 0.005)
        for x in (0.45, 0.72):
            slab((0.18, 0.04, 0.07), (x, -1.49, z - 0.1), RUBBER, 0.015, 0.005)
    place(start, spin(turn, 'Z'))
    tube([(1.3, -1.0, 0.95), (1.9, -1.9, 0.9), (2.4, -2.4, 0.06), (4.5, -3.0, 0.06), (9, -1.5, 0.06)], 0.05, RUBBER)
    view((-1.6, -13, 4.4), (0, 0, 1.15), 58, WIDE, focus=(-.4, -1.4, 1.2), fstop=1.4, shift=-0.17)


def finance():
    """Coins stacked into a rising chart."""
    screen(None)
    floor()
    dusk((0, 0, 0.8), 1.5, (0.17, 0.034, 0.010))
    random.seed(4)
    mesh = bpy.data.meshes.new('coin')
    n, teeth = 360, 120
    ring = lambda r, z, notch=0.0: [((r - (notch if (i // (n // teeth)) % 1 == 0 and i % 3 == 0 else 0)) * math.cos(math.tau * i / n),
                                    (r - (notch if i % 3 == 0 else 0)) * math.sin(math.tau * i / n), z) for i in range(n)]
    rings = [ring(0.56, -.075), ring(0.58, -.1), ring(0.66, -.1), ring(0.68, -.08, .012), ring(0.68, .08, .012), ring(0.66, .1), ring(0.58, .1), ring(0.56, .075)]
    verts = [v for r in rings for v in r]
    faces = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(rings) - 1) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + i for i in range(n))]
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(GOLD)
    silver = mesh.copy()
    silver.materials[0] = SILVER
    for i, count in enumerate((3, 5, 4, 9, 13)):
        for c in range(count):
            coin = keep(bpy.data.objects.new('coin', silver if i in (1, 3) else mesh))
            coin.location = ((i - 2) * 1.5 + random.uniform(-.045, .045), (i - 2) * 0.5 + random.uniform(-.045, .045), 0.1 + c * 0.204)
            coin.rotation_euler = (0, 0, random.uniform(0, 6))
    coin = keep(bpy.data.objects.new('coin', mesh))
    coin.matrix_world = move(-1.3, -2.1, 0.66) @ spin(35, 'Z') @ spin(82, 'X')
    view((-3.6, -10.5, 3.0), (0.2, 0, 1.15), 41, WIDE, focus=(0.9, 0, 1.4), fstop=1.2, shift=-0.235)


def farm():
    """A seedling and the sensor that reads its soil."""
    screen(None)
    horizon((0.42, 0.11, 0.028))
    light((4.5, 6, 3.6), 2.5, 4, 900, (1.0, 0.66, 0.38), (0, 0, 1.4))
    light((-6, 2.5, 4), 1.2, 6, 520, COOL, (0, 0, 1.2))
    light((-1.5, -5, 7), 4, 3, 700, PLAIN, (0, 0, 1))
    ground = mesh_from(bpy.ops.mesh.primitive_grid_add, SOIL, 'soil', x_subdivisions=620, y_subdivisions=620, size=26)
    for size, strength in ((1.6, 0.45), (0.34, 0.3), (0.12, 0.16)):
        tex = bpy.data.textures.new('clods', 'CLOUDS')
        tex.noise_scale, tex.noise_depth = size, 3
        bump = ground.modifiers.new('clods', 'DISPLACE')
        bump.texture, bump.strength, bump.texture_coords, bump.mid_level = tex, strength, 'GLOBAL', 0.6
    for p in ground.data.polygons:
        p.use_smooth = True
    random.seed(8)
    for _ in range(140):
        r = random.uniform(.03, .13)
        stone = mesh_from(bpy.ops.mesh.primitive_ico_sphere_add, SOIL, 'crumb', subdivisions=2, radius=r,
                          location=(random.uniform(-5, 6), random.uniform(-4, 4), random.uniform(0, .07)))
        stone.scale = [random.uniform(.6, 1.2) for _ in range(3)]
    tube([(0, 0, -.2), (-.06, 0, .7), (.05, 0, 1.4), (.02, 0, 2.1)], 0.05, LEAF)
    leaf((.02, 0, 2.05), -14, 1.55, 0.62)
    leaf((.02, 0, 2.05), 168, 1.4, 0.8)
    leaf((.03, 0, 1.5), 62, 0.95, 0.95)
    leaf((.03, 0, 1.42), 236, 0.95, 0.85)
    start = len(made)
    panel(0.78, 1.0, 0.05, (0, 0, 1.75), BOARD, 0.05, 0.01)
    for x in (-.2, .2):
        panel(0.2, 1.7, 0.05, (x, 0, 0.45), BOARD, 0.06, 0.01)
        panel(0.11, 1.5, 0.056, (x, 0, 0.5), GOLD, 0.04, 0.005)
    panel(0.26, 0.22, 0.09, (-.12, -.03, 1.72), RUBBER, 0.02, 0.01)
    for i in range(4):
        panel(0.05, 0.1, 0.07, (-.21 + i * .14, -.02, 2.14), GOLD, 0.01, 0.005)
    panel(0.05, 0.05, 0.07, (.24, -.03, 1.62), GLOW_BLUE, 0.01, 0.005)
    place(start, move(1.75, .2, -.1) @ spin(16, 'Z') @ spin(6, 'Y'))
    for i, mat in enumerate((RUBBER, RUBBER, RUBBER)):
        tube([(1.75 + i * .1, .2, 2.0), (1.85 + i * .1, .2, 2.75), (3.0, .5 + i * .1, 2.7), (3.8, 1.0 + i * .1, .5), (7, 2.2, .15)], 0.028, mat)
    view((-1.5, -10.5, 2.5), (0.5, 0, 1.45), 54, WIDE, focus=(0.1, -.2, 1.9), fstop=1.0, shift=-0.15)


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
    """Three messages in one thread, cut from glass."""
    screen(None)
    floor()
    dusk((0, 0, 2), 1.3, (0.035, 0.055, 0.20))

    def bubble(w, at, tint, lines):
        panel(w, 1.15, 0.24, at, GLASS, 0.56, 0.06)
        for i, length in enumerate(lines):
            panel(length, 0.1, 0.03, (at[0] - w / 2 + 0.5 + length / 2, at[1] - 0.14, at[2] + 0.17 - i * 0.32), tint, 0.045, 0.01)

    bubble(3.7, (-0.7, 1.0, 3.45), GLOW_WHITE, (2.5, 1.7))
    bubble(3.2, (0.9, 0.1, 2.05), GLOW_WARM, (2.1, 1.3))
    bubble(2.4, (-0.55, -0.8, 0.72), GLOW_BLUE, (1.3,))
    view((-3.0, -11, 2.3), (0, 0, 2.05), 44, WIDE, focus=(0.9, -.1, 2.05), fstop=1.4, shift=-0.2)


def fall():
    """One phone photographed eight times as it falls."""
    screen('overview')
    dusk((0, 0, 3), 2.2, (0.05, 0.010, 0.006))
    light((-1, -7, 4), 4, 5, 420, PLAIN, (0, 0, 3))
    t = fall.step / 7
    device(move(mix(-3.0, 1.9, t), 0.0, 5.0 - 3.9 * t * t) @ spin(mix(-6, 96, t ** 1.4), 'Y') @ spin(mix(-34, 24, t), 'Z') @ Matrix.Scale(0.62, 4))
    view((0, -17, 3.4), (0, 0, 3.0), 48, WIDE, shift=-0.17)


def chess():
    """The puzzle's answer: a rook on the back rank."""
    screen(None)
    horizon((0.36, 0.075, 0.022))
    light((5, 6, 4), 1.6, 7, 1300, WARM, (0, 0, 1))
    light((-6, 3, 4.5), 1.4, 6, 620, COOL, (0, 0, 1))
    light((-2, -5, 7), 4, 3, 170, PLAIN, (0, 0, 1))
    for x in range(-7, 8):
        for y in range(-4, 7):
            slab((1.5, 1.5, 0.2), (x * 1.5, y * 1.5, -.1), IVORY if (x + y) % 2 else EBONY, 0.012, 0.008)
    base = [(0, 0), (.56, 0), (.56, 0), (.58, .1), (.5, .2), (.5, .26), (.42, .32), (.36, .36)]
    pawn = base + [(.24, .6), (.18, 1.0), (.18, 1.0), (.32, 1.06), (.32, 1.12), (.18, 1.18), (.3, 1.32), (.34, 1.5), (.28, 1.68), (.12, 1.8), (0, 1.82)]
    king = base + [(.28, .8), (.22, 1.5), (.24, 1.9), (.24, 1.9), (.42, 1.98), (.42, 2.05), (.28, 2.12), (.3, 2.3), (.42, 2.75), (.42, 2.75), (.36, 2.82), (.14, 2.94), (.1, 3.0), (0, 3.02)]
    rook = base + [(.32, .7), (.27, 1.2), (.3, 1.45), (.3, 1.45), (.46, 1.52), (.46, 1.58), (.42, 1.62), (.44, 1.7), (.45, 2.02), (.45, 2.02), (.32, 2.02), (.32, 2.02), (.3, 1.84), (.3, 1.84), (0, 1.84)]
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
    view((-3.4, -7.6, 2.2), (1.3, 1.0, 1.25), 45, WIDE, focus=(0, 1.2, 1.5), fstop=0.9, shift=-0.1)


# Sequences: t runs from 0 to 1 as the page scrolls.

def turn(t):
    """The opening: the phone comes round from its back to its lit screen."""
    screen('overview')
    horizon((0.20, 0.21, 0.30))
    light((4.6, 4.5, 2), 1.2, 9, 1700, WARM, (0, 0, 0))
    light((-5, 3, 1), 1.0, 9, 900, COOL, (0, 0, 0))
    light((-3, -7, 5), 5, 4, 150, PLAIN, (0, 0, 0))
    light((2.5, -6, 3), 0.7, 6, 220, PLAIN, (0, 0, 0))
    e = ease(t)
    device(spin(mix(-13, 0, e), 'Y') @ spin(mix(-14, 0, e), 'X') @ spin(mix(208, 344, e), 'Z'))
    view((0, -21, 0), (0, 0, 0), 100, (1100, 1400))


def stage(t):
    """The phone that the two work sequences share, seen from the front left and above."""
    screen(None)
    light((5.5, 4, 3), 1.4, 8, 1500, WARM, (0, 0, 0))
    light((-5.5, 1, 3), 1.2, 8, 800, COOL, (0, 0, 0))
    light((-2, -7, 6), 5, 4, 260, PLAIN, (0, 0, 0))
    horizon((0.10, 0.10, 0.22), 1)
    device(Matrix())
    panel(DW, DH, 0.01, (0, -.17, 0), WALLPAPER, DR, 0.002)
    view((-10.5, -13.5, 6.0), (0.25, -.9, 0), 74, (1200, 1114))
    return len(made)


def layers(t):
    """Affinsys: a form described by the backend snaps together on the phone."""
    stage(t)
    parts = [(2.5, 0.42, 2.2, GLOW_WHITE, 1.3), (2.5, 0.72, 1.35, GLOW_BLUE, 1.1), (2.5, 0.72, 0.45, GLOW_BLUE, 1.6),
             (2.5, 0.72, -.45, GLOW_WHITE, 0.8), (2.5, 0.78, -1.95, GLOW_WARM, 1.2)]
    for i, (w, h, z, tint, line) in enumerate(parts):
        p = span(t, 0.08 + i * 0.14, 0.36 + i * 0.15)
        start = len(made)
        away = (1 - p) * (2.6 + (i % 3) * 0.7)
        if tint is GLOW_WARM:
            panel(w, h, 0.1, (0, 0, 0), GLOW_WARM, 0.2, 0.03)
            panel(line, 0.1, 0.03, (0, -.065, 0), RUBBER, 0.045, 0.01)
        else:
            panel(w, h, 0.1, (0, 0, 0), GLASS, 0.16, 0.03)
            panel(line, 0.09, 0.03, (-w / 2 + .22 + line / 2, -.065, 0), tint, 0.04, 0.01)
        place(start, move((1 - p) * (0.5 if i % 2 else -0.5), -.24 - away, z) @ spin((1 - p) * (14 if i % 2 else -10), 'Z'))


def event(t):
    """Best Buy: an event drops into the phone's own calendar."""
    stage(t)
    panel(1.5, 0.14, 0.05, (-.5, -.2, 2.35), GLOW_WHITE, 0.06, 0.01)
    for row in range(5):
        for col in range(5):
            picked = (row, col) == (2, 3)
            p = span(t, 0.62, 0.95) if picked else span(t, (row + col) * 0.035, 0.28 + (row + col) * 0.035)
            start = len(made)
            panel(0.42, 0.62, 0.09, (0, 0, 0), GLOW_WARM if picked else GLASS, 0.1, 0.025)
            if not picked:
                panel(0.16, 0.05, 0.03, (-.08, -.06, .2), GLOW_WHITE, 0.02, 0.005)
            far = (1 - p) * (4.4 if picked else 1.2 + 0.2 * (row + col))
            place(start, move((col - 2) * 0.52 + (1 - p) * (.5 if picked else 0), -.23 - far, 1.55 - row * 0.76 + (1 - p) * (0.9 if picked else 0))
                  @ spin((1 - p) * (-38 if picked else 0), 'Z') @ Matrix.Scale(mix(1.9, 1, p) if picked else 1, 4))


def clear():
    for obj in made:
        bpy.data.objects.remove(obj)
    made.clear()


def render(path, transparent, samples):
    settings = scene.render.image_settings
    settings.file_format, settings.quality = 'WEBP', 80 if transparent else 84
    settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.render.film_transparent = transparent
    scene.cycles.samples = 40 if draft else samples
    scene.render.resolution_percentage = 50 if draft else 100
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def still(build):
    clear()
    build()
    render(os.path.join(OUT, f'{build.__name__}.webp'), False, 256)


def exposures(build, count=8):
    """Adds up separate exposures, the last one brightest, like a strobe photograph."""
    import numpy as np
    total = None
    for i in range(count):
        clear()
        build.step = i
        build()
        path = os.path.join(bpy.app.tempdir, f'{build.__name__}-{i}.webp')
        render(path, False, 96)
        image = bpy.data.images.load(path)
        pixels = np.array(image.pixels[:]).reshape(-1, 4) * (1 if i == count - 1 else 0.3 + 0.5 * i / count)
        total = pixels if total is None else np.maximum(total, pixels)
        size = image.size[:]
    out = bpy.data.images.new('exposures', *size)
    total[:, 3] = 1
    out.pixels = total.ravel()
    scene.render.image_settings.color_mode = 'RGB'
    out.filepath_raw, out.file_format = os.path.join(OUT, f'{build.__name__}.webp'), 'WEBP'
    out.save(quality=84)


def sequence(build, count):
    folder = os.path.join(OUT, build.__name__)
    os.makedirs(folder, exist_ok=True)
    for i in range(steps or count):
        clear()
        build(i / ((steps or count) - 1))
        render(os.path.join(folder, f'{i:02d}.webp'), True, 40)


jobs = {f.__name__: lambda f=f: still(f) for f in (storage, finance, farm, chat, chess)}
jobs['fall'] = lambda: exposures(fall)
jobs['turn'] = lambda: sequence(turn, 48)
jobs['layers'] = lambda: sequence(layers, 36)
jobs['event'] = lambda: sequence(event, 36)
for name, job in jobs.items():
    if not only or name in only:
        job()
