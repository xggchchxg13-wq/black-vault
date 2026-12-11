"""Renders the layers of Chapter 1's photos: 4 backgrounds, 9 poses of Nour (scarf x hand), 1 cairn.

Blender 4.5 + the MPFB add-on (CC0 assets). Usage: see run.sh. Then compose.py writes the game assets.
Coordinates are the old drawing's 320x220 frame: x right, y down.
"""
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise

OUT = sys.argv[1]
WHAT = sys.argv[2] if len(sys.argv) > 2 else 'all'
os.makedirs(OUT, exist_ok=True)
SK = os.path.join(os.environ["APPDATA"], r"Blender Foundation\Blender\4.5\extensions\.user\user_default\mpfb\data\skins")
W, H = 960, 660


def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def reset():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.armatures):
        for o in list(coll):
            coll.remove(o)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'OPTIX'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        sc.cycles.device = 'GPU'
    except Exception as e:
        print('GPU unavailable', e)
    sc.cycles.samples = 128
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (.55, .65, .85, 1)
    bg.inputs[1].default_value = .55
    # one warm low sun from the upper left, shared by every layer so they sit together
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.4
    sun.data.color = (1, .87, .68)
    sun.data.angle = .05
    sun.rotation_euler = Vector((.55, .6, -.55)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(sun)
    rim = bpy.data.objects.new('rim', bpy.data.lights.new('rim', 'SUN'))
    rim.data.energy = 2.6
    rim.data.color = (1, .72, .45)
    rim.rotation_euler = Vector((-.8, -.35, -.45)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(rim)


def camera(cx, cz, width):
    sc = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = width
    cam.location = (cx, -20, cz)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam


def render(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('rendered', name)


def mat(name, color, color2=None, scale=6.0, rough=.9, bump=.0, bump_scale=30.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .2
    b.inputs['Base Color'].default_value = (*color, 1)
    co = nt.nodes.new('ShaderNodeNewGeometry')
    if color2:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 8
        n.inputs['Roughness'].default_value = .65
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = .38
        ramp.color_ramp.elements[0].color = (*color, 1)
        ramp.color_ramp.elements[1].position = .62
        ramp.color_ramp.elements[1].color = (*color2, 1)
        nt.links.new(co.outputs['Position'], n.inputs['Vector'])
        nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    if bump:
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = bump_scale
        n2.inputs['Detail'].default_value = 6
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .05
        nt.links.new(co.outputs['Position'], n2.inputs['Vector'])
        nt.links.new(n2.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def mesh_obj(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = smooth
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


# ---------- landscapes: 1 unit = 100 drawing units, z up ----------
RIDGES = [
    [(0, 122), (58, 74), (104, 104), (168, 40), (226, 98), (320, 82)],
    [(0, 112), (84, 100), (146, 30), (204, 96), (320, 108)],
    [(0, 102), (24, 88), (48, 56), (70, 92), (90, 86), (110, 94), (130, 46), (154, 90), (178, 90), (208, 94), (238, 38), (262, 88), (290, 68), (320, 96)],
    [(0, 120), (72, 118), (92, 56), (228, 56), (248, 118), (320, 120)],
]


def slope(name, profile, depth, base, rough, m, seed, y0=0.0, nx=420, nd=130):
    """A mountain face: the crest follows `profile`, falling toward the camera into `base`."""
    xs = np.linspace(-.3, 3.5, nx)
    px = np.array([p[0] / 100 for p in profile])
    pz = np.array([(220 - p[1]) / 100 for p in profile])
    top = np.interp(xs, px, pz)
    # break the ruler-straight crest without changing the skyline's shape
    top = top + np.array([rough * .75 * noise.fractal(Vector((x * 6 + seed, seed, 0)), .7, 2.1, 6) for x in xs])
    verts, faces = [], []
    for j in range(nd + 1):
        d = j / nd
        for i, x in enumerate(xs):
            q = Vector((x * 2.2 + seed, d * 3.1, seed * .37))
            ridged = 1 - abs(noise.fractal(q, .9, 2.1, 6))
            big = noise.fractal(q * .55, 1.0, 2.0, 3)
            z = base + (top[i] - base) * (1 - d) ** 1.25
            z += rough * ((ridged - .6) * (.25 + min(1, d * 4)) + big * .9 * min(1, d * 3))
            y = y0 - d * depth - rough * 2.2 * noise.fractal(q * 1.3 + Vector((7, 3, 1)), .8, 2.0, 6)
            verts.append((x, y, z))
    for j in range(nd):
        for i in range(nx - 1):
            a = j * nx + i
            faces.append((a, a + 1, a + nx + 1, a + nx))
    return mesh_obj(name, verts, faces, m)


def backgrounds():
    for k, prof in enumerate(RIDGES):
        reset()
        granite = mat('granite', srgb(0x9a6a52), srgb(0xc79a78), 3.5, .92, .9, 14)
        gravel = mat('gravel', srgb(0xb08e6c), srgb(0xd3b48f), 9, 1, 1, 45)
        mountain = slope('mountain', prof, 1.3, .35, .09, granite, 11 + k * 5)
        ground = slope('ground', [(0, 170), (80, 154), (160, 163), (240, 160), (320, 156)], 1.2, -.15, .028, gravel, 3, y0=-1.7)
        rnd = random.Random(k)
        for n in range(70):
            r = rnd.uniform(.008, .04)
            rock(f'peb{n}', (rnd.uniform(0, 3.2), -2.2 - rnd.random() * .6, rnd.uniform(.02, .5)), r, granite, n)
        camera(1.6, 1.1, 3.2)
        # mountain and ground apart, so compose.py can put haze between them
        front = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o is not mountain]
        for o in front:
            o.hide_render = True
        render(f'bg{k}')
        if k == 0:
            mountain.hide_render = True
            for o in front:
                o.hide_render = False
            render('ground')


def rock(name, at, r, m, seed, squash=(1, 1, .7), sub=4, rough=.35):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        n = v.co.normalized()
        k = 1 + rough * noise.fractal(n * 1.7 + Vector((seed, seed * 2, 0)), .8, 2.0, 5)
        v.co = Vector((n.x * squash[0], n.y * squash[1], n.z * squash[2])) * k * r
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    o.location = at
    bpy.context.scene.collection.objects.link(o)
    return o


def cairn():
    reset()
    stone = mat('stone', srgb(0x4a4440), srgb(0x8a817a), 14, .85, 1, 60)
    # the drawing's cairn: centred at x=262, stacked from y=175 up to about y=118
    z = (220 - 176) / 100
    for i, (rx, rz) in enumerate([(.30, .10), (.225, .085), (.165, .072), (.105, .06)]):
        rock(f's{i}', (2.62 + (-.01, .012, -.006, .004)[i], -3, z + rz), 1, stone, 4 + i, (rx, rx * .8, rz), 6, .17)
        z += rz * 1.72
    camera(1.6, 1.1, 3.2)
    render('cairn')


# ---------- Nour ----------
def nour():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    def long_path(p):
        if p and isinstance(p, str) and len(p) > 240 and not p.startswith('\\\\?\\'):
            return '\\\\?\\' + os.path.normpath(p)
        return p
    orig = TargetService.load_target

    def load(obj, full_path, weight=0.0, name=None):
        return orig(obj, long_path(full_path), weight=weight, name=name or TargetService.filename_to_shapekey_name(full_path))
    TargetService.load_target = staticmethod(load)

    reset()
    info = {
        "name": "Nour",
        "phenotype": {"gender": 0.0, "age": 0.45, "muscle": 0.45, "weight": 0.42, "proportions": 0.7, "height": 0.5,
                      "cupsize": 0.45, "firmness": 0.5, "race": {"african": 0.35, "asian": 0.05, "caucasian": 0.6}},
        "rig": "game_engine", "eyes": "high-poly.mhclo", "eyebrows": "eyebrow001.mhclo", "eyelashes": "eyelashes03.mhclo",
        "teeth": "", "tongue": "", "hair": "long01.mhclo", "proxy": "",
        "targets": [{"target": t, "value": v} for t, v in (
            ("mouth-corner-puller", .6), ("mouth-elevation", .2), ("eye-left-slit", .2), ("eye-right-slit", .2),
            ("eyebrows-left-inner-up", .2), ("eyebrows-right-inner-up", .2))],
        "clothes": ["female_elegantsuit01.mhclo"], "skin_mhmat": "young_caucasian_female.mhmat",
        "skin_material_type": "MAKESKIN", "eyes_material_type": "MAKESKIN", "eyes_mhmat": "brown.mhmat",
        "skin_material_settings": {}, "eyes_material_settings": {}, "alternative_materials": {},
    }
    settings = HumanService.get_default_deserialization_settings()
    settings["subdiv_levels"] = 1
    settings["override_skin_model"] = "MAKESKIN"
    HumanService.deserialize_from_dict(info, settings)
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    meshes = [o for o in sc.objects if o.type == 'MESH']
    print('meshes', [o.name for o in meshes], 'bones', len(arm.pose.bones))

    def find(part):
        return next(o for o in meshes if part in o.name)

    # a warmer, darker skin than the stock texture; olive field jacket instead of the printed one
    def tint(o, color):
        nt = o.active_material.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        link = b.inputs['Base Color'].links
        if link:
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1
            nt.links.new(link[0].from_socket, mix.inputs['A'])
            mix.inputs['B'].default_value = (*color, 1)
            nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
        else:
            b.inputs['Base Color'].default_value = (*color, 1)
        b.inputs['Roughness'].default_value = .65

    tint(find('body'), (.80, .66, .54))
    tint(find('long01'), (.22, .15, .11))
    jacket = find('female_elegantsuit01')
    jacket.data.materials.clear()
    jacket.data.materials.append(mat('khaki', srgb(0x55603f), srgb(0x6a744e), 18, .8, .5, 260))
    for p in jacket.data.polygons:
        p.material_index = 0

    bpy.context.view_layer.update()
    head = arm.matrix_world @ arm.pose.bones['head'].head
    neck = arm.matrix_world @ arm.pose.bones['neck_01'].head
    hc = head + Vector((0, 0, .09))   # centre of the face
    U = .0044                          # metres per drawing unit
    at = lambda x, y, dy: Vector((hc.x + (x - 128) * U, hc.y + dy, hc.z - (y - 105) * U))

    def reach(bone, point, pole):
        t = bpy.data.objects.new('ik_' + bone, None)
        t.location = point
        sc.collection.objects.link(t)
        pt = bpy.data.objects.new('pole_' + bone, None)
        pt.location = pole
        sc.collection.objects.link(pt)
        c = arm.pose.bones[bone].constraints.new('IK')
        c.target, c.pole_target, c.chain_count, c.use_stretch = t, pt, 2, False
        c.pole_angle = math.radians(-90 if bone.endswith('_l') else -90)

    reach('lowerarm_l', at(188, 133, -.12), at(215, 260, .05))   # raised hand, viewer's right
    reach('lowerarm_r', at(88, 275, -.02), at(40, 190, .3))      # the other arm hangs
    bpy.context.view_layer.update()

    pb = arm.pose.bones
    elbow = arm.matrix_world @ pb['lowerarm_l'].head
    wrist = arm.matrix_world @ pb['hand_l'].head
    print('wrist', tuple(wrist), 'wanted', tuple(at(188, 133, -.12)), 'elbow', tuple(elbow))

    def curl(angle):
        for b in pb:
            if b.name.endswith('_l') and b.name.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'):
                b.rotation_mode = 'XYZ'
                b.rotation_euler = (angle * (.45 if b.name.startswith('thumb') else 1), 0, 0)
        bpy.context.view_layer.update()

    # scarf: a soft roll around the neck with one end hanging on the chest
    dg = bpy.context.evaluated_depsgraph_get()

    def front(x, z):
        best = None
        for o in (jacket, find('body')):
            ev = o.evaluated_get(dg)
            inv = ev.matrix_world.inverted()
            hit, loc, *_ = ev.ray_cast(inv @ Vector((x, -3, z)), (inv.to_3x3() @ Vector((0, 1, 0))).normalized())
            if hit:
                y = (ev.matrix_world @ loc).y
                best = y if best is None else min(best, y)
        return best

    cloth = bpy.data.materials.new('scarf')
    cloth.use_nodes = True

    def paint(kind):
        nt = cloth.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        b.inputs['Roughness'].default_value = .8
        nt.links.new(b.outputs[0], out.inputs[0])
        light, dark = (*srgb(0xe9dcc0), 1), (*srgb(0x7c1f24), 1)
        if kind == 'plain':
            b.inputs['Base Color'].default_value = (*srgb(0xc96f3c), 1)
            return
        uv = nt.nodes.new('ShaderNodeUVMap')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(uv.outputs['UV'], sep.inputs[0])

        def math_(op, a, c=None):
            n = nt.nodes.new('ShaderNodeMath')
            n.operation = op
            for i, v in enumerate((a, c)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs[0]
        u, v = sep.outputs['X'], sep.outputs['Y']
        P = .052   # pattern period in metres: bold enough to read in a thumbnail
        if kind == 'stripes':
            f = math_('FRACT', math_('DIVIDE', math_('ADD', u, v), P))
            mask = math_('GREATER_THAN', f, .5)
        else:
            du = math_('SUBTRACT', math_('FRACT', math_('DIVIDE', u, P)), .5)
            dv = math_('SUBTRACT', math_('FRACT', math_('DIVIDE', v, P)), .5)
            r2 = math_('ADD', math_('MULTIPLY', du, du), math_('MULTIPLY', dv, dv))
            mask = math_('LESS_THAN', r2, .1)
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        nt.links.new(mask, mix.inputs['Factor'])
        mix.inputs['A'].default_value, mix.inputs['B'].default_value = (light, dark)
        nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])

    def strip(name, rows, ring=0):
        """rows: list of (list of points, v coordinate); u runs along each row in metres."""
        verts, faces, uvs = [], [], []
        n = len(rows[0][0])
        for pts, v in rows:
            u = 0
            for i, p in enumerate(pts):
                if i:
                    u += (p - pts[i - 1]).length
                verts.append(p)
                uvs.append((i * ring / (n - 1) if ring else u, v))   # a ring shares u between rows: no skew
        for j in range(len(rows) - 1):
            for i in range(n - 1):
                a = j * n + i
                faces.append((a, a + 1, a + n + 1, a + n))
        o = mesh_obj(name, verts, faces, cloth, True)
        layer = o.data.uv_layers.new(name='UVMap')
        for poly in o.data.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uvs[o.data.loops[li].vertex_index]
        return o

    # the roll: a lofted tube whose centre line dips at the front
    ny = neck.y + .005
    ring_n, tube_n = 72, 20
    rows = []
    for j in range(tube_n + 1):
        phi = j / tube_n * math.tau
        pts = []
        for i in range(ring_n + 1):
            th = i / ring_n * math.tau
            front_ness = max(0, -math.sin(th)) ** 2
            R = .082 + .012 * front_ness
            r = .028 + .008 * front_ness + .004 * math.sin(th * 7 + phi * 3)
            c = Vector((neck.x + math.cos(th) * R, ny + math.sin(th) * R * .95, neck.z + .012 - .055 * front_ness))
            out = Vector((math.cos(th), math.sin(th), 0))
            pts.append(c + out * math.cos(phi) * r + Vector((0, 0, math.sin(phi) * r * 1.25)))
        rows.append((pts, j / tube_n * .208))
    strip('scarf_roll', rows, ring=.572)
    # the hanging end
    rows = []
    z_top, length = neck.z - .05, .27
    for j in range(24):
        t = j / 23
        z = z_top - t * length
        half = .035 + .022 * t
        xc = neck.x + .035 + .018 * t
        pts = []
        for i in range(10):
            s = i / 9 * 2 - 1
            x = xc + s * half
            y = front(x, z)
            y = (y if y is not None else ny - .1) - .022 - .006 * math.sin(s * 5 + t * 6)
            pts.append(Vector((x, y, z)))
        rows.append((pts, t * length))
    ys = [min(p.y for p in r[0]) for r in rows]
    for j, (pts, v) in enumerate(rows):   # cloth hangs: never tucks back under what is above it
        lim = min(ys[: j + 1]) + .03
        for p in pts:
            p.y = min(p.y, lim)
    strip('scarf_end', rows)

    # rucksack straps over the shoulders, laid on the jacket
    leather = mat('strap', srgb(0x4a2f1d), srgb(0x66442b), 40, .6, .5, 200)
    metal = mat('buckle', srgb(0x6e6a62), None, rough=.35)
    for side in (-1, 1):
        verts, faces = [], []
        for j in range(30):
            t = j / 29
            z = neck.z - .055 - t * .38
            xc = neck.x + side * (.125 - .012 * math.sin(t * math.pi))
            for i in range(5):
                x = xc + (i / 4 - .5) * .036
                y = front(x, z)
                verts.append(Vector((x, (y if y is not None else neck.y) - .007, z)))
        for j in range(29):
            for i in range(4):
                a = j * 5 + i
                faces.append((a, a + 5, a + 6, a + 1))
        o = mesh_obj(f'strap{side}', verts, faces, leather, True)
        md = o.modifiers.new('t', 'SOLIDIFY')
        md.thickness, md.offset = .006, 0
        mid = verts[17 * 5 + 2]
        bpy.ops.mesh.primitive_cube_add(size=1, location=mid + Vector((0, -.006, 0)))
        b = bpy.context.object
        b.scale = (.045, .012, .022)
        b.data.materials.append(metal)

    sample = mat('sample', srgb(0x23211f), srgb(0x4a4642), 40, .6, 1, 160)
    wood = mat('wood', srgb(0x6a4426), srgb(0x8c5f37), 60, .6)
    steel = mat('steel', srgb(0x1d2024), srgb(0x383d44), 80, .35)
    steel.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .9

    def box(name, at_, size, m, bevel=.004):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        o = bpy.data.objects.new(name, me)
        o.location = at_
        sc.collection.objects.link(o)
        md = o.modifiers.new('b', 'BEVEL')
        md.width, md.segments = bevel, 3
        return o

    camera(hc.x + 32 * U, hc.z + 5 * U, 320 * U)
    for hand in ('none', 'rock', 'hammer'):
        curl(.12 if hand == 'none' else .75 if hand == 'rock' else 1.15)
        w = arm.matrix_world @ pb['hand_l'].head
        tip = arm.matrix_world @ pb['middle_01_l'].head
        palm = w.lerp(tip, .7) + Vector((0, -.025, 0))
        props = []
        if hand == 'rock':
            props.append(rock('held', palm + Vector((.0, -.02, .012)), .078, sample, 21, (1.1, .85, .9), 5, .42))
        if hand == 'hammer':
            axis = Vector((.28, 0, 1)).normalized()
            rot = Vector((0, 0, 1)).rotation_difference(axis).to_euler()
            for nm, off, size, m in (('handle', .06, (.026, .022, .30), wood), ('head', .215, (.14, .04, .045), steel), ('pick', .215, (.05, .026, .03), steel)):
                o = box(nm, palm + axis * off, size, m, .008)
                o.rotation_euler = rot
                if nm == 'pick':
                    o.location += Vector((.085, 0, -.03))
                props.append(o)
        for scarf in ('plain', 'stripes', 'dots'):
            paint(scarf)
            render(f'nour-{scarf}-{hand}')
        for o in props:
            bpy.data.objects.remove(o, do_unlink=True)


if WHAT in ('all', 'bg'):
    backgrounds()
if WHAT in ('all', 'cairn'):
    cairn()
if WHAT in ('all', 'nour'):
    nour()
