"""Builds the hero phone, saves device.blend, exports the web GLB and optional stills.

Run from the repository root:
  Blender --background --python blender/build_device.py -- --screen blender/screens/overview.png [--stills out_dir]

With --screen it also renders the two phones on the desktop page. The screens are captures
of the site's own mobile view at 390 x 840; retake them when that view changes.

Model space matches the site: x right, y up, z towards the viewer. The display is
390 x 840 CSS px at the scale used by IPhone3D.tsx, so the HTML screen fits exactly.
"""
import json
import math
import os
import struct
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = os.path.join(ROOT, 'public/models/hero/hero-device.glb')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
option = lambda name: os.path.abspath(argv[argv.index(name) + 1]) if name in argv else None

PX = 0.294 / 40                       # one CSS px of the HTML screen in model units
DW, DH, DR = 390 * PX, 840 * PX, 60 * PX   # display
BORDER, WALL = 0.062, 0.05            # black glass border, visible metal
W, H = DW + 2 * (BORDER + WALL), DH + 2 * (BORDER + WALL)
R = DR + BORDER + WALL
HALF = 0.165                          # half thickness

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
collections = {}
for name in ('web', 'studio'):
    collections[name] = bpy.data.collections.new(name)
    scene.collection.children.link(collections[name])


def material(name, rgb, metallic, roughness, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.04
    m.use_backface_culling = True
    return m


TITANIUM = material('titanium_satin', (0.36, 0.365, 0.38), 1, 0.33)
POLISHED = material('titanium_polished', (0.62, 0.63, 0.65), 1, 0.16)
BAND = material('antenna_band', (0.085, 0.087, 0.093), 0.1, 0.5)
GLASS = material('front_glass', (0.004, 0.004, 0.005), 0, 0.08)
DARK = material('recess', (0.006, 0.006, 0.007), 0.2, 0.6)
BACK = material('back_glass', (0.030, 0.031, 0.035), 0.55, 0.42)
LENS = material('lens_glass', (0.003, 0.004, 0.008), 0, 0.03, 1)
IRIS = material('lens_coating', (0.015, 0.03, 0.075), 0.9, 0.18)


def outline(w, h, r, corner=14, cuts=(), power=2.12):
    """Counter-clockwise rounded rectangle; `cuts` adds points on the long sides at given y."""
    pts = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(corner + 1):
            a = math.radians(a0 + 90 * i / corner)
            c, s = math.cos(a), math.sin(a)
            e = 2 / power
            pts.append((cx * (w / 2 - r) + r * math.copysign(abs(c) ** e, round(c, 9)),
                        cy * (h / 2 - r) + r * math.copysign(abs(s) ** e, round(s, 9))))
        if a0 == 90:
            pts += [(-w / 2, y) for y in sorted(cuts, reverse=True)]
        if a0 == 270:
            pts += [(w / 2, y) for y in sorted(cuts)]
    return pts


def loft(name, w, h, r, profile, mats, where='web', at=(0, 0, 0), side=0,
         corner=14, cuts=(), power=2.12, cap=(False, True), pick=None, closed=False):
    """Sweeps (inset, z) profile points around a rounded rectangle.

    side=+1/-1 turns the part to face out of the right/left edge of the phone.
    """
    rings = [outline(w - 2 * d, h - 2 * d, max(r - d, 0.0005), corner, cuts, power) for d, _ in profile]
    n, verts, faces, slots = len(rings[0]), [], [], []
    for ring, (_, z) in zip(rings, profile):
        for x, y in ring:
            px, py, pz = (side * z, y, -side * x) if side else (x, y, z)
            px, py, pz = px + at[0], py + at[1], pz + at[2]
            verts.append((px, -pz, py))          # model space to Blender's z-up space
    spans = len(profile) if closed else len(profile) - 1
    for j in range(spans):
        a, b = j * n, ((j + 1) % len(profile)) * n
        for i in range(n):
            k = (i + 1) % n
            faces.append((a + i, a + k, b + k, b + i))
            slots.append(pick(j, rings[j][i], rings[j][k]) if pick else 0)
    if cap[0]:
        faces.append(tuple(reversed(range(n))))
        slots.append(0)
    if cap[1]:
        faces.append(tuple(range((len(profile) - 1) * n, len(profile) * n)))
        slots.append(len(mats) - 1 if pick is None else 0)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for m in mats:
        mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', slots)
    mesh.polygons.foreach_set('use_smooth', [True] * len(faces))
    mesh.set_sharp_from_angle(angle=math.radians(32))
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    collections[where].objects.link(obj)
    return obj


# Frame: satin sides, polished chamfers, flush antenna bands.
BANDS = [H / 2 - 0.62, -H / 2 + 0.62]
cuts = [y + d for y in BANDS for d in (-0.021, 0.021)]
frame_profile = [
    (0.085, -HALF + 0.012), (0.040, -HALF), (0.034, -HALF + 0.001), (0.008, -HALF + 0.027),
    (0.004, -HALF + 0.034), (0.0008, -0.07), (0, 0), (0.0008, 0.07), (0.004, HALF - 0.034),
    (0.008, HALF - 0.027), (0.034, HALF - 0.001), (0.040, HALF), (0.049, HALF - 0.002),
    (0.052, HALF - 0.007), (0.052, HALF - 0.05),
]


def frame_slot(j, p, q):
    if any(abs(p[1] - y) < 0.03 and abs(q[1] - y) < 0.03 for y in BANDS) and abs(p[0]) > W / 2 - 0.1:
        return 2
    return 1 if j in (2, 3, 8, 9, 10) else 0


loft('frame', W, H, R, frame_profile, [TITANIUM, POLISHED, BAND], corner=22, cuts=cuts,
     cap=(False, False), pick=frame_slot)
loft('gasket', W - 0.09, H - 0.09, R - 0.045, [(0, HALF - 0.022), (0.03, HALF - 0.022)], [DARK],
     corner=16, cap=(False, False))
# Front glass with a softly rolled edge, just proud of the frame.
loft('front_glass', W - 0.112, H - 0.112, R - 0.056,
     [(0, HALF - 0.04), (0, HALF - 0.006), (0.003, HALF + 0.001), (0.010, HALF + 0.005), (0.022, HALF + 0.006)],
     [GLASS], corner=22)


def button(name, side, y, length):
    depth, thick = 0.017, 0.105
    x = side * (W / 2 - 0.004)
    loft(name + '_recess', thick + 0.022, length + 0.022, (thick + 0.022) / 2,
         [(0, 0.0), (0.0, 0.0048), (0.004, 0.0052)], [DARK], at=(x, y, 0), side=side, corner=6, power=2)
    loft(name, thick, length, thick / 2,
         [(0, 0.0), (0, depth - 0.004), (0.004, depth + 0.003), (0.010, depth + 0.006), (0.02, depth + 0.007)],
         [TITANIUM, POLISHED, TITANIUM], at=(x, y, 0), side=side, corner=8, power=2,
         pick=lambda j, p, q: 1 if j in (1, 2) else 0)


button('button_power', 1, 0.86, 0.72)
button('button_action', -1, 1.72, 0.24)
button('button_volume_up', -1, 1.18, 0.46)
button('button_volume_down', -1, 0.60, 0.46)

# Studio-only parts: the site never shows the back, so these stay out of the GLB.
flip = lambda profile: [(d, -z) for d, z in profile]


def back_part(name, w, h, r, profile, mats, x=0, y=0, **kw):
    """Same as loft but facing backwards (mirrored in x to keep the winding outward)."""
    obj = loft(name, w, h, r, profile, mats, where='studio', **kw)
    for v in obj.data.vertices:
        px, py, pz = v.co
        v.co = (-px + x, -py, pz + y)
    return obj


back_part('back_glass', W - 0.078, H - 0.078, R - 0.039,
          [(0, HALF - 0.03), (0, HALF - 0.004), (0.004, HALF + 0.002), (0.014, HALF + 0.005)], [BACK], corner=22)
CX, CY = W / 2 - 0.62, H / 2 - 1.06     # slim two-lens island, on the viewer's left from behind
T = HALF + 0.004
back_part('camera_island', 0.74, 1.52, 0.37,
          [(-0.03, T), (-0.012, T + 0.008), (0, T + 0.03), (0.004, T + 0.052), (0.014, T + 0.062), (0.028, T + 0.064)],
          [BACK], x=CX, y=CY, corner=20, power=2)
for i, dy in enumerate((0.39, -0.39)):
    P = T + 0.062
    r = 0.27
    kw = dict(x=CX, y=CY + dy, corner=16, power=2)
    back_part(f'lens_ring_{i}', 2 * r, 2 * r, r,
              [(0, P), (0, P + 0.05), (0.004, P + 0.060), (0.012, P + 0.064), (0.030, P + 0.064), (0.036, P + 0.058), (0.036, P + 0.02)],
              [POLISHED], cap=(False, False), **kw)
    back_part(f'lens_barrel_{i}', 2 * (r - 0.036), 2 * (r - 0.036), r - 0.036,
              [(0, P + 0.05), (0.035, P + 0.044), (0.05, P + 0.02), (0.085, P + 0.016), (0.10, P + 0.006)], [DARK], **kw)
    back_part(f'lens_iris_{i}', 0.17, 0.17, 0.085, [(0, P + 0.010), (0.02, P + 0.016), (0.05, P + 0.020)], [IRIS], **kw)
    back_part(f'lens_glass_{i}', 2 * (r - 0.037), 2 * (r - 0.037), r - 0.037,
              [(0, P + 0.040), (0.02, P + 0.0505), (0.06, P + 0.054)], [LENS], **kw)
FLASH = material('flash', (0.55, 0.53, 0.47), 0, 0.35)
back_part('flash', 0.12, 0.12, 0.06, [(0, T + 0.06), (0.004, T + 0.068), (0.02, T + 0.070)], [FLASH],
          x=CX, y=CY, corner=12, power=2)

for mesh in bpy.data.meshes:
    mesh.update()

# Export only what the site shows. No textures or UVs are needed.
bpy.ops.object.select_all(action='DESELECT')
for obj in collections['web'].objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = collections['web'].objects['frame']
os.makedirs(os.path.dirname(GLB), exist_ok=True)

# Joining by the frame gives one mesh with one primitive per material, so few draw calls.
copies = []
for obj in collections['web'].objects:
    dup = obj.copy()
    dup.data = obj.data.copy()
    scene.collection.objects.link(dup)
    copies.append(dup)
bpy.ops.object.select_all(action='DESELECT')
for dup in copies:
    dup.select_set(True)
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.object.join()
joined = bpy.context.view_layer.objects.active
joined.name = joined.data.name = 'hero_device'
bpy.ops.object.material_slot_remove_unused()
bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', use_selection=True, export_yup=True,
                          export_texcoords=False, export_animations=False, export_apply=True)
