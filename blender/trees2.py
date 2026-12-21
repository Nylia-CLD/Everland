"""Arbres façon île cosy : feuillage fait de vraies feuilles qui se chevauchent comme des tuiles
(feuillu, fruitier, cerisier en fleurs, sapin en étages de feuilles tombantes, bouleau), tronc évasé à racines.
Couleurs par sommet en gris (le jeu teinte le feuillage selon la saison), cœur sombre pour la profondeur.
Sortie : out/trees.glb (mêmes noms qu'avant : T_<kind>_<v>, T_<kind>_<v>_lo, ancres fp0..fp2 pour 3 fruits)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from blib import *
from trees import bark_material, trunk_shape, snow_on, finish

OUT = '/home/claude/blender/out/'

def vc_material(name, rough=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; b = nt.nodes['Principled BSDF']
    nt.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; return m

def leaf_outline(style):
    """contour (x vers la droite, y = de la base vers la pointe) ; z = creux de la feuille"""
    if style == 'maple':   # feuille à 3 pointes comme sur les références
        return [(0, 0), (0.2, 0.06), (0.47, 0.14), (0.36, 0.32), (0.5, 0.52), (0.25, 0.55), (0.2, 0.8), (0, 1.0), (-0.2, 0.8), (-0.25, 0.55), (-0.5, 0.52), (-0.36, 0.32), (-0.47, 0.14), (-0.2, 0.06)]
    if style == 'blade':   # aiguille large et arrondie du sapin
        return [(0, 0), (0.22, 0.15), (0.3, 0.5), (0.24, 0.85), (0, 1.0), (-0.24, 0.85), (-0.3, 0.5), (-0.22, 0.15)]
    if style == 'feather':   # longue feuille de sapin, bout bien arrondi
        return [(0, 0), (0.12, 0.08), (0.2, 0.35), (0.22, 0.65), (0.19, 0.84), (0.11, 0.96), (0, 1.0), (-0.11, 0.96), (-0.19, 0.84), (-0.22, 0.65), (-0.2, 0.35), (-0.12, 0.08)]
    if style == 'oval':    # bouleau
        return [(0, 0), (0.3, 0.2), (0.4, 0.5), (0.25, 0.82), (0, 1.0), (-0.25, 0.82), (-0.4, 0.5), (-0.3, 0.2)]
    # fleur de cerisier : 5 pétales échancrés (rayon variable)
    pts = []
    for k in range(15):
        a = k / 15 * 2 * math.pi; p = (k % 3) / 3; r = 0.5 * ([0.42, 1.0, 0.92][k % 3])
        pts.append((math.cos(a) * r, 0.5 + math.sin(a) * r))
    return pts

class Leaves:
    def __init__(self): self.bm = bmesh.new(); self.col = self.bm.loops.layers.color.new('Col')
    def add(self, style, M, size, shade, cup=0.18, tipc=1.0):
        """M : matrice monde de la feuille (x = largeur, y = vers la pointe, z = dehors)"""
        out = leaf_outline(style); cy = 0.5 if style == 'blossom' else 0.42
        c = self.bm.verts.new(M @ Vector((0, cy * size, cup * 0.6 * size)))
        vs = [self.bm.verts.new(M @ Vector((x * size, y * size, -cup * size * (abs(x) * 1.4 + (y - cy) ** 2 * 0.8)))) for x, y in out]
        n = len(vs)
        for k in range(n):
            f = self.bm.faces.new((c, vs[k], vs[(k + 1) % n]))
            for l in f.loops:
                if l.vert is c: v = (0.92 + 0.08 * shade) if style == 'blossom' else shade * 0.62
                else:
                    x, y = out[[vs.index(l.vert)][0]] if l.vert in vs else (0, 0)
                    v = shade * (0.8 + 0.25 * y) * tipc if style != 'blossom' else 1.0
                v = min(1.0, v); l[self.col] = (v, v, v, 1)
        if style == 'blossom':   # cœur rosé plus foncé : un petit disque
            M2 = M @ Matrix.Translation((0, cy * size, cup * 0.62 * size + 0.004))
            cc = self.bm.verts.new(M2 @ Vector((0, 0, 0.01))); ring = [self.bm.verts.new(M2 @ Vector((math.cos(a) * size * 0.12, math.sin(a) * size * 0.12, 0))) for a in [k / 6 * 2 * math.pi for k in range(6)]]
            for k in range(6):
                f = self.bm.faces.new((cc, ring[k], ring[(k + 1) % 6]))
                for l in f.loops: l[self.col] = (0.55 * shade, 0.42 * shade, 0.45 * shade, 1)
    def obj(self, name, mat):
        me = bpy.data.meshes.new(name); self.bm.normal_update(); self.bm.to_mesh(me); self.bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
        for p in me.polygons: p.use_smooth = True
        return o

def frame(p, n, down_tilt, roll=0.0):
    """repère d'une feuille posée en p, face vers n, pointe qui descend le long de la surface"""
    n = n.normalized(); t = Vector((0, 0, -1)) - n * (-n.z)
    if t.length < 1e-3: t = Vector((1, 0, 0)) - n * n.x
    t.normalize(); t = (t * math.cos(down_tilt) + n * math.sin(down_tilt)).normalized()   # pointe un peu vers l'extérieur
    t = Matrix.Rotation(roll, 3, n) @ t
    z = n - t * n.dot(t); z.normalize(); x = t.cross(z)
    M = Matrix(((x.x, t.x, z.x, p.x), (x.y, t.y, z.y, p.y), (x.z, t.z, z.z, p.z), (0, 0, 0, 1))); return M

