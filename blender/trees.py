import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, math, random
from mathutils import Vector
from blib import *

OUT = '/home/claude/blender/out/'
import os; os.makedirs(OUT, exist_ok=True)

def crown_shape(lobes, seed, bump_r=0.26, nb=50, sq=1.0):
    rnd = random.Random(seed); objs = []
    for (x, y, z, r) in lobes: objs.append(sphere((x, y, z), r, (1, 1, sq)))
    for k in range(nb):
        x, y, z, r = lobes[rnd.randrange(len(lobes))]; a = rnd.random() * 2 * math.pi; e = math.asin(rnd.random() * 1.7 - 0.7)
        rr = bump_r * (0.75 + rnd.random() * 0.5); d = r * 0.82
        objs.append(sphere((x + math.cos(a) * math.cos(e) * d, y + math.sin(a) * math.cos(e) * d, z + math.sin(e) * d * sq), rr, sub=2))
    return objs

def leaf_material(name):
    S = Shader(name); vor = S.N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 22; S.L.new(S.P, vor.inputs['Vector'])
    c = S.mix(S.rgb((0.84, 0.84, 0.84)), S.rgb((1, 1, 1)), S.ramp(vor.outputs['Distance'], 0.0, 0.45)); c = S.mix(c, S.rgb((0.92, 0.92, 0.92)), S.noise(5, 2)); return S.out(c)

def bark_material(name, birch=False):
    S = Shader(name)
    if birch:
        # écorce de bouleau : blanc crème, traits horizontaux noirs par petits groupes, quelques nœuds
        P = S.P; sc = S.vmath('MULTIPLY', P, (9.0, 9.0, 4.5)); n = S.N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 1; S.L.new(sc, n.inputs['Vector'])
        m = S.ramp(n.outputs['Fac'], 0.52, 0.56)
        z = S.comp(P, 2); band = S.math('SINE', S.math('MULTIPLY', z, 40.0)); band = S.ramp(band, 0.2, 0.45)
        mask = S.math('MULTIPLY', m, band); base = S.mix(S.rgb((0.93, 0.91, 0.86)), S.rgb((0.8, 0.78, 0.72)), S.noise(3, 2))
        return S.out(S.mix(base, S.rgb((0.12, 0.11, 0.1)), mask))
    # écorce brune réaliste : sillons verticaux sinueux, fibres, nœuds
    P = S.P; sc = S.vmath('MULTIPLY', P, (6.0, 6.0, 0.9)); w = S.N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'; w.wave_profile = 'SAW'; w.inputs['Scale'].default_value = 2.4; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 4; S.L.new(sc, w.inputs['Vector'])
    groove = S.ramp(w.outputs['Fac'], 0.05, 0.35)
    fib = S.N.new('ShaderNodeTexNoise'); fib.inputs['Scale'].default_value = 3; fib.inputs['Detail'].default_value = 8; S.L.new(S.vmath('MULTIPLY', P, (30.0, 30.0, 3.0)), fib.inputs['Vector'])
    base = S.mix(S.rgb((0.5, 0.31, 0.18)), S.rgb((0.62, 0.41, 0.25)), fib.outputs['Fac'])
    c = S.mix(S.rgb((0.27, 0.16, 0.09)), base, groove); return S.out(c)

def trunk_shape(h, r0, r1, bend=0.0, roots=4, seed=1, birch=False):
    rnd = random.Random(seed + 9); objs = [cyl((0, 0, -0.05), (bend * 0.6, 0, h * 0.55), r0, (r0 + r1) / 2, 24), cyl((bend * 0.6, 0, h * 0.5), (bend, 0, h), (r0 + r1) / 2, r1, 24)]
    objs.append(sphere((0, 0, 0.02), 1, (r0 * 1.55, r0 * 1.55, r0 * 0.9), 3))   # pied évasé
    for k in range(roots):
        a = k / roots * 2 * math.pi + rnd.random() * 0.5
        objs.append(sphere((math.cos(a) * r0 * 1.25, math.sin(a) * r0 * 1.25, 0.04), 1, (r0 * 0.75, r0 * 0.45, r0 * 0.5), 3)); objs[-1].rotation_euler = (0, 0, a)
    o = fuse(objs, voxel=0.016, smooth=14, name='trunk', target=1100)
    sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True); bpy.ops.object.mode_set(mode='OBJECT')
    return o

