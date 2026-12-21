import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from blib import *
OUT = '/home/claude/blender/out/'

def solid_mat(name, col, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in col], 1); b.inputs['Roughness'].default_value = rough; return m

def put_mat(o, m): o.data.materials.clear(); o.data.materials.append(m)

def gray_mat(name, noise=6):
    S = Shader(name); return S.out(S.mix(S.rgb((0.86, 0.86, 0.86)), S.rgb((1, 1, 1)), S.noise(noise, 2)))

def group(name, parts):
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    for p in parts: p.parent = root
    return root

ROOTS = []
def park(r): r.location.x = 100 + len(ROOTS) * 4; ROOTS.append(r)

# ---------- buissons : un « nuage » de 3 boules lisses ----------
def bush(name, seed, berries=None):
    rnd = random.Random(seed)
    o = fuse([sphere((0, 0, 0.34), 0.36), sphere((-0.3, 0.05, 0.24), 0.27), sphere((0.3, -0.04, 0.25), 0.28)] + [sphere((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.12, 0.12), rnd.uniform(0.3, 0.5)), 0.16, sub=2) for _ in range(3)], voxel=0.018, smooth=14, name='leaves', target=2200)
    sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, 0.02), plane_no=(0, 0, 1), clear_inner=True); bpy.ops.object.mode_set(mode='OBJECT')
    uv(o); bake(o, gray_mat('bushm', 8), 256, ao=0.7, ao_dist=0.18)
    parts = [o]
    if berries:
        for k, (p, n) in enumerate(surface_points(o, 9, seed, -0.1, 0.9, (0, 0, 0.3))):
            e = bpy.data.objects.new(f'bp{k}', None); e.location = p + n * 0.02; e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n); bpy.context.scene.collection.objects.link(e); parts.append(e)
    return group(name, parts)

# ---------- fruits et baies ----------
def stem_leaf(top, leaf_dir=(1, 0, 0.3), size=1.0):
    st = cyl(top, (top[0] + 0.01, top[1], top[2] + 0.07 * size), 0.012 * size, 0.009 * size, 8); put_mat(st, solid_mat('stem', (0.42, 0.28, 0.16), 0.9))
    lf = leaf((top[0] + 0.005, top[1], top[2] + 0.045 * size), leaf_dir, 0.09 * size)
    return [st, lf]