bpy.data.objects.remove(joined)


def quantize(path):
    """Packs positions to int16 and normals to int8 (KHR_mesh_quantization, no decoder needed)."""
    data = open(path, 'rb').read()
    size = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + size])
    binary = data[20 + size + 8:]
    fmt = {5126: 'f', 5123: 'H', 5125: 'I'}
    count = {'SCALAR': 1, 'VEC3': 3}

    def values(index):
        a = doc['accessors'][index]
        v = doc['bufferViews'][a['bufferView']]
        n = a['count'] * count[a['type']]
        return struct.unpack_from(f"<{n}{fmt[a['componentType']]}", binary,
                                  v.get('byteOffset', 0) + a.get('byteOffset', 0))

    out, views, accessors = bytearray(), [], []

    def add(blob, target, stride, accessor):
        while len(out) % 4:
            out.append(0)
        view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(blob), 'target': target}
        if stride:
            view['byteStride'] = stride
        out.extend(blob)
        views.append(view)
        accessors.append({'bufferView': len(views) - 1, **accessor})
        return len(accessors) - 1

    prims = doc['meshes'][0]['primitives']
    scale = max(abs(c) for p in prims for c in values(p['attributes']['POSITION']))
    vertices = triangles = 0
    for p in prims:
        pos, nor, idx = (values(i) for i in (p['attributes']['POSITION'], p['attributes']['NORMAL'], p['indices']))
        total = len(pos) // 3
        assert total < 65536
        q = [round(c / scale * 32767) for c in pos]
        pb = b''.join(struct.pack('<4h', *q[i:i + 3], 0) for i in range(0, len(q), 3))
        nb = b''.join(struct.pack('<4b', *(round(c * 127) for c in nor[i:i + 3]), 0) for i in range(0, len(nor), 3))
        p['attributes'] = {
            'POSITION': add(pb, 34962, 8, {'componentType': 5122, 'normalized': True, 'count': total, 'type': 'VEC3',
                                           'min': [min(q[a::3]) for a in range(3)], 'max': [max(q[a::3]) for a in range(3)]}),
            'NORMAL': add(nb, 34962, 4, {'componentType': 5120, 'normalized': True, 'count': total, 'type': 'VEC3'}),
        }
        p['indices'] = add(struct.pack(f'<{len(idx)}H', *idx), 34963, 0,
                           {'componentType': 5123, 'count': len(idx), 'type': 'SCALAR'})
        vertices += total
        triangles += len(idx) // 3
    while len(out) % 4:
        out.append(0)
    doc['nodes'][0]['scale'] = [scale] * 3
    doc.update(accessors=accessors, bufferViews=views, buffers=[{'byteLength': len(out)}])
    for key in ('extensionsUsed', 'extensionsRequired'):
        doc[key] = sorted(set(doc.get(key, [])) | {'KHR_mesh_quantization'})
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(out)))
        f.write(struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(f'GLB: {triangles} triangles, {vertices} vertices, {len(prims)} materials, {os.path.getsize(path) / 1000:.0f} kB')


quantize(GLB)

# Studio: softboxes on black, transparent film.
import mathutils  # noqa: E402

to_blender = lambda x, y, z: mathutils.Vector((x, -z, y))
world = scene.world = bpy.data.worlds.new('studio')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.013, 0.016, 1)


