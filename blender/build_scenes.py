"""Renders the pictures on the desktop page from blender/device.blend.

Run from the repository root, after build_device.py:
  Blender --background --python blender/build_scenes.py -- [--only name,name] [--draft out_dir]

Everything is in Blender space: x right, y away from the camera, z up. The ground only catches
shadows, so each picture sits on whatever colour the page gives it.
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
OUT = draft or os.path.join(ROOT, 'public/images')
os.makedirs(OUT, exist_ok=True)
rad = math.radians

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
# A bright studio would wash the screen out, so its glass barely reflects.
display.active_material.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.08

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = 'CYCLES'
scene.cycles.samples = 48 if draft else 256
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU'
except Exception as error:
    print('GPU rendering unavailable:', error)
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 86
scene.render.film_transparent = True
sky = scene.world.node_tree.nodes['Background'].inputs
sky['Color'].default_value, sky['Strength'].default_value = (1, 1, 1, 1), 0.55


def material(name, hex_color, roughness=0.42, metallic=0.0, emit=0.0):
    """Soft toy plastic unless told otherwise."""
    channel = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    rgb = [channel(int(hex_color[i:i + 2], 16) / 255) for i in (0, 2, 4)]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1)
        b.inputs['Emission Strength'].default_value = emit
    return m


WHITE = material('white', 'f6f4ef')
INK = material('ink', '1b2140', 0.35)
BLUE = material('blue', '0080f5')
SKY = material('sky', '7cc4ff')
YELLOW = material('yellow', 'ffc21f')
CORAL = material('coral', 'ff5a3c')
GREEN = material('green', '1fae62')
LEAF = material('leaf', '35b04a', 0.38)
SOIL = material('soil', '4a2f22', 0.95)
GOLD = material('gold', 'ffc53d', 0.24, 0.85)
STEEL = material('steel', 'c9ced6', 0.28, 1)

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




def light(at, w, h, watts, target=(0, 0, 1)):
    data = bpy.data.lights.new('light', 'AREA')
    data.shape, data.size, data.size_y, data.energy = 'RECTANGLE', w, h, watts
    obj = keep(bpy.data.objects.new('light', data))
    obj.location = at
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def room():
    """One sunny window from the upper left, the same in every picture."""
    ground = mesh_from(bpy.ops.mesh.primitive_plane_add, WHITE, 'ground', size=200)
    ground.is_shadow_catcher = True
    light((-7, -5, 11), 3.5, 3.5, 1500)
    light((8, -6, 5), 5, 6, 260)
    light((3, 8, 8), 7, 2, 420)


def view(at, target, lens, size=(1440, 1080)):
    camera.location = at
    camera.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens = lens
    scene.render.resolution_x, scene.render.resolution_y = size


def screen(name):
    display.hide_render = name is None
    if name:
        tex = next(n for n in display.active_material.node_tree.nodes if n.type == 'TEX_IMAGE')
        tex.image = bpy.data.images.load(os.path.join(ROOT, f'blender/screens/{name}.png'))


def place(objects, matrix):
    """Moves a finished prop, built around the origin, into the scene."""
    bpy.context.view_layer.update()
    for obj in objects:
        obj.matrix_world = matrix @ obj.matrix_world


def prop(build):
    def placed(matrix=Matrix(), **kw):
        start = len(made)
        build(**kw)
        place(made[start:], matrix)
    return placed


def cylinder(radius, depth, at, mat, x=0, y=0, bevel=0.05):
    obj = mesh_from(bpy.ops.mesh.primitive_cylinder_add, mat, 'cylinder', radius=radius, depth=depth, vertices=96,
                    location=at, rotation=(rad(x), rad(y), 0))
    return soften(obj, bevel)


def ball(radius, at, mat):
    obj = mesh_from(bpy.ops.mesh.primitive_uv_sphere_add, mat, 'ball', segments=64, ring_count=32, radius=radius, location=at)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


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


def panel(w, h, depth, at, mat, radius=0.2, bevel=0.05):
    """A slab that stands up and faces the camera."""
    obj = slab((w, h, depth), (0, 0, 0), mat, radius, bevel)
    obj.matrix_world = pose(at, x=90)
    return obj


@prop
def character(tilt=0):
    """The site's mascot: the portfolio phone, wearing headphones. Stands on the origin."""
    m = Matrix.Translation((0, 0, 3.22))
    device(m)
    for side in (-1, 1):
        cylinder(0.74, 0.34, (side * 1.78, 0, 4.5), CORAL, y=90, bevel=0.12)
        cylinder(0.6, 0.3, (side * 1.98, 0, 4.5), WHITE, y=90, bevel=0.1)
        tube([(side * 1.98, 0, 4.9), (side * 2.02, 0, 5.4), (side * 1.94, 0, 5.8)], 0.075, STEEL)
    arc = [(1.98 * math.cos(rad(a)), 0, 5.55 + 1.55 * math.sin(rad(a))) for a in range(0, 181, 12)]
    tube(arc, 0.15, CORAL)