def lob(l): return (l[0], l[1], l[2], l[3], l[4] if len(l) > 4 else 1.0)
def inside(p, lobes, skip):
    for k, l in enumerate(lobes):
        x, y, z, r, sq = lob(l); d = p - Vector((x, y, z)); d.z /= sq
        if k != skip and d.length < r * 0.93: return True
    return False

def crown(lobes, style, size, dens, seed, center):
    rnd = random.Random(seed); L = Leaves(); cz = center[2]
    for k, l in enumerate(lobes):
        x, y, z, r, sq = lob(l); C = Vector((x, y, z)); n = int(4 * math.pi * r * r * dens * (0.5 + 0.5 * sq))
        rows = max(6, int(math.sqrt(n) * 0.9))
        for i in range(rows):                                  # rangées de haut en bas : les feuilles d'en haut recouvrent celles d'en dessous
            e = math.pi / 2 - (i + 0.5) / rows * math.pi * 0.86
            cnt = max(3, int(n / rows * math.cos(e) * 1.6 + 1))
            for j in range(cnt):
                a = (j + (i % 2) * 0.5) / cnt * 2 * math.pi + rnd.random() * 0.25
                d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
                rr = r * (1.0 + rnd.random() * 0.05); p = C + Vector((d.x * rr, d.y * rr, d.z * rr * sq))
                if inside(p, lobes, k) or p.z < cz - 0.95: continue
                en = Vector((d.x, d.y, d.z / sq)).normalized(); nrm = (en * 0.8 + (p - Vector(center)).normalized() * 0.2)
                hgt = max(0.0, min(1.0, (p.z - (cz - 0.7)) / 1.8)); side = 0.5 + 0.5 * d.dot(Vector((0.3, -0.6, 0.74)).normalized())
                shade = 0.62 + 0.28 * hgt + 0.18 * side + (rnd.random() - 0.5) * 0.12
                L.add(style, frame(p, nrm, 0.1 if style != 'blossom' else 0.2, (rnd.random() - 0.5) * 0.5), size * (0.85 + rnd.random() * 0.3), shade)
    return L