def softbox(name, position, w, h, watts):
    light = bpy.data.lights.new(name, 'AREA')
    light.shape, light.size, light.size_y, light.energy = 'RECTANGLE', w, h, watts
    obj = bpy.data.objects.new(name, light)
    obj.location = to_blender(*position)
    obj.rotation_euler = (-obj.location).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(obj)
    return obj


camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.lens = 85
rig = bpy.data.objects.new('device', None)
scene.collection.objects.link(rig)
for group in collections.values():
    for obj in group.objects:
        obj.parent = rig

softbox('key_strip', (-9, 2, 2.5), 2, 10, 800)
softbox('rim_strip', (8, 1, 1.5), 1.0, 9, 380)
softbox('top_box', (0, 9, 3), 9, 2, 500)
softbox('back_key', (-7, 6, -7), 2, 7, 900)
softbox('back_rim', (8, 0, -3.5), 1.0, 9, 420)

scene.render.engine = 'CYCLES'
scene.cycles.samples = 192
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU'
except Exception as error:  # CPU rendering still works
    print('GPU rendering unavailable:', error)

screenshot = option('--screen')
if screenshot:
    verts = [to_blender(x, y, HALF + 0.0075) for x, y in outline(DW, DH, DR, 22)]
    mesh = bpy.data.meshes.new('display')
    mesh.from_pydata(verts, [], [tuple(range(len(verts)))])
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        v = verts[loop.vertex_index]
        uv.data[loop.index].uv = (v.x / DW + 0.5, v.z / DH + 0.5)
    m = bpy.data.materials.new('display')
    m.use_nodes = True
    tree = m.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(screenshot)
    b = tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Roughness'].default_value = 0.1
    b.inputs['Emission Strength'].default_value = 1
    tree.links.new(tex.outputs['Color'], b.inputs['Emission Color'])
    mesh.materials.append(m)
    display = bpy.data.objects.new('display', mesh)
    display.parent = rig
    collections['studio'].objects.link(display)
    tex.image.pack()

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender/device.blend'), compress=True)