KNIGHT = [(-.62, 0), (.66, 0), (.66, .2), (.52, .5), (.56, 1.0), (.62, 1.5), (.52, 2.0), (.28, 2.36), (.1, 2.5), (.02, 2.82),
          (-.14, 2.56), (-.38, 2.42), (-.62, 2.12), (-.98, 1.72), (-1.06, 1.5), (-.94, 1.32), (-.76, 1.3), (-.6, 1.42),
          (-.36, 1.44), (-.22, 1.34), (-.4, 1.0), (-.6, .62), (-.66, .24)]


@prop
def knight(mat=INK):
    cylinder(0.98, 0.3, (0, 0, 0.15), mat, bevel=0.09)
    cylinder(0.82, 0.24, (0, 0, 0.4), mat, bevel=0.1)
    curve = bpy.data.curves.new('knight', 'CURVE')
    curve.dimensions, curve.fill_mode, curve.extrude, curve.bevel_depth, curve.bevel_resolution = '2D', 'BOTH', 0.2, 0.13, 8
    s = curve.splines.new('BEZIER')
    s.bezier_points.add(len(KNIGHT) - 1)
    for p, (x, y) in zip(s.bezier_points, KNIGHT):
        p.co = (x, y, 0)
        p.handle_left_type = p.handle_right_type = 'AUTO'
    s.use_cyclic_u = True
    curve.materials.append(mat)
    obj = keep(bpy.data.objects.new('knight', curve))
    obj.matrix_world = pose((0, 0, 0.55), x=90)
    ball(0.085, (-.42, -0.33, 2.5), WHITE)
    ball(0.085, (-.42, 0.33, 2.5), WHITE)


@prop
def suitcase():
    panel(2.3, 2.7, 0.95, (0, 0, 1.6), SKY, 0.36, 0.13)
    for x in (-.72, -.24, .24, .72):
        panel(0.13, 2.3, 0.12, (x, -0.47, 1.6), BLUE, 0.06, 0.03)
    for x in (-.45, .45):
        tube([(x, 0.15, 2.9), (x, 0.15, 4.0)], 0.06, STEEL)
    tube([(-.52, 0.15, 4.0), (.52, 0.15, 4.0)], 0.12, INK)
    for x in (-.8, .8):
        for y in (-.28, .28):
            cylinder(0.15, 0.14, (x, y, 0.15), INK, y=90, bevel=0.04)


def leaf(at, yaw, length, lift):
    rows, cols, verts = 24, 9, []
    for r in range(rows):
        t = r / (rows - 1)
        half = 0.36 * length * math.sin(math.pi * t ** 0.8) ** 0.9 if 0 < t < 1 else 0.002
        for c in range(cols):
            s = c / (cols - 1) * 2 - 1
            verts.append((t * length, s * half, lift * math.sin(t * 2.3) * length * 0.55 + abs(s) * half * 0.38))
    faces = [(r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c) for r in range(rows - 1) for c in range(cols - 1)]
    mesh = bpy.data.meshes.new('leaf')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(LEAF)
    obj = keep(bpy.data.objects.new('leaf', mesh))
    obj.location, obj.rotation_euler = at, (0, 0, rad(yaw))
    obj.modifiers.new('thickness', 'SOLIDIFY').thickness = 0.03
    for p in mesh.polygons:
        p.use_smooth = True


@prop
def sprout():
    tube([(0, 0, 0), (-.1, 0, .6), (.04, 0, 1.1), (.1, 0, 1.6)], 0.06, LEAF)
    leaf((.1, 0, 1.6), -22, 1.35, 0.8)
    leaf((.1, 0, 1.6), 160, 1.25, 0.95)
    leaf((0, 0, 1.0), 60, 0.75, 1.0)
    leaf((0, 0, .9), -120, 0.75, 0.9)