def snow_on(src, seed, thick=0.075, nymin=0.42, name='snow'):
    """nappe de neige façon pâte à sucre : le dessus du feuillage, épaissi, arrondi, avec des gouttes sur le bord"""
    sel([src]); bpy.ops.object.duplicate(); s = bpy.context.object; s.name = name
    bm = bmesh.new(); bm.from_mesh(s.data); rnd = random.Random(seed)
    zs = [v.co.z for v in bm.verts]; z0, z1 = min(zs), max(zs)
    def keep(f):
        c = f.calc_center_median(); t = (c.z - z0) / max(1e-6, z1 - z0); a = math.atan2(c.y, c.x)
        edge = nymin + 0.035 * math.sin(a * 5 + seed)
        return t > edge
    kill = [f for f in bm.faces if not keep(f)]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(s.data); bm.free()
    # gouttes : petites boules sous le bord
    zmin_ = min(v2.co.z for v2 in s.data.vertices); edge = [v.co.copy() for v in s.data.vertices if v.co.z < zmin_ + 0.05]
    drops = []
    for k in range(10):
        if not edge: break
        p = edge[rnd.randrange(len(edge))]; drops.append(sphere((p.x * 1.03 + s.location.x, p.y * 1.03 + s.location.y, p.z - 0.06 + s.location.z), 0.075 + rnd.random() * 0.03, (1, 1, 1.25), 3))
    m = s.modifiers.new('so', 'SOLIDIFY'); m.thickness = thick; m.offset = 1; apply_all(s)
    o = fuse([s] + drops, voxel=0.022, smooth=16, name=name, target=1800)
    mat = bpy.data.materials.new('snow'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.97, 0.98, 1.0, 1); mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    o.data.materials.clear(); o.data.materials.append(mat); return o

def finish(parts, name, extra_nodes=()):
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    for p in parts: p.parent = root
    for e in extra_nodes: e.parent = root
    return root

def fruit_points(crown, n, seed, center):
    pts = surface_points(crown, n, seed, zmin=-0.25, zmax=0.45, center=center); empties = []
    for k, (p, nr) in enumerate(pts):
        e = bpy.data.objects.new(f'fp{k}', None); e.location = p + nr * 0.06; bpy.context.scene.collection.objects.link(e); empties.append(e)
    return empties

def deciduous(name, kind, seed):
    rnd = random.Random(seed); birch = kind == 'birch'
    th = 1.45 if birch else 1.25 if kind == 'round' else 1.05; bend = (rnd.random() - 0.5) * 0.18; cz = th + (0.95 if birch else 1.05)
    j = lambda: (rnd.random() - 0.5) * 0.12
    if birch: lobes = [(bend, 0, cz + 0.05, 0.62), (bend + 0.12 + j(), 0.05, cz + 0.62, 0.48), (bend - 0.2, -0.08 + j(), cz - 0.15, 0.48)]
    elif kind == 'round': lobes = [(bend, 0, cz + 0.55, 0.62), (bend + 0.4, 0.1 + j(), cz, 0.6), (bend - 0.4, -0.1 + j(), cz + 0.02, 0.6), (bend + j(), 0.35, cz - 0.05, 0.55), (bend - 0.05, -0.35, cz - 0.02, 0.55)]
    else: lobes = [(bend, 0, cz + 0.28, 0.82), (bend + 0.62, 0.15 + j(), cz - 0.1, 0.66), (bend - 0.62, -0.12 + j(), cz - 0.06, 0.68), (bend + j(), 0.5, cz - 0.15, 0.62)]
    crown = fuse([sphere((x, y, z), r, (1, 1, 1.12 if birch else 0.96), 4) for (x, y, z, r) in lobes], voxel=0.03, smooth=22, name='crown', target=3000)
    uv(crown); bake(crown, leaf_material('leaf'), 512, ao=0.6, ao_dist=0.5)
    tr = trunk_shape(th + 0.45, 0.16 if birch else 0.26 if kind == 'round' else 0.28, 0.11 if birch else 0.19, bend, 3 if birch else 5, seed, birch)
    uv(tr); bake(tr, bark_material('bark', birch), 512, ao=0.6, ao_dist=0.15)
    sn = snow_on(crown, seed, 0.09, 0.62); sn.hide_render = False
    fp = fruit_points(crown, 5, seed, (bend, 0, cz)) if kind in ('fruit', 'cherry') else []
    return finish([tr, crown, sn], name, fp)

