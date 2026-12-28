"""Tower Tantrum model library for Blender.

Every model is built three ways from the same recipe:
  low  - blocky, like the original game, with a little more detail
  med  - smooth low-poly: chamfered edges, round parts, soft shadows
  high - detailed: rounded bevels, smooth shading, extra pieces, deeper shadows

Coordinates are written the way the game uses them (x right, y up, z forward);
the helpers turn them into Blender's z-up space. Each piece gets a colour slot
(wall, roof, tunic, skin...) so the game can recolour it per map and per team.
"""
import bpy, bmesh, math, random, json, base64, struct
from mathutils import Vector, Matrix

STYLE = 'low'
SUBDIV = None
MODEL = None
OBJS = []
SEED = 1


def start(style):
    global STYLE, OBJS
    STYLE = style
    OBJS = []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(SEED)


def lo():
    return STYLE == 'low'


def med():
    return STYLE == 'med'


def hi():
    return STYLE == 'high'


def pick(l, m, h):
    return {'low': l, 'med': m, 'high': h}[STYLE]


def model(name):
    global MODEL
    MODEL = name


def _g2b(x, y, z):
    return Vector((x, -z, y))


def _xf(x, y, z, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1):
    # game space rotation order matches three.js Euler XYZ on (rx, ry, rz)
    T = Matrix.Translation(_g2b(x, y, z))
    # convert game axes rotations to blender axes: game x -> b x, game y -> b z, game z -> b -y
    R = (Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(-rz, 4, 'Y'))
    S = Matrix.Diagonal((sx, sz, sy, 1))
    return T @ R @ S


def _uv_reset(bm):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        if n.length < 1e-6:
            continue
        a = (f.loops[1].vert.co - f.loops[0].vert.co)
        if a.length < 1e-9:
            a = Vector((1, 0, 0))
        a.normalize()
        b = n.cross(a).normalized()
        pts = [(l.vert.co.dot(a), l.vert.co.dot(b)) for l in f.loops]
        x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts)
        y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts)
        w = max(x1 - x0, 1e-6); h = max(y1 - y0, 1e-6)
        for l, p in zip(f.loops, pts):
            l[uv].uv = ((p[0] - x0) / w, (p[1] - y0) / h)


def _finish(bm, part, slot, tile, roof, bevel, smooth, jitter=0.0):
    _uv_reset(bm)
    if jitter:
        for v in bm.verts:
            v.co += Vector((random.uniform(-jitter, jitter), random.uniform(-jitter, jitter), random.uniform(-jitter, jitter)))
    if bevel and bevel[0] > 0:
        bm.normal_update()
        sharp = [e for e in bm.edges if not e.is_manifold or (len(e.link_faces) == 2 and e.calc_face_angle(0) > .5)]
        if sharp:
            bmesh.ops.bevel(bm, geom=sharp, offset=bevel[0], segments=bevel[1], affect='EDGES', profile=0.5, clamp_overlap=True)
    if not lo():
        L = SUBDIV or pick(1, .85, .65)
        for _ in range(6):
            long_ = [e for e in bm.edges if e.calc_length() > L]
            if not long_:
                break
            bmesh.ops.subdivide_edges(bm, edges=long_, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
        try:
            me.set_sharp_from_angle(angle=math.radians(smooth))
        except Exception:
            pass
    else:
        me.shade_flat()
    ob = bpy.data.objects.new(f'{MODEL}:{part}', me)
    bpy.context.scene.collection.objects.link(ob)
    ob['model'] = MODEL; ob['part'] = part; ob['slot'] = slot; ob['tile'] = int(tile); ob['roof'] = bool(roof)
    OBJS.append(ob)
    return ob


def _bev(dims, scale=1.0):
    m = min(dims)
    if lo():
        return None
    if med():
        return (min(.035, m * .1) * scale, 1)
    return (min(.05, m * .12) * scale, 1 if m < .2 else 2)


def box(part, slot, w, h, d, x=0, y=0, z=0, rx=0, ry=0, rz=0, tile=0, roof=False, bevel=1.0, jitter=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=_xf(x, y, z, rx, ry, rz, w, h, d), verts=bm.verts)
    return _finish(bm, part, slot, tile, roof, _bev((w, h, d), bevel) if bevel else None, 35 if hi() else 0, jitter)


def cyl(part, slot, r, h, x=0, y=0, z=0, r2=None, seg=None, rx=0, ry=0, rz=0, tile=0, roof=False, bevel=1.0, caps=True, jitter=0.0):
    """Upright cylinder (or cone when r2 is given) centred at (x,y,z)."""
    if r2 is None:
        r2 = r
    n = seg or pick(4 if r2 == r else 4, 8, 16)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=n, radius1=max(r, 1e-4), radius2=max(r2, 1e-4), depth=h)
    rot = math.pi / 4 if n == 4 else 0
    bmesh.ops.transform(bm, matrix=_xf(x, y, z, rx, ry + rot, rz), verts=bm.verts)
    b = None
    if bevel and not lo():
        b = (min(.03, max(r, r2) * .1, h * .1) * bevel, 1)
    return _finish(bm, part, slot, tile, roof, b, 40 if (not lo()) else 0, jitter)