@prop
def pot():
    obj = mesh_from(bpy.ops.mesh.primitive_cone_add, WHITE, 'pot', vertices=96, radius1=0.62, radius2=0.86, depth=1.25, location=(0, 0, 0.625))
    soften(obj, 0.08)
    cylinder(0.76, 0.06, (0, 0, 1.25), SOIL, bevel=0.02)
    start = len(made)
    sprout(Matrix.Translation((0, 0, 1.2)))


def hero():
    screen('overview')
    room()
    character(Matrix.Translation((0.2, 0.6, 0)) @ Matrix.Rotation(rad(16), 4, 'Z'))
    knight(Matrix.Translation((-3.3, -0.9, 0)) @ Matrix.Rotation(rad(14), 4, 'Z') @ Matrix.Scale(1.05, 4))
    suitcase(Matrix.Translation((3.75, 0.4, 0)) @ Matrix.Rotation(rad(-16), 4, 'Z') @ Matrix.Scale(0.98, 4))
    pot(Matrix.Translation((2.5, -2.3, 0)) @ Matrix.Scale(0.72, 4))
    ball(0.42, (-1.75, -2.4, 0.42), BLUE)
    view((-1.2, -21, 5.6), (0.25, 0, 3.15), 60, (1800, 1400))


def calendar():
    """Best Buy: in-app events saved to the phone's own calendar."""
    screen(None)
    room()
    turn = Matrix.Rotation(rad(-20), 4, 'Z')
    start = len(made)
    panel(4.5, 4.1, 0.4, (0, 0, 2.15), WHITE, 0.4, 0.1)
    panel(4.5, 1.0, 0.44, (0, -0.02, 3.72), BLUE, 0.38, 0.1)
    for x in (-1.4, -.47, .47, 1.4):
        tube([(x, -.32, 3.95), (x, -.3, 4.45), (x, 0, 4.6), (x, .3, 4.45), (x, .32, 3.95)], 0.075, STEEL)
    for row in range(3):
        for col in range(5):
            picked = (row, col) == (1, 3)
            panel(0.98 if picked else 0.56, 0.98 if picked else 0.56, 0.34 if picked else 0.12,
                  (-1.52 + col * 0.76, -0.62 if picked else -0.24, 2.72 - row * 0.8), CORAL if picked else SKY, 0.14, 0.05)
    place(made[start:], turn)
    # The reminder.
    start = len(made)
    profile = [(0.0, 1.5), (.22, 1.46), (.42, 1.28), (.5, 1.0), (.55, .62), (.72, .32), (.86, .2), (.86, .08), (0, .08)]
    curve_verts = [(r, 0, z) for r, z in profile]
    mesh = bpy.data.meshes.new('bell')
    mesh.from_pydata(curve_verts, [(i, i + 1) for i in range(len(profile) - 1)], [])
    mesh.materials.append(GOLD)
    bell = keep(bpy.data.objects.new('bell', mesh))
    curve = bell.modifiers.new('curve', 'SUBSURF')
    curve.levels = curve.render_levels = 3
    spin = bell.modifiers.new('spin', 'SCREW')
    spin.steps = spin.render_steps = 96
    spin.use_smooth_shade, spin.use_normal_calculate = True, True
    ball(0.19, (0, 0, 0.02), INK)
    ball(0.15, (0, 0, 1.58), GOLD)
    place(made[start:], Matrix.Translation((2.75, -1.7, 0.2)) @ Matrix.Rotation(rad(14), 4, 'Y') @ Matrix.Scale(1.15, 4))
    view((1.6, -16, 5.0), (0.35, 0, 2.2), 62)