def leaf(base, direction, length, col=(0.36, 0.66, 0.28), width=0.42, cup=0.06):
    """feuille plate : base arrondie, bout pointu, très légèrement creusée, nervure centrale plus claire"""
    bm = bmesh.new(); N, M = 18, 9; rows = []
    for i in range(N + 1):
        t = i / N; w = width * 0.5 * (math.sin(math.pi * t ** 0.85) ** 1.1) + 0.003
        row = [bm.verts.new((t, (j / (M - 1) * 2 - 1) * w, cup * ((j / (M - 1) * 2 - 1) ** 2) * w * 3 - 0.04 * t * t)) for j in range(M)]
        rows.append(row)
    for i in range(N):
        for j in range(M - 1): bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
    me = bpy.data.meshes.new('leaf'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('leaf', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.018
    d = Vector(direction).normalized(); o.scale = (length, length, length); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(d); o.location = base
    apply_all(o); sel([o]); bpy.ops.object.shade_smooth()
    S = Shader('leafm'); y = S.math('ABSOLUTE', S.comp(S.P, 1)); x = S.comp(S.P, 0)
    c = S.mix(S.rgb(tuple(min(1, v * 1.25) for v in col)), S.rgb(col), S.ramp(y, 0.0, 0.006 * length / 0.1 + 0.002))
    c = S.mix(c, S.rgb(tuple(v * 0.8 for v in col)), S.ramp(y, 0.03 * length / 0.1, 0.05 * length / 0.1))
    put_mat(o, S.out(c)); uv(o); bake(o, o.data.materials[0], 128)
    return o

def fruit(name, kind):
    parts = []
    if kind == 'pomme':
        b = fuse([sphere((0, 0, 0.12), 0.13, (1.04, 1.04, 0.9), 4)], voxel=0.005, smooth=4, name='f', target=1400)
        bm = bmesh.new(); bm.from_mesh(b.data)
        for v in bm.verts:
            r = math.hypot(v.co.x, v.co.y)
            if r < 0.07: v.co.z += (-0.035 if v.co.z > 0.12 else 0.02) * (1 - r / 0.07) ** 2   # creux en haut et en bas
            if v.co.z < 0.08: f = 1 - 0.08 * (0.08 - v.co.z) / 0.08; v.co.x *= f; v.co.y *= f      # un peu plus étroite en bas
        bm.to_mesh(b.data); bm.free()
        S = Shader('pm'); z = S.comp(S.P, 2); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 80; S.L.new(S.P, vor.inputs['Vector'])
        c = S.mix(S.rgb((0.98, 0.78, 0.35)), S.rgb((0.86, 0.12, 0.16)), S.ramp(S.math('ADD', S.math('MULTIPLY', S.noise(3, 2), 0.6), z), 0.28, 0.42))
        c = S.mix(c, S.rgb((1.0, 0.86, 0.6)), S.math('MULTIPLY', S.ramp(vor.outputs['Distance'], 0.06, 0.02), 0.5))   # petites mouchetures
        uv(b); bake(b, S.out(c), 256, ao=0.3, ao_dist=0.03); parts = [b] + stem_leaf((0, 0, 0.185))
    elif kind == 'peche':
        b = fuse([sphere((0.014, 0, 0.13), 0.132, sub=4), sphere((-0.014, 0, 0.13), 0.132, sub=4), sphere((0, 0, 0.2), 0.08, sub=3)], voxel=0.005, smooth=6, name='f', target=1400)
        bm = bmesh.new(); bm.from_mesh(b.data)
        for v in bm.verts:   # sillon
            if abs(v.co.x) < 0.02 and v.co.y < 0: v.co.y += 0.012 * (1 - abs(v.co.x) / 0.02)
        bm.to_mesh(b.data); bm.free()
        S = Shader('pe'); x = S.comp(S.P, 0); c = S.mix(S.rgb((1.0, 0.82, 0.58)), S.rgb((0.98, 0.45, 0.45)), S.ramp(S.math('ADD', x, S.math('MULTIPLY', S.noise(4), 0.12)), -0.06, 0.12))
        uv(b); bake(b, S.out(c), 256, ao=0.4, ao_dist=0.03); parts = [b] + stem_leaf((0, 0, 0.26))
    elif kind == 'orange':
        b = sphere((0, 0, 0.13), 0.13, sub=5); bpy.ops.object.shade_smooth(); S = Shader('or'); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 120; S.L.new(S.P, vor.inputs['Vector'])
        c = S.mix(S.rgb((0.95, 0.5, 0.08)), S.rgb((1.0, 0.66, 0.22)), S.ramp(vor.outputs['Distance'], 0.0, 0.4)); uv(b); bake(b, S.out(c), 256, ao=0.3, ao_dist=0.03); parts = [b] + stem_leaf((0, 0, 0.255))
    elif kind == 'poire':
        b = fuse([sphere((0, 0, 0.1), 0.12, sub=4), sphere((0, 0, 0.2), 0.075, sub=3)], voxel=0.006, smooth=8, name='f', target=1200)
        S = Shader('po'); c = S.mix(S.rgb((0.82, 0.84, 0.32)), S.rgb((0.95, 0.74, 0.28)), S.noise(5)); uv(b); bake(b, S.out(c), 128); parts = [b] + stem_leaf((0, 0, 0.27))
    elif kind == 'cerise':
        balls = [sphere((-0.065, 0, 0.075), 0.075, sub=4), sphere((0.065, 0, 0.07), 0.075, sub=4)]
        for bb in balls:
            bm = bmesh.new(); bm.from_mesh(bb.data)
            for v in bm.verts:
                if abs(v.co.x) < 0.015 and v.co.z > 0.03: v.co.z -= 0.012 * (1 - abs(v.co.x) / 0.015)   # petit creux de la queue
            bm.to_mesh(bb.data); bm.free(); sel([bb]); bpy.ops.object.shade_smooth(); put_mat(bb, solid_mat('ce', (0.78, 0.06, 0.15), 0.25))
        top = (0, 0, 0.27)
        st = [cyl((-0.065, 0, 0.14), top, 0.008, 0.007, 8), cyl((0.065, 0, 0.135), top, 0.008, 0.007, 8)]
        for s_ in st: put_mat(s_, solid_mat('stem', (0.36, 0.5, 0.2), 0.8))
        knot = sphere(top, 0.013, sub=2); put_mat(knot, solid_mat('stem', (0.36, 0.5, 0.2), 0.8))
        parts = balls + st + [knot, leaf(top, (1, 0.2, 0.45), 0.13)]
    elif kind == 'coco':
        b = sphere((0, 0, 0.14), 0.14, (1, 1, 1.1), 3); bpy.ops.object.shade_smooth(); S = Shader('co'); c = S.mix(S.rgb((0.42, 0.26, 0.15)), S.rgb((0.55, 0.36, 0.2)), S.noise(20, 3)); uv(b); bake(b, S.out(c), 128); parts = [b]
    elif kind == 'fraise':
        # forme de cœur arrondi : large en haut, pointe en bas ; graines en creux dorés ; collerette de sépales
        b = sphere((0, 0, 0.07), 0.07, (1, 1, 1.0), 5)
        bm = bmesh.new(); bm.from_mesh(b.data)
        for v in bm.verts:
            t = (v.co.z) / 0.14; f = 0.42 + 0.68 * math.sin(math.pi * min(1, max(0, t * 0.62 + 0.18))); v.co.x *= f; v.co.y *= f
            if t > 0.85: v.co.z -= (t - 0.85) * 0.05
        bm.to_mesh(b.data); bm.free(); sel([b]); bpy.ops.object.shade_smooth()
        S = Shader('fr'); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 55; S.L.new(S.P, vor.inputs['Vector']); seeds = S.ramp(vor.outputs['Distance'], 0.09, 0.05)
        c = S.mix(S.rgb((0.9, 0.1, 0.15)), S.rgb((0.98, 0.82, 0.4)), seeds); c = S.mix(c, S.rgb((0.98, 0.9, 0.8)), S.ramp(S.comp(S.P, 2), 0.12, 0.14)); uv(b); bake(b, S.out(c), 256, ao=0.3, ao_dist=0.02)
        cap = [leaf((0, 0, 0.125), (math.cos(k / 6 * 6.283), math.sin(k / 6 * 6.283), 0.05), 0.055, (0.3, 0.6, 0.24), 0.5, 0.02) for k in range(6)]
        st = cyl((0, 0, 0.12), (0.005, 0, 0.16), 0.008, 0.006, 8); put_mat(st, solid_mat('stem', (0.32, 0.55, 0.22), 0.8))
        parts = [b, st] + cap
    elif kind == 'framboise':
        dr = []
        for k in range(44):
            t = k / 44; z = 0.015 + t * 0.1; an = k * 2.39996; r = 0.055 * math.sin(math.pi * (0.25 + 0.6 * t)) + 0.004; dr.append(sphere((math.cos(an) * r, math.sin(an) * r, z), 0.019, sub=3))
        b = fuse(dr, voxel=0.003, smooth=1, name='f', target=2600)
        S = Shader('fb'); c = S.mix(S.rgb((0.84, 0.16, 0.34)), S.rgb((0.95, 0.4, 0.52)), S.noise(40, 1)); uv(b); bake(b, S.out(c), 256, ao=0.8, ao_dist=0.012); parts = [b]
    return group(name, parts)

def pine_cone(name):
    """pomme de pin : forme d'œuf allongé, écailles épaisses en spirale qui se recouvrent, pointe vers le bas"""
    sc = [sphere((0, 0, 0.13), 1, (0.045, 0.045, 0.11), 3)]
    rows = 9
    for i in range(rows):
        t = (i + 0.5) / rows; z = 0.03 + t * 0.21; R = 0.085 * math.sin(math.pi * (0.1 + 0.85 * t)) ** 0.8 + 0.012; n = max(5, int(12 * math.sin(math.pi * (0.15 + 0.8 * t))))
        for k in range(n):
            a = k / n * 2 * math.pi + i * 0.35
            c = sphere((math.cos(a) * R, math.sin(a) * R, z), 1, (0.034, 0.03, 0.014), 3); c.rotation_euler = (0, -0.6, a); sc.append(c)
    o = fuse(sc, voxel=0.0035, smooth=2, name='cone', target=3400)
    S = Shader('pc'); z = S.comp(S.P, 2); c = S.mix(S.rgb((0.36, 0.22, 0.12)), S.rgb((0.7, 0.48, 0.28)), S.noise(25, 2))
    uv(o); bake(o, S.out(c), 256, ao=0.9, ao_dist=0.025); o.rotation_euler = (math.pi, 0, 0)   # pointe en bas, posée au sol
    return group(name, [o])

# ---------- rochers ----------
def rock(name, seed, kind='boulder'):
    rnd = random.Random(seed); sx, sy, sz = 0.42 + rnd.random() * 0.12, 0.34 + rnd.random() * 0.1, (0.26 if kind == 'shore' else 0.3 + rnd.random() * 0.1)
    parts = [sphere((0, 0, sz * 0.55), 1, (sx, sy, sz), 4), sphere((rnd.uniform(-0.15, 0.15), rnd.uniform(-0.1, 0.1), sz * 0.5), 1, (sx * 0.7, sy * 0.8, sz * 0.85), 3)]
    o = fuse(parts, voxel=0.012, smooth=4, name='rock')
    bm = bmesh.new(); bm.from_mesh(o.data)   # quelques méplats doux (galet taillé)
    for k in range(5):
        a = rnd.random() * 6.28; e = 0.2 + rnd.random() * 0.9; nrm = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); off = 0.22 + rnd.random() * 0.06
        for v in bm.verts:
            d = (v.co - Vector((0, 0, sz * 0.5))).dot(nrm) - off
            if d > 0: v.co -= nrm * d * 0.85
    bm.to_mesh(o.data); bm.free()
    m = o.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); m.iterations = 6; m.use_only_smooth = True; apply_all(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 900 / max(1, len(o.data.polygons))); apply_all(o); bpy.ops.object.shade_smooth()
    sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, 0.0), plane_no=(0, 0, 1), clear_inner=True); bpy.ops.object.mode_set(mode='OBJECT')
    S = Shader('rk')
    if kind == 'shore': c = S.mix(S.rgb((0.9, 0.82, 0.62)), S.rgb((0.82, 0.72, 0.52)), S.noise(8, 3))
    elif kind == 'dark': c = S.mix(S.rgb((0.36, 0.36, 0.4)), S.rgb((0.46, 0.46, 0.5)), S.noise(7, 3))
    else:
        base = S.mix(S.rgb((0.86, 0.85, 0.82)), S.rgb((0.74, 0.73, 0.7)), S.noise(6, 3)); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 30; S.L.new(S.P, vor.inputs['Vector'])
        c = S.mix(base, S.rgb((0.66, 0.64, 0.6)), S.math('MULTIPLY', S.ramp(vor.outputs['Distance'], 0.05, 0.0), 0.6))
    uv(o); bake(o, S.out(c), 256, ao=0.6, ao_dist=0.12)
    return group(name, [o])