def still(path, yaw, pitch, roll, distance, size, target=(0, 0, 0)):
    camera.location = to_blender(target[0], target[1], distance)
    camera.rotation_euler = (math.radians(90), 0, 0)
    turn = mathutils.Matrix.Rotation(math.radians(roll), 4, 'Y') @ mathutils.Matrix.Rotation(math.radians(pitch), 4, 'X') \
        @ mathutils.Matrix.Rotation(math.radians(yaw), 4, 'Z')
    rig.matrix_world = turn
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


# The desktop page's opening picture: both phones share one angle so they line up as a pair.
if screenshot:
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 84
    for name in ('overview', 'projects'):
        tex.image = bpy.data.images.load(os.path.join(ROOT, f'blender/screens/{name}.png'))
        still(os.path.join(ROOT, f'public/images/phone-{name}.webp'), -26, 6, 0, 17.4, (760, 1300))

scene.render.image_settings.file_format = 'PNG'

out = option('--stills')
if out:
    os.makedirs(out, exist_ok=True)
    still(os.path.join(out, 'front.png'), -24, 6, -2, 19, (900, 1300))
    still(os.path.join(out, 'back.png'), 152, 8, -6, 19, (900, 1300))
    still(os.path.join(out, 'camera.png'), 158, 10, -4, 9, (1200, 900), (0.6, 2.3, 0))