def blocks():
    """Affinsys: a form that snaps together from parts."""
    screen(None)
    room()
    start = len(made)
    panel(4.2, 5.2, 0.4, (0, 0, 2.7), WHITE, 0.45, 0.1)
    panel(1.9, 0.34, 0.16, (-.75, -.26, 4.75), INK, 0.16, 0.05)
    panel(3.4, 0.72, 0.24, (0, -.28, 3.95), SKY, 0.2, 0.07)
    panel(3.4, 0.72, 0.24, (0, -.28, 3.0), SKY, 0.2, 0.07)
    panel(1.15, 0.58, 0.24, (1.12, -.28, 2.08), GREEN, 0.28, 0.08)
    ball(0.25, (1.4, -.42, 2.08), WHITE)
    panel(1.6, 0.26, 0.14, (-.9, -.26, 2.08), INK, 0.12, 0.04)
    place(made[start:], Matrix.Rotation(rad(22), 4, 'Z'))
    start = len(made)
    panel(3.4, 0.85, 0.46, (0, 0, 0), CORAL, 0.24, 0.12)
    place(made[start:], Matrix.Translation((1.15, -2.0, 1.25)) @ Matrix.Rotation(rad(22), 4, 'Z') @ Matrix.Rotation(rad(-11), 4, 'Y'))
    slab((1.25, 1.25, 0.6), (-2.5, -1.7, 0.3), YELLOW, 0.24, 0.12, rad(20))
    slab((1.25, 1.25, 0.6), (-2.45, -1.72, 0.92), BLUE, 0.24, 0.12, rad(38))
    view((-2.4, -16, 5.4), (0.05, 0, 2.45), 60)


def storage():
    """Drives stacked on a phone: the first server was a spare Android."""
    screen(None)
    room()
    turn = rad(24)
    device(pose((0, 0, 0.17), x=-90, z=24))
    for i, mat in enumerate((YELLOW, WHITE, CORAL, WHITE)):
        z = 0.66 + i * 0.58
        slab((2.35, 3.1, 0.46), (0, 0, z), mat, 0.42, 0.11, turn)
        for x in (-.75, -.5):
            front = Matrix.Rotation(turn, 3, 'Z') @ Vector((x, -1.56, 0))
            slab((0.13, 0.05, 0.13), (front.x, front.y, z), GREEN if x == -.75 else INK, 0.03, 0.02, turn)
    view((-1.2, -13, 6.6), (0.1, 0, 1.0), 60)


def finance():
    """Coins stacked into a rising chart."""
    screen(None)
    room()
    random.seed(4)
    for i, count in enumerate((2, 4, 3, 7, 10)):
        for c in range(count):
            mat = CORAL if i == 2 and c == count - 1 else WHITE if i == 4 and c == count - 1 else GOLD
            cylinder(0.68, 0.24, ((i - 2) * 1.62 + random.uniform(-.05, .05), random.uniform(-.05, .05), 0.12 + c * 0.255), mat, bevel=0.05)
    view((-3.4, -14, 5.0), (0.1, 0, 1.05), 58)


def fall():
    """One phone, five moments of a fall."""
    screen('overview')
    room()
    steps = [((-4.4, 1.6, 4.1), 0), ((-2.65, 1.2, 4.0), 14), ((-0.7, 0.7, 3.45), 36), ((1.5, 0.1, 2.45), 62), ((3.4, -0.7, 1.12), 90)]
    for at, tilt in steps:
        device(Matrix.Translation(at) @ Matrix.Rotation(rad(tilt), 4, 'Y') @ Matrix.Rotation(rad(14), 4, 'Z') @ Matrix.Scale(0.7, 4))
    view((0, -17, 4.4), (0, 0, 2.7), 50)


def farm():
    """A seedling and the sensor that reads its soil."""
    screen(None)
    room()
    turn = rad(20)
    slab((4.6, 3.4, 1.1), (0, 0, 0.55), WHITE, 0.6, 0.16, turn)
    earth = mesh_from(bpy.ops.mesh.primitive_grid_add, SOIL, 'soil', x_subdivisions=160, y_subdivisions=120, size=1, location=(0, 0, 1.14))
    earth.scale, earth.rotation_euler = (3.8, 2.6, 1), (0, 0, turn)
    tex = bpy.data.textures.new('clods', 'CLOUDS')
    tex.noise_scale, tex.noise_depth = 0.13, 3
    bump = earth.modifiers.new('clods', 'DISPLACE')
    bump.texture, bump.strength, bump.texture_coords, bump.mid_level = tex, 0.32, 'GLOBAL', 0.3
    sprout(Matrix.Translation((-.8, 0.1, 1.05)) @ Matrix.Scale(1.25, 4))
    start = len(made)
    panel(0.95, 1.3, 0.14, (0, 0, 1.55), BLUE, 0.12, 0.04)
    for x in (-.25, .25):
        panel(0.22, 1.2, 0.09, (x, 0, 0.5), STEEL, 0.03, 0.02)
    panel(0.46, 0.4, 0.12, (0, -.1, 1.45), INK, 0.05, 0.03)
    ball(0.09, (.28, -.1, 1.98), YELLOW)
    place(made[start:], Matrix.Translation((1.1, -.2, 0.75)) @ Matrix.Rotation(turn, 4, 'Z'))
    tube([(1.1, -.2, 2.9), (1.15, -.2, 3.6), (2.5, .2, 3.5), (3.1, .6, 1.6), (3.7, 1.0, .06), (8, 2.2, .06)], 0.06, INK)
    view((-1.5, -13, 5.2), (0.1, 0, 1.6), 62)


