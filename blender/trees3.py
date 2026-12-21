"""Arbres v3 : une silhouette pleine (étages arrondis) entièrement recouverte de feuilles posées en tuiles,
pointes vers le bas, sans trou ni feuille qui dépasse. Le volume intérieur reçoit la couleur cuite des feuilles
(aucun vide sombre). Sapin : étages de longues feuilles tombantes jusqu'à la pointe."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix
from blib import *
from trees import bark_material, trunk_shape, snow_on, finish
from trees2 import Leaves, vc_material, tan_bark

OUT = '/home/claude/blender/out/'

def leaf_frame(p, n, tilt, roll, center):
    n = n.normalized(); down = Vector((0, 0, -1)); t = down - n * down.dot(n)
    if t.length < 0.25:   # sur le dessus : la pointe part vers l'extérieur
        h = Vector((p.x - center.x, p.y - center.y, 0)); h = h if h.length > 1e-3 else Vector((1, 0, 0)); t2 = h - n * h.dot(n)
        t = (t * t.length + t2.normalized() * (0.25 - t.length) * 4).normalized() if t.length > 1e-4 else t2.normalized()
    t.normalize(); t = (t * math.cos(tilt) + n * math.sin(tilt)).normalized(); t = Matrix.Rotation(roll, 3, n) @ t
    z = (n - t * n.dot(t)).normalized(); x = t.cross(z)
    return Matrix(((x.x, t.x, z.x, p.x), (x.y, t.y, z.y, p.y), (x.z, t.z, z.z, p.z), (0, 0, 0, 1)))

def sample(o, spacing, seed, nzmin=-0.45):
    """points répartis régulièrement sur la surface (tirage pondéré par l'aire + distance minimale)"""
    rnd = random.Random(seed); me = o.data; me.calc_loop_triangles(); mw = o.matrix_world
    tris = [(mw @ me.vertices[t.vertices[0]].co, mw @ me.vertices[t.vertices[1]].co, mw @ me.vertices[t.vertices[2]].co, (mw.to_3x3() @ t.normal).normalized()) for t in me.loop_triangles]
    areas = np.array([((b - a).cross(c - a)).length / 2 for a, b, c, _ in tris]); cum = np.cumsum(areas); tot = cum[-1]
    N = int(tot / (spacing * spacing) * 4); grid = {}; pts = []
    def near(p):
        gx, gy, gz = int(p.x // spacing), int(p.y // spacing), int(p.z // spacing)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for c in (-1, 0, 1):
                    for q in grid.get((gx + a, gy + b, gz + c), ()):
                        if (q - p).length < spacing: return True
        return False
    for _ in range(N):
        k = int(np.searchsorted(cum, rnd.random() * tot)); a, b, c, nr = tris[min(k, len(tris) - 1)]
        if nr.z < nzmin: continue
        u, v = rnd.random(), rnd.random()
        if u + v > 1: u, v = 1 - u, 1 - v
        p = a + (b - a) * u + (c - a) * v
        if near(p): continue
        pts.append((p, nr)); grid.setdefault((int(p.x // spacing), int(p.y // spacing), int(p.z // spacing)), []).append(p)
    return pts

def shell_from(objs, name, voxel=0.045, smooth=10, target=2600):
    return fuse(objs, voxel=voxel, smooth=smooth, name=name, target=target)

def cover(shell, style, size, spacing, seed, center, tilt, light=(0.35, -0.6, 0.72), cup=0.2, nzmin=-0.45):
    rnd = random.Random(seed + 3); L = Leaves(); C = Vector(center); zs = [ (shell.matrix_world @ v.co).z for v in shell.data.vertices ]; z0, z1 = min(zs), max(zs)
    sun = Vector(light).normalized()
    for p, n in sample(shell, spacing, seed, nzmin):
        hgt = (p.z - z0) / max(1e-3, z1 - z0); lit = 0.5 + 0.5 * n.dot(sun)
        shade = 0.6 + 0.22 * hgt + 0.2 * lit + (rnd.random() - 0.5) * 0.1
        M = leaf_frame(p + n * 0.012, n, tilt, (rnd.random() - 0.5) * 0.45, C)
        L.add(style, M, size * (0.88 + rnd.random() * 0.24), shade, cup=cup)
    top = max(((shell.matrix_world @ v.co) for v in shell.data.vertices), key=lambda q: q.z)
    for k in range(7):
        a = k / 7 * 2 * math.pi + seed; d = Vector((math.cos(a), math.sin(a), 0))
        M = leaf_frame(top + d * size * 0.12 + Vector((0, 0, 0.02)), (Vector((0, 0, 1)) + d * 0.5).normalized(), tilt, 0, top - d)
        L.add(style, M, size, 1.0, cup=cup)
    return L

def bake_shell(shell, leaves, tag, size=512):
    """le volume intérieur prend la couleur des feuilles (vue de l'intérieur des interstices) + ombre douce"""
    uv(shell); m = bpy.data.materials.new(tag); m.use_nodes = True; nt = m.node_tree; shell.data.materials.clear(); shell.data.materials.append(m)
    img = bpy.data.images.new(tag + '_c', size, size); it = nt.nodes.new('ShaderNodeTexImage'); it.image = img; nt.nodes.active = it
    sc = bpy.context.scene; sc.cycles.samples = 4
    sel([leaves, shell], shell)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=0.12, max_ray_distance=0.3, margin=6, use_clear=True)
    col = np.array(img.pixels[:]).reshape(-1, 4).copy()
    blank = col[:, :3].sum(1) < 0.02; col[blank, :3] = 0.6   # aucun pixel noir
    col[:, :3] *= 0.82
    img.pixels[:] = col.ravel(); img.pack()
    nt.links.new(it.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    shell.name = 'crowncore'

def broadleaf(name, kind, seed):
    rnd = random.Random(seed); j = lambda s=0.1: (rnd.random() - 0.5) * s
    birch, cherry, fruit = kind == 'birch', kind == 'cherry', kind == 'fruit'
    th = 1.5 if birch else 0.95 if fruit else 1.05; cz = th + 1.05
    if birch:
        lobes = [(0, 0, cz + 0.1, 0.55, 1.1), (0.1 + j(), 0.05, cz + 0.68, 0.42, 1.1), (-0.25, -0.05, cz - 0.12, 0.42, 1.0), (0.28, 0.05 + j(), cz - 0.05, 0.4, 1.0)]
    else:
        s = 0.9 if fruit else 1.0
        lobes = [(j(), j(), cz - 0.15, 1.32 * s, 0.42), (0.06 + j(), j(), cz + 0.5, 1.02 * s, 0.44), (j(), 0.04, cz + 1.08, 0.66 * s, 0.56)]
    sh = shell_from([sphere((x, y, z), r, (1, 1, q), 4) for x, y, z, r, q in lobes], 'shell')
    style = 'blossom' if cherry else 'oval' if birch else 'maple'
    size = 0.34 if cherry else 0.27 if birch else 0.46
    L = cover(sh, style, size, size * (0.46 if cherry else 0.5), seed, (0, 0, cz), 0.16 if cherry else 0.2)
    lv = L.obj('crown', vc_material('leafvc')); bake_shell(sh, lv, name + '_sh')
    tr = trunk_shape(th + 0.5, 0.16 if birch else 0.36, 0.11 if birch else 0.24, 0, 3 if birch else 5, seed, birch)
    uv(tr); bake(tr, bark_material('bark', True) if birch else tan_bark('bark'), 512, ao=0.6, ao_dist=0.15)
    sn = snow_on(sh, seed, 0.045, 0.74)
    fp = []
    if not birch:   # 3 fruits sur le devant, sous le bord du grand étage
        x, y, z, r, q = lobes[0]
        for k, a in enumerate([-math.pi / 2 - 0.9, -math.pi / 2 + 0.05, -math.pi / 2 + 1.0]):
            e = bpy.data.objects.new(f'fp{k}', None); e.location = (x + math.cos(a) * r * 0.97, y + math.sin(a) * r * 0.97, z - 0.05 + (k % 2) * 0.12); bpy.context.scene.collection.objects.link(e); fp.append(e)
    return finish([tr, sh, lv, sn], name, fp)

def red_bark(name):
    S = Shader(name); P = S.P
    f = S.N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 2; f.inputs['Detail'].default_value = 4; S.L.new(S.vmath('MULTIPLY', P, (10.0, 10.0, 1.2)), f.inputs['Vector'])
    base = S.mix(S.rgb((0.66, 0.41, 0.27)), S.rgb((0.78, 0.5, 0.33)), f.outputs['Fac'])
    patch = S.N.new('ShaderNodeTexNoise'); patch.inputs['Scale'].default_value = 1.4; S.L.new(P, patch.inputs['Vector'])
    return S.out(S.mix(base, S.rgb((0.92, 0.64, 0.42)), S.ramp(patch.outputs['Fac'], 0.58, 0.66)))

PINE_TIERS = [(2.75, 1.45, 1.3), (3.45, 2.2, 1.06), (4.05, 2.92, 0.82), (4.55, 3.6, 0.58), (5.0, 4.15, 0.34)]

def pine(name, seed):
    rnd = random.Random(seed); L = Leaves(); sun = Vector((0.35, -0.6, 0.72)).normalized(); parts = []; rt = 0.1
    for t, (zt, zb, R) in enumerate(PINE_TIERS):
        h = zt - zb; Ls = math.hypot(R - rt, h)
        bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=R * 0.9, radius2=rt, depth=h, location=(0, 0, zb + h / 2)); parts.append(bpy.context.object)
        down = lambda d: (d * (R - rt) - Vector((0, 0, h))).normalized()
        for row, (f0, ln, wmul) in enumerate([(0.06, 0.95, 1.0), (0.42, 0.62, 1.0)]):   # rangée haute (longues feuilles) puis rangée basse décalée
            rad0 = rt + (R - rt) * f0; size = Ls * ln; width = size * 0.42
            radm = rt + (R - rt) * (f0 + ln * 0.5); cnt = max(6, int(2 * math.pi * radm / (width * 0.62)))
            for k in range(cnt):
                a = (k + row * 0.5) / cnt * 2 * math.pi + t * 0.41 + (rnd.random() - 0.5) * 0.06; d = Vector((math.cos(a), math.sin(a), 0))
                n = (d * h + Vector((0, 0, R - rt))).normalized(); p = Vector((0, 0, zt - h * f0)) + d * rad0 + n * (0.015 + row * 0.03)
                sh_ = 0.72 + 0.2 * (0.5 + 0.5 * n.dot(sun)) + 0.06 * t / 5 + (rnd.random() - 0.5) * 0.07
                M = leaf_frame(p, n, 0.06 + row * 0.05, (rnd.random() - 0.5) * 0.08, Vector((0, 0, zt)))
                L.add('feather', M, size * (0.94 + rnd.random() * 0.1), sh_, cup=0.12)
    lv = L.obj('crown', vc_material('leafvc'))
    sh = shell_from(parts, 'shell', voxel=0.035, smooth=4, target=3000); bake_shell(sh, lv, name + '_sh')
    tr = trunk_shape(2.0, 0.36, 0.26, 0, 5, seed); uv(tr); bake(tr, red_bark('bark'), 512, ao=0.6, ao_dist=0.15)
    sn = snow_on(sh, seed, 0.05, 0.62)
    return finish([tr, sh, lv, sn], name)

if __name__ == '__main__':
    reset(); roots = []
    def park(r): r.location.x = 100 + len(roots) * 10; roots.append(r)
    only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for kind in ['fruit', 'round', 'cherry', 'birch']:
        if only and kind not in only: continue
        for v in range(2): park(broadleaf(f'T_{kind}_{v}', kind, 11 + v * 7 + len(kind)))
    if not only or 'pine' in only:
        for v in range(2): park(pine(f'T_pine_{v}', 5 + v))
    for r in list(roots):   # lointain : volume cuit + une feuille sur quatre
        lo = bpy.data.objects.new(r.name + '_lo', None); bpy.context.scene.collection.objects.link(lo); lo.location = r.location
        for c in [c for c in r.children if c.type == 'MESH']:
            d = c.copy(); d.data = c.data.copy(); bpy.context.scene.collection.objects.link(d); d.parent = lo; d.matrix_parent_inverse = c.matrix_parent_inverse.copy()
            if c.name.startswith('crown') and not c.name.startswith('crowncore'):
                bm = bmesh.new(); bm.from_mesh(d.data); per = 21 if 'cherry' in r.name else 8 if ('pine' in r.name or 'birch' in r.name) else 12
                kill = [f for i, f in enumerate(bm.faces) if (i // per) % 4 != 0]; bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(d.data); bm.free()
            elif c.name.startswith(('trunk', 'crowncore')):
                m = d.modifiers.new('d', 'DECIMATE'); m.ratio = 0.3; sel([d]); bpy.ops.object.modifier_apply(modifier='d')
        roots.append(lo)
    for r in roots: r.location.x = 0
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + ('trees_part.glb' if only else 'trees.glb'), export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
    for r in roots: print(r.name, sum(len(c.data.polygons) for c in r.children if c.type == 'MESH'))