def core(lobes, shrink=0.9):
    o = fuse([sphere((x, y, z), r * shrink, (1, 1, sq), 3) for (x, y, z, r, sq) in map(lob, lobes)], voxel=0.06, smooth=6, name='crowncore', target=500)
    m = bpy.data.materials.new('core'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.2, 0.2, 0.2, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; o.data.materials.clear(); o.data.materials.append(m); return o

def tan_bark(name):
    """tronc clair, lisse et chaleureux comme sur les références : beige-orangé, quelques fibres"""
    S = Shader(name); P = S.P
    f = S.N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 2; f.inputs['Detail'].default_value = 4; S.L.new(S.vmath('MULTIPLY', P, (14.0, 14.0, 1.6)), f.inputs['Vector'])
    base = S.mix(S.rgb((0.72, 0.5, 0.3)), S.rgb((0.86, 0.64, 0.4)), f.outputs['Fac'])
    w = S.N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'; w.inputs['Scale'].default_value = 3.0; w.inputs['Distortion'].default_value = 4; S.L.new(S.vmath('MULTIPLY', P, (5.0, 5.0, 0.6)), w.inputs['Vector'])
    return S.out(S.mix(S.rgb((0.6, 0.4, 0.24)), base, S.ramp(w.outputs['Fac'], 0.0, 0.25)))

def anchors3(lobes, center, seed):
    """3 fruits bien visibles : sur le devant/les côtés, sous l'équateur des lobes du bas"""
    out = []
    lows = sorted(lobes, key=lambda l: l[2])[:1]
    for k, a in enumerate([-0.5 * math.pi - 0.95, -0.5 * math.pi + 0.05, -0.5 * math.pi + 1.05]):
        d = Vector((math.cos(a), math.sin(a), -0.05)).normalized()
        best = max(lows, key=lambda l: Vector((l[0] - center[0], l[1] - center[1], 0)).normalized().dot(Vector((d.x, d.y, 0))) if (abs(l[0] - center[0]) + abs(l[1] - center[1])) > 1e-3 else -0.5)
        x, y, z, r, sq = lob(best); C = Vector((x, y, z)); p = C + Vector((d.x * r, d.y * r, 0.15 * r * sq)) * 0.97
        e = bpy.data.objects.new(f'fp{k}', None); e.location = p + d * 0.04; bpy.context.scene.collection.objects.link(e); out.append(e)
    return out

def broadleaf(name, kind, seed):
    rnd = random.Random(seed); j = lambda s=0.1: (rnd.random() - 0.5) * s
    birch = kind == 'birch'; cherry = kind == 'cherry'; fruit = kind == 'fruit'
    th = 1.5 if birch else 0.95 if fruit else 1.05; cz = th + 1.05
    if birch:
        lobes = [(0, 0, cz + 0.1, 0.55), (0.1 + j(), 0.05, cz + 0.65, 0.42), (-0.25, -0.05, cz - 0.15, 0.42), (0.28, 0.05 + j(), cz - 0.05, 0.4)]
    else:   # silhouette en étages (références) : une large jupe, un étage, un dôme
        s = 0.9 if fruit else 1.0
        lobes = [(j(), j(), cz - 0.15, 1.35 * s, 0.48), (0.1 + j(), j(), cz + 0.45, 1.08 * s, 0.52), (j(), 0.05, cz + 0.98, 0.7 * s, 0.7),
                 (0.7 * s, -0.45 * s, cz + 0.05, 0.7 * s, 0.6), (-0.75 * s, 0.3 * s, cz + 0.08, 0.7 * s, 0.6)]
    style = 'blossom' if cherry else 'oval' if birch else 'maple'
    L = crown(lobes, style, 0.36 if cherry else 0.52 if not birch else 0.28, 5.0 if cherry else 3.0 if not birch else 4.5, seed, (0, 0, cz))
    lv = L.obj('crown', vc_material('leafvc')); co = core(lobes, 0.9)
    tr = trunk_shape(th + 0.5, 0.16 if birch else 0.36, 0.11 if birch else 0.24, 0, 3 if birch else 5, seed, birch)
    uv(tr); bake(tr, bark_material('bark', True) if birch else tan_bark('bark'), 512, ao=0.6, ao_dist=0.15)
    sn = snow_on(co, seed, 0.1, 0.6)
    fp = anchors3(lobes, (0, 0, cz), seed) if kind in ('fruit', 'cherry', 'round') else []
    return finish([tr, co, lv, sn], name, fp), lobes

def pine(name, seed):
    rnd = random.Random(seed); L = Leaves(); tiers = 7; top = 3.7; base = 1.05
    for t in range(tiers):
        z = base + (top - base) * t / tiers; R = 1.05 * (1 - t / tiers) ** 0.9 + 0.18
        for ring in range(2):                       # deux couronnes par étage : longues feuilles qui retombent
            rr = R * (1 - ring * 0.45); n = int(8 + rr * 15)
            for k in range(n):
                a = (k + ring * 0.5 + t * 0.3) / n * 2 * math.pi + rnd.random() * 0.1
                d = Vector((math.cos(a), math.sin(a), 0)); p = Vector((0, 0, z + 0.2 - ring * 0.05)) + d * (rr * 0.35)
                nrm = (d + Vector((0, 0, 0.9))).normalized()
                M = frame(p, nrm, 0.1, (rnd.random() - 0.5) * 0.2)
                sh = 0.66 + 0.3 * (0.5 + 0.5 * d.dot(Vector((0.3, -0.7, 0)).normalized())) + 0.08 * t / tiers + (rnd.random() - 0.5) * 0.08
                L.add('blade', M, rr * 0.9 + 0.16, sh, cup=0.3)
    # pointe
    for k in range(6):
        a = k / 6 * 2 * math.pi; d = Vector((math.cos(a), math.sin(a), 0)); L.add('blade', frame(Vector((0, 0, top + 0.35)) + d * 0.03, (d * 0.4 + Vector((0, 0, 1))).normalized(), -0.6), 0.42, 0.95, cup=0.2)
    lv = L.obj('crown', vc_material('leafvc'))
    cones = []
    for t in range(tiers):
        z = base + (top - base) * t / tiers; R = 1.05 * (1 - t / tiers) ** 0.9 + 0.18
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=R * 0.62, radius2=0.05, depth=0.62, location=(0, 0, z - 0.05)); cones.append(bpy.context.object)
    co = fuse(cones, voxel=0.06, smooth=4, name='crowncore', target=500)
    m = bpy.data.materials.new('core'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.16, 0.16, 1); co.data.materials.clear(); co.data.materials.append(m)
    tr = trunk_shape(1.3, 0.24, 0.15, 0, 5, seed); uv(tr); bake(tr, tan_bark('bark'), 512, ao=0.6, ao_dist=0.15)
    sn = snow_on(co, seed, 0.08, 0.5)
    return finish([tr, co, lv, sn], name)