def chat():
    """Three messages in one thread."""
    screen(None)
    room()

    def bubble(w, at, mat, tail, dots=0):
        panel(w, 1.5, 0.6, at, mat, 0.74, 0.16)
        cone = mesh_from(bpy.ops.mesh.primitive_cone_add, mat, 'tail', vertices=48, radius1=0.42, radius2=0.05, depth=0.8)
        cone.matrix_world = Matrix.Translation((at[0] + tail * (w / 2 - 0.62), at[1], at[2] - 0.72)) \
            @ Matrix.Rotation(rad(180 - tail * 28), 4, 'Y') @ Matrix.Diagonal((1, 0.55, 1, 1))
        for p in cone.data.polygons:
            p.use_smooth = True
        for i in range(dots):
            ball(0.17, (at[0] + (i - (dots - 1) / 2) * 0.58, at[1] - 0.3, at[2]), INK)

    bubble(3.7, (-0.95, 0.9, 4.1), WHITE, -1)
    ball(0.42, (-2.05, 0.5, 4.1), CORAL)
    panel(1.9, 0.2, 0.14, (-.45, 0.56, 4.28), SKY, 0.09, 0.03)
    panel(1.3, 0.2, 0.14, (-.75, 0.56, 3.9), SKY, 0.09, 0.03)
    bubble(3.1, (1.25, 0, 2.55), BLUE, 1)
    panel(1.9, 0.2, 0.14, (1.25, -.34, 2.73), WHITE, 0.09, 0.03)
    panel(1.2, 0.2, 0.14, (.9, -.34, 2.35), WHITE, 0.09, 0.03)
    bubble(2.4, (-1.5, -0.9, 1.05), YELLOW, -1, dots=3)
    view((-2.6, -14, 4.4), (0, 0, 2.4), 58)


def letter():
    """The contact section's envelope."""
    screen(None)
    room()
    start = len(made)
    panel(4.9, 3.3, 0.36, (0, 0, 0), WHITE, 0.3, 0.1)
    curve_points = [(-2.2, 1.42), (2.2, 1.42), (0.22, -.28), (0, -.38), (-.22, -.28)]
    mesh = bpy.data.meshes.new('flap')
    mesh.from_pydata([(x, y, z) for y in (-.32, -.16) for x, z in curve_points], [],
                     [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(i, i + 5, (i + 1) % 5 + 5, (i + 1) % 5) for i in range(5)])
    mesh.materials.append(YELLOW)
    soften(keep(bpy.data.objects.new('flap', mesh)), 0.06)
    cylinder(0.42, 0.2, (0, -.4, -.22), CORAL, x=90, bevel=0.07)
    place(made[start:], Matrix.Translation((0, 0, 2.7)) @ Matrix.Rotation(rad(18), 4, 'Z') @ Matrix.Rotation(rad(-9), 4, 'Y'))
    view((-1.6, -15, 3.6), (0, 0, 2.25), 62)


scenes = {f.__name__: f for f in (hero, calendar, blocks, storage, finance, fall, farm, chat, letter)}
for name, build in scenes.items():
    if only and name not in only:
        continue
    for obj in made:
        bpy.data.objects.remove(obj)
    made.clear()
    build()
    scene.render.filepath = os.path.join(OUT, f'{name}.webp')
    if draft:
        scene.render.resolution_percentage = 50
        scene.render.image_settings.file_format = 'PNG'
        scene.render.filepath = os.path.join(OUT, f'{name}.png')
    bpy.ops.render.render(write_still=True)