def pine(name, seed):
    rnd = random.Random(seed); tiers = [(0.38, 1.15, 1.3), (1.12, 0.9, 1.15), (1.78, 0.65, 1.05)]; objs = []
    for k, (z0, r, h) in enumerate(tiers):
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r, radius2=0.0, depth=h, location=(0, 0, z0 + h / 2)); c = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(c.data)
        for v in bm.verts:   # bord légèrement ondulé
            if v.co.z < -h / 2 + 0.01: a = math.atan2(v.co.y, v.co.x); f = 1 + 0.05 * math.sin(a * 8 + k * 2 + seed); v.co.x *= f; v.co.y *= f
        bm.to_mesh(c.data); bm.free(); objs.append(c)
    fol = fuse(objs, voxel=0.03, smooth=12, name='crown', target=3000)
    uv(fol); bake(fol, leaf_material('leaf'), 512, ao=0.8, ao_dist=0.35)
    tr = trunk_shape(0.8, 0.17, 0.12, 0, 4, seed); uv(tr); bake(tr, bark_material('bark'), 512, ao=0.6, ao_dist=0.15)
    snows = []
    for k, (z0, r, h) in enumerate(tiers):
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r * 0.78, radius2=0.0, depth=h * 0.75, location=(0, 0, z0 + h * 0.25 + h * 0.375 + 0.02)); c = bpy.context.object
        bm = bmesh.new(); bm.from_mesh(c.data); bot = [f for f in bm.faces if f.normal.z < -0.9]; bmesh.ops.delete(bm, geom=bot, context='FACES'); bm.to_mesh(c.data); bm.free()
        md = c.modifiers.new('so', 'SOLIDIFY'); md.thickness = 0.06; md.offset = 1; apply_all(c); snows.append(c)
        rnd2 = random.Random(seed + k)
        for q in range(7):
            a = q / 7 * 2 * math.pi + rnd2.random() * 0.5; rr = r * 0.78 * 1.0; snows.append(sphere((math.cos(a) * rr, math.sin(a) * rr, z0 + h * 0.25 - 0.02), 0.065 + rnd2.random() * 0.03, (1, 1, 1.4), 2))
    sn = fuse(snows, voxel=0.024, smooth=10, name='snow', target=2400)
    mat = bpy.data.materials.new('snow'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.97, 0.98, 1.0, 1); sn.data.materials.clear(); sn.data.materials.append(mat)
    return finish([tr, fol, sn], name)

if __name__ == '__main__':
    reset(); roots = []
    def park(r): r.location.x = 100 + len(roots) * 10; roots.append(r)   # on l'écarte pour ne pas gêner l'ombrage des suivants
    for kind, n in [('fruit', 2), ('round', 2), ('cherry', 2), ('birch', 2)]:
        for v in range(n): park(deciduous(f'T_{kind}_{v}', kind, 11 + v * 7 + len(kind)))
    for v in range(2): park(pine(f'T_pine_{v}', 5 + v))
    # versions allégées pour les arbres lointains
    for r in list(roots):
        lo = bpy.data.objects.new(r.name + '_lo', None); bpy.context.scene.collection.objects.link(lo); lo.location = r.location
        for c in [c for c in r.children if c.type == 'MESH']:
            d = c.copy(); d.data = c.data.copy(); bpy.context.scene.collection.objects.link(d); d.parent = lo; d.matrix_parent_inverse = c.matrix_parent_inverse.copy()
            m = d.modifiers.new('d', 'DECIMATE'); m.ratio = 0.14; sel([d]); bpy.ops.object.modifier_apply(modifier='d')
        roots.append(lo)
    for r in roots: r.location.x = 0
    objs = [o for o in bpy.data.objects]
    sel(objs); bpy.ops.export_scene.gltf(filepath=OUT + 'trees.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
    for r in roots: print(r.name, sum(len(c.data.polygons) for c in r.children if c.type == 'MESH'))