if __name__ == '__main__':
    reset(); roots = []
    def park(r): r.location.x = 100 + len(roots) * 10; roots.append(r)
    for kind in ['fruit', 'round', 'cherry', 'birch']:
        for v in range(2): park(broadleaf(f'T_{kind}_{v}', kind, 11 + v * 7 + len(kind))[0])
    for v in range(2): park(pine(f'T_pine_{v}', 5 + v))
    for r in list(roots):   # version lointaine : cœur + une feuille sur trois
        lo = bpy.data.objects.new(r.name + '_lo', None); bpy.context.scene.collection.objects.link(lo); lo.location = r.location
        for c in [c for c in r.children if c.type == 'MESH']:
            d = c.copy(); d.data = c.data.copy(); bpy.context.scene.collection.objects.link(d); d.parent = lo; d.matrix_parent_inverse = c.matrix_parent_inverse.copy()
            if c.name.startswith('crown') and not c.name.startswith('crowncore'):
                bm = bmesh.new(); bm.from_mesh(d.data); isl = []; seen = set()
                faces = list(bm.faces); per = 21 if 'cherry' in r.name else 8 if ('pine' in r.name or 'birch' in r.name) else 12
                kill = [f for i, f in enumerate(faces) if (i // per) % 3 != 0]
                bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(d.data); bm.free()
            elif c.name.startswith('trunk'):
                m = d.modifiers.new('d', 'DECIMATE'); m.ratio = 0.25; sel([d]); bpy.ops.object.modifier_apply(modifier='d')
        roots.append(lo)
    for r in roots: r.location.x = 0
    objs = [o for o in bpy.data.objects]
    sel(objs); bpy.ops.export_scene.gltf(filepath=OUT + 'trees.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
    for r in roots: print(r.name, sum(len(c.data.polygons) for c in r.children if c.type == 'MESH'))