def pebbles(name, seed):
    rnd = random.Random(seed); cols = [(0.62, 0.63, 0.66), (0.86, 0.72, 0.56), (0.86, 0.52, 0.36), (0.8, 0.78, 0.74), (0.7, 0.5, 0.38), (0.92, 0.86, 0.74)]; ps = []; placed = []
    for k in range(40):
        if len(placed) >= 7: break
        r = 0.055 + rnd.random() * 0.045; a = rnd.random() * 6.28; d = rnd.random() * 0.3; x, y = math.cos(a) * d, math.sin(a) * d
        if any(math.hypot(x - px, y - py) < (r + pr) * 1.12 for px, py, pr in placed): continue   # ils se touchent sans se rentrer dedans
        placed.append((x, y, r)); s_ = sphere((x, y, r * 0.42), r, (1.2, 1, 0.5), 4); s_.rotation_euler = (0, 0, rnd.random() * 3); bpy.ops.object.shade_smooth(); put_mat(s_, solid_mat('pb%d' % k, cols[len(placed) % 6], 0.7)); ps.append(s_)
    return group(name, ps)

# ---------- plage ----------
def starfish(name):
    arms = [sphere((0, 0, 0.03), 0.055, (1, 1, 0.55), 3)]
    for k in range(5):
        a = k / 5 * 2 * math.pi + math.pi / 2; arms.append(cyl((0, 0, 0.03), (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.02), 0.045, 0.016, 12))
    o = fuse(arms, voxel=0.006, smooth=10, name='star', target=1500)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts: v.co.z = max(v.co.z, 0) * 0.8   # aplatie dessous
    bm.to_mesh(o.data); bm.free()
    S = Shader('sf'); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 45; S.L.new(S.P, vor.inputs['Vector']); dots = S.ramp(vor.outputs['Distance'], 0.1, 0.05)
    c = S.mix(S.rgb((0.95, 0.5, 0.33)), S.rgb((1.0, 0.82, 0.65)), dots); uv(o); bake(o, S.out(c), 256, ao=0.4, ao_dist=0.03)
    return group(name, [o])