def cone(part, slot, r, h, x=0, y=0, z=0, seg=None, tile=0, roof=False, rx=0, ry=0, rz=0):
    return cyl(part, slot, r, h, x, y, z, r2=0.0005, seg=seg or pick(4, 8, 20), tile=tile, roof=roof, bevel=0, rx=rx, ry=ry, rz=rz)


def ball(part, slot, r, x=0, y=0, z=0, sx=1, sy=1, sz=1, tile=0, roof=False, jitter=0.0, seg=None):
    bm = bmesh.new()
    if lo():
        bmesh.ops.create_cube(bm, size=2.0)
    elif med():
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    else:
        u = seg or 18
        bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=max(8, u // 2 + 1), radius=1.0)
    bmesh.ops.transform(bm, matrix=_xf(x, y, z, 0, 0, 0, r * sx, r * sy, r * sz), verts=bm.verts)
    return _finish(bm, part, slot, tile, roof, None, 60 if not lo() else 0, jitter)


def rbox(part, slot, w, h, d, x=0, y=0, z=0, rx=0, ry=0, rz=0, tile=0, roof=False, round_=.5, jitter=0.0):
    """A softer box: plain in low, rounded more strongly in med and high (good for heads, rocks, bodies)."""
    if lo():
        return box(part, slot, w, h, d, x, y, z, rx, ry, rz, tile, roof, bevel=0, jitter=jitter)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=_xf(x, y, z, rx, ry, rz, w, h, d), verts=bm.verts)
    m = min(w, h, d)
    b = (m * round_ * (.35 if med() else .45), 1 if med() else 4)
    return _finish(bm, part, slot, tile, roof, b, 50, jitter)


def mesh_from(part, slot, verts, faces, tile=0, roof=False, smooth=None):
    bm = bmesh.new()
    vs = [bm.verts.new(_g2b(*v)) for v in verts]
    for f in faces:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, part, slot, tile, roof, None, smooth if smooth is not None else (40 if hi() else 0))


# ---------------------------------------------------------------- baking & export
LOCAL_AO = False


def bake_ao(samples=None, dist=None):
    if not lo() and OBJS:
        return _bake_local(samples, dist)
    if lo() or not OBJS:
        for ob in OBJS:
            _white(ob)
        return
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples or pick(1, 24, 48)
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist or pick(.5, .6, .8)
    for ob in OBJS:
        me = ob.data
        if 'ao' not in me.color_attributes:
            me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color = me.color_attributes['ao']
        ob.select_set(True)
    bpy.context.view_layer.objects.active = OBJS[0]
    sc.render.bake.target = 'VERTEX_COLORS'
    with bpy.context.temp_override(selected_objects=OBJS, active_object=OBJS[0], object=OBJS[0]):
        bpy.ops.object.bake(type='AO')
    for ob in OBJS:
        ob.select_set(False)