def conch(name):
    sp = []
    for k in range(60):   # spirale qui s'élargit
        t = k / 60; a = t * 4.5 * math.pi; r = 0.02 + 0.09 * t; sp.append(sphere((-0.18 + t * 0.2 + math.cos(a) * 0.0, math.sin(a) * r * 0.6, 0.06 + math.cos(a) * r * 0.6), 0.015 + 0.075 * t ** 1.3, sub=2))
    o = fuse(sp, voxel=0.006, smooth=6, name='conch')
    hole = sphere((0.06, 0.04, 0.07), 1, (0.07, 0.05, 0.045), 3); b = o.modifiers.new('b', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = hole; apply_all(o); bpy.data.objects.remove(hole)   # vraie ouverture
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 2500 / len(o.data.polygons)); apply_all(o); bpy.ops.object.shade_smooth()
    S = Shader('cq'); x = S.comp(S.P, 0); stripes = S.ramp(S.math('SINE', S.math('MULTIPLY', x, 90.0)), 0.3, 0.9)
    c = S.mix(S.rgb((0.96, 0.88, 0.76)), S.rgb((0.86, 0.6, 0.42)), S.math('MULTIPLY', stripes, 0.6)); inside = S.ellipse((0.06, 0.04, 0.07), (0.1, 0.08, 0.075), 0.3); c = S.mix(c, S.rgb((1.0, 0.7, 0.72)), inside)
    uv(o); bake(o, S.out(c), 256, ao=0.7, ao_dist=0.04); return group(name, [o])