LOCAL_MODELS = set()
GROUND = True


def _bake_local(samples=None, dist=None):
    """Shadows from each piece's own shape only, so parts tucked inside each other don't turn black."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = samples or pick(1, 24, 48)
    mat = bpy.data.materials.get('aoloc')
    if not mat:
        mat = bpy.data.materials.new('aoloc'); mat.use_nodes = True
        nt = mat.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.only_local = True; ao.samples = 16
        ao.inputs['Distance'].default_value = dist or pick(.3, .25, .3)
        em = nt.nodes.new('ShaderNodeEmission'); out = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(ao.outputs['AO'], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs[0])
    for ob in OBJS:
        me = ob.data
        if 'ao' not in me.color_attributes:
            me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color = me.color_attributes['ao']
        me.materials.clear(); me.materials.append(mat)
        ob.select_set(True)
    bpy.context.view_layer.objects.active = OBJS[0]
    sc.render.bake.target = 'VERTEX_COLORS'
    with bpy.context.temp_override(selected_objects=OBJS, active_object=OBJS[0], object=OBJS[0]):
        bpy.ops.object.bake(type='EMIT')
    for ob in OBJS:
        ob.select_set(False); ob.data.materials.clear()


def _white(ob):
    me = ob.data
    if 'ao' not in me.color_attributes:
        a = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
        for d in a.data:
            d.color = (1, 1, 1, 1)


def collect(lift=0.0):
    """Turn the scene into {part: [ {slot,tile,roof, arrays...} ]} grouped by slot."""
    groups = {}
    for ob in OBJS:
        me = ob.data
        me.calc_loop_triangles()
        try:
            cn = me.corner_normals
            cnv = [c.vector.copy() for c in cn]
        except Exception:
            me.calc_normals_split()
            cnv = [l.normal.copy() for l in me.loops]
        uvl = me.uv_layers.active.data if me.uv_layers.active else None
        ao = me.color_attributes.get('ao')
        key = (ob['part'], ob['slot'], ob['tile'], ob['roof'])
        g = groups.setdefault(key, {'v': {}, 'pos': [], 'nrm': [], 'uv': [], 'ao': [], 'idx': []})
        flat = not any(p.use_smooth for p in me.polygons)
        for t in me.loop_triangles:
            fn = t.normal
            tri = []
            for li, vi in zip(t.loops, t.vertices):
                co = me.vertices[vi].co
                n = fn if flat else cnv[li]
                u = uvl[li].uv if uvl else (0, 0)
                a = ao.data[li].color[0] if ao else 1.0
                gx, gy, gz = co.x, co.z + lift, -co.y
                if GROUND and not lo():
                    a *= .72 + .28 * min(1.0, max(0.0, gy) / .7)
                nx, ny, nz = n.x, n.z, -n.y
                k = (round(gx, 4), round(gy, 4), round(gz, 4), round(nx, 2), round(ny, 2), round(nz, 2), round(u[0], 3), round(u[1], 3), round(a, 2))
                idx = g['v'].get(k)
                if idx is None:
                    idx = len(g['pos']) // 3
                    g['v'][k] = idx
                    g['pos'] += [gx, gy, gz]; g['nrm'] += [nx, ny, nz]; g['uv'] += [min(1, max(0, u[0])), min(1, max(0, u[1]))]; g['ao'] += [max(0, min(1, a))]
                tri.append(idx)
            g['idx'] += tri
    out = {}
    for (part, slot, tile, roof), g in groups.items():
        out.setdefault(part, []).append(_pack(slot, tile, roof, g))
    return out


def _pack(slot, tile, roof, g):
    pos = g['pos']
    n = len(pos) // 3
    mn = [min(pos[i::3]) for i in range(3)]
    mx = [max(pos[i::3]) for i in range(3)]
    sc = [max((mx[i] - mn[i]) / 65535, 1e-7) for i in range(3)]
    P = struct.pack(f'<{n*3}H', *[int(round((pos[k] - mn[k % 3]) / sc[k % 3])) for k in range(n * 3)])
    N = struct.pack(f'<{n*3}b', *[int(round(max(-1, min(1, v)) * 127)) for v in g['nrm']])
    U = struct.pack(f'<{n*2}B', *[int(round(v * 255)) for v in g['uv']])
    A = struct.pack(f'<{n}B', *[int(round(v * 255)) for v in g['ao']])
    big = n > 65535
    I = struct.pack(f'<{len(g["idx"])}{"I" if big else "H"}', *g['idx'])
    e = lambda b: base64.b64encode(b).decode()
    return {'s': slot, 't': tile, 'r': 1 if roof else 0, 'n': n, 'mn': [round(v, 5) for v in mn], 'sc': [float(f'{v:.4g}') for v in sc],
            'p': e(P), 'q': e(N), 'u': e(U), 'a': e(A), 'i': e(I), 'I': 1 if big else 0}


def tri_count(data):
    return sum(len(base64.b64decode(g['i'])) // (4 if g['I'] else 2) // 3 for mdl in data.values() for parts in mdl.values() for g in parts)


# ---------------------------------------------------------------- previews
PREV = {'wall': (.85, .83, .78), 'trim': (.95, .93, .88), 'roof': (.24, .43, .85), 'dark': (.1, .1, .13), 'gold': (1, .8, .25), 'wood': (.55, .38, .22),
        'metal': (.6, .62, .66), 'flag': (.24, .43, .85), 'door': (.5, .33, .2), 'tunic': (.24, .43, .85), 'skin': (.91, .7, .54), 'pants': (.29, .23, .18),
        'boot': (.16, .13, .1), 'belt': (.42, .29, .17), 'eye': (.1, .1, .1), 'white': (.96, .95, .92), 'brow': (.23, .16, .1), 'mouth': (.48, .23, .16),
        'leaf': (.35, .62, .25), 'leaf2': (.28, .52, .2), 'bark': (.42, .28, .16), 'rock': (.62, .6, .57), 'steel': (.72, .76, .79), 'crown': (1, .8, .25),
        'hood': (.31, .42, .23), 'hair': (.35, .23, .13), 'cape': (.45, .1, .6), 'blade': (.89, .91, .93), 'lea': (.42, .29, .17), 'orb': (.6, .9, 1),
        'glow': (.75, .4, 1), 'void': (.08, .05, .14), 'skull': (.9, .88, .81), 'shield': (.24, .43, .85), 'stone': (.6, .58, .55), 'moss': (.3, .5, .2),
        'fire': (1, .5, .1), 'ice': (.75, .9, 1), 'coil': (.75, .5, .25), 'robe': (.2, .15, .3), 'string': (.95, .95, .95)}


HIDE_PREVIEW = {'roof_dome', 'roof_flat', 'gold3', 'skull'}


def preview(path, cam_dist=8, cam_h=4, target=(0, 1.5, 0), res=(640, 480), yaw=35):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs[0].default_value = (.75, .85, .95, 1); bg.inputs[1].default_value = .9
    for ob in OBJS:
        if ob['part'] in HIDE_PREVIEW:
            ob.hide_render = True
        key = ob['slot']
        mat = bpy.data.materials.get('pv_' + key)
        if not mat:
            mat = bpy.data.materials.new('pv_' + key); mat.use_nodes = True
            nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF')
            col = PREV.get(key, (.8, .8, .8))
            ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'ao'
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
            mix.inputs[6].default_value = (*col, 1)
            nt.links.new(ca.outputs[0], mix.inputs[7]); nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
            bsdf.inputs['Roughness'].default_value = .8
        ob.data.materials.clear(); ob.data.materials.append(mat)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(so)
    cd = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cd); sc.collection.objects.link(co); sc.camera = co
    a = math.radians(yaw)
    tx, ty, tz = target
    co.location = _g2b(tx + math.sin(a) * cam_dist, ty + cam_h, tz - math.cos(a) * cam_dist)
    d = _g2b(tx, ty, tz) - co.location
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    cd.lens = 40
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