def scallop(name, col):
    """coquille Saint-Jacques couchée : éventail bombé, côtes en relief, bord festonné, deux oreillettes à la charnière"""
    bm = bmesh.new(); N, M, n = 16, 72, 23.0; rows = []
    for i in range(N + 1):
        u = i / N; row = []
        for j in range(M + 1):
            a = -1.2 + 2.4 * j / M; rib = (0.5 + 0.5 * math.cos(a * n)) ** 1.5
            R = 0.15 * (1 + 0.035 * rib) * (1 - 0.12 * (a / 1.2) ** 2); r = R * max(u, 0.02)
            h = 0.05 * math.sin(math.pi * min(1.0, 0.12 + 0.88 * u)) ** 0.75 * math.cos(a * 0.95) ** 0.6 + 0.0065 * u * rib + 0.004
            row.append(bm.verts.new((math.sin(a) * r, math.cos(a) * r - 0.075, h)))
        rows.append(row)
    for i in range(N):
        for j in range(M): bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
    me = bpy.data.meshes.new('sh'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('shell', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.008; so.offset = -1; apply_all(o)
    ears = []
    ears.append(sphere((0, -0.064, 0.008), 0.03, (1.5, 0.75, 0.32), 3))   # oreillettes d'un seul tenant à la charnière
    o = fuse([o] + ears, voxel=0.0035, smooth=3, name='shell', target=2600); sel([o]); bpy.ops.object.shade_smooth()
    S = Shader('sc'); d = S.vmath('LENGTH', S.vmath('SUBTRACT', S.P, (0, -0.075, 0)))
    band = S.math('SINE', S.math('MULTIPLY', d, 95.0))
    c = S.mix(S.rgb(tuple(min(1, x + 0.2) for x in col)), S.rgb(col), S.ramp(d, 0.02, 0.15))
    c = S.mix(c, S.rgb(tuple(x * 0.86 for x in col)), S.ramp(band, 0.55, 0.95))
    uv(o); bake(o, S.out(c), 256, ao=0.55, ao_dist=0.015)
    return group(name, [o])

def branch(name):
    w = fuse([cyl((-0.34, 0, 0.04), (0.05, 0.02, 0.045), 0.04, 0.03, 10), cyl((0.05, 0.02, 0.045), (0.32, -0.12, 0.05), 0.03, 0.018, 10), cyl((0.03, 0.02, 0.045), (0.24, 0.18, 0.05), 0.025, 0.015, 10), cyl((-0.16, 0, 0.042), (-0.06, 0.2, 0.045), 0.022, 0.013, 10)], voxel=0.008, smooth=4, name='wood', target=900)
    S = Shader('br'); uv(w); bake(w, S.out(S.mix(S.rgb((0.42, 0.27, 0.16)), S.rgb((0.55, 0.37, 0.22)), S.noise(25, 2))), 128, ao=0.5, ao_dist=0.03)
    G1, G2 = (0.34, 0.64, 0.26), (0.42, 0.72, 0.3)
    spots = [((0.31, -0.115, 0.06), (1, -0.35, 0.25), 0.2, G1), ((0.27, -0.09, 0.06), (0.45, 0.8, 0.3), 0.17, G2), ((0.2, -0.06, 0.055), (0.1, -1, 0.3), 0.16, G2),
             ((0.235, 0.175, 0.06), (0.6, 0.85, 0.3), 0.19, G1), ((0.18, 0.13, 0.055), (-0.3, 1, 0.3), 0.15, G2), ((-0.06, 0.2, 0.055), (-0.15, 1, 0.3), 0.17, G1), ((-0.1, 0.16, 0.05), (-0.9, 0.5, 0.25), 0.14, G2)]
    ls = [leaf(b, d, L, c, 0.5, 0.08) for b, d, L, c in spots]
    return group(name, [w] + ls)

# ---------- fleurs (pétales teintés en jeu) ----------
def petal(base, direction, length, width=0.5, cup=0.12, notch=0.0, tilt=0.25):
    """pétale lisse en cuillère : base fine, bout arrondi (ou échancré), légèrement creusé et relevé"""
    bm = bmesh.new(); N, M = 16, 11; rows = []
    for i in range(N + 1):
        t = i / N; w = width * 0.5 * (math.sin(math.pi * 0.5 * min(1, t / 0.62)) ** 0.8) * (math.sqrt(max(0.0, 1 - ((t - 0.62) / 0.38) ** 2)) if t > 0.62 else 1) + 0.004
        row = []
        for j in range(M):
            v = j / (M - 1) * 2 - 1; x = t
            if notch and t > 0.85: x -= notch * (1 - abs(v)) ** 2 * (t - 0.85) / 0.15
            row.append(bm.verts.new((x, v * w, cup * v * v * w * 2 + tilt * t * t)))
        rows.append(row)
    for i in range(N):
        for j in range(M - 1): bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
    me = bpy.data.meshes.new('petal'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('petals', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.035; so.offset = 0
    d = Vector(direction).normalized(); o.scale = (length, length, length); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(d); o.location = base
    apply_all(o); sel([o]); bpy.ops.object.shade_smooth(); put_mat(o, solid_mat('petal', (1, 1, 1), 0.5)); return o

def flower_head(loc, kind, R):
    """corolle d'un seul morceau (pas de pétales qui se croisent) : disque polaire dont le rayon dessine les pétales"""
    bm = bmesh.new(); NA = 160
    if kind == 'tulipe':   # coupe à 3 grands pétales + 3 derrière (bord ondulé), fond fermé
        NT = 14; rows = []
        for i in range(NT + 1):
            t = i / NT; row = []
            for j in range(NA):
                th = j / NA * 6.2832; top = 1 + 0.22 * math.cos(3 * th) ** 2 * (1 if math.cos(3 * th) > 0 else 0.6)
                r = R * (0.12 + 0.88 * math.sin(math.pi * 0.5 * min(1, t * 1.25)) ** 0.9) * (1 - 0.18 * t * t)
                row.append(bm.verts.new((loc[0] + math.cos(th) * r, loc[1] + math.sin(th) * r, loc[2] + t * top * R * 1.5)))
            rows.append(row)
        for i in range(NT):
            for j in range(NA): bm.faces.new((rows[i][j], rows[i][(j + 1) % NA], rows[i + 1][(j + 1) % NA], rows[i + 1][j]))
        c0 = bm.verts.new(loc); [bm.faces.new((c0, rows[0][(j + 1) % NA], rows[0][j])) for j in range(NA)]
    else:
        n, NR = (8, 12) if kind == 'cosmos' else (13, 12); rows = []
        for i in range(1, NR + 1):
            u = i / NR; row = []
            for j in range(NA):
                th = j / NA * 6.2832; ph = ((th * n / 6.2832) % 1) - 0.5   # -0.5..0.5 dans chaque pétale
                if kind == 'cosmos': prof = 0.45 + 0.55 * math.cos(math.pi * ph) ** 0.5 - 0.14 * math.exp(-(ph / 0.09) ** 2)
                else: prof = 0.22 + 0.78 * max(0.0, math.cos(math.pi * ph * 1.12)) ** 0.42
                r = R * (0.14 + 0.86 * u * prof); z = R * (0.28 * u * u + 0.03 * math.sin(math.pi * u))
                row.append(bm.verts.new((loc[0] + math.cos(th) * r, loc[1] + math.sin(th) * r, loc[2] + z)))
            rows.append(row)
        for i in range(NR - 1):
            for j in range(NA): bm.faces.new((rows[i][j], rows[i][(j + 1) % NA], rows[i + 1][(j + 1) % NA], rows[i + 1][j]))
        c0 = bm.verts.new(loc); [bm.faces.new((c0, rows[0][j], rows[0][(j + 1) % NA])) for j in range(NA)]
    me = bpy.data.meshes.new('petals'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('petals', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = R * 0.08; so.offset = -1 if kind == 'tulipe' else 0
    if kind != 'tulipe': sm = o.modifiers.new('sm', 'SUBSURF'); sm.levels = 1
    apply_all(o); dc = o.modifiers.new('d', 'DECIMATE'); dc.ratio = 0.5; apply_all(o); sel([o]); bpy.ops.object.shade_smooth(); put_mat(o, solid_mat('petal', (1, 1, 1), 0.5))
    return o

def flower_clump(name, kind):
    """touffe de 3 fleurs (corolles teintées en jeu) sur tiges, feuilles à la base"""
    parts = []
    for k in range(5): a = k / 5 * 6.283 + 0.3; parts.append(leaf((0, 0, 0.01), (math.cos(a), math.sin(a), 0.5), 0.16, (0.32, 0.62, 0.26), 0.38, 0.1))
    for f in range(3):
        a = f * 2.1 + 0.4; x, y, z = math.cos(a) * 0.075, math.sin(a) * 0.075, 0.18 + 0.04 * (f % 2)
        st = cyl((x * 0.2, y * 0.2, 0), (x, y, z), 0.009, 0.008, 8); put_mat(st, solid_mat('st', (0.32, 0.6, 0.25), 0.8)); parts.append(st)
        R = {'tulipe': 0.042, 'cosmos': 0.07, 'marguerite': 0.068}[kind]
        parts.append(flower_head((x, y, z - (0.01 if kind == 'tulipe' else 0)), kind, R))
        if kind != 'tulipe':
            c = sphere((x, y, z + 0.004), R * 0.27, (1, 1, 0.5), 3); put_mat(c, solid_mat('heart', (1.0, 0.8, 0.22), 0.5)); parts.append(c)
    return group(name, parts)

# ---------- mauvaises herbes : 4 sortes ----------
def blade(base, h, w, lean, rot):
    bm = bmesh.new(); N = 6; prev = None
    for i in range(N + 1):
        t = i / N; ww = w * (1 - t) ** 0.8 + 0.002; zz = h * t; xx = lean * t * t
        a = bm.verts.new((xx - ww / 2, 0, zz)); b = bm.verts.new((xx + ww / 2, 0, zz))
        if prev: bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)
    me = bpy.data.meshes.new('bl'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('bl', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.012; o.rotation_euler = (0, 0, rot); o.location = base; apply_all(o); return o
def weed(name, kind, seed):
    rnd = random.Random(seed); parts = []; g = solid_mat('weed', (0.38, 0.64, 0.24), 0.8)
    if kind in ('tuft', 'flower'):
        for k in range(12):
            a = rnd.random() * 6.28; r = rnd.random() * 0.1; b = blade((math.cos(a) * r, math.sin(a) * r, 0), 0.3 + rnd.random() * 0.25, 0.07, 0.12 + rnd.random() * 0.12, a + 1.57); put_mat(b, g); parts.append(b)
    if kind == 'flower':
        for k in range(4):
            a = rnd.random() * 6.28; x, y = math.cos(a) * 0.08, math.sin(a) * 0.08; st = cyl((x * 0.2, y * 0.2, 0), (x, y, 0.46), 0.006, 0.005, 6); put_mat(st, g); parts.append(st)
            fl = sphere((x, y, 0.47), 0.03, (1, 1, 0.7), 2); bpy.ops.object.shade_smooth(); put_mat(fl, solid_mat('wf', [(0.75, 0.55, 0.95), (1, 1, 1), (1, 0.85, 0.3)][k % 3], 0.6)); parts.append(fl)
    if kind == 'clover':
        for k in range(7):
            a = rnd.random() * 6.28; r = 0.04 + rnd.random() * 0.12; x, y = math.cos(a) * r, math.sin(a) * r; hh = 0.07 + rnd.random() * 0.08
            st = cyl((x, y, 0), (x, y, hh), 0.006, 0.005, 6); put_mat(st, g); parts.append(st)
            for q in range(3):
                b = q / 3 * 6.28 + a; h1 = sphere((x + math.cos(b) * 0.032 + math.cos(b + 1.57) * 0.012, y + math.sin(b) * 0.032 + math.sin(b + 1.57) * 0.012, hh), 1, (0.028, 0.028, 0.008), 3); h2 = sphere((x + math.cos(b) * 0.032 - math.cos(b + 1.57) * 0.012, y + math.sin(b) * 0.032 - math.sin(b + 1.57) * 0.012, hh), 1, (0.028, 0.028, 0.008), 3)
                lf = fuse([h1, h2], voxel=0.003, smooth=3, name='cl', target=300); put_mat(lf, solid_mat('cl', (0.42, 0.72, 0.32), 0.7)); parts.append(lf)
        for k in range(2):
            a = rnd.random() * 6.28; fx, fy = math.cos(a) * 0.1, math.sin(a) * 0.1; st2 = cyl((fx, fy, 0), (fx, fy, 0.2), 0.006, 0.005, 6); put_mat(st2, g); parts.append(st2); f = fuse([sphere((fx + math.cos(q * 0.9) * 0.018, fy + math.sin(q * 0.9) * 0.018, 0.21 + (q % 3) * 0.01), 0.014, sub=2) for q in range(7)] + [sphere((fx, fy, 0.215), 0.022, sub=2)], voxel=0.003, smooth=2, name='clf', target=400); put_mat(f, solid_mat('clf', (1, 1, 0.95), 0.7)); parts.append(f)
    if kind == 'dandelion':
        for k in range(8):
            a = k / 8 * 6.28; parts.append(leaf((0, 0, 0.01), (math.cos(a), math.sin(a), 0.15), 0.2, (0.34, 0.6, 0.22)))
        st = cyl((0, 0, 0), (0.02, 0, 0.3), 0.008, 0.007, 6); put_mat(st, g); parts.append(st)
        hd = [sphere((0.02 + math.cos(q / 12 * 6.28) * 0.04, math.sin(q / 12 * 6.28) * 0.04, 0.31), 1, (0.03, 0.012, 0.012), 2) for q in range(12)] + [sphere((0.02, 0, 0.315), 0.035, (1, 1, 0.5), 2)]
        h = fuse(hd, voxel=0.005, smooth=2, name='head', target=300); put_mat(h, solid_mat('dd', (1.0, 0.82, 0.15), 0.6)); parts.append(h)
    return group(name, parts)

if __name__ == '__main__':
    reset()
    for v in range(2): park(bush(f'B_{v}', 3 + v))
    for v in range(2): park(bush(f'BB_{v}', 7 + v, True))
    for f in ['pomme', 'peche', 'orange', 'poire', 'cerise', 'coco', 'fraise', 'framboise']: park(fruit('F_' + f, f))
    park(pine_cone('F_pomme_pin'))
    for v in range(5): park(rock(f'R_{v}', 20 + v))
    for v in range(2): park(rock(f'RS_{v}', 40 + v, 'shore'))
    for v in range(3): park(rock(f'RD_{v}', 70 + v, 'dark'))
    park(pebbles('P_0', 1)); park(starfish('S_etoile')); park(conch('S_conque')); park(scallop('S_coquillage', (0.42, 0.62, 0.88))); park(scallop('S_nacre', (0.95, 0.93, 0.98)))
    park(branch('X_branche'))
    for k in ['tulipe', 'cosmos', 'marguerite']: park(flower_clump('FL_' + k, k))
    for k in ['tuft', 'flower', 'clover', 'dandelion']: park(weed('W_' + k, k, 60))
    for r in ROOTS: r.location.x = 0
    sel(list(bpy.data.objects)); bpy.ops.export_scene.gltf(filepath=OUT + 'small.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
    for r in ROOTS: print(r.name, sum(len(c.data.polygons) for c in r.children if c.type == 'MESH'))
